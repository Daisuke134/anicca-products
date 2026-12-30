const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeHit,
  applyHit,
  emptyState,
  recordHit,
  publicStats,
} = require('../site-hit-store');

const memoryStore = require('./memory-store');

test('normalizeHit accepts pageviews with attribution', () => {
  const hit = normalizeHit({
    t: 'pageview',
    path: '/affirmation-app/ja/shindan?x=1',
    utm_source: 'x',
    utm_medium: 'social',
    utm_campaign: 'spring',
    ref: 'newsletter',
  });
  assert.equal(hit.kind, 'pageview');
  assert.equal(hit.path, '/affirmation-app/ja/shindan');
  assert.equal(hit.utm_source, 'x');
  assert.equal(hit.utm_medium, 'social');
  assert.equal(hit.utm_campaign, 'spring');
  assert.equal(hit.ref, 'newsletter');
});

test('a new page keeps its count when hundreds of older pages are ahead of it', () => {
  const state = emptyState();
  const view = path => applyHit(state, normalizeHit({ t: 'pageview', path }));
  for (let i = 0; i < 500; i++) for (let n = 0; n < 3; n++) view(`/old/${i}`);
  view('/alternatives/freedom');
  view('/uses/morning-anxiety');
  view('/alternatives/freedom');
  assert.equal(state.paths['/alternatives/freedom'].count, 2);
  assert.equal(state.paths['/uses/morning-anxiety'].count, 1);
});

test('normalizeHit rejects unknown events and bad paths', () => {
  assert.equal(normalizeHit({ t: 'event', event: 'hack' }), null);
  assert.equal(normalizeHit({ t: 'pageview', path: 'https://evil.test' }), null);
});

test('six store destinations are tallied by UTC receipt without counting a second event', () => {
  const state = emptyState();
  const received = new Date('2026-12-27T23:59:59Z');
  const nextDay = new Date('2026-12-28T00:00:01Z');
  const ids = ['6755129214','6766485903','6759667221','6757726663','6762143790','6759514159'];
  const tap = {t:'event',event:'app_store_click',path:'/ja',ct:'site_honne'};
  for(const type of [...ids,'9999999999',' 6755129214',6755129214,null]) {
    applyHit(state, normalizeHit({...tap,type}), nextDay, received);
  }
  applyHit(state,normalizeHit({...tap,type:ids[0]}),nextDay);
  assert.deepEqual(state.site_store_clicks, {
    '2026-12-27':Object.fromEntries(ids.map(id=>[id,1])),
    '2026-12-28':{'6755129214':1},
  });
  assert.equal(state.total_pageviews,0);
  assert.equal(state.events.app_store_click,11);
  assert.equal(state.events['app_store_click:site_honne'],11);
  assert.deepEqual(state.home_store_clicks,{});
  const today = new Date().toISOString().slice(0,10);
  const stats = publicStats({site_store_clicks:{'2000-01-01':{'6755129214':7},[today]:{'6755129214':2,unknown:4,'6757726663':-2}}});
  assert.deepEqual(stats.site_store_clicks,{[today]:{'6755129214':2}});
});

test('a tagged home or elder tap is included once and must match the original source', () => {
  const state = emptyState();
  const at = new Date('2026-12-28T10:00:00Z');
  const tap = { t:'event', event:'app_store_click', type:'home_ja', path:'/ja', siteAppId:'6755129214' };
  for (const extra of [{}, {type:'seo_elder_index_ja', path:'/ja/affirmation-app/elder/'},
    {path:'/unknown'}, {siteAppId:'6759514159'}, {debug:true}]) {
    applyHit(state, normalizeHit({...tap, ...extra}), at);
  }
  assert.deepEqual(state.site_store_clicks, {'2026-12-28':{'6755129214':2}});
  assert.deepEqual(state.home_store_clicks, {'2026-12-28':{ja:1}});
  assert.deepEqual(state.elder_store_clicks, {'2026-12-28':{seo_elder_index_ja:1}});
  assert.equal(state.events.app_store_click,5);
});

test('normalizeHit namespaces result_view and app_store_click', () => {
  assert.equal(
    normalizeHit({ t: 'event', event: 'result_view', type: 'burnout' }).event,
    'result_view:burnout',
  );
  assert.equal(
    normalizeHit({ t: 'event', event: 'app_store_click', ct: 'shindan' }).event,
    'app_store_click:shindan',
  );
});

