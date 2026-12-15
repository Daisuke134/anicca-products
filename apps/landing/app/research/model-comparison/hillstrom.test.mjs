import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const source = read('../../../public/research/model-comparison.json');
const data = JSON.parse(source);

test('default comparison shows the fixed 64 of 128 policy on both routes', () => {
  assert.equal(data.status, 'published');
  assert.equal(data.primary, 64);
  assert.deepEqual(data.results.map(r => [r.model, r.n, r.score]), [
    ['Manager v2 cand1', 128, 0.15625], ['Qwen3 4B Q4', 128, 0.203125],
    ['T-learner', 128, 0.171875], ['Random', 128, 0.171875],
  ]);
  for (const path of ['./page.tsx', './ja/page.tsx']) {
    assert.match(read(path), /Hillstrom/);
  }
});

test('expose only aggregate evidence with the correct interval and denominator', () => {
  assert.doesNotMatch(source, /anicca-ops|case_id|person_id|personal_history|logged_action/i);
  assert.deepEqual(data.quotas.map(q => q.k), [32,64,96]);
  for (const {k, visits, shared, nonzero, interval} of data.quotas) {
    const [m, q] = visits;
    const delta = 2 * (m-q) / 128;
    assert.ok(shared<=k && nonzero<=2*(k-shared));
    assert.ok(interval[0]<=delta && delta<=interval[1]);
    if (k===64) {
      assert.deepEqual(visits.map(v=>2*v/128),data.results.map(r=>r.score));
      assert.deepEqual([shared, nonzero, interval], [53,3,[-0.1094,0]]);
    }
  }
  assert.deepEqual(data.format.map(r=>[r.changes,r.first,r.second]),[[17,101,84],[0,128,128]]);
});

test('the common chart scale covers every policy without clipping', () => {
  for (const { visits } of data.quotas) {
    assert.equal(visits.length, data.models.length);
    visits.forEach(n => assert.ok(Number.isInteger(n) && n >= 0 && 2 * n / 128 <= 0.25));
  }
  assert.deepEqual(data.models, data.results.map(row => row.model));
  for (const lang of ['ja','en']) {
    assert.ok(data.caveats[lang].length && data.method[lang] && data.metric[lang]);
  }
});
