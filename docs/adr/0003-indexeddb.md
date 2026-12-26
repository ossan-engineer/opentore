# ADR-0003 Dexie でワークアウト単位に保存する

- 状態　Accepted
- 実装状況　実装済み。4ストアへの移行と JSON の互換性は[データモデル](../data-model.md)を参照。
- 関連 Issue　[#9](https://github.com/ossan-engineer/opentore/issues/9)

## 背景

重量の入力ごとに過去の履歴まで書き戻している。

## 選択肢

一括保存は簡単だが更新範囲が広い。セット別の正規化は復元時の結合が増え、SQLite WASM は実行基盤の管理が増える。

## 決定と理由

IndexedDB に workouts、routines、session、settings を設ける。セットは表示順の配列として保持し、変更対象だけを保存する。

## 不利益と対応

履歴確定と進行中 ID の解除にはトランザクションが必要になる。旧 JSON の復元と移行失敗時の保護をテストする。
