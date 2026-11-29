#!/usr/bin/env bash
# Local generation only: no publication, credentials or network calls.
set -euo pipefail
LANDING=$(cd -- "$(dirname -- "$0")/.." && pwd)
TEAM=${OPEN_TEAM_DIR:-/workspace/team}
OUT=${1:-$LANDING/public/open}
mkdir -p "$OUT"
python3 "$TEAM/scripts/open/build_open_metrics.py" "$OUT/metrics.json"
node "$LANDING/scripts/gen-open-finance.mjs" "$OUT"
