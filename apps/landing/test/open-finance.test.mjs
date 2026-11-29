import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
const script = new URL('../scripts/gen-open-finance.mjs', import.meta.url);
const subscriptions = `¥/$=156.84.
| Service | Amount | Cycle | Pay via | Last charge | Next | Status | Used for / agent | Proof |
|-|-|-|-|-|-|-|-|-|
| ChatGPT Pro | ¥30,000 | monthly | private | 10/02 | 11/02 | active | private@email.com | secret |
| ChatGPT extra charge A | ¥3,596 | monthly | private | — | — | active | — | secret |
| ChatGPT extra charge B | ¥13,259 | monthly | private | — | — | unknown | — | secret |
| Adobe KK | ¥4,980 | monthly | private | — | — | **active** — says cancelled, still billing | — | secret |
| Old | $100 | monthly | — | — | — | **cancelled** | — | secret |
| Personal | $10 | monthly | — | — | — | active | not company | secret |
| Purchase | $10 | one-off | — | — | — | one-off | — | secret |`;
const flow = '# MONEY-FLOW (2026-10-30)\n## October 2026 actuals\ncompany tools/SaaS: **¥121,050 ($772)**';
async function generate(s = subscriptions, f = flow) {
 assert.ok(existsSync(script), 'missing finance generator');
 const { buildFinance } = await import(script);
 return buildFinance(s, f, {updated_at:'2026-10-30', totals:{revenue_mtd_usd:203.86,revenue_last30d_usd:203.86,mrr_usd:24}});
}
test('excludes cancelled, duplicate and personal charges; publishes only safe fields', async () => {
 const {costs} = await generate();
 assert.deepEqual(costs.items.map(i=>i.name), ['ChatGPT Pro','Adobe KK']);
 assert.equal(costs.total_monthly_usd,223.03);
 assert.ok(!JSON.stringify(costs).includes('secret'));
 assert.ok(!JSON.stringify(costs).includes('@'));
});
test('uses actual JPY spend and MTD revenue, without adding MRR', async () => {
 const {metrics} = await generate();
 assert.equal(metrics.totals.costs_mtd_usd,771.81);
 assert.equal(metrics.totals.profit_mtd_usd,-567.95);
});
test('fails closed when actual spend or FX is absent', async () => {
 await assert.rejects(()=>generate(subscriptions, '# no actuals'), /actual/);
 await assert.rejects(()=>generate('no FX',flow), /FX/);
});
