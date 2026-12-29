import io
import json
import subprocess
import unittest
from unittest.mock import patch

from release import deployed, observe, plan, previously_observed, publish


class ReleaseTest(unittest.TestCase):
    def test_plan(self):
        self.assertIsNone(plan("0.4.1", "0.4.1", "", "a/b"))
        changes = "## 未リリース\n## 0.4.1\n[文書](README.md)\n## 0.4.0\n旧版"
        self.assertEqual(plan("0.4.0", "0.4.1", changes, "a/b"),
                         ("v0.4.1", "[文書](https://github.com/a/b/blob/v0.4.1/README.md)"))
        for bad in ("0.3.0", "0.4.2", "0.4.1-beta"):
            with self.assertRaises(ValueError):
                plan("0.4.0", bad, changes, "a/b")

    @patch("release.deployed")
    @patch("release.run")
    def test_retry(self, run, deployed):
        args = ("a/b", "abc", "v1.0.0", "本文")
        run.return_value = "other\trefs/tags/v1.0.0^{}"
        with self.assertRaises(RuntimeError):
            publish(*args)
        deployed.assert_not_called()
        run.side_effect = [""]
        deployed.side_effect = RuntimeError("別の配信")
        with self.assertRaises(RuntimeError):
            publish(*args)
        deployed.side_effect = None
        run.side_effect = ["", "tag-object", "ok", "url"]
        publish(*args)
        self.assertIn("object=abc", run.call_args_list[-3].args)
        self.assertIn("sha=tag-object", run.call_args_list[-2].args)
        ref = "abc\trefs/tags/v1.0.0^{}"
        run.side_effect = [ref, "", "url"]
        publish(*args)
        self.assertEqual(run.call_args.args[:3], ("gh", "release", "create"))
        run.side_effect = [ref, "v1.0.0", '{"isDraft":false,"isPrerelease":false,"body":"本文"}']
        publish(*args)
        self.assertEqual(run.call_args.args[:3], ("gh", "release", "view"))

    @patch("release.run")
    def test_publish_after_next_deployment(self, run):
        sha = "a" * 40
        html = '<script src="/assets/index-12345678.js"></script>'
        run.side_effect = [html, f"const revision=`{sha}`"]
        with patch("sys.stdout", new_callable=io.StringIO) as output:
            observe("a/b", sha, 42, 1)
        self.assertEqual(output.getvalue(), f"sha={sha}\n")
        self.assertEqual(run.call_args.args[-1], "https://opentore.vercel.app/assets/index-12345678.js")

        # 後続版が配信済みでも、本番を再取得せず確認済みコミットにタグを付ける。
        run.side_effect = ["", "tag-object", "ok", "url"]
        publish("a/b", sha, "v1.0.0", "本文", deployed_sha=sha)
        self.assertIn("object=" + sha, run.call_args_list[-3].args)
        self.assertEqual(run.call_args.args[:3], ("gh", "release", "create"))

    @patch("release.run")
    def test_missing_or_wrong_evidence(self, run):
        for proof in ("", "b" * 40):
            run.side_effect = [""]
            with self.assertRaises(RuntimeError):
                publish("a/b", "a" * 40, "v1.0.0", "本文", deployed_sha=proof)

    @patch("release.time.sleep")
    @patch("release.run")
    def test_unconfirmed_production(self, run, sleep):
        sha = "a" * 40
        html = '<script src="/assets/index-12345678.js"></script>'
        run.side_effect = [html, f'const revision="{sha}b"'] * 40
        with self.assertRaises(RuntimeError):
            deployed(sha)
        run.side_effect = [subprocess.CalledProcessError(1, "curl"), html, f'const revision="{sha}"']
        deployed(sha)

    @patch("release.run")
    def test_history_is_limited_to_successful_production_in_same_run(self, run):
        sha = "a" * 40
        step = {"name": "本番 JS の SHA を確認", "conclusion": "success"}
        job = {"name": "本番配信の確認", "head_sha": sha, "head_branch": "main",
               "run_id": 42, "run_attempt": 1, "conclusion": "success", "steps": [step]}
        for change in ({"head_sha": "b" * 40}, {"run_id": 41}, {"run_attempt": 2},
                       {"head_branch": "preview"}, {"name": "品質チェック"},
                       {"conclusion": "failure"}, {"steps": []},
                       {"steps": [{**step, "conclusion": "skipped"}]}):
            with self.subTest(change=change):
                run.return_value = json.dumps([{"jobs": [{**job, **change}]}])
                self.assertFalse(previously_observed("a/b", sha, 42, 2))
        run.return_value = json.dumps([{"jobs": []}, {"jobs": [job]}])
        with patch("release.deployed") as live:
            observe("a/b", sha, 42, 2)
            live.assert_not_called()
        run.side_effect = subprocess.CalledProcessError(1, "gh")
        with patch("release.deployed") as live:
            observe("a/b", sha, 42, 2)
            live.assert_called_once_with(sha)
