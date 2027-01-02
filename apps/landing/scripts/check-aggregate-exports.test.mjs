import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {checkDecisionFile} from './stage-open-data.mjs';
import {checkGraph, checkScore, graphFile} from './check-aggregate-exports.mjs';

const snapshot = () => readFileSync(graphFile(fileURLToPath(new URL('../public/open/ontology-graph.json',import.meta.url))));

test('only validated time and score leave the scorecard', () => {
  const score = {generated_at:'2026-12-21T02:00:00Z', overall:0};
  checkScore(score);
  checkScore({...score,generated_at:new Date(score.generated_at).toISOString()});
  checkScore({...score,generated_at:'2026-12-28T13:51:31.390026+09:00'}); // Python isoformat microseconds
  for (const extra of [{metrics:{}},{agent_efficiency:{}},{overall:null},{generated_at:'PRIVATE'}])
    assert.throws(() => checkScore({...score, ...extra}));
});

test('public graph preserves counts and excludes individual details', () => {
  const data = JSON.parse(snapshot());
  checkGraph(data);
  for (const change of [g=>g.nodes[0].name='PRIVATE',g=>g.nodes[0].detail='PRIVATE',
    g=>g.edges[0].to='PRIVATE',g=>g.edges[0].count++,g=>g.platforms[0].id='PRIVATE',
    g=>g.totals.objects_by_type.PRIVATE=1,g=>g.note='PRIVATE']) {
    const copy = structuredClone(data);
    change(copy);
    assert.throws(() => checkGraph(copy));
  }
});

test('a named graph can only reuse a checked public aggregate with its original time', async () => {
  const {stageGraph} = await import('./check-aggregate-exports.mjs');
  const prior = {
    updated_at:'2025-01-01 09:00 JST',updated_at_iso:'2025-01-01T00:00:00Z',
    totals:{objects:1,links:0,objects_by_type:{Agent:1},links_by_type:{},
      observations_by_freshness:{},integrity_errors:0,dangling_links:0,
      fully_connected_surfaces:null,denominator_surfaces:null},
    nodes:[{id:'hub:Agent',type:'Agent',name:'Agent ×1',status:'hub',count:1}],
    edges:[],platforms:[]
  };
  const legacy = {...prior,ontology_built_at:'2025-01-01T09:00+09:00',
    source:'anicca-ops team/ontology/latest.json (build_ontology.py)',refresh:'hourly',note:'PRIVATE',
    nodes:[{id:'agent:PRIVATE',type:'Agent',name:'PRIVATE',detail:'PRIVATE',status:'stale'}]};
  const noRead = () => {throw Error('no prior available')};
  assert.equal(await stageGraph(prior,noRead),prior);
  assert.deepEqual(await stageGraph(legacy,async () => structuredClone(prior)),prior);
  await assert.rejects(stageGraph(legacy,noRead),/no prior/);
  for (const bad of [legacy,{...prior,note:'PRIVATE'},{...prior,edges:[{from:'PRIVATE'}]},
      {...prior,updated_at:'2999-01-01 09:00 JST',updated_at_iso:'2999-01-01T00:00:00Z'}]) {
    await assert.rejects(stageGraph(legacy,async () => bad));
  }
  for (const bad of [{...prior,note:'PRIVATE'}, {...legacy,extra:true},
      {...legacy,source:'other'}, {...legacy,nodes:prior.nodes}]) {
    await assert.rejects(stageGraph(bad,async () => prior));
  }
});

test('the graph validator rejects future observations on every input path', () => {
  const data = JSON.parse(snapshot());
  data.updated_at = '2999-01-01 09:00 JST';
  data.updated_at_iso = '2999-01-01T00:00:00Z';
  assert.throws(() => checkGraph(data));
});

test('platform groups cannot exceed the graph totals', () => {
  const data = JSON.parse(snapshot());
  const row = data.platforms[0];
  const channels = row.channels;
  row.channels = (data.totals.objects_by_type.Channel ?? 0) + 1;
  assert.throws(() => checkGraph(data));
  row.channels = channels;
  row.observations = row.fresh = data.totals.objects + 1;
  row.stale = row.disconnected = row.unknown = 0;
  row.fresh_rate = 1;
  assert.throws(() => checkGraph(data));
});

