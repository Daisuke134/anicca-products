# SDD ledger — plan: docs/superpowers/plans/2026-10-08-ebook-legacy-access-reconciliation.md
Task 4: Ruling: use the reviewed PR #453 head as the implementation source because it includes deterministic backfill and migration lock-order fixes absent from PR #420; reapply only its scoped file changes onto latest main. Cost if wrong: a stale PR fix could conflict with a main-side behavior or omit a later correction, so focused/full tests and fresh review remain required.

Task 4 source audit:
- Added regression coverage for invoice metadata precedence, metadata-free Letter lifecycle events resolved through configured prices, explicit non-Letter product classification, DB-issued legacy snapshot boundaries, safe stale pre-send receipt reclamation, and cancellation immediately before welcome delivery.
- Added a DB-atomic receipt reclaim RPC with a ten-minute stale-processing cutoff; `effect_unknown` stays fenced. The webhook marks the receipt `effect_unknown` before calling Resend.
- Rechecked the live workflow source. The old manual metadata workflow is absent from latest main; the production deploy workflow used a mutable global CLI. It now installs exact `netlify-cli@27.14.2` from isolated `apps/landing/scripts/netlify-cli/package-lock.json` under Node 22 and runs its local binary. The lock pins patched `toml@5.0.1`; the tool-only audit reports zero vulnerabilities, and an offline contract test checks the lock/runtime/workflow. The landing app package lock stays unchanged.
- Focused source tests pass: webhook 38, checkout 7, lead magnet 4, writer entitlement 6, writer webhook 5, deploy CLI contract 1. Full Landing acceptance, diff review, and fresh security review remain open.
- First full `npm install` attempt failed with `ENOTEMPTY` while cleaning existing `node_modules`; package/lock mutation completed with `npm install --package-lock-only --ignore-scripts`, and no dependency directory cleanup was attempted.

Task 4 latest-main carry-forward:
- Fresh branch `fix/ebook-legacy-access-main-20261025` starts at `origin/main` `59ee3463309952412bf7bcb90fe2689b165f8f64`. Reapplied only owned eBook source/test/workflow/plan files; the unrelated dashboard snapshot remains untouched in the old worktree.
- Focused eBook/checkout/lead-magnet/writer/CLI contract suites: 74/74 pass. `npm run test:telemetry`: 508 total, 477 pass, 31 skipped, 0 fail. Changed JavaScript `node --check` and `git diff --check` pass.
- Full Landing build and fresh read-only review remain open. Only 8.6 GiB remained after checkout, so the full build is delegated to required PR CI. Production migration/deploy/payment effects remain 0.
