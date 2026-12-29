# OpenTore の技術選定記録

[全体設計](../architecture.md) に対応する意思決定を記録します。Accepted は方針の採用を表し、実装完了を意味しません。各文書の実装状況は記録時点のものです。進捗は関連 Issue を参照してください。

## 運用

1. 保存互換性、配信方式、主要な依存など、後から変更するコストが高い決定を対象にします。[テンプレート](template.md) を次の番号と英語の短い名前で複製し、背景、代替案、判断理由、不利益を日本語で記載します。Proposed としてこの索引に追加し、関連 Issue と PR から参照します。
2. PR で選択肢と影響をレビューし、合意したら Accepted にします。実装状況は別に更新します。
3. 後継なしで廃止する場合は Deprecated、判断を置き換える場合は新しい ADR を採用して元を Superseded にします。新旧の文書を相互リンクし、元の判断理由を残します。

## 索引

- [0001 Vite で React SPA をビルドする](0001-vite.md)
- [0002 記録をブラウザ内に保存する](0002-local-first.md)
- [0003 Dexie でワークアウト単位に保存する](0003-indexeddb.md)
- [0004 画面を機能別に配置する](0004-structure.md)
- [0005 pnpm で依存を固定する](0005-pnpm.md)
- [0006 Biome で静的解析と整形を統一する](0006-biome.md)
- [0007 Vercel で PR をプレビューする](0007-vercel.md)
- [0008 Renovate で依存更新を提案する](0008-renovate.md)
- [0009 Vitest と Playwright で検証範囲を分ける](0009-testing.md)
- [0010 AGPL-3.0-only を採用する](0010-license.md)
- [0011 React の UI に MUI を継続利用する](0011-mui.md)
- [0012 日本語で記録と開発に参加できるようにする](0012-japanese.md)
- [0013 データベースと JSON バックアップの版を分ける](0013-backup-compatibility.md)
- [0014 セットの数値入力を文字列で保持する](0014-numeric-text.md)
