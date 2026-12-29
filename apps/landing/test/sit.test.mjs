import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import counters from '../netlify/functions/_lib/site-hit-store.js';
import memoryStore from '../netlify/functions/_lib/__tests__/memory-store.js';

const html = readFileSync(new URL('../public/sit/index.html', import.meta.url), 'utf8');
function page(search, gtag, share) {
  const nodes = Object.fromEntries([...html.matchAll(/ id="(\w+)"/g)].map(([, id]) =>
    [id, { style: {}, toggleAttribute() {}, focus() { this.focused = true; }, remove() { this.removed = true; } }]));
  function audio(src) {
    return {
      src, play: async () => {}, pause() {},
      cloneNode() { return audio(this.src); },
      replaceWith(next) { nodes.a = next; },
    };
  }
  nodes.a = audio();
  const requests = [];
  const document = { documentElement: {}, getElementById: id => nodes[id], querySelectorAll: () => [] };
  const navigator = { language: 'en', share, sendBeacon(url, body) {
    assert.equal(url, '/.netlify/functions/hit');
    requests.push(body.text().then(JSON.parse));
    return true;
  }};
  runInNewContext(html.split('<script>')[1].split('</script>')[0], {
    document, location: { search }, navigator, Blob, URLSearchParams, performance, setTimeout, clearTimeout, gtag,
  });
  return Object.assign(nodes, { requests });
}

test('only a successful start reports the allowlisted source, without changing the store campaign', async () => {
  for (const [query, source] of [
    ['?lang=ja&from=elder&private=secret', 'elder'],
    ['?lang=en&from=home', 'home'],
    ['?lang=en&from=dailydhamma', 'dailydhamma'],
    ['?from=dailydhamma&from=partner', ''],
    ['?from=dailydhamma&ct=sit-friend', 'friend'],
    ['?from=elder&ct=sit-friend', 'friend'],
    ['?from=home&from=elder', ''],
    ['?from=android&from=home', ''],
    ['?from=android-extra', ''],
    ['?from=android&ct=sit-friend', 'friend'],
    ['?from=private&ct=secret', ''],
    ['', ''],
  ]) {
    const events = [];
    const sit = page(query, (...args) => events.push(args));
    assert.equal(events.length, 0);
    await sit.go.onclick();
    assert.equal(events.length, 1);
    const [command, name, fields] = events[0];
    assert.equal(command, 'event');
    assert.equal(name, 'sit_start');
    assert.deepEqual(Object.keys(fields).sort(), ['page_location', 'page_referrer']);
    assert.equal(fields.page_location, 'https://aniccaai.com/sit/start' + (source ? '?from=' + source : ''));
    assert.equal(fields.page_referrer, '');
    assert.equal(sit.app.href, '/go/anicca?ct=' + (source === 'friend' ? 'sit-friend' : 'sit-1min'));
    reachEnd(sit.a, ranges([0, 64]));
    const hits = await Promise.all(sit.requests);
    assert.deepEqual(hits.map(x => x.path), ['/sit', '/sit/start', '/sit/done']);
    const stats = hits.reduce((s, h) => counters.applyHit(s, counters.normalizeHit(h)), counters.emptyState());
    assert.equal(stats.total_pageviews, 3);
    for (const path of ['/sit', '/sit/start', '/sit/done']) {
      assert.deepEqual(stats.paths[path].ref, ['elder', 'home', 'dailydhamma'].includes(source) ? { ['sit-' + source]: 1 } : {});
    }
  }
});

test('the secondary recorded group sit link carries only the rendered language and allowed flags', async () => {
  for (const [query, expected] of [
    ['?lang=ja&from=partner&diagnostic=1&name=private', 'lang=ja&from=partner&diagnostic=1'],
    ['?lang=en&from=partner', 'lang=en&from=partner'],
    ['?lang=en&from=dailydhamma&diagnostic=1', 'lang=en&diagnostic=1'],
    ['?lang=ja&from=android', 'lang=ja&from=android'],
    ['?from=android&diagnostic=1', 'lang=en&from=android&diagnostic=1'],
    ['?lang=ja&from=partner&ct=sit-friend', 'lang=ja'],
    ['?lang=ja&from=partner&from=android&diagnostic=1', 'lang=ja&diagnostic=1'],
    ['?lang=unknown&from=elder&diagnostic=0', 'lang=en'],
    ['', 'lang=en'],
  ]) {
    const sit = page(query);
    assert.equal(sit.live.href, '/sit/live/?' + expected);
    assert.equal(sit.live.textContent, expected.startsWith('lang=ja')
      ? 'みんなと同じ時刻に座る（録音）' : 'Sit together at the same time (recorded)');
    assert.deepEqual((await Promise.all(sit.requests)).map(h => h.path),
      expected.includes('diagnostic=1') ? [] : ['/sit']);
  }
});

