// Publish only explicitly selected amounts and service labels, never receipt/account fields.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const round = n => Math.round((n + Number.EPSILON) * 100) / 100;
export function buildFinance(subscriptions, flow, original) {
 const fx = Number(subscriptions.match(/¥\/\$\s*=\s*(\d+(?:\.\d+)?)/)?.[1]);
 if (!(fx > 0)) throw new Error('Missing FX rate');
 const items = [], one_off = [];
 for (const line of subscriptions.split('\n')) {
  if (!line.startsWith('|')) continue;
  const [name, amount, cycle, , , , status, use] = line.split('|').slice(1,-1).map(s=>s.trim());
  if (!name || /ChatGPT extra charge [AB]/i.test(name) || /^(?:\*\*)?(?:cancelled|canceled|解約済)/i.test(status) || /not company/i.test(use)) continue;
  const match = amount?.match(/^([¥$])([\d,]+(?:\.\d+)?)/);
  if (!match) continue;
  const usd = round(Number(match[2].replaceAll(',','')) / (match[1]==='¥'?fx:1));
  if (cycle === 'one-off') { one_off.push({name,amount_usd:usd}); continue; }
  // Unknown, annual, prepaid and previous-month Gemini usage are not recurring commitments.
  if (!/active/i.test(status) || !/^(monthly|monthly usage|usage\/top-up|usage)$/.test(cycle) || /Google Cloud/.test(name)) continue;
  items.push({name, monthly_usd:usd, status:'active',use: /usage/.test(cycle)?'Usage (last billed amount)':'Monthly subscription'});
 }
 const date = flow.match(/# MONEY-FLOW \((\d{4}-\d{2}-\d{2})/)?.[1];
 if (!date || original.updated_at?.slice(0,7)!==date.slice(0,7)) throw new Error('Mismatched actuals and revenue month');
 const actual = flow.match(/company tools\/SaaS:[^\n]*\*\*¥([\d,]+)\s*\(/);
 if (!actual) throw new Error('Missing company actual spend');
 const jpy = Number(actual[1].replaceAll(',',''));
 const revenue = original.totals?.revenue_mtd_usd;
 if (!Number.isFinite(revenue)) throw new Error('Missing MTD revenue');
 const metrics = structuredClone(original);
 const cost = round(jpy/fx);
 Object.assign(metrics.totals,{costs_mtd_usd:cost,profit_mtd_usd:round(revenue-cost)});
 metrics.finance = {period:date.slice(0,7),through:date,source:'MONEY-FLOW.md: company tools/SaaS actuals; metrics.json: revenue_mtd_usd',costs_mtd_jpy:jpy,jpy_per_usd:fx,basis:'Recorded company tool spend; excludes personal/travel/unknown expenses. MRR is not cash revenue.'};
 const total = round(items.reduce((s,i)=>s+i.monthly_usd,0));
 const last30 = original.totals.revenue_last30d_usd;
 return {metrics,costs:{updated_at:date,basis:`Generated from SUBSCRIPTIONS.md; USD at ${fx} JPY. Active monthly commitments and last billed usage`,items,total_monthly_usd:total,revenue_last30d_usd:last30,gross_profit_monthly_usd:round(last30-total),official_reference_monthly_usd:597.14,official_reference_after_adobe_usd:563.78,reconciliation:'CEO reference is $597.14 ($563.78 after Adobe). The reference includes $107.47 in cancelled duplicate ChatGPT charges; item total excludes them. These references require reconciliation and are not the item sum.',unknown:'October Gemini usage, unknown renewals and annual charges excluded. Cancellation plans remain active until confirmed',one_off}};
}
if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 const team = process.env.OPEN_TEAM_DIR || '/workspace/team';
 const out = process.argv.slice(2).find(arg=>!arg.startsWith('--')) || fileURLToPath(new URL('../public/open/',import.meta.url));
 const sources = [path.join(team,'finance/SUBSCRIPTIONS.md'),path.join(team,'finance/MONEY-FLOW.md')];
 if (process.argv.includes('--if-available') && sources.every(p=>!existsSync(p))) {
  console.log('Finance sources absent; retaining committed public snapshot');
 } else {
  const {costs,metrics} = buildFinance(...sources.map(p=>readFileSync(p,'utf8')),JSON.parse(readFileSync(path.join(out,'metrics.json'),'utf8')));
  writeFileSync(path.join(out,'costs.json'),JSON.stringify(costs,null,1)+'\n');
  writeFileSync(path.join(out,'metrics.json'),JSON.stringify(metrics,null,1)+'\n');
 }
}
