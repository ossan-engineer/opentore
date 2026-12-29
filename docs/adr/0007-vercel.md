# ADR-0007 Vercel で PR をプレビューする

- 状態　Accepted
- 実装状況　[配信設定と確認手順](../deployment.md) を整備。Git 連携はプロジェクト単位で設定する。
- 関連 Issue　[#7](https://github.com/ossan-engineer/opentore/issues/7)、[#47](https://github.com/ossan-engineer/opentore/issues/47)、[#58](https://github.com/ossan-engineer/opentore/issues/58)

## 背景

スマートフォンで PR ごとの操作を確認したい。

## 選択肢

GitHub Pages では PR 用の配信構成を別途用意する必要がある。Cloudflare Pages は検討時の標準連携で外部フォークのプレビューに制約があった。

## 決定と理由

GitHub Actions で検証し、Vercel で PR をプレビューする。#47 で導入した配信用ブランチの手動更新を #58 で廃止し、運用を簡素化するため main へのマージで本番に自動配信する。

### 本番配信を確認したコミットにリリースを結び付ける

[#61](https://github.com/ossan-engineer/opentore/issues/61) で自動化したリリースでは、本番に配信された版を特定する必要がある。Vercel の成功通知だけでは Preview と本番を区別できない。また、品質チェックの終了を待つ間に、後続のマージで本番が切り替わることがある。そこで版を更新する場合は、品質チェックと並行して本番の JavaScript に含まれるコミットの完全な SHA を確認し、結果を GitHub Actions に残す。

直接確認できない場合は、[Vercel の本番配信履歴](../release.md#vercel-の本番配信履歴)も調べる。対象のプロジェクト、リポジトリ、main、SHA が一致し、本番ドメインへの割り当てまで確認できた配信に限る。履歴の参照には OIDC で取得した短期の読み取り権限を使い、リポジトリへの書き込み権限は公開ジョブだけに与える。

再実行では、同じ実行 ID・main・対象 SHA の過去の試行で、配信確認ジョブと SHA 確認ステップがともに成功した結果を再利用できる。SHA 確認を省略したジョブの成功は配信の根拠に含めない。

[公開処理](../../.github/scripts/release.py)は品質チェックと配信確認の両方が成功し、確認済みの SHA が公開対象と一致した場合だけ、そのコミットに注釈付きタグを付けて GitHub Releases に公開する。本番配信を確認できなければ公開を止める。

### 文書だけの更新で配信枠を消費しない

[Vercel のビルド中止](https://vercel.com/docs/project-configuration/project-settings)でもデプロイ件数に含まれる。そこで [#264](https://github.com/ossan-engineer/opentore/issues/264) で Git からの自動デプロイを無効化し、GitHub Actions が[変更範囲を判定](../deployment.md#配信の判定)してから必要な配信だけを依頼する。短期の配信権限の管理が必要になるため、判定と API 呼び出しには main のコードだけを使う。

## 不利益と対応

正式版の公開前に利用者へ変更が届く。移行案内とレビューは該当 PR のマージ前に済ませる。ホスティングサービスの条件に左右される。別オリジンのプレビューには架空データを使い、静的セルフホストも維持する。
