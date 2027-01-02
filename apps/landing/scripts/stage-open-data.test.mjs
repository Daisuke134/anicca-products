import { execFileSync, spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { stageLatestOpenData } from './stage-open-data.mjs';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'open-stage-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const sourceDir = join(root, 'public-open');
  const outputDir = join(root, 'out-open');
  mkdirSync(sourceDir);
  mkdirSync(outputDir);
  return { sourceDir, outputDir };
}

function data(updated_at, marker) {
  return JSON.stringify({ updated_at, marker, summary: { platforms: [] }, kpis: [] });
}

test('publishes the newest snapshot only when it is newer than canonical data', (t) => {
  const { sourceDir, outputDir } = fixture(t);
  writeFileSync(join(outputDir, 'data.json'), data('2026-11-05 16:37 JST', 'canonical'));
  writeFileSync(join(sourceDir, 'open-dashboard-data-2026-11-05-1707.json'), data('2026-11-05 17:07 JST', 'latest'));

  const result = stageLatestOpenData({ sourceDir, outputDir });

  assert.deepEqual(result, { staged: true, source: 'open-dashboard-data-2026-11-05-1707.json' });
  assert.equal(JSON.parse(readFileSync(join(outputDir, 'data.json'), 'utf8')).marker, 'latest');
});

test('recovers a missing canonical file from a valid timestamped snapshot', (t) => {
  const { sourceDir, outputDir } = fixture(t);
  writeFileSync(join(sourceDir, 'open-dashboard-data-2026-11-05-1707.json'), data('2026-11-05 17:07 JST', 'recovered'));

  const result = stageLatestOpenData({ sourceDir, outputDir });

  assert.deepEqual(result, { staged: true, source: 'open-dashboard-data-2026-11-05-1707.json' });
  assert.equal(JSON.parse(readFileSync(join(outputDir, 'data.json'), 'utf8')).marker, 'recovered');
});

test('does not roll canonical data back to an older snapshot', (t) => {
  const { sourceDir, outputDir } = fixture(t);
  writeFileSync(join(outputDir, 'data.json'), data('2026-11-05 18:07 JST', 'newer-canonical'));
  writeFileSync(join(sourceDir, 'open-dashboard-data-2026-11-05-1707.json'), data('2026-11-05 17:07 JST', 'older-snapshot'));

  const result = stageLatestOpenData({ sourceDir, outputDir });

  assert.deepEqual(result, { staged: false, source: 'data.json' });
  assert.equal(JSON.parse(readFileSync(join(outputDir, 'data.json'), 'utf8')).marker, 'newer-canonical');
});

test('fails closed on a malformed newest snapshot instead of silently publishing stale data', (t) => {
  const { sourceDir, outputDir } = fixture(t);
  writeFileSync(join(outputDir, 'data.json'), data('2026-11-05 16:37 JST', 'canonical'));
  writeFileSync(join(sourceDir, 'open-dashboard-data-2026-11-05-1607.json'), data('2026-11-05 16:07 JST', 'older'));
  writeFileSync(join(sourceDir, 'open-dashboard-data-2026-11-05-1707.json'), '{broken');

  assert.throws(() => stageLatestOpenData({ sourceDir, outputDir }));
  assert.equal(JSON.parse(readFileSync(join(outputDir, 'data.json'), 'utf8')).marker, 'canonical');
});

test('keeps a valid canonical file when there are no timestamped snapshots', (t) => {
  const { sourceDir, outputDir } = fixture(t);
  writeFileSync(join(outputDir, 'data.json'), data('2026-11-05 16:37 JST', 'canonical'));

  const result = stageLatestOpenData({ sourceDir, outputDir });

  assert.deepEqual(result, { staged: false, source: 'data.json' });
  assert.equal(JSON.parse(readFileSync(join(outputDir, 'data.json'), 'utf8')).marker, 'canonical');
});

