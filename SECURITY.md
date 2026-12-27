# OpenTore のセキュリティ方針

## 脆弱性を非公開で報告する

記録の漏えいや意図しない書き換えなど、セキュリティ上の問題が疑われる場合は、**公開 Issue やプルリクエストに詳細や機密情報を投稿しないでください**。判断に迷う場合も非公開でご相談ください。

1. GitHub にログインし、[OpenTore の非公開報告フォーム](https://github.com/ossan-engineer/opentore/security/advisories/new)を開きます。リポジトリの「Security」から「Report a vulnerability」を選ぶこともできます。
2. 問題の概要、影響を受ける操作と想定される被害、架空データでの再現手順を記入します。分かる範囲で OS、ブラウザ、OpenTore のバージョンまたは設定画面の「ソースコード」リンク先のコミットを添えてください。
3. 個人情報や秘密情報が含まれていないことを確認して送信します。補足や追加の質問には同じ非公開の報告画面を使ってください。

手順の詳細は [GitHub の非公開報告ガイド](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability)を参照してください。セキュリティに関係しない不具合は[参加ガイド](CONTRIBUTING.md)に沿って報告できます。

## 記録とバックアップの取り扱い

トレーニング記録は利用中のブラウザの IndexedDB に保存されます。共有端末では利用者ごとにブラウザのプロファイルを分けてください。

書き出した JSON には履歴、メモ、進行中の記録などが平文で含まれます。本人だけがアクセスできる場所に保管してください。復元すると現在の記録が置き換わるため、先に手元の記録を保存し、出所を確認できるファイルだけを読み込んでください。

非公開の報告にも、実際のバックアップ、認証情報、Cookie、トークンは添付しないでください。画像やログに個人の記録や識別情報が映り込んでいないか確認してください。

## サポート対象と対応方針

セキュリティ修正の対象は[最新の正式リリース](https://github.com/ossan-engineer/opentore/releases/latest)です。旧版で見つけた問題も、確認したバージョンを添えて報告できます。旧版への修正の提供は保証していません。

メンテナーは非公開で再現性と影響範囲を調べ、必要に応じて報告者に追加情報を依頼します。影響の大きい問題から修正と検証を進め、報告者と公開時期を調整します。修正版や回避策は [GitHub Releases](https://github.com/ossan-engineer/opentore/releases) や [Security Advisories](https://github.com/ossan-engineer/opentore/security/advisories) で案内します。公開時期を調整するまでは詳細の公開をお控えください。
