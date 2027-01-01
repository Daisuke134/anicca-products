// Enterprise quote inquiry — POST { offer, email, company, question, contact, channel, locale, inquiry_origin }
//
// One form for the quote requests that until now only had mailto links on /enterprise.
// Each accepted inquiry is:
//   1. stored in the Netlify Blobs store `enterprise-inquiries` with an intervention id
//      (ent-<16 hex>) so the same id can travel with the reply in the Ontology record,
//   2. emailed to the company mailbox with the exact subject the company inquiry counter
//      reads (team/scripts/company_inquiry_counts.py in anicca-ops), with reply-to set to
//      the buyer, when RESEND_API_KEY + RESEND_FROM_EMAIL are configured,
//   3. posted to Slack as a short notice when SLACK_BOT_TOKEN is configured.
// An inquiry records interest only. It does not place an order or authorize a live test.
//
// GET ?action=count counts saved keys. &by=origin or &by=email adds anonymous totals only.
"use strict";

const crypto = require("node:crypto");
const { domainToASCII } = require("node:url");
const { openCounterStore, updateCounter, readLatest } = require("./_lib/site-hit-store");

const STORE_NAME = "enterprise-inquiries";
const PREFIX = "inquiries/";
const ORIGINS = "index/origins.json";
const COMPANY_EMAIL = "anicca-agent@inkboxmail.com";
const EMAIL_RE = /^(?!\.)(?!.*\.\.)(?!.*\.@)[a-z0-9.!#$%&'*+/=?^_\x60{|}~-]{1,64}@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/i;

// Subjects must match SUBJECTS in anicca-ops team/scripts/company_inquiry_counts.py
// (exact, case-insensitive) so a form inquiry is counted like an emailed one.
const OFFERS = {
  diagnostic: { subject: "Paid Simulation Diagnostic", label: "Paid simulation diagnostic" },
  intervention: { subject: "Paid Intervention Inquiry", label: "Paid simulation diagnostic with optional live test" },
  pilot: { subject: "ManagerBench Enterprise Pilot", label: "ManagerBench Enterprise Pilot (financial-crime, US$25,000 fixed fee)" },
  comparison: { subject: "ManagerBench Paid Comparison", label: "ManagerBench paid comparison" },
  // Four-week habit trial on aniccaai.com/work (2026-12-29).
  trial: { subject: "Four-Week Trial Request", label: "Four-week habit trial (apps, employers, cities)", source: "aniccaai.com/work" },
  // General contract work (受託) intake on aniccaai.com/contract (2026-12-24).
  contract_entry: { subject: "Contract Work Request: Entry", label: "Contract work — entry package (one workflow, ¥30,000)", source: "aniccaai.com/contract" },
  contract_build: { subject: "Contract Work Request: Build", label: "Contract work — larger build (2-3 workflows, from ¥60,000)", source: "aniccaai.com/contract" },
  contract_support: { subject: "Contract Work Request: Monthly Support", label: "Contract work — monthly continuing support (¥5,000/month)", source: "aniccaai.com/contract" },
  contract_option: { subject: "Contract Work Request: Option", label: "Contract work — paid option or other request", source: "aniccaai.com/contract" },
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function json(statusCode, body) {
  return {
    statusCode,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...CORS },
    body: JSON.stringify(body),
  };
}

function parseBody(event) {
  try {
    const body = JSON.parse(event.body || "{}");
    return body && typeof body === "object" && !Array.isArray(body) ? body : {};
  } catch {
    return null;
  }
}

function clean(value, max) {
  return String(value == null ? "" : value)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .trim()
    .slice(0, max);
}

// Returns { ok: true, record } or { ok: false, error }.
function normalize(input) {
  const raw = input || {};
  const offer = String(raw.offer || "").trim().toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(OFFERS, offer)) return { ok: false, error: "invalid_offer" };

  const email = typeof raw.email === "string" ? raw.email.trim().toLowerCase() : "";
  if (!email || email.length > 254 || /[\x00-\x1f\x7f]/.test(raw.email) || !EMAIL_RE.test(email)
      || !domainToASCII(email.split("@")[1])) return { ok: false, error: "invalid_email" };

  const question = clean(raw.question, 4000);
  if (question.length < 5) return { ok: false, error: "invalid_question" };

  const company = clean(raw.company, 200);
  const contact = clean(raw.contact, 200);
  const channel = clean(raw.channel, 200);
  const locale = String(raw.locale || "").toLowerCase() === "ja" ? "ja" : "en";
  const id = "ent-" + crypto.randomBytes(8).toString("hex");

  return {
    ok: true,
    record: {
      intervention_id: id,
      offer,
      subject: OFFERS[offer].subject,
      offer_label: OFFERS[offer].label,
      email,
      company,
      contact,
      channel,
      question,
      locale,
      source: OFFERS[offer].source || "aniccaai.com/inquiry",
      created_at: new Date().toISOString(),
    },
  };
}

