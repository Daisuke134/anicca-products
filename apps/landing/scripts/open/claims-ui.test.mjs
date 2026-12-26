import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const html = await readFile(new URL('../../public/open/ledger/index.html', import.meta.url), 'utf8');
const portfolioScripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(match => match[1]).filter(source => source.includes('const loadPortfolio='));
assert.equal(portfolioScripts.length, 1, 'expected one dashboard portfolio loader');
const [script] = portfolioScripts;

async function render(metrics, claims) {
  const nodes = new Map();
  const document = { getElementById(id) {
    if (!nodes.has(id)) nodes.set(id, { innerHTML: '', textContent: '', style: {} });
    return nodes.get(id);
  } };
  const context = vm.createContext({
    document,
    fetch: async (url) => {
      const name = String(url).split('?')[0].split('/').at(-1);
      if (name === 'claims-snapshot.json') {
        if (claims === null) return { ok: false, json: async () => ({}) };
        return { ok: true, json: async () => claims };
      }
      return { ok: true, json: async () => metrics };
    },
    Date,
    setInterval: () => 1,
  });
  const start = script.indexOf('const loadPortfolio=');
  const end = script.indexOf('\nloadPortfolio();');
  vm.runInContext(script.slice(0, script.indexOf('const loadData=')) + script.slice(start, end), context);
  await vm.runInContext('loadPortfolio()', context);
  return nodes;
}

test('absent claims snapshot stays unpublished, not zero success', async () => {
  const nodes = await render({}, null);
  assert.equal(nodes.has('claims-snapshot'), false);
});

test('legacy claims never expose task identifiers or publication state', async () => {
  const nodes = await render({ loops: [], metric_gaps: [], businesses: [] }, {
    generated_at: '2026-11-06T05:00:00Z',
    note: 'public snapshot not application permission',
    claim_api: 'local',
    tasks: [{
      task_id: 'x-15min-engine',
      title: 'X 15m engine',
      lease_state: 'open',
      owner: null,
      revision: 0,
      last_public_at: 'unknown',
      blocker_public: 'review card',
      quantity_done: 0,
      publish_blocked_zero: true,
    }],
    alerts: [{ kind: 'silent_failure', message: 'x-15min-engine last_public_at unknown', created_at: '2026-11-06T05:00:00Z' }],
  });
  assert.equal(nodes.has('claims-snapshot'), false);
  assert.doesNotMatch(nodes.get('silent-failures').innerHTML, /x-15min-engine|0 posted|lease_token/);
});

test('all dashboard entry points exclude individual feeds and access instructions', async () => {
  for(const page of ['', 'apps/', 'payments/', 'rankings/', 'capafy/', 'platforms/', 'social/']) {
    const html = await readFile(new URL('../../public/open/'+page+'index.html', import.meta.url), 'utf8');
    assert.doesNotMatch(html, /claims-snapshot|usage-snapshot|company-todo\.json|portfolio-loops|by_agent|life\.json|card-human|d\.agents\b|d\.loops\b/);
  }
});
