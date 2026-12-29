import express from 'express';
import crypto from 'crypto';

// Issue Daisuke134/anicca-ops#1399 — STUDIO CHERIE photo try-on relay.
//
// The iOS app holds only a scoped app token (TRYON_APP_TOKEN), never the FASHN
// key. This route authenticates the app token + X-Client-Device, enforces the
// per-device free quota and a global hard daily cap, and only then forwards the
// provider's exact Try-On v1.6 body to FASHN.
//
// Spending guard:
//   - unit cost: $0.075 per generation (1 FASHN credit, 2026-12-29 pricing)
//   - hard cap:  100 generations/day = $7.50/day, all devices together, JST day
//   - reservations live in PostgreSQL (shared across restarts/instances); a
//     reservation is released only after the provider explicitly confirms the
//     request failed (non-billable). Network errors and timeouts keep the slot
//     consumed because the provider may still have billed it.
//   - invalid env config fails closed (503), never falls back to a larger cap.

const FASHN_RUN_URL = 'https://api.fashn.ai/v1/run';
const FASHN_STATUS_URL = 'https://api.fashn.ai/v1/status';
const POLL_INTERVAL_MS = 1200;
const MAX_POLLS = 40; // ~48s ceiling, under the app's 75s request timeout
const ALLOWED_CATEGORIES = new Set(['auto', 'tops', 'bottoms', 'one-pieces']);
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

export const TRYON_UNIT_COST_USD = 0.075;
export const DEFAULT_DEVICE_DAILY_LIMIT = 3;
export const DEFAULT_GLOBAL_DAILY_LIMIT = 100;
export const MAX_GLOBAL_DAILY_LIMIT = 100;
export const DEFAULT_GLOBAL_DAILY_CAP_USD = TRYON_UNIT_COST_USD * DEFAULT_GLOBAL_DAILY_LIMIT;

class HttpError extends Error {
  constructor(status, message, { refundable = false } = {}) {
    super(message);
    this.status = status;
    this.refundable = refundable;
  }
}

class DeviceLimitError extends Error {}

function strictPositiveInt(raw, fallback, { max }) {
  if (raw === undefined || raw === null || String(raw).trim() === '') return fallback;
  const text = String(raw).trim();
  if (!/^[1-9][0-9]*$/.test(text)) return null;
  const n = Number(text);
  if (!Number.isSafeInteger(n) || n < 1 || n > max) return null;
  return n;
}

export function readTryOnConfig(env = process.env) {
  const deviceDailyLimit = strictPositiveInt(env.TRYON_DAILY_LIMIT, DEFAULT_DEVICE_DAILY_LIMIT, { max: 100 });
  const globalDailyLimit = strictPositiveInt(
    env.TRYON_GLOBAL_DAILY_LIMIT,
    DEFAULT_GLOBAL_DAILY_LIMIT,
    { max: MAX_GLOBAL_DAILY_LIMIT }
  );
  const appToken = typeof env.TRYON_APP_TOKEN === 'string' ? env.TRYON_APP_TOKEN.trim() : '';
  if (deviceDailyLimit === null || globalDailyLimit === null || !appToken) {
    return {
      ok: false,
      deviceDailyLimit: null,
      globalDailyLimit: null,
      globalDailyCapUsd: null,
      appToken: '',
    };
  }
  return {
    ok: true,
    deviceDailyLimit,
    globalDailyLimit,
    globalDailyCapUsd: Number((globalDailyLimit * TRYON_UNIT_COST_USD).toFixed(2)),
    appToken,
  };
}

export function jstDayKey(now = new Date()) {
  return new Date(now.getTime() + JST_OFFSET_MS).toISOString().slice(0, 10);
}

function tokenMatches(given, expected) {
  const a = crypto.createHash('sha256').update(String(given)).digest();
  const b = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(a, b);
}

