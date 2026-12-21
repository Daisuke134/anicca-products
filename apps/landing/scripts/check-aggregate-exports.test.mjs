import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkGraph, checkScore} from './check-aggregate-exports.mjs';

test('only validated time and score leave the scorecard', () => {
  const score = {generated_at:'2026-12-21T02:00:00Z', overall:0};
  checkScore(score);
  checkScore({...score,generated_at:new Date(score.generated_at).toISOString()});
  for (const extra of [{metrics:{}},{agent_efficiency:{}},{overall:null},{generated_at:'PRIVATE'}])
    assert.throws(() => checkScore({...score, ...extra}));
});

test('public graph preserves counts and excludes individual details', () => {
  const data = JSON.parse(readFileSync(new URL('../public/open/ontology-graph.json',import.meta.url)));
  checkGraph(data);
  for (const change of [g=>g.nodes[0].name='PRIVATE',g=>g.nodes[0].detail='PRIVATE',
    g=>g.edges[0].to='PRIVATE',g=>g.edges[0].count++,g=>g.platforms[0].id='PRIVATE',
    g=>g.totals.objects_by_type.PRIVATE=1,g=>g.note='PRIVATE']) {
    const copy = structuredClone(data);
    change(copy);
    assert.throws(() => checkGraph(copy));
  }
});
