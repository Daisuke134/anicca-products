import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import express from 'express';
import request from 'supertest';

// Issue Daisuke134/anicca-ops#1399 — relay contract, auth, and spending-cap tests.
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

function makeApp(mod, runImpl, { configOverrides = {}, store } = {}) {
  const config = {
    ok: true,
    deviceDailyLimit: 3,
    globalDailyLimit: 100,
    globalDailyCapUsd: 7.5,
    appToken: 'app-token',
    ...configOverrides,
  };
  const app = express();
  app.use(express.json({ limit: '2mb' }));
  const resolvedStore = store ?? mod.createMemoryTryOnStore();
  app.use('/manager/tryon', mod.tryOnRouter({ run: runImpl, store: resolvedStore, config }));
  return { app, store: resolvedStore };
}

function post(app, body = validBody(), { token = 'app-token', device = 'dev-1' } = {}) {
  let req = request(app).post('/manager/tryon');
  if (token !== null) req = req.set('Authorization', `Bearer ${token}`);
  if (device !== null) req = req.set('X-Client-Device', device);
  return req.send(body);
}

const realRun = (mod, extra = {}) => async (body, opts) =>
  mod.runTryOn(body, { ...opts, pollIntervalMs: 1, ...extra });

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
    const { app } = makeApp(mod, realRun(mod));
    const res = await post(app);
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
    const { app } = makeApp(mod, realRun(mod));
    await post(app, validBody({ moderation_level: 'none' }));
    expect(sent.inputs.moderation_level).toBe('conservative');
  });

  it('rejects a non-data-URI image without calling the provider', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn();
    const { app, store } = makeApp(mod, realRun(mod));
    const res = await post(app, validBody({ model_image: 'https://evil.example/x.jpg' }));
    expect(res.status).toBe(400);
    expect(global.fetch).not.toHaveBeenCalled();
    expect(store.reservations.size).toBe(0);
  });

  it('rejects return_base64=false', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn();
    const { app } = makeApp(mod, realRun(mod));
    const res = await post(app, validBody({ return_base64: false }));
    expect(res.status).toBe(400);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('maps provider 429 to 429 and releases the non-billable slot', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn(async () => ({ status: 429, json: async () => ({}) }));
    const { app, store } = makeApp(mod, realRun(mod), {
      configOverrides: { globalDailyLimit: 1, deviceDailyLimit: 1 },
    });
    const res = await post(app);
    expect(res.status).toBe(429);
    expect([...store.reservations.values()][0].status).toBe('released');
  });

  it('returns 503 when the key is missing and reserves nothing', async () => {
    delete process.env.FASHN_API_KEY;
    const mod = await import('../tryon.js');
    global.fetch = vi.fn();
    const { app, store } = makeApp(mod, realRun(mod));
    const res = await post(app);
    expect(res.status).toBe(503);
    expect(global.fetch).not.toHaveBeenCalled();
    expect(store.reservations.size).toBe(0);
  });

  it('maps a failed prediction to 422', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn(async (url) => String(url).endsWith('/run')
      ? { status: 200, json: async () => ({ id: 'p' }) }
      : { status: 200, json: async () => ({ status: 'failed' }) });
    const { app } = makeApp(mod, realRun(mod));
    const res = await post(app);
    expect(res.status).toBe(422);
  });

  it('times out to 504 when the prediction never completes', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn(async (url) => String(url).endsWith('/run')
      ? { status: 200, json: async () => ({ id: 'p' }) }
      : { status: 200, json: async () => ({ status: 'processing' }) });
    const { app } = makeApp(mod, realRun(mod, { maxPolls: 2 }));
    const res = await post(app);
    expect(res.status).toBe(504);
  });
});