test('normalizes and aggregates sticker clicks by product and article', () => {
  const hit = normalizeHit({
    t: 'event',
    event: 'line_sticker_click',
    type: '37146107',
    ct: 'line-sticker-set-005-2026-10-12-22',
    path: '/blog/line-sticker-set-005-2026-10-12-22',
  });
  assert.ok(hit, 'official sticker CTA click should be accepted');
  assert.equal(hit.event, 'line_sticker_click:37146107:line-sticker-set-005-2026-10-12-22');
  const state = applyHit(emptyState(), hit);
  assert.equal(state.events[hit.event], 1);
  assert.equal(state.events.line_sticker_click, 1);
});

test('rejects malformed sticker click attribution', () => {
  assert.equal(normalizeHit({
    t: 'event', event: 'line_sticker_click', type: 'x',
    ct: 'line-sticker-set-005-2026-10-12-22',
  }), null);
  assert.equal(normalizeHit({
    t: 'event', event: 'line_sticker_click', type: '37146107',
    ct: 'not-a-sticker-article',
  }), null);
});

test('applyHit stores medium on a legacy pageview path entry', () => {
  let state = {
    total_pageviews: 0,
    paths: {
      '/affirmation-app/ja/shindan': {
        count: 0,
        utm_source: {},
        utm_campaign: {},
        ref: {},
      },
    },
    events: {},
    updated_at: null,
  };
  state = applyHit(
    state,
    normalizeHit({
      t: 'pageview',
      path: '/affirmation-app/ja/shindan',
      utm_source: 'tiktok',
      utm_medium: 'social',
    }),
  );
  state = applyHit(state, normalizeHit({ t: 'event', event: 'quiz_start' }));
  state = applyHit(
    state,
    normalizeHit({ t: 'event', event: 'result_view', type: 'burnout' }),
  );
  assert.equal(state.total_pageviews, 1);
  assert.equal(state.paths['/affirmation-app/ja/shindan'].count, 1);
  assert.equal(state.paths['/affirmation-app/ja/shindan'].utm_source.tiktok, 1);
  assert.equal(state.paths['/affirmation-app/ja/shindan'].utm_medium.social, 1);
  assert.equal(state.events.quiz_start, 1);
  assert.equal(state.events['result_view:burnout'], 1);
  assert.equal(state.events.result_view, 1);
});

test('attributes existing funnel events to source, medium, and campaign', () => {
  const hit = normalizeHit({
    t: 'event',
    path: '/monk',
    event: 'checkout_click',
    utm_source: 'x',
    utm_medium: 'social',
    utm_campaign: 'ai_monk_launch',
  });
  const state = applyHit(emptyState(), hit);

  assert.equal(state.events.checkout_click, 1);
  assert.equal(
    state.events_by_campaign['checkout_click|x|social|ai_monk_launch|'],
    1,
  );
  assert.equal(
    publicStats(state).events_by_campaign['checkout_click|x|social|ai_monk_launch|'],
    1,
  );
});

test('accepts the canonical funnel and aggregates the test campaign token', () => {
  const eventNames = [
    'onboarding_completed',
    'paywall_shown',
    'trial_started',
    'purchase_completed',
  ];
  const normalized = eventNames.map((event) => normalizeHit({ t: 'event', event }));
  assert.deepEqual(normalized.map((hit) => hit && hit.event), eventNames);

  const state = applyHit(emptyState(), normalizeHit({
    t: 'event',
    path: '/onboarding/paywall',
    event: 'paywall_shown',
    ct: 'test_codex_1027',
    utm_source: 'codex_test',
    utm_medium: 'qa',
    utm_campaign: 'test_codex_1027',
  }));
  assert.equal(state.events.paywall_shown, 1);
  assert.equal(
    state.events_by_campaign[
      'paywall_shown|codex_test|qa|test_codex_1027|test_codex_1027'
    ],
    1,
  );
});

test('keeps prototype-like UTM values as ordinary bounded map keys', () => {
  const state = applyHit(emptyState(), normalizeHit({
    t: 'pageview',
    path: '/monk',
    utm_medium: '__proto__',
  }));
  const values = state.paths['/monk'].utm_medium;

  assert.equal(Object.hasOwn(values, '__proto__'), true);
  assert.equal(values.__proto__, 1);
  assert.equal(Object.getPrototypeOf(values), Object.prototype);
});

test('recordHit persists via store', async () => {
  const store = memoryStore();
  const first = await recordHit(store, {
    t: 'pageview',
    path: '/',
    utm_campaign: 'launch',
  });
  assert.equal(first.ok, true);
  const second = await recordHit(store, { t: 'event', event: 'checkout_click' });
  assert.equal(second.ok, true);
  const snap = store.snapshot();
  assert.equal(snap.total_pageviews, 1);
  assert.equal(snap.events.checkout_click, 1);
  const pub = publicStats(snap);
  assert.equal(pub.total_pageviews, 1);
  assert.match(pub.note, /No cookies/);
});