import { aggregateAniccaScreenEvents } from './open-mixpanel-analytics.mjs';
import { seedProductionScreens } from './stage-open-data.mjs';

test('keep the latest verified production screens across Export timeouts without replacing the funnel', () => {
  const sample = day => aggregateAniccaScreenEvents([{event:'screen_viewed', properties:{
    app_id:'ai.anicca.app.ios', app_environment:'production', screen_instance_id:'demo', screen_id:'home'
  }}], {observedAt:new Date(day)});
  const old = {...sample('2026-11-18T12:00Z'), funnel:{marker:'local'}};
  const latest = {...sample('2026-12-17T10:32Z'), funnel:{marker:'remote'}};
  const now = new Date('2026-12-17T13:00Z');
  const target = {product_analytics:{anicca_ios:old}};
  const seed = candidate => seedProductionScreens(target, candidate, now);
  for (const candidate of [null, {...latest, status:'unavailable'}, {...latest,app_environment:'simulator'},
    {...latest,data_from:'2025-01-01'}, {...latest,observed_at:'2026-12-17T23:00Z'},
    {...latest,coverage:{}}, {...latest,source:'other'}, {...latest,distinct_id:'private'}]) {
    assert.equal(seed(candidate),false);
    assert.equal(target.product_analytics.anicca_ios,old);
  }
  assert.equal(seed(latest),true);
  const expected = {...latest,funnel:old.funnel};
  assert.deepEqual(target.product_analytics.anicca_ios,expected);
  assert.equal(seed(old),false);
  assert.equal(seed(sample('2026-12-17T04:58Z')),false);
  assert.deepEqual(target.product_analytics.anicca_ios,expected);
});

test('publishing blocks individual records even when refresh jobs restore old schemas', async () => {
  const { publicDashboard } = await import('./stage-open-data.mjs');
  const privateRows = [{owner:'PRIVATE',task_id:'PRIVATE'}];
  const data = { handoffs: ['PRIVATE'], agents: privateRows, by_agent: privateRows, loops:privateRows,
    agent_efficiency:{agents: privateRows}, usage_snapshot:{bots: privateRows},
    businesses:[{name:'Business',owner:'PRIVATE'}], public_work:privateRows,naive:{agents:13} };
  assert.deepEqual(publicDashboard('metrics.json', data),
    {registered_loops:1,businesses:[{name:'Business'}],naive:{agents:13}});
  for(const file of ['usage-snapshot.json','life.json','company-todo.json','claims-snapshot.json'])
    assert.doesNotMatch(JSON.stringify(publicDashboard(file,{tasks:privateRows,bots:privateRows,notes:['PRIVATE']})), /PRIVATE/);
  assert.doesNotMatch(JSON.stringify(publicDashboard('token-survival.json',{agents:privateRows,guard_actions:['PRIVATE']})), /PRIVATE/);
  assert.throws(()=>publicDashboard('team/team.json',{owners:privateRows}));
});

test('legacy training exports are projected before deployment, including nested records', async () => {
  const {publicDashboard} = await import('./stage-open-data.mjs');
  const result = publicDashboard('training-feed.json', {
    recent_training_rows:[{training_id:'PRIVATE',public_artifact_url:'PRIVATE'}], source_ledgers:['PRIVATE'],
    totals:{training_rows:23,notes:'PRIVATE'}, platforms:[{platform:'bluesky',name:'PRIVATE',
      latest_ts_jst:'PRIVATE',account:'PRIVATE',measured_reactions:5,ontology_connection:'PRIVATE'}]});
  assert.equal(result.totals.training_rows,23);
  assert.equal(result.platforms[0].measured_reactions,5);
  assert.doesNotMatch(JSON.stringify(result),/PRIVATE|recent_training_rows|latest_ts_jst/);
});

test('public ontology presents aggregate training observations only', () => {
  const html = readFileSync(new URL('../public/ontology/index.html', import.meta.url),'utf8');
  assert.doesNotMatch(html,/recent_training_rows|training_id|public_artifact_url|presim_score|EN post ->/);
  assert.match(html,/fmtNum\(tot.measured_reactions\)/);
});

