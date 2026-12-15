"""Publish only the checked-out main build. Never promote a deploy by list position."""

import json
import os
from pathlib import Path
import re
import subprocess
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[2]
LANDING = ROOT / "apps/landing"
LIVE = "https://aniccaai.com"


def check(ok, message):
    if not ok:
        raise RuntimeError(message)


def require_head(sha):
    result = subprocess.check_output(
        ["git", "ls-remote", "--exit-code", "origin", "refs/heads/main"],
        cwd=ROOT,
        text=True,
        timeout=30,
    )
    check(
        bool(re.fullmatch("[0-9a-f]{40}", sha))
        and result.split() == [sha, "refs/heads/main"],
        "Superseded production build",
    )


def valid_id(value):
    return isinstance(value, str) and bool(re.fullmatch("[A-Za-z0-9-]+", value))


class Site:
    def __init__(self, site, token):
        check(valid_id(site) and token, "Missing Netlify configuration")
        self.site, self.token = site, token

    def api(self, method, path):
        request = urllib.request.Request(
            "https://api.netlify.com/api/v1" + path,
            method=method,
            headers={"Authorization": "Bearer " + self.token},
        )
        with urllib.request.urlopen(request, timeout=30) as result:
            return json.loads(result.read() or b"null")

    def current(self):
        doc = self.api("GET", f"/sites/{self.site}")
        deploy = doc.get("published_deploy") or {}
        check(
            doc.get("id") == self.site
            and deploy.get("site_id") == self.site
            and valid_id(deploy.get("id"))
            and deploy.get("state") == "ready"
            and deploy.get("published_at")
            # The live site and deploy endpoints both serialize unlocked as null.
            # Never accept an omitted key, a truthy lock or a coercible value.
            and "locked" in deploy
            and (deploy["locked"] is None or deploy["locked"] is False),
            "Cannot verify an unlocked production deploy",
        )
        return deploy["id"]

    def receipt(self, doc, prior):
        check(
            doc.get("site_id") == self.site
            and valid_id(doc.get("deploy_id"))
            and doc.get("deploy_id") != prior
            and doc.get("url"),
            "Missing unique production deploy receipt",
        )
        return doc["deploy_id"]

    def rollback(self, own, prior):
        check(
            valid_id(prior) and prior != own and self.current() == own,
            "Refusing rollback without the current and previous verified IDs",
        )
        self.api("POST", f"/sites/{self.site}/deploys/{prior}/restore")
        check(self.current() == prior, "Rollback did not restore the previous ID")


def live_revision():
    req = urllib.request.Request(
        LIVE + "/manager-release.json", headers={"Cache-Control": "no-cache"}
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.load(resp)
    revision = data.get("revision") if isinstance(data, dict) else None
    check(
        isinstance(revision, str) and re.fullmatch("[0-9a-f]{40}", revision),
        "Invalid previous marketing revision",
    )
    return revision


def smoke(*, prior_revision=None):
    home = ["bash", ".github/scripts/verify-live-home.sh"]
    if prior_revision is not None:
        home.extend(["--prior-revision", prior_revision])
    try:
        for cmd in (
            ["node", "apps/landing/scripts/money-path-smoke.mjs", LIVE],
            home,
        ):
            if subprocess.run(cmd, cwd=ROOT, timeout=180, check=False).returncode:
                return False
        return True
    except subprocess.TimeoutExpired:
        return False


def upload(site, sha):
    return json.loads(
        subprocess.check_output(
            [
                "./scripts/netlify-cli/node_modules/.bin/netlify",
                "deploy",
                "--site",
                site,
                "--dir=out",
                "--functions=netlify/functions",
                "--prod",
                "--no-build",
                "--json",
                "--message",
                f"Deploy from GHA prod - {sha}",
            ],
            cwd=LANDING,
        )
    )


def verify(client, own, stamp):
    # Allow CDN propagation. Treat ownership errors as fatal, never as authorization to restore.
    for attempt in range(12):
        time.sleep(15)
        if client.current() != own:
            print("Waiting for this exact deployment", flush=True)
            continue
        try:
            req = urllib.request.Request(
                LIVE + "/open/data.json", headers={"Cache-Control": "no-cache"}
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                if json.load(resp).get("updated_at") != stamp:
                    continue
        except (OSError, ValueError):
            continue
        for retry in range(3):
            if retry:
                time.sleep(20)
            if smoke() and client.current() == own:
                return True
        return False
    return False


def release(client, sha, stamp):
    check(stamp, "Missing Open snapshot timestamp")
    require_head(sha)
    prior = client.current()
    # A pin bump must not disqualify the currently healthy rollback target.
    prior_revision = live_revision()
    healthy = smoke(prior_revision=prior_revision)
    check(client.current() == prior, "Production changed during the preflight")
    require_head(sha)
    own = client.receipt(upload(client.site, sha), prior)
    print("Production receipt", own, flush=True)
    if verify(client, own, stamp):
        print("Verified published build", own)
        return
    if healthy:
        client.rollback(own, prior)
        time.sleep(20)
        check(
            smoke(prior_revision=prior_revision) and client.current() == prior,
            "Restored site failed verification",
        )
        raise RuntimeError("Publication failed. Verified previous deploy restored.")
    raise RuntimeError("Publication failed. No verified rollback target.")


if __name__ == "__main__":
    check(os.environ["GITHUB_REF"] == "refs/heads/main", "Production requires main")
    release(
        Site(os.environ["NETLIFY_SITE_ID"], os.environ["NETLIFY_AUTH_TOKEN"]),
        os.environ["GITHUB_SHA"],
        json.loads((LANDING / "out/open/data.json").read_text())["updated_at"],
    )
