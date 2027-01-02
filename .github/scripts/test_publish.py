import os
import re
import subprocess
import sys
import unittest
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock, patch
import publish as p

OLD, NEW, OTHER = "d1", "d2", "d3"
OLD_REV = "a" * 40


def row(key):
    return dict(id=key, site_id="site", state="ready", locked=False, published_at="now")


class LiveCheck(unittest.TestCase):
    def test_every_open_file_the_live_check_needs_is_in_this_build(self):
        """The live check restores the old site when a file is missing, so find that out before the merge."""
        root = Path(__file__).resolve().parents[2]
        script = (root / ".github/scripts/verify-live-home.sh").read_text()
        public = root / "apps/landing/public"
        page = public / "open/index.html"
        dashboard = re.search(r"fetch (/open/\S*) dashboard\.html", script).group(1)
        dashboard = (public / dashboard.strip("/") / "index.html").read_text()
        for wanted in re.findall(r"grep -Fq \"([^\"]+)\" \"\$work/open\.html\"", script):
            self.assertIn(wanted, page.read_text())
        for asset in re.search(r"for asset in ([^;]+);", script).group(1).split():
            self.assertIn(f"/open/{asset}", dashboard)
            self.assertTrue((public / "open" / asset).exists(), asset)


class Design(unittest.TestCase):
    def test_ui_change_uses_astryx(self):
        """Every screen uses Astryx, Meta's design system: Daisuke134/anicca DESIGN.md."""
        if os.environ.get("GITHUB_ACTIONS") == "true" and os.environ.get("GITHUB_EVENT_NAME") != "pull_request":
            self.skipTest("checked on the pull request, never in the way of a deploy")
        root = Path(__file__).resolve().parents[2]
        done = subprocess.run([sys.executable, "design/astryx/gate.py"], cwd=root, capture_output=True, text=True)
        self.assertEqual(done.returncode, 0, f"\n{done.stdout}{done.stderr}")