test('company score publishes only its timestamp and numeric total', async () => {
  const {publicDashboard} = await import('./stage-open-data.mjs');
  const project = overall => publicDashboard('company-score.json', {
    generated_at:'2026-12-20T00:00:00Z', overall, metrics:{internal:true}
  });
  assert.deepEqual(project(0), {generated_at:'2026-12-20T00:00:00.000Z', overall:0});
  assert.equal(project({internal:true}).overall, null);
});

test('ontology groups distinguish unknown coverage from measured zero and mark stale observations', async () => {
  const {runInNewContext} = await import('node:vm');
  const html = readFileSync(new URL('../public/ontology/index.html', import.meta.url),'utf8');
  const render = html.slice(html.indexOf('function renderOntology()'),html.indexOf('function renderLoop()'));
  const fields = {};
  const $ = key => fields[key] ??= {querySelectorAll:()=>[]};
  const totals = {denominator_surfaces:24,observations_by_freshness:{fresh:3,disconnected:1,stale:2}};
  const state = {onto:{totals,updated_at_iso:'2020-01-01T00:00:00Z'},activeTypes:new Set()};
  const run = () => runInNewContext(render+';renderOntology()', {state,$,fmtNum:n=>String(n),
      buildGraphLayout(){},renderPlatforms(){}});
  run();
  assert.equal(fields['k-connected'].textContent,'Unknown');
  assert.match(fields['onto-updated'].textContent,/STALE/);
  assert.equal(fields['k-fresh'].textContent,'50%');
  totals.fully_connected_surfaces=0;
  run();
  assert.equal(fields['k-connected'].textContent,'0 / 24');
  assert.match(html,/Platform groups/);
});

test('public data keeps aggregate totals without private schedules or routes', async () => {
  const {publicDashboard} = await import('./stage-open-data.mjs');
  const input = {
    wallet_outlook:{note:'PRIVATE'},
    upcoming_charges:{source:'PRIVATE',note:'PRIVATE',items:[
      {kind:'personal',name:'PRIVATE'},{kind:'company',name:'service',source:'PRIVATE',memo:'PRIVATE'}]},
    products:[{source:'team/research/PRIVATE.md'}],
    app_funnels:{link_step:{status:'unmeasured',reason:'team-outbox/PRIVATE',ct_values:['PRIVATE']},
      sns_entries:[{account:'PRIVATE'}],apps:[{views:5}]}
  };
  const out = publicDashboard('data.json',input);
  assert.doesNotMatch(JSON.stringify(out), /PRIVATE/);
  assert.equal(out.upcoming_charges,undefined);
  assert.equal(out.products[0].source,null);
  assert.equal(out.app_funnels.apps[0].views,5);
  assert.equal(out.app_funnels.link_step.status,'unmeasured');
  assert.deepEqual(publicDashboard('data.json',out),out);
});

test('public snapshots strip local routes and withdrawn section names but retain public links', async () => {
  const {publicDashboard} = await import('./stage-open-data.mjs');
  for (const name of ['data.json','metrics.json']) {
    const inputs = ['cfo/a','source: finance/a','files/a','~/notes','/tmp/a','/home/a','/opt/a','/private/a','/var/a'];
    const url = 'https://example.org/files/report';
    const out = publicDashboard(name, {
      fx:inputs, report:{'files/internal':1,url},
      box_refresh:{preserved_rich_sections:['summary','wallet_outlook','upcoming_charges',null]},
    });
    assert.deepEqual(out.fx, inputs.map(() => null));
    assert.deepEqual(out.report,{url});
    assert.deepEqual(out.box_refresh.preserved_rich_sections,['summary']);
  }
});

