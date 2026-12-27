"""main の配信コミットに対応する版だけを公開する。"""
import json
import re
import subprocess
import sys
import time


def run(*args):
    return subprocess.check_output(args, text=True).strip()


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


def deployed(sha):
    for _ in range(30):
        try:
            html = run("curl", "-fsS", "--max-time", "10", "https://opentore.vercel.app/")
            asset = re.search(r'src="(/assets/index-[\w-]+\.js)"', html)
            if asset and sha in run("curl", "-fsS", "--max-time", "10",
                                    "https://opentore.vercel.app" + asset[1]):
                return
        except subprocess.CalledProcessError:
            pass
        time.sleep(10)
    raise RuntimeError("本番 JS と対象 SHA が一致しません")


def publish(repo, sha, tag, notes):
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
    deployed(sha)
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
    if result and mode == "publish":
        publish(repo, sha, *result)
    else:
        print("changed=true" if result else "changed=false")
