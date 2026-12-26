# OpenTore の検証結果

Node.js 24.22.1、pnpm 11.28.0 と macOS の Google Chrome を使用。Playwright の `CHROMIUM_PATH` にインストール済みの Chrome を指定し、iPhone 13 相当の画面サイズとタッチ設定で実行しました。

| コマンド | 結果 |
| --- | --- |
| `pnpm dev` | ホーム画面の表示と Service Worker の未登録を確認 |
| `pnpm typecheck` | 成功 |
| `pnpm build` | Vite による dist/ への静的出力とプリキャッシュ生成に成功 |
| `pnpm test` | pnpm preview で 3 件すべて成功 |

1. ルーティン開始、セット入力、タイマー、再読み込み、履歴、前回値の引き継ぎ、オフライン復元
2. ルーティン作成・編集、カスタム種目、JSON バックアップの書き出しと復元
3. タイトル・画面・日本語設定・テーマ色・アイコン・マニフェストの名称と、既存の IndexedDB からの履歴・メモ・ルーティン・前回値の読み込み

実機の iOS Safari、ホーム画面への追加、画面ロック時の通知は未検証です。
