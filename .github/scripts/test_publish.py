import os
import re
import subprocess
import sys
import unittest
from io import BytesIO
from pathlib import Path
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
