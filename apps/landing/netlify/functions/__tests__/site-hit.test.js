const { test } = require('node:test');
const assert = require('node:assert/strict');
const { hitHandler } = require('../hit.js');
const { statsHandler } = require('../stats.js');

function memoryStore(seed) {
  let data = seed || null;
  return {
    async get(_key, opts) {
      if (!data) return null;
      return opts && opts.type === 'json' ? structuredClone(data) : data;
    },
    async setJSON(_key, value) {
      data = structuredClone(value);
    },
    snapshot() {
      return structuredClone(data);
    },
  };
}

test('hit records pageview and stats returns aggregates', async () => {
  const store = memoryStore();
  const getStore = () => store;
  let connected = false;
  const connectLambda = () => {
    connected = true;
  };

  const hit = await hitHandler(
    {
      httpMethod: 'POST',
      body: JSON.stringify({
        t: 'pageview',
        path: '/affirmation-app/ja/shindan',
        utm_source: 'x',
      }),
    },
    { getStore, connectLambda },
  );
  assert.equal(hit.statusCode, 204);
  assert.equal(connected, true);

  await hitHandler(
    {
      httpMethod: 'GET',
      queryStringParameters: { t: 'event', event: 'quiz_start' },
    },
    { getStore, connectLambda },
  );

  const stats = await statsHandler(
    { httpMethod: 'GET', queryStringParameters: {} },
    { getStore, connectLambda, env: {} },
  );
  assert.equal(stats.statusCode, 200);
  const body = JSON.parse(stats.body);
  assert.equal(body.ok, true);
  assert.equal(body.total_pageviews, 1);
  assert.equal(body.events.quiz_start, 1);
  assert.equal(body.paths['/affirmation-app/ja/shindan'].utm_source.x, 1);
});

test('stats requires key when STATS_KEY is set', async () => {
  const store = memoryStore({
    total_pageviews: 3,
    paths: {},
    events: {},
    updated_at: '2026-01-01T00:00:00.000Z',
  });
  const connectLambda = () => {};
  const denied = await statsHandler(
    { httpMethod: 'GET', queryStringParameters: {} },
    { getStore: () => store, connectLambda, env: { STATS_KEY: 'secret' } },
  );
  assert.equal(denied.statusCode, 401);

  const ok = await statsHandler(
    { httpMethod: 'GET', queryStringParameters: { key: 'secret' } },
    { getStore: () => store, connectLambda, env: { STATS_KEY: 'secret' } },
  );
  assert.equal(ok.statusCode, 200);
  assert.equal(JSON.parse(ok.body).total_pageviews, 3);
});

const { createHash } = require('node:crypto');
const { recordAniccaRedirect, recordHit } = require('../_lib/site-hit-store');
const registered = require('../_lib/anicca-redirect-codes.json');
const digest = code => createHash('sha256').update(code).digest('hex');

test('separate human redirects by UTC receipt day, keep registered keys only and never count /hit', async () => {
  const data = new Map();
  const store = {
    get: async (key, opts) => {
      if (key !== 'counters') assert.equal(opts.consistency, 'strong');
      return structuredClone(data.get(key));
    },
    setJSON: async (key, value) => data.set(key, structuredClone(value)),
  };
  const read = async () => JSON.parse((await statsHandler(
    { httpMethod: 'GET' }, { getStore: () => store, connectLambda() {}, env: {} }
  )).body);
  const code = 'ig_anicca.en_twin88';
  const key = digest(code);
  assert.ok(registered.includes(key));
  assert.equal(new Set(registered).size, registered.length);
  assert.ok(registered.every(s => /^[a-f0-9]{64}$/.test(s)));
  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);
  const day = delta => new Date(+now + delta).toISOString().slice(0, 10);
  const input = 'not-a-campaign@example.invalid';
  await recordAniccaRedirect(store, code, new Date(+now - 31 * 86400000));
  await recordAniccaRedirect(store, code, new Date(+now - 1));
  await recordAniccaRedirect(store, code, new Date(+now - 1));
  await recordAniccaRedirect(store, input, now);
  await recordAniccaRedirect(store, code.toUpperCase(), now);
  await recordAniccaRedirect(store, '__proto__', now);
  const stored = JSON.stringify([...data]);
  for (const item of [input, code, digest(input), '__proto__', day(-31 * 86400000)]) {
    assert.equal(stored.includes(item), false);
  }
  await recordHit(store, { t: 'event', event: 'app_store_click', path: '/', ct: key });
  const stats = await read();
  assert.deepEqual(stats.anicca_redirect_codes, registered);
  assert.deepEqual(stats.anicca_redirect_clicks, { [day(-1)]: { [key]: 2 }, [day(0)]: { other: 3 } });
  assert.equal(stats.events.app_store_click, 1);
  assert.deepEqual(stats.home_store_clicks, {});
});

test('missing redirect data is distinct from a working empty store and never breaks site counters', async () => {
  const get = async failed => JSON.parse((await statsHandler({ httpMethod: 'GET' }, {
    getStore: () => ({ get: async key => {
      if (key === 'counters') return { total_pageviews: 8 };
      if (failed) throw new Error('unavailable');
      return null;
    } }),
    connectLambda() {}, env: {},
  })).body);
  assert.deepEqual((await get(false)).anicca_redirect_clicks, {});
  const failed = await get(true);
  assert.equal(failed.total_pageviews, 8);
  assert.equal(failed.anicca_redirect_clicks, undefined);
});

test('a stalled optional read cannot block existing web statistics', { timeout: 1500 }, async () => {
  const result = await statsHandler({ httpMethod: 'GET' }, {
    getStore: () => ({ get: async key => key === 'counters'
      ? { total_pageviews: 4 } : new Promise(() => {}) }),
    connectLambda() {}, env: {},
  });
  const body = JSON.parse(result.body);
  assert.equal(body.total_pageviews, 4);
  assert.equal(body.anicca_redirect_clicks, undefined);
});

test('the installed Blobs SDK can read and increment in a classic function context', async t => {
  const { connectLambda, getStore } = require('@netlify/blobs');
  const { loadAniccaRedirects } = require('../_lib/site-hit-store');
  let saved;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(new URL(url).hostname, 'edge.invalid');
    if (options.method.toUpperCase() === 'PUT') {
      saved = options.body;
      return new Response(null, { status: 200 });
    }
    assert.equal(options.method.toUpperCase(), 'GET');
    return saved ? new Response(saved) : new Response(null, { status: 404 });
  });
  connectLambda({
    headers: { 'x-nf-site-id': 'site', 'x-nf-deploy-id': 'deploy' },
    blobs: Buffer.from(JSON.stringify({ url: 'https://edge.invalid', token: 'fixture' })).toString('base64'),
  });
  const store = getStore('site-stats');
  const received = new Date();
  await recordAniccaRedirect(store, 'unknown', received);
  assert.deepEqual(await loadAniccaRedirects(store), { [received.toISOString().slice(0, 10)]: { other: 1 } });
});
