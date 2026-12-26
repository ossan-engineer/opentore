# OpenTore の開発ガイド

OpenTore は、記録をブラウザに保存する日本語の筋トレアプリです。スマートフォンでの入力のしやすさ、静的配信、既存データの互換性を優先します。

## 作業を始める前に

- [設計方針](docs/architecture.md) の現行版と移行計画を区別してください。現在は Vite による静的配信、React、TypeScript、MUI、Dexie を使います。
- 対象の Issue と既存の差分を確認し、変更は目的に必要な範囲に絞ります。無関係な整形や利用者の変更の上書きは避けてください。
- 依存を追加するときは既存の機能で足りない理由を PR に書きます。UI と説明文は日本語、コードの識別子は英語を基本とします。

## 検証

[package.json](package.json) とロックファイルを基準にします。[README](README.md) に従い、指定の pnpm と pnpm-lock.yaml を使います。npm のロックファイルは生成しません。Lint・整形・import 整理は Biome に統一し、提出前に `pnpm check` を実行します。

- 初回は `pnpm install --frozen-lockfile` と `pnpm exec playwright install chromium` を実行します。開発サーバーは `pnpm dev` で起動します。
- 入力検証・集計などは対象コードの隣に `*.test.ts` を追加し、`pnpm test` で単体テストを実行します。
- コード変更時は `pnpm typecheck` と `pnpm build` で確認します。画面や保存処理の変更には [Playwright のテスト](tests/e2e/mvp.spec.ts) を追加・更新します。
- 開発サーバーを停止し、ビルド後に `pnpm test:e2e` を実行します。Playwright がポート 3000 で配信を開始します。
- 文書だけの変更ではリンク、コマンド、実装との整合性を確認します。PR には実施した検証と未確認事項を記載します。

## 記録と秘密情報の保護

- テスト、スクリーンショット、Issue には架空データを使います。認証情報や実際の記録・バックアップはコミットせず、外部にも送信しません。
- 保存形式の変更では [モデル](src/models/model.ts) と [DB](src/db/db.ts) を確認し、既存の履歴・進行中の記録・旧 JSON を引き継ぐテストを用意します。移行失敗時に初期値で上書きしません。

## 提出

[参加ガイド](CONTRIBUTING.md) に従って GitHub Flow を使います。最新の main から英語名の作業ブランチを切ります。コミットメッセージと PR タイトルは Conventional Commits 形式で、プレフィックスは英語、説明は日本語で書きます。Issue と PR 本文も日本語で書きます。関連 Issue を参照し、レビュー後の取り込みには Squash and merge を使います。

Issue を閉じる前に未チェックの項目を確認し、完了を検証できた項目にチェックを入れます。PR で自動クローズする場合はマージ前に確認します。
