import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('article links point to an existing elder index in the article language', () => {
  for (const [lang, files] of [
    ['ja', ['components/affirmation/JaAffirmationSeoLayout.tsx']],
    ['en', ['components/affirmation/EnAffirmationSeoLayout.tsx', 'public/buddhism/index.html', 'public/letting-go-of-clinging/index.html']],
  ]) {
    const href = lang === 'ja' ? '/ja/affirmation-app/elder/' : '/affirmation-app/elder/';
    assert.ok(read(`public${href}index.html`).includes(`<html lang="${lang}"`));
    for (const file of files) assert.equal(read(file).split(`href="${href}"`).length, 2, file);
  }
});
