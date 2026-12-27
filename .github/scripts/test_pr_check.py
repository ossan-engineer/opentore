import unittest

from pr_check import warnings


class PrCheckTest(unittest.TestCase):
    def test_valid(self):
        for link in ("Closes #12", "Refs #3"):
            self.assertEqual(list(warnings({"title": "fix(db): 復元する", "body": link})), [])

    def test_missing(self):
        self.assertEqual(len(list(warnings({"title": "修正", "body": None}))), 2)

    def test_optional_issue_only_warns(self):
        pr = {"title": "chore(deps): 更新", "body": "<!-- Refs #1 -->"}
        self.assertEqual(len(list(warnings(pr))), 1)
