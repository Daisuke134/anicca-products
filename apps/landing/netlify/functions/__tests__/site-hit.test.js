const { test } = require('node:test');
const assert = require('node:assert/strict');
const { hitHandler } = require('../hit.js');
const { statsHandler } = require('../stats.js');

const memoryStore = require('../_lib/__tests__/memory-store');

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
  const store = memoryStore();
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
  const campaigns = ['app_friend', 'app_jar', 'app_seven',
    'instagram_monk.mujo_bio', 'instagram_anicca.app_bio',
    'li-daisuke-narita-20261229-1230', 'li-daisuke-narita-20261229-2030',
    'li-daisuke-narita-20261229-2300', 'li-daisuke-narita-20261230-1130'];
  for (const ct of campaigns) await recordAniccaRedirect(store, ct, now);
  const stored = JSON.stringify(store.snapshot('anicca-store-redirects'));
  for (const item of [input, code, ...campaigns, digest(input), '__proto__', day(-31 * 86400000)]) {
    assert.equal(stored.includes(item), false);
  }
  await recordHit(store, { t: 'event', event: 'app_store_click', path: '/', ct: key });
  const stats = await read();
  assert.deepEqual(stats.anicca_redirect_codes, registered);
  assert.deepEqual(stats.anicca_redirect_clicks, {
    [day(-1)]: { [key]: 2 },
    [day(0)]: { other: 3, ...Object.fromEntries(campaigns.map(ct => [digest(ct), 1])) },
  });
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
  const empty = await get(false);
  assert.deepEqual(empty.anicca_redirect_clicks, {});
  assert.deepEqual(empty.anicca_store_door, { views: {}, presses: {} });
  const failed = await get(true);
  assert.equal(failed.total_pageviews, 8);
  assert.equal(failed.anicca_redirect_clicks, undefined);
  assert.equal(failed.anicca_store_door, undefined);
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

function classicStore() {
  const { connectLambda, getStore } = require('@netlify/blobs');
  const { openCounterStore } = require('../_lib/site-hit-store');
  connectLambda({
    headers: { 'x-nf-site-id': 'site', 'x-nf-deploy-id': 'deploy' },
    blobs: Buffer.from(JSON.stringify({ url: 'https://edge.invalid', token: 'fixture' })).toString('base64'),
  });
  return openCounterStore(getStore);
}

test('the installed Blobs SDK can read and increment in a classic function context', async t => {
  const { loadAniccaRedirects } = require('../_lib/site-hit-store');
  let saved;
  const conditions = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(new URL(url).hostname, 'edge.invalid');
    if (options.method.toUpperCase() === 'PUT') {
      const headers = new Headers(options.headers);
      conditions.push([headers.get('if-none-match'), headers.get('if-match')]);
      saved = options.body;
      return new Response(null, { status: 200 });
    }
    assert.equal(options.method.toUpperCase(), 'GET');
    return saved ? new Response(saved, { headers: { etag: '"v1"' } }) : new Response(null, { status: 404 });
  });
  const store = classicStore();
  const received = new Date();
  await recordAniccaRedirect(store, 'unknown', received);
  await recordAniccaRedirect(store, 'unknown', received);
  assert.deepEqual(conditions, [['*', null], [null, '"v1"']]);
  assert.deepEqual(await loadAniccaRedirects(store), { [received.toISOString().slice(0, 10)]: { other: 2 } });
});

test('concurrent redirects keep both distinct and repeated campaign clicks', async () => {
  const store = memoryStore();
  const now = new Date();
  const codes = ['ig_ani.cca1234_twin88', 'ig_anicca.en_twin88'];
  for (const pair of [codes, [codes[0], codes[0]]]) {
    await Promise.all(pair.map(code => recordAniccaRedirect(store, code, now)));
  }
  assert.deepEqual(store.snapshot('anicca-store-redirects'), {
    [now.toISOString().slice(0, 10)]: { [digest(codes[0])]: 3, [digest(codes[1])]: 1 },
  });
});

for (const failure of ['lost response', '403', '429', '503']) {
  test('classic SDK sends a single PUT on ' + failure, async t => {
    // Accelerate the SDK's retry delays without replacing its request logic.
    const delays = t.mock.method(globalThis, 'setTimeout', fn => queueMicrotask(fn));
    let puts = 0;
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      assert.equal(new URL(url).hostname, 'edge.invalid');
      if (options.method.toUpperCase() === 'GET') return new Response(null, { status: 404 });
      assert.equal(options.method.toUpperCase(), 'PUT');
      if (++puts > 1) return new Response(null, { status: 412 });
      if (failure === 'lost response') throw new Error('response lost after write');
      return new Response(null, { status: Number(failure) });
    });
    await assert.rejects(recordAniccaRedirect(classicStore(), 'unknown', new Date()));
    assert.equal(puts, 1);
    assert.equal(delays.mock.callCount(), 0);
  });
}

test('hit returns 503 on a storage error without exposing details', async () => {
  const result = await hitHandler(
    { httpMethod: 'GET', queryStringParameters: { t: 'pageview', path: '/ja' } },
    { getStore: () => ({ getWithMetadata() { throw new Error('private'); } }), connectLambda() {} },
  );
  assert.equal(result.statusCode, 503);
  assert.deepEqual(JSON.parse(result.body), { ok: false, error: 'blobs_unavailable' });
});

test('blog terminal events require same-origin POST without URL parameters', async () => {
  const store = memoryStore();
  const getStore = () => store;
  const body = JSON.stringify({t:'event', event:'blog_end', type:'end', path:'/blog/ebook-en-2026-12-29-04'});
  const good = {httpMethod:'POST', headers:{origin:'https://aniccaai.com'}, body};
  for (const event of [{...good,headers:{}}, {...good,headers:{origin:'https://example.org'}},
        {...good,queryStringParameters:{preview:'y'}}, {httpMethod:'GET',queryStringParameters:JSON.parse(body)}]) {
    assert.equal((await hitHandler(event,{getStore})).statusCode,400);
  }
  assert.equal((await hitHandler(good,{getStore})).statusCode,204);
  const stats = await statsHandler({httpMethod:'GET'},{getStore,env:{}});
  const data = JSON.parse(stats.body);
  assert.deepEqual(Object.values(data.blog_end),[{'ebook-en-2026-12-29-04:end':1}]);
  assert.equal(data.total_pageviews,0);
});
