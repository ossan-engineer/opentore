# OpenTore 変更履歴

## 未リリース

## 0.1.1

開発・設計ドキュメントを整備しました。トレーニングの記録方法、保存形式、バックアップ形式に変更はありません。既存データの移行は不要です。

### 追加

- [開発エージェント向けガイド](AGENTS.md) に、作業範囲、検証手順、記録の保護方針をまとめました（[#20](https://github.com/ossan-engineer/opentore/pull/20)）。
- [技術選定記録](docs/adr/README.md) に12件の判断理由と実装状況を記載し、新しい決定を記録するテンプレートを追加しました（[#21](https://github.com/ossan-engineer/opentore/pull/21)）。
- [データモデル仕様書](docs/data-model.md) に、現在の保存構造、JSON の復元例、今後の移行案をまとめました（[#22](https://github.com/ossan-engineer/opentore/pull/22)）。

### 変更

- 開発用の Node.js を [24.22.1](.node-version) に固定し、[セットアップ手順](README.md) を更新しました（[#23](https://github.com/ossan-engineer/opentore/pull/23)）。
- 開発用のパッケージ管理を npm から pnpm 11.28.0 に移行しました。依存関係のインストールには `pnpm install --frozen-lockfile` を使います（[#24](https://github.com/ossan-engineer/opentore/pull/24)）。