class Ownership(unittest.TestCase):
    def setUp(self):
        self.client = p.Site("site", "test")
        self.client.api = Mock()
        self.client.api.return_value = {"id": "site", "published_deploy": row(OLD)}

    def test_reject_stale_job(self):
        with patch.object(
            p.subprocess, "check_output", return_value="b" * 40 + "\trefs/heads/main\n"
        ):
            with self.assertRaises(RuntimeError):
                p.require_head("a" * 40)

    def test_missing_wrong_or_locked(self):
        for data in [
            {},
            dict(site_id="foreign"),
            dict(locked=True),
            dict(state="error"),
            dict(published_at=None),
        ]:
            self.client.api.return_value["published_deploy"] = (
                (row(OLD) | data) if data else {}
            )
            with self.assertRaises(RuntimeError):
                self.client.current()

    def test_reject_preview_or_bad_receipt(self):
        for doc in [
            {},
            {"deploy_id": NEW, "site_id": "other"},
            {"site_id": "site", "deploy_id": "../foo"},
            {"site_id": "site", "deploy_id": NEW},
            {"site_id": "site", "deploy_id": OLD},
        ]:
            with self.assertRaises(RuntimeError):
                self.client.receipt(doc, OLD)

    def test_rollback_only_owned(self):
        for observed in [OTHER, OLD]:
            self.client.current = Mock(return_value=observed)
            with self.assertRaises(RuntimeError):
                self.client.rollback(NEW, OLD)
            self.client.api.assert_not_called()

    def test_confirm_restore(self):
        self.client.current = Mock(side_effect=[NEW, OLD])
        self.client.rollback(NEW, OLD)
        self.client.api.assert_called_once_with(
            "POST", "/sites/site/deploys/d1/restore"
        )

    def test_restore_missing_or_same(self):
        for previous in [None, NEW]:
            with self.assertRaises(RuntimeError):
                self.client.rollback(NEW, previous)
        self.client.api.assert_not_called()

    def test_no_upload_if_superseded_during_smoke(self):
        with (
            patch.object(p, "require_head", side_effect=[None, RuntimeError]),
            patch.object(p, "live_revision", return_value=OLD_REV),
            patch.object(p, "smoke", return_value=True),
            patch.object(p, "upload") as upload,
        ):
            with self.assertRaises(RuntimeError):
                p.release(self.client, "x", "now")
            upload.assert_not_called()

    @patch.object(p.time, "sleep", return_value=None)
    def test_healthy_and_failed(self, _sleep):
        for healthy, pre_good in [(True, True), (False, True), (False, False)]:
            with self.subTest(healthy=healthy, pre_good=pre_good):
                client = Mock()
                client.current.return_value = OLD
                client.receipt.return_value = NEW
                with (
                    patch.object(p, "require_head"),
                    patch.object(p, "live_revision", return_value=OLD_REV),
                    patch.object(p, "smoke", return_value=pre_good),
                    patch.object(p, "upload"),
                    patch.object(p, "verify", return_value=healthy),
                ):
                    if healthy:
                        p.release(client, "x", "now")
                    else:
                        with self.assertRaises(RuntimeError):
                            p.release(client, "x", "now")
                if healthy or not pre_good:
                    client.rollback.assert_not_called()
                else:
                    client.rollback.assert_called_once_with(NEW, OLD)

    def test_invalid_previous_revision_or_changed_deploy_stops_upload(self):
        for rev in [None, [], "a" * 39, OLD_REV + "\n", "g" * 40, OLD_REV]:
            with (
                self.subTest(rev=rev),
                patch.object(p, "require_head"),
                patch.object(p.urllib.request, "urlopen") as fetch,
                patch.object(p, "smoke", return_value=True) as smoke,
                patch.object(p, "upload") as upload,
            ):
                fetch.return_value = BytesIO(p.json.dumps({"revision": rev}).encode())
                self.client.current = Mock(side_effect=[OLD, OTHER])
                with self.assertRaises(RuntimeError):
                    p.release(self.client, "x", "now")
                if rev != OLD_REV:
                    smoke.assert_not_called()
                upload.assert_not_called()

    def test_pin_change_checks_previous_revision_only_before_upload_and_after_restore(self):
        self.client.current = Mock(side_effect=[OLD, OLD, NEW, NEW, OLD, OLD])
        with (
            patch.object(p, "require_head"),
            patch.object(p.time, "sleep"),
            patch.object(p.urllib.request, "urlopen") as fetch,
            patch.object(p.subprocess, "run") as run,
            patch.object(p, "upload", return_value=dict(site_id="site", deploy_id=NEW, url=p.LIVE)),
        ):
            fetch.side_effect = [
                BytesIO(p.json.dumps({"revision": OLD_REV}).encode()),
                BytesIO(b'{"updated_at":"now"}'),
            ]
            # Only the newly uploaded home fails its three checks.
            run.side_effect = lambda cmd, **kw: Mock(returncode=int(cmd[0] == "bash" and len(cmd) == 2))
            with self.assertRaisesRegex(RuntimeError, "Verified previous deploy restored"):
                p.release(self.client, "x", "now")
        self.assertEqual(fetch.call_args_list[0].args[0].full_url, p.LIVE + "/manager-release.json")
        args = [c.args[0][2:] for c in run.call_args_list if c.args[0][0] == "bash"]
        prior = ["--prior-revision", OLD_REV]
        self.assertEqual(args, [prior, [], [], [], prior])
        self.client.api.assert_called_once_with("POST", "/sites/site/deploys/d1/restore")

    def test_unknown_rollback_target_cannot_ship(self):
        with (
            patch.object(p, "require_head"),
            patch.object(p, "live_revision", return_value=OLD_REV),
            patch.object(p, "smoke", return_value=False),
            patch.object(p, "upload") as upload,
        ):
            with self.assertRaisesRegex(RuntimeError, "preflight"):
                p.release(self.client, "x", "now")
            upload.assert_not_called()

    def test_non_object_dashboard_snapshot_is_not_a_success(self):
        client = Mock()
        client.current.return_value = NEW
        with (
            patch.object(p.time, "sleep"),
            patch.object(p.urllib.request, "urlopen", side_effect=lambda *a, **kw: BytesIO(b"null")),
        ):
            self.assertFalse(p.verify(client, NEW, "now"))

    def test_equal_snapshot_on_preview_does_not_pass(self):
        client = Mock()
        client.current.return_value = OTHER
        with (
            patch.object(p.time, "sleep"),
            patch.object(p.urllib.request, "urlopen") as fetch,
        ):
            self.assertFalse(p.verify(client, NEW, "now"))
            fetch.assert_not_called()

    def test_production_cli_receipt(self):
        doc = dict(site_id="site", deploy_id=NEW, url="https://aniccaai.com")
        self.assertEqual(self.client.receipt(doc, OLD), NEW)

    def test_must_recheck_after_smoke(self):
        client = Mock()
        client.current.side_effect = [NEW, OTHER, OTHER, OTHER]
        with (
            patch.object(p.time, "sleep"),
            patch.object(p.urllib.request, "urlopen") as fetch,
            patch.object(p, "smoke", return_value=True),
        ):
            fetch.return_value.__enter__.return_value.read.return_value = (
                b'{"updated_at":"now"}'
            )
            self.assertFalse(p.verify(client, NEW, "now"))

    def test_netlify_serializes_unlocked_production_as_null(self):
        self.client.api.return_value["published_deploy"]["locked"] = None
        self.assertEqual(self.client.current(), OLD)

    def test_missing_or_nonboolean_lock_does_not_authorize_publish(self):
        current = self.client.api.return_value["published_deploy"]
        current.pop("locked")
        with self.assertRaises(RuntimeError):
            self.client.current()
        for invalid in (0, "false", [], {}):
            current["locked"] = invalid
            with self.assertRaises(RuntimeError):
                self.client.current()


