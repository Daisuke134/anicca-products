import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../public/open/index.html', import.meta.url), 'utf8');
const card = source.slice(source.indexOf('<div class="tier" id="token-band"')).split('</script>')[0];
const code = card.split('<script>')[1];
const stamp = '2026-12-15T12:00:00+09:00';
const row = { agent: 'Demo', hp_state: 'measured', remaining_pct: 6, hp_measured_at: '2026-12-15 11:58 JST',
  state: 'alive', last_activity: '2026-12-15 11:57 JST', activity_lines_24h: 0 };
const snapshot = { status: 'RUNNING', updated_at_iso: stamp, agents_total: 1, agents: [row] };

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

test('renders percentages from per-agent observations, independently of activity and advertised totals', async () => {
  const data = { ...snapshot, alive_count: 99, hp_measured_count: 99, agents_total: 2,
    agents: [{ ...row, state: 'stale' }, { ...row, agent: 'Other', remaining_pct: null }] };
  const html = (await screen(data)).read();
  assert.match(html, /Quota measured: 1\/2/);
  assert.match(html, /Activity recorded: 1\/2/);
  assert.match(html, /6%/);
  assert.match(html, /11:58 JST/);
  assert.match(html, /[Uu]nmeasured/);
  assert.doesNotMatch(html, /NaN|undefined|99|>0%/);
});

test('a measured zero is exhausted, while plan limits, stale readings and missing values are unknown', async () => {
  const rows = [{ remaining_pct: '6' }, { remaining_pct: -1 }, { remaining_pct: 101 }, { remaining_pct: null },
    { hp_state: 'unmeasured', plan_used_pct: 94 }, { hp_state: 'stale' }, { hp_measured_at: null },
    { hp_measured_at: '2026-12-15 09:59 JST' }, { hp_measured_at: '2026-12-15 12:01 JST' },
    { hp_measured_at: 'not a date' }, { reset_at: stamp }, { reset_at: 'invalid' }];
  for (const patch of rows) {
    const html = (await screen({ ...snapshot, agents: [{ ...row, ...patch }] })).read();
    assert.match(html, /[Uu]nmeasured/, JSON.stringify(patch));
    assert.doesNotMatch(html, /\d%|exhausted|NaN|undefined/);
  }
  const zero = (await screen({ ...snapshot, agents: [{ ...row, remaining_pct: 0 }] })).read();
  assert.match(zero, /0%.*exhausted/);
});

test('two hours inclusive, then the open page hides readings on the next clock tick', async () => {
  const tab = await screen(snapshot, '2026-12-15T13:58:00+09:00');
  assert.match(tab.read(), /6%/);
  await tab.advance(1);
  assert.doesNotMatch(tab.read(), /6%/);
  await tab.advance(5);
  assert.match(tab.read(), /STALE/);
});

test('missing, stopped, malformed or future snapshots never show a live count or a current reading', async () => {
  for (const data of [null, {}, { ...snapshot, status: 'STOPPED' }, { ...snapshot, updated_at_iso: 'bad' },
    { ...snapshot, updated_at_iso: '2026-12-15T12:01:00+09:00' }, { ...snapshot, agents: [] }]) {
    const html = (await screen(data)).read();
    assert.match(html, /[Uu]nmeasured|Snapshot unavailable/);
    assert.doesNotMatch(html, /RUNNING|6%|NaN|undefined|Activity recorded:/);
  }
});

test('legacy simulations cannot supply current quotas, policy actions or hardcoded plan figures', async () => {
  const legacy = { ...snapshot, muse_simulation: { remaining_measured_tokens: 256000000, plan_used_pct: 48 },
    agents: [{ agent: 'Demo', state: 'dead_until_reset', token_balance: 'FAKE', revive_at: 'FAKE' }],
    method: 'FAKE', guard_actions: ['FAKE'] };
  const html = (await screen(legacy)).read();
  assert.match(html, /Demo/);
  assert.match(html, /[Uu]nmeasured/);
  assert.doesNotMatch(html, /FAKE|NaN|undefined|256M|48%|dead_until_reset/);
  assert.doesNotMatch(card, /256M|42\.3M|2026-12-19|WHO DIES WHEN|all agents alive/);
});