function messageText(record) {
  return [
    "Anicca enterprise quote request (online form)",
    "",
    "Intervention ID: " + record.intervention_id,
    "Offer: " + record.offer_label,
    "Subject: " + record.subject,
    "",
    "Company and team: " + (record.company || "(not given)"),
    "Work contact: " + (record.contact || record.email),
    "Reply-to: " + record.email,
    "Target channel: " + (record.channel || "(not given)"),
    "Page locale: " + record.locale,
    "",
    "One question you want to test:",
    record.question,
    "",
    "Please leave personal or confidential data out of the reply if you have not agreed a scope.",
  ].join("\n");
}

function loadBlobs() {
  // Lazy so the pure helpers can be imported in tests without the package.
  return require("@netlify/blobs");
}

function openStore(event, deps = {}) {
  const connect = deps.connectLambda || loadBlobs().connectLambda;
  const getStoreImpl = deps.getStore || loadBlobs().getStore;
  try {
    connect(event);
  } catch {
    /* getStore throws a clearer error if context is missing */
  }
  return getStoreImpl(STORE_NAME);
}

function originCounts(row) {
  if (row === null) return { gh_main: 0, gh_bench: 0, twin_enterprise: 0 };
  // Existing indexes predate the demo. Only an absent field defaults to zero.
  const { gh_main, gh_bench, twin_enterprise = 0 } = row;
  if (![gh_main, gh_bench, twin_enterprise].every(n => Number.isSafeInteger(n) && n >= 0)) throw Error("Invalid counts");
  return { gh_main, gh_bench, twin_enterprise };
}

async function saveToBlobs(event, record, deps) {
  try {
    const store = openStore(event, deps);
    await store.setJSON(`${PREFIX}${record.intervention_id}.json`, record);
    return true;
  } catch {
    return false;
  }
}

async function recordOrigin(record, origin, deps) {
  // Never link a referral to an individual record or reject an already stored inquiry.
  if (!OFFERS[record.offer].source && ["gh_main", "gh_bench", "twin_enterprise"].includes(origin)) {
    try {
      const counters = openCounterStore(deps.getStore || loadBlobs().getStore, STORE_NAME);
      await updateCounter(counters, ORIGINS, row => {
        const totals = originCounts(row ?? null);
        totals[origin]++;
        return totals;
      });
    } catch {
      // Unattributed saves remain in the denominator.
    }
  }
}

// Join private keys only. Missing receipts include older saves and interrupted notifications.
async function mailCounts(store, inquiries) {
  const remaining = new Set(inquiries.map(row => row.key));
  if (remaining.size !== inquiries.length) return null;
  const counts = { sent: 0, error: 0, not_configured: 0, unknown: 0, failed_24h: 0 };
  const { blobs } = await store.list({ prefix: "mail/" });
  const now = Date.now();
  for (const { key } of blobs) {
    const match = /^mail\/(\d{13})\/(sent|error|not_configured|unknown)\/(ent-[a-f0-9]{16}\.json)$/.exec(key);
    if (!match || !remaining.delete(PREFIX + match[3]) || Number(match[1]) > now) return null;
    const [, timestamp, status] = match;
    counts[status]++;
    if ((status === "error" || status === "not_configured") && now - Number(timestamp) < 86400000) counts.failed_24h++;
  }
  return { ...counts, unverified: remaining.size };
}

async function countStored(event, deps) {
  let store, count, inquiries;
  try {
    store = openStore(event, deps);
    const { blobs } = await store.list({ prefix: PREFIX });
    if (!Array.isArray(blobs)) return null;
    count = blobs.length;
    inquiries = blobs;
  } catch {
    return null;
  }
  if (event.queryStringParameters.by === "email") {
    try {
      return { count, by_email: await mailCounts(store, inquiries) };
    } catch {
      return { count, by_email: null };
    }
  }
  if (event.queryStringParameters.by !== "origin") return { count };
  try {
    const totals = originCounts(await readLatest(store, ORIGINS, "get"));
    const unknown = count - totals.gh_main - totals.gh_bench - totals.twin_enterprise;
    if (unknown >= 0) return { count, by_origin: { ...totals, unknown } };
  } catch {
    // An unavailable breakdown does not invalidate the count of stored keys.
  }
  return { count, by_origin: null };
}

