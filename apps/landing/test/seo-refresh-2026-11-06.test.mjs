import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

const NEW_GRATITUDE_TITLE = 'Gratitude journal app comparison (2026): free tiers & how to choose';
const OLD_GRATITUDE_TITLE = 'Gratitude journal apps compared: how to choose (2026)';
const NEW_GRATITUDE_DESC = 'Compare gratitude journal apps on free tier, daily entry speed, streaks and reminders. Covers Gratitude, Five Minute Journal style apps and Thankful.';
const NEW_GRATITUDE_LEAD = 'Looking for a gratitude journal app? Compare free tiers and daily entry first, then streaks, reminders and extras like affirmations. This guide covers Gratitude, Five Minute Journal style apps and Thankful.';

test('gratitude comparison updates title, description, lead, and matching JSON-LD only', () => {
  const html = read('public/guides/compare/gratitude-journal-apps/index.html');
  assert.equal(html.includes(`<title>${NEW_GRATITUDE_TITLE}</title>`), true);
  assert.equal(html.includes(`<h1>${OLD_GRATITUDE_TITLE}</h1>`), true);
  assert.equal(html.includes(`"headline": "${NEW_GRATITUDE_TITLE}"`), true);
  assert.equal(html.split(NEW_GRATITUDE_DESC).length - 1, 2);
  assert.equal(html.includes(`<p>${NEW_GRATITUDE_LEAD}</p>`), true);
  assert.match(html, /rel="canonical" href="https:\/\/aniccaai\.com\/guides\/compare\/gratitude-journal-apps\/"/);
  assert.match(html, /Thankful keeps it to three entries a day/);
});

test('zero-human source title omits the generated suffix and inserts one Felix sentence', () => {
  const post = JSON.parse(read('data/research/zero-human-companies-2026.json'));
  const page = read('app/blog/[slug]/page.tsx');
  assert.equal(post.title, 'Zero-human companies 2026: Nat Eliason’s Felix / FelixCraft and 11 more');
  assert.equal(post.title.includes('| Anicca Articles'), false);
  assert.match(page, /\$\{post\.title\} \| Anicca Articles/);
  assert.equal(post.description, 'Dated list of 12 agent-run companies. Includes Nat Eliason’s FelixCraft (Felix agent) at ~$212K verified lifetime, plus verified vs founder-reported revenue and who publishes costs.');
  const lead = 'signs the legal paperwork. The clearest public example in this list is FelixCraft — the Felix agent, with Nat Eliason as chairman. As of November 1, 2026, the largest one with publicly verified revenue is FelixCraft (The Masinov Company), at about $212,374 lifetime';
  assert.equal(post.markdown.includes(lead), true);
  assert.equal(post.markdown.split('The clearest public example in this list is FelixCraft — the Felix agent, with Nat Eliason as chairman.').length - 1, 1);
  assert.match(post.markdown, /^# Zero-human companies in 2026: 12 agent-run businesses and what they really earn\n/);
});

test('affirmation comparison keeps its title and replaces description and intro', () => {
  const source = read('app/best-affirmation-apps/page.tsx');
  assert.match(source, /"title": "Best Affirmation Apps for iPhone \(2026\): 6 Compared Honestly"/);
  assert.match(source, /title: D\.title/);
  assert.match(source, /"desc": "Affirmation apps for iPhone compared: I am, Innertune, Mantra, Selfpause, ThinkUp and Anicca\. What’s free, who each app fits, and the honest trade-offs \(2026\)\."/);
  assert.match(source, /Searching for affirmation apps\? Most do the same job—put a kind sentence in front of you often enough that it sticks—but they differ in widget vs audio vs notification, your own voice, and what stays free\./);
  assert.doesNotMatch(source, /The best affirmation apps in 2026 compared: I am/);
  assert.doesNotMatch(source, /Most affirmation apps do the same core job/);
});

test('both landing workflows pin the /en marketing revision and overlay script', () => {
  const revision = '6f86b32520e54611701faae7b84b877e4d3c9fd1';
  const script = '1254851fa707ca3c6d15413c2d24295068eda8f864f8b2b451f92fdee2ff82ff';
  for (const path of ['../../../.github/workflows/landing-pr-build.yml', '../../../.github/workflows/netlify-deploy.yml']) {
    const yaml = readFileSync(new URL(path, import.meta.url), 'utf8');
    assert.equal(yaml.split(`MANAGER_MARKETING_REVISION: ${revision}`).length - 1, 2);
    assert.equal(yaml.split(script).length - 1, 2);
    assert.equal(yaml.includes('9d0d79ca7b104fde4d40142a5ea563ea6fdb3e1e'), false);
  }
});

test('self-esteem affirmation title stays untouched', () => {
  const source = read('lib/ja-affirmation-problems.ts');
  assert.match(source, /title: '自己肯定感をやさしく整えるアファメーション'/);
});
