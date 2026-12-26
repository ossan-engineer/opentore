# OpenTore の開発ガイド

OpenTore は、記録をブラウザに保存する日本語の筋トレアプリです。スマートフォンでの入力のしやすさ、静的配信、既存データの互換性を優先します。

## 作業を始める前に

- [設計方針](docs/architecture.md) の現行版と移行計画を区別してください。現在は Next.js の静的出力、React、TypeScript、MUI、Dexie を使います。
- 対象の Issue と既存の差分を確認し、変更は目的に必要な範囲に絞ります。無関係な整形や利用者の変更の上書きは避けてください。
- 依存を追加するときは既存の機能で足りない理由を PR に書きます。UI と説明文は日本語、コードの識別子は英語を基本とします。

## 検証

[package.json](package.json) とロックファイルを基準にします。現行の npm 環境では次の手順を使います。pnpm と Biome は移行予定です。

- 初回は `npm ci` と `npx playwright install chromium` を実行します。開発サーバーは `npm run dev` で起動します。
- コード変更時は `npm run typecheck` と `npm run build` で確認します。画面や保存処理の変更には [Playwright のテスト](tests/mvp.spec.ts) を追加・更新します。
- 開発サーバーを停止し、ビルド後に `npm test` を実行します。Playwright がポート 3000 で配信を開始します。
- 文書だけの変更ではリンク、コマンド、実装との整合性を確認します。PR には実施した検証と未確認事項を記載します。

## 記録と秘密情報の保護

- テスト、スクリーンショット、Issue には架空データを使います。認証情報や実際の記録・バックアップはコミットせず、外部にも送信しません。
- 保存形式の変更では [モデル](lib/model.ts) と [DB](lib/db.ts) を確認し、既存の履歴・進行中の記録・旧 JSON を引き継ぐテストを用意します。移行失敗時に初期値で上書きしません。

## 提出

[参加ガイド](CONTRIBUTING.md) に従って GitHub Flow を使います。最新の main から作業ブランチを切り、コミットと PR タイトルは英語の Conventional Commits、Issue と PR 本文は日本語で書きます。関連 Issue を参照し、レビュー後の取り込みには Squash and merge を使います。
