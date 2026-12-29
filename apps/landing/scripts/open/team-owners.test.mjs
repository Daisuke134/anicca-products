import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = path.dirname(fileURLToPath(import.meta.url));
const teamJsonPath = path.resolve(here, '../../public/open/team/team.json');
const teamHtmlPath = path.resolve(here, '../../public/open/team/index.html');
const local = '/open/team/team.json';
const live = 'https://raw.githubusercontent.com/Daisuke134/anicca-products/open-data/team.json';
const builderPath = path.resolve(here, 'build_team_owners.py');

test('dashboard and team detail share the latest record, age and missing state', async () => {
  const dashboard = readFileSync(path.resolve(here, '../../public/open/ledger/index.html'), 'utf8');
  const card = dashboard.split('<section id="team-progress"')[1].split('</section>')[0];
  for (const page of [card, readFileSync(teamHtmlPath, 'utf8')]) {
    assert.match(page, /src="\/open\/team\/activity.js"/);
  }
  assert.doesNotMatch(card, /Updated December 17/);
  const code = readFileSync(path.resolve(here, '../../public/open/team/activity.js'), 'utf8');
  async function show(data) {
    const stamp = {}, summary = {};
    let now = Date.parse('2026-12-21T19:20:00+09:00');
    let timer;
    vm.runInNewContext(code, {
      AbortSignal, addEventListener() {},
      document: {addEventListener() {}, getElementById: id => ({stamp, 'team-summary': summary})[id]},
      Date: class extends Date {static now() {return now;}},
      fetch: async url => ({ok: url === '/open/team/team.json' && !!data, json: async () => data}),
      setTimeout: (fn, ms) => {timer = () => {now += ms; fn();};}
    });
    await new Promise(resolve => setImmediate(resolve));
    return {stamp, summary, timer};
  }
  const fixture = {built_at:'2026-12-21 17:20 JST', days:{'2026-12-20':{verified:42},'2026-12-21':{verified:13}}};
  const view = await show(fixture);
  assert.equal(view.stamp.textContent, 'Last record '+fixture.built_at);
  assert.equal(view.summary.textContent, 'Verification 13');
  view.timer();
  assert.match(view.stamp.textContent, /^STALE/);
  assert.match((await show({...fixture,built_at:'2026-12-21 17:19 JST'})).stamp.textContent, /^STALE/);
  for (const bad of [null, {...fixture, days:{}}, {...fixture, built_at:'2026-12-21 19:21 JST'}]) {
    assert.match((await show(bad)).stamp.textContent, /Unknown/);
  }
});

test('resume refreshes once, ignores late results and removes unverified counts', async () => {
  const code = readFileSync(path.resolve(here, '../../public/open/team/activity.js'), 'utf8');
  const nodes = {stamp:{}, counts:{}, 'team-summary':{}, source:{removeAttribute(key){delete this[key];}}};
  const events = {}, requests = [], timers = new Set();
  const addEventListener = (name, callback) => { events[name] = callback; };
  const document = {getElementById:id=>nodes[id], addEventListener, hidden:false};
  vm.runInNewContext(code, {
    document, addEventListener, AbortSignal,
    Date:class extends Date {static now(){return Date.parse('2026-12-21T23:30:00+09:00')}},
    fetch: url => new Promise(resolve => requests.push({url, resolve})),
    setTimeout: fn => timers.add(fn) && fn, clearTimeout: fn => timers.delete(fn)
  });
  const visibility = hidden => {document.hidden=hidden; events.visibilitychange?.();};
  async function reply(index, time, verified, only) {
    const pair = requests.slice(2*index, 2*index+2);
    assert.deepEqual(pair.map(r=>r.url).sort(), [local, live]);
    for (const {resolve,url} of pair) resolve({ok:!!time && (!only || url===only), json:async()=>({
      built_at:'2026-12-21 '+time+' JST',days:{'2026-12-21':{verified}}
    })});
    await new Promise(resolve=>setImmediate(resolve));
  }
  events.pageshow?.({persisted:false});
  visibility(false);
  assert.equal(requests.length, 2);
  await reply(0, '21:59', 17);
  assert.equal(timers.size, 1);
  visibility(true);
  visibility(false);
  assert.equal(requests.length, 4);
  assert.equal(timers.size, 0);
  events.pagehide({persisted:true});
  visibility(true);
  visibility(false);
  events.pageshow({persisted:true});
  assert.equal(requests.length, 6);
  await reply(2, '23:23', 31);
  await reply(1, '22:10', 20);
  assert.equal(nodes.stamp.textContent, 'Last record 2026-12-21 23:23 JST');
  assert.equal(nodes['team-summary'].textContent, 'Verification 31');
  assert.match(nodes.counts.innerHTML, /<td>31<\/td>/);
  assert.equal(timers.size, 1);
  events.pagehide({persisted:true});
  events.pageshow({persisted:true});
  assert.equal(requests.length, 8);
  await reply(3, '21:15', 11, local);
  assert.equal(nodes.source.href, live);
  assert.equal(nodes.stamp.textContent, 'Last record 2026-12-21 23:23 JST');
  assert.equal(nodes['team-summary'].textContent, 'Verification 31');
  assert.equal(timers.size, 1);
  visibility(true);
  visibility(false);
  await reply(4, '23:23', 32, local);
  assert.equal(nodes.source.href, local);
  assert.equal(nodes['team-summary'].textContent, 'Verification 32');
  visibility(true);
  visibility(false);
  await reply(5, null);
  assert.match(nodes.stamp.textContent, /Unknown/);
  assert.equal(nodes['team-summary'].textContent, '');
  assert.equal(nodes.counts.innerHTML, '');
  assert.equal(nodes.source.href, undefined);
  assert.equal(nodes.source.hidden, true);
  assert.equal(timers.size, 0);
});

