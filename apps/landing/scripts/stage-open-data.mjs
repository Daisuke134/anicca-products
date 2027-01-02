import { lstatSync, writeFileSync, copyFileSync, existsSync, readFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateOpenData } from './check-open-data.mjs';

import { getMaturedReportingWindow, withPreservedFunnel } from './open-mixpanel-analytics.mjs';

// The public snapshot's global timestamp says nothing about this individual collector.
export function seedProductionScreens(target, prior, now = new Date()) {
  if (prior?.app_environment !== 'production' || prior.status === 'unavailable') return false;
  const observed = new Date(prior.observed_at);
  if (!Number.isFinite(observed.getTime()) || observed > now) return false;
  const window = getMaturedReportingWindow(observed);
  if (prior.data_from !== window.fromDate || prior.data_to !== window.toDate) return false;
  const current = target.product_analytics?.anicca_ios;
  if (current?.app_environment === 'production' && current.status !== 'unavailable'
      && (current.data_to > prior.data_to || Date.parse(current.observed_at) >= observed.getTime())) return false;
  const {funnel, ...screens} = prior;
  const next = withPreservedFunnel(screens, current);
  try {
    validateOpenData(JSON.stringify({summary:{platforms:[]}, kpis:[], product_analytics:{anicca_ios:next}}));
  } catch {
    return false;
  }
  target.product_analytics ??= {};
  target.product_analytics.anicca_ios = next;
  return true;
}

const SNAPSHOT_PATTERN = /^open-dashboard-data-(\d{4})-(\d{2})-(\d{2})-(\d{4})\.json$/;

function getTimestamp(content, label) {
  validateOpenData(content, { requireProductAnalytics: false });
  const data = JSON.parse(content);
  if (typeof data.updated_at !== 'string') {
    throw new Error(`${label} is missing updated_at`);
  }

  const jst = data.updated_at.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(?::(\d{2}))?\s*JST$/i);
  const timestamp = jst
    ? Date.parse(`${jst[1]}T${jst[2]}:${jst[3] ?? '00'}+09:00`)
    : Date.parse(data.updated_at);
  if (Number.isNaN(timestamp)) {
    throw new Error(`${label} has an invalid updated_at`);
  }
  return timestamp;
}

function getSnapshotTimestamp(name) {
  const match = name.match(SNAPSHOT_PATTERN);
  if (!match) return null;
  const [, year, month, day, hourMinute] = match;
  return Date.parse(`${year}-${month}-${day}T${hourMinute.slice(0, 2)}:${hourMinute.slice(2)}:00+09:00`);
}

// Treat this file as untrusted, including stale /open exports. Do not log its contents.
export function checkDecisionFile(root) {
  try {
    const file = join(root,'decisions.json');
    if (!lstatSync(file).isFile()) throw new Error();
    const raw = readFileSync(file,'utf8');
    const data = JSON.parse(raw);
    const {updated_at: at, pending_count: count} = data;
    if (Object.keys(data).length !== 2 || !Object.hasOwn(data,'updated_at') || !Object.hasOwn(data,'pending_count') ||
        !Number.isSafeInteger(count) || count < 0 || typeof at !== 'string' ||
        !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(at) ||
        new Date(at).toISOString() !== at.replace(/(\d\d:\d\d:\d\d)Z$/,'$1.000Z') ||
        raw.replace(/\s/g,'') !== JSON.stringify(data)) throw new Error();
  } catch {
    throw new Error('Invalid public decision count');
  }
}

export function stageLatestOpenData({ sourceDir, outputDir }) {
  const outputPath = join(outputDir, 'data.json');
  const snapshots = readdirSync(sourceDir)
    .filter((name) => SNAPSHOT_PATTERN.test(name))
    .sort((a, b) => getSnapshotTimestamp(b) - getSnapshotTimestamp(a));

  if (snapshots.length === 0) {
    const current = readFileSync(outputPath, 'utf8');
    getTimestamp(current, outputPath);
    return { staged: false, source: 'data.json' };
  }

  const latest = snapshots[0];
  const latestPath = join(sourceDir, latest);
  const latestContent = readFileSync(latestPath, 'utf8');
  const latestTimestamp = getTimestamp(latestContent, latest);

  if (existsSync(outputPath)) {
    const currentContent = readFileSync(outputPath, 'utf8');
    try {
      if (getTimestamp(currentContent, outputPath) >= latestTimestamp) {
        return { staged: false, source: 'data.json' };
      }
    } catch {
      // Replace an unusable canonical file from the validated snapshot.
    }
  }

  mkdirSync(outputDir, { recursive: true });
  copyFileSync(latestPath, outputPath);
  return { staged: true, source: latest };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  checkDecisionFile(resolve('public/open'));
  checkDecisionFile(resolve('out/open'));
  const result = stageLatestOpenData({
    sourceDir: resolve('public/open'),
    outputDir: resolve('out/open'),
  });
  projectPublicFiles(resolve('out/open'));
  console.log(result.staged ? `Staged ${result.source} as data.json` : `Keeping ${result.source}`);
}

