import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../public/open/ledger/index.html', import.meta.url), 'utf8');
const card = source.slice(source.indexOf('<div class="tier" id="token-band"')).split('</script>')[0];
const code = card.split('<script>')[1];
const stamp = '2026-12-15T12:00:00+09:00';
const snapshot = {updated_at_iso:stamp, agents_total:13, activity_count:5, hp_measured_count:2, agents:[{agent:'PRIVATE'}]};

async function screen(data, time = stamp) {
  let now = Date.parse(time);
  const body = {}, header = {}, timers = [];
  const document = { getElementById: id => ({ 'token-body': body, 'token-upd': header })[id] };
  vm.runInNewContext(code, {
    document, Date: class extends Date { static now() { return now; } },
    fetch: async () => ({ ok: !!data, json: async () => data }),
    setInterval: (fn, ms) => timers.push({ fn, ms })
  });
  await new Promise(resolve => setImmediate(resolve));
  const read = () => [header.textContent, body.innerHTML || body.textContent].join('\n');
  return { read, async advance(minutes) {
    now += minutes * 60_000;
    for (const { fn, ms } of timers) if (ms <= minutes * 60_000) fn();
    await new Promise(resolve => setImmediate(resolve));
  } };
}

test('shows only aggregate activity and quota coverage with finite freshness', async () => {
  const view = await screen(snapshot);
  assert.match(view.read(), /5.*13/);
  assert.match(view.read(), /2.*13/);
  assert.doesNotMatch(view.read(), /PRIVATE|RUNNING/);
  await view.advance(121);
  assert.match(view.read(), /STALE/);
  for (const item of [null,{...snapshot,activity_count:null},{...snapshot,updated_at_iso:'2099-12-15T00:00:00Z'}])
    assert.match((await screen(item)).read(), /Unknown/);
});

test('a missing activity count does not hide a measured quota', async () => {
  const {activity_count, ...partial} = snapshot;
  const view = await screen({...partial,hp_measured_count:1});
  assert.match(view.read(), /Collected 2026-12-15 12:00 JST/);
  assert.match(view.read(), /collection: Unknown · Quota measured: 1\/13/);
  await view.advance(121);
  assert.match(view.read(), /STALE/);
  assert.match(view.read(), /1\/13/);
  for (const bad of [null,-1,14,0.5]) {
    const inverse = await screen({...snapshot,activity_count:0,hp_measured_count:bad});
    assert.match(inverse.read(), /collection: 0\/13 · Quota measured: Unknown/);
  }
  assert.doesNotMatch((await screen({...snapshot,agents_total:0})).read(), /\/0/);
});

async function observedCards(simulation, twin, minutes) {
  const nodes = {};
  const scripts = [...source.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  const context = vm.createContext({
    document: {getElementById:id=>nodes[id]??={},addEventListener:(_,fn)=>fn()},
    Date:class extends Date {static now(){return Date.parse(stamp) + minutes*60000;}},
    setInterval(){},
    fetch:async url=>{
      const data = url.startsWith('../transparency.') ? simulation :
        url.startsWith('../twin-dashboard.') ? twin : {updated_at_iso:new Date(Date.parse(stamp)+minutes*60000).toISOString()};
      return {ok:!!data,json:async()=>data};
    }
  });
  vm.runInContext(source.match(/const snapshotTime=stamp=>\{[\s\S]*?\n\};/)[0],context);
  for (const script of scripts.filter(s=>s.includes('transparency-upd') || s.includes('twin-loop-upd')))
    vm.runInContext(script,context);
  await new Promise(resolve=>setImmediate(resolve));
  return [nodes['transparency-upd'].textContent,nodes['twin-loop-upd'].textContent,nodes['twin-loop-body'].innerHTML];
}

test('simulation and twin use their own timestamps even with a recent intervention', async () => {
  const simulation={updated_at:'2026-12-15 12:00 JST'};
  const twin={...simulation,updated_at_iso:stamp,suffering_signal_bluesky:{daemon_resident:true,daemon_state:'RUNNING'}};
  for (const minutes of [120,121]) {
    const [sim,twinTime,body] = await observedCards(simulation,twin,minutes);
    for(const label of [sim,twinTime]){
      assert.match(label,/2026-12-15 12:00 JST/);
      assert.equal(label.includes('STALE'),minutes>120);
    }
    assert.equal(body.includes('RUNNING'),minutes<=120);
  }
  for (const [sim,t] of [[{},null],[simulation,twin]]) {
    const [a,b,body] = await observedCards(sim,t,-1);
    assert.match(a,/unknown/i);
    assert.match(b,/unknown/i);
    assert.doesNotMatch(body,/RUNNING/);
  }
});

async function intervention(data, minutes = 0) {
  const body = {};
  const script = source.split('id="card-intervention-loop"')[1].split('<script>')[1].split('</script>')[0];
  vm.runInNewContext(script, {
    document: {getElementById: () => body},
    Date: class extends Date {static now(){return Date.parse(stamp) + minutes * 60000;}},
    fetch: async () => ({ok:true, json:async()=>data}),
    setInterval(){}
  });
  await new Promise(resolve=>setImmediate(resolve));
  return body.innerHTML;
}

test('a Jetstream sample is separate from runtime status and missing outcomes', async () => {
  const data = {updated_at_iso:stamp, status:'SAMPLED', jetstream_sample:{messages_seen:4, posts_seen:0},
    interventions:{replies_sent:null,real_outcomes_measured:null},
    predictions:{registry_open:1,registry_resolved_recent:null,sim_gate_preregistrations:0}};
  const out = await intervention(data);
  assert.match(out,/● SAMPLED/);
  assert.doesNotMatch(out,/STOPPED|RUNNING|null|undefined|NaN|<td><\/td>/);
  assert.match(out,/Replies sent<\/td><td>unmeasured/);
  assert.match(out,/Real outcomes measured<\/td><td>unmeasured/);
  assert.match(out,/0 posts/);
  assert.match(out,/SIM-GATE preregistrations 0/);
  assert.match(await intervention({...data,status:'RUNNING',daemon:{state:'UNKNOWN'}}),/● SAMPLED/);
  assert.match(await intervention(data,151),/● STALE/);
  assert.match(await intervention(data,-1),/● UNKNOWN/);
  for (const updated_at_iso of [null,'invalid']) {
    assert.match(await intervention({...data,updated_at_iso}),/● UNKNOWN/);
  }
  const stopped = await intervention({...data,status:'STOPPED',interventions:{replies_sent:0}});
  assert.match(stopped,/● STOPPED/);
  assert.match(stopped,/Replies sent<\/td><td>0/);
});
