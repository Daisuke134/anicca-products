import express from 'express';

// Issue Daisuke134/anicca-ops#1399 — STUDIO CHERIE photo try-on relay.
//
// The iOS app never holds the FASHN key. It posts the provider's exact
// Try-On v1.6 body here and this thin route adds the key, forwards, and
// returns only the generated image as data. Keeping it a pass-through means
// the client-side wire contract test and the provider docs stay the only
// source of truth for the body shape.
//
// Auth: this route is mounted UNDER the app's existing requireAuth by the
// caller (see mountTryOn in server.js), so req.user is already resolved.
// Rate limit is applied at mount (express-rate-limit), 3/day/device by default.

const FASHN_RUN_URL = 'https://api.fashn.ai/v1/run';
const FASHN_STATUS_URL = 'https://api.fashn.ai/v1/status';
const POLL_INTERVAL_MS = 1200;
const MAX_POLLS = 40; // ~48s ceiling, under the app's 75s request timeout
const ALLOWED_CATEGORIES = new Set(['auto', 'tops', 'bottoms', 'one-pieces']);
const MAX_BODY_BYTES = 12 * 1024 * 1024; // base64 inflates ~4/3; app images are small

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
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

  const submit = await fashnFetch(FASHN_RUN_URL, {
    method: 'POST',
    body: JSON.stringify(payload),
  }, apiKey);
  if (submit.status === 401 || submit.status === 403) throw new HttpError(503, 'Try-on unavailable');
  if (submit.status === 429) throw new HttpError(429, 'Try-on busy');
  if (submit.status < 200 || submit.status >= 300 || !submit.body?.id) {
    throw new HttpError(502, 'Try-on submit failed');
  }

  const id = submit.body.id;
  for (let i = 0; i < maxPolls; i += 1) {
    await sleep(pollIntervalMs);
    const poll = await fashnFetch(`${FASHN_STATUS_URL}/${id}`, { method: 'GET' }, apiKey);
    if (poll.status === 401 || poll.status === 403) throw new HttpError(503, 'Try-on unavailable');
    if (poll.status === 429) throw new HttpError(429, 'Try-on busy');
    const status = poll.body?.status;
    if (status === 'completed') {
      const output = Array.isArray(poll.body.output) ? poll.body.output[0] : poll.body.output;
      if (typeof output !== 'string' || !output) throw new HttpError(502, 'Try-on produced no image');
      return { image_base64: output };
    }
    if (status === 'failed' || status === 'error') {
      throw new HttpError(422, 'Try-on could not be generated');
    }
  }
  throw new HttpError(504, 'Try-on timed out');
}

export function tryOnRouter({ run = runTryOn } = {}) {
  const router = express.Router();
  router.post('/', async (req, res) => {
    try {
      const result = await run(req.body, { apiKey: process.env.FASHN_API_KEY });
      return res.status(200).json(result);
    } catch (err) {
      const status = err instanceof HttpError ? err.status : 500;
      const message = err instanceof HttpError ? err.message : 'Try-on failed';
      return res.status(status).json({ error: message });
    }
  });
  return router;
}

export default tryOnRouter();
