// POST|GET /.netlify/functions/hit — cookieless pageview / named-event counter.
// Body or query: { t: 'pageview'|'event', path, event?, type?, utm_source?, utm_medium?, utm_campaign?, ref?, ct? }
const { connectLambda, getStore } = require('@netlify/blobs');
const { openCounterStore, recordHit } = require('./_lib/site-hit-store');

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
};

function parseBody(event) {
  if (!event.body) return {};
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : event.body;
  try {
    return JSON.parse(raw);
  } catch {
    try {
      return Object.fromEntries(new URLSearchParams(raw));
    } catch {
      return {};
    }
  }
}

function parseInput(event) {
  const q = event.queryStringParameters || {};
  const body = event.httpMethod === 'POST' ? parseBody(event) : {};
  if (q.event === 'blog_end' || body?.event === 'blog_end') {
    if (event.httpMethod !== 'POST' || Object.keys(q).length ||
        (event.headers?.origin || event.headers?.Origin) !== 'https://aniccaai.com') return {};
  }
  return { ...q, ...body };
}

function openStore(event, getStoreImpl, connectImpl) {
  // Classic Netlify Functions need connectLambda to hydrate Blobs credentials from event.blobs.
  try {
    connectImpl(event);
  } catch {
    // ignore — getStore will throw a clearer error if context is still missing
  }
  return openCounterStore(getStoreImpl);
}

async function hitHandler(event, dependencies = {}) {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: CORS, body: '' };
  }
  if (event.httpMethod !== 'GET' && event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: CORS, body: 'method not allowed' };
  }

  const getStoreImpl = dependencies.getStore || getStore;
  const connectImpl = dependencies.connectLambda || connectLambda;
  let result;
  try {
    const store = openStore(event, getStoreImpl, connectImpl);
    result = await recordHit(store, parseInput(event));
  } catch {
    return {
      statusCode: 503,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: false, error: 'blobs_unavailable' }),
    };
  }

  if (!result.ok) {
    return {
      statusCode: 400,
      headers: { ...CORS, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ok: false, error: result.reason }),
    };
  }
  return {
    statusCode: 204,
    headers: CORS,
    body: '',
  };
}

exports.hitHandler = hitHandler;
exports.handler = (event) => hitHandler(event);
