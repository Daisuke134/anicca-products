import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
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

test('both elder collections lead to the Anicca iOS app without cross-selling', () => {
  for (const prefix of ['affirmation-app/elder/', 'ja/affirmation-app/elder/']) {
    const root = new URL('../public/' + prefix, import.meta.url);
    const pages = readdirSync(root, { recursive: true }).filter(file => file.endsWith('index.html'));
    assert.ok(pages.includes('index.html') && pages.length >= 22, prefix);
    for (const page of pages) {
      const path = prefix + page;
      let buttons = 0;
      for (const [tag, href] of read('public/' + path).matchAll(/<a\b[^>]*?\bhref\s*=\s*["']([^"']+)["'][^>]*>/gi)) {
        const url = new URL(href, 'https://aniccaai.com/' + path);
        assert.doesNotMatch(url.hostname, /(^|\.)(whop\.com|capafy\.ai)$/, path);
        assert.doesNotMatch(url.pathname, /^\/(?:ja\/)?products(?:\/|$)/i, path);
        if (!/\bclass=["'][^"']*\bcta\b/.test(tag)) continue;
        assert.equal(url.origin, 'https://apps.apple.com', path);
        assert.match(url.pathname, /\/id6755129214\/?$/, path);
        buttons++;
      }
      assert.equal(buttons, 1, path);
    }
  }
});
