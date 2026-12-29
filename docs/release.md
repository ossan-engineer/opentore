# OpenTore のリリース手順

作業は個別の Issue で管理します。リリース専用 Issue や PR は作りません。利用者に影響する変更と同じ PR で版を上げます。文書・CI・内部整理のみなら据え置きます。

## バージョンの決め方

[Semantic Versioning](https://semver.org/lang/ja/) に従い、package.json と変更履歴には `X.Y.Z`、タグには `vX.Y.Z` を使います。互換性の判断には、利用者の操作、保存された記録、JSON の読み書きを含めます。

- 0.x は初期開発期間です。OpenTore では互換性を維持する修正はパッチ、新機能や互換性に影響する変更はマイナーを上げます。たとえば 0.3.0 の修正は 0.3.1、新機能の追加は 0.4.0 です。マイナー更新時も既存記録の引き継ぎを優先します。
- 1.0.0 以降は、互換性を壊す変更でメジャー、互換性を保つ機能追加でマイナー、互換性を保つ修正でパッチを上げます。上位の番号を上げたら下位を 0 に戻します。

## 変更を取り込む前に

最新の main を取り込み、package.json の version を更新します。[変更履歴](../CHANGELOG.md)の「未リリース」直下に新しい版の見出し（例 `## 0.4.2`）を置き、何が変わるか、利用者の操作が必要か、関連 PR を記載します。セキュリティ上の詳細は[公開方針](../SECURITY.md)に従います。

**[配信対象](deployment.md#配信の判定)の変更は main へのマージで本番デプロイが始まります。** 利用者が更新版を開くと DB 移行が始まることがあります。並行する PR では番号の重複を避け、少なくとも前の版の「本番配信の SHA を確認」が成功してから次をマージします。先に配信が切り替わっても、本番ドメインへの割り当てを履歴で確認できれば自動公開を続けられます。

破壊的変更やデータ移行がある場合は、該当する変更の main へのマージ前に、影響する旧版、変更点、必要な操作、旧版に戻せるかを公開 Issue などで告知します。事前操作が必要なら旧版を使えるうちに告知し、移行手段を用意してから配信します。変更履歴とリリース本文の冒頭にも「更新前の注意」を載せます。

### バックアップと復元

1. 更新前のブラウザで「設定」→「バックアップを書き出す」を選び、JSON を本人だけがアクセスできる場所に保管します。実際の記録は Issue や PR に添付しません。
2. 同じブラウザ・オリジンで自動移行できた場合、復元は不要です。履歴、進行中の記録、タイマー、ルーティンを確認します。移行失敗時はサイトデータを消去せず、元の JSON を残します。
3. 別の端末やオリジンで復元する場合は、復元先の記録も先に書き出します。「設定」→「バックアップを復元」で移行元の JSON を選び、件数を確認して「復元」を押します。全記録が置き換わります。「復元しました」の表示後に再読み込みし、内容を照合します。

開発時は架空の記録で旧版からの移行、旧 JSON の復元、新形式の往復、失敗時のデータ保持を検証します。旧版で新形式を読めない場合は明記し、コードを戻すだけで復旧できると案内しないでください。[データモデル](data-model.md)も確認します。

## 自動公開

1. [CI](../.github/workflows/ci.yml) は[デプロイの有無](deployment.md#配信の判定)にかかわらず PR と main の両方で、対象コミットと第1親の版を比較します。版の逆行、更新版の見出しの欠落や重複、空の本文はエラーになります。PR と据え置きの push では公開ジョブは動きません。
2. このリポジトリの main では「本番配信の確認」が品質チェックと並行して動きます。版を更新した場合だけ、[公開スクリプト](../.github/scripts/release.py) が[本番](https://opentore.vercel.app/)の HTML から参照される JS で対象コミットの完全な SHA を最大40回確認します。直接確認できなければ [Vercel の本番配信履歴](#vercel-の本番配信履歴)も照合します。確認した SHA をジョブの出力とログに残します。Vercel の成功通知だけでは Preview と区別できないため、公開の根拠にはしません。
3. 品質チェックと配信確認の両方が成功し、確認済みの SHA と公開対象の HEAD が一致した場合、後続の配信があってもそのコミットに注釈付きタグを作成し、該当版の本文だけを GitHub Releases に公開します。リポジトリ内への相対リンクはタグ固定の URL に変換します。
4. Actions の結果、[本番の動作と SHA](deployment.md#レビューと公開)、[公開版](https://github.com/ossan-engineer/opentore/releases)の本文、リンク、移行案内を確認します。公開対象のコミットで次の例を実行し、末尾が ^{} の行の SHA をマージコミットと照合します。

```sh
tag="v$(node -p 'require("./package.json").version')"
git ls-remote origin "refs/tags/$tag" "refs/tags/$tag^{}"
gh release view "$tag" --json tagName,url,isDraft,isPrerelease,body
gh release view --json tagName
```

## Vercel の本番配信履歴

[履歴確認処理](../.github/scripts/vercel_history.py)は、本番 JS で確認できなかった4、20、40回目に [配信一覧](https://vercel.com/docs/rest-api/deployments/list-deployments)をプロジェクトと対象 SHA で絞り込み、[配信詳細](https://vercel.com/docs/rest-api/deployments/get-a-deployment-by-id-or-url)を確認します。次の条件をすべて満たした配信だけを採用します。

- 一覧と詳細で配信 ID が一致し、どちらも OpenTore のプロジェクト、GitHub リポジトリ ID、main、対象 SHA が一致する。
- 本番環境（production）で READY になっている。
- 配信詳細の alias に `opentore.vercel.app` があり、割り当て成功と日時が記録され、エラーがない。

### 認証と権限

[OIDC 連携](https://vercel.com/docs/cli/oidc)を使い、長期トークンを保存しません。GitHub の `id-token: write` は main の配信確認ジョブにだけ与え、リポジトリと Actions へのアクセスは読み取りに限定します。公開ジョブだけが contents の書き込み権限を持ちます。

- Vercel のポリシー `opentore-release-history` は GitHub Actions の発行元、専用の audience、リポジトリ名と ID、main への push、`.github/workflows/ci.yml` の workflow_ref を完全一致で制限します。対象は OpenTore だけで、許可コマンドは `ls`（`read:deployment`）だけです。
- [ポリシーの確認](https://vercel.com/docs/cli/oidc-policies)には `vercel oidc-policies inspect <ポリシーID>` を使います。再作成した場合は CI の policy を更新し、プロジェクト移転時はチーム・プロジェクト・リポジトリの ID とドメインも照合します。
- 公開せずに認証を試すには、Actions のリポジトリ変数 `VERCEL_HISTORY_CHECK_SHA` に過去に本番配信された完全な SHA を設定し、版据え置きの main の push で「指定した過去の本番配信を検証（公開なし）」の結果を確認します。検証後は変数を削除します。このステップは公開用の SHA を出力しません。

## 失敗時の対応

- 配信の遅延や一時障害は、対象 SHA の本番反映を確認し、GitHub Actions で元の CI の失敗ジョブを再実行します。配信確認も再実行される場合は、[Actions のジョブ履歴](https://docs.github.com/en/rest/actions/workflow-jobs#list-jobs-for-a-workflow-run)で同じ実行 ID・main・対象 SHA の過去の試行を調べます。「本番配信の確認」ジョブと「本番配信の SHA を確認」ステップが両方成功した履歴があれば再利用します。履歴がない場合や取得できない場合は本番 JS と Vercel の履歴を確認します。
- OIDC 認証や API が失敗しても本番 JS の監視を続けます。どの方法でも本番反映が確認できなければ公開を停止します。ポリシーと権限、Vercel の稼働状況を確認して再実行します。
- 同じ SHA の注釈付きタグがあれば公開だけ再開します。正式版の本文まで一致すれば何も変更しません。
- 監視開始前や確認の合間に後続の配信へ進み、成功履歴もない場合は、別の SHA にタグを付けません。対象版が実際に配信されたか Vercel の Production 履歴で確認し、未配信なら次の修正版に変更内容を含めます。配信済みで公開だけが抜けた場合は、元の CI と配信 SHA を照合し、そのコミットの変更履歴を使って手動で補います。
- タグの形式や SHA、公開状態、本文が異なる場合は上書きせず、元の PR に差異を記録して原因を調べます。配信後の不具合は[障害時の対応](deployment.md#障害時の対応)に従い、新しい版で修正します。
