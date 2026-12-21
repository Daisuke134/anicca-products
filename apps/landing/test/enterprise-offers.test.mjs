import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const page = read('../app/enterprise/page.tsx');
test('the first action leads to paid options and preserves the pilot', () => {
  assert.equal(page.match(/<CTA href=(\S+)/)?.[1], '"#simulation-diagnostic"');
  assert.ok(page.includes('id="simulation-diagnostic"'));
  assert.equal(page.match(/href=\{PILOT_MAILTO\}/g)?.length, 1);
  assert.ok(page.includes('US$25,000'));
});
test('inquiry subjects separate the four deliverables', () => {
  for (const name of ['Simulation', 'Intervention', 'Evaluation', 'Ontology']) {
    assert.ok(page.includes("quote('" + name + "'"), name);
  }
  assert.ok(page.includes('mailto:anicca-agent@inkboxmail.com?subject='));
  assert.ok(page.includes('https://ugig.net/gigs/1f2ea8c1-d197-4b6f-b6fa-307403f1c8b5'));
  assert.ok(read('../public/ontology/index.html').includes('/enterprise#ontology-setup'));
  assert.ok(page.includes('id="ontology-setup"'));
});