test('game clicks count once without a pageview', () => {
  const state = applyHit(emptyState(), normalizeHit({t:'event',event:'game_link_click'}));
  assert.equal(state.events.game_link_click, 1);
  assert.equal(state.total_pageviews, 0);
});

test('home store clicks use sparse UTC days and expire even without another click', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-31T23:59:59Z') });
  const store = memoryStore({ events: { app_store_click: 5 } });
  const click = { t: 'event', event: 'app_store_click', type: 'home_en', path: '/' };
  await recordHit(store, click);
  await recordHit(store, { ...click, path: '/en' });
  t.mock.timers.tick(1000);
  await recordHit(store, { ...click, path: '/ja', type: 'home_ja' });
  const state = store.snapshot();
  assert.equal(state.events.app_store_click, 8);
  assert.deepEqual(publicStats(state).home_store_clicks, {
    '2026-12-31': { en: 2 }, '2027-01-01': { ja: 1 },
  });
  t.mock.timers.tick(30 * 86400000);
  assert.deepEqual(publicStats(state).home_store_clicks, { '2027-01-01': { ja: 1 } });
  await recordHit(store, { t: 'pageview', path: '/' });
  assert.deepEqual(store.snapshot().home_store_clicks, { '2027-01-01': { ja: 1 } });
});

test('elder story and index clicks count once, separately from home and redirects', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-31T23:59:59Z') });
  const store = memoryStore();
  const click = { t: 'event', event: 'app_store_click' };
  const story = { ...click, path: '/ja/affirmation-app/elder/second-arrow/', type: 'seo_elder-st-08-ja' };
  const pending = recordHit(store, story);
  t.mock.timers.tick(1000);
  await pending;
  await recordHit(store, { ...click, path: '/affirmation-app/elder/', type: 'seo_elder_index_en' });
  await recordHit(store, { ...click, path: '/ja', type: 'home_ja' });
  const stats = publicStats(store.snapshot());
  assert.equal(stats.events.app_store_click, 3);
  assert.equal(stats.total_pageviews, 0);
  assert.deepEqual(stats.elder_store_clicks, {
    '2026-12-31': { 'seo_elder-st-08-ja': 1 }, '2027-01-01': { seo_elder_index_en: 1 },
  });
  assert.deepEqual(stats.home_store_clicks, { '2027-01-01': { ja: 1 } });
  assert.equal(store.snapshot('anicca-store-redirects'), null);
  t.mock.timers.tick(30 * 86400000);
  const retained = { '2027-01-01': { seo_elder_index_en: 1 } };
  assert.deepEqual(publicStats(store.snapshot()).elder_store_clicks, retained);
  await recordHit(store, { t: 'pageview', path: '/' });
  assert.deepEqual(store.snapshot().elder_store_clicks, retained);
});

test('ebook checkouts require the published article, destination and redirect on the UTC receipt day', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-31T23:59:59Z') });
  const token = article => article.markdown.match(/\/go\/(e[ej]_[a-z2-7]{20})\)/)[1];
  const ja = token(require('../../../../data/research/ebook-ja-2026-12-17-02.json'));
  const en = token(require('../../../../data/research/ebook-en-2026-12-22-01.json'));
  const click = { t: 'event', event: 'checkout_click', utm_source: 'social', utm_medium: 'owned_redirect',
    path: '/achan', ct: 'ebook_achan_jp_checkout', utm_campaign: ja };
  const store = memoryStore();
  const pending = recordHit(store, click);
  t.mock.timers.tick(1000);
  await pending;
  await recordHit(store, { ...click, path: '/monk/', ct: 'ebook_monk_en_checkout', utm_campaign: en });
  for (const change of [{ path: '/achan?x' }, { path: '/monk' }, { ct: 'ebook_monk_en_checkout' },
    { utm_campaign: en }, { utm_campaign: ja + ' ' }, { utm_source: ' social' },
    { utm_medium: '' }, { event: 'checkout_success' }, { t: 'pageview' }]) {
    await recordHit(store, { ...click, ...change });
  }
  const state = store.snapshot();
  assert.deepEqual(state.ebook_checkout_clicks, { '2026-12-31': { [ja]: 1 }, '2027-01-01': { [en]: 1 } });
  t.mock.timers.tick(30 * 86400000);
  Object.assign(state.ebook_checkout_clicks['2027-01-01'], { [ja]: 1.5, other: 2 });
  assert.deepEqual(publicStats(state).ebook_checkout_clicks, { '2027-01-01': { [en]: 1 } });
});

