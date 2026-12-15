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
fetch() {
  curl -fsSL --retry 2 --max-time 20 --proto '=https' --proto-redir '=https' \
    -A 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 Version/18.3 Mobile/15E148 Safari/604.1' \
    "https://aniccaai.com$1" -o "$work/$2"
}
fetch /manager-release.json release.json
actual=$(node -p 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).revision' "$work/release.json")
if [[ $actual != "${pins[0]}" ]]; then
  echo "Production revision differs from main. Expected ${pins[0]}, check /manager-release.json." >&2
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
  node apps/landing/scripts/check-home-release.mjs "$work"
done
echo "Verified $actual on aniccaai.com"
