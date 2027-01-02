import assert from 'node:assert/strict';
import {checkDecisionFile, publicDashboard} from './stage-open-data.mjs';
import {existsSync, lstatSync, readdirSync, readFileSync, rmdirSync, unlinkSync, writeFileSync} from 'node:fs';
import {basename, dirname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const types = new Set('Company Product Platform Channel Agent Being Tool Modality RevenueStream Stimulus Response MetricObservation Blocker'.split(' '));
const relations = new Set('OWNS BLOCKED_BY MEASURED_BY DISTRIBUTES_ON OPERATED_BY MONETIZES_VIA USES_MODALITY TARGETS DELIVERS_VIA AUTHORED_BY ELICITED OBSERVED_ON HAS_OBSERVATION'.split(' '));
const kinds = new Set('marketplace social analytics messaging publishing payments hosting email chain app_store scheduler'.split(' '));
const states = new Set(['live','browser_only','not_applicable','disconnected']);
const keys = (data, list) => assert.deepEqual(Object.keys(data).sort(), list.split(' ').sort());
const count = n => assert(Number.isSafeInteger(n) && n >= 0);
function date(value) {
  assert(typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(Z|[+-]\d\d:\d\d)$/.test(value));
  assert(Number.isFinite(Date.parse(value)));
}

export function checkScore(data) {
  keys(data, 'generated_at overall');
  date(data.generated_at);
  assert(Number.isFinite(data.overall) && data.overall >= 0 && data.overall <= 100);
}

const scoreGroups = new Set([
  'ios_growth:dau_unflagged:people', 'ios_growth:d1_return_pct:percent',
  'ios_growth:practice_days_7d_median:days',
  'election:turnout_pct:percent', 'comedy:judge_score:points', 'ios_revenue:paid:subscriptions',
  ...'app_opened onboarding_started onboarding_completed onboarding_paywall_arrived paywall_shown purchase_started purchase_result trial_started'
    .split(' ').map(metric => 'ios_funnel:' + metric + ':events')
]);

export function checkTiktok200(data) {
  assert(data && Object.keys(data).length === 11);
  const {as_of, registered, scored, reached, expected} = data;
  date(as_of);
  assert(as_of.length === 20 && Date.parse(as_of) <= Date.now() && new Date(as_of).toISOString() === as_of.replace(/Z$/, '.000Z'));
  for (const n of [registered, scored, reached]) count(n);
  assert(registered >= scored && scored > 0 && reached <= scored);
  assert(Number.isFinite(expected) && expected >= 0 && expected <= scored);
  for (const model of ['baseline', 'previous', 'candidate']) {
    const mae = data[model + '_mae'], brier = data[model + '_brier'];
    assert(Number.isFinite(mae) && Number.isFinite(brier) && 0 <= brier && brier <= mae && mae <= 1);
  }
}

export function checkSimulations(data) {
  keys(data, 'version as_of preregistered paired retrospective simulated groups');
  assert.equal(data.version, 2);
  date(data.as_of);
  assert(Date.parse(data.as_of) <= Date.now());
  const day = data.as_of.slice(0,10);
  assert(new Date(day).toISOString().startsWith(day) && Number(data.as_of.slice(11,13)) < 24);
  for (const n of [data.preregistered, data.paired, data.retrospective, data.simulated]) count(n);
  assert(data.paired <= data.preregistered && Array.isArray(data.groups));
  const remaining = new Set(scoreGroups);
  let total = 0;
  for (const g of data.groups) {
    keys(g, 'system metric unit n mae baseline_mae');
    const parts = [g.system,g.metric,g.unit];
    assert(parts.every(x => typeof x === 'string') && remaining.delete(parts.join(':')));
    count(g.n);
    assert(g.n > 0 && [g.mae,g.baseline_mae].every(x => Number.isFinite(x) && x >= 0));
    if (g.unit === 'days') assert(g.mae <= 6 && g.baseline_mae <= 6);
    total += g.n;
  }
  assert.equal(total, data.retrospective);
}

export function checkSurfaceSummary(data) {
  keys(data, 'observed_at total fully_connected partial disconnected measured');
  date(data.observed_at);
  assert(Date.parse(data.observed_at) <= Date.now());
  for (const n of [data.fully_connected, data.partial, data.disconnected, data.measured]) count(n);
  assert.equal(data.total, 24);
  assert.equal(data.fully_connected + data.partial + data.disconnected, data.total);
  assert(data.measured <= data.total);
}

export function checkGraph(data) {
  keys(data, 'updated_at updated_at_iso totals nodes edges platforms');
  date(data.updated_at_iso);
  assert(Date.parse(data.updated_at_iso) <= Date.now());
  const jst = new Date(Date.parse(data.updated_at_iso) + 32400000).toISOString();
  assert(data.updated_at === jst.slice(0,16).replace('T',' ') + ' JST');
  const totals = data.totals;
  keys(totals, 'objects links objects_by_type links_by_type observations_by_freshness integrity_errors dangling_links fully_connected_surfaces denominator_surfaces');
  for (const k of ['integrity_errors','dangling_links','fully_connected_surfaces','denominator_surfaces']) {
    if (totals[k] !== null) count(totals[k]);
  }
  if (totals.fully_connected_surfaces !== null)
    assert(totals.denominator_surfaces > 0 && totals.fully_connected_surfaces <= totals.denominator_surfaces);
  const byType = {}, byRelation = {}, ids = new Set();
  let objects = 0, links = 0;
  for (const node of data.nodes) {
    keys(node,'id type name status count');
    assert(types.has(node.type) && node.id === 'hub:' + node.type && !ids.has(node.id));
    count(node.count);
    assert(node.status === 'hub' && node.name === node.type + ' ×' + node.count);
    ids.add(node.id);
    byType[node.type] = node.count;
    objects += node.count;
  }
  for (const edge of data.edges) {
    keys(edge,'from to type count');
    assert(ids.has(edge.from) && ids.has(edge.to) && relations.has(edge.type));
    if (edge.type === 'HAS_OBSERVATION')
      assert(edge.from === 'hub:Response' && edge.to === 'hub:MetricObservation');
    count(edge.count);
    byRelation[edge.type] = (byRelation[edge.type] ?? 0) + edge.count;
    links += edge.count;
  }
  assert(objects === totals.objects && links === totals.links);
  assert.deepEqual(byType, totals.objects_by_type);
  assert.deepEqual(byRelation, totals.links_by_type);
  let observations = 0;
  for (const [k,n] of Object.entries(totals.observations_by_freshness)) {
    assert(['fresh','stale','disconnected','unknown'].includes(k));
    count(n);
    observations += n;
  }
  assert(observations === (byType.MetricObservation ?? 0));
  let platforms = 0, channels = 0;
  const attributed = {fresh:0, stale:0, disconnected:0, unknown:0};
  for (const row of data.platforms) {
    keys(row,'name kind connection_status platforms channels observations fresh stale disconnected unknown fresh_rate');
    assert(kinds.has(row.kind) && states.has(row.connection_status));
    for (const key of ['platforms','channels','observations','fresh','stale','disconnected','unknown']) count(row[key]);
    assert(row.name === row.kind + ' ×' + row.platforms);
    assert(row.observations === row.fresh + row.stale + row.disconnected + row.unknown);
    assert(row.observations ? Number.isFinite(row.fresh_rate) && Math.abs(row.fresh_rate - row.fresh / row.observations) <= 0.000501
                            : row.fresh_rate === null);
    platforms += row.platforms;
    channels += row.channels;
    for (const key of Object.keys(attributed)) attributed[key] += row[key];
  }
  assert(platforms === (byType.Platform ?? 0));
  assert(channels <= (byType.Channel ?? 0));
  for (const [key,n] of Object.entries(attributed))
    assert(n <= (totals.observations_by_freshness[key] ?? 0));
}

export async function stageGraph(input, readPublished) {
  if (!Object.hasOwn(input, 'ontology_built_at')) {
    checkGraph(input);
    return input;
  }
  // The retired publisher still overwrites this file with named nodes.
  // Never merge its labels, timestamps or totals into the last public observation.
  keys(input, 'updated_at updated_at_iso refresh source ontology_built_at totals nodes edges platforms note');
  assert(input.source === 'anicca-ops team/ontology/latest.json (build_ontology.py)');
  assert(input.nodes.some(n => typeof n.detail === 'string' && !n.id.startsWith('hub:')));
  const prior = await readPublished();
  checkGraph(prior);
  return prior;
}

const quotaName = 'token-survival.json';

export function checkQuota(data) {
  const projected = publicDashboard(quotaName, data);
  assert(Object.keys(data).length === 4 && Object.values(projected).every(value => value !== null),
    'Expected a complete activity aggregate');
  return projected;
}

// Git stores only the aggregate below this name. The exported URL stays a file.
export function graphFile(path) {
  const stat = lstatSync(path);
  if (stat.isFile()) return path;
  assert(stat.isDirectory(), 'Expected an aggregate directory or a regular file');
  const entries = readdirSync(path);
  assert(entries.length === 1 && entries[0] === 'aggregate.json', 'Expected only aggregate.json');
  const child = join(path,'aggregate.json');
  assert(lstatSync(child).isFile(), 'Expected a regular aggregate');
  return child;
}

function emitAggregate(target, file, bytes) {
  if (file === target) return;
  const root = resolve(dirname(target));
  assert(basename(root) === 'open' && basename(dirname(root)) === 'out');
  unlinkSync(file);
  rmdirSync(target);
  writeFileSync(target, bytes, {flag:'wx'});
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  checkDecisionFile(process.argv[2]);
  const path = name => join(process.argv[2],name);
  const read = name => JSON.parse(readFileSync(path(name),'utf8'));
  checkSurfaceSummary(read('surface-summary.json'));
  if (existsSync(path('company.json'))) {
    const company = read('company.json');
    if (Object.hasOwn(company, 'tiktok_200')) checkTiktok200(company.tiktok_200);
    if (Object.hasOwn(company, 'simulations')) checkSimulations(company.simulations);
  }
  const quotaTarget = path(quotaName);
  const quotaFile = graphFile(quotaTarget);
  const rawQuota = readFileSync(quotaFile, 'utf8');
  let quotaBytes;
  try {
    quotaBytes = JSON.stringify(checkQuota(JSON.parse(rawQuota)));
  } catch {
    throw new Error('Invalid activity aggregate');
  }
  if (process.argv[3] === '--stage-graph')
    assert(quotaFile !== quotaTarget, 'Expected a packaged activity aggregate');
  else if (process.argv[3] !== '--emit-graph')
    assert(quotaFile === quotaTarget, 'Export has no single activity file');
  if (quotaFile === quotaTarget)
    assert(rawQuota === quotaBytes, 'Expected the validated activity projection');

  const name = 'ontology-graph.json';
  const target = path(name);
  const file = graphFile(target);
  const bytes = readFileSync(file);
  const input = JSON.parse(bytes);
  if (process.argv[3] === '--emit-graph') {
    checkGraph(input);
    emitAggregate(target, file, bytes);
    emitAggregate(quotaTarget, quotaFile, quotaBytes);
  } else if (process.argv[3] === '--stage-graph' && file === target) {
    const graph = await stageGraph(input, async () => {
      const response = await fetch('https://aniccaai.com/open/ontology-graph.json',
        {redirect:'error', signal:AbortSignal.timeout(15000)});
      assert(response.ok, 'Last published graph unavailable');
      return response.json();
    });
    if (graph !== input) {
      writeFileSync(path(name), JSON.stringify(graph,null,1)+'\n');
      console.warn('::warning::Named graph rejected. Keeping public counts observed at ' + graph.updated_at_iso);
    }
  } else {
    if (process.argv[3] !== '--stage-graph') {
      assert.equal(file,target,'Export has no single graph file');
      checkScore(read('company-score.json'));
    }
    checkGraph(input);
  }
}
