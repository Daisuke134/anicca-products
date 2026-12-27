import test from 'node:test';
import {readFileSync, readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import { compiled } from './helpers/render-module.mjs';

test('sitemap keeps only the canonical morning-anxiety URL and keeps the 249-URL budget for existing pages', async () => {
  const { default: sitemap } = await import(compiled(new URL('../app/sitemap.ts', import.meta.url)));
  const urls = sitemap().map(({ url }) => url);
  const canonical = 'https://aniccaai.com/best-affirmation-apps-for-morning-anxiety/';
  assert.deepEqual(urls.filter(url => url === canonical || url === canonical.slice(0, -1)), [canonical]);
  assert.ok(urls.filter(url => !url.includes('/affirmation-app/elder/')).length <= 249);
});

test('The elder sitemap and language links match the published batch', async () => {
  const { default: sitemap } = await import(compiled(new URL('../app/sitemap.ts', import.meta.url)));
  const urls = sitemap().map(({url}) => url);
  const actual = urls.filter(url => url.includes('/affirmation-app/elder/'));
  const root = new URL('../public/', import.meta.url);
  const llms = readFileSync(new URL('llms.txt', root), 'utf8');
  const en = 'affirmation-app/elder/';
  const get = path => readFileSync(new URL(path + 'index.html', root), 'utf8');
  const stories = prefix => readdirSync(new URL(prefix + en, root), {withFileTypes: true})
    .filter(entry => entry.isDirectory()).map(entry => entry.name + '/').sort();
  const slugs = stories('');
  const first = 'second-arrow already-broken lute-string leave-the-raft handful-of-leaves hot-coal bedtime-scroll'.split(' ');
  assert.equal(slugs.length, 21);
  for (const slug of first) assert.ok(slugs.includes(slug + '/'));
  assert.deepEqual(stories('ja/'), slugs);
  const expected = [];
  for (const prefix of ['', 'ja/']) {
    const hub = get(prefix + en);
    for (const slug of ['', ...slugs]) {
      const path = prefix + en + slug;
      const url = 'https://aniccaai.com/' + path;
      const html = get(path);
      const home = prefix === 'ja/' ? '/ja' : '/';
      assert.ok(html.includes(`<nav class="nav"><a href="${home}">Anicca</a>`), path);
      expected.push(url);
      if (slug) assert.ok(hub.includes('href="/' + path + '"'), path);
      assert.ok(llms.includes('(' + url + ')'), url);
      assert.ok(html.includes('rel="canonical" href="' + url + '"'), path);
      assert.ok(html.includes('hreflang="ja" href="https://aniccaai.com/ja/' + en + slug + '"'), path);
      assert.ok(html.includes('hreflang="en" href="https://aniccaai.com/' + en + slug + '"'), path);
      assert.equal((html.match(/href="https:\/\/apps\.apple\.com\/app\/id6755129214\?/g) || []).length, 1, path);
      assert.doesNotMatch(html, /FUNNEL-LINK|owner approval|公開承認/);
    }
  }
  assert.deepEqual(actual.sort(), expected.sort());
  assert.ok(urls.length <= 249 + expected.length);
});