export function tryOnAuth(config) {
  return (req, res, next) => {
    if (!config.ok) return res.status(503).json({ error: 'Try-on unavailable' });
    const device = String(req.headers['x-client-device'] || '').trim();
    if (!device || device.length > 128) return res.status(400).json({ error: 'Missing device id' });
    const auth = req.headers['authorization'] || '';
    if (!auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Missing token' });
    const given = auth.slice('Bearer '.length).trim();
    if (!given || !tokenMatches(given, config.appToken)) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    req.tryOnDeviceId = device;
    return next();
  };
}

function validateBody(body) {
  if (!body || typeof body !== 'object') throw new HttpError(400, 'Invalid body');
  if (body.model_name !== 'tryon-v1.6') throw new HttpError(400, 'Unsupported model_name');
  const inputs = body.inputs;
  if (!inputs || typeof inputs !== 'object') throw new HttpError(400, 'Missing inputs');
  for (const key of ['model_image', 'garment_image']) {
    const v = inputs[key];
    if (typeof v !== 'string' || !v.startsWith('data:image/')) {
      throw new HttpError(400, `${key} must be a data: URI`);
    }
  }
  const category = inputs.category ?? 'auto';
  if (!ALLOWED_CATEGORIES.has(category)) throw new HttpError(400, 'Invalid category');
  if (inputs.return_base64 !== true) throw new HttpError(400, 'return_base64 must be true');
  // Force conservative moderation regardless of what the client asked for.
  return {
    model_name: 'tryon-v1.6',
    inputs: {
      model_image: inputs.model_image,
      garment_image: inputs.garment_image,
      category,
      mode: inputs.mode === 'quality' ? 'quality' : 'balanced',
      moderation_level: 'conservative',
      garment_photo_type: 'auto',
      return_base64: true,
      output_format: 'jpeg',
      num_samples: 1,
    },
  };
}

async function fashnFetch(url, options, apiKey) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...(options?.headers || {}),
    },
    signal: AbortSignal.timeout(15000),
    redirect: 'error',
  });
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, body };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runTryOn(body, { apiKey, pollIntervalMs = POLL_INTERVAL_MS, maxPolls = MAX_POLLS } = {}) {
  if (!apiKey) throw new HttpError(503, 'Try-on unavailable');
  const payload = validateBody(body);

  let submit;
  try {
    submit = await fashnFetch(FASHN_RUN_URL, {
      method: 'POST',
      body: JSON.stringify(payload),
    }, apiKey);
  } catch {
    // Network/timeout after sending: provider may have accepted the job.
    throw new HttpError(502, 'Try-on submit failed', { refundable: false });
  }
  if (submit.status === 401 || submit.status === 403) {
    throw new HttpError(503, 'Try-on unavailable', { refundable: true });
  }
  if (submit.status === 429) throw new HttpError(429, 'Try-on busy', { refundable: true });
  if (submit.status >= 400 && submit.status < 500) {
    // Provider explicitly rejected the request (non-billable).
    throw new HttpError(502, 'Try-on submit failed', { refundable: true });
  }
  if (submit.status < 200 || submit.status >= 300 || !submit.body?.id) {
    throw new HttpError(502, 'Try-on submit failed', { refundable: false });
  }

  const id = submit.body.id;
  for (let i = 0; i < maxPolls; i += 1) {
    await sleep(pollIntervalMs);
    let poll;
    try {
      poll = await fashnFetch(`${FASHN_STATUS_URL}/${id}`, { method: 'GET' }, apiKey);
    } catch {
      throw new HttpError(504, 'Try-on timed out', { refundable: false });
    }
    if (poll.status === 401 || poll.status === 403) {
      throw new HttpError(503, 'Try-on unavailable', { refundable: false });
    }
    if (poll.status === 429) throw new HttpError(429, 'Try-on busy', { refundable: false });
    const status = poll.body?.status;
    if (status === 'completed') {
      const output = Array.isArray(poll.body.output) ? poll.body.output[0] : poll.body.output;
      if (typeof output !== 'string' || !output) {
        throw new HttpError(502, 'Try-on produced no image', { refundable: false });
      }
      return { image_base64: output };
    }
    if (status === 'failed' || status === 'error') {
      // Provider explicitly failed the job; FASHN does not charge failed runs.
      throw new HttpError(422, 'Try-on could not be generated', { refundable: true });
    }
  }
  throw new HttpError(504, 'Try-on timed out', { refundable: false });
}

export function createPgTryOnStore({ withTransaction }) {
  return {
    async reserve({ id, day, deviceId, globalLimit, deviceLimit }) {
      try {
        return await withTransaction(async (client) => {
          await client.query(
            `INSERT INTO tryon_daily_counters (jst_day, used) VALUES ($1::date, 0)
             ON CONFLICT (jst_day) DO NOTHING`,
            [day]
          );
          await client.query(
            `INSERT INTO tryon_device_daily_counters (jst_day, device_id, used) VALUES ($1::date, $2, 0)
             ON CONFLICT (jst_day, device_id) DO NOTHING`,
            [day, deviceId]
          );
          const global = await client.query(
            `UPDATE tryon_daily_counters SET used = used + 1
             WHERE jst_day = $1::date AND used < $2 RETURNING used`,
            [day, globalLimit]
          );
          if (global.rowCount !== 1) return { ok: false, reason: 'global' };
          const device = await client.query(
            `UPDATE tryon_device_daily_counters SET used = used + 1
             WHERE jst_day = $1::date AND device_id = $2 AND used < $3 RETURNING used`,
            [day, deviceId, deviceLimit]
          );
          if (device.rowCount !== 1) throw new DeviceLimitError();
          await client.query(
            `INSERT INTO tryon_daily_reservations (id, jst_day, device_id, status)
             VALUES ($1, $2::date, $3, 'reserved')`,
            [id, day, deviceId]
          );
          return { ok: true, id, day };
        });
      } catch (err) {
        if (err instanceof DeviceLimitError) return { ok: false, reason: 'device' };
        throw err;
      }
    },

    async release({ id, day }) {
      return withTransaction(async (client) => {
        const row = await client.query(
          `UPDATE tryon_daily_reservations
           SET status = 'released', released_at = now()
           WHERE id = $1 AND jst_day = $2::date AND status = 'reserved'
           RETURNING device_id`,
          [id, day]
        );
        if (row.rowCount !== 1) return false;
        const deviceId = row.rows[0].device_id;
        await client.query(
          `UPDATE tryon_daily_counters SET used = GREATEST(used - 1, 0) WHERE jst_day = $1::date`,
          [day]
        );
        await client.query(
          `UPDATE tryon_device_daily_counters SET used = GREATEST(used - 1, 0)
           WHERE jst_day = $1::date AND device_id = $2`,
          [day, deviceId]
        );
        return true;
      });
    },

    async succeed({ id }) {
      const rows = await withTransaction(async (client) => client.query(
        `UPDATE tryon_daily_reservations
         SET status = 'succeeded', succeeded_at = now()
         WHERE id = $1 AND status = 'reserved' RETURNING id`,
        [id]
      ));
      return rows.rowCount === 1;
    },
  };
}