test('separate feeds publish counts without private notes or per-account rows', async t => {
  const {projectPublicFiles}=await import('./stage-open-data.mjs');
  const {outputDir}=fixture(t);
  const raw={updated_at:'2026-12-21 11:00 JST', source:'team/PRIVATE', upcoming_charges:['PRIVATE'],
    predictions:{registry_open:0,source:'files/PRIVATE'}, daemon:{blocker:'anicca-ops/PRIVATE'}};
  const input={
    'intervention-loop':raw,'twin-dashboard':raw,
    'client-work':{...raw,platforms:[{platform:'Shop',listings:5,account:'PRIVATE'}],listings:[{action:'PRIVATE'}]},
    transparency:{...raw,totals:{preregistered:1,resolved_with_measured_diff:0,calibration_pairs:null,extra:'PRIVATE'},items:['PRIVATE']},
  };
  const read=name=>JSON.parse(readFileSync(join(outputDir,name+'.json'),'utf8'));
  for(const [key,value] of Object.entries(input)) writeFileSync(join(outputDir,key+'.json'),JSON.stringify(value));
  projectPublicFiles(outputDir);
  projectPublicFiles(outputDir);
  for(const key of Object.keys(input)) assert.doesNotMatch(JSON.stringify(read(key)),/PRIVATE/);
  assert.deepEqual(read('client-work'),{updated_at:raw.updated_at,platforms:[{platform:'Shop',listings:5}],listing_count:1});
  assert.deepEqual(read('transparency'),{updated_at:raw.updated_at,totals:{preregistered:1,resolved_with_measured_diff:0,calibration_pairs:null}});
  for(const name of ['intervention-loop','twin-dashboard']) assert.equal(read(name).predictions.registry_open,0);
});

test('legacy intervention snapshots retain only dated public measurements', async () => {
  const {publicDashboard}=await import('./stage-open-data.mjs');
  const stage = input => publicDashboard('intervention-loop.json', input);
  const updated_at_iso='2025-01-02T03:04:05.123456+09:00';
  const sample = {window_seconds:62,messages_seen:120,posts_seen:50,en_posts_seen:20,
    distress_signals:0,signals_per_min:0};
  const result = stage({updated_at_iso, status:'RUNNING', status_reason:'PRIVATE', method:'PRIVATE',
    refresh:'PRIVATE', extra:'PRIVATE', channel_view:{bluesky:{owner:'PRIVATE'}},
    daemon:{state:'RUNNING',last_heartbeat:'PRIVATE'},
    interventions:{replies_sent:0,real_outcomes_measured:3,shadow_events_note:'PRIVATE'},
    predictions:{registry_open:0,registry_resolved_recent:4,source:'PRIVATE'},
    jetstream_sample:{...sample,by_class:{PRIVATE:1},crisis_flagged:1,dukkha_weight_sum:1,dukkha_per_min:1}});
  assert.deepEqual(result.jetstream_sample,sample);
  assert.equal(result.updated_at_iso,updated_at_iso);
  assert.equal(result.updated_at,'2025-01-02 03:04 JST');
  assert.equal(result.status,'SAMPLED');
  assert.equal(result.daemon.state,'UNKNOWN');
  assert.equal(result.interventions.replies_sent,null);
  assert.equal(result.interventions.real_outcomes_measured,null);
  assert.equal(result.predictions.registry_open,0);
  assert.equal(result.predictions.registry_resolved_recent,null);
  assert.equal(result.predictions.sim_gate_preregistrations,null);
  assert.doesNotMatch(JSON.stringify(result),/PRIVATE/);
  assert.deepEqual(stage(result),result);
  for (const updated_at_iso of [undefined,'PRIVATE','2025-02-29T00:10:00Z','2999-01-01T00:00:00Z']) {
    const unknown=stage({updated_at_iso,updated_at:'PRIVATE',jetstream_sample:{
      window_seconds:0,messages_seen:-1,posts_seen:0,en_posts_seen:0.5,
      distress_signals:'2',signals_per_min:Infinity}});
    assert.equal(unknown.status,'UNKNOWN');
    assert.deepEqual(unknown.jetstream_sample,{window_seconds:null,messages_seen:null,posts_seen:0,
      en_posts_seen:null,distress_signals:null,signals_per_min:null});
    assert.doesNotMatch(JSON.stringify(unknown),/PRIVATE/);
  }
});