const quota = {updated_at_iso:'2025-01-02T03:04:05.123456+09:00', agents_total:2, activity_count:0, hp_measured_count:2};

test('team activity accepts only complete aggregate observations', async () => {
  const {checkQuota} = await import('./check-aggregate-exports.mjs');
  checkQuota(quota);
  for (const bad of [{agents:[]}, {updated_at_iso:'2025-02-29T00:00:00Z'},
    {updated_at_iso:'2099-01-01T00:00:00Z'}, {updated_at_iso:'2025-01-01T00:00:00'},
    {agents_total:0, hp_measured_count:0}, {activity_count:null}, {activity_count:-1},
    {hp_measured_count:3}, {hp_measured_count:0.5}, {agents_total:'2'}])
    assert.throws(() => checkQuota({...quota,...bad}));
  const {activity_count,...missing} = quota;
  assert.throws(() => checkQuota(missing));
});

test('packaged graph reaches the original export URL only after validation', async t => {
  const {mkdtempSync, mkdirSync, writeFileSync, rmSync, symlinkSync, unlinkSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const {join} = await import('node:path');
  const {execFileSync} = await import('node:child_process');
  const script = fileURLToPath(new URL('./check-aggregate-exports.mjs', import.meta.url));
  const root = mkdtempSync(join(tmpdir(),'open-graph-'));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  const dir = join(root,'out/open');
  const url = join(dir,'ontology-graph.json');
  const child = join(url,'aggregate.json');
  const run = flag => execFileSync(process.execPath,[script,dir,flag],{stdio:'pipe'});
  mkdirSync(url,{recursive:true});
  const summary = readFileSync(new URL('../public/open/surface-summary.json', import.meta.url));
  writeFileSync(join(dir,'surface-summary.json'),summary);
  writeFileSync(join(dir,'decisions.json'),JSON.stringify({updated_at:'2027-01-01T00:00:00Z',pending_count:0}));
  const data = snapshot();
  writeFileSync(child,data);
  const token = join(dir,'token-survival.json');
  const aggregate = join(token,'aggregate.json');
  const content = JSON.stringify(quota);
  writeFileSync(token,content);
  assert.throws(() => run('--stage-graph'));
  unlinkSync(token);
  mkdirSync(token);
  writeFileSync(aggregate,content);
  run('--stage-graph');
  assert.equal(readFileSync(aggregate,'utf8'),content);
  writeFileSync(aggregate,JSON.stringify({...quota,agents:[]}));
  assert.throws(() => run('--stage-graph'));
  assert.throws(() => run('--emit-graph'));
  writeFileSync(aggregate,content);
  assert.deepEqual(readFileSync(child),data);
  writeFileSync(join(url,'unexpected'),'{}');
  assert.throws(() => run('--emit-graph'));
  unlinkSync(join(url,'unexpected'));
  writeFileSync(child,'{"notCounts":true}');
  assert.throws(() => run('--emit-graph'));
  unlinkSync(child);
  writeFileSync(join(root,'other'),data);
  symlinkSync(join(root,'other'),child);
  assert.throws(() => run('--emit-graph'));
  unlinkSync(child);
  writeFileSync(child,data);
  // JSON.parse keeps the last occurrence. Do not emit discarded source fields.
  writeFileSync(aggregate,'{"activity_count":["discard"],'+content.slice(1));
  run('--emit-graph');
  assert.deepEqual(readFileSync(url),data);
  assert.equal(readFileSync(token,'utf8'),content);
  run('--emit-graph');
  writeFileSync(join(dir,'company-score.json'), JSON.stringify({generated_at:quota.updated_at_iso, overall:0}));
  run('');
  const company=join(dir,'company.json');
  writeFileSync(company,JSON.stringify({groups:[]}));
  run('');
  writeFileSync(company,JSON.stringify({simulations:{version:2,private:'discard'}}));
  assert.throws(()=>run(''));
  writeFileSync(company,JSON.stringify({tiktok_200:{private:'discard'}}));
  assert.throws(()=>run(''));
  unlinkSync(company);
  writeFileSync(token,JSON.stringify({...quota,activity_count:null}));
  assert.throws(() => run(''));
});

test('response observations stay aggregated by type', () => {
  const data = JSON.parse(snapshot());
  const type = 'HAS_OBSERVATION';
  data.edges.push({from:'hub:Response', to:'hub:MetricObservation', type, count:1});
  data.totals.links++;
  data.totals.links_by_type[type] = (data.totals.links_by_type[type] ?? 0) + 1;
  checkGraph(data);
  data.edges.at(-1).from = 'hub:Agent';
  assert.throws(() => checkGraph(data));
});

test('surface coverage publishes counts only and keeps missing measurements separate', async () => {
  const {checkSurfaceSummary} = await import('./check-aggregate-exports.mjs');
  const data = {observed_at:'2026-01-01T12:00:00+09:00',total:24,fully_connected:1,partial:2,disconnected:21,measured:15};
  checkSurfaceSummary(data);
  for (const change of [{rows:[]},{observed_at:'2099-01-01T00:00:00Z'},{total:23},
    {partial:3},{measured:null},{measured:25},{fully_connected:-1,partial:4}])
    assert.throws(() => checkSurfaceSummary({...data,...change}));
});

test('coverage distinguishes records from full connections and keeps the audit clock', async () => {
  const {runInNewContext} = await import('node:vm');
  const page = readFileSync(new URL('../public/ontology/index.html', import.meta.url),'utf8');
  const code = page.slice(page.indexOf('function renderSurfaceSummary'),page.indexOf('async function loadLiveData'));
  const fields = {};
  const $ = id => fields[id] ??= {};
  const data = {observed_at:'2021-01-01T00:00:00Z',total:24,fully_connected:1,partial:6,disconnected:17,measured:18};
  const render = value => runInNewContext(code+'; renderSurfaceSummary(value)', {$,value});
  render(data);
  assert.match(fields['surface-clock'].textContent,/STALE.*2021/);
  assert.match(fields['surface-summary'].textContent,/1 fully connected.*6 partial.*17 disconnected/);
  assert.match(fields['surface-records'].textContent,/18.*6/);
  render(null);
  assert.equal(fields['surface-summary'].textContent,'Unavailable');
  assert.equal(fields['surface-records'].textContent,'');
});

test('decision export permits only a UTC snapshot and pending count', () => {
  const row = {updated_at:'2027-01-02T00:00:00Z', pending_count:3};
  const folder = mkdtempSync(join(tmpdir(),'open-decision-test-'));
  const file = join(folder,'decisions.json');
  try {
    assert.throws(() => checkDecisionFile(folder));
    for (const bad of [null, [], {}, {...row, cards:[]}, {...row, draft:'PRIVATE'},
        {...row, other:{id:'PRIVATE'}}, ...[-1,1.2,NaN,Number.MAX_SAFE_INTEGER+1,'3',null,true].map(pending_count=>({...row,pending_count})),
        ...['2027-02-30T00:00:00Z','2027-01-01T24:00:00Z','2027-01-01T00:00:00+09:00','invalid',null].map(updated_at=>({...row,updated_at}))]) {
      writeFileSync(file,JSON.stringify(bad));
      assert.throws(() => checkDecisionFile(folder), err=>!err.message.includes('PRIVATE'));
    }
    for (const bytes of ['PRIVATE', '{"pending_count":"PRIVATE",'+JSON.stringify(row).slice(1)]) {
      writeFileSync(file,bytes);
      assert.throws(() => checkDecisionFile(folder), err=>!err.message.includes('PRIVATE'));
    }
    for (const value of [row, {...row,updated_at:'2027-01-02T00:00:00.050Z',pending_count:0}]) {
      writeFileSync(file,JSON.stringify(value,null,2)+'\n');
      checkDecisionFile(folder);
    }
    renameSync(file,join(folder,'original'));
    symlinkSync('original',file);
    assert.throws(() => checkDecisionFile(folder));
  } finally { rmSync(folder,{recursive:true,force:true}); }
});

test('public dashboard contains no personal decision deck or approval actions', () => {
  const page=readFileSync(new URL('../public/open/index.html',import.meta.url),'utf8');
  assert(!/judgeCards|judgeAct|judge-deck|open-judge-done|\.incoming\b|\.draft\b|localStorage/.test(page));
  assert(page.includes('pending_count'));
  checkDecisionFile(fileURLToPath(new URL('../public/open/',import.meta.url)));
});
