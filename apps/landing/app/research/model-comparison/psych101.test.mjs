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
