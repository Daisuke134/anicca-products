'use strict';
// Anicca iOS -> Maritime per-user simulation. POST /api/mobile/sim (redirected here by netlify.toml).
// The app sends its onboarding answers; this function (not the app binary) calls the Maritime
// /chat relay, so it works without an App Store release. The call goes through /chat so Maritime
// records an end-user. Ported from Daisuke134/anicca apps/life-manager/lib/mobile-sim.js and
// lib/web-sim.js (PR #9602). MARITIME_API_KEY must be set in the Netlify site env. Never logged.
const crypto = require('node:crypto');

const DEPLOYED_SIM_AGENT_ID = '0ed049f0-c91f-45f2-8901-2684de1a6760';
const MOBILE_UID_RE = /^[A-Za-z0-9_-]{8,128}$/;
const AGENT_ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const API_KEY_RE = /^mk_[A-Za-z0-9_-]{4,}$/;
const SIM_DESIRED = ['confidence', 'focus', 'calm', 'energy'];
const SIM_PAINS = ['stress', 'anxiety', 'sleep', 'self_doubt'];
const SIM_FREQS = ['rarely', 'weekly', 'daily', 'many_times_daily'];
const WINDOWS = new Set(['morning', 'midday', 'evening', 'late']);
// Provisional approximation of iOS-only onboarding values onto engine values (revisit when sim-v11 lands).
const DESIRED_APPROX = { self_love: 'confidence', letting_go: 'calm' };
const PAIN_APPROX = { procrastination: 'self_doubt' };
const RATE_WINDOW_MS = 60000;
const RATE_MAX = 30;
const hits = new Map();
// The site's function env is at the 4KB Lambda limit, so a new env var cannot be added. The Maritime key
// ships AES-256-GCM encrypted (iv|tag|ct, base64); the decryption key derives from the existing LM_UID_SECRET.
// If that secret is rotated this falls back to sim_unavailable. Prefer MARITIME_API_KEY once env space exists.
const SEALED_KEY = 'ERBilPnaVqFNIJNGm81srUzJO3DCNXs32n1VWxPGx3T7f+GElyDqcyUSXHkrVfOeJXvr+asTmEeZz5JwgYcjDooDPKBpustT+/c=';
function unsealKey(env) {
  try {
    const sec = String(env.LM_UID_SECRET || '');
    if (!sec) return '';
    const raw = Buffer.from(SEALED_KEY, 'base64');
    const k = crypto.createHash('sha256').update('mobile-sim:v1:' + sec).digest();
    const d = crypto.createDecipheriv('aes-256-gcm', k, raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8');
  } catch { return ''; }
}

const HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};
const reply = (statusCode, body, extra = {}) => ({ statusCode, headers: { ...HEADERS, ...extra }, body: JSON.stringify(body) });

function rateOk(key, now) {
  const recent = (hits.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) { hits.set(key, recent); return false; }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return true;
}

function str(input, names) {
  for (const n of names) if (typeof input[n] === 'string') return input[n];
  return '';
}

function normalize(body) {
  const approximated = [];
  let desired = str(body, ['desired_state', 'desiredState']);
  if (DESIRED_APPROX[desired]) {
    approximated.push({ field: 'desired_state', from: desired, to: DESIRED_APPROX[desired] });
    desired = DESIRED_APPROX[desired];
  }
  const raw = body.pain_point_ids !== undefined ? body.pain_point_ids : body.painPointIds;
  let pains = Array.isArray(raw) ? raw : null;
  if (!pains) { const s = str(body, ['pain_point', 'painPoint']); pains = s ? [s] : null; }
  if (pains && !pains.some((id) => SIM_PAINS.includes(id))) {
    pains = pains.map((id) => {
      if (typeof id === 'string' && PAIN_APPROX[id]) {
        approximated.push({ field: 'pain_point', from: id, to: PAIN_APPROX[id] });
        return PAIN_APPROX[id];
      }
      return id;
    });
  }
  return { desired, pains, approximated };
}

function localHour(timeZone, now) {
  if (typeof timeZone !== 'string' || !timeZone || timeZone.length > 64 || timeZone !== timeZone.trim()) return null;
  try {
    let f = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', hourCycle: 'h23' }).format(now);
    if (f === '24') f = '0';
    const h = Number(f);
    return Number.isInteger(h) && h >= 0 && h <= 23 ? h : null;
  } catch { return null; }
}

