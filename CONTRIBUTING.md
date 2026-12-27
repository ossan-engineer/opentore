# OpenTore への参加

参加前に[行動規範](CODE_OF_CONDUCT.md)をご確認ください。嫌がらせなどの個別の事案は公開せず、行動規範の「報告と相談」を参照してください。

脆弱性が疑われる場合は公開 Issue に詳細を書かず、[セキュリティ方針](SECURITY.md)に沿って非公開で報告してください。

[Issue 作成画面](https://github.com/ossan-engineer/opentore/issues/new/choose)で「不具合報告」または「機能提案」を選択してください。機能提案には、困っている場面と実現したいことを記載してください。

通常の不具合報告には、端末・ブラウザ、再現手順、期待する結果、実際の結果を添えてください。公開リポジトリのため、個人の記録やバックアップ JSON は投稿せず、サンプルデータで再現してください。

作業は個別の Issue のみで管理し、マイルストーンや親 Issue は使いません。独立して対応できる作業は Issue を分け、関連する作業は本文に Issue 番号を記載してください。

## Issue の着手と完了

- 着手前に、目的と検証できる完了条件を Issue に記載してください。
- 必要に応じて、対象外の範囲と依存する Issue の番号を添えてください。
- Issue を閉じる前に完了条件を検証し、確認できた項目にチェックを入れてください。PR で自動的に閉じる場合はマージ前に確認します。

## 変更を提案する

1. リポジトリをフォークし、自分のフォークをクローンします。最新の `main` から作業ブランチを作成します。
2. [README](README.md) の環境を用意し、次のコマンドで確認します。

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

3. E2E テスト時は開発サーバーと手動で起動したプレビューを停止してください。Playwright がポート 3000 で `pnpm preview` を起動し、ビルド済みの `dist/` を検証します。
4. フォークに push し、上流の `main` 宛てにプルリクエストを作成します。[PR テンプレート](.github/pull_request_template.md)に沿って目的、関連 Issue、変更内容、確認結果、画面変更、データ互換性を日本語で記載してください。未実施の確認には理由を添えてください。

画面変更にはスマートフォン幅でのスクリーンショットを添えてください。保存形式を変える場合は、既存の履歴・進行中の記録・バックアップを読み込めることをテストしてください。

[移行計画](docs/architecture.md) に沿って、画面の整理とデータ移行は別々にレビューできる大きさに分けてください。

## GitHub Actions での確認

[CI](.github/workflows/ci.yml) は PR の作成・更新・再オープンと main への push で実行されます。main にマージすると [Vercel の本番配信](docs/deployment.md)も始まるため、マージ前に PR の CI と Preview を確認してください。同じ PR に追加で push すると、前の実行はキャンセルされます。

PR の Checks から「品質チェック」を開き、最初に失敗したステップを確認してください。Biome、型チェック、単体テスト、ビルド、Chromium での E2E の順に実行します。失敗時には生成済みの Vitest の JUnit XML、Playwright の HTML レポート、テスト結果を実行ページの Artifacts に7日間保存します。テスト開始前に失敗した場合はログを確認してください。

外部フォークや Renovate の PR も同じ手順で検証します。リポジトリの権限は読み取り専用で、独自のシークレットは不要です。外部からの初回 PR などでは、実行にメンテナーの承認が必要な場合があります。

## テストの使い分け

依存関係の導入後、実装中は `pnpm verify:quick` で Biome、型チェック、単体テストを順に実行できます。提出前は Chromium を導入し、ポート 3000 の開発・プレビューサーバーを停止して `pnpm verify` を実行します。短時間の確認に続いてビルドと E2E を実行し、途中で失敗したらそこで止まります。

- `pnpm test` は Vitest で単体テストを1回実行します。ブラウザのインストールや事前ビルドは不要です。テストは lib または src 内で対象コードの隣に `*.test.ts` として置きます。
- `pnpm test:watch` は変更を監視して再実行します。終了するには q を押します。
- `pnpm test:coverage` はモデル層のカバレッジを集計します。端末の出力と `coverage/index.html` で結果を確認できます。
- `pnpm test:e2e` は tests 内の Playwright テストを実行します。画面操作や IndexedDB、JSON 復元はこちらで検証します。コードを変更したら先に `pnpm build` を実行してください。

## Biome でコードを確認する

Lint、整形、import の整理をプロジェクトで固定した Biome に統一します。TypeScript の型チェックは `pnpm typecheck` で別途実行します。

| コマンド         | 用途                                             |
| ---------------- | ------------------------------------------------ |
| `pnpm check`     | ファイルを変更せずに Lint、整形、import 順を確認 |
| `pnpm check:fix` | 安全な自動修正、整形、import 整理を適用          |
| `pnpm format`    | 整形だけを適用                                   |
| `pnpm ci:check`  | CI 用に書き込みなしで一括検証                    |

変更を適用したら `git diff` で対象を確認してください。スペース2個、LF、行幅100を基本とし、JavaScript・TypeScript はセミコロンと末尾カンマを付け、文字列はシングルクォート、JSX 属性はダブルクォートを使います。[設定](biome.json) では Hooks の呼び出し位置と依存配列、明示的な any を検査します。生成物は .gitignore と Biome の除外設定で対象外にします。

## Git の運用

GitHub Flow を採用します。最新の `main` から変更目的ごとにブランチを作り、プルリクエスト（PR）で取り込みます。

- ブランチ名は `feat/123-workout-history` のように目的、関連 Issue 番号、英語の概要を組み合わせます。Issue がなければ番号は省略できます。
- コミットメッセージと PR タイトルは Conventional Commits 形式に統一します。種別と任意のスコープは英語、説明は日本語で書きます。例は `fix(timer): 休憩タイマーの残り時間を復元する` です。コミットの本文も日本語で書きます。
- Issue と PR 本文は日本語で記載し、この PR で完了する Issue には `Closes #番号`、関連するだけの Issue や一部のみ対応する Issue には `Refs #番号` を使います。
- レビューと動作確認を終えた PR は Squash and merge で取り込みます。最終コミットの件名には PR タイトルを使います。
- 利用者に影響する PR では package.json の version と CHANGELOG.md を一緒に更新してください。文書・CI・内部整理だけの PR では据え置きます。マージ後に CI と本番配信の確認が済むと、更新した版が自動公開されます。
- リリースには Semantic Versioning を採用し、タグは `vX.Y.Z` 形式にします。[変更履歴](CHANGELOG.md)の更新、互換性の判断、公開と検証は[リリース手順](docs/release.md)を参照してください。

## 技術選定を提案する

保存形式や主要ライブラリなど長期的な影響がある変更では、[ADR の索引と運用](docs/adr/README.md) を確認してください。[テンプレート](docs/adr/template.md) を次の連番で複製し、背景、代替案、判断理由、不利益を日本語で記載します。索引に追加して関連 Issue と PR から参照し、レビュー後に採用状態と実装状況を別々に更新します。
