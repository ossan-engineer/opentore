# OpenTore のリリース手順

[変更履歴](../CHANGELOG.md)をもとに、リリース専用 PR、注釈付きタグ、本番配信、GitHub Releases の順で公開します。リポジトリのルートで Git と認証済みの GitHub CLI を使います。Release Please の導入は、手動の確認をどこまで自動化できるかを含め、今後検討します。

## バージョンの決め方

[Semantic Versioning](https://semver.org/lang/ja/) に従い、package.json と変更履歴には `X.Y.Z`、タグには `vX.Y.Z` を使います。互換性の判断には、利用者の操作、保存された記録、JSON の読み書きを含めます。

- 0.x は初期開発期間です。OpenTore では互換性を維持する修正はパッチ、新機能や互換性に影響する変更はマイナーを上げます。たとえば 0.3.0 の修正は 0.3.1、新機能の追加は 0.4.0 です。マイナー更新時も既存記録の引き継ぎを優先します。
- 1.0.0 以降は、互換性を壊す変更でメジャー、互換性を保つ機能追加でマイナー、互換性を保つ修正でパッチを上げます。上位の番号を上げたら下位を 0 に戻します。

## 変更を取り込む前に

利用者に影響する変更は「未リリース」に、何が変わるか、利用者の操作が必要か、関連 PR を記載します。セキュリティ上の詳細は[公開方針](../SECURITY.md)に従います。

**本番デプロイは production の更新で始まります。** main へのマージは Preview のみです。タグを作成しても production は自動で進みません。ブラウザ内の DB 移行は本番で更新版を開いた時点で始まり得ます。

破壊的変更やデータ移行がある場合は、production の更新前に、影響する旧版、変更点、必要な操作、旧版に戻せるかを公開 Issue などで告知します。事前操作が必要なら旧版を使えるうちに告知し、移行手段を用意してから配信します。変更履歴とリリース本文の冒頭にも「更新前の注意」を載せます。

### バックアップと復元

1. 更新前のブラウザで「設定」→「バックアップを書き出す」を選び、JSON を本人だけがアクセスできる場所に保管します。実際の記録は Issue や PR に添付しません。
2. 同じブラウザ・オリジンで自動移行できた場合、復元は不要です。履歴、進行中の記録、タイマー、ルーティンを確認します。移行失敗時はサイトデータを消去せず、元の JSON を残します。
3. 別の端末やオリジンで復元する場合は、復元先の記録も先に書き出します。「設定」→「バックアップを復元」で移行元の JSON を選び、件数を確認して「復元」を押します。全記録が置き換わります。「復元しました」の表示後に再読み込みし、内容を照合します。

開発時は架空の記録で旧版からの移行、旧 JSON の復元、新形式の往復、失敗時のデータ保持を検証します。旧版で新形式を読めない場合は明記し、コードを戻すだけで復旧できると案内しないでください。[データモデル](data-model.md)も確認します。

## リリース専用 Issue

マイルストーンごとに既存のリリース専用 Issue を確認し、なければ「vX.Y.Z のリリース作業」を1件作成します。対象のマイルストーンと `release` ラベルを設定し、実装の親 Issue とは独立させます。以下を本文にコピーし、対象バージョンや PR 番号を記入します。

```markdown
- [ ] リリース専用 Issue 以外の対象 Issue と親子の完了条件を確認する
- [ ] バージョンと変更履歴を更新し、リリース専用 PR を作成する
- [ ] 最新の CI と Preview を確認し、PR を main にマージする
- [ ] マージコミットの SHA と main の CI 成功を確認する
- [ ] 注釈付きタグを作成・push し、リモートの参照先を照合する
- [ ] production をタグのコミットまで早送りし、本番配信の成功を確認する
- [ ] 本番で基本操作とソースコード・ライセンスの SHA を確認する
- [ ] GitHub Releases に正式版を公開し、最新タグ、本文、リンクを検証する
```

各項目を検証してからチェックし、コミット SHA、CI 結果、公開 URL を Issue に残します。PR には変更とレビュー時の検証結果を記載し、公開作業のチェックリストは Issue だけで管理します。

## リリース専用 PR

1. マイルストーンで未完了の Issue がリリース専用 Issue のみであることを確認します。前回タグからの差分を `git log --oneline 前回タグ..main` で確認します。
2. 最新の main から `release/vX.Y.Z` を作り、package.json の version を更新します。「未リリース」の内容をその直下の新しいバージョン見出しへ移し、「未リリース」は空で残します。データ移行が不要な場合も明記します。
3. [参加ガイド](../CONTRIBUTING.md)の検証を実施し、結果と未確認事項を PR に記載します。PR 本文に `Refs #番号` でリリース専用 Issue を記載し、Issue にも PR 番号を追記します。公開確認まで Issue を開いておくため、自動クローズ用のキーワードは使いません。実装変更は含めません。レビューと CI の成功後に Squash and merge します。

## タグ作成と公開

作業ツリーがクリーンなことを確認し、今回のリリース専用 PR の番号を入力します。各コマンドが失敗した場合はそこで止めます。

```sh
read -r pr
git switch main
git pull --ff-only origin main
gh pr view "$pr" --json state,baseRefName,mergeCommit
sha=$(gh pr view "$pr" --json mergeCommit --jq '.mergeCommit.oid')
test "$(git rev-parse HEAD)" = "$sha"
tag="v$(node -p 'require("./package.json").version')"
gh run list --branch main --commit "$sha"
git tag --list "$tag"
git ls-remote origin "refs/tags/$tag"
```

PR が main にマージ済みで、SHA、予定バージョン、変更履歴が一致し、対象コミットの CI が成功していることを確認します。既存タグは上書きしません。途中から再開するときはタグの参照先と公開状況を照合し、完了済みの操作を省きます。

```sh
git tag -a "$tag" "$sha" -m "OpenTore $tag"
git push origin "refs/tags/$tag"
```

## 本番への反映

タグを push した後、同じシェルで以下を実行します。リモートタグ、リリース PR のマージコミット、現在の production からの早送り可否を確認します。タグ以降に main が進んでも、その変更は含めません。

```sh
(
  set -eu
  git fetch origin production
  target=$(git rev-parse "refs/tags/$tag^{commit}")
  test "$target" = "$sha"
  remote=$(git ls-remote --exit-code origin "refs/tags/$tag^{}" | cut -f1)
  test "$remote" = "$target"
  git merge-base --is-ancestor FETCH_HEAD "$target"
  git push origin "${target}:refs/heads/production"
)
```

失敗したら公開を止めます。強制 push やマージコミットの追加は行いません。[本番配信の確認](deployment.md)に従い、Vercel の Production が Ready で、公開 URL の配信 SHA がタグと一致し、基本操作に問題がないことを確認します。切り替え前の正常なデプロイの ID も記録しておきます。

ビルド失敗時は、直前の正常版が配信されているか確認し、必要に応じて同じコミットを再デプロイします。公開後に重大な問題があれば、旧版が移行済みデータを扱えるか確認します。互換性がある場合のみ Vercel で直前の正常版に戻し、本番 URL を再確認します。互換性が不明な場合はサイトデータの消去や旧版への復元を求めず、修正版の配信を優先します。タグの付け替えや production の巻き戻しは行いません。

## GitHub Releases の公開

変更履歴の該当バージョンだけをリポジトリ外の Markdown ファイルにコピーします。相対リンクを対象タグの GitHub URL に直し、前回タグとの比較リンクを加えます。本文を確認し、次のファイル名を実際のパスに置き換えて正式版を公開します。

```sh
gh release create "$tag" --verify-tag --latest --title "OpenTore $tag" --notes-file ../release-notes.md
```

## 公開後の確認

```sh
git rev-parse "$tag^{commit}"
git ls-remote origin "refs/tags/$tag^{}"
gh release view "$tag" --json tagName,url,isDraft,isPrerelease,publishedAt
gh release view --json tagName
```

- ローカルとリモートのタグがともにマージコミットを指し、最新の公開版が対象タグで、isDraft と isPrerelease がともに false であることを確認します。
- 公開ページで本文、移行案内、リンクを確認します。[本番環境](deployment.md)で配信コミットと「設定」のソースコード・ライセンスの参照先も照合します。
- 公開や動作確認に失敗した場合はリリース専用 Issue を開いたまま原因と影響を記録し、必要に応じて修正版を用意します。
- 全項目の完了を確認してリリース専用 Issue を閉じます。その後、未完了の Issue がないことを確認し、GitHub の Issues → Milestones で対象マイルストーンを閉じます。
