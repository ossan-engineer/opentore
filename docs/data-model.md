# OpenTore のデータモデル

[設計方針](architecture.md) のうち、記録の保存と復元を扱います。[型と検証](../src/models/model.ts)、[バックアップ変換](../src/models/storage.ts)、[永続化](../src/db/db.ts) を参照してください。

## IndexedDB の保存単位

DB 名は `repbase-v1`、Dexie のバージョンは 3 です。各ストアの主キーは文字列の `id` です。

| ストア   | キー            | 内容                                                    |
| -------- | --------------- | ------------------------------------------------------- |
| workouts | ワークアウト ID | position と value（Workout）。進行中も履歴も1件ずつ保存 |
| routines | ルーティン ID   | position と value（Routine）                            |
| session  | current         | activeId（進行中の ID または null）と rest              |
| settings | preferences     | restSeconds、任意の restEnabled                         |

position の昇順で元の配列を復元します。新規ワークアウトは先頭、ルーティンは末尾に追加し、削除時は欠番を詰めません。終了時刻が同じ場合も順序を保持します。進行中かどうかは activeId で判定します。

[画面側](../src/App.tsx) は保存を順に実行し、最後に保存できた状態と次の状態を比較します。重量などの入力時は進行中の行だけを更新します。終了時は同じ行を完了記録に更新し、同一トランザクションで activeId と rest を null にします。失敗時は両方の変更を取り消します。複数タブの同時編集を統合する機能はありません。

## 旧 DB からの移行

初回起動時に Dexie v2 で旧 `snapshots/local` を検証して4ストアに分割し、v3 で snapshots を削除します。両段階は同じアップグレードトランザクション内で実行します。想定外の行、形式不正、ID 重複、書き込み失敗があれば旧 DB を維持し、初期値では上書きしません。4ストアがすべて空のときだけサンプルルーティンを登録します。

