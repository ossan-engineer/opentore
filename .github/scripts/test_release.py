import unittest
from unittest.mock import patch

from release import plan, publish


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
