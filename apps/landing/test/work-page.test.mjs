import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const { normalize, OFFERS } = createRequire(import.meta.url)('../netlify/functions/enterprise-inquiry.js');

test('the trial request is accepted with its own subject', () => {
  const result = normalize({ offer: 'trial', email: 'buyer@example.com', question: 'Fewer drinks on weeknights' });
  assert.equal(result.ok, true);
  assert.equal(result.record.subject, 'Four-Week Trial Request');
  assert.equal(OFFERS.trial.source, 'aniccaai.com/work');
});

test('both languages lead to the trial form', () => {
  const page = read('../components/work/WorkLanding.tsx');
  assert.match(page, /\/inquiry\?offer=trial/);
  assert.match(read('../app/inquiry/InquiryForm.tsx'), /value: 'trial'/);
  assert.match(read('../app/work/page.tsx'), /locale="en"/);
  assert.match(read('../app/work/ja/page.tsx'), /locale="ja"/);
  for (const path of ['"/work"', '"/work/ja"']) assert.ok(read('../app/sitemap.ts').includes(path), path);
  assert.match(read('../components/site/ManagerHome.tsx'), /"\/work\/ja" : "\/work"/);
});

test('the page says there are no partner results and makes no medical promise', () => {
  const page = read('../components/work/WorkLanding.tsx');
  assert.match(page, /no partner results yet/);
  assert.match(page, /一緒に試した結果は、まだありません/);
  assert.doesNotMatch(page, /\d+\s?%|proven|guarantee|\bcure|clinically|効果が実証|必ず/i);
});
