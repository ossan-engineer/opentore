# ADR-0007 Vercel で PR をプレビューする

- 状態　Accepted
- 実装状況　[配信設定と確認手順](../deployment.md) を整備。Git 連携はプロジェクト単位で設定する。
- 関連 Issue　[#7](https://github.com/ossan-engineer/opentore/issues/7)、[#47](https://github.com/ossan-engineer/opentore/issues/47)、[#58](https://github.com/ossan-engineer/opentore/issues/58)

## 背景

スマートフォンで PR ごとの操作を確認したい。

## 選択肢

GitHub Pages では PR 用の配信構成を別途用意する必要がある。Cloudflare Pages は検討時の標準連携で外部フォークのプレビューに制約があった。

## 決定と理由

GitHub Actions で検証し、Vercel で PR をプレビューする。#47 で導入した配信用ブランチの手動更新を #58 で廃止し、運用を簡素化するため main へのマージで本番に自動配信する。開発テーマの進捗と公開の単位を分ける。#61 で、バージョン更新を含む PR のマージ後に CI 成功と本番 JS の SHA を確認し、GitHub Actions で注釈付きタグと GitHub Releases を自動作成する。

## 不利益と対応

正式版の公開前に利用者へ変更が届く。移行案内とレビューは該当 PR のマージ前に済ませる。ホスティングサービスの条件に左右される。別オリジンのプレビューには架空データを使い、静的セルフホストも維持する。
