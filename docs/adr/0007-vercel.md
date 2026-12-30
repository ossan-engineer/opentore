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

後続の配信や再実行でも確認済みの版を公開できるように、[本番配信の履歴](../release.md#vercel-の本番配信履歴)や[同じ実行の確認結果](../release.md#失敗時の対応)も利用する。履歴確認には短期の読み取り権限を使い、書き込み権限は公開ジョブだけに与える。[自動公開の条件](../release.md#自動公開)を満たさず、対象コミットの配信を確認できない場合は公開を止める。

### 文書・テストだけの更新で配信枠を消費しない

[Vercel のビルド中止](https://vercel.com/docs/project-configuration/project-settings)でもデプロイ件数に含まれる。そこで [#264](https://github.com/ossan-engineer/opentore/issues/264) で Git からの自動デプロイを無効化し、GitHub Actions が[変更範囲を判定](../deployment.md#配信の判定)してから必要な配信だけを依頼する。短期の配信権限の管理が必要になるため、判定と API 呼び出しには main のコードだけを使う。

[#299](https://github.com/ossan-engineer/opentore/issues/299) で、配信物に含めない E2E と単体テストにも省略対象を広げた。テストの変更は CI でビルドとブラウザ操作まで検証できる。設定変更や移動元の見落としを避けるため、[配信の判定](../deployment.md#配信の判定)で列挙した範囲に限る。テスト用のファイルをアプリやビルドから参照する場合は、先にこの判定を見直す。

## 不利益と対応

正式版の公開前に利用者へ変更が届く。移行案内とレビューは該当 PR のマージ前に済ませる。ホスティングサービスの条件に左右される。別オリジンのプレビューには架空データを使い、静的セルフホストも維持する。
