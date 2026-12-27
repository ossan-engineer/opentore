# Vercel への配信

## Git 連携

Vercel の New Project で GitHub の `ossan-engineer/opentore` をインポートします。GitHub App のアクセス対象はこのリポジトリだけで足ります。既存のプロジェクトがある場合は同じものを使用します。

| 設定              | 値                                      |
| ----------------- | --------------------------------------- |
| Root Directory    | リポジトリのルート                      |
| Production Branch | production                              |
| Node.js           | 24.x                                    |
| Framework Preset  | Vite                                    |
| Install Command   | corepack pnpm install --frozen-lockfile |
| Build Command     | corepack pnpm build                     |
| Output Directory  | dist                                    |

GitHub の既定ブランチと PR の取り込み先は `main` です。Vercel のプロジェクト設定で Production 環境の追跡ブランチを `production` にします。[main Preview](https://opentore-main-preview.vercel.app/) は main ブランチに紐付け、Vercel の認証を維持します。この指定は Vercel 側に保存されるため、プロジェクトの再作成や Git 再接続後に確認してください。

ビルド設定は [vercel.json](../vercel.json) で管理します。Corepack が package.json の packageManager を参照します。本番は [opentore.vercel.app](https://opentore.vercel.app/) です。GitHub Actions はテストを担当し、Vercel 用のトークンは使用しません。

## レビューと公開

1. 作業ブランチに push して、GitHub の PR に表示される Vercel のチェックから Preview を開きます。対象のコミットを確認してください。
2. スマートフォンで架空のセットを入力し、再読み込みして記録が残ること、設定から開いたソースと LICENSE の SHA が配信コミットと一致することを確認します。
3. 外部フォークでは [Vercel の承認手順](https://vercel.com/docs/git#deploying-forks-of-public-git-repositories) に従います。承認前にビルド設定・依存・スクリプトを確認してください。チームメンバーの変更では承認が省略されることがあります。
4. CI とプレビューを確認して main にマージします。Vercel の Deployments で main のコミットが Preview になり、本番 URL が以前のコミットを指したままであることを確認します。
5. 正式配信時だけ、[リリース手順](release.md)に従ってタグのコミットまで production を早送りします。Production の配信完了後に、本番 URL で「設定」のソースコードとライセンスのリンク先がタグの SHA に一致することを確認します。

production は配信用の参照です。作業ブランチや PR のマージ先には使いません。Vercel はタグの有無を検証しないため、手動の本番デプロイや Preview の昇格で手順を迂回しないでください。

Preview に本番の秘密情報を渡しません。外部の変更をビルドする前にチーム共有の環境変数や連携サービスも確認してください。OpenTore 自体に API キーは不要です。Preview の閲覧制限はプロジェクトの設定に従います。

## ソースコードの紐付け

Vercel の [システム環境変数](https://vercel.com/docs/environment-variables/system-environment-variables) を有効にします。ビルドでは VERCEL_GIT_COMMIT_SHA と GitHub の所有者・リポジトリ名をリンクに使用します。システム環境変数全体をクライアントに公開する必要はありません。

セルフホストでは Git の HEAD を使用できます。Git 情報のないアーカイブでは既定の参照先が main になるため、公開前にビルド元の正確な SHA を指定してください。独自のフォークを配信する場合は、公開したソースの所有者とリポジトリ名も指定します。

```sh
VERCEL_GIT_REPO_OWNER=ossan-engineer VERCEL_GIT_REPO_SLUG=opentore \
  VERCEL_GIT_COMMIT_SHA="$(git rev-parse HEAD)" pnpm build
```

[静的配信とデータ移行](../README.md) の手順も確認してください。