[4ストアへの移行時](https://github.com/ossan-engineer/opentore/pull/38)には、v0.2.0 で架空のセットを完了し、同じオリジンで新版を開きました。移行前後の JSON でワークアウト、ルーティン、進行中 ID、タイマー、既定の休憩秒数が一致することを確認しました。現在の回帰テストは[保存処理の E2E](../tests/e2e/storage.spec.ts)を参照してください。

## 画面で使う State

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

矢印は値の埋め込みを表します。種目とセットの順序は配列順です。ルーティンから開始すると、種目・セットを新しい ID で複製し、セットの完了フラグを解除します。複製しても種目を識別する exerciseId は維持します。

## 種目と旧データの対応

- Exercise.id はルーティンやワークアウト内の個々の行を識別します。Exercise.exerciseId は種目を識別する空でない文字列です。[標準種目](../src/models/catalog.ts) は固定 ID、日本語名、英語名、部位を持ちます。新規カスタム種目には `custom:` に UUID を付けます。
- DB と JSON の読み込み時に exerciseId がない場合だけ、前後の空白と大文字小文字を無視して旧英語名と完全一致するものを日本語名と固定 ID に対応づけます。旧標準名とまったく同じ名前で作成した種目は区別できません。
- それ以外の旧種目には `custom:` と元の行 ID を使います。同名でも別の行は自動で結びつけません。カスタム種目を再利用するときは履歴やルーティンから候補を選択します。
- 変換は読み込み時に行い、DB を一括更新しません。次の保存対象となった行と JSON 書き出しに ID を含めます。改名時も過去の履歴の表示名は書き換えません。

## v1 の必須項目と単位

`?` の付いた項目だけ省略できます。null 許容のキーも必須です。時刻は Unix 時間のミリ秒、休憩の長さは秒です。

| 型       | キー                        | 値と制約                                                                              |
| -------- | --------------------------- | ------------------------------------------------------------------------------------- |
| State    | version                     | 数値の 1。JSON の形式を識別する                                                       |
| State    | active / history / routines | Workout または null、Workout の配列、Routine の配列                                   |
| State    | rest / restSeconds          | タイマーまたは null、既定の休憩秒数。初期値120、復元時は有限数で15以上600以下         |
| State    | restEnabled?                | 休憩タイマーの有効・無効。省略された旧データは有効として扱う                          |
| タイマー | end / duration              | 終了時刻と設定した長さ。どちらも有限数。延長時は15秒加算                              |
| Routine  | id / name / exercises       | 文字列 ID、文字列名、Exercise の配列                                                  |
| Workout  | id / name / exercises       | Routine と同じ形。独立した記録として保存                                              |
| Workout  | routineId?                  | 開始元のルーティンID。空からの開始は null、旧記録では省略。削除後も履歴は独立して保持 |
| Workout  | startedAt / finishedAt?     | 開始時刻と終了時刻。復元時は有限数                                                    |
| Exercise | id / name / note / sets     | 文字列 ID、文字列名、文字列メモ、SetEntry の配列                                      |
| SetEntry | id / weight / reps / rir    | すべて文字列。重量は kg、回数は回、RIR は余力回数                                     |
| SetEntry | rirPrefilled?               | 未編集の初期値であれば true。項目がない既存データは入力済みとして扱う                 |
| SetEntry | done / warmup               | 完了・ウォームアップを示す真偽値                                                      |

- 完了セットは重量・回数を空欄にできません。数値化した重量は有限の非負数、回数は正の整数、RIR は空文字または数値化して 0〜10 の整数です。未完了セットには入力途中の文字列も保存できます。
- アプリは新規 ID に UUID を使います。復元時の `isState` は文字列であることを検査しますが、UUID の形式・一意性、時刻の前後関係、履歴の終了時刻の有無までは検査しません。
- 残り秒数は終了時刻から再計算します。終了済みなら 0、上限は duration です。タイマーの表示値は保存しません。

## 記録の確定と集計

完了セットが1件以上あると終了できます。完了セットだけを残し、空になった種目を除いて終了時刻を設定し、履歴の先頭に追加します。active と rest は null に戻ります。

完了数にはウォームアップを含めます。総重量は完了した通常セットの重量と回数の積を合計します。前回値は履歴を終了時刻の降順で調べ、同じ exerciseId の完了セットが見つかった最初の記録を使います。その記録内でウォームアップと通常セットを別々に数え、各区分の先頭から順に今回の行に対応させます。対応するセットがない場合は表示も空欄の補完も行わず、古い記録にはさかのぼりません。完了時に空欄を補完するのは重量と回数だけです。

RIR は新しいセットの初期値に前回値を使い、該当する値がなければ空文字にします。W の切り替えや行の追加・削除・復元では、未編集の初期値だけを対応し直します。RIR を編集したときやセット完了時には `rirPrefilled` を解除します。意図的に消した空文字は未記録として扱い、入力した `"0"` と区別します。

## JSON バックアップ

書き出しは version 2 です。workouts は進行中の記録があれば先頭に置き、その後に履歴を並べます。routines も配列です。DB 内部の position は含めません。

```json
{
  "version": 2,
  "workouts": [],
  "routines": [],
  "session": { "id": "current", "activeId": null, "rest": null },
  "settings": { "id": "preferences", "restSeconds": 120, "restEnabled": true }
}
```

旧版の version 1（State 本体）も読み込めます。restEnabled のない旧データはタイマーを有効にします。旧版のアプリはこの設定を扱わないため、旧版で開いた場合はタイマーが有効になります。以下は通常セットを1件終えて2件目を入力中の架空の例です。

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

復元時は両形式を State に変換し、型と値に加えてワークアウト間、ルーティン間の ID 重複を検査します。存在しない activeId や未知の version は拒否します。確認後、履歴を含む全記録を置き換えます。旧アプリでは新形式の JSON を読み込めないため、移行前のバックアップは保管してください。

## 再読み込み時の入力保護

進行中の記録と休憩タイマーは、IndexedDB への保存が完了するまで同じタブの sessionStorage に一時保存します。再読み込み時に形式と対象を検証し、同じ記録または保存前の新規開始分だけを再保存します。履歴とバックアップの形式は変わりません。タブを閉じた場合や一時保存を利用できない環境では、IndexedDB に保存済みの内容が復元対象です。
