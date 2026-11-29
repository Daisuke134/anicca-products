# /open finance generation

Run `npm run update:open` in apps/landing. This calls the existing
`$OPEN_TEAM_DIR/scripts/open/build_open_metrics.py`, then generates costs and enriches
metrics from finance/SUBSCRIPTIONS.md and finance/MONEY-FLOW.md. OPEN_TEAM_DIR defaults
to /workspace/team. The optional first shell-script argument is an output directory.
No publishing or credentials are involved. The existing external Surge publisher is
outside this checkout; its generation step can use this wrapper before publishing.
The landing prebuild also regenerates finance when the source files are present;
CI without either private source uses the committed safe snapshot. Partial sources,
missing actuals, missing FX or mismatched revenue/expense months fail the build.

Public data uses only service names, normalized status and amounts. Receipt proofs,
account information, private usage descriptions and credentials are never copied.
Costs MTD are recorded company tool/SaaS actuals, not all bank debits. Profit MTD is
revenue_mtd_usd minus those costs; MRR is not added to cash revenue.

2026-10-30: ¥121,050 / 156.84 = $771.81; revenue $203.86; profit -$567.95.
The CEO's reference $597.14 ($563.78 after Adobe) conflicts with the explicit removal
of duplicate ChatGPT charges: the reference includes $107.47 of those charges.
Active item sum after exclusion is $489.67. Preserve both reference amounts as
metadata and disclose the discrepancy rather than inventing a balancing expense.
Adobe remains included: its status starts active, despite an unconfirmed cancellation
claim in the same cell. Removing Adobe alone would yield $457.92 at the stated FX.
Google Cloud previous-month usage, annual/unknown renewals, prepaid and personal
expenses are excluded from recurring commitments. One-off purchases are separate.

Implementation references (three English/Japanese searches, 2026-10-30):
- Next.js public files: https://nextjs.org/docs/app/api-reference/file-conventions/public-folder
  “Next.js can serve static files” — keep generated public JSON under public/open.
- Node assertions: https://github.com/nodejs/node/blob/main/doc/api/assert.md
  “import assert from 'node:assert/strict'” — use strict assertions for monetary checks.
- Node testing: https://github.com/nodejs/node/blob/main/doc/contributing/writing-tests.md
  “prefer the strict versions” — test exclusions, actual spend and missing-source failures.

Validation in this checkout: finance regression tests 3/3 pass, local update wrapper
passes, JSON item sum/private-field checks pass, shell/JS syntax and git diff checks pass.
Full build blocked by missing packages/ai-monk-index/scripts/build.mjs. Telemetry suite
also fails (verify.test.js missing dependency; writer-checkout.test.js subprocess JSON).
Commit attempted but worktree Git metadata under /workspace/anicca-products/.git is
read-only in this session; no commit or push was performed.
