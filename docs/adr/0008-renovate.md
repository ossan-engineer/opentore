# ADR-0008 Renovate で依存更新を提案する

- 状態　Accepted
- 実装状況　計画中。CI 整備後に導入する。
- 関連 Issue　[#12](https://github.com/ossan-engineer/opentore/issues/12)

## 背景

更新漏れと、関連する依存ごとに大量の PR が届く負担を抑えたい。

## 選択肢

手動更新は確認漏れが起きやすい。Dependabot も候補だが、更新対象ごとのルールと確認画面をまとめて管理したい。

## 決定と理由

Renovate で Node.js、pnpm、ライブラリ、Actions を扱う。通常は週次で関連更新をまとめ、major は個別、セキュリティ更新は優先する。

## 不利益と対応

GitHub App の権限管理と設定の保守が必要になる。自動マージはせず、CI とレビューで判断する。
