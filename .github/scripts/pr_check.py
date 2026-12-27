import json
import os
import re


def warnings(pr):
    if not re.match(r"^[a-z]+(?:\([a-z0-9./_-]+\))?!?: \S", pr["title"]):
        yield "PR タイトルは fix: 説明 のように英語の種別で始めてください。"
    body = re.sub(r"<!--.*?-->", "", pr.get("body") or "", flags=re.S)
    if not re.search(r"\b(?:Closes|Refs)\s+#[1-9]\d*\b", body, re.I):
        yield "関連 Issue がある場合は Closes #番号 または Refs #番号 を記載してください。"


if __name__ == "__main__":
    with open(os.environ["GITHUB_EVENT_PATH"], encoding="utf-8") as event:
        for message in warnings(json.load(event)["pull_request"]):
            print(f"::warning::{message}")
