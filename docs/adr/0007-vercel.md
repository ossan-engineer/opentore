# ADR-0007 Vercel で PR をプレビューする

- 状態　Accepted
- 実装状況　[配信設定と確認手順](../deployment.md) を整備。Git 連携はプロジェクト単位で設定する。
- 関連 Issue　[#7](https://github.com/ossan-engineer/opentore/issues/7)、[#47](https://github.com/ossan-engineer/opentore/issues/47)

## 背景

スマートフォンで PR ごとの操作を確認したい。

## 選択肢

GitHub Pages では PR 用の配信構成を別途用意する必要がある。Cloudflare Pages は検討時の標準連携で外部フォークのプレビューに制約があった。

## 決定と理由

GitHub Actions で検証し、Vercel で PR と main をプレビューする。未リリースの変更や DB 移行が利用者へ届くのを防ぐため、本番は production を追跡し、検証済みのタグと同じコミットに早送りする。外部 PR は承認手順を確認し、秘密情報を渡さない。

## 不利益と対応

ホスティングサービスの条件に左右される。別オリジンのプレビューには架空データを使い、静的セルフホストも維持する。
