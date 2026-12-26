import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const src = name => readFileSync(new URL('../public/open/' + name, import.meta.url), 'utf8');
const html = src('index.html');
const fallback = JSON.parse(src('company.json'));

async function render(live) {
  const nodes = {};
  const document = {
    documentElement: {}, querySelectorAll: () => [],
    getElementById(id) { return nodes[id] ??= { scrollIntoView() {}, closest: () => null }; },
  };
  vm.runInNewContext(html.split('<script>').find(s => s.includes('const LIVE=')).split('</script>')[0], {
    document, navigator: {language:'en'}, location: {search:'', hash:'#evaluation'},
    addEventListener() {}, setInterval() {},
    fetch: async url => ({ok:true, json: async () => url === 'company.json' ? fallback : live}),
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

test('when a live agent is present the agent section is visible', async () => {
  const live = {...fallback, at:'2099-01-02', who:[['Sample','a']]};
  const nodes = await render(live);
  assert.equal(nodes.agents.hidden, false);
  assert.match(nodes.who.innerHTML, /Sample/);
});