class OpenDeployment(unittest.TestCase):
    def test_fast_path_uses_verified_base_and_the_production_publisher(self):
        workflow = (p.ROOT / ".github/workflows/open-fast-deploy.yml").read_text()
        self.assertNotIn("actions/artifacts?name=site-out", workflow)
        self.assertIn("python3 .github/scripts/open_base.py", workflow)
        self.assertIn("python3 .github/scripts/publish.py", workflow)
        self.assertNotIn("--prod --message", workflow)
        self.assertNotIn("rsync -a apps/landing/public/open/", workflow)
        self.assertIn("node-version: '22'", workflow)
        self.assertIn("gh workflow run netlify-deploy.yml", workflow)
        self.assertIn("github.ref == 'refs/heads/main'", workflow)

    def setUp(self):
        self.repo = "Daisuke134/anicca-products"
        self.run = dict(id=40, status="completed", conclusion="success", head_sha="a" * 40,
                        head_branch="main", head_repository={"full_name": self.repo},
                        event="push", path=".github/workflows/netlify-deploy.yml", run_attempt=1)
        self.diff = dict(base_commit={"sha": "a" * 40}, behind_by=0, status="ahead",
                         total_commits=1, commits=[dict(sha="b" * 40)],
                         files=[dict(filename="apps/landing/public/open/index.html", status="modified")])
        self.artifact = dict(id=70, name="site-out", expired=False,
                             workflow_run=dict(id=40, head_sha="a" * 40, head_branch="main"))

    def select(self, *, run=None, diff=None, artifact=None):
        import open_base
        replies = [{"workflow_runs": [self.run if run is None else run]},
                   self.diff if diff is None else diff,
                   {"artifacts": [self.artifact if artifact is None else artifact]}]
        with patch.object(open_base, "get", side_effect=replies) as get:
            result = open_base.select(self.repo, "b" * 40)
        return result, [args[0][0] for args in get.call_args_list]

    def test_select_from_one_successful_main_deploy(self):
        selected, paths = self.select()
        self.assertEqual(selected, (70, ["index.html"]))
        self.assertIn("netlify-deploy.yml/runs?branch=main&status=success", paths[0])
        self.assertIn("compare/" + "a" * 40 + "..." + "b" * 40, paths[1])
        self.assertIn("/actions/runs/40/artifacts", paths[2])

    def test_wrong_publication_or_ambiguous_input_never_selects_a_base(self):
        for change in [dict(conclusion="failure"), dict(event="pull_request"), dict(head_branch="dev"),
                       dict(run_attempt=2), dict(head_repository={"full_name": "other/fork"}),
                       dict(path=".github/workflows/other.yml"), dict(status="in_progress")]:
            with self.subTest(run=change):
                self.assertIsNone(self.select(run={**self.run, **change})[0])
        original = self.artifact["workflow_run"]
        for change in [dict(expired=True), dict(name="other"), dict(workflow_run={**original, "id": 41}),
                       dict(workflow_run={**original, "head_sha": "c" * 40})]:
            with self.subTest(artifact=change):
                self.assertIsNone(self.select(artifact={**self.artifact, **change})[0])

    def test_non_open_change_deletion_and_incomplete_comparisons_require_full_export(self):
        f = self.diff["files"][0]
        for change in [dict(behind_by=1), dict(status="diverged"), dict(files=self.diff["files"] * 300),
                       dict(files=[{**f, "filename": "apps/landing/public/opening.html"}]),
                       dict(files=[{**f, "status": "removed"}]), dict(files=[{**f, "status": "renamed"}])]:
            with self.subTest(change=str(change)[:60]):
                self.assertIsNone(self.select(diff={**self.diff, **change})[0])

    def test_generated_or_ambiguous_inputs_require_full_export(self):
        for name in ("data.json", "capafy.json", "token-survival.json/index.json",
                     "ontology-graph.json/index.html", "../index.html", "/index.html",
                     "team//index.html", ".hidden/page.html", "file.html\n", "bad\\path.js"):
            change = dict(filename="apps/landing/public/open/" + name, status="added")
            with self.subTest(name=name):
                self.assertIsNone(self.select(diff={**self.diff, "files": self.diff["files"] + [change]})[0])
        for change in (dict(files=[]), dict(total_commits=2), dict(commits=[dict(sha="c" * 40)])):
            with self.subTest(change=change):
                self.assertIsNone(self.select(diff={**self.diff, **change})[0])

    def test_overlay_preserves_full_build_outputs_and_unchanged_files(self):
        import open_base
        with TemporaryDirectory() as tmp:
            src, dst = Path(tmp).resolve() / "public/open", Path(tmp).resolve() / "out/open"
            src.mkdir(parents=True)
            dst.mkdir(parents=True)
            for name in ("token-survival.json", "ontology-graph.json"):
                (src / name).mkdir()
                (src / name / "index.json").write_text("source")
            for name in ("data.json", "capafy.json", "unchanged.html"):
                (src / name).write_text("stale")
            kept = ("token-survival.json", "ontology-graph.json", "data.json", "capafy.json", "unchanged.html")
            for name in kept:
                (dst / name).write_text("built")
            (src / "index.html").write_text("new")
            (dst / "index.html").write_text("old")
            (src / "team").mkdir()
            (src / "team/new.js").write_text("added")
            change = dict(filename="apps/landing/public/open/team/new.js", status="added")
            selected, _ = self.select(diff={**self.diff, "files": self.diff["files"] + [change]})
            self.assertEqual(selected, (70, ["index.html", "team/new.js"]))
            open_base.overlay(src, dst, selected[1])
            self.assertEqual((dst / "index.html").read_text(), "new")
            self.assertEqual((dst / "team/new.js").read_text(), "added")
            for name in kept:
                self.assertEqual((dst / name).read_text(), "built")

    def test_overlay_rejects_missing_inputs_and_symlinks_before_copy(self):
        import open_base
        with TemporaryDirectory() as tmp:
            src, dst = Path(tmp).resolve() / "src", Path(tmp).resolve() / "dst"
            src.mkdir()
            dst.mkdir()
            (src / "index.html").write_text("new")
            (dst / "index.html").write_text("old")
            (src / "linked.html").symlink_to(src / "index.html")
            (src / "team").mkdir()
            (src / "team/index.html").write_text("new")
            (dst / "team").symlink_to(src / "team")
            for name in ("missing.html", "linked.html", "team/index.html"):
                with self.subTest(name=name), self.assertRaises(ValueError):
                    open_base.overlay(src, dst, ["index.html", name])
                self.assertEqual((dst / "index.html").read_text(), "old")

    def test_prepare_requires_main_and_full_export_files(self):
        import open_base
        from zipfile import ZipFile

        def download(args, *, stdout, check):
            self.assertEqual(args[-1], f"repos/{self.repo}/actions/artifacts/70/zip")
            with ZipFile(stdout, "w") as archive:
                for name in files:
                    archive.writestr(name, "built")

        files = [".well-known/ai.txt", "open/index.html", "open/token-survival.json",
                 "open/ontology-graph.json", "open/data.json", "open/capafy.json"]
        env = dict(GITHUB_REF="refs/heads/other", GITHUB_REPOSITORY=self.repo, GITHUB_SHA="b" * 40)
        with patch.dict(os.environ, env), patch.object(open_base, "select", return_value=(70, ["index.html"])) as select, \
                patch.object(open_base.subprocess, "run", side_effect=download):
            self.assertFalse(open_base.prepare())
            select.assert_not_called()
            os.environ["GITHUB_REF"] = "refs/heads/main"
            for complete in (True, False):
                with TemporaryDirectory() as tmp:
                    root = Path(tmp).resolve()
                    (root / "public/open").mkdir(parents=True)
                    (root / "public/open/index.html").write_text("new")
                    if not complete:
                        files.remove("open/token-survival.json")
                    self.assertEqual(open_base.prepare(root), complete)
                    if complete:
                        self.assertEqual((root / "out/open/index.html").read_text(), "new")
                        self.assertEqual((root / "out/open/token-survival.json").read_text(), "built")
