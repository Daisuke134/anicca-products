import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const component = read('components/affirmation/AffirmationLanding.tsx');

test('the page describes the elder app, not the retired affirmation app', () => {
  for (const source of [component, read('app/affirmation-app/page.tsx'), read('app/affirmation-app/ja/page.tsx')]) {
    assert.doesNotMatch(source, /simulation|シミュレーション|Choose your topics|short card|Anicca Premium/i);
    assert.match(source, /AI elder|AIの長老/);
  }
});

test('both one-minute sits explain how the water jar records daily practice', () => {
  assert.match(component, /title: 'Sit for one minute',\s*body: '[^']*first practice of the day adds a drop to your water jar/);
  assert.match(component, /title: '1分だけ、座る',\s*body: '[^']*その日最初の修行で、水がめに一滴/);
});

test('visible questions and structured data say the same thing', () => {
  for (const path of ['app/affirmation-app/page.tsx', 'app/affirmation-app/ja/page.tsx']) {
    const pairs = [...read(path).matchAll(/name: (".*?"), acceptedAnswer: \{ '@type': 'Answer', text: (".*?") \} \}/g)];
    assert.equal(pairs.length, 8);
    for (const [, question, answer] of pairs) assert.ok(component.includes(`{ q: ${question}, a: ${answer} }`), question);
  }
});

// Both localized pages inherit the site's Open Graph and Organization description.
test('shared metadata describes the company mission and the current iPhone practice', () => {
  const layout = read('app/layout.tsx');
  const description = layout.match(/const SITE_DESCRIPTION\s*=\s*["'](.+?)["'];/)?.[1];
  assert.ok(description);
  assert.doesNotMatch(description, /simulation-based|affirmations are|lived with|OCD|that end dukkha|AI elder/i);
  for (const fact of ['Buddhist company', 'to end suffering', 'Anicca', 'mascot', 'iPhone', 'practice']) {
    assert.ok(description.includes(fact), fact);
  }
  assert.match(layout, /openGraph: \{[^}]*description: SITE_DESCRIPTION/);
  assert.match(layout, /'@type': 'Organization'[^}]*description: SITE_DESCRIPTION/);
});

test('only resolved problem articles offer Anicca in Safari without passing the topic', () => {
  for (const locale of ['', 'ja/', 'es/']) {
    const path = `app/affirmation-app/${locale}a/[slug]/page.tsx`;
    const source = read(path);
    const metadata = source.slice(source.indexOf('function generateMetadata'), source.indexOf('export default'));
    const article = metadata.slice(metadata.lastIndexOf('return {'));
    assert.match(article, /itunes:\s*\{\s*appId:\s*'6755129214'\s*,?\s*\}/, path);
    assert.equal(metadata.match(/itunes:/g)?.length, 1, path);
  }
});