test('usage coverage rejects nested details in otherwise allowed fields', async () => {
  const {publicDashboard}=await import('./stage-open-data.mjs');
  const stage = input => publicDashboard('token-survival.json',input);
  const source={updated_at_iso:'2025-01-02T03:04:05+09:00',agents_total:13,activity_count:6,hp_measured_count:0};
  assert.deepEqual(stage(source),source);
  assert.deepEqual(stage({...source,activity_count:{name:'PRIVATE'}}),{...source,activity_count:null});
  assert.deepEqual(stage({...source,hp_measured_count:14}),{...source,hp_measured_count:null});
  assert.doesNotMatch(JSON.stringify(stage({updated_at_iso:'PRIVATE',agents_total:['PRIVATE']})),/PRIVATE/);
});

test('simulation audit exposes only named counts and observation time', async t => {
  const {projectPublicFiles}=await import('./stage-open-data.mjs');
  const {outputDir}=fixture(t);
  const path=join(outputDir,'simulation-explainability.json');
  const updated_at='2026-12-14T00:41:10+09:00';
  writeFileSync(path,JSON.stringify({updated_at,interventions:[{persona_id:'PRIVATE'}],
    audit:{with_original_explainability:0,twin_preregistrations:1,chosen_always_A:-1,extra:3,not_simulated_examples:['PRIVATE']}}));
  projectPublicFiles(outputDir);
  assert.deepEqual(JSON.parse(readFileSync(path,'utf8')),{updated_at,audit:{
    with_original_explainability:0,twin_preregistrations:1,chosen_always_A:null,resolved_with_actual:null,
    presim_log_rows:null,presim_log_with_intervention_id:null,presim_log_with_actual:null}});
});

test('dashboard source labels only reference public feeds', () => {
  const html=readFileSync(new URL('../public/open/ledger/index.html',import.meta.url),'utf8');
  const labels=html.match(/<p [^>]*>[^<]*Sources?: [^<]*<\/p>/g);
  assert.ok(labels?.length);
  assert.ok(!labels.some(s=>/anicca-ops|\bteam\/|\.py\b/.test(s)));
});

test('social summaries exclude accounts and preserve coverage through restaging', async () => {
  const {publicDashboard} = await import('./stage-open-data.mjs');
  const stage = input => publicDashboard('data.json', input);
  const result = stage({
    social_accounts:[{account:'PRIVATE',likes:0,followers:4},{followers:6,likes:false,posts:-3}],
    box_refresh:{preserved_rich_sections:['social_accounts']},
    nested:{social_summary:{accounts:2,account:'PRIVATE',likes:{total:9,measured:3}}},
  });
  const unknown = {total:null,measured:0};
  assert.deepEqual(result.social_summary, {accounts:2,likes:{total:0,measured:1},
    followers:{total:10,measured:2},posts:unknown,comments:unknown,impressions_7d:unknown});
  assert.deepEqual(result.nested.social_summary.likes, unknown);
  assert.deepEqual(result.box_refresh.preserved_rich_sections,['social_summary']);
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE|social_accounts/);
  assert.deepEqual(stage(result), result);
});

test('the existing publication stages the training aggregate with the reviewed feeds', () => {
  const workflow = readFileSync(new URL('../../../.github/workflows/open-metrics.yml', import.meta.url), 'utf8');
  const files = workflow.match(/^ *files=\((.*)\)$/m)?.[1];
  assert.equal(files, '"$public/metrics.json" "$public/team/team.json" "$public/training-feed.json" "$public/surface-summary.json"');
  assert.match(workflow, /stage_open_feeds\.py \.\.\/metrics\.json "\$public"/);
  assert.doesNotMatch(workflow, /training-feed\.jsonl/);
});

