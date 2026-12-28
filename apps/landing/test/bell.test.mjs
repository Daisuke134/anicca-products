import test from 'node:test';
import { runInNewContext } from 'node:vm';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

import counters from '../netlify/functions/_lib/site-hit-store.js';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const html = read('../public/bell/index.html');
const script = html.split('<script>')[1].split('</script>')[0];

test('both App Store campaigns are on the redirect allowlist', () => {
  const codes = JSON.parse(read('../netlify/functions/_lib/anicca-redirect-codes.json'));
  assert.ok(codes.includes(createHash('sha256').update('app_bell').digest('hex')));
  for (const code of ['bell-web', 'bell-friend']) {
    assert.ok(script.includes(code));
    assert.ok(codes.includes(createHash('sha256').update(code).digest('hex')));
  }
});

test("a friend's words are short plain text and never an address", () => {
  const clean = new Function(script.match(/const clean=.*?\};/)[0] + 'return clean')();
  assert.equal(clean('気づいた +1'), '気づいた +1');
  assert.equal(clean('x'.repeat(99)).length, 24);
  for (const bad of ['evil.com', 'https://a', '@someone', 'call 0901234567', 'a/b']) assert.equal(clean(bad), '');
  assert.ok(!script.includes('innerHTML'));
  assert.ok(script.includes("history.replaceState(null,'',location.pathname+location.search)"));
});

function session(search, share, audio = true, options = {}) {
  const nodes = Object.fromEntries(['bell', 'w', 'st', 'n', 'sit', 'say', 'app', 'more', 'sh']
    .map(id => [id, {setAttribute(){}, append(){}}]));
  const hits = [];
  const navigator = {
    share, clipboard: {writeText: async () => {}},
    sendBeacon(url, blob) { hits.push(blob.text().then(JSON.parse)); return true; }
  };
  const document = {
    documentElement: {}, querySelectorAll: () => [], getElementById: id => nodes[id],
    createElement: () => ({setAttribute(){}})
  };
  class AudioContext {
    constructor() { if (!audio) throw Error('unavailable'); }
    resume() {}
    createOscillator() { return {frequency:{}, connect: v => v, start(){}, stop(){}}; }
    createGain() { return {connect(){}, gain:{setValueAtTime(){}, exponentialRampToValueAtTime(){}}}; }
  }
  runInNewContext(script, {
    window: {AudioContext},
    document, navigator, Blob, URLSearchParams, history: {replaceState() {}}, setTimeout() {},
    location: {pathname:'/bell/', origin:'https://aniccaai.com', search, hash:'#w=private'}, ...options
  });
  nodes.bell.onclick();
  nodes.bell.onclick();
  return {nodes, hits};
}

test('counts the first tap once and keeps share, copy and cancellation separate', async () => {
  for (const [share, suffix] of [[undefined, ['bell_copy']], [async () => {}, ['bell_share']],
                                [async () => { throw Error('cancel'); }, []]]) {
    const {nodes, hits} = session('?lang=ja&from=friend', share);
    assert.equal(nodes.app.href, '/go/anicca?ct=bell-friend');
    assert.equal(nodes.sit.href, '/sit/?lang=ja');
    await nodes.sh.onclick();
    const rows = await Promise.all(hits);
    assert.deepEqual(rows.map(row => row.event || row.path), ['/bell', 'bell_tap', ...suffix]);
    assert.ok(rows.every(row => row.path === '/bell' && row.ct === 'bell-friend'));
    const stats = rows.reduce((state,row) => counters.applyHit(state, counters.normalizeHit(row)), counters.emptyState());
    assert.equal(stats.total_pageviews, 1);
    assert.equal(stats.paths['/bell'].count, 1);
    assert.deepEqual(stats.events, Object.fromEntries(['bell_tap', ...suffix].map(key => [key, 1])));
    assert.ok(!JSON.stringify(rows).includes('private'));
  }
});

test('diagnostic visits, taps, sharing and redirects are excluded', async () => {
  const {nodes, hits} = session('?lang=en&diagnostic=1');
  await nodes.sh.onclick();
  assert.equal(hits.length, 0);
  assert.equal(nodes.sit.href, '/sit/?lang=en&diagnostic=1');
  assert.equal(nodes.app.href, '/go/anicca?ct=bell-web&diagnostic=1');
  assert.equal(session('?lang=en').nodes.app.href, '/go/anicca?ct=bell-web');
});

test('failed audio is visible and counted separately, once per page', async () => {
  const {nodes, hits} = session('?lang=ja', undefined, false);
  assert.match(nodes.say.textContent, /音が鳴りません/);
  const events = (await Promise.all(hits)).map(x => x.event || x.path).sort();
  assert.deepEqual(events, ['/bell', 'bell_audio_error', 'bell_tap']);
});

test('the bell still works with blocked history and read-only storage', () => {
  const {nodes} = session('?lang=ja', undefined, true, {
    history: {replaceState() {throw Error('SecurityError');}},
    localStorage: {getItem() {return '4';}, setItem() {throw Error('QuotaExceededError');}}
  });
  nodes.bell.onclick();
  assert.match(nodes.n.textContent, /7/);
});
