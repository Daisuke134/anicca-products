import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const path = '../../../public/research/psych101-second.json';

test('Psych-101 second sample keeps all 500 decisions, even 13 outside the choices', () => {
  assert.ok(existsSync(new URL(path, import.meta.url)), 'missing public aggregate');
  const d = JSON.parse(read(path));
  assert.equal(d.n, 500);
  assert.equal(d.studies, 9);
  assert.equal(d.outside, 13);
  assert.deepEqual(d.hits, { candidate:212, reference:196, transition:293, repeat:288, mode:255 });
  assert.equal(d.candidate, 'Manager v2 cand1');
  assert.equal(d.reference, 'Qwen3 4B Q4');
  assert.equal(d.source, 'https://huggingface.co/datasets/marcelbinz/Psych-101');
  assert.doesNotMatch(read(path), /anicca-ops|participant|case_id|history|answers|\/dev\/shm|prompt/i);
});

test('paired comparison and changes under symbol reversal use the same people', () => {
  const d = JSON.parse(read(path));
  assert.equal(d.changed.candidate, 354);
  assert.equal(d.changed.reference, 126);
  assert.equal(d.delta, (d.hits.candidate - d.hits.reference) / d.n);
  assert.deepEqual(d.ci95, [-0.026845637583892617, 0.09844559585492228]);
  const p = d.paired;
  assert.equal(p.candidate_only + p.both, d.hits.candidate);
  assert.equal(p.reference_only + p.both, d.hits.reference);
  assert.equal(Object.values(p).reduce((a,b) => a+b), d.n);
});

test('both languages expose the chart, sensitivity and methods alongside existing studies', () => {
  const body = read('./ModelComparisonBody.tsx');
  for (const id of ['personal','email','opinion']) assert.ok(body.includes('href="#'+id+'"'));
  for (const page of ['./page.tsx','./ja/page.tsx']) assert.match(read(page), /Psych-101/);
  const chart = read('./PersonalComparison.tsx');
  for (const token of ['id="personal"', '<details', 'data.ci95', 'data.changed', 'data.hits',
    'data.source','/research/psych101-second.json','苦しさ','distress']) assert.ok(chart.includes(token), token);
});

const thirdPath = '../../../public/research/psych101-third.json';

test('sample 3 compares the same methods on 500 records and a nested 50+50 check', () => {
  assert.ok(existsSync(new URL(thirdPath, import.meta.url)), 'missing replication');
  const raw = read(thirdPath);
  assert.doesNotMatch(raw, /anicca-ops|participant|case_id|history|answers|\/dev\/shm|prompt/i);
  const { all, balanced, bahrami2020, wulff2018 } = JSON.parse(raw);
  assert.deepEqual([all.n, balanced.n, bahrami2020.n, wulff2018.n], [500, 100, 109, 391]);
  for (const field of ['manager','base','manager_routed','base_routed','manager_changed',
    'base_changed','repeat','mode','transition','outside']) {
    assert.equal(all[field], bahrami2020[field] + wulff2018[field], field);
    assert.ok(Number.isInteger(balanced[field]) && balanced[field] >= 0 && balanced[field] <= all[field]);
    for (const subset of [all, balanced, bahrami2020, wulff2018]) {
      assert.ok(subset[field] >= 0 && subset[field] <= subset.n);
      if (field.endsWith('_routed')) {
        const arm = field.split('_')[0];
        assert.ok(Math.abs(subset[field] - subset[arm]) <= subset[arm+'_changed']);
      }
    }
  }
});

test('both locales keep the first chart and distinguish the exploratory follow-up', () => {
  const chart = read('./PersonalComparison.tsx');
  for (const text of ['id="personal-third"', 'psych101-third.json','第3標本','Sample 3',
    'manager_routed','base_routed','balanced']) assert.ok(chart.includes(text),text);
  for (const path of ['./page.tsx','./ja/page.tsx']) {
    const content = read(path);
    assert.ok(content.includes(path.includes('/ja/') ? '2標本' : 'two samples'));
  }
});

test('the two model gaps change sign; switching only on disagreement still trails mode', () => {
  const second = JSON.parse(read(path));
  const { all, balanced, manager, base, source } = JSON.parse(read(thirdPath));
  assert.deepEqual([manager, base, source], [second.candidate, second.reference, second.source]);
  assert.equal(second.hits.candidate - second.hits.reference, 16);
  assert.equal(all.manager - all.base, -7);
  assert.equal(all.manager_routed - all.manager, 29);
  assert.equal(all.base_routed - all.base, 9);
  assert.deepEqual([all.manager_changed, all.base_changed, all.outside], [245, 96, 22]);
  for (const [row, counts] of [
    [all, [219,226,248,235,271,221,288]],
    [balanced, [44,46,54,47,57,52,60]],
  ]) {
    const actual = ['manager','base','manager_routed','base_routed','transition','repeat','mode']
      .map(key => row[key]);
    assert.deepEqual(actual, counts);
    assert.equal(row.mode, Math.max(...actual));
  }
});
