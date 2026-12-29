import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import live from '../netlify/edge-functions/sit-live.js';

const landing = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, landing), 'utf8');
const channel = (lang, method = 'GET') => live(new Request('https://aniccaai.com/sit/live/' + lang + '.m3u8', { method }));
const step = 5120;
const start = 23_400_000 * 15;
function sequence(text, key) {
  return Number(text.match(new RegExp('^#EXT-X-' + key + '-SEQUENCE:([0-9]+)$', 'm'))[1]);
}

test('the public channels share an advancing clock, including the bell and next cycle', async t => {
  const now = t.mock.method(Date, 'now', () => (start + 17) * step + 150);
  for (const lang of ['en', 'ja']) {
    const response = channel(lang);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('Content-Type'), /application\/vnd\.apple\.mpegurl/);
    assert.match(response.headers.get('Cache-Control'), /no-store/);
    const list = await response.text();
    assert.ok(list.startsWith('#EXTM3U\n'));
    assert.doesNotMatch(list, /ENDLIST/);
    assert.equal(sequence(list, 'MEDIA'), start + 11);
    assert.equal(sequence(list, 'DISCONTINUITY'), start / 15);
    assert.equal(list.match(/^#EXT-X-DISCONTINUITY$/gm)?.length, 1);
    assert.equal(list.match(/^#EXTINF:5\.120,/gm)?.length, 6);
    assert.deepEqual(Array.from(list.matchAll(/#EXT-X-PROGRAM-DATE-TIME:(.+)/g), m => Date.parse(m[1])),
      Array.from({ length: 6 }, (_, n) => (start + 11 + n) * step));
    const uris = list.split('\n').filter(line => line.startsWith('/'));
    assert.deepEqual(uris, [11, 12, 13, 14, 0, 1].map(i => '/sit/live/' + lang + '/' + i + '.ts'));
    assert.doesNotMatch(list, /#EXT-X-MAP/);
    for (const file of Array.from({ length: 15 }, (_, i) => i + '.ts')) {
      const data = readFileSync(new URL('public/sit/live/' + lang + '/' + file, landing));
      assert.equal(data[0], 0x47);
      assert.equal(data.length % 188, 0);
    }
  }
  now.mock.mockImplementation(() => (start + 21) * step);
  const list = await channel('en').text();
  assert.equal(sequence(list, 'MEDIA'), start + 15);
  assert.equal(sequence(list, 'DISCONTINUITY'), start / 15 + 1);
  assert.doesNotMatch(list, /^#EXT-X-DISCONTINUITY$/m);
});

test('both deploy configurations resolve the live function from the repository root', () => {
  const root = new URL('../../', landing);
  for (const file of ['netlify.toml', '../../netlify.toml']) {
    const build = read(file).split(/^\[/m).find(section => section.startsWith('build]'));
    const base = build?.match(/^\s*base\s*=\s*"([^"]+)"/m)?.[1] ?? '.';
    const handler = new URL(base + '/netlify/edge-functions/sit-live.js', root);
    assert.equal(handler.href, new URL('netlify/edge-functions/sit-live.js', landing).href, file);
  }
});

test('only the two configured read-only endpoints can produce a playlist', async () => {
  assert.equal(channel('fr').status, 404);
  assert.equal(channel('en', 'POST').status, 405);
  assert.equal(await channel('ja', 'HEAD').text(), '');
  for (const config of ['netlify.toml', '../../netlify.toml']) {
    const paths = read(config).split('[[edge_functions]]').slice(1)
      .filter(section => section.includes('function = "sit-live"'))
      .map(section => section.match(/path = "([^"]+)"/)[1]).sort();
    assert.deepEqual(paths, ['/sit/live/en.m3u8', '/sit/live/ja.m3u8']);
  }
});

import { runInNewContext } from 'node:vm';

function session(query, { native = true } = {}) {
  const requests = [], audios = [], players = [], nodes = {};
  const document = {
    documentElement: {},
    getElementById: id => nodes[id] ??= {},
  };
  class Audio {
    constructor() { audios.push(this); }
    canPlayType() { return native ? 'maybe' : ''; }
    play() { return Promise.resolve(); }
    pause() { this.stopped = true; }
    removeAttribute() { delete this.src; }
    load() {}
  }
  class Hls {
    static isSupported() { return true; }
    static Events = { ERROR: 'error' };
    constructor() { players.push(this); }
    on(_, cb) { this.fail = cb; }
    loadSource(path) { this.source = path; }
    attachMedia(element) { this.media = element; }
    destroy() { this.destroyed = true; }
  }
  const navigator = { language: 'en', sendBeacon(url, body) { requests.push(body); } };
  const window = { Hls, addEventListener() {} };
  runInNewContext(read('public/sit/live/player.js'), {
    document, location: { search: query }, navigator, Audio, Hls, window, Blob, URLSearchParams,
    setTimeout, clearTimeout,
  });
  const hits = async () => Promise.all(requests.map(async req => JSON.parse(await req.text())));
  return { nodes, hits, audios, players };
}

test('tap to join, restart at live, count each real start once and ignore late audio', async () => {
  const { nodes, hits, audios } = session('?lang=ja&from=partner&private=example');
  assert.equal(audios.length, 0);
  assert.equal(nodes.solo.href, '/sit/?lang=ja&from=partner');
  nodes.join.onclick();
  assert.equal(audios[0].src, '/sit/live/ja.m3u8');
  assert.equal((await hits()).length, 1);
  const late = audios[0].onplaying;
  nodes.join.onclick();
  assert.ok(audios[0].stopped && !audios[0].src);
  nodes.join.onclick();
  late();
  assert.equal((await hits()).length, 1);
  audios[1].onplaying();
  audios[1].onplaying();
  assert.deepEqual(await hits(), [{t: 'pageview', path: '/sit/live/ja', ref: 'sit-partner-ja'}, {t: 'pageview', path: '/sit/live/ja/start', ref: 'sit-partner-ja'}]);
  audios[1].onerror();
  assert.equal(nodes.join.textContent, 'もう一度つなぐ');
  assert.equal(audios[1].stopped, true);
});

test('live partner counts use only the rendered language and exclude ambiguous and diagnostic links', async () => {
  for (const [query, ref] of [
    ['?lang=en&from=partner&name=private', 'sit-partner-en'],
    ['?lang=other&from=partner', 'sit-partner-en'],
    ['?from=partner&from=partner'],
    ['?from=partner&from=android'],
    ['?from=partner&ct=sit-friend'],
    ['?from=android'],
    ['?ref=sit-partner-en&from=home'],
    [''],
  ]) {
    const { nodes, hits, audios } = session(query);
    nodes.join.onclick();
    audios[0].onplaying();
    const suffix = ref ? '&from=partner' : query === '?from=android' ? '&from=android' : '';
    assert.equal(nodes.language.href, '/sit/live/?lang=ja' + suffix);
    assert.equal(nodes.solo.href, '/sit/?lang=en' + suffix);
    const events = await hits();
    assert.deepEqual(events, ['/sit/live/en', '/sit/live/en/start'].map(path =>
      ({ t: 'pageview', path, ...(ref && { ref }) })));
  }
  const { nodes, hits, audios } = session('?from=partner&diagnostic=0&diagnostic=1&lang=ja');
  nodes.join.onclick();
  audios[0].onplaying();
  assert.equal(nodes.language.href, '/sit/live/?lang=en&from=partner&diagnostic=1');
  assert.deepEqual(await hits(), []);
});

test('MSE playback closes on fatal error, retries and keeps diagnostics out of counts', async () => {
  const { nodes, hits, players, audios } = session('?from=android&lang=en&diagnostic=1', { native: false });
  assert.equal(nodes.solo.href, '/sit/?lang=en&from=android&diagnostic=1');
  nodes.join.onclick();
  assert.equal(players[0].source, '/sit/live/en.m3u8');
  assert.equal(players[0].media, audios[0]);
  audios[0].onplaying();
  players[0].fail('error', { fatal: true });
  assert.ok(players[0].destroyed);
  nodes.join.onclick();
  assert.equal(players.length, 2);
  nodes.join.onclick();
  assert.ok(players[1].destroyed);
  assert.deepEqual(await hits(), []);
});

test('the live page stays out of generic tracking and offers both language and solo links', () => {
  const html = read('public/sit/live/index.html');
  assert.match(html, /id="language"/);
  assert.match(html, /id="solo"/);
  assert.doesNotMatch(html, /autoplay|googletagmanager|\/go\/anicca/);
  assert.match(read('scripts/inject-ga4.mjs'), /relative === "sit\/live\/index\.html"/);
});
