import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const html = await readFile(new URL('../../public/open/ledger/index.html', import.meta.url), 'utf8');
const fixture = JSON.parse(await readFile(new URL('./fixtures/public-follow-up.json', import.meta.url)));
const portfolioScripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(match => match[1]).filter(source => source.includes('const loadPortfolio='));
assert.equal(portfolioScripts.length, 1, 'expected one dashboard portfolio loader');
const [script] = portfolioScripts;

async function render(feed, sidecars = {}) {
  const nodes = new Map();
  const document = { getElementById(id) {
    if (!nodes.has(id)) nodes.set(id, { innerHTML: '', textContent: '', style: {} });
    return nodes.get(id);
  } };
  const context = vm.createContext({ document, fetch: async (url='') => {
    const href = String(url);
    const file = href.split('?')[0];
    if (Object.hasOwn(sidecars, file)) return { ok: true, json: async () => sidecars[file] };
    if (href.includes('usage-snapshot.json')) {
      const body = feed && typeof feed === 'object' && 'usage_snapshot' in feed ? feed.usage_snapshot : (feed && feed.source === 'CheckSubscriptionUsage' ? feed : null);
      return { ok: !!body, json: async () => body };
    }
    if (href.includes('claims-snapshot.json')) {
      return { ok: false, json: async () => null };
    }
    return { ok: true, json: async () => feed };
  } });
  vm.runInContext(script.slice(0, script.indexOf('const loadData=')) + script.slice(script.indexOf('const loadPortfolio='), script.indexOf('\nloadPortfolio();')), context);
  await vm.runInContext('loadPortfolio()', context);
  return { nodes, context };
}

test('private sidecars and legacy embedded records stay off the public page', async () => {
  const input = {public_work:fixture.public_work,usage_snapshot:fixture.usage_snapshot};
  const {nodes} = await render(input,{'usage-snapshot.json':input.usage_snapshot,'company-todo.json':input});
  for (const id of ['public-work','usage-snapshot','claims-snapshot','portfolio-loops']) {
    assert.equal(nodes.has(id),false);
  }
  assert.doesNotMatch([...nodes.values()].map(n=>n.innerHTML).join(''), /Ultra|Fixture arithmetic|0 posted|0% saved/);
});

test('existing public portfolio surfaces also withhold personal rows and private paths', async () => {
  const { nodes } = await render({
    loops: [{ loop: 'R-1 comedy', status: 'FAIL' }, { loop: 'Public job', host: '/workspace/private/bin/tool', status: 'FAIL' }],
    businesses: [{ name: 'LINE contacts' }], metric_gaps: [{ item: 'credential', why: 'secret' }], missing: ['person@example.test'],
  });
  const output = ['silent-failures', 'portfolio-loops', 'portfolio-businesses', 'portfolio-gaps'].map(id => nodes.get(id)?.innerHTML || '').join('');
  assert.doesNotMatch(output, /R-1|comedy|LINE|credential|secret|\/workspace\/|person@/);
});
