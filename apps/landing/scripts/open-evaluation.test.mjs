import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const src = name => readFileSync(new URL('../public/open/' + name, import.meta.url), 'utf8');
const html = src('index.html');
const fallback = JSON.parse(src('company.json'));

async function render(live, clock = {}) {
  const nodes = {};
  const timers = new Map();
  const addEventListener = (event, fn) => { clock[event] = fn; };
  const document = {
    documentElement: {}, querySelectorAll: () => [], addEventListener,
    getElementById(id) { return nodes[id] ??= { classList:{toggle(){}}, scrollIntoView() {}, closest: () => null }; },
  };
  const env = {
    document, window:{}, localStorage:{getItem:()=>null}, navigator: {language:'en'}, location: {search:'', hash:'#evaluation'},
    addEventListener, setInterval() {}, AbortController, scrollTo() {},
    Date: class extends Date { static now() { return clock.now ?? Date.now(); } },
    setTimeout(fn, delay) { timers.set(fn,delay); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
    fetch: async url => ({
      ok: (url === 'metrics.json' && !!clock.metrics) || url === 'company.json' || (url.endsWith('/company.json') && !clock.offline),
      json: async () => structuredClone(url === 'metrics.json' ? clock.metrics : url === 'company.json' ? clock.static ?? fallback : live)
    }),
  };
  vm.runInNewContext(html.split('<script>')[1].split('</script>')[0], env);
  clock.refresh = env.refreshCompany;
  Object.defineProperties(clock,{
    timer:{get:()=>timers.keys().next().value},
    delay:{get:()=>timers.values().next().value}
  });
  await new Promise(resolve => setImmediate(resolve));
  return nodes;
}

test('the latest counts coexist with the bundled public evaluation until the feed catches up', async () => {
  const live = {...fallback, at:'2099-01-01', eval:undefined, en:{}};
  const nodes = await render(live);
  assert.match(nodes.companyAt.textContent, /2099/);
  assert.equal(nodes.evaluation.hidden, false);
  assert.match(html, /href="#evaluation"/);
  for (const row of fallback.eval.l) for (const text of row) assert.ok(nodes.methods.innerHTML.includes(fallback.en[text]));
  nodes.lang.onclick();
  for (const row of fallback.eval.l) for (const text of row) assert.ok(nodes.methods.innerHTML.includes(text));
});

test('an updated explanation is translated and escaped, and extra fields stay private', async () => {
  const live = structuredClone(fallback);
  live.at = '2099-01-01';
  live.en[live.eval.l[0][2]] = 'Test <em>result</em>';
  live.eval.private = 'private-test-only';
  const nodes = await render(live);
  assert.match(nodes.methods.innerHTML, /Test &lt;em&gt;result&lt;\/em&gt;/);
  assert.doesNotMatch(nodes.methods.innerHTML, /private-test-only/);
});

test('unclaimed work and new states do not interrupt the rest of the dashboard', async () => {
  const live = structuredClone(fallback);
  live.at = '2099-01-02';
  live.who = [];
  live.groups[0].l.push(['sample', [], 'free'], ['another', [], 'future']);
  live.groups[0].all+=2;
  const nodes = await render(live);
  assert.match(nodes.jobs.innerHTML, />Open</);
  assert.match(nodes.jobs.innerHTML, />Unknown</);
  assert.ok(nodes.wire.innerHTML);
  assert.equal(nodes.agents.hidden, true);
  assert.doesNotMatch(nodes.left.innerHTML, /Every task has someone/);
  nodes.lang.onclick();
  assert.match(nodes.jobs.innerHTML, />空き</);
  assert.match(nodes.jobs.innerHTML, />未確認</);
});

const agents = {...fallback, at:'2099-01-02', who:[['Sample','a']]};
const expiry = '2026-12-27T09:01:00+09:00';

test('activity follows its own observation across tied, older and malformed feeds', async () => {
  const sample = (minute, name) => ({at:`2026-12-27T08:${minute}:00+09:00`, l:[[name,'run',1]]});
  const clock = {now:Date.parse(expiry)-1000, static:{...agents, activity:undefined}};
  const live = {...agents, activity:sample(40,'Codex')};
  const nodes = await render(live, clock);
  assert.match(nodes['activity-list'].innerHTML, /Codex/);
  clock.static.at = '2099-01-01';
  clock.static.activity = sample(45,'Gemini');
  await clock.refresh();
  assert.match(nodes['activity-list'].innerHTML, /Gemini/);
  live.at = '2099-01-01';
  live.activity = sample(50,'Devin');
  await clock.refresh();
  assert.match(nodes['activity-list'].innerHTML, /Devin/);
  assert.match(nodes.companyAt.textContent, /2099-01-02/);
  live.at = '2099-01-03';
  for (const invalid of [sample(55,'Private'), {...sample(56,'F'),at:expiry}, undefined]) {
    live.activity = invalid;
    await clock.refresh();
    assert.match(nodes['activity-list'].innerHTML, /Devin/);
    assert.match(nodes.companyAt.textContent, /2099-01-03/);
  }
});

test('all public AI names have an English label', async () => {
  const names = ['Claude（クラウド）','Claude（Mac mini）','Codex','Codex（2人目）','Codex（クラウド）','Gemini','Command Code','OpenCode','Grok（参謀）','Grok（X係）','ChatGPT','Devin','F'];
  const activity = {at:expiry, l:names.map(name => [name,'none',null])};
  const nodes = await render({...agents, activity}, {now:Date.parse(expiry)});
  assert.equal(nodes['activity-list'].innerHTML.match(/<b>/g).length, names.length);
  assert.doesNotMatch(nodes['activity-list'].innerHTML, /[（\p{Script=Han}\p{Script=Katakana}]/u);
  nodes.lang.onclick();
  for (const name of names) assert.ok(nodes['activity-list'].innerHTML.includes(`<b>${name}</b>`));
});

test('activity shows only public labels and minutes at observation, then expires independently', async () => {
  const clock = {now:Date.parse(expiry)-1000};
  const activity = {at:'2026-12-27T08:01:01+09:00', l:[
    ['Codex','run',0], ['Gemini','near',7], ['ChatGPT','quiet',90], ['Devin','none',null],
    ['Private','run',1], ['F','private',1], ['OpenCode','run',-1], ['Command Code','run',2,'private'], null
  ]};
  const nodes = await render({...agents, who_valid_until:expiry, activity}, clock);
  assert.equal(nodes.activity.hidden, false);
  assert.match(nodes['activity-at'].textContent, /08:01/);
  assert.match(nodes['activity-list'].innerHTML, /Codex.*Assigned.*0 min.*Gemini.*Recent message.*7 min.*ChatGPT.*Quiet.*90 min.*Devin.*No record/);
  assert.doesNotMatch(nodes['activity-list'].innerHTML, /private|OpenCode|Command Code|Running|Working|null/i);
  assert.equal(clock.delay, 1000);
  clock.now += 1000;
  clock.timer();
  assert.equal(nodes.agents.hidden, true);
  nodes.lang.onclick();
  assert.match(nodes['activity-list'].innerHTML, /担当あり.*0分.*最近発言.*7分.*静か.*90分.*記録なし/);
  await clock.refresh();
  assert.equal(clock.delay, 1000);
  clock.now += 1000;
  clock.timer();
  assert.equal(nodes['activity-list'].innerHTML, '');
  assert.match(nodes['activity-at'].textContent, /08:01.*遅れ/);
  nodes.lang.onclick();
  assert.match(nodes['activity-at'].textContent, /08:01.*delayed/);
});

test('invalid and future activity observations stay hidden without affecting who', async () => {
  for (const at of [undefined, '2026-12-27T00:00:00', '2026-02-30T00:00:00Z', expiry]) {
    const activity = {at, l:[['Codex','run',0]]};
    const nodes = await render({...agents, who_valid_until:expiry, activity}, {now:Date.parse(expiry)-1000});
    assert.equal(nodes.activity.hidden, true);
    assert.equal(nodes['activity-list'].innerHTML, '');
    assert.equal(nodes.agents.hidden, false);
  }
});

// A refresh may correct the same minute but must not rewind the displayed snapshot or extend its expiry.
test('an older fallback cannot replace a newer observation during refresh', async () => {
  const clock = {now:Date.parse(expiry) - 1000};
  const live = {...agents, who_valid_until:expiry};
  const nodes = await render(live, clock);
  clock.offline = true;
  await clock.refresh();
  assert.match(nodes.companyAt.textContent, /2099-01-02/);
  assert.equal(nodes.agents.hidden, false);
  clock.offline = false;
  live.who = [['Corrected','s']];
  await clock.refresh();
  assert.match(nodes.who.innerHTML, /Corrected.*Stale/);
  clock.now += 1000;
  clock.timer();
  assert.equal(nodes.agents.hidden, true);
});

test('old feeds and invalid or expired observations never show current agents', async () => {
  for (const until of [undefined, null, 'invalid', '2099-01-01T00:00:00', '2099-02-30T00:00:00Z', expiry]) {
    const live = {...agents, who_valid_until:until};
    if (until === undefined) delete live.who_valid_until;
    const nodes = await render(live, {now:Date.parse(expiry)});
    assert.equal(nodes.agents.hidden, true, String(until));
    assert.equal(nodes.who.innerHTML, '');
    assert.ok(nodes.numbers.innerHTML);
  }
});

test('the agent list expires in both languages on its timer and when the page resumes', async () => {
  for (const event of ['timer', 'pageshow', 'visibilitychange']) {
    const clock = {now:Date.parse(expiry) - 1000};
    const nodes = await render({...agents, who_valid_until:expiry}, clock);
    assert.equal(nodes.agents.hidden, false);
    assert.match(nodes.who.innerHTML, /Sample.*Recent activity/);
    nodes.lang.onclick();
    assert.match(nodes.who.innerHTML, /最近の記録あり/);
    assert.equal(clock.delay, 1000);
    clock.now += event === 'timer' ? 1000 : 2000;
    clock[event]();
    assert.equal(nodes.agents.hidden, true);
    assert.equal(nodes.who.innerHTML, '');
    nodes.lang.onclick();
    assert.equal(nodes.agents.hidden, true);
  }
});

test('counts include aggregate-only groups and malformed rows do not replace a usable snapshot', async () => {
  const live = structuredClone(fallback);
  live.at='2099-01-01 01:00';
  live.groups=[{h:'Aggregate only',done:3,all:4,l:[]}];
  const clock={};
  const nodes=await render(live,clock);
  assert.match(nodes.bars.innerHTML,/75%/);
  live.at='2099-01-02 01:00';
  live.groups=[null];
  await clock.refresh();
  assert.match(nodes.companyAt.textContent,/2099-01-01/);
  assert.match(nodes.bars.innerHTML,/75%/);
});

test('empty groups cannot replace a usable snapshot and missing inputs do not imply zero',async()=>{
  const empty={at:'2099-01-01',groups:[],numbers:[]};
  const nodes=await render(empty);
  assert.ok(nodes.companyAt.textContent.includes(fallback.at));
  const missing=await render(empty,{static:empty});
  assert.match(missing.left.textContent,/unavailable/i);
  assert.equal(missing['evaluation-link'].hidden,true);
  missing.lang.onclick();
  assert.match(missing.left.textContent,/未確認/);
  assert.equal(missing.evaluation.hidden,true);
  assert.equal(missing.goalh.hidden,true);
});

test('private groups never contribute individual rows or unclaimed counts',async()=>{
  const live=structuredClone(fallback);
  live.at='2099-01-01';
  live.groups=['お金','法律'].map(h=>({h,done:0,all:1,l:[['hidden row',['person'],'free']]}));
  const nodes=await render(live);
  assert.match(nodes.left.innerHTML,/2 left.*0 listed tasks/);
  assert.doesNotMatch(nodes.jobs.innerHTML,/hidden row|person/);
  nodes.lang.onclick();
  assert.doesNotMatch(nodes.jobs.innerHTML,/hidden row|person/);
});

test('partial updates keep published translations and never rewind the evaluation',async()=>{
  const clock={},live=structuredClone(fallback);
  live.at='2099-01-01';
  live.en[live.eval.h]='Current evaluation';
  const nodes=await render(live,clock);
  assert.equal(nodes['method-title'].textContent,'Current evaluation');
  live.at='2099-01-02';
  live.eval=undefined;
  live.en={};
  await clock.refresh();
  assert.match(nodes.bars.innerHTML,/>Grow the app</);
  assert.equal(nodes['method-title'].textContent,'Current evaluation');
  assert.equal(nodes['evaluation-link'].hidden,false);
});

test('a bundled snapshot with the same timestamp cannot undo a live correction on disconnect',async()=>{
  const at='2026-12-27T08:01:01+09:00';
  const clock={now:Date.parse(at),static:{...fallback,activity:{at,l:[['Devin','near',1]]}}};
  const live={...structuredClone(fallback),activity:{at,l:[['Gemini','run',1]]}};
  live.groups=[{h:'訂正',all:4,done:3,l:[]}];
  live.en[live.eval.h]='Corrected method';
  const nodes=await render(live,clock);
  assert.match(nodes.left.innerHTML,/1 left/);
  clock.offline=true;
  await clock.refresh();
  assert.match(nodes.left.innerHTML,/1 left/);
  assert.equal(nodes['method-title'].textContent,'Corrected method');
  assert.match(nodes['activity-list'].innerHTML,/Gemini/);
});

test('a contradictory work total cannot replace a complete observation',async()=>{
  const live=structuredClone(fallback);
  live.at='2099-01-01';
  for(const done of [0,1]){
    live.groups=[{h:'仕事',all:done,done,l:[['listed',[],'free']]}];
    const nodes=await render(live);
    assert.ok(nodes.companyAt.textContent.includes(fallback.at));
  }
});

test('unavailable sources do not count as healthy syncs or absence of gaps',async()=>{
  const nodes=await render(null,{static:{}});
  assert.doesNotMatch(nodes.cash.innerHTML,/最新/);
  assert.match(nodes.cash.innerHTML,/未確認/);
  assert.match(nodes.missing.innerHTML,/未確認/);
  assert.doesNotMatch(nodes.missing.innerHTML,/ありません/);
});

const sampleWins = {
  at:'2026-12-27 08:01',posts:8,read:6,wins:3,
  top:[{account:'sample',day:'12/25',say:'A <b>title</b>',views:520,likes:0,comments:null,shares:3,
    id:'private-id',url:'https://private.invalid',other:'private-extra'}]
};

test('the spread panel uses only published winners and separates measured wins from examples',async()=>{
  const nodes=await render({...fallback,wins:sampleWins},{now:Date.parse(expiry)});
  assert.doesNotMatch(html,/post-wins\.json|保存3点|20時間以上/);
  const text=nodes.wins.innerHTML;
  assert.match(text,/2026-12-27 08:01 JST.*8本.*6本.*3本.*1本/s);
  assert.match(text,/sample.*12\/25.*A &lt;b&gt;title&lt;\/b&gt;.*520.*いいね 0.*コメント 未確認.*共有 3/s);
  assert.doesNotMatch(text,/private|<a\b|負け[ 0-9]/);
});

test('missing or invalid post observations are unknown, a measured zero stays zero',async()=>{
  for(const wins of [undefined, {...sampleWins,read:9}, {...sampleWins,top:null},
    {...sampleWins,at:'2026-12-27 09:02'}, {...sampleWins,top:[null]}]){
    const nodes=await render({...fallback,wins},{now:Date.parse(expiry)});
    assert.match(nodes.wins.innerHTML,/未確認/);
    assert.doesNotMatch(nodes.wins.innerHTML,/0本|sample/);
  }
  const nodes=await render({...fallback,wins:{...sampleWins,wins:0,top:[]}},{now:Date.parse(expiry)});
  assert.match(nodes.wins.innerHTML,/勝ち.*0本/);
});

test('post snapshots follow their own clock on refresh and preserve corrections on disconnect',async()=>{
  const clock={now:Date.parse(expiry),static:{...fallback,wins:sampleWins}};
  const live={...fallback,at:'2099-01-01',wins:{...sampleWins,at:'2026-12-27 07:31'}};
  const nodes=await render(live,clock);
  assert.match(nodes.wins.innerHTML,/08:01/);
  live.wins={...sampleWins,posts:12};
  await clock.refresh();
  assert.match(nodes.wins.innerHTML,/12本/);
  clock.offline=true;
  await clock.refresh();
  assert.match(nodes.wins.innerHTML,/12本/);
});

const dau='1日にアプリを開いた人（テスト印ありを除く）';
const d1='はじめての次の日も、また来た人（テスト印ありを含む）';
test('iOS counts preserve denominators, exclusions and their own UTC read day across refreshes',async()=>{
  const day='2026-12-29', clock={now:Date.parse(day+'T12:00Z')};
  const live={...fallback,at:'2026-12-29 18:00',numbers:[
    {name:dau,unit:'ID',now:0,at:day},{name:d1,text:'9人中2人（5日分）',at:day}]};
  const nodes=await render(live,clock);
  assert.match(nodes.numbers.innerHTML,/DAU.*0 ID.*テスト印ありを除く/);
  assert.match(nodes.numbers.innerHTML,/D1.*2 \/ 9 ID.*5日分.*テスト印ありを含む/);
  assert.match(nodes.numbers.innerHTML,/読取日 2026-12-29 UTC/);
  assert.doesNotMatch(nodes.funnel.innerHTML,/DAU|D1/);
  clock.now+=86400000;
  clock.visibilitychange();
  assert.match(nodes.numbers.innerHTML,/過去の記録/);
  live.at='2026-12-30 12:00';
  live.numbers[0]={name:dau,unit:'ID',now:777,at:'2026-12-28'};
  live.numbers[1]={name:d1,text:'対象者なし',at:'2026-12-30'};
  await clock.refresh();
  assert.doesNotMatch(nodes.numbers.innerHTML,/777/);
  assert.match(nodes.numbers.innerHTML,/対象者なし/);
});

test('iOS rejects invalid counts, unverified days and arbitrary text',async()=>{
  const clock={now:Date.parse('2026-12-30T12:00Z'),static:null};
  for(const at of ['2026-12-30','2026-12-31','2026-11-31',null]){
    const bad=at==='2026-12-30';
    const live={...fallback,at:'2026-12-30 17:00',numbers:[
      {name:dau,now:bad?-1:777,unit:'ID',at},
      {name:d1,text:bad?'2人中3人（8日分）':'9人中1人（5日分）',at}]};
    const nodes=await render(live,{...clock});
    assert.match(nodes.numbers.innerHTML,/DAU.*未確認.*D1.*未確認/);
    assert.doesNotMatch(nodes.numbers.innerHTML,/777|1 \/ 9|3 \/ 2|-1 ID/);
  }
});

test('D1 shows a measured zero, pending data and missing days without inventing coverage',async()=>{
  const at='2026-12-30';
  for(const [text,expected] of [['7人中0人',/0 \/ 7 ID/],['集計待ち',/集計待ち/],['private',/未確認/]]){
    const nodes=await render({...fallback,at,numbers:[{name:d1,at,text}]},{now:Date.parse(at+'T12:00Z')});
    assert.match(nodes.numbers.innerHTML,expected);
    assert.doesNotMatch(nodes.numbers.innerHTML,/28日分|private/);
  }
  assert.doesNotMatch(html,/全セクションが24時間以内/);
});

test('aggregate store events and active subscriptions never imply a matched-user conversion',async()=>{
  const live={...fallback,at:'2099-01-01',numbers:[
    {name:'アメリカのApp Storeで見られた回数（1週間）',now:283,unit:'回',at:'2026-12-31'},
    {name:'App Storeで見られた回数（1週間）',now:541,unit:'回',at:'2026-12-31'},
    {name:'はじめて入れた人（1週間）',now:6,unit:'回',at:'2026-12-31'},
    {name:'お金を払っている人',now:4,unit:'件',at:'2026-12-29'}
  ]};
  const clock={}, nodes=await render(live,clock);
  for (const panel of [nodes.funnel,nodes.numbers]){
    assert.doesNotMatch(panel.innerHTML,/が進んだ|%|283回|6人|4人|払っている人|入れた人/);
    assert.match(panel.innerHTML,/541回/);
    assert.match(panel.innerHTML,/6回/);
    assert.match(panel.innerHTML,/4件/);
    assert.match(panel.innerHTML,/2026-12-31/);
    assert.match(panel.innerHTML,/2026-12-29/);
  }
  live.numbers.splice(1,1);
  live.numbers[1].now=0;
  live.numbers[2].now=null;
  live.numbers[2].at='2026-12-31';
  await clock.refresh();
  for (const panel of [nodes.funnel,nodes.numbers]){
    assert.doesNotMatch(panel.innerHTML,/283回|0件|%|が進んだ/);
    assert.match(panel.innerHTML,/0回/);
    assert.match(panel.innerHTML,/未確認/);
  }
});

test('only finite measurements can show zero in app totals and MRR',async()=>{
  for(const now of ['', '  ', false, '0', null, 0]){
    const live={...fallback,numbers:[{name:'はじめて入れた人（1週間）',now,unit:'回',text:'  '}]};
    const nodes=await render(live,{metrics:{totals:{mrr_usd:now}}});
    for(const panel of [nodes.funnel,nodes.numbers]){
      if(now===0)assert.match(panel.innerHTML,/0回/);
      else{
        assert.match(panel.innerHTML,/未確認/);
        assert.doesNotMatch(panel.innerHTML,/0回|NaN/);
      }
    }
    for(const panel of [nodes.numbers,nodes.pl]){
      if(now===0)assert.match(panel.innerHTML,/\$0\.00/);
      else assert.doesNotMatch(panel.innerHTML,/\$0\.00|NaN/);
    }
  }
});

test('observation, expiry and recorded speech stay distinct from when the browser read the feed',async()=>{
  const clock={now:Date.parse('2026-12-27T08:30:00+09:00')};
  const live={...agents, at:'2026-12-27 08:20', who_valid_until:expiry,
    activity:{at:'2026-12-27T08:19:00+09:00',l:[['OpenCode','run',null]]}};
  const nodes=await render(live,clock);
  assert.match(nodes.companyAt.textContent,/08:20.*10 min/);
  assert.match(nodes.live.textContent,/08:30/);
  assert.match(nodes['activity-at'].textContent,/08:19.*11 min/);
  assert.match(nodes['activity-list'].innerHTML,/Assigned.*message time unavailable/);
  assert.match(nodes['who-at'].textContent,/time unavailable.*09:01/);
  assert.doesNotMatch(nodes.who.innerHTML,/Working/);
  live.who_observed_at='2026-12-27T08:06:00+09:00';
  await clock.refresh();
  assert.match(nodes['who-at'].textContent,/08:06.*24 min.*09:01/);
  clock.offline=true;
  clock.now+=60000;
  await clock.refresh();
  assert.match(nodes.live.textContent,/unavailable.*08:30/i);
  assert.match(nodes.companyAt.textContent,/08:20.*11 min/);
  nodes.lang.onclick();
  assert.match(nodes['who-at'].textContent,/08:06.*25分.*09:01/);
  assert.match(nodes['activity-list'].innerHTML,/担当あり.*発言時刻は未確認/);
  clock.now=Date.parse(expiry);
  clock.pageshow();
  assert.equal(nodes.agents.hidden,true);
  assert.match(nodes['who-at'].textContent,/期限切れ/);
  nodes.lang.onclick();
  assert.match(nodes['who-at'].textContent,/expired/i);
});

test('missing observations are explained without showing a healthy status',async()=>{
  const nodes=await render(null,{static:{},offline:true});
  assert.match(nodes.fresh.textContent,/unavailable/i);
  assert.match(nodes.live.textContent,/unavailable/i);
  assert.match(nodes['who-at'].textContent,/unavailable/i);
  assert.match(nodes['activity-at'].textContent,/unavailable/i);
  nodes.lang.onclick();
  for(const id of ['fresh','live','who-at','activity-at'])assert.match(nodes[id].textContent,/未確認/);
});

test('an expired watch can still provide its time without public rows',async()=>{
  const live={...agents,who:[],who_observed_at:'2026-12-27T08:06:00+09:00',who_valid_until:expiry};
  const nodes=await render(live,{now:Date.parse(expiry)});
  assert.match(nodes['who-at'].textContent,/08:06.*expired/i);
  assert.equal(nodes.agents.hidden,true);
});

test('malformed or future watch dates do not authorize status rows',async()=>{
  for(const who_observed_at of ['bad','2026-12-27T08:35:00+09:00']){
    const nodes=await render({...agents,who_observed_at,who_valid_until:expiry},{now:Date.parse('2026-12-27T08:30:00+09:00')});
    assert.equal(nodes.agents.hidden,true);
    assert.match(nodes['who-at'].textContent,/unavailable/i);
  }
});

test('watch classifications describe evidence rather than asserting an active process or a crash',async()=>{
  const live={...agents,who_valid_until:expiry,who:[['A','a'],['B','s'],['C','d']]};
  const nodes=await render(live,{now:Date.parse(expiry)-1});
  assert.match(nodes.who.innerHTML,/Recent activity.*Stale.*No recent activity/);
  nodes.lang.onclick();
  assert.match(nodes.who.innerHTML,/最近の記録あり.*記録が古い.*最近の記録なし/);
});

test('an older bundled copy shows its age in days instead of thousands of minutes', async()=>{
  const start=Date.parse(fallback.at.replace(' ','T')+':00+09:00');
  const nodes=await render(null,{offline:true,now:start+48*3600000});
  assert.match(nodes.companyAt.textContent,/2 days ago/);
  assert.match(nodes.live.textContent,/bundled/);
  nodes.lang.onclick();
  assert.match(nodes.companyAt.textContent,/2日前/);
});

test('a newer work feed cannot rewind the watch or extend the selected expiry',async()=>{
  const latest={...agents,at:'2026-12-27 08:20',who:[['Sample','s']],
    who_observed_at:'2026-12-27T08:06:42+09:00',who_valid_until:'2026-12-27T09:01:42+09:00'};
  const clock={now:Date.parse('2026-12-27T08:30:00+09:00')};
  const live=structuredClone(latest);
  const nodes=await render(live,clock);
  live.who=[['Sample','a']];
  live.who_observed_at='2026-12-27T08:06:01+09:00';
  live.who_valid_until='2026-12-27T09:01:01+09:00';
  for(const at of ['2026-12-27 08:20','2026-12-27 08:21']){
    live.at=at;
    await clock.refresh();
    assert.ok(nodes.companyAt.textContent.includes(at));
    assert.match(nodes.who.innerHTML,/Sample.*Stale/);
    assert.match(nodes['who-at'].textContent,/08:06:42.*09:01:42/);
  }
  const first=await render(live,{now:clock.now,static:latest});
  assert.match(first.who.innerHTML,/Sample.*Stale/);
  live.who_observed_at=latest.who_observed_at;
  await clock.refresh();
  assert.match(nodes.who.innerHTML,/Sample.*Recent activity/);
  assert.match(nodes['who-at'].textContent,/09:01:01/);
  live.who=[];
  live.who_observed_at='2026-12-27T08:06:01+09:00';
  await clock.refresh();
  assert.equal(nodes.agents.hidden,true);
  assert.equal(nodes.who.innerHTML,'');
});

const sampleScores = {
  version:2, as_of:'2027-01-02T09:30:00Z', preregistered:1200, paired:21, simulated:70,
  retrospective:5, groups:[
    {system:'ios_growth',metric:'d1_return_pct',unit:'percent',n:3,mae:0,baseline_mae:3.25},
    {system:'comedy',metric:'judge_score',unit:'points',n:2,mae:1.5,baseline_mae:1},
  ]
};

test('anonymous scores separate historical errors, matched posts and simulations in both languages',async()=>{
  const nodes=await render({...fallback,at:'2099-01-01',simulations:sampleScores});
  const scores=nodes.simulations;
  assert.equal(scores.hidden,false);
  for(const text of ['2027-01-02 18:30 JST','1,200','21','70','5','0 pp','3.25 pp','1.5 points','Lower is better','past years'])
    assert.ok(scores.innerHTML.includes(text),text);
  nodes.lang.onclick();
  for(const text of ['事前登録','照合','模擬','過去','施策の効果','0ポイント','3.25ポイント','1.5点','翌日再訪率'])
    assert.ok(scores.innerHTML.includes(text),text);
  assert.ok(nodes.methods.innerHTML);
});

test('export and browser reject malformed or identifying aggregates without losing the guide',async()=>{
  const {checkSimulations}=await import('./check-aggregate-exports.mjs');
  checkSimulations(sampleScores);
  const live={...fallback,at:'2099-01-01'};
  const clock={};
  const nodes=await render(live,clock);
  assert.equal(nodes.simulations.hidden,true);
  live.simulations={...sampleScores,retrospective:0,groups:[]};
  checkSimulations(live.simulations);
  await clock.refresh();
  assert.equal(nodes.simulations.hidden,false);
  for(const patch of [{version:1},{as_of:'2027-02-30T01:02:03Z'},{paired:1201},{preregistered:0.5},
    {simulated:-1},{retrospective:6},{note:'private'},{groups:null},
    {groups:[sampleScores.groups[0],sampleScores.groups[0]],retrospective:6},
    ...[{system:'private'},{metric:'private'},{unit:'events'},{metric:['d1_return_pct']},
      {mae:null},{baseline_mae:-1},{mae:Infinity},{email:'private'},{n:0}].map(change=>({
        groups:[{...sampleScores.groups[0],...change}],retrospective:change.n??3
      }))]){
    live.simulations={...sampleScores,...patch};
    assert.throws(()=>checkSimulations(live.simulations));
    await clock.refresh();
    assert.equal(nodes.simulations.hidden,true);
    assert.equal(nodes.simulations.innerHTML,'');
    assert.ok(nodes.methods.innerHTML);
  }
});

test('practice backtest compares the same scored PT dates and rejects out-of-range or private data',async()=>{
  const {checkSimulations}=await import('./check-aggregate-exports.mjs');
  const practice={system:'ios_growth',metric:'practice_days_7d_median',unit:'days',n:4,mae:0.25,baseline_mae:1};
  const simulations={...sampleScores,groups:[...sampleScores.groups,practice],retrospective:9};
  checkSimulations(simulations);
  const nodes=await render({...fallback,at:'2099-01-01',simulations});
  for(const text of ['Median practice days','4 PT dates scored','0.25 days','Error using the previous day’s value','1 day','6 days','3.25 pp'])
    assert.ok(nodes.simulations.innerHTML.includes(text),text);
  nodes.lang.onclick();
  for(const text of ['実践日数の中央値','採点 4日（PT）','0.25日','前日の実測を使った誤差 1日','6日重な','個人の改善'])
    assert.ok(nodes.simulations.innerHTML.includes(text),text);
  for(const patch of [{as_of:'2999-01-01T00:00:00Z'},...[{unit:'events'},{system:'ios_funnel'},{mae:6.01},{baseline_mae:7},{id:'private'}]
    .map(change=>({groups:[...sampleScores.groups,{...practice,...change}]}))]){
    const invalid={...simulations,...patch};
    assert.throws(()=>checkSimulations(invalid));
    const bad=await render({...fallback,at:'2099-01-01',simulations:invalid});
    assert.equal(bad.simulations.hidden,true);
    assert.ok(bad.methods.innerHTML);
  }
});

test('every approved metric has a translated label and a matching public unit',async()=>{
  const {checkSimulations}=await import('./check-aggregate-exports.mjs');
  const groups=[...sampleScores.groups,
    {system:'ios_growth',metric:'dau_unflagged',unit:'people'},
    {system:'election',metric:'turnout_pct',unit:'percent'},
    {system:'ios_revenue',metric:'paid',unit:'subscriptions'},
    ...'app_opened onboarding_started onboarding_completed onboarding_paywall_arrived paywall_shown purchase_started purchase_result trial_started'
      .split(' ').map(metric=>({system:'ios_funnel',metric,unit:'events'}))
  ].map(g=>({...g,n:1,mae:2,baseline_mae:1}));
  const simulations={...sampleScores,groups,retrospective:groups.length};
  checkSimulations(simulations);
  const nodes=await render({...fallback,at:'2099-01-01',simulations});
  assert.equal(nodes.simulations.innerHTML.match(/Forecast error 2 /g).length,13);
  nodes.lang.onclick();
  assert.equal(nodes.simulations.innerHTML.match(/予測誤差 2/g).length,13);
  assert.doesNotMatch(nodes.simulations.innerHTML,/undefined|NaN|ios_funnel/);
});

const forecast = {
  as_of:'2026-12-31T17:01:02Z', registered:14, scored:10, reached:7, expected:3.125,
  baseline_mae:0.51, baseline_brier:0.32, previous_mae:0.6, previous_brier:0.4,
  candidate_mae:0.45, candidate_brier:0.28
};

test('TikTok compares the same scored posts, separate from social matches, in both languages',async()=>{
  const live={...fallback,at:'2099-01-01',tiktok_200:forecast};
  const clock={};
  const nodes=await render(live,clock);
  const panel=nodes['tiktok-200'];
  assert.equal(panel.hidden,false);
  for(const text of ['2027-01-01 02:01:02 JST','200 views','48 hours','scheduled','10 of 14','4 unscored',
    '3.125','7','3.875','Lower is better','0.51','0.32','0.6','0.4','0.45','0.28'])
    assert.ok(panel.innerHTML.includes(text),text);
  nodes.lang.onclick();
  for(const text of ['200再生','予約','48時間','14件中10件','未採点4件','3.875件','小さいほど','候補','従来','単純基準'])
    assert.ok(panel.innerHTML.includes(text),text);
  live.tiktok_200={...forecast,reached:0,expected:0,candidate_mae:0,candidate_brier:0};
  await clock.refresh();
  assert.match(panel.innerHTML,/差は0件/);
});

test('export and display reject invalid TikTok reports without hiding other scores',async()=>{
  const {checkTiktok200}=await import('./check-aggregate-exports.mjs');
  checkTiktok200(forecast);
  const live={...fallback,at:'2099-01-01',tiktok_200:forecast,simulations:sampleScores};
  const clock={};
  const nodes=await render(live,clock);
  for(const patch of [{note:'private'},{as_of:'2999-01-01T00:00:00Z'},{as_of:'2026-02-29T00:00:00Z'},{as_of:'2026-01-01T24:00:00Z'},
    {as_of:'2026-01-01T05:00:00+00:00'},{as_of:'2026-01-01T05:00:00.000Z'},{registered:9},{registered:14.1},
    {scored:0},{scored:8.1},{reached:-1},{reached:11},{reached:2.1},{expected:null},{expected:11},{expected:-1},
    {previous_brier:-1},{candidate_mae:Infinity},{baseline_mae:1.1},{candidate_brier:0.46}]){
    live.tiktok_200={...forecast,...patch};
    assert.throws(()=>checkTiktok200(live.tiktok_200));
    await clock.refresh();
    assert.equal(nodes['tiktok-200'].innerHTML,'');
    assert.equal(nodes['tiktok-200'].hidden,true);
    assert.equal(nodes.simulations.hidden,false);
    assert.ok(nodes.methods.innerHTML);
  }
  delete live.tiktok_200;
  await clock.refresh();
  assert.equal(nodes['tiktok-200'].hidden,true);
});
