# OpenTore 変更履歴

## 未リリース

## 0.2.0

### 利用者向けの変更

- [公開サイト](https://opentore-gamma.vercel.app/) で利用できるようになりました。設定画面から配信中のバージョンのソースコードとライセンスを確認できます（[#31](https://github.com/ossan-engineer/opentore/pull/31)）。
- Service Worker を廃止しました。起動や再読み込みにはインターネット接続が必要です。旧版の登録は自動で解除されます（[#27](https://github.com/ossan-engineer/opentore/pull/27)）。

記録の保存形式と JSON バックアップの形式は変わりません。同じブラウザ・同じオリジンでは記録を引き継げます。別の端末や配信ドメインへ移る場合は、移行元の設定画面で JSON を書き出し、移行先で復元してください。

### 開発・運用の変更

- Next.js から Vite ベースの React SPA に移行し、画面を機能別に分割しました（[#26](https://github.com/ossan-engineer/opentore/pull/26)、[#32](https://github.com/ossan-engineer/opentore/pull/32)）。
- Biome と Vitest を導入し、GitHub Actions で静的チェック、単体テスト、ビルド、E2E テストを実行するようにしました（[#28](https://github.com/ossan-engineer/opentore/pull/28)、[#29](https://github.com/ossan-engineer/opentore/pull/29)、[#30](https://github.com/ossan-engineer/opentore/pull/30)）。
- Vercel による PR プレビューと main の自動デプロイを設定しました（[#31](https://github.com/ossan-engineer/opentore/pull/31)）。
- Renovate による依存関係の週次更新を設定し、開発用の Node.js を 24.24.0 に更新しました（[#33](https://github.com/ossan-engineer/opentore/pull/33)、[#36](https://github.com/ossan-engineer/opentore/pull/36)）。

## 0.1.1

開発・設計ドキュメントを整備しました。トレーニングの記録方法、保存形式、バックアップ形式に変更はありません。既存データの移行は不要です。

### 追加

- [開発エージェント向けガイド](AGENTS.md) に、作業範囲、検証手順、記録の保護方針をまとめました（[#20](https://github.com/ossan-engineer/opentore/pull/20)）。
- [技術選定記録](docs/adr/README.md) に12件の判断理由と実装状況を記載し、新しい決定を記録するテンプレートを追加しました（[#21](https://github.com/ossan-engineer/opentore/pull/21)）。
- [データモデル仕様書](docs/data-model.md) に、現在の保存構造、JSON の復元例、今後の移行案をまとめました（[#22](https://github.com/ossan-engineer/opentore/pull/22)）。

### 変更

- 開発用の Node.js を [24.22.1](.node-version) に固定し、[セットアップ手順](README.md) を更新しました（[#23](https://github.com/ossan-engineer/opentore/pull/23)）。
- 開発用のパッケージ管理を npm から pnpm 11.28.0 に移行しました。依存関係のインストールには `pnpm install --frozen-lockfile` を使います（[#24](https://github.com/ossan-engineer/opentore/pull/24)）。
