import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const src = name => readFileSync(new URL('../public/open/' + name, import.meta.url), 'utf8');
const html = src('index.html');
const fallback = JSON.parse(src('company.json'));

async function render(live, clock = {}) {
  const nodes = {};
  const addEventListener = (event, fn) => { clock[event] = fn; };
  const document = {
    documentElement: {}, querySelectorAll: () => [], addEventListener,
    getElementById(id) { return nodes[id] ??= { scrollIntoView() {}, closest: () => null }; },
  };
  vm.runInNewContext(html.split('<script>').find(s => s.includes('const LIVE=')).split('</script>')[0], {
    document, navigator: {language:'en'}, location: {search:'', hash:'#evaluation'},
    addEventListener, setInterval(fn) { clock.refresh = fn; },
    Date: class extends Date { static now() { return clock.now ?? Date.now(); } },
    setTimeout(fn, delay) { clock.timer = fn; clock.delay = delay; return 1; },
    clearTimeout() { delete clock.timer; },
    fetch: async url => ({ok:url === 'company.json' || !clock.offline, json: async () => url === 'company.json' ? fallback : structuredClone(live)}),
  });
  await new Promise(resolve => setImmediate(resolve));
  return nodes;
}

test('the latest counts coexist with the bundled public evaluation until the feed catches up', async () => {
  const live = {...fallback, at:'2099-01-01', eval:undefined, en:{}};
  const nodes = await render(live);
  assert.match(nodes.at.textContent, /2099/);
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

// A refresh may correct the same minute but must not rewind the displayed snapshot or extend its expiry.
test('an older fallback cannot replace a newer observation during refresh', async () => {
  const clock = {now:Date.parse(expiry) - 1000};
  const live = {...agents, who_valid_until:expiry};
  const nodes = await render(live, clock);
  clock.offline = true;
  await clock.refresh();
  assert.match(nodes.at.textContent, /2099-01-02/);
  assert.equal(nodes.agents.hidden, false);
  clock.offline = false;
  live.who = [['Corrected','s']];
  await clock.refresh();
  assert.match(nodes.who.innerHTML, /Corrected.*Quiet/);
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
    assert.ok(nodes.nums.innerHTML);
  }
});

test('the agent list expires in both languages on its timer and when the page resumes', async () => {
  for (const event of ['timer', 'pageshow', 'visibilitychange']) {
    const clock = {now:Date.parse(expiry) - 1000};
    const nodes = await render({...agents, who_valid_until:expiry}, clock);
    assert.equal(nodes.agents.hidden, false);
    assert.match(nodes.who.innerHTML, /Sample.*Working/);
    nodes.lang.onclick();
    assert.match(nodes.who.innerHTML, /動いている/);
    assert.equal(clock.delay, 1000);
    clock.now += event === 'timer' ? 1000 : 2000;
    clock[event]();
    assert.equal(nodes.agents.hidden, true);
    assert.equal(nodes.who.innerHTML, '');
    nodes.lang.onclick();
    assert.equal(nodes.agents.hidden, true);
  }
});