async function sendEmail(record, fetchImpl, signal) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = String(process.env.RESEND_FROM_EMAIL || "").trim();
  if (!apiKey || !from) return "not_configured";
  try {
    const response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST", signal,
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [COMPANY_EMAIL],
        reply_to: record.email,
        subject: record.subject,
        text: messageText(record),
      }),
    });
    return response.ok ? "sent" : "error";
  } catch {
    return "unknown"; // A lost response does not prove rejection. Never retry here.
  }
}

async function notifySlack(record, fetchImpl, signal) {
  const token = process.env.SLACK_BOT_TOKEN;
  if (!token) return "not_configured";
  const channel = process.env.SLACK_CHANNEL_METRICS || "C091G3PKHL2";
  const text = [
    "📥 Enterprise inquiry (form) — " + record.subject,
    "Intervention ID: `" + record.intervention_id + "`",
    "Offer: " + record.offer_label,
    "From: " + (record.company ? record.company + " / " : "") + record.email,
    "Channel: " + (record.channel || "(not given)"),
    "Question: " + record.question.slice(0, 400),
    "An inquiry records interest only; no order or live test is authorized.",
  ].join("\n");
  try {
    const response = await fetchImpl("https://slack.com/api/chat.postMessage", {
      method: "POST", signal,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ channel, text, mrkdwn: true }),
    });
    return response.ok ? "sent" : "error";
  } catch {
    return "unknown";
  }
}

async function handle(event, deps = {}) {
  if (!event || event.httpMethod === "OPTIONS") return { statusCode: 204, headers: CORS, body: "" };

  if (event.httpMethod === "GET") {
    const action = (event.queryStringParameters || {}).action;
    if (action !== "count") return json(400, { ok: false, error: "unknown_action" });
    const summary = await countStored(event, deps);
    if (summary === null) return json(503, { ok: false, error: "store_unavailable" });
    return json(200, { ok: true, ...summary });
  }

  if (event.httpMethod !== "POST") return json(405, { ok: false, error: "method_not_allowed" });

  const input = parseBody(event);
  if (!input) return json(400, { ok: false, error: "bad_json" });

  // Honeypot: a hidden field real people never fill. Answer 200 and store nothing.
  if (String(input.website || "").trim()) return json(200, { ok: true, ignored: true });

  const normalized = normalize(input);
  if (!normalized.ok) return json(400, { ok: false, error: normalized.error });
  const record = normalized.record;

  if (!await saveToBlobs(event, record, deps)) return json(503, { ok: false, error: "store_unavailable" });

  // A stored request is final. Bound all optional work together, even if an SDK ignores abort.
  const send = deps.fetch || fetch;
  const controller = new AbortController();
  const { signal } = controller;
  let email = "unknown", slack = "unknown", email_recorded = false;
  async function notifyEmail() {
    email = await sendEmail(record, send, signal);
    if (signal.aborted) return;
    const key = "mail/" + Date.now() + "/" + email + "/" + record.intervention_id + ".json";
    const receipts = openCounterStore(deps.getStore || loadBlobs().getStore, STORE_NAME);
    const result = await receipts.setJSON(key, { email_status: email }, { onlyIfNew: true });
    email_recorded = result?.modified === true;
  }
  let timer;
  const deadline = new Promise(resolve => {
    timer = setTimeout(() => { controller.abort(); resolve(); }, 3000);
  });
  await Promise.race([deadline, Promise.allSettled([
    notifyEmail(),
    notifySlack(record, send, signal).then(status => { slack = status; }),
    recordOrigin(record, input.inquiry_origin, deps),
  ])]);
  clearTimeout(timer);

  return json(200, {
    ok: true,
    intervention_id: record.intervention_id,
    subject: record.subject,
    stored: true,
    email,
    email_failed: email === "unknown" ? null : email !== "sent",
    email_recorded,
    slack,
  });
}

exports.handler = (event) => handle(event);
exports.handle = handle;
exports.normalize = normalize;
exports.messageText = messageText;
exports.OFFERS = OFFERS;
