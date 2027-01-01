import json
import subprocess
from datetime import datetime, timedelta, timezone
import tempfile
import textwrap
import unittest
from pathlib import Path

WORKFLOW = Path(__file__).resolve().parents[1] / ".github/workflows/loop-observability-watchdog.yml"
CAPACITY = ("team/health/WORKER-CAPACITY.md", "team/health/worker-capacity.json")
BOARD = ("team/TEAM-BOARD.md", "team/team-board.json")


class WatchdogTest(unittest.TestCase):
    def check_run(self, fail=None, race=False, observation="recent"):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            remote, ops = root / "remote", root / "ops"

            def git(*args):
                subprocess.run(["git", "-C", remote, *args], check=True, capture_output=True)

            remote.mkdir()
            git("init", "-b", "main")
            git("config", "user.email", "test@example.org")
            git("config", "user.name", "test")
            for path in CAPACITY + BOARD:
                (remote / path).parent.mkdir(parents=True, exist_ok=True)
                (remote / path).write_text("old")
            for script, paths in [
                ("team/observability/scripts/check_all_loops.py", ("team/LIVE-BOARD.md",)),
                ("team/scripts/worker_capacity.py", CAPACITY),
                ("scripts/build_team_board.py", BOARD),
            ]:
                target = remote / script
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text(
                    "import sys, pathlib\n"
                    "print('PRIVATE', file=sys.stderr)\nprint('PRIVATE')\n"
                    "base = pathlib.Path('ops' if sys.argv[0].startswith('ops/') else '.')\n"
                    "with (base / 'calls').open('a') as f: print(*sys.argv, file=f)\n"
                    f"for path in {paths!r}:\n"
                    "    (base / path).write_text('new')\n"
                    f"    if {paths == fail}: sys.exit(1)\n"
                )
            state = remote / "team/state/watch.json"
            state.parent.mkdir(parents=True)
            now = datetime.now(timezone(timedelta(hours=9)))
            age = {"stale": 30, "future": -10}.get(observation, 26)
            stamp = (now - timedelta(minutes=age)).strftime("%Y-%m-%d %H:%M:%S JST")
            record = {"at": stamp, "status": {} if observation == "empty" else {"PRIVATE": "DEAD"}}
            history = [] if observation == "unsupported" else [stamp]
            if observation != "missing":
                state.write_text(json.dumps({"agents": record, "ran_agents": history}))
            git("add", ".")
            git("commit", "-m", "seed")
            git("config", "receive.denyCurrentBranch", "updateInstead")
            git("clone", ".", str(ops))
            steps = WORKFLOW.read_text().split("      - name: ")[2:]
            for step in steps:
                if step.startswith("Verify the committed observation") and observation == "local-only":
                    state.unlink()
                    git("commit", "-am", "remote observation no longer available")
                if race and step.startswith("Commit report"):
                    (remote / BOARD[0]).write_text("concurrent")
                    git("commit", "-am", "concurrent")
                shell = textwrap.dedent(step.split("run: |\n")[1])
                result = subprocess.run(["bash", "-ec", shell], capture_output=True,
                                        cwd=ops if "working-directory: ops" in step else root)
                if step == steps[-1] and observation != "recent":
                    self.assertNotEqual(result.returncode, 0)
                else:
                    self.assertEqual(result.returncode, 0, result.stderr)
                self.assertNotIn(b"PRIVATE", result.stdout + result.stderr)
            self.assertEqual((ops / "calls").read_text().splitlines(), [
                "ops/team/observability/scripts/check_all_loops.py --write --repair-board",
                "team/scripts/worker_capacity.py --write",
                "scripts/build_team_board.py",
            ])
            self.assertEqual((remote / "team/LIVE-BOARD.md").read_text(), "new")
            for path in CAPACITY:
                self.assertEqual((remote / path).read_text(), "old" if fail == CAPACITY else "new")
            for path in BOARD:
                expected = "old" if race or fail == BOARD else "new"
                if race and path == BOARD[0]:
                    expected = "concurrent"
                self.assertEqual((remote / path).read_text(), expected)

    def test_refresh(self):
        self.check_run()

    def test_missing_observation_fails_after_preserving_reports(self):
        for case in ("missing", "empty", "unsupported", "stale", "future", "local-only"):
            with self.subTest(case=case):
                self.check_run(observation=case)

    def test_partial_write(self):
        for pair in (CAPACITY, BOARD):
            with self.subTest(pair=pair):
                self.check_run(fail=pair)

    def test_concurrent_board(self):
        self.check_run(race=True)