export function createMemoryTryOnStore() {
  const reservations = new Map();
  const globalCount = new Map();
  const deviceCount = new Map();
  const deviceKey = (day, deviceId) => `${day}|${deviceId}`;
  return {
    reservations,
    async reserve({ id, day, deviceId, globalLimit, deviceLimit }) {
      const g = globalCount.get(day) || 0;
      if (g >= globalLimit) return { ok: false, reason: 'global' };
      const dk = deviceKey(day, deviceId);
      const d = deviceCount.get(dk) || 0;
      if (d >= deviceLimit) return { ok: false, reason: 'device' };
      globalCount.set(day, g + 1);
      deviceCount.set(dk, d + 1);
      reservations.set(id, { id, day, deviceId, status: 'reserved' });
      return { ok: true, id, day };
    },
    async release({ id, day }) {
      const row = reservations.get(id);
      if (!row || row.status !== 'reserved' || row.day !== day) return false;
      row.status = 'released';
      globalCount.set(row.day, Math.max(0, (globalCount.get(row.day) || 0) - 1));
      const dk = deviceKey(row.day, row.deviceId);
      deviceCount.set(dk, Math.max(0, (deviceCount.get(dk) || 0) - 1));
      return true;
    },
    async succeed({ id }) {
      const row = reservations.get(id);
      if (!row || row.status !== 'reserved') return false;
      row.status = 'succeeded';
      return true;
    },
  };
}

let defaultStore = null;
async function resolveStore(store) {
  if (store) return store;
  if (!defaultStore) {
    const { withTransaction } = await import('../lib/db.js');
    defaultStore = createPgTryOnStore({ withTransaction });
  }
  return defaultStore;
}

export function tryOnRouter({
  run = runTryOn,
  store = null,
  config = readTryOnConfig(),
  now = () => new Date(),
} = {}) {
  const router = express.Router();
  router.post('/', tryOnAuth(config), async (req, res) => {
    if (!process.env.FASHN_API_KEY) {
      return res.status(503).json({ error: 'Try-on unavailable' });
    }
    try {
      validateBody(req.body);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }

    let activeStore;
    try {
      activeStore = await resolveStore(store);
    } catch {
      return res.status(503).json({ error: 'Try-on unavailable' });
    }

    const id = crypto.randomUUID();
    const day = jstDayKey(now());
    let reservation;
    try {
      reservation = await activeStore.reserve({
        id,
        day,
        deviceId: req.tryOnDeviceId,
        globalLimit: config.globalDailyLimit,
        deviceLimit: config.deviceDailyLimit,
      });
    } catch {
      // DB unavailable: fail closed, never call the provider without a slot.
      return res.status(503).json({ error: 'Try-on unavailable' });
    }
    if (!reservation.ok) {
      return res.status(429).json({
        error: reservation.reason === 'device' ? 'Daily try-on limit reached' : 'Try-on busy',
      });
    }

    try {
      const result = await run(req.body, { apiKey: process.env.FASHN_API_KEY });
      try {
        await activeStore.succeed({ id });
      } catch {
        // Reservation stays consumed either way; never over-refund.
      }
      return res.status(200).json(result);
    } catch (err) {
      if (err instanceof HttpError && err.refundable) {
        try {
          await activeStore.release({ id, day });
        } catch {
          // Could not release; the slot stays consumed (safe direction).
        }
      }
      const status = err instanceof HttpError ? err.status : 500;
      const message = err instanceof HttpError ? err.message : 'Try-on failed';
      return res.status(status).json({ error: message });
    }
  });
  return router;
}

export default tryOnRouter();
