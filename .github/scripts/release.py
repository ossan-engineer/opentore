"""main の配信コミットに対応する版だけを公開する。"""
import json
import os
import re
import subprocess
import sys
import time

import vercel_history


def run(*args):
    # 短期トークンは Vercel API だけで使う。
    env = {k: v for k, v in os.environ.items()
           if k not in ("VERCEL_TOKEN", "ACTIONS_ID_TOKEN_REQUEST_TOKEN")}
    return subprocess.check_output(args, text=True, env=env).strip()


def version(value):
    if not re.fullmatch(r"(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}", value):
        raise ValueError(value)
    return tuple(map(int, value.split(".")))


def plan(before, current, changes, repo):
    if version(current) < version(before):
        raise ValueError("バージョンが下がっています")
    if current == before:
        return None
    tag = "v" + current
    sections = re.split(r"^## (.+)$", changes, flags=re.M)
    if sections[1:4:2] != ["未リリース", current] or sections[1::2].count(current) != 1:
        raise ValueError("未リリース直下に対象版の見出しが必要です")
    notes = sections[4].strip()
    if not notes:
        raise ValueError("変更履歴が空です")
    return tag, re.sub(r"\]\((?![a-zA-Z]+:|#|/)(?:\./)?", f"](https://github.com/{repo}/blob/{tag}/", notes)


def previously_observed(repo, sha, run_id, attempt):
    if attempt <= 1:
        return False
    # 同じ main 実行の過去の試行に限定する。版据え置きで省略されたステップは証拠にならない。
    path = f"repos/{repo}/actions/runs/{run_id}/jobs?filter=all&per_page=100"
    try:
        pages = json.loads(run("gh", "api", "--paginate", "--slurp", path))
    except (subprocess.CalledProcessError, json.JSONDecodeError):
        print("履歴を取得できないため本番を直接確認します", file=sys.stderr)
        return False
    return any(
        job.get("run_id") == run_id and job.get("head_branch") == "main"
        and job.get("head_sha") == sha and job.get("name") == "本番配信の確認"
        and job.get("run_attempt") in range(1, attempt)
        and job.get("conclusion") == "success"
        and any(step.get("name") == "本番配信の SHA を確認" and step.get("conclusion") == "success"
                for step in job.get("steps", []))
        for page in pages for job in page["jobs"]
    )


def deployed(sha):
    token = os.environ.get("VERCEL_TOKEN")
    for index in range(40):
        try:
            html = run("curl", "-fsS", "--max-time", "7", "https://opentore.vercel.app/")
            asset = re.search(r'src="(/assets/index-[\w-]+\.js)"', html)
            if asset:
                script = run("curl", "-fsS", "--max-time", "7",
                             "https://opentore.vercel.app" + asset[1])
                if any(f"{quote}{sha}{quote}" in script for quote in ('"', "'", '`')):
                    print(f"本番 JS で配信を確認 {sha}", file=sys.stderr)
                    return
        except subprocess.CalledProcessError:
            pass
        if index in (3, 19, 39) and vercel_history.confirmed(sha, token):
            return
        # 配信直後の短い切り替わりも拾えるよう、最初の1分は間隔を短くする。
        if index < 39:
            time.sleep(3 if index < 20 else 10)
    raise RuntimeError("対象 SHA の本番配信を確認できません")


def observe(repo, sha, run_id, attempt):
    if previously_observed(repo, sha, run_id, attempt):
        print(f"過去の試行で本番配信を確認済み {sha}", file=sys.stderr)
    else:
        deployed(sha)
    print(f"sha={sha}")


def publish(repo, sha, tag, notes, deployed_sha=None):
    base = f"repos/{repo}"
    ref = f"refs/tags/{tag}"
    refs = run("git", "ls-remote", "origin", ref, ref + "^{}")
    if refs and f"{sha}\t{ref}^{{}}" not in refs.splitlines():
        raise RuntimeError("既存タグの形式または SHA が異なります")
    if refs:
        # API エラーを未公開と誤認しない。下書きも含めて照合する。
        releases = run("gh", "api", "--paginate", base + "/releases?per_page=100",
                       "--jq", ".[] | .tag_name").splitlines()
        if tag in releases:
            release = json.loads(run("gh", "release", "view", tag, "--repo", repo,
                                     "--json", "isDraft,isPrerelease,body"))
            if release["isDraft"] or release["isPrerelease"] or release["body"].replace("\r\n", "\n").strip() != notes:
                raise RuntimeError("既存リリースを確認してください")
            print(tag, "公開済み")
            return
    if deployed_sha is None:
        deployed(sha)
    elif deployed_sha != sha:
        raise RuntimeError("本番配信の確認結果が対象 SHA と一致しません")
    title = "OpenTore " + tag
    if not refs:
        obj = run("gh", "api", base + "/git/tags", "-f", "tag=" + tag,
                  "-f", "message=" + title, "-f", "object=" + sha, "-f", "type=commit", "--jq", ".sha")
        run("gh", "api", base + "/git/refs", "-f", "ref=" + ref, "-f", "sha=" + obj)
    print(run("gh", "release", "create", tag, "--repo", repo, "--verify-tag",
              "--title", title, "--notes", notes))


if __name__ == "__main__":
    mode, repo = sys.argv[1:]
    sha = run("git", "rev-parse", "HEAD")

    def read(ref, path):
        return run("git", "show", ref + ":" + path)

    previous = json.loads(read("HEAD^", "package.json"))["version"]
    current = json.loads(read("HEAD", "package.json"))["version"]
    result = plan(previous, current, read("HEAD", "CHANGELOG.md"), repo)
    if result and mode == "observe":
        observe(repo, sha, int(os.environ["GITHUB_RUN_ID"]), int(os.environ["GITHUB_RUN_ATTEMPT"]))
    elif result and mode == "publish":
        publish(repo, sha, *result, deployed_sha=os.environ.get("DEPLOYED_SHA"))
    else:
        print("changed=true" if result else "changed=false")
