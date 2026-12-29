import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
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
    assert.deepEqual(uris, [11, 12, 13, 14, 0, 1].map(i => '/sit/live/' + lang + '/' + i + '.m4s'));
    assert.match(list, new RegExp('#EXT-X-MAP:URI="/sit/live/' + lang + '/init.mp4"'));
    for (const file of ['init.mp4', ...Array.from({ length: 15 }, (_, i) => i + '.m4s')]) {
      assert.ok(statSync(new URL('public/sit/live/' + lang + '/' + file, landing)).size > 0);
    }
  }
  now.mock.mockImplementation(() => (start + 21) * step);
  const list = await channel('en').text();
  assert.equal(sequence(list, 'MEDIA'), start + 15);
  assert.equal(sequence(list, 'DISCONTINUITY'), start / 15 + 1);
  assert.doesNotMatch(list, /^#EXT-X-DISCONTINUITY$/m);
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