function socialSummary(rows, prior) {
  const valid = n => Number.isSafeInteger(n) && n >= 0;
  const accounts = rows ? rows.length : prior?.accounts;
  if (!valid(accounts)) return undefined;
  const summary = {accounts};
  for (const metric of ['followers','posts','likes','comments','impressions_7d']) {
    const values = rows?.map(row => row?.[metric]).filter(valid);
    const measured = values ? values.length : prior[metric]?.measured;
    const total = values ? values.reduce((a,b) => a+b, 0) : prior[metric]?.total;
    summary[metric] = valid(measured) && measured > 0 && measured <= accounts && valid(total)
      ? {total, measured} : {total:null, measured:0};
  }
  return summary;
}

function observationTime(value) {
  if (typeof value !== 'string' ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,6})?(?:Z|[+-]\d\d:\d\d)$/.test(value) ||
      !(Date.parse(value) <= Date.now())) return null;
  // Reject dates normalized by Date.parse, such as February 29 in a non-leap year.
  const local=value.slice(0,19);
  return new Date(local+'Z').toISOString().startsWith(local) ? value : null;
}

// Older collectors can still place operational records in a staging directory.
// Apply the same public boundary after choosing the newest dashboard snapshot.
export function publicDashboard(name, data) {
  const count=n=>Number.isSafeInteger(n) && n>=0 ? n : null;
  if (name === 'company-score.json') {
    const {generated_at, overall} = data;
    return {
      generated_at: typeof generated_at === 'string' && Number.isFinite(Date.parse(generated_at))
        ? new Date(generated_at).toISOString() : null,
      overall: Number.isFinite(overall) ? overall : null
    };
  }
  if (name === 'company-todo.json' && Number.isSafeInteger(data.rows) && data.rows>0 &&
      /^\d{4}-\d\d-\d\d$/.test(data.declared_updated)) {
    return {rows:data.rows,declared_updated:data.declared_updated};
  }
  if (['claims-snapshot.json','usage-snapshot.json','life.json','company-todo.json'].includes(name)) {
    return {status:'not_published'};
  }
  if (name === 'token-survival.json') {
    const updated_at_iso=observationTime(data.updated_at_iso);
    const agents_total=count(data.agents_total) || null;
    const coverage=n=>updated_at_iso && agents_total && count(n)!==null && n<=agents_total ? n : null;
    return {updated_at_iso, agents_total, activity_count:coverage(data.activity_count),
      hp_measured_count:coverage(data.hp_measured_count)};
  }
  if (name === 'intervention-loop.json') {
    const updated_at_iso=observationTime(data.updated_at_iso);
    const sample=data.jetstream_sample ?? {};
    const rate=sample.signals_per_min;
    const posts=count(sample.posts_seen);
    const sampled=updated_at_iso && posts!==null;
    const label=(value,expected)=>value===expected ? value : null;
    return {
      updated_at:updated_at_iso ? new Date(Date.parse(updated_at_iso)+32400000).toISOString().slice(0,16).replace('T',' ')+' JST' : null,
      updated_at_iso,
      refresh:label(data.refresh,'hourly (cron anicca-intervention-loop-open); card re-reads every 15 min'),
      status:sampled ? 'SAMPLED' : 'UNKNOWN',
      status_reason:sampled ? 'One Jetstream sample. Continuous operation is unverified.' : null,
      jetstream_sample:{
        window_seconds:count(sample.window_seconds) || null,
        messages_seen:count(sample.messages_seen), posts_seen:posts,
        en_posts_seen:count(sample.en_posts_seen), distress_signals:count(sample.distress_signals),
        signals_per_min:Number.isFinite(rate) && rate>=0 ? rate : null
      },
      channel_view:null, channel_view_updated_at_iso:null,
      daemon:{state:'UNKNOWN',last_heartbeat:null},
      interventions:{shadow_events_recorded:null,replies_sent:null,real_outcomes_measured:null},
      predictions:{
        registry_open:count(data.predictions?.registry_open), registry_resolved_recent:null,
        sim_gate_preregistrations:count(data.predictions?.sim_gate_preregistrations),
        source:label(data.predictions?.source,'Prediction registry and preregistration counts')
      },
      method:label(data.method,'60s sample of English Bluesky posts with a keyword heuristic. Counts only. No raw text, DID or handle stored.')
    };
  }
  if (name === 'training-feed.json') {
    const names = new Map(Object.entries({x:'X (Twitter)',bluesky:'Bluesky',instagram:'Instagram',
      threads:'Threads',reddit:'Reddit',youtube:'YouTube',twitch:'Twitch',tiktok:'TikTok',
      mastodon:'Mastodon','jigokuhen-jp':'Jigokuhen (大喜利地獄変)'}));
    const counts = (row,keys) => Object.fromEntries(keys.map(key =>
      [key,Number.isSafeInteger(row?.[key]) && row[key]>=0 ? row[key] : null]));
    const totals = counts(data.totals, ['training_rows','live_rows','measured_reactions',
      'platforms_tracked','platforms_with_live_closed_loop']);
    const platforms = data.platforms.filter(row => names.has(row.platform)).map(row => ({
      platform:row.platform,name:names.get(row.platform),
      ...counts(row,['live_interventions_logged','measured_reactions','total_training_rows'])
    }));
    const time = Date.parse(data.updated_at_iso);
    return {
      updated_at:Number.isFinite(time) ? new Date(time+32400000).toISOString().slice(0,16).replace('T',' ')+' JST' : null,
      updated_at_iso:Number.isFinite(time) ? new Date(time).toISOString() : null,
      totals,platforms
    };
  }
  if (name === 'team/team.json') {
    const {built_at, days} = data;
    if (!/^\d{4}-\d\d-\d\d \d\d:\d\d JST$/.test(built_at) || !days || !Object.keys(days).length ||
        Object.keys(days).length>2) throw Error('Expected dated aggregate team counts');
    for (const [date, counts] of Object.entries(days)) {
      if (!/^\d{4}-\d\d-\d\d$/.test(date) || !counts || typeof counts!=='object' || Array.isArray(counts))
        throw Error('Invalid team date or counts');
      for (const [stage, n] of Object.entries(counts)) {
        if (!['received','reported','monitored','implemented','verified','integrated','distributed','measured'].includes(stage) ||
            !Number.isSafeInteger(n) || n<=0) throw Error('Unexpected team record');
      }
    }
    return {built_at,days};
  }
  const privateKeys = new Set(['by_agent','agent_efficiency','handoffs','public_work','usage_snapshot',
    'public_company_todo','claims_snapshot','owner','system_owner','host','task_id','bots','agent_or_service','loops']);
  for (const key of ['wallet_outlook','upcoming_charges','sns_entries','ct_values']) privateKeys.add(key);
  const internalPath = /(?:\bteam(?:-outbox)?\/|anicca-ops\b|\/Users\/|\/workspace\/|~\/|(?<![\w/])(?:cfo|finance|files)\/|(?<![\w.])\/(?:tmp|home|opt|private|var)\/)/i;
  const projected = JSON.parse(JSON.stringify(data,(key,value) => {
    if (value && typeof value === 'object' && ('social_accounts' in value || 'social_summary' in value)) {
      const {social_accounts, social_summary, ...rest} = value;
      value = {...rest, social_summary:socialSummary(Array.isArray(social_accounts) ? social_accounts : null, social_summary)};
    }
    if (privateKeys.has(key) || internalPath.test(key) ||
        (key === 'agents' && !Number.isSafeInteger(value))) return undefined;
    if (key === 'preserved_rich_sections' && Array.isArray(value)) {
      return [...new Set(value.filter(section => typeof section === 'string' && !privateKeys.has(section))
        .map(section => section === 'social_accounts' ? 'social_summary' : section))];
    }
    return typeof value === 'string' && internalPath.test(value) ? null : value;
  }));
  if (Array.isArray(data.loops)) projected.registered_loops=data.loops.length || null;
  if (name === 'simulation-explainability.json') {
    const {updated_at, audit}=projected;
    const fields=['twin_preregistrations','with_original_explainability','chosen_always_A','resolved_with_actual',
      'presim_log_rows','presim_log_with_intervention_id','presim_log_with_actual'];
    return {
      updated_at:typeof updated_at==='string' && /^\d{4}-\d\d-\d\dT/.test(updated_at) && Number.isFinite(Date.parse(updated_at)) ? updated_at : null,
      audit:Object.fromEntries(fields.map(key=>[key,count(audit?.[key])])),
    };
  }
  if (name === 'client-work.json' || name === 'transparency.json') {
    const updated_at=/^\d{4}-\d\d-\d\d \d\d:\d\d JST$/.test(projected.updated_at) ? projected.updated_at : null;
    if (name === 'transparency.json') {
      const t=projected.totals || {};
      return {updated_at, totals:{
        preregistered:count(t.preregistered),
        resolved_with_measured_diff:count(t.resolved_with_measured_diff),
        calibration_pairs:count(t.calibration_pairs),
      }};
    }
    const platforms=Array.isArray(projected.platforms) ? projected.platforms.map(row=>({
      platform:typeof row?.platform === 'string' ? row.platform : null,
      listings:count(row?.listings),
    })) : null;
    return {updated_at,platforms,listing_count:Array.isArray(projected.listings)
      ? projected.listings.length : count(projected.listing_count)};
  }
  return projected;
}

export function projectPublicFiles(root) {
  for (const name of ['data.json','metrics.json','costs.json','company-score.json','usage-snapshot.json',
    'claims-snapshot.json','life.json','company-todo.json','token-survival.json','team/team.json','training-feed.json',
    'intervention-loop.json','twin-dashboard.json','client-work.json','transparency.json','simulation-explainability.json']) {
    const file=join(root,name);
    if (!existsSync(file)) continue;
    const original=JSON.parse(readFileSync(file,'utf8'));
    const projected=publicDashboard(name,original);
    if(JSON.stringify(projected)!==JSON.stringify(original))
      writeFileSync(file,JSON.stringify(projected,null,1)+'\n');
  }
}
