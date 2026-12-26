#!/usr/bin/env python3
"""Aggregate-only daily active users for the Anicca iPhone app, from the Mixpanel Raw Event Export.

Runs where the export-capable service account lives (GitHub Actions secret MIXPANEL_SERVICE_ACCOUNT in
Daisuke134/anicca-products). Writes counts only: never an ID, never one person's days.

Same definition as anicca-ops team/scripts/app_growth.py:
  a person used the app on a PT day when it started (app_opened) or showed a screen (screen_viewed),
  app_id ai.anicca.app.ios, app_environment production. Days are America/Los_Angeles days.
  dau_unflagged excludes IDs that carried ran_test_build=true on that day.
"""
from __future__ import annotations

import base64
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

PT = ZoneInfo("America/Los_Angeles")
APP = "ai.anicca.app.ios"
USED = {"app_opened", "screen_viewed"}


def main() -> int:
    account = os.environ.get("MIXPANEL_SERVICE_ACCOUNT", "")
    project = os.environ.get("MIXPANEL_PROJECT_ID", "") or "3970220"
    server = os.environ.get("MIXPANEL_SERVER", "") or "data"
    if ":" not in account:
        print("MIXPANEL_SERVICE_ACCOUNT missing or not username:secret", file=sys.stderr)
        return 2
    now = datetime.now(timezone.utc)
    today_pt = now.astimezone(PT).date()
    first = today_pt - timedelta(days=10)
    # Export dates follow the project timezone; pad one day on each side and bucket by PT ourselves.
    q = urllib.parse.urlencode({
        "project_id": project,
        "from_date": (first - timedelta(days=1)).isoformat(),
        "to_date": datetime.now(timezone.utc).date().isoformat(),
        "event": json.dumps(sorted(USED)),
    })
    url = f"https://{server}.mixpanel.com/api/2.0/export?{q}"
    req = urllib.request.Request(url, headers={
        "Accept": "application/json",
        "Authorization": "Basic " + base64.b64encode(account.encode()).decode(),
    })
    try:
        resp = urllib.request.urlopen(req, timeout=300)
        body = resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", "replace")[:300]
        print(f"Mixpanel Export API HTTP {e.code}: {detail}", file=sys.stderr)
        return 3
    users = defaultdict(set)
    flagged = defaultdict(set)
    allev = defaultdict(set)
    rows = bad = 0
    for line in body.splitlines():
        if not line.strip():
            continue
        try:
            ev = json.loads(line)
        except ValueError:
            bad += 1
            continue
        if ev.get("event") not in USED:
            continue
        p = ev.get("properties") or {}
        uid = p.get("distinct_id") or p.get("$distinct_id")
        t = p.get("time")
        if uid is None or not isinstance(t, (int, float)):
            bad += 1
            continue
        rows += 1
        day = datetime.fromtimestamp(t, PT).date().isoformat()
        allev[day].add(uid)
        if p.get("app_id") == APP and p.get("app_environment") == "production":
            users[day].add(uid)
            if p.get("ran_test_build") is True:
                flagged[day].add(uid)
    days = {}
    d = first
    while d <= today_pt:
        k = d.isoformat()
        u = users.get(k, set())
        f = flagged.get(k, set()) & u
        nxt = (d + timedelta(days=1)).isoformat()
        row = {
            "dau": len(u),
            "dau_test_flag": len(f),
            "dau_unflagged": len(u) - len(f),
            "dau_all_env": len(allev.get(k, set())),
            "complete": d < today_pt,
        }
        if d + timedelta(days=1) < today_pt or (d + timedelta(days=1) == today_pt):
            back = len(u & users.get(nxt, set()))
            row.update(next_day_back=back, next_day_eligible=len(u),
                       next_day_complete=(d + timedelta(days=1)) < today_pt)
        days[k] = row
        d += timedelta(days=1)
    out = {
        "app": APP,
        "environment": "production",
        "timezone": "America/Los_Angeles",
        "source": "Mixpanel Raw Event Export API (aggregate only)",
        "definition": "unique IDs with app_opened or screen_viewed, app_id ai.anicca.app.ios, production, per PT day",
        "read_at_utc": now.isoformat(),
        "today_pt": today_pt.isoformat(),
        "last_complete_pt": (today_pt - timedelta(days=1)).isoformat(),
        "events_counted": rows,
        "events_skipped": bad,
        "days": days,
    }
    path = sys.argv[1] if len(sys.argv) > 1 else "dau-export-aggregate.json"
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(out, fh, indent=1, ensure_ascii=False)
        fh.write("\n")
    print(json.dumps({k: out[k] for k in ("read_at_utc", "today_pt", "events_counted", "events_skipped")}))
    for k, v in days.items():
        print(k, json.dumps(v))
    return 0


if __name__ == "__main__":
    sys.exit(main())
