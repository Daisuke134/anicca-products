#!/usr/bin/env bash
# Read-only verification against the public hostname, including mobile aliases.
set -euo pipefail
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/managerbench"
mapfile -t pins < <(awk '$1 == "MANAGER_MARKETING_REVISION:" {print $2}' .github/workflows/netlify-deploy.yml)
if [[ ${#pins[@]} != 2 || ${pins[0]} != "${pins[1]}" || ! ${pins[0]} =~ ^[0-9a-f]{40}$ ]]; then
  echo "Expected matching build and publish revisions" >&2
  exit 1
fi
expected=${pins[0]}
if (( $# )); then
  if [[ $# != 2 || $1 != "--prior-revision" || ! $2 =~ ^[0-9a-f]{40}$ ]]; then
    echo "Expected --prior-revision followed by a full commit SHA" >&2
    exit 1
  fi
  expected=$2
fi
fetch() {
  curl -fsSL --retry 2 --max-time 20 --proto '=https' --proto-redir '=https' \
    -H 'Cache-Control: no-cache' \
    -A 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 Version/18.3 Mobile/15E148 Safari/604.1' \
    "https://aniccaai.com$1" -o "$work/$2"
}
fetch /manager-release.json release.json
if ! node -e 'const doc = JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));
  process.exit(doc.revision === process.argv[2] ? 0 : 1)' "$work/release.json" "$expected"; then
  echo "Production revision differs from $expected, check /manager-release.json." >&2
  exit 1
fi
fetch / index.html
fetch /managerbench managerbench.html
fetch /managerbench/ja managerbench/ja.html
for suffix in '' '/'; do
  for lang in ja en; do
    fetch "/$lang$suffix" "$lang.html"
    grep -Eq "<html[^>]*lang=\"$lang\"" "$work/$lang.html" || { echo "Wrong locale /$lang$suffix"; exit 1; }
  done
  node apps/landing/scripts/check-home-release.mjs "$work" "$@"
done
# Files introduced with this release cannot be required on a prior deployment.
if (( $# == 0 )); then
  for file in home/app-1130-{ja,en}-{1,2,3}.webp assets/buddhism/anicca-web.tokens.css; do
    fetch "/$file" home-file
    cmp "apps/landing/public/$file" "$work/home-file"
  done
  # /open/ is the one clear page since #1297; the old dashboard (and its
  # world/signals assets) lives at /open/ledger/.
  fetch /open/ open.html
  grep -Fq "anicca-web.tokens.css" "$work/open.html"
  fetch /open/ledger/ dashboard.html
  for asset in world.js world.css signals.js signals.css; do
    grep -Fq "/open/$asset" "$work/dashboard.html"
    fetch "/open/$asset" "$asset"
    cmp "apps/landing/public/open/$asset" "$work/$asset"
  done
  fetch /society-sim/run.json simulation.json
  node --input-type=module -e 'import {readFileSync} from "node:fs";
    import {decode} from "./apps/landing/public/open/world.js";
    decode(JSON.parse(readFileSync(process.argv[1], "utf8")))' "$work/simulation.json"
fi
echo "Verified $expected on aniccaai.com"
