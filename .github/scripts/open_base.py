"""Find the exact successful full-site export that can accept this /open overlay."""

import json
import os
import re
import subprocess
import sys


def get(path):
    return json.loads(subprocess.check_output(["gh", "api", path], timeout=40))


def select(repo, target):
    root = f"repos/{repo}"
    runs = get(f"{root}/actions/workflows/netlify-deploy.yml/runs?branch=main&status=success&per_page=1")
    run, = runs["workflow_runs"]
    base = run["head_sha"]
    if not (
        run["status"] == "completed" and run["conclusion"] == "success"
        and run["event"] in {"push", "schedule", "workflow_dispatch"}
        and run["path"] == ".github/workflows/netlify-deploy.yml"
        and run["head_repository"]["full_name"] == repo and run["head_branch"] == "main"
        and run["run_attempt"] == 1 and re.fullmatch("[a-f0-9]{40}", base)
    ):
        return None

    # GitHub returns at most 300 files. An overlay cannot remove or rename old files.
    diff = get(f"{root}/compare/{base}...{target}")
    files = diff["files"]
    if not (
        diff["base_commit"]["sha"] == base and diff["behind_by"] == 0
        and diff["status"] in {"ahead", "identical"} and len(files) < 300
        and all(f["filename"].startswith("apps/landing/public/open/")
                and f["status"] in {"added", "modified"} for f in files)
    ):
        return None

    artifacts = get(f"{root}/actions/runs/{run['id']}/artifacts?name=site-out")
    site, = artifacts["artifacts"]
    owner = site["workflow_run"]
    if not (
        site["expired"] is False and site["name"] == "site-out"
        and owner["id"] == run["id"] and owner["head_sha"] == base
        and owner["head_branch"] == "main" and type(site["id"]) is int and site["id"] > 0
    ):
        return None
    print(f"Verified full run {run['id']} at {base}, site-out {site['id']}, overlay {target}", file=sys.stderr)
    return site["id"]


if __name__ == "__main__":
    print(select(os.environ["GITHUB_REPOSITORY"], os.environ["GITHUB_SHA"]) or "")