test('diagnostics and friend links win even after an unrelated value', async () => {
  const preview = page('?from=partner&diagnostic=0&diagnostic=1');
  await preview.go.onclick();
  assert.equal(preview.requests.length, 0);
  assert.equal(preview.live.href, '/sit/live/?lang=en&from=partner&diagnostic=1');
  assert.equal(preview.app.href, '/go/anicca?ct=sit-1min&diagnostic=1');
  const friend = page('?from=partner&ct=x&ct=sit-friend');
  assert.equal((await friend.requests[0]).ref, undefined);
  assert.equal(friend.live.href, '/sit/live/?lang=en');
  assert.equal(friend.app.href, '/go/anicca?ct=sit-friend');
});

test('partner sessions count only the rendered language in first-party aggregates', async () => {
  for (const [query, ref] of [
    ['?from=partner&lang=ja&name=secret', 'sit-partner-ja'],
    ['?from=partner&lang=en', 'sit-partner-en'],
    ['?from=partner&lang=constructor', 'sit-partner-en'],
    ['?from=partner&from=partner', undefined],
    ['?from=partner&ct=sit-friend', undefined],
  ]) {
    const sit = page(query, undefined, async () => {});
    await sit.go.onclick();
    reachEnd(sit.a, ranges([0, 64]));
    await sit.sh.onclick();
    const hits = await Promise.all(sit.requests);
    assert.deepEqual(hits.map(h => h.path), ['/sit', '/sit/start', '/sit/done', '/sit/share']);
    const stats = hits.reduce((s, h) => counters.applyHit(s, counters.normalizeHit(h)), counters.emptyState());
    for (const h of hits) assert.deepEqual(stats.paths[h.path].ref, ref ? { [ref]: 1 } : {});
    assert.ok(!JSON.stringify(hits).includes('secret'));
  }
  const check = page('?from=partner&lang=ja&diagnostic=1', undefined, async () => {});
  await check.go.onclick();
  reachEnd(check.a, ranges([0, 64]));
  await check.sh.onclick();
  assert.equal(check.requests.length, 0);
});

test('Android can finish, share and replay in both languages without returning to the store', async () => {
  for (const lang of ['ja', 'en']) {
    const events = [], shares = [];
    const sit = page('?lang=' + lang + '&from=android&ct=unknown&private=secret',
      (...args) => events.push(args), async data => shares.push(data.url));
    assert.equal(sit.a.src, '/sit/' + lang + '.mp3');
    assert.equal(sit.app.href, undefined);
    assert.equal(sit.store.removed, true);
    assert.match(html, /<div id="store"><h2 data-t="g"[^>]*><\/h2><p data-t="p"><\/p><a [^>]*id="app"[^>]*><\/a><\/div>/);
    assert.equal(events.length, 0);
    await sit.go.onclick();
    reachEnd(sit.a, ranges([0, 64]));
    assert.equal(sit.s2.hidden, false);
    assert.equal(sit.cap2.focused, true);
    await sit.sh.onclick();
    assert.deepEqual(shares, ['https://aniccaai.com/sit/?ct=sit-friend']);
    await sit.re.onclick();
    assert.equal(sit.s1.hidden, false);
    assert.deepEqual(events.map(([cmd, name, data]) => [cmd, name, data.page_location, data.page_referrer]),
      Array(2).fill(['event', 'sit_start', 'https://aniccaai.com/sit/start?from=android', '']));
    assert.deepEqual(await Promise.all(sit.requests),
      ['/sit', '/sit/start', '/sit/done', '/sit/share', '/sit/start'].map(path =>
        ({ t: 'pageview', path, ct: 'sit-1min', ref: 'sit-android' })));
  }
});

test('reported starts exclude failed and superseded attempts, even across retries', async () => {
  const events = [];
  const sit = page('?from=elder', (...args) => events.push(args));
  sit.a.play = async () => { throw Error('unavailable'); };
  await sit.go.onclick();
  let resolve;
  const pending = new Promise(done => { resolve = done; });
  // The next attempt clones a fresh audio element.
  const make = sit.a.cloneNode.bind(sit.a);
  sit.a.cloneNode = () => ({ ...make(), play: () => pending });
  const stopped = sit.go.onclick();
  sit.stop.onclick();
  resolve();
  await stopped;
  assert.equal(events.length, 0);
  await sit.go.onclick();
  assert.equal(events.length, 1);
});

