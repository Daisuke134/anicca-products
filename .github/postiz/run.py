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
            "integration_id": p["integration"]["id"],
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




def upload(path):
    import uuid
    boundary = "----wf" + uuid.uuid4().hex
    fn = os.path.basename(path)
    ctype = "image/jpeg" if fn.lower().endswith(".jpg") else "video/mp4"
    body = b"".join([
        f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="{fn}"\r\nContent-Type: {ctype}\r\n\r\n'.encode(),
        open(path, "rb").read(),
        f'\r\n--{boundary}\r\nContent-Disposition: form-data; name="adjust"\r\n\r\nfalse\r\n--{boundary}--\r\n'.encode(),
    ])
    for attempt in range(3):
        req = urllib.request.Request(BASE + "/upload", data=body, method="POST",
                                     headers={"Authorization": KEY,
                                              "Content-Type": f"multipart/form-data; boundary={boundary}"})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.loads(r.read().decode() or "{}")
        except urllib.error.HTTPError as e:
            print("upload error", e.code, e.read().decode()[:200], flush=True)
            time.sleep(5)
    raise SystemExit("upload failed: " + path)


def mode_exp():
    plan = json.load(open(os.path.join(HERE, "exp_plan.json"), encoding="utf-8"))
    results = []
    for item in plan["posts"]:
        path = os.path.join(os.path.dirname(HERE), "..", item["file"])
        path = os.path.normpath(os.path.join(HERE, "..", "..", item["file"]))
        if not os.path.exists(path):
            print("missing file", path, flush=True)
            results.append({"id": item["id"], "result": "missing file"})
            continue
        up = upload(path)
        if not up.get("id"):
            results.append({"id": item["id"], "result": f"upload failed {str(up)[:120]}"})
            continue
        dt = datetime.datetime.strptime(item["slot"], "%Y-%m-%d %H:%M").replace(tzinfo=JST)
        body = {
            "type": "schedule",
            "date": dt.astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z"),
            "shortLink": False,
            "tags": [],
            "posts": [{
                "integration": {"id": plan["integ"]},
                "value": [{"content": item["content"], "image": [{"id": up["id"], "path": up["path"]}]}],
                "settings": plan["settings"],
            }],
        }
        if DRY:
            print("WOULD POST", item["id"], item["slot"], up.get("path"), flush=True)
            results.append({"id": item["id"], "slot": item["slot"], "result": "would post", "media": up.get("path")})
            continue
        st, res = api("/posts", method="POST", body=body)
        print("POST", item["id"], item["slot"], st, str(res)[:200], flush=True)
        results.append({"id": item["id"], "slot": item["slot"], "status": st, "resp": str(res)[:200], "media": up.get("path")})
        time.sleep(1)
    with open(os.path.join(OUT, "exp-result.json"), "w", encoding="utf-8") as f:
        json.dump({"dry_run": DRY, "results": results}, f, ensure_ascii=False, indent=1)
    print("exp summary:", json.dumps(results, ensure_ascii=False)[:400], flush=True)