test('newest valid aggregate and link survive invalid, unavailable or timed-out peers', async () => {
  const code = readFileSync(path.resolve(here, '../../public/open/team/activity.js'), 'utf8');
  assert.match(readFileSync(teamHtmlPath,'utf8'), /<a id="source" hidden>/);
  const older = {built_at:'2026-12-21 22:00 JST',days:{'2026-12-21':{verified:1}}};
  const newer = {built_at:'2026-12-21 23:00 JST',days:{'2026-12-21':{verified:2}}};
  async function show(a,b,expected,now='2026-12-21T23:30:00+09:00') {
    const nodes = {stamp:{},counts:{},source:{hidden:true}};
    const timeout = new AbortController();
    vm.runInNewContext(code, {
      document:{addEventListener(){},getElementById:id=>nodes[id]}, addEventListener(){},
      Date: class extends Date {static now(){return Date.parse(now)}},
      setTimeout(){},
      AbortSignal:{timeout:()=>timeout.signal},
      fetch:async (url,{signal})=>{
        const data = url===live ? b : a;
        if (data==='timeout') return new Promise((_,reject)=>signal.addEventListener('abort',reject));
        return {ok:!!data,json:async()=>data};
      }
    });
    timeout.abort();
    await new Promise(resolve=>setImmediate(resolve));
    const selected = expected===live ? b : a;
    assert.equal(nodes.source.href,expected);
    assert.equal(nodes.source.hidden,false);
    assert.equal(nodes.stamp.textContent,'Last record '+selected.built_at);
    for (const day of Object.keys(selected.days)) assert.ok(nodes.counts.innerHTML.includes('<th>'+day+'</th>'));
    assert.ok(nodes.counts.innerHTML.includes('<td>'+selected.days['2026-12-21'].verified+'</td>'));
  }
  await show(older,newer,live);
  await show(null,{...newer,days:{'2026-12-20':{},...newer.days}},live);
  await show(newer,older,local);
  await show(null,{...newer,days:{...newer.days,'2026-12-22':{}}},live,'2026-12-22T00:00:00+09:00');
  await show({...newer,days:{'2026-12-20':{verified:1},...newer.days}},
    {...newer,days:{...newer.days,'2026-12-22':{}}},live,'2026-12-22T00:00:00+09:00');
  await show('timeout',newer,live);
  await show(older,null,local);
  for (const bad of [
    {...newer,days:{...newer.days,'2026-12-22':{}}},
    {...newer,owners:[]}, {...newer,built_at:'2026-12-21 23:31 JST'},
    {...newer,days:{...newer.days,'2026-11-31':{verified:1}}},
    {...newer,days:{'2026-12-21':{verified:2,received:0}}}
  ]) await show(older,bad,local);
});

test('only aggregate stage counts and observation dates are public', async () => {
  const data = JSON.parse(readFileSync(teamJsonPath));
  assert.deepEqual(Object.keys(data).sort(), ['built_at', 'days']);
  const code = readFileSync(path.resolve(here, '../../public/open/team/activity.js'), 'utf8');
  const show = async (stamp, ok=true, counts={verified:3}) => {
    const nodes = {};
    vm.runInNewContext(code, {
      AbortSignal, addEventListener() {},
      document:{addEventListener() {}, getElementById:id=>['team-summary','source'].includes(id)?null:(nodes[id] ||= {})},
      Date:class extends Date {static now(){return Date.parse('2025-01-01T10:00:00+09:00')}},
      fetch:async()=>({ok,json:async()=>({built_at:stamp,days:{'2025-01-01':counts}})}),
      setTimeout:()=>{}
    });
    await new Promise(resolve=>setImmediate(resolve));
    const result = JSON.stringify(nodes);
    assert.doesNotMatch(result,/PRIVATE|RUNNING|undefined/);
    return result;
  };
  assert.match(await show('2025-01-01 07:59 JST'), /STALE/);
  assert.match(await show('2025-01-01 10:01 JST'), /Unknown/);
  assert.match(await show(null,false), /Unknown/);
  assert.match(await show('2025-01-01 09:01 JST',true,{}), /Unknown/);
  assert.match(await show('2025-01-01 09:01 JST'), /3/);
  assert.match(await show('2025-01-01 09:01 JST',true,{verified:3,PRIVATE:1}), /Unknown/);
});

test('builder keeps unrelated loops/accounts and refuses invented current tasks', t => {
  const dir = mkdtempSync(path.join(tmpdir(), 'team-owners-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const tmp = path.join(dir, 'team-owners-out.json');
  // Seed with loops so merge preserves them
  const seed = {
    built_at: 'seed',
    right_now: [],
    loops: [{ id: 1, loop: 'x', owner: '参謀', schedule: '3h', times: ['09:00'] }],
    accounts: [{ platform: 'X', account: '@diceai0', poster: '参謀', followers: 1, followers_7d: 0, posts_7d: 0, views_7d: 0, er_7d: 0, avg_views_last5: '未取得', last_post: 'unknown', winner: '未取得' }],
    seo: ['seed seo'],
  };
  writeFileSync(tmp, JSON.stringify(seed));
  const teamRoot = process.env.TEAM_ROOT || '/workspace/team';
  const run = spawnSync('python3', [builderPath, teamRoot, tmp], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  const data = JSON.parse(readFileSync(tmp, 'utf8'));
  assert.equal(data.loops.length, 1);
  assert.equal(data.accounts.length, 1);
  assert.equal(data.seo[0], 'seed seo');
  assert.ok(data.owners.length >= 16);
  assert.ok(data.owners.every(o => o.current_task.text === 'unknown'));
});
