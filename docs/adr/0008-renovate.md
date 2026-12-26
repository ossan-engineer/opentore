# ADR-0008 Renovate で依存更新を提案する

- 状態　Accepted
- 実装状況　リポジトリ設定を追加。GitHub App の稼働は Dependency Dashboard と更新 PR で確認する。
- 関連 Issue　[#12](https://github.com/ossan-engineer/opentore/issues/12)

## 背景

更新漏れと、関連する依存ごとに大量の PR が届く負担を抑えたい。

## 選択肢

手動更新は確認漏れが起きやすい。Dependabot も候補だが、更新対象ごとのルールと確認画面をまとめて管理したい。

## 決定と理由

Renovate で Node.js、pnpm、ライブラリ、Actions を扱う。通常は週次で関連更新をまとめ、major は個別、セキュリティ更新は優先する。

## 不利益と対応

GitHub App の権限管理と設定の保守が必要になる。自動マージはせず、CI とレビューで判断する。

## 運用と確認

[設定ファイル](../../renovate.json) で通常の更新とロックファイルのメンテナンスを毎週月曜の日本時間 0 時から 6 時までに設定する。脆弱性アラートは時間帯を制限しない。通常の同時 PR は最大 5 件とする。Node.js と型定義は Vercel に合わせて 24 系に限定し、次の LTS への切り替えは配信環境と合わせてレビューする。

1. リポジトリの管理者が GitHub の Installed GitHub Apps で Renovate の対象に OpenTore が含まれることを確認する。
2. main への設定反映後に Dependency Dashboard が作成され、設定エラーがないことを確認する。
3. 更新 PR で依存関係とロックファイルの差分、Actions の固定 SHA、CI 結果を確認する。必要に応じて Dashboard から対象の更新を要求する。
