import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import counters from '../netlify/functions/_lib/site-hit-store.js';
import memoryStore from '../netlify/functions/_lib/__tests__/memory-store.js';

const html = readFileSync(new URL('../public/sit/index.html', import.meta.url), 'utf8');
function page(search) {
  const nodes = Object.fromEntries([...html.matchAll(/ id="(\w+)"/g)].map(([, id]) =>
    [id, { style: {}, toggleAttribute() {}, focus() {} }]));
  const requests = [];
  const document = { documentElement: {}, getElementById: id => nodes[id], querySelectorAll: () => [] };
  const navigator = { language: 'en', sendBeacon(url, body) {
    assert.equal(url, '/.netlify/functions/hit');
    requests.push(body.text().then(JSON.parse));
    return true;
  }};
  runInNewContext(html.split('<script>')[1].split('</script>')[0], {
    document, location: { search }, navigator, Blob, URLSearchParams, performance, setTimeout, clearTimeout,
  });
  return { ...nodes, requests };
}

test('playback rejection and stopping cannot complete a sit', async () => {
  const { go, stop, a, s0, requests } = page('?ct=private&lang=constructor');
  assert.equal(a.src, '/sit/en.mp3');
  a.play = async () => { throw Error('playback denied'); };
  await go.onclick();
  assert.equal(s0.hidden, false);
  a.play = async () => {};
  a.pause = () => {};
  await go.onclick();
  stop.onclick();
  a.currentTime = 66;
  a.ontimeupdate?.();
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
    a.currentTime = 64;
    a.ontimeupdate();
    a.ontimeupdate();
    assert.equal(s2.hidden, false);
    assert.deepEqual(await Promise.all(requests),
      ['/sit', '/sit/start', '/sit/done'].map(path => ({ t: 'pageview', path, ct })));
  }
});
