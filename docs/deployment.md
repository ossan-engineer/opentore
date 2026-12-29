# Vercel への配信

## Git 連携

Vercel の New Project で GitHub の `ossan-engineer/opentore` をインポートします。GitHub App のアクセス対象はこのリポジトリだけで足ります。既存のプロジェクトがある場合は同じものを使用します。

| 設定              | 値                                      |
| ----------------- | --------------------------------------- |
| Root Directory    | リポジトリのルート                      |
| Production Branch | main                                    |
| Node.js           | 24.x                                    |
| Framework Preset  | Vite                                    |
| Install Command   | corepack pnpm install --frozen-lockfile |
| Build Command     | corepack pnpm build                     |
| Output Directory  | dist                                    |

GitHub の既定ブランチ、PR の取り込み先、Vercel の Production Branch はすべて `main` です。Git 連携の再設定時にも確認してください。

ビルド設定は [vercel.json](../vercel.json) で管理します。Corepack が package.json の packageManager を参照します。本番は [opentore.vercel.app](https://opentore.vercel.app/) です。

## 配信の判定

Git 連携はソース取得に使い、`vercel.json` の `git.deploymentEnabled` を false にして二重配信を防ぎます。[Vercel 配信](../.github/workflows/deploy.yml) が同一リポジトリの main 宛て PR と main への push で動きます。PR は共通祖先から先端まで、main は push 前後の差分を調べます。

[判定](../scripts/docs-only.mjs)でルート直下と `docs/` 以下の Markdown（`.md`）だけが変わった場合は、認証とデプロイを省略します。削除も対象で、改名は移動元と移動先を確認します。`public/` のファイル、コード、設定を含む場合と空の差分は配信します。比較に失敗した場合はジョブも失敗します。

文書だけでも PR と main の品質チェックを確認します。各実行の概要に対象 SHA と「文書のみ true」があり、配信判定が成功し、認証と配信のステップが省略されたことを確認してください。新しい URL は発行されず、本番は直近に配信された SHA のままです。

## 配信の権限

GitHub の Actions ポリシー `OpenTore Vercel deploy` で、対象を `.github/workflows/deploy.yml` に限定し、`push` と `pull_request_target` を許可します。公開リポジトリの[既定の制限](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target)で PR の実行が開始前に止まる場合は、このポリシーの対象パスと有効状態を確認します。

配信専用の OIDC ポリシー `opentore-actions-deploy` は OpenTore の deploy コマンドに限定します。GitHub Actions の発行元、専用の audience、リポジトリ名と ID、main の ref と deploy.yml、push または pull_request_target の条件を照合します。履歴確認用の読み取り権限とは分離します。PR のコードを権限のあるランナーで実行せず、[Vercel API](../scripts/deploy.mjs) に対象 SHA を指定してビルドを依頼します。

## 初期画面の配信

Vercel でもセルフホストでも `pnpm build` を最後まで実行し、成功した場合だけ `dist/` を配信します。`vite build` 単体では初期 HTML の生成が完了しません。静的生成用の中間出力 `.ssg/` は公開しません。配信時の Node.js サーバーは不要です。

`pnpm build` 後は `dist/index.html` に共通 CSS と Emotion のスタイルがこの順で含まれます。キャッシュが空のブラウザでホームを開き、初期表示時に外部 CSS のリクエストが発生しないことを確認します。

プレビューでは JavaScript の読み込みを止めた状態でもホームの見出しと無効な開始ボタンが表示されることを確認します。読み込みを再開したら、記録の復元後に操作できることと、ブラウザのコンソールに Hydration エラーがないことを確認します。

## ブラウザのキャッシュ

[vercel.json](../vercel.json) では、Vite が `/assets/` 直下に生成する末尾が `-<8文字のハッシュ>.js` または `-<8文字のハッシュ>.css` のファイルにだけ `Cache-Control: public, max-age=31536000, immutable` を設定します。内容が変わると URL も変わります。この命名に一致する固定名のファイルを置かないでください。

セルフホストでも同じ対象にだけ上記のレスポンスヘッダーを設定します。`/` と `/index.html`、マニフェスト、固定名アイコンは `Cache-Control: public, max-age=0, must-revalidate` と ETag などで更新を確認できるようにします。新しいアセットを配置してから HTML を切り替えてください。

配信後は開発者ツールでキャッシュを有効にして再訪し、HTML の更新確認が行われ、変更のない JS・CSS は通信せず再利用されることを確認します。次の公開時には HTML と変更したファイルの URL が更新されることも確認します。`pnpm preview` には Vercel のヘッダー設定は反映されません。

## レビューと公開

以下は配信対象の変更に適用します。文書のみの場合は[配信の判定](#配信の判定)を参照してください。

1. 配信対象の PR は「Vercel 配信」の実行概要で PR 先端の SHA と Preview URL を確認し、リンクを開きます。
2. スマートフォンで架空のセットを入力し、再読み込みして記録が残ること、設定から開いたソースと LICENSE の SHA が配信コミットと一致することを確認します。
3. 外部フォークは自動配信しません。メンテナーがビルド設定・依存・スクリプトを確認し、承認した変更を同一リポジトリのブランチに取り込んで PR から Preview を確認します。
4. PR の CI と Preview を確認します。データ移行が必要な場合は[事前告知と復元手順](release.md)をマージ前に案内します。
5. 配信対象の変更を main にマージすると、本番デプロイと main の CI が並行して始まります。Production が Ready になり、対象 SHA がマージコミットと一致することを確認します。
6. 本番 URL で基本操作を試し、「設定」のソースコードとライセンスのリンク先を配信 SHA と照合します。後続のマージがある場合は最新の成功した本番デプロイと照合します。

本番ビルドが成功するとタグや GitHub Releases の公開前に変更が利用者に届きます。版を更新した場合は[自動公開の条件と確認手順](release.md#自動公開)も確認してください。

## 障害時の対応

ビルド失敗時は直前の正常版が配信されているか確認し、原因を修正して PR を作成します。反映後の不具合には修正または変更を取り消す PR で対応します。緊急時は移行済みデータとの互換性を確認できる場合のみ Vercel で正常版に戻します。復旧後は自動配信の状態と公開 URL の SHA を再確認します。データ復旧のためにサイトデータの削除を求めないでください。

## プレビューの保護

Preview に本番の秘密情報を渡しません。外部の変更をビルドする前にチーム共有の環境変数や連携サービスも確認してください。OpenTore 自体に API キーは不要です。Preview の閲覧制限はプロジェクトの設定に従います。

## ソースコードの紐付け

Vercel の [システム環境変数](https://vercel.com/docs/environment-variables/system-environment-variables) を有効にします。ビルドでは VERCEL_GIT_COMMIT_SHA と GitHub の所有者・リポジトリ名をリンクに使用します。システム環境変数全体をクライアントに公開する必要はありません。

Git で取得したソースをセルフホストする場合は、変更をコミットしてから次のようにビルドします。フォークでは所有者とリポジトリ名を公開先に合わせてください。

```sh
VERCEL_GIT_REPO_OWNER=ossan-engineer VERCEL_GIT_REPO_SLUG=opentore \
  VERCEL_GIT_COMMIT_SHA="$(git rev-parse HEAD)" pnpm build
```

Git 情報のないアーカイブでは、取得元で確認したコミットの完全な SHA（小文字の16進数40桁）を環境変数 `SOURCE_SHA` に設定してから実行します。未指定のままビルドするとリンク先が main になるため、この例では未設定時に停止します。

```sh
VERCEL_GIT_REPO_OWNER=ossan-engineer VERCEL_GIT_REPO_SLUG=opentore \
  VERCEL_GIT_COMMIT_SHA="${SOURCE_SHA:?取得元のコミット SHA を設定してください}" pnpm build
```

公開前に「設定」の両リンクで所有者、リポジトリ、SHA を確認してください。配信先を変更する際は[記録の退避](../README.md#記録を守る)も必要です。