test('hourly checkout keeps the company inputs, ledgers and history while skipping binary assets', t => {
  const workflow = readFileSync(new URL('../../../.github/workflows/open-data.yml', import.meta.url), 'utf8');
  assert.match(workflow, /^ +filter: blob:none$/m);
  assert.ok(workflow.includes('sparse-checkout-cone-mode: false'));
  const rules = workflow.match(/^ +sparse-checkout: \|\n((?: {12}.*\n)+)/m)[1].replace(/^ {12}/gm, '');
  const { sourceDir: cwd, outputDir: HOME } = fixture(t);
  const git = (args, input) => execFileSync('git', args, {
    cwd, input, encoding: 'utf8', env: { PATH: process.env.PATH, HOME, GIT_CONFIG_NOSYSTEM: '1' },
  });
  const keep = ['README.md', 'team/scripts/company_page.py', 'team/scripts/open/stage_open_feeds.py',
    'team/company/company.json', 'team/metrics/daily.csv', 'team/ledger.md',
    'team/inbox/agent.md', 'team/events/day.jsonl', 'team/distribution/scheduled-history.json',
    'team/new/input.mp4.json', 'tools/society-sim/run1_results.json', 'team/unified-twin/summary.json'];
  const skip = ['tools/society-sim/other.json', 'outside/input.json', 'team/photo.png', 'team/assets/clip.mp4',
    'team/a/b/clip.mov', 'team/a/b/raw.wav', 'team/archive.zip', 'team/archive.part01'];
  git(['init', '-q']);
  for (const file of [...keep, ...skip]) {
    mkdirSync(dirname(join(cwd, file)), { recursive: true });
    writeFileSync(join(cwd, file), 'fixture');
  }
  git(['add', '.']);
  git(['sparse-checkout', 'set', '--no-cone', '--stdin'], rules);
  assert.deepEqual(git(['ls-files', '-t']).trim().split('\n').filter(row => row.startsWith('H '))
    .map(row => row.slice(2)), keep.sort());
});

test('company refresh only receives a newly generated v2 summary', t => {
  const workflow=readFileSync(new URL('../../../.github/workflows/open-data.yml',import.meta.url),'utf8');
  const program=workflow.split('- name: Make the public copy')[1].split('run: |')[1]
    .split('python3 team/scripts/company_page.py public')[0].replace(/^          /gm,'');
  for(const mode of ['legacy','success','partial','no-output']){
    const {sourceDir:cwd}=fixture(t);
    mkdirSync(join(cwd,'team/scripts'),{recursive:true});
    mkdirSync(join(cwd,'team/unified-twin'));
    if(mode!=='legacy')writeFileSync(join(cwd,'team/unified-twin/summary.json'),'old');
    writeFileSync(join(cwd,'team/scripts/unified_twin_check.py'),`
from pathlib import Path
import sys
p=Path('team/unified-twin/summary.json')
Path('ran').touch()
assert not p.exists() and sys.argv[1:]==['--write']
if '${mode}'!='no-output': p.write_text('fresh')
if '${mode}'=='partial': sys.exit(1)
`);
    writeFileSync(join(cwd,'team/scripts/company_page.py'),`
from pathlib import Path
import sys
assert sys.argv[1:]==['refresh']
p=Path('team/unified-twin/summary.json')
print(Path('ran').exists(),p.read_text() if p.exists() else 'absent')
`);
    const out=execFileSync('bash',['-eo','pipefail','-c',program],{cwd,encoding:'utf8'});
    assert.equal(out.trim().split('\n').at(-1),mode==='legacy'?'False absent':mode==='success'?'True fresh':'True absent');
    assert.equal(out.includes('::warning'),['partial','no-output'].includes(mode));
  }
});

