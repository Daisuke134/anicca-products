import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('matched development comparison covers both contexts on both backbones and all three controls', () => {
  const d = JSON.parse(load('../../../public/research/group-history.json'));
  assert.deepEqual([d.groups,d.n,d.added_l3,d.improved], [12,72,0,10]);
  assert.equal(Object.keys(d.brier).length, 11);
  for (const arm of ['base','manager']) {
    for (const context of ['own','peers']) {
      const suffix = arm+'_'+context;
      assert.ok(d.brier['letter_'+suffix] < d.brier['digit_'+suffix]);
    }
  }
  const b = d.brier;
  assert.ok(Math.abs(b.letter_manager_peers - b.letter_manager_own - d.delta) < 1e-12);
  assert.ok(d.ci95[0] < d.delta && d.delta < d.ci95[1] && d.ci95[1] < 0);
  assert.ok(b.transition < b.frequency && b.frequency < b.letter_base_peers);
  assert.ok(b.letter_base_peers < b.uniform && b.uniform < b.letter_manager_peers);
  assert.ok(Math.abs(b.uniform - 2/3) < 1e-12);
});

test('the bilingual body links to the group comparison and renders the shared source', () => {
  const body = load('ModelComparisonBody.tsx');
  assert.ok(body.includes('href="#group-history"'));
  assert.ok(body.includes('<GroupComparison lang={lang}'));
  const view = load('GroupComparison.tsx');
  assert.ok(view.includes('id="group-history"'));
  assert.ok(view.includes('/research/group-history.json'));
});

test('sample limits and comparator inputs accompany the scores in both languages', () => {
  const d = JSON.parse(load('../../../public/research/group-history.json'));
  assert.deepEqual(d.controls.transition, { other_teams:11, history_rounds:5, add_per_choice:1 });
  assert.deepEqual(d.controls.frequency, { own_history_rounds:5 });
  const view = load('GroupComparison.tsx');
  assert.ok(view.includes('対照群の開発用データ'));
  assert.ok(view.includes('control groups for development'));
});