def mode_promote():
    """Re-create media-free drafts as QUEUE posts at the given slots, then delete the drafts.

    Postiz has no update/status endpoint, so promotion = create + delete. Only safe for posts
    whose media we know is empty (text posts); media-bearing drafts must not go through here.
    """
    plan = json.load(open(os.path.join(HERE, "promote_plan.json"), encoding="utf-8"))
    live = {p["id"]: p for p in all_posts(days_back=3)}
    results = []
    for item in plan["items"]:
        src = live.get(item["draft_id"])
        if not src:
            results.append({"draft": item["draft_id"], "account": item["account"], "result": "missing"})
            print("MISSING", item["draft_id"], flush=True)
            continue
        if src.get("state") != "DRAFT":
            results.append({"draft": item["draft_id"], "account": item["account"], "result": f"skipped state={src.get('state')}"})
            print("SKIP", item["draft_id"], src.get("state"), flush=True)
            continue
        dt = datetime.datetime.strptime(item["slot"], "%Y-%m-%d %H:%M").replace(tzinfo=JST)
        body = {
            "type": "schedule",
            "date": dt.astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z"),
            "shortLink": False,
            "tags": [],
            "posts": [{
                "integration": {"id": src["integration"]["id"]},
                "value": [{"content": src.get("content") or "", "image": []}],
                "settings": json.loads(src.get("settings") or "{}"),
            }],
        }
        if DRY:
            print("WOULD PROMOTE", item["account"], item["draft_id"], "->", item["slot"], flush=True)
            results.append({"draft": item["draft_id"], "account": item["account"], "slot": item["slot"], "result": "would promote"})
            continue
        st, res = api("/posts", method="POST", body=body)
        new_id = None
        if isinstance(res, list) and res:
            new_id = res[0].get("postId")
        elif isinstance(res, dict):
            new_id = res.get("id") or (res.get("posts") or [{}])[0].get("id")
        print("PROMOTE", item["account"], item["draft_id"], "->", item["slot"], st, new_id, flush=True)
        if st in (200, 201) and new_id:
            dst, dres = api(f"/posts/{item['draft_id']}", method="DELETE")
            print("  draft delete", dst, flush=True)
            results.append({"draft": item["draft_id"], "account": item["account"], "slot": item["slot"],
                            "new_id": new_id, "result": "promoted" if dst in (200, 201, 204) else f"promoted, draft delete {dst}"})
        else:
            results.append({"draft": item["draft_id"], "account": item["account"], "slot": item["slot"], "result": f"create failed {st} {str(res)[:120]}"})
        time.sleep(1)
    with open(os.path.join(OUT, "promote-result.json"), "w", encoding="utf-8") as f:
        json.dump({"dry_run": DRY, "results": results}, f, ensure_ascii=False, indent=1)
    print("promote summary:", json.dumps(results, ensure_ascii=False)[:600], flush=True)


def mode_dedupe():
    plan = json.load(open(os.path.join(HERE, "dedupe_plan.json"), encoding="utf-8"))
    live = {p["id"]: p for p in all_posts(days_back=3)}
    results = []
    for item in plan["items"]:
        pid = item["post_id"]
        p = live.get(pid)
        if not p:
            results.append({"post_id": pid, "result": "missing"})
            print("MISSING", pid, flush=True)
            continue
        if DRY:
            print("WOULD DELETE", item.get("account"), pid, p.get("state"), flush=True)
            results.append({"post_id": pid, "result": "would delete"})
            continue
        st, _ = api(f"/posts/{pid}", method="DELETE")
        print("DELETE", item.get("account"), pid, p.get("state"), st, flush=True)
        results.append({"post_id": pid, "result": "deleted" if st in (200, 201, 204) else f"error {st}"})
        time.sleep(0.3)
    with open(os.path.join(OUT, "dedupe-result.json"), "w", encoding="utf-8") as f:
        json.dump({"dry_run": DRY, "results": results}, f, ensure_ascii=False, indent=1)
    print("dedupe summary:", json.dumps(results, ensure_ascii=False)[:400], flush=True)


