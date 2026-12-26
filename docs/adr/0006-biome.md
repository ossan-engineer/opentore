# ADR-0006 Biome で静的解析と整形を統一する

- 状態　Accepted
- 実装状況　導入済み。ローカルでは pnpm check、CI 用には pnpm ci:check を使う。
- 関連 Issue　[#4](https://github.com/ossan-engineer/opentore/issues/4)

## 背景

整形や import 順の指摘を自動化し、設定を保守しやすくしたい。

## 選択肢

ESLint と Prettier はプラグインや型情報を使った検査に強いが、複数のルール設定と互換性の管理が必要になる。

## 決定と理由

Biome に整形、Lint、import 整理を集約し、型チェックは TypeScript で実行する。

## 不利益と対応

検査範囲は ESLint と一致しない。特に保存処理の Promise と Hooks の依存をレビューし、回帰テストで補う。
