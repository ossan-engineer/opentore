# ADR-0009 Vitest と Playwright で検証範囲を分ける

- 状態　Accepted
- 実装状況　GitHub Actions で Vitest と Playwright を実行する。
- 関連 Issue　[#5](https://github.com/ossan-engineer/opentore/issues/5)、[#6](https://github.com/ossan-engineer/opentore/issues/6)

## 背景

計算式の境界値と、実際のブラウザでの記録再開をどちらも検証したい。

## 選択肢

E2E だけでは境界値の網羅に時間がかかる。単体テストだけでは IndexedDB や画面操作を十分に確認できない。

## 決定と理由

Vitest で入力検証と集計、Playwright で記録・再読み込み・バックアップを確認する。CI ではビルド済みのサイトを使う。

## 不利益と対応

テスト環境が二つになる。計算の全パターンを E2E で繰り返さず、代表的な操作に絞る。
