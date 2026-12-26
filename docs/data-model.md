# OpenTore のデータモデル

[設計方針](architecture.md) のうち、記録の保存と復元を扱います。前半は [型と検証](../src/models/model.ts)、[永続化](../src/db/db.ts)、[画面の更新処理](../src/App.tsx) に基づく現行仕様です。末尾の4ストアは [#9](https://github.com/ossan-engineer/opentore/issues/9) の移行案です。

## 現行の保存単位

IndexedDB のデータベース名は `repbase-v1`、Dexie のスキーマは `version(1).stores({ snapshots: 'id' })` です。主キーは文字列の `id` で、通常は1行 `{ id: 'local', state: State }` を使います。初回は行がなければサンプルルーティンを含む初期値を保存します。更新時は状態全体を順番に put します。別タブの更新を統合する処理はありません。

```mermaid
flowchart TD
    S["State"] -->|active 0..1| W["Workout"]
    S -->|history 0..n| W
    S -->|routines 0..n| R["Routine"]
    S -->|rest 0..1| T["休憩タイマー"]
    W -->|exercises| E["Exercise"]
    R -->|exercises| E
    E -->|sets| A["SetEntry"]
```

矢印は値の埋め込みを表します。種目とセットの順序は配列順です。ルーティンから開始すると、種目・セットを新しい ID で複製し、セットの完了フラグを解除します。現行の種目 ID は種目マスタへの外部キーではありません。

## v1 の必須項目と単位

`?` の付いた項目だけ省略できます。null 許容のキーも必須です。時刻は Unix 時間のミリ秒、休憩の長さは秒です。

| 型       | キー                        | 値と制約                                                                      |
| -------- | --------------------------- | ----------------------------------------------------------------------------- |
| State    | version                     | 数値の 1。JSON の形式を識別する                                               |
| State    | active / history / routines | Workout または null、Workout の配列、Routine の配列                           |
| State    | rest / restSeconds          | タイマーまたは null、既定の休憩秒数。初期値120、復元時は有限数で15以上600以下 |
| タイマー | end / duration              | 終了時刻と設定した長さ。どちらも有限数。延長時は15秒加算                      |
| Routine  | id / name / exercises       | 文字列 ID、文字列名、Exercise の配列                                          |
| Workout  | id / name / exercises       | Routine と同じ形。独立した記録として保存                                      |
| Workout  | startedAt / finishedAt?     | 開始時刻と終了時刻。復元時は有限数                                            |
| Exercise | id / name / note / sets     | 文字列 ID、文字列名、文字列メモ、SetEntry の配列                              |
| SetEntry | id / weight / reps / rir    | すべて文字列。重量は kg、回数は回、RIR は余力回数                             |
| SetEntry | done / warmup               | 完了・ウォームアップを示す真偽値                                              |

- 完了セットは重量・回数を空欄にできません。数値化した重量は有限の非負数、回数は正の整数、RIR は空文字または数値化して 0〜10 の整数です。未完了セットには入力途中の文字列も保存できます。
- アプリは新規 ID に UUID を使います。復元時の `isState` は文字列であることを検査しますが、UUID の形式・一意性、時刻の前後関係、履歴の終了時刻の有無までは検査しません。
- 残り秒数は終了時刻から再計算します。終了済みなら 0、上限は duration です。タイマーの表示値は保存しません。

## 記録の確定と集計

完了セットが1件以上あると終了できます。完了セットだけを残し、空になった種目を除いて終了時刻を設定し、履歴の先頭に追加します。active と rest は null に戻ります。

完了数にはウォームアップを含めます。総重量は完了した通常セットの重量と回数の積を合計します。前回値は履歴を終了時刻の降順で調べ、前後の空白と大文字小文字を無視して同名の完了セットが見つかった最初の記録を使います。

## JSON バックアップ

書き出すのは State 本体です。IndexedDB の外側の id と state は含みません。以下は通常セットを1件終えて2件目を入力中の架空の例です。

```json
{
  "version": 1,
  "active": {
    "id": "demo-workout",
    "name": "サンプル",
    "startedAt": 1700000000000,
    "exercises": [
      {
        "id": "demo-exercise",
        "name": "スクワット",
        "note": "",
        "sets": [
          { "id": "a", "weight": "40", "reps": "8", "rir": "2", "done": true, "warmup": false },
          { "id": "b", "weight": "40", "reps": "", "rir": "", "done": false, "warmup": false }
        ]
      }
    ]
  },
  "history": [],
  "routines": [],
  "rest": { "end": 1700000180000, "duration": 120 },
  "restSeconds": 120
}
```

復元は JSON 解析と `isState` の検証を通過した後、利用者の確認で全状態を置換します。上の例を復元すると既存の履歴とルーティンは空になります。現在のデータを先に書き出してください。キャンセルや検証失敗では置換しません。別のオリジンや端末には自動で引き継がれません。

## 移行案と互換性の確認項目

次の構成は未実装です。IndexedDB のスキーマ番号と JSON の version は独立して管理します。物理的な保存単位を変えるだけなら JSON の形式を変える必要はありません。

| 移行先   | v1 からの対応                                                        | キー案          |
| -------- | -------------------------------------------------------------------- | --------------- |
| workouts | active があればその記録と history の各記録。種目とセットは配列のまま | ワークアウト ID |
| routines | routines の各要素                                                    | ルーティン ID   |
| session  | active の ID または null、rest の終了時刻と長さ                      | current         |
| settings | restSeconds                                                          | preferences     |

1. 同じ DB 名で Dexie のバージョンを上げます。既存行がある場合は読み取りと検証を行い、ID 重複などで欠落する場合は処理を中止します。読み取り失敗を初回起動として扱いません。
2. 変換と書き込みをアップグレードトランザクションで行い、エラー時は例外を伝播してロールバックします。移行成功前に既存行を破棄しません。
3. 旧 JSON の読み込みを維持します。形式変更時は新しい version と変換処理を用意し、未知の形式では書き込み前に停止します。
4. 初回・既存・失敗後の再試行を検証します。入力中の値、休憩終了時刻、メモ、表示順、件数、前回値、集計が保たれ、再起動や JSON の往復で重複しないことを確認します。
5. 移行後の終了操作では、記録の確定と session の解除を同じトランザクションで行います。失敗時には進行中の記録から再開できることを確認します。
