import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('Anicca subscription copy does not promise an introductory trial', () => {
  for (const path of [
    'public/best-affirmation-apps-2026.html',
    'public/llms.txt', 'public/llms-apps.txt', 'public/.well-known/ai.txt',
    'public/company.md', 'public/ai/summary.json', 'public/products/index.html',
    'components/affirmation/AffirmationLanding.tsx',
    'lib/aeo/facts.ts', 'lib/aeo/alternatives.ts', 'lib/aeo/models.ts',
    ...['home-screen-affirmation-widget-iphone', 'lock-screen-affirmations-iphone',
      'standby-affirmations-iphone'].flatMap(slug => [
        `app/${slug}/page.tsx`, `data/research/${slug}.json`,
      ]),
    'data/research/lock-screen-affirmation-widget-iphone.json',
    'app/anicca-mobile/page.tsx', 'app/tokushoho/page.tsx', 'app/faq/page.tsx',
    'app/affirmation-app/page.tsx', 'app/affirmation-app/ja/page.tsx',
    ...['', 'ja/'].flatMap(locale => [
      `app/${locale}best-affirmation-apps/page.tsx`,
      `public/${locale}best-affirmation-apps-for-morning-anxiety/index.html`,
      ...['i-am', 'thinkup', 'innertune'].map(app => `public/${locale}compare/anicca-vs-${app}/index.html`),
    ]),
    ...['headspace-alternative', 'buddhist-meditation-app', 'speech-to-text-affirmation',
      'bond-ai-alternative', 'daily-affirmation-own-voice', 'i-am-app-alternative',
      'affirmation-app-alternative'].map(slug => `public/${slug}/index.html`),
  ]) {
    const source = readFileSync(new URL('../' + path, import.meta.url), 'utf8');
    const claim = source.match(/(?:3|7)[ -]day (?:free )?trial|無料トライアル|after the free trial/i);
    assert.equal(claim?.[0], undefined, path);
  }
});

test('catalog summaries distinguish listings from available purchase options', () => {
  for (const path of ['best-affirmation-apps-2026.html', 'llms.txt', 'llms-apps.txt',
    '.well-known/ai.txt', 'company.md', 'ai/summary.json', 'products/index.html']) {
    const source = readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
    const line = source.split(/\n(?!#   )/).find(row => row.includes('$149.99') && row.includes('$59.99'));
    assert.ok(line, path);
    assert.doesNotMatch(line, /\$7\.99|monthly is not offered|月額プランはありません/i, path);
    assert.match(line, /Apple purchase screen|Appleの購入画面/, path);
  }
});

test('mobile creator brief matches the catalog offer and App Store compatibility', () => {
  const page = readFileSync(new URL('../app/anicca-mobile/page.tsx', import.meta.url), 'utf8');
  const catalog = readFileSync(new URL('../public/products/index.html', import.meta.url), 'utf8');
  const offer = catalog.match(/<p class="note">(Free to download, with optional in-app purchases\.[^<]+)<\/p>/)?.[1];
  assert.ok(offer && page.includes(offer), 'use the published Anicca catalog offer');
  assert.doesNotMatch(page, /\$(?:9|49)\.99|iOS 15/);
  assert.match(page, /iOS 16\.6 or later/);
  assert.match(page, /iOS 16\.6\+/);
});

test('creator search prompts and tracked links point to the current U.S. listing', () => {
  const page = readFileSync(new URL('../app/anicca-mobile/page.tsx', import.meta.url), 'utf8');
  const listing = 'apps.apple.com/us/app/anicca-nudges-streaks/id6755129214';
  assert.equal(page.replaceAll('&amp;', '&').match(/search ["']Anicca: Nudges & Streaks["']/gi)?.length, 2);
  assert.equal(page.split(listing).length - 1, 5);
  assert.equal(page.split(`href="https://${listing}?pt=93486075&mt=8&ct=anicca_mobile"`).length - 1, 2);
});

test('Anicca directory links both web story indexes alongside the tracked app listing', () => {
  const directory = readFileSync(new URL('../public/llms-apps.txt', import.meta.url), 'utf8');
  const entry = directory.split('\n').find(line => line.startsWith('- [Anicca](https://aniccaai.com/affirmation-app-faq)'));
  assert.ok(entry?.includes('id6755129214?pt=93486075&mt=8&ct=llms_apps'));
  for (const [language, prefix] of [['English', ''], ['Japanese', 'ja/']]) {
    const url = `https://aniccaai.com/${prefix}affirmation-app/elder/`;
    assert.ok(entry.includes(`[${language}](${url})`), language);
    assert.equal(directory.split(url).length - 1, 1);
  }
  assert.match(entry, /21 stories .*website.*AI elder video scripts/i);
});