test('elder attribution requires the exact four raw fields and a matching source', () => {
  const state = emptyState();
  const click = { t: 'event', event: 'app_store_click', path: '/ja/affirmation-app/elder/', type: 'seo_elder_index_ja' };
  for (const patch of [
    { path: click.path.slice(0, -1) }, { path: click.path + '?src=extra' }, { path: '/' },
    { path: '/ja/affirmation-app/elder/second-arrow/' }, { type: 'seo_elder_index_en' },
    { type: ' ' + click.type }, { type: null }, { path: undefined }, { ct: 'other' },
    { t: 'pageview' }, { event: 'game_link_click' }, { event: ' app_store_click' },
  ]) {
    applyHit(state, normalizeHit({ ...click, ...patch }));
  }
  assert.deepEqual(publicStats(state).elder_store_clicks, {});
  assert.equal(state.events['app_store_click:other'], 1);
});

test('only exact home click payloads count toward the daily map', () => {
  const state = emptyState();
  const click = { t: 'event', event: 'app_store_click', path: '/ja', type: 'home_ja' };
  for (const patch of [{ path: '/' }, { path: '/en' }, { path: '/ja?x=1' }, { path: '/blog' },
    { type: 'home_en' }, { type: ' home_ja' }, { event: 'game_link_click' }, { ct: 'other' },
    { type: 'anything' }, { day: '2026-12-01' }, { t: 'pageview' }]) {
    applyHit(state, normalizeHit({ ...click, ...patch }));
  }
  assert.deepEqual(publicStats(state).home_store_clicks, {});
  assert.equal(state.events['app_store_click:other'], 1);
});

test('a click received before UTC midnight preserves the next day already in storage', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-31T23:59:59Z') });
  const store = memoryStore({ home_store_clicks: { '2027-01-01': { ja: 1 } } });
  const pending = recordHit(store, { t: 'event', event: 'app_store_click', type: 'home_en', path: '/' });
  t.mock.timers.tick(1000);
  await pending;
  assert.deepEqual(publicStats(store.snapshot()).home_store_clicks, {
    '2026-12-31': { en: 1 }, '2027-01-01': { ja: 1 },
  });
});

test('concurrent locale clicks keep both daily and total counts', async () => {
  const store = memoryStore();
  await Promise.all(['en', 'ja'].map(lang => recordHit(store, {
    t: 'event', event: 'app_store_click', path: '/' + lang, type: 'home_' + lang,
  })));
  const state = store.snapshot();
  assert.equal(state.events.app_store_click, 2);
  assert.deepEqual(Object.values(state.home_store_clicks), [{ en: 1, ja: 1 }]);
});

test('retry only confirmed conflicts, at most three attempts', async () => {
  for (const failure of ['conflict', 'no etag', 'read', 'write']) {
    let reads = 0, writes = 0;
    const store = {
      async getWithMetadata() {
        reads++;
        if (failure === 'read') throw new Error('offline');
        return { data: emptyState(), etag: failure === 'no etag' ? undefined : 'v1' };
      },
      async setJSON() {
        writes++;
        if (failure === 'write') throw new Error('result unknown');
        return { modified: false };
      },
    };
    await assert.rejects(recordHit(store, { t: 'pageview', path: '/' }));
    assert.equal(reads, failure === 'conflict' ? 3 : 1, failure);
    assert.equal(writes, { conflict: 3, 'no etag': 0, read: 0, write: 1 }[failure], failure);
  }
});

test('support email clicks count by exact language without extra fields or pageviews', () => {
  const state = emptyState();
  for (const lang of ['ja', 'en']) {
    const click = {t: 'event', event: 'support_email_click', path: '/support/' + lang};
    const hit = normalizeHit(click);
    assert.ok(hit);
    applyHit(state, hit);
    for (const invalid of [
      {path: '/support'}, {path: '/support/de'}, {path: '/support/ja?ref=other'},
      {ct: 'other'}, {ref: 'other'}, {event: ' support_email_click'}, {path: ['/support/en']},
    ]) assert.equal(normalizeHit({...click, ...invalid}), null);
  }
  assert.equal(state.total_pageviews, 0);
  assert.deepEqual(publicStats(state).events, {
    support_email_click: 2, 'support_email_click:ja': 1, 'support_email_click:en': 1,
  });
});