test('untrusted labels are escaped and missing status fields do not manufacture a reading', async () => {
  const html = (await screen({ ...snapshot, agents: [{ agent: '<img src=x>', remaining_pct: 6 }] })).read();
  assert.match(html, /&lt;img/);
  assert.doesNotMatch(html, /<img|6%|NaN|undefined/);
});

test('an explicit quota suspension or machine timestamp takes precedence over the display label', async () => {
  for (const patch of [{ quota_state: 'invalid' }, { quota_state: 'expired' }, { quota_state: 'stale' },
    { quota_state: 'unknown' }, { hp_measured_at_iso: '2026-12-15T09:00:00+09:00' },
    { hp_measured_at_iso: 'not ISO' }, { hp_age_hours: 3 }]) {
    const html = (await screen({ ...snapshot, agents: [{ ...row, ...patch }] })).read();
    assert.match(html, /[Uu]nmeasured/, JSON.stringify(patch));
    assert.doesNotMatch(html, /6%/);
  }
  const low = { ...row, hp_measured_at_iso: '2026-12-15T02:58:00Z', hp_measured_at: 'INVALID', quota_state: 'low' };
  const html = (await screen({ ...snapshot, agents: [low] })).read();
  assert.match(html, /6%/);
  assert.match(html, /11:58 JST/);
  assert.doesNotMatch(html, /INVALID/);
});

test('distinguishes no new meter report from a withdrawn or expired reading', async () => {
  const data = { ...snapshot, agents: [
    { ...row, agent: 'Missing', hp_state: 'unmeasured_no_report', remaining_pct: null },
    { ...row, agent: 'Old', hp_state: 'unmeasured_stale_report', remaining_pct: null },
    { ...row, agent: 'Cooldown', hp_state: 'unmeasured', quota_state: 'limited', remaining_pct: null },
    { ...row, agent: 'Bad report', hp_state: 'unmeasured', quota_state: '<img src=x>', remaining_pct: null },
  ]};
  const html = (await screen(data)).read();
  assert.match(html, /Missing<\/td><td>Recorded(?:<br><small>[^<]+<\/small>)?<\/td><td>Unmeasured \(no meter report\)/);
  assert.match(html, /Old<\/td><td>Recorded(?:<br><small>[^<]+<\/small>)?<\/td><td>Unmeasured \(reading expired\)/);
  assert.match(html, /Cooldown<\/td><td>Recorded(?:<br><small>[^<]+<\/small>)?<\/td><td>Unmeasured \(provider limit reported\)/);
  assert.match(html, /Bad report<\/td><td>Recorded(?:<br><small>[^<]+<\/small>)?<\/td><td>Unmeasured \(no usable reading\)/);
  assert.doesNotMatch(html, /<img|6%|NaN|undefined|0%/);
});

test('an explicitly stale snapshot cannot present a current quota despite fresh-looking row timestamps', async () => {
  const html = (await screen({ ...snapshot, status: 'STALE' })).read();
  assert.match(html, /STALE/);
  assert.match(html, /activity shown as of collection/i);
  assert.match(html, /Unmeasured \(snapshot stale\)/);
  assert.doesNotMatch(html, /6%/);
});

test('browser rechecks are not represented as new upstream observations', () => {
  assert.match(card, /This page checks the/);
  assert.match(card, /every 15 minutes/);
  assert.match(card, /shown separately/);
  assert.doesNotMatch(card, /source snapshot<\/a> refreshes every 15 minutes/);
});

test('shows a valid last activity time separately and never as a meter time', async () => {
  const html = (await screen({ ...snapshot, agents: [{ ...row, remaining_pct: null }] })).read();
  assert.match(html, /Recorded<br><small>2026-12-15 11:57 JST<\/small>/);
  assert.doesNotMatch(html, /11:58 JST/);
  const bad = (await screen({ ...snapshot, agents: [{ ...row, last_activity: '2026-12-15 12:01 JST' }] })).read();
  assert.doesNotMatch(bad, /12:01 JST/);
});
