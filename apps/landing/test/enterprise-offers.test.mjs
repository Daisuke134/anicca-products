import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const page = read('../app/enterprise/page.tsx');

test('the hero leads to the paid diagnostic and the separate pilot remains available', () => {
  assert.equal(page.match(/<CTA href=(\S+)/)?.[1], '"#simulation-diagnostic"');
  assert.ok(page.includes('id="simulation-diagnostic"'));
  assert.equal(page.match(/href=\{DIAGNOSTIC_MAILTO\}/g)?.length, 1);
  assert.equal(page.match(/href=\{PILOT_MAILTO\}/g)?.length, 1);
  assert.ok(page.includes('US$25,000'));
});

test('diagnostic describes only the scoped comparison and consent-based live test', () => {
  for (const term of ['Paid simulation diagnostic', 'two options with simulated customers', 'three business days', 'users who have consented', 'over seven days', 'mailto:anicca-agent@inkboxmail.com?subject=Paid%20Simulation%20Diagnostic']) {
    assert.ok(page.includes(term), term);
  }
  assert.doesNotMatch(page, /ugig\.net|toku\.agency|payable in SOL|Evaluate an AI feature|Connect events to outcomes|ontology-setup/i);
  assert.doesNotMatch(read('../public/ontology/index.html'), /enterprise#ontology-setup/);
});

test('the diagnostic email opens with exactly the three inquiry fields', () => {
  const link = page.match(/const DIAGNOSTIC_MAILTO =\s*'([^']+)'/)?.[1];
  assert.ok(link);
  const query = new URL(link).searchParams;
  assert.deepEqual(query.get('body').split('\n'), [
    'One question you want to test:', 'Work contact:', 'Target channel:',
  ]);
});

test('the live test is an optional diagnostic quote with the same three fields', () => {
  const diagnostic = new URL(page.match(/const DIAGNOSTIC_MAILTO =\s*'([^']+)'/)?.[1]);
  const live = page.match(/const INTERVENTION_MAILTO =\s*'([^']+)'/)?.[1];
  assert.ok(live, 'missing live-test quote link');
  const inquiry = new URL(live);
  assert.equal(inquiry.protocol, 'mailto:');
  assert.equal(inquiry.pathname, diagnostic.pathname);
  assert.equal(inquiry.searchParams.get('subject'), 'Paid Intervention Inquiry');
  assert.equal(inquiry.searchParams.get('body'), diagnostic.searchParams.get('body'));
  assert.match(page, /href=\{INTERVENTION_MAILTO\}[^>]*>\s*Quote with optional live test/);
});

test('the separate model comparison links to the existing ManagerBench quote section', () => {
  assert.match(page, /href="\/managerbench#compare"[^>]*>\s*Request a comparison quote/);
});

test('Data Lab licence links and FAQ use the Enterprise inbox and keep the four request fields', () => {
  const data = read('../app/data/page.tsx');
  const company = new URL(page.match(/'([^']*mailto:[^']+\?subject=Paid%20Simulation%20Diagnostic[^']*)'/)[1]).pathname;
  assert.equal(data.match(/const LICENCE_EMAIL = '([^']+)'/)?.[1], company);
  assert.equal(data.match(/href=\{LICENCE_MAILTO\}/g)?.length, 3);
  assert.equal(data.match(/\{LICENCE_EMAIL\}/g)?.length, 4);
  assert.ok(data.includes('Write one email to ${LICENCE_EMAIL}'));
  const link = new URL(data.match(/const LICENCE_MAILTO =\s*`([^`]+)`/)[1].replace('${LICENCE_EMAIL}', company));
  assert.equal(link.protocol, 'mailto:');
  assert.equal(link.pathname, company);
  assert.equal(link.searchParams.get('subject'), 'Anicca Data Lab — licence request');
  assert.deepEqual(link.searchParams.get('body').split('\n'), [
    'SKU / tier (S1 / D2 / D4 / enterprise):', 'Intended use:', 'Delivery format and volume:', 'Timeline:', '',
    'Please leave confidential or third-party personal data out of email.',
  ]);
});

test('buyers can copy the address and subjects without opening a mail app', () => {
  const section = page.split('id="simulation-diagnostic"')[1].split('</Section>')[0];
  const text = section.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  for (const [offer, label] of [['DIAGNOSTIC', 'Simulation only'], ['INTERVENTION', 'Simulation with live test']]) {
    const link = new URL(page.match(new RegExp(`const ${offer}_MAILTO =\\s*'([^']+)'`))[1]);
    assert.ok(text.includes(link.pathname), 'visible company address');
    assert.ok(text.includes(`${label} ${link.searchParams.get('subject')}`), label);
  }
});

test('only the comparison shows a bilingual four-part example above the question box', () => {
  const form = read('../app/inquiry/InquiryForm.tsx');
  assert.ok(form.includes("const isComparison = offer === 'comparison'"));
  const label = form.split('htmlFor="question"')[1].split('</label>')[0];
  const example = label.match(/isComparison && \(([\s\S]*?)\)\}/)?.[1];
  assert.ok(example);
  for (const field of ['prioritize', 'new subscribers', 'order they arrive', 'end of next month', '優先', '新規契約者', '受付順', '来月末']) {
    assert.ok(example.includes(field), field);
  }
  assert.match(form, /placeholder=\{isComparison \? undefined : 'Example: Does message A or message B .*メッセージAとB/);
});
