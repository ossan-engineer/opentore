"""本番ドメインに割り当てられた GitHub 由来の配信だけを確認する。"""
import http.client
import json
import os
import re
import sys
import time
from urllib.parse import urlencode

PROJECT = "prj_W7wG87W2WuSG9Sg07NN8bZx2iEJq"
REPOSITORY_ID = 1512682184
DOMAIN = "opentore.vercel.app"


def request(path, token):
    # 認証情報を引数やログに出さず、別ホストへのリダイレクトにも追従しない。
    team = os.environ.get("VERCEL_ORG_ID")
    if team:
        path += ("&" if "?" in path else "?") + urlencode({"teamId": team})
    connection = http.client.HTTPSConnection("api.vercel.com", timeout=5)
    try:
        connection.request("GET", path, headers={"Authorization": f"Bearer {token}"})
        response = connection.getresponse()
        if response.status != 200:
            print(f"Vercel API HTTP {response.status}", file=sys.stderr)
            raise OSError
        data = json.load(response)
        if not isinstance(data, dict):
            raise ValueError("不正な応答")
        return data
    finally:
        connection.close()


def matches_source(deployment, sha):
    source = deployment.get("gitSource")
    return (
        deployment.get("projectId") == PROJECT
        and deployment.get("target") == "production"
        and deployment.get("readyState") == "READY"
        and isinstance(source, dict)
        and source.get("type") == "github"
        and source.get("repoId") == REPOSITORY_ID
        and source.get("ref") == "main"
        and source.get("sha") == sha
    )


def assigned_to_production(detail, sha):
    aliases = detail.get("alias")
    assigned = detail.get("aliasAssignedAt")
    return (
        matches_source(detail, sha)
        and detail.get("aliasAssigned") is True
        and type(assigned) is int and assigned > 0
        and isinstance(aliases, list) and DOMAIN in aliases
        and detail.get("aliasError") is None
    )


def confirmed(sha, token):
    if not token or not re.fullmatch(r"[0-9a-f]{40}", sha):
        return False
    params = {"projectId": PROJECT, "target": "production", "state": "READY",
              "meta-githubCommitSha": sha, "limit": 100}
    # 同じ SHA の再デプロイをたどる。API 障害時も本番 JS の監視時間を確保する。
    deadline = time.monotonic() + 12
    try:
        while time.monotonic() < deadline:
            page = request("/v7/deployments?" + urlencode(params), token)
            for candidate in page.get("deployments", []):
                if time.monotonic() >= deadline:
                    return False
                if not isinstance(candidate, dict) or not matches_source(candidate, sha):
                    continue
                uid = candidate.get("uid")
                if not isinstance(uid, str) or not re.fullmatch(r"dpl_[A-Za-z0-9]+", uid):
                    continue
                detail = request(f"/v13/deployments/{uid}", token)
                if detail.get("id") == uid and assigned_to_production(detail, sha):
                    print(f"Vercel の本番配信履歴で確認 {uid} {sha}", file=sys.stderr)
                    return True
            pagination = page.get("pagination")
            cursor = pagination.get("next") if isinstance(pagination, dict) else None
            if type(cursor) is not int or cursor <= 0 or ("until" in params and cursor >= params["until"]):
                break
            params["until"] = cursor
    except (OSError, http.client.HTTPException, ValueError, TypeError):
        print("Vercel の配信履歴を取得できませんでした", file=sys.stderr)
    return False


if __name__ == "__main__":
    if not confirmed(sys.argv[1], os.environ.get("VERCEL_TOKEN")):
        sys.exit("指定した SHA の本番配信履歴を確認できません")
