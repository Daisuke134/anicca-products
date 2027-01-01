#!/usr/bin/env python3
"""Postiz queue ops, run inside GitHub Actions (anicca-products) so it can use the
POSTIZ_API_KEY Actions secret.

Modes (env MODE):
  canon   rebuild scheduled-queue.json from the live queue -> .github/postiz/out/scheduled-queue.json
  cleanup delete the gold-set posts listed in goldset_cleanup.json (DRY=true only lists them)

Env: POSTIZ_API_KEY (secret), MODE, DRY ("true"/"false")
Stdlib only. Never prints the key.
"""
import json
import os
import time
import urllib.error
import urllib.request
import datetime

BASE = "https://api.postiz.com/public/v1"
KEY = os.environ["POSTIZ_API_KEY"].strip()
MODE = os.environ.get("MODE", "canon")
DRY = os.environ.get("DRY", "true").lower() != "false"
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
JST = datetime.timezone(datetime.timedelta(hours=9))
os.makedirs(OUT, exist_ok=True)


def api(path, method="GET", body=None, retries=5):
    for attempt in range(retries):
        req = urllib.request.Request(
            BASE + path,
            data=json.dumps(body).encode() if body is not None else None,
            headers={"Authorization": KEY, "Content-Type": "application/json"},
            method=method,
        )
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return r.status, json.loads(r.read().decode() or "{}")
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = int(e.headers.get("retry-after") or 30)
                print(f"429 on {method} {path}; wait {wait}s", flush=True)
                time.sleep(min(wait, 180))
                continue
            return e.code, e.read().decode()[:300]
    return 429, "retries exhausted"


def integrations():
    st, d = api("/integrations")
    if st != 200 or not isinstance(d, list):
        raise SystemExit(f"integrations failed: {st} {d}")
    return {i["id"]: i for i in d}


def all_posts(days_back=1, days_fwd=30):
    today = datetime.datetime.now(JST).date()
    start = (today - datetime.timedelta(days=days_back)).strftime("%Y-%m-%dT00:00:00.000Z")
    end = (today + datetime.timedelta(days=days_fwd)).strftime("%Y-%m-%dT00:00:00.000Z")
    posts, seen = [], set()
    for page in range(1, 25):
        st, d = api(f"/posts?startDate={start}&endDate={end}&page={page}")
        if st != 200:
            raise SystemExit(f"posts page {page} failed: {st} {d}")
        for p in d.get("posts", []):
            if p["id"] not in seen:
                seen.add(p["id"])
                posts.append(p)
        if not d.get("hasMore"):
            break
    return posts


def mode_canon():
    integ = integrations()
    posts = all_posts()
    try:
        flat = json.load(open(os.path.join(HERE, "media-map.json"), encoding="utf-8"))
    except Exception:
        flat = {}
    try:
        det = json.load(open(os.path.join(HERE, "media-map-details.json"), encoding="utf-8"))
        cnt = {r["post_id"]: r.get("media_count", 0) for r in det.get("posts", [])}
    except Exception:
        cnt = {}
    rows = []
    for p in posts:
        ig = integ.get(p["integration"]["id"], {})
        dt = datetime.datetime.fromisoformat(p["publishDate"].replace("Z", "+00:00")).astimezone(JST)
        try:
            st = json.loads(p.get("settings") or "{}")
        except Exception:
            st = {}
        urls = flat.get(p["id"]) or []
        known = bool(urls) or p["id"] in cnt
        rows.append({
            "post_id": p["id"],
            "handle": ig.get("profile") or ig.get("name", ""),
            "platform": p["integration"]["providerIdentifier"],
            "channel_name": ig.get("name", ""),
            "publish_jst": dt.strftime("%Y-%m-%d %H:%M"),
            "state": p.get("state"),
            "title": st.get("title") or "",
            "caption": p.get("content") or "",
            "media_count": len(urls) if urls else cnt.get(p["id"], 0),
            "media_urls": urls,
            "media_unknown": not known,
        })
    rows.sort(key=lambda r: (r["publish_jst"], r["platform"], r["handle"]))
    doc = {
        "generated_at": datetime.datetime.now(JST).strftime("%Y-%m-%d %H:%M JST"),
        "source": "Postiz live queue (github-actions, anicca-products runner)",
        "count": len(rows),
        "posts": rows,
    }
    with open(os.path.join(OUT, "scheduled-queue.json"), "w", encoding="utf-8") as f:
        json.dump(doc, f, indent=1, ensure_ascii=False)
    states = {}
    for r in rows:
        states[r["state"]] = states.get(r["state"], 0) + 1
    print("canon", doc["generated_at"], "count", doc["count"], "states", states, flush=True)


def mode_cleanup():
    plan = json.load(open(os.path.join(HERE, "goldset_cleanup.json"), encoding="utf-8"))
    posts = {p["id"]: p for p in all_posts(days_back=2)}
    integ = integrations()
    results = []
    for g in plan["groups"]:
        for pid in g["ids"]:
            p = posts.get(pid)
            if not p:
                results.append({"account": g["account"], "post_id": pid, "result": "missing"})
                print(f"MISSING {g['account']} {pid}", flush=True)
                continue
            state = p.get("state")
            if state != "QUEUE":
                results.append({"account": g["account"], "post_id": pid, "result": f"skipped state={state}"})
                print(f"SKIP {g['account']} {pid} state={state}", flush=True)
                continue
            if DRY:
                results.append({"account": g["account"], "post_id": pid, "result": "would delete"})
                print(f"WOULD DELETE {g['account']} {pid} {p['publishDate'][:16]}", flush=True)
                continue
            st, body = api(f"/posts/{pid}", method="DELETE")
            ok = st in (200, 201, 204)
            results.append({"account": g["account"], "post_id": pid, "result": "deleted" if ok else f"error {st}"})
            print(f"DELETE {g['account']} {pid} -> {st}", flush=True)
            time.sleep(0.25)
    summary = {}
    for r in results:
        summary[r["result"]] = summary.get(r["result"], 0) + 1
    print("summary", json.dumps(summary, ensure_ascii=False), flush=True)
    with open(os.path.join(OUT, "cleanup-result.json"), "w", encoding="utf-8") as f:
        json.dump({"dry_run": DRY, "summary": summary, "results": results}, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    print("mode", MODE, "dry_run", DRY, flush=True)
    if MODE == "canon":
        mode_canon()
    elif MODE == "cleanup":
        mode_cleanup()
    else:
        raise SystemExit(f"unknown mode {MODE}")
