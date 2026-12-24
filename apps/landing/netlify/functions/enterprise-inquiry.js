// Enterprise quote inquiry — POST { offer, email, company, question, contact, channel, locale }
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
// GET ?action=count returns only how many inquiries are stored (no PII), so the public
// endpoint can be verified from outside without reading anyone's message.
"use strict";

const crypto = require("node:crypto");

const STORE_NAME = "enterprise-inquiries";
const PREFIX = "inquiries/";
const SUMMARY_KEY = "index/summary.json";
const COMPANY_EMAIL = "anicca-agent@inkboxmail.com";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Subjects must match SUBJECTS in anicca-ops team/scripts/company_inquiry_counts.py
// (exact, case-insensitive) so a form inquiry is counted like an emailed one.
const OFFERS = {
  diagnostic: { subject: "Paid Simulation Diagnostic", label: "Paid simulation diagnostic" },
  intervention: { subject: "Paid Intervention Inquiry", label: "Paid simulation diagnostic with optional live test" },
  pilot: { subject: "ManagerBench Enterprise Pilot", label: "ManagerBench Enterprise Pilot (financial-crime, US$25,000 fixed fee)" },
  comparison: { subject: "ManagerBench Paid Comparison", label: "ManagerBench paid comparison" },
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

  const email = clean(raw.email, 254).toLowerCase();
  if (!EMAIL_RE.test(email)) return { ok: false, error: "invalid_email" };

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

async function saveToBlobs(event, record, deps) {
  try {
    const store = openStore(event, deps);
    await store.setJSON(`${PREFIX}${record.intervention_id}.json`, record);
    let summary = null;
    try {
      summary = await store.get(SUMMARY_KEY, { type: "json" });
    } catch {
      /* first write */
    }
    await store.setJSON(SUMMARY_KEY, {
      count: Number((summary && summary.count) || 0) + 1,
      updated_at: new Date().toISOString(),
    });
    return true;
  } catch {
    return false;
  }
}

async function countStored(event, deps) {
  try {
    const store = openStore(event, deps);
    const summary = await store.get(SUMMARY_KEY, { type: "json" });
    return Number((summary && summary.count) || 0);
  } catch {
    return null;
  }
}

async function sendEmail(record, fetchImpl = fetch) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = String(process.env.RESEND_FROM_EMAIL || "").trim();
  if (!apiKey || !from) return "not_configured";
  try {
    const response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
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
    return "error";
  }
}

async function notifySlack(record, fetchImpl = fetch) {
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
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ channel, text, mrkdwn: true }),
    });
    return response.ok ? "sent" : "error";
  } catch {
    return "error";
  }
}

async function handle(event, deps = {}) {
  if (!event || event.httpMethod === "OPTIONS") return { statusCode: 204, headers: CORS, body: "" };

  if (event.httpMethod === "GET") {
    const action = (event.queryStringParameters || {}).action;
    if (action !== "count") return json(400, { ok: false, error: "unknown_action" });
    const count = await countStored(event, deps);
    if (count === null) return json(503, { ok: false, error: "store_unavailable" });
    return json(200, { ok: true, count });
  }

  if (event.httpMethod !== "POST") return json(405, { ok: false, error: "method_not_allowed" });

  const input = parseBody(event);
  if (!input) return json(400, { ok: false, error: "bad_json" });

  // Honeypot: a hidden field real people never fill. Answer 200 and store nothing.
  if (String(input.website || "").trim()) return json(200, { ok: true, ignored: true });

  const normalized = normalize(input);
  if (!normalized.ok) return json(400, { ok: false, error: normalized.error });
  const record = normalized.record;

  const stored = await saveToBlobs(event, record, deps);
  if (!stored) return json(503, { ok: false, error: "store_unavailable" });

  const send = deps.fetch || fetch;
  const [email, slack] = await Promise.all([sendEmail(record, send), notifySlack(record, send)]);

  return json(200, {
    ok: true,
    intervention_id: record.intervention_id,
    subject: record.subject,
    stored: true,
    email,
    slack,
  });
}

exports.handler = (event) => handle(event);
exports.handle = handle;
exports.normalize = normalize;
exports.messageText = messageText;
exports.OFFERS = OFFERS;
