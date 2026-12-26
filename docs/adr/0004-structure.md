# ADR-0004 画面を機能別に配置する

- 状態　Accepted
- 実装状況　実装済み。画面ごとの UI は src/features/ に配置した。
- 関連 Issue　[#8](https://github.com/ossan-engineer/opentore/issues/8)

## 背景

画面ごとの変更を独立してレビューし、計算を UI から分離したい。

## 選択肢

技術別の一括配置では変更箇所が散らばる。すべてを機能内に閉じると複数画面で使う集計が重複しやすい。

## 決定と理由

features に機能固有の UI、components に共有 UI、models に純粋な計算・検証、db に保存処理を置く。

## 不利益と対応

共有範囲の判断が必要になる。複数機能で再利用する段階で抽出し、保存形式の変更は別 PR にする。
