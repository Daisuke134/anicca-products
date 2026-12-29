import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL('../public/aside/' + name, import.meta.url));
test('Aside offers a user-controlled local demo without an extension download', () => {
  const page = read('index.html').toString();
  assert.match(page, /<video[^>]+controls[^>]+playsinline[^>]+src="\/aside\/demo-ja.mp4"/);
  assert.doesNotMatch(page, /autoplay|\.zip|chromewebstore|localStorage|sessionStorage|fetch\(|<iframe/i);
  assert.equal(read('demo-ja.mp4').toString('ascii', 4, 8), 'ftyp');
});

test('Both languages disclose availability, pause and reset, and use fixed destinations', () => {
  const page = read('index.html').toString();
  for (const lang of ['ja', 'en']) {
    assert.ok(page.includes('href="/sit/?lang=' + lang + '"'));
    assert.ok(page.includes('href="/aside/privacy/#' + lang + '"'));
  }
  for (const text of ['Not yet available', '配布前', 'Pause counting', 'Resume counting', '計測を一時停止', '計測を再開', 'href="/go/anicca?ct=aside"', 'no-referrer']) {
    assert.ok(page.includes(text), text);
  }
});
