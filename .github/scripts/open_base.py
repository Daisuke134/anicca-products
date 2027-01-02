"""Find the exact successful full-site export that can accept this /open overlay."""

import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryFile
from zipfile import ZipFile


STATIC = re.compile(r"(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-][a-zA-Z0-9._-]*\.(?:html|css|js)")


def get(path):
    return json.loads(subprocess.check_output(["gh", "api", path], timeout=40))


def select(repo, target):
    if not re.fullmatch("[a-f0-9]{40}", target):
        return None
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
    commits = diff["commits"]
    prefix = "apps/landing/public/open/"
    if not (
        diff["base_commit"]["sha"] == base and diff["behind_by"] == 0
        and diff["status"] == "ahead" and 0 < len(files) < 300
        and commits and len(commits) == diff["total_commits"] and commits[-1]["sha"] == target
        and all(f["filename"].startswith(prefix) and STATIC.fullmatch(f["filename"][len(prefix):])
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
    return site["id"], [f["filename"][len(prefix):] for f in files]


def overlay(source, output, names):
    # Validate the entire overlay before replacing any exported file.
    for name in names:
        src, dst = source / name, output / name
        if (not STATIC.fullmatch(name) or not src.is_file()
                or (dst.exists() and not dst.is_file())
                or any(p.is_symlink() for path in (src, dst) for p in (path, *path.parents))):
            raise ValueError("Unsafe or missing static file")
    for name in names:
        (output / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source / name, output / name)


def prepare(landing=Path("apps/landing")):
    if os.environ.get("GITHUB_REF") != "refs/heads/main":
        return False
    repo = os.environ["GITHUB_REPOSITORY"]
    selected = select(repo, os.environ["GITHUB_SHA"])
    if not selected:
        return False
    artifact, names = selected
    output = landing / "out"
    if output.exists() or any(p.is_symlink() for p in (output, *output.parents)):
        return False
    with TemporaryFile() as archive:
        subprocess.run(["gh", "api", f"repos/{repo}/actions/artifacts/{artifact}/zip"],
                       stdout=archive, check=True)
        archive.seek(0)
        with ZipFile(archive) as site:
            site.extractall(output)
    required = (".well-known/ai.txt", "open/index.html", "open/token-survival.json",
                "open/ontology-graph.json", "open/data.json", "open/capafy.json")
    if not all((output / name).is_file() for name in required):
        return False
    overlay(landing / "public/open", output / "open", names)
    return True


if __name__ == "__main__":
    sys.exit(0 if prepare() else 1)
