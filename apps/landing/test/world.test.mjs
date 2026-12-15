import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decode, layout, coverage} from '../public/open/world.js';
const load = f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
const sample = ()=>JSON.parse(load('society-sim/run.json'));

test('real replay, no interpolated outcome or private persona fields',()=>{
  const d=decode(sample());
  assert.deepEqual(d.control.map(s=>s.length),[4,11,20,24,28,34]);
  assert.deepEqual(d.intervention.map(s=>s.length),[4,11,20,28,34,35]);
  assert.equal(d.start,3);
  assert.equal(d.n,36);
  assert.equal(d.edges.length,72);
  assert.doesNotMatch(JSON.stringify(d),/persona|role|decision_endpoint|trait/);
  const p=layout(d);
  assert.deepEqual(p,layout(d));
  for(const [i,a] of p.entries()){
    assert.ok(Math.hypot(...a)<148);
    for(const b of p.slice(i+1))assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>=15);
  }
});

test('reject different experiments and inconsistent populations or adoption histories',()=>{
  for(const mutate of [
    d=>d.network.edges.push([0,36]), d=>d.network.edges.push([1,0]),
    d=>d.scenario_id='other',d=>d.agents.pop(),
    d=>d.arms.control.steps[1].adoption_rate=1,
    d=>d.arms.control.steps[2].adopted[0]=36,
    d=>d.arms.control.steps[0].adopted[0]=2,
    d=>d.arms.intervention.steps.pop(),d=>d.intervention.step_from=5,
    d=>d.generated_at='bad'
  ]){const d=sample();mutate(d);assert.throws(()=>decode(d));}
});
test('public overview precedes rankings, reuses the portfolio fetch and keeps the research links',()=>{
 const home=load('open/index.html');
 assert.ok(home.includes('id="world"')&&home.indexOf('id="world"')<home.indexOf('id="rankings-band"'));
 assert.equal((home.match(/fetch\('metrics.json/g)||[]).length,1);
 for (const key of ['anicca-signals','/society-sim/','/managerbench','/open/world.js','/open/signals.js'])assert.ok(home.includes(key),key);
});

test('prediction coverage requires distinct registered interventions, real zeros and valid time',()=>{
 const data=JSON.parse(load('open/simulation-explainability.json'));
 const result=coverage(data);
 assert.equal(result.total,data.interventions.length);
 assert.equal(result.resolved,data.audit.resolved_with_actual);
 assert.equal(result.surfaces,new Set(data.interventions.map(x=>x.surface)).size);
 assert.deepEqual(Object.keys(result).sort(),['date','resolved','surfaces','total']);
 for(const change of [d=>d.audit.resolved_with_actual=null,d=>d.audit.resolved_with_actual=99,
    d=>d.updated_at=null,d=>d.interventions.push(d.interventions[0]),d=>d.audit.twin_preregistrations=-1]){
   const clone=structuredClone(data);change(clone);assert.throws(()=>coverage(clone));
 }
});

test('an aggregate cannot claim a match without an observed result, including a real zero',()=>{
 const source=JSON.parse(load('open/simulation-explainability.json'));
 const d={updated_at:source.updated_at,audit:{twin_preregistrations:1,resolved_with_actual:1},
   interventions:[{intervention_id:'one',surface:'live',status:'resolved',actual:null}]};
 for(const value of [null,undefined,'',false,'0',NaN]){
   d.interventions[0].actual=value;
   assert.throws(()=>coverage(d));
 }
 d.interventions[0].actual=0;
 assert.equal(coverage(d).resolved,1);
 d.interventions[0].status='preregistered_actual_unmeasured';
 assert.throws(()=>coverage(d));
});