def mode_probe():
    """Read-only diagnostic: whitelisted integration flags + raw-ish post fields.
    Never dumps tokens or any credential-bearing field."""
    integ = integrations()
    posts = all_posts(days_back=2, days_fwd=20)
    try:
        ids = set(json.load(open(os.path.join(HERE, "probe_plan.json"), encoding="utf-8"))["ids"])
    except Exception:
        ids = set()
    integ_safe = {}
    for k, v in integ.items():
        cust = v.get("customer") or {}
        integ_safe[k] = {
            "id": v.get("id"), "name": v.get("name"), "profile": v.get("profile"),
            "providerIdentifier": v.get("providerIdentifier"),
            "disabled": v.get("disabled"), "refreshNeeded": v.get("refreshNeeded"),
            "inBetweenSteps": v.get("inBetweenSteps"), "reconnectSuggested": v.get("reconnectSuggested"),
            "customer": cust.get("name") if isinstance(cust, dict) else None,
            "keys": sorted(v.keys()),
        }
    rows = []
    for p in posts:
        if ids and p["id"] not in ids:
            continue
        rows.append({
            "id": p.get("id"), "state": p.get("state"), "publishDate": p.get("publishDate"),
            "releaseURL": p.get("releaseURL"), "releaseId": p.get("releaseId"),
            "error": p.get("error"), "updatedAt": p.get("updatedAt"), "createdAt": p.get("createdAt"),
            "integration": (p.get("integration") or {}).get("id"),
            "settings": p.get("settings"), "keys": sorted(p.keys()), "creationMethod": p.get("creationMethod"), "note": p.get("note"), "group": p.get("group"),
            "content": p.get("content") or "",
        })
    out = {"integrations": integ_safe, "posts": rows}
    with open(os.path.join(OUT, "probe.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print("probe:", json.dumps(out, ensure_ascii=False)[:3000], flush=True)


def mode_status():
    """Flip post state via PUT /posts/{id}/status (draft <-> schedule).
    Keeps date, content and media; no recreate, no create-quota use."""
    plan = json.load(open(os.path.join(HERE, "status_plan.json"), encoding="utf-8"))
    status = plan.get("status", "schedule")
    results = []
    for pid in plan["ids"]:
        if DRY:
            results.append({"post_id": pid, "result": "would set " + status})
            continue
        st, res = api(f"/posts/{pid}/status", method="PUT", body={"status": status})
        print("STATUS", pid, status, st, str(res)[:160], flush=True)
        results.append({"post_id": pid, "status": status, "http": st, "resp": str(res)[:160]})
        time.sleep(0.3)
    with open(os.path.join(OUT, "status-result.json"), "w", encoding="utf-8") as f:
        json.dump({"dry_run": DRY, "status": status, "results": results}, f, ensure_ascii=False, indent=1)
    print("status summary:", json.dumps(results, ensure_ascii=False)[:600], flush=True)



def mode_text():
    """Create media-free (text-only) posts from text_plan.json: {integ, settings, posts:[{id, slot, content}]}.
    For accounts whose registered form is text, where attaching media would break the form."""
    plan = json.load(open(os.path.join(HERE, "text_plan.json"), encoding="utf-8"))
    results = []
    for item in plan["posts"]:
        dt = datetime.datetime.strptime(item["slot"], "%Y-%m-%d %H:%M").replace(tzinfo=JST)
        body = {
            "type": "schedule",
            "date": dt.astimezone(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z"),
            "shortLink": False,
            "tags": [],
            "posts": [{
                "integration": {"id": plan["integ"]},
                "value": [{"content": item["content"], "image": []}],
                "settings": plan["settings"],
            }],
        }
        if DRY:
            print("WOULD POST", item["id"], item["slot"], flush=True)
            results.append({"id": item["id"], "slot": item["slot"], "result": "would post"})
            continue
        st, res = api("/posts", method="POST", body=body)
        print("TEXT", item["id"], item["slot"], st, str(res)[:200], flush=True)
        results.append({"id": item["id"], "slot": item["slot"], "status": st, "resp": str(res)[:200]})
        time.sleep(1)
    with open(os.path.join(OUT, "text-result.json"), "w", encoding="utf-8") as f:
        json.dump({"dry_run": DRY, "results": results}, f, ensure_ascii=False, indent=1)
    print("text summary:", json.dumps(results, ensure_ascii=False)[:600], flush=True)



def mode_media():
    """Read-only: dump the attachments (path, type) of the given post ids, so a human or agent can look at the actual media."""
    plan = json.load(open(os.path.join(HERE, "media_plan.json"), encoding="utf-8"))
    want = set(plan["ids"])
    posts = {p["id"]: p for p in all_posts(days_back=2, days_fwd=30)}
    out = []
    for pid in plan["ids"]:
        p = posts.get(pid)
        if not p:
            out.append({"id": pid, "result": "missing"})
            continue
        atts = p.get("attachments") or []
        out.append({"id": pid, "state": p.get("state"), "publishDate": p.get("publishDate"),
                    "integration": (p.get("integration") or {}).get("id"),
                    "content": (p.get("content") or "")[:400],
                    "attachments": [{"path": a.get("path"), "type": a.get("type")} for a in atts]})
    with open(os.path.join(OUT, "media.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print("media dump:", json.dumps(out, ensure_ascii=False)[:2000], flush=True)


if __name__ == "__main__":
    print("mode", MODE, "dry_run", DRY, flush=True)
    if MODE == "canon":
        mode_canon()
    elif MODE == "cleanup":
        mode_cleanup()
    elif MODE == "exp":
        mode_exp()
    elif MODE == "promote":
        mode_promote()
    elif MODE == "dedupe":
        mode_dedupe()
    elif MODE == "probe":
        mode_probe()
    elif MODE == "status":
        mode_status()
    elif MODE == "text":
        mode_text()
    elif MODE == "media":
        mode_media()
    else:
        raise SystemExit(f"unknown mode {MODE}")