// Exercise the workflow's real shell and Git against a disposable local remote only.
function publishSnapshot(t, fault = '') {
  const { sourceDir: cwd, outputDir: runner } = fixture(t);
  const remote = join(runner, 'remote.git');
  const env = {
    PATH: process.env.PATH, HOME: runner, RUNNER_TEMP: runner, GIT_CONFIG_NOSYSTEM: '1',
    GIT_ALLOW_PROTOCOL: 'file', GITHUB_REPOSITORY: 'sample/app', GH_TOKEN: 'test',
    GIT_AUTHOR_NAME:'test', GIT_AUTHOR_EMAIL:'test@example.invalid',
    GIT_COMMITTER_NAME:'test', GIT_COMMITTER_EMAIL:'test@example.invalid',
  };
  const git=(...args)=>execFileSync('git',args,{cwd,env,encoding:'utf8'}).trim();
  git('init','-q','-b','open-data');
  for (const file of ['data.json','queue.json','other.json','team.json','history.json']) {
    writeFileSync(join(cwd,file),'{"revision":1}');
  }
  git('add','.');
  git('commit','-qm','initial');
  git('clone','-q','--bare','.',remote);
  const initial=git('rev-parse','HEAD');
  writeFileSync(join(cwd,'queue.json'),'{"revision":2}');
  git('commit','-qam','concurrent queue refresh');
  git('push','-q',remote,'HEAD:refs/heads/concurrent');
  const concurrent=git('rev-parse','HEAD');
  git('config','--global','url.'+remote+'.insteadOf','https://github.com/sample/app.git');
  for(const file of ['company.json','team.json','private.json'])writeFileSync(join(runner,file),'{"revision":3}');
  const workflow=readFileSync(new URL('../../../.github/workflows/open-data.yml',import.meta.url),'utf8');
  const program=workflow.split('- name: Put it on the open-data branch')[1].split('run: |')[1].replace(/^          /gm,'');
  const result=spawnSync('bash',['-eo','pipefail','-c',`
    git() {
      if [[ "$1" == fetch && "$FAULT" == timeout ]]; then return 124; fi
      if [[ "$1" == push && "$FAULT" == lost-response ]]; then
        echo attempt
        command git "$@" && return 124
      fi
      if [[ "$1" == push && "$FAULT" == race ]]; then
        command git --git-dir="$REMOTE" update-ref refs/heads/open-data "$NEW"
      fi
      command git "$@"
    }
${program}`],{cwd,encoding:'utf8',env:{...env,FAULT:fault,REMOTE:remote,NEW:concurrent}});
  const read=(...args)=>git('--git-dir='+remote,...args);
  return {result,read,initial,concurrent};
}

test('hourly snapshot keeps every other public blob in one root commit and excludes unstaged files',t=>{
  const {result,read}=publishSnapshot(t);
  assert.equal(result.status,0,result.stderr);
  assert.equal(read('rev-list','--count','open-data'),'1');
  assert.equal(read('ls-tree','--name-only','open-data'),'company.json\ndata.json\nother.json\nqueue.json\nteam.json');
  for(const file of ['data.json','other.json','queue.json','company.json','team.json']){
    assert.equal(JSON.parse(read('show','open-data:'+file)).revision,['company.json','team.json'].includes(file)?3:1);
  }
});
for(const fault of ['race','timeout'])test('hourly snapshot preserves remote on '+fault,t=>{
  const {result,read,initial,concurrent}=publishSnapshot(t,fault);
  assert.notEqual(result.status,0);
  assert.equal(read('rev-parse','open-data'),fault==='race'?concurrent:initial);
});
test('a lost acknowledgement does not retry a completed publication',t=>{
  const {result,read}=publishSnapshot(t,'lost-response');
  assert.equal(result.status,124);
  assert.equal(result.stdout.split('attempt').length,2);
  assert.ok(result.stdout.includes('candidate='+read('rev-parse','open-data')));
});
