import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const load = () => JSON.parse(read('../../../public/research/vicens-transfer.json'));

test('Vicens replication is distinct from the development exercise, in both locales', () => {
  const body = read('./ModelComparisonBody.tsx');
  assert.match(body, /href="#vicens-transfer"/);
  assert.match(body, /<GroupComparison lang=\{lang\} \/>\s*<VicensTransfer lang=\{lang\} \/>/);
  const view = read('./VicensTransfer.tsx');
  for (const text of ['id="vicens-transfer"', 'Vicens et al. (2018)', 'href={data.source}',
    'href={data.paper}', 'https://creativecommons.org/licenses/by-sa/4.0/',
    '/research/vicens-transfer.json', 'Manager v2 cand1', 'Qwen3 4B Q4', '開発用の12組',
    '12 development teams', '全員の初期資金記録あり', 'Starting funds recorded for all', '95%区間', '95% interval', 'Brier']) assert.ok(view.includes(text), text);
  for (const path of ['./page.tsx','./ja/page.tsx']) assert.match(read(path), /Vicens/);
});

test('aggregate only, with the experiment, license and report fingerprint', () => {
  const data = load();
  assert.equal(data.source, 'https://zenodo.org/records/1284091');
  assert.equal(data.paper, 'https://doi.org/10.1371/journal.pone.0204369');
  assert.equal(data.license, 'CC BY-SA 4.0');
  assert.match(data.report_sha256, /^[a-f0-9]{64}$/);
  assert.equal(data.added_l3, 0);
  assert.doesNotMatch(JSON.stringify(data), /by_group|user_id|session_id|userround|anicca-ops|\/dev\/shm/);
});

test('five overlapping views use the correct team denominator and peers minus own error', () => {
  const data = load();
  for (const [key, n] of Object.entries({all:24, equal:12, unequal:12, complete:21, equal_complete:9})) {
    const r = data[key];
    assert.deepEqual([r.groups, r.n], [n, 6*n]);
    for (const name of ['transition','frequency','uniform','equal','repeat','manager_own',
      'manager_peers','base_own','base_peers']) {
      assert.ok(Number.isFinite(r.brier[name]) && r.brier[name] >= 0 && r.brier[name] <= 2, name);
    }
    assert.ok(Math.abs(r.brier.uniform - 2/3) < 1e-12);
    for (const model of ['manager','base']) {
      const {delta, ci95, improved, tied} = r[model];
      assert.ok(Math.abs(r.brier[model+'_peers'] - r.brier[model+'_own'] - delta) < 1e-12);
      assert.ok(ci95.length === 2 && -2 <= ci95[0] && ci95[0] <= ci95[1] && ci95[1] <= 2);
      assert.ok(Number.isInteger(improved) && Number.isInteger(tied) && improved+tied <= n);
    }
  }
  // Every unequal-capital team has complete starting capital.
  for (const [pool,left,right] of [['all','equal','unequal'],['complete','equal_complete','unequal']]) {
    for (const metric of Object.keys(data[pool].brier)) {
      const weighted = key => data[key].groups * data[key].brier[metric];
      assert.ok(Math.abs(weighted(pool) - weighted(left) - weighted(right)) < 1e-10, metric);
    }
  }
});