describe('try-on auth', () => {
  beforeEach(() => { process.env.FASHN_API_KEY = 'test-key'; });

  it('rejects a wrong app token without calling the provider', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn();
    const { app, store } = makeApp(mod, realRun(mod));
    const res = await post(app, validBody(), { token: 'wrong-token' });
    expect(res.status).toBe(401);
    expect(global.fetch).not.toHaveBeenCalled();
    expect(store.reservations.size).toBe(0);
  });

  it('requires a device id', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn();
    const { app } = makeApp(mod, realRun(mod));
    const res = await post(app, validBody(), { device: null });
    expect(res.status).toBe(400);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('fails closed when config is invalid', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn();
    const { app } = makeApp(mod, realRun(mod), { configOverrides: { ok: false } });
    const res = await post(app);
    expect(res.status).toBe(503);
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

describe('try-on config', () => {
  it('defaults to 3 per device and 100/day = $7.50 hard cap', async () => {
    const mod = await import('../tryon.js');
    const cfg = mod.readTryOnConfig({ TRYON_APP_TOKEN: 'tok' });
    expect(cfg).toEqual({
      ok: true,
      deviceDailyLimit: 3,
      globalDailyLimit: 100,
      globalDailyCapUsd: 7.5,
      appToken: 'tok',
    });
  });

  it.each([
    ['abc'], ['0'], ['-1'], ['1.5'], ['1e2'], ['101'], ['500'],
  ])('rejects bad global limit %s (fails closed, never $37.50/day)', async (value) => {
    const mod = await import('../tryon.js');
    const cfg = mod.readTryOnConfig({ TRYON_APP_TOKEN: 'tok', TRYON_GLOBAL_DAILY_LIMIT: value });
    expect(cfg.ok).toBe(false);
  });

  it.each([['abc'], ['0'], ['101']])('rejects bad device limit %s', async (value) => {
    const mod = await import('../tryon.js');
    const cfg = mod.readTryOnConfig({ TRYON_APP_TOKEN: 'tok', TRYON_DAILY_LIMIT: value });
    expect(cfg.ok).toBe(false);
  });

  it('requires the app token', async () => {
    const mod = await import('../tryon.js');
    expect(mod.readTryOnConfig({}).ok).toBe(false);
  });

  it('uses JST midnight for the day key', async () => {
    const mod = await import('../tryon.js');
    expect(mod.jstDayKey(new Date('2026-12-29T14:59:59Z'))).toBe('2026-12-29');
    expect(mod.jstDayKey(new Date('2026-12-29T15:00:00Z'))).toBe('2026-12-30');
  });
});

describe('try-on spending cap', () => {
  beforeEach(() => { process.env.FASHN_API_KEY = 'test-key'; });

  it('stops the 4th generation per device per day (free quota 3)', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn();
    let calls = 0;
    const { app } = makeApp(mod, async () => { calls += 1; return { image_base64: 'data:image/jpeg;base64,AA' }; });
    expect((await post(app)).status).toBe(200);
    expect((await post(app)).status).toBe(200);
    expect((await post(app)).status).toBe(200);
    expect((await post(app)).status).toBe(429);
    expect(calls).toBe(3);
  });

  it('stops the global cap across devices and never calls the provider past it', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn();
    let calls = 0;
    const { app, store } = makeApp(mod, async () => { calls += 1; return { image_base64: 'data:image/jpeg;base64,AA' }; }, {
      configOverrides: { globalDailyLimit: 2, deviceDailyLimit: 5 },
    });
    expect((await post(app, validBody(), { device: 'dev-a' })).status).toBe(200);
    expect((await post(app, validBody(), { device: 'dev-b' })).status).toBe(200);
    expect((await post(app, validBody(), { device: 'dev-c' })).status).toBe(429);
    expect(calls).toBe(2);
    expect(store.reservations.size).toBe(2);
  });

  it('releases the slot after an explicit provider failure (confirmed non-billable)', async () => {
    const mod = await import('../tryon.js');
    let runs = 0;
    global.fetch = vi.fn(async (url) => {
      if (String(url).endsWith('/run')) {
        runs += 1;
        return { status: 200, json: async () => ({ id: `p${runs}` }) };
      }
      if (runs === 1) return { status: 200, json: async () => ({ status: 'failed' }) };
      return { status: 200, json: async () => ({ status: 'completed', output: ['data:image/jpeg;base64,OK'] }) };
    });
    const { app } = makeApp(mod, realRun(mod), {
      configOverrides: { globalDailyLimit: 1, deviceDailyLimit: 1 },
    });
    expect((await post(app)).status).toBe(422);
    expect((await post(app)).status).toBe(200);
    expect(runs).toBe(2);
  });

  it('does NOT release the slot on timeout (provider may still bill)', async () => {
    const mod = await import('../tryon.js');
    let submits = 0;
    global.fetch = vi.fn(async (url) => {
      if (String(url).endsWith('/run')) {
        submits += 1;
        return { status: 200, json: async () => ({ id: 'p' }) };
      }
      return { status: 200, json: async () => ({ status: 'processing' }) };
    });
    const { app } = makeApp(mod, realRun(mod, { maxPolls: 1 }), {
      configOverrides: { globalDailyLimit: 1, deviceDailyLimit: 1 },
    });
    expect((await post(app)).status).toBe(504);
    expect((await post(app)).status).toBe(429);
    expect(submits).toBe(1);
  });

  it('does NOT release the slot on a network error after submit', async () => {
    const mod = await import('../tryon.js');
    global.fetch = vi.fn(async () => { throw new Error('socket hang up'); });
    const { app } = makeApp(mod, realRun(mod), {
      configOverrides: { globalDailyLimit: 1, deviceDailyLimit: 1 },
    });
    expect((await post(app)).status).toBe(502);
    expect((await post(app)).status).toBe(429);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('a late release from yesterday never frees today (no cross-day leak)', async () => {
    const mod = await import('../tryon.js');
    const store = mod.createMemoryTryOnStore();
    const a = await store.reserve({ id: 'A', day: '2026-12-28', deviceId: 'd1', globalLimit: 1, deviceLimit: 1 });
    expect(a.ok).toBe(true);
    const b = await store.reserve({ id: 'B', day: '2026-12-29', deviceId: 'd1', globalLimit: 1, deviceLimit: 1 });
    expect(b.ok).toBe(true);
    expect(await store.release({ id: 'A', day: '2026-12-28' })).toBe(true);
    expect(await store.release({ id: 'A', day: '2026-12-28' })).toBe(false);
    const c = await store.reserve({ id: 'C', day: '2026-12-29', deviceId: 'd1', globalLimit: 1, deviceLimit: 1 });
    expect(c.ok).toBe(false);
  });
});
