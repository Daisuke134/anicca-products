import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../public/open/index.html', import.meta.url), 'utf8');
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
