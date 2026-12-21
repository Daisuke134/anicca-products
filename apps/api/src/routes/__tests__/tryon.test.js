import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import express from 'express';
import request from 'supertest';

// Issue Daisuke134/anicca-ops#1399 — relay contract tests.
// All fetch calls are mocked; nothing leaves the box and no key is needed.

const dataURI = 'data:image/jpeg;base64,AAAA';

function validBody(overrides = {}) {
  return {
    model_name: 'tryon-v1.6',
    inputs: {
      model_image: dataURI,
      garment_image: dataURI,
      category: 'tops',
      return_base64: true,
      ...overrides,
    },
  };
}

function makeApp(routerModule, runImpl) {
  const app = express();
  app.use(express.json({ limit: '2mb' }));
  // Mirror the production mount: try-on lives at /manager/tryon behind auth.
  app.use((req, _res, next) => { req.user = { sub: 'test-user' }; next(); });
  app.use('/manager/tryon', routerModule.tryOnRouter({ run: runImpl }));
  return app;
}

describe('try-on relay', () => {
  let originalFetch;
  beforeEach(() => {
    originalFetch = global.fetch;
    process.env.FASHN_API_KEY = 'test-key';
  });
  afterEach(() => {
    global.fetch = originalFetch;
    delete process.env.FASHN_API_KEY;
    vi.useRealTimers();
  });

  it('forwards a valid body and returns image_base64', async () => {
    const seen = [];
    global.fetch = vi.fn(async (url, opts) => {
      seen.push({ url, body: opts.body && JSON.parse(opts.body) });
      if (String(url).endsWith('/run')) {
        return { status: 200, json: async () => ({ id: 'pred-1' }) };
      }
      return { status: 200, json: async () => ({ status: 'completed', output: ['data:image/jpeg;base64,ZZ'] }) };
    });
    const mod = await import('../tryon.js');
    const app = makeApp(mod, async (body, opts) => mod.runTryOn(body, { ...opts, pollIntervalMs: 1 }));
    const res = await request(app).post('/manager/tryon').send(validBody());
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ image_base64: 'data:image/jpeg;base64,ZZ' });
    const submit = seen.find((s) => s.url.endsWith('/run'));
    expect(submit.body.model_name).toBe('tryon-v1.6');
    expect(submit.body.inputs.moderation_level).toBe('conservative');
    expect(submit.body.inputs.return_base64).toBe(true);
  });

  it('forces conservative moderation even if the client asks otherwise', async () => {
    const mod = await import('../tryon.js');
    let sent;
    global.fetch = vi.fn(async (url, opts) => {
      if (String(url).endsWith('/run')) { sent = JSON.parse(opts.body); return { status: 200, json: async () => ({ id: 'p' }) }; }
      return { status: 200, json: async () => ({ status: 'completed', output: ['data:image/jpeg;base64,ZZ'] }) };
    });
    const app = makeApp(mod, async (body, opts) => mod.runTryOn(body, { ...opts, pollIntervalMs: 1 }));
    await request(app).post('/manager/tryon').send(validBody({ moderation_level: 'none' }));
    expect(sent.inputs.moderation_level).toBe('conservative');
  });

  it('rejects a non-data-URI image without calling the provider', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn();
    const app = makeApp(mod, async (body, opts) => mod.runTryOn(body, { ...opts, pollIntervalMs: 1 }));
    const res = await request(app).post('/manager/tryon')
      .send(validBody({ model_image: 'https://evil.example/x.jpg' }));
    expect(res.status).toBe(400);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('rejects return_base64=false', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn();
    const app = makeApp(mod, async (body, opts) => mod.runTryOn(body, { ...opts, pollIntervalMs: 1 }));
    const res = await request(app).post('/manager/tryon').send(validBody({ return_base64: false }));
    expect(res.status).toBe(400);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('maps provider 429 to 429', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn(async () => ({ status: 429, json: async () => ({}) }));
    const app = makeApp(mod, async (body, opts) => mod.runTryOn(body, { ...opts, pollIntervalMs: 1 }));
    const res = await request(app).post('/manager/tryon').send(validBody());
    expect(res.status).toBe(429);
  });

  it('returns 503 when the key is missing', async () => {
    delete process.env.FASHN_API_KEY;
    const mod = await import('../tryon.js');
    global.fetch = vi.fn();
    const app = makeApp(mod, async (body, opts) => mod.runTryOn(body, { ...opts, pollIntervalMs: 1 }));
    const res = await request(app).post('/manager/tryon').send(validBody());
    expect(res.status).toBe(503);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('maps a failed prediction to 422', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn(async (url) => String(url).endsWith('/run')
      ? { status: 200, json: async () => ({ id: 'p' }) }
      : { status: 200, json: async () => ({ status: 'failed' }) });
    const app = makeApp(mod, async (body, opts) => mod.runTryOn(body, { ...opts, pollIntervalMs: 1 }));
    const res = await request(app).post('/manager/tryon').send(validBody());
    expect(res.status).toBe(422);
  });

  it('times out to 504 when the prediction never completes', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn(async (url) => String(url).endsWith('/run')
      ? { status: 200, json: async () => ({ id: 'p' }) }
      : { status: 200, json: async () => ({ status: 'processing' }) });
    const app = makeApp(mod, async (body, opts) => mod.runTryOn(body, { ...opts, pollIntervalMs: 1, maxPolls: 2 }));
    const res = await request(app).post('/manager/tryon').send(validBody());
    expect(res.status).toBe(504);
  });
});