test('blocked analytics cannot prevent the sit or its first-party count', async () => {
  const sit = page('?from=home', () => { throw Error('analytics blocked'); });
  await sit.go.onclick();
  assert.equal(sit.s1.hidden, false);
  assert.deepEqual((await Promise.all(sit.requests)).map(x => x.path), ['/sit', '/sit/start']);
});

test('playback rejection and stopping cannot complete a sit', async () => {
  const sit = page('?ct=private&lang=constructor');
  const { go, stop, a, s0, requests } = sit;
  assert.equal(a.src, '/sit/en.mp3');
  a.play = async () => { throw Error('playback denied'); };
  await go.onclick();
  assert.equal(s0.hidden, false);
  a.play = async () => {};
  a.pause = () => {};
  await go.onclick();
  stop.onclick();
  sit.a.currentTime = 66;
  sit.a.ontimeupdate?.();
  assert.deepEqual((await Promise.all(requests)).map(x => x.path), ['/sit', '/sit/start']);
});

test('both sit campaigns have separate redirect counters', async () => {
  const store = memoryStore();
  const now = new Date();
  for (const ct of ['sit-1min', 'sit-friend']) {
    await counters.recordAniccaRedirect(store, ct, now);
    const days = await counters.loadAniccaRedirects(store);
    assert.equal(days[now.toISOString().slice(0, 10)][createHash('sha256').update(ct).digest('hex')], 1);
  }
});

test('the bell unlocks the App Store link once with a known campaign', async () => {
  for (const [query, ct] of [['private', 'sit-1min'], ['sit-friend', 'sit-friend']]) {
    const { a, go, app, requests, s2 } = page('?lang=ja&ct=' + query);
    assert.equal(a.src, '/sit/ja.mp3');
    assert.equal(app.href, '/go/anicca?ct=' + ct);
    a.play = async () => {};
    await go.onclick();
    a.currentTime = 61;
    a.ontimeupdate();
    assert.equal(s2.hidden, true);
    a.played = ranges([0.12, 61.88]);
    a.currentTime = 64;
    a.ontimeupdate();
    a.ontimeupdate();
    assert.equal(s2.hidden, false);
    assert.deepEqual(await Promise.all(requests),
      ['/sit', '/sit/start', '/sit/done'].map(path => ({ t: 'pageview', path, ct })));
  }
});

function ranges(...pairs) {
  return { length: pairs.length, start: i => pairs[i][0], end: i => pairs[i][1] };
}

function reachEnd(a, played) {
  a.played = played;
  a.currentTime = 64;
  a.ontimeupdate();
}

test('seeks, missing ranges and errors return to the start without a completion', async () => {
  const sit = page('');
  for (const played of [ranges([0, 1], [63, 64]), ranges([1, 64]), ranges(), undefined]) {
    await sit.go.onclick();
    reachEnd(sit.a, played);
    assert.equal(sit.s0.hidden, false);
  }
  await sit.go.onclick();
  sit.a.error = {};
  sit.a.onerror();
  assert.equal(sit.s0.hidden, false);
  await sit.go.onclick();
  reachEnd(sit.a, ranges([0, 64]));
  assert.equal(sit.s2.hidden, false);
  assert.equal((await Promise.all(sit.requests)).filter(x => x.path === '/sit/done').length, 1);
});

test('replay and interrupted attempts cannot lend their ranges to a later seek', async () => {
  const sit = page('');
  await sit.go.onclick();
  reachEnd(sit.a, ranges([0, 64]));
  await sit.re.onclick();
  assert.equal(sit.a.played, undefined);
  sit.a.played = ranges([0, 62]);
  sit.stop.onclick();
  await sit.go.onclick();
  assert.equal(sit.a.played, undefined);
  reachEnd(sit.a, ranges([63, 64]));
  assert.equal(sit.s0.hidden, false);
  await sit.go.onclick();
  reachEnd(sit.a, ranges([0, 64]));
  await sit.re.onclick();
  reachEnd(sit.a, ranges([0, 64]));
  assert.equal((await Promise.all(sit.requests)).filter(x => x.path === '/sit/done').length, 3);
});

test('a diagnostic visit from the bell stays out of site, referral and store totals', async () => {
  const events = [];
  const {app, go, requests} = page('?lang=ja&diagnostic=1', (...args) => events.push(args));
  await go.onclick();
  assert.equal(requests.length, 0);
  assert.equal(events.length, 0);
  assert.equal(app.href, '/go/anicca?ct=sit-1min&diagnostic=1');
});
