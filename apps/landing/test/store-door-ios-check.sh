#!/bin/bash
# Run on an ephemeral macOS CI runner with Xcode. No account or private fixture.
set -euo pipefail
cd "$(dirname "$0")"
OUT="$PWD/out"
mkdir -p "$OUT"
work=$(mktemp -d)
app="$work/DoorCheck.app"
bundle=com.anicca.test.doorcheck
mkdir -p "$app"
cat > "$app/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>com.anicca.test.doorcheck</string>
<key>CFBundleExecutable</key><string>DoorCheck</string>
<key>CFBundleName</key><string>DoorCheck</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleVersion</key><string>1</string>
<key>CFBundleShortVersionString</key><string>1.0</string>
<key>UILaunchScreen</key><dict/>
<key>MinimumOSVersion</key><string>16.0</string>
<key>UIDeviceFamily</key><array><integer>1</integer></array>
</dict></plist>
PLIST
xcodebuild -version
xcrun --sdk iphonesimulator swiftc -parse-as-library -swift-version 5 \
  -sdk "$(xcrun --sdk iphonesimulator --show-sdk-path)" -target "$(uname -m)-apple-ios16.0-simulator" \
  store-door-ios-check.swift -o "$app/DoorCheck"
codesign --force --sign - "$app"
udid=$(xcrun simctl list devices available -j | python3 -c '
import json,sys
sims = [(r, d) for r, devices in json.load(sys.stdin)["devices"].items() if ".iOS-" in r
        for d in devices if d["name"].startswith("iPhone") and d["state"] == "Shutdown"]
r, d = max(sims, key=lambda item: (item[0], item[1]["name"] == "iPhone 17"))
print(r, d["name"], file=sys.stderr)
print(d["udid"])')
xcrun simctl bootstatus "$udid" -b
xcrun simctl install "$udid" "$app"
data=$(xcrun simctl get_app_container "$udid" "$bundle" data)
xcrun simctl launch "$udid" "$bundle"
for i in {1..45}; do
  if [[ -s "$data/Documents/result.txt" ]]; then break; fi
  sleep 1
done
xcrun simctl io "$udid" screenshot "$OUT/door.png"
if [[ ! -s "$data/Documents/result.txt" ]]; then echo "No WKWebView result in 45 s"; exit 1; fi
cp "$data/Documents/result.txt" "$OUT/result.txt"
cat "$OUT/result.txt"
grep -q '^PASS ' "$OUT/result.txt"