function mapProfile(body, now) {
  const { desired, pains, approximated } = normalize(body);
  if (!SIM_DESIRED.includes(desired)) return { error: 'answers_unmapped' };
  if (!pains || pains.length < 1 || pains.length > 8 || pains.some((p) => typeof p !== 'string' || p.length < 1 || p.length > 40)) return { error: 'pain_point_invalid' };
  const pain = pains.find((p) => SIM_PAINS.includes(p));
  if (!pain) return { error: 'answers_unmapped' };
  const frequency = str(body, ['struggle_frequency', 'struggleFrequency']);
  if (!SIM_FREQS.includes(frequency)) return { error: 'struggle_frequency_invalid' };
  const hour = localHour(body.timezone, now);
  if (hour === null) return { error: 'timezone_invalid' };
  return { profile: { desired_state: desired, pain_point: pain, struggle_frequency: frequency, local_hour: hour }, approximated };
}

function decisionFromChat(body) {
  const d = body && body.simulation && body.simulation.decision;
  if (!d || typeof d !== 'object') return null;
  if (typeof d.category !== 'string' || d.category.length > 40) return null;
  if (typeof d.first_line !== 'string' || !d.first_line || d.first_line.length > 240) return null;
  if (!WINDOWS.has(d.delivery_window)) return null;
  if (typeof d.delivery_at_local !== 'string' || !/^\d{2}:\d{2}$/.test(d.delivery_at_local)) return null;
  if (!Number.isInteger(d.nudges_per_day) || d.nudges_per_day < 1 || d.nudges_per_day > 3) return null;
  const p = d.predicted_daily_response_probability;
  if (typeof p !== 'number' || !Number.isFinite(p)) return null;
  return {
    category: d.category,
    predicted_daily_response_probability: p,
    nudges_per_day: d.nudges_per_day,
    delivery_window: d.delivery_window,
    delivery_at_local: d.delivery_at_local,
    first_line: d.first_line,
  };
}

async function postSim(personId, profile, opts) {
  const env = opts.env || process.env;
  const apiKey = String(env.MARITIME_API_KEY || env.MK || unsealKey(env));
  const agentId = String(env.LM_MARITIME_SIM_AGENT_ID || DEPLOYED_SIM_AGENT_ID);
  if (!API_KEY_RE.test(apiKey) || !AGENT_ID_RE.test(agentId)) { opts.why = 'no_key'; return null; }
  const fetchImpl = opts.fetchImpl || globalThis.fetch;
  try {
    const r = await fetchImpl(`https://api.maritime.sh/api/agents/${agentId}/chat`, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(20000),
      headers: { Authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ message: 'onboarding complete', sim: { person_id: personId, profile } }),
    });
    if (!r || r.ok !== true) { opts.why = 'maritime_http_' + (r && r.status); return null; }
    const decision = decisionFromChat(await r.json());
    return decision || { _noDecision: true };
  } catch (e) { opts.why = 'fetch_error_' + String(e && e.name).slice(0, 30); return null; }
}

async function run(event, opts = {}) {
  if (event.httpMethod !== 'POST') return reply(405, { ok: false, error: 'method_not_allowed' }, { allow: 'POST' });
  const now = opts.now ? opts.now() : new Date();
  const h = event.headers || {};
  const ip = String(h['x-nf-client-connection-ip'] || h['x-forwarded-for'] || '').split(',')[0].trim();
  if (!rateOk(ip || 'unknown', now.getTime())) return reply(429, { ok: false, error: 'rate_limited' });
  const type = String(h['content-type'] || h['Content-Type'] || '');
  if (!/^application\/json(?:\s*;|$)/i.test(type)) return reply(400, { ok: false, error: 'invalid_body' });
  const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : String(event.body || '');
  if (raw.length > 8192) return reply(400, { ok: false, error: 'invalid_body' });
  let body;
  try { body = JSON.parse(raw); } catch { return reply(400, { ok: false, error: 'invalid_body' }); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return reply(400, { ok: false, error: 'invalid_body' });
  if (typeof body.uid !== 'string' || !MOBILE_UID_RE.test(body.uid)) return reply(400, { ok: false, error: 'uid_invalid' });
  const mapped = mapProfile(body, now);
  if (mapped.error) return reply(200, { ok: false, error: mapped.error });
  // The server derives the person id; the raw app uid is not forwarded.
  const personId = `ios_${crypto.createHash('sha256').update(body.uid).digest('hex').slice(0, 32)}`;
  const decision = await postSim(personId, mapped.profile, opts);
  if (!decision) return reply(200, { ok: false, error: 'sim_unavailable', reason: opts.why || 'unknown' });
  // Maritime accepted the /chat call (end-user recorded) but the agent returned no simulation decision yet.
  if (decision._noDecision) return reply(200, { ok: false, error: 'sim_no_decision', maritime_called: true, approximated: mapped.approximated });
  return reply(200, { ok: true, decision, approximated: mapped.approximated });
}

exports.handler = async (event) => run(event);
exports._test = { run, mapProfile, decisionFromChat };
