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
