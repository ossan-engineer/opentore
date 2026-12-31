# OpenTore 変更履歴

[リリース手順](docs/release.md)に沿って、各バージョンの変更内容と更新時の注意点を記載します。

## 未リリース

## 0.29.0

### 更新前の注意

- ウォームアップも総重量に含めます。0.28.0 以前に保存した記録も再集計するため、ホームや履歴で確認する総重量が増える場合があります。記録と JSON バックアップの形式は変わりません。移行は不要です（[#314](https://github.com/ossan-engineer/opentore/issues/314)）。

### 追加

- 保存完了画面で「トレーニング詳細」を開くと、種目ごとのセットとメモを確認できます。コピーと閉じるボタンは下部に固定しました。
- 終了確認・保存完了・履歴詳細・Markdown に所要時間、完了セット数、総レップ数、総重量を表示します。

## 0.28.0

### 更新前の注意

- 0.14.0〜0.27.30 の履歴詳細と履歴一括出力で利用できたプレーンテキストのコピーと .txt 保存を終了します。.txt が必要な場合は更新前に書き出してください。更新後は Markdown のコピーと .md 保存が使えます。既存の記録や JSON バックアップに変更はなく、データ移行は不要です（[#312](https://github.com/ossan-engineer/opentore/issues/312)）。

### 追加

- トレーニングの保存後に記録名・経過時間・完了セット数・総重量を表示し、今回の記録をそのまま Markdown でコピーできるようにしました。

## 0.27.30

### 修正

- キーボードを開いたままスクロールすると、入力中の欄まで画面が戻ることがある問題を修正しました。更新時の操作は不要です（[#311](https://github.com/ossan-engineer/opentore/pull/311)）。

## 0.27.29

### 改善

- ホームの「前回の記録」をカード全体で選択でき、キーボードでも詳細を開けるようにしました。更新時の操作は不要です（[#305](https://github.com/ossan-engineer/opentore/pull/305)）。

## 0.27.28

### 改善

- キーボードの表示中に同じ画面サイズが繰り返し通知されたときの再描画を減らしました。更新時の操作は不要です（[#302](https://github.com/ossan-engineer/opentore/pull/302)）。

## 0.27.27

### 改善

- 履歴一覧で日付の表示処理をまとめ、記録が多いときの負荷を減らしました。更新時の操作は不要です（[#301](https://github.com/ossan-engineer/opentore/pull/301)）。

## 0.27.26

### 改善

- トレーニングの入力時に、折りたたんだ種目の前回値や次の種目を探す処理を省きました。更新時の操作は不要です（[#291](https://github.com/ossan-engineer/opentore/pull/291)）。

## 0.27.25

### 修正

- スマートフォンのホーム画面から起動したとき、画面上端のぼかしがロゴに重なりにくいようヘッダーの上に余白を追加しました。更新時の操作は不要です（[#286](https://github.com/ossan-engineer/opentore/issues/286)）。

## 0.27.24

### 修正

- 履歴が日時順に並んでいないバックアップを復元しても、ホームの「次のおすすめ」が終了時刻順にルーティンを判定するように修正しました。更新時の操作は不要です（[#263](https://github.com/ossan-engineer/opentore/pull/263)）。

## 0.27.23

### 改善

- 設定の「アプリ情報」にあるソースコードとライセンスに外部リンクアイコンを付けました。どちらも新しいタブで開くため、元のタブで記録を続けられます。

## 0.27.22

### 改善

- 設定画面でソースコードとライセンスのリンクをまとめた見出しを「OpenTore」から「アプリ情報」に変更しました。

## 0.27.21

### 修正

- 種目名の前後に空白があると、同じ名前のカスタム種目を新規登録できる問題を修正しました。登録済みの種目や記録はそのまま残ります。

## 0.27.20

### 改善

- 設定画面ではヘッダーにだけバージョンを表示し、アプリ情報から重複する表示を削除しました。

## 0.27.19

### 改善

- ルーティン、履歴、設定でも、ヘッダーの OpenTore の隣にバージョンを表示するようにしました。

## 0.27.18

### 修正

- ホームの「前回の記録」に、保存順にかかわらず現在までの最新の記録を表示します。「直近7日間」から未来の記録を除き、終了日時のない旧記録は開始日時で集計します。

## 0.27.17

### 改善

- トレーニング中も画面上部に OpenTore のロゴとバージョンを表示します。スクロール時は引き続き休憩タイマーだけが上部に残ります。

## 0.27.16

### 修正

- トレーニングとルーティン編集で、長押しして種目が浮いてから並べ替えられるようにし、スクロール中の誤操作を防ぎました。更新時の操作は不要です。 [#209](https://github.com/ossan-engineer/opentore/pull/209)

## 0.27.15

### 修正

- トレーニング中に設定などの別タブからホームに戻ると、種目の折りたたみ状態とスクロール位置が元に戻るようにしました。

## 0.27.14

### 改善

- 記録中に前回の重量や回数を表示するとき、履歴を繰り返し並べ替える負荷を減らしました。履歴詳細のセット番号も種目ごとにまとめて計算します。

## 0.27.13

### 改善

- 経過時間や休憩タイマーの更新時に、セット入力欄や履歴を繰り返し描画する負荷を減らしました。

## 0.27.12

### 改善

- ホームのOpenToreの横にバージョンを再表示しました。記録中のヘッダーはそのままで、設定からも確認できます。

## 0.27.11

### 改善

- 種目名の横のごみ箱からセットを選んで削除できるようにしました。左スワイプでも削除できます。「トレーニングを破棄」は終了ボタンの直下に移しました。

## 0.27.10

### 改善

- 入力が揃うとセットの完了ボタンが有効になります。前回の重量・回数で補える場合は空欄のまま完了でき、不正な値を入力した欄は赤く表示します。

## 0.27.9

### 改善

- 休憩タイマーの待機表示を「終了」の左の時計アイコンにまとめました。タップすると手動で開始できます。

## 0.27.8

### 改善

- 初めて開くときにホーム画面のスタイルを HTML と一緒に受け取り、画面が表示されるまでの通信待ちを減らしました。更新前の操作は不要です（[#180](https://github.com/ossan-engineer/opentore/issues/180)）。

## 0.27.7

### 改善

- 記録中の見出しと進捗をコンパクトにし、トレーニング名の横に終了ボタンを配置しました。バージョンは設定で確認できます。

## 0.27.6

### 改善

- 再訪時に変更のない JavaScript と CSS をブラウザから読み込み、通信待ちを短くしました。更新版の確認は引き続き自動で行います。利用者の操作は不要です（[#179](https://github.com/ossan-engineer/opentore/issues/179)）。

## 0.27.5

### 改善

- 記録中の空のメモ欄は「セットを追加」の横の「メモ」から開けます。入力済みのメモと前回メモは引き続き表示します。

## 0.27.4

### 改善

- セットのスワイプ削除と種目の並べ替えの説明を、記録画面とルーティン編集の「？」から確認できるようにしました。

## 0.27.3

### 改善

- セットのコピーを入力中の行の「直前と同じ」にまとめました。前回の重量・回数は空欄のまま完了すると引き継ぎます。

## 0.27.2

### 改善

- 起動時にホーム画面の外枠を先に表示し、通信が遅いときの白い画面を短くしました。記録の読み込みが終わると操作できます。保存形式は変わらず、更新前の操作は不要です（[#167](https://github.com/ossan-engineer/opentore/issues/167)）。

## 0.27.1

### 改善

- トレーニングとルーティンの並べ替えで、つかんだカードが指に追従し、周りの種目が移動先を空けるようにしました。

## 0.27.0

### 更新前の注意

- ダークモードを終了し、端末の明暗設定にかかわらずライトモードで表示します。記録や設定はそのまま使えます。更新前の操作は不要です（[#166](https://github.com/ossan-engineer/opentore/issues/166)）。

## 0.26.2

### 改善

- ホーム画面に追加したときのアイコンを、ヘッダーと同じ斜めのダンベルに統一しました（[#161](https://github.com/ossan-engineer/opentore/issues/161)）。

## 0.26.1

### 改善

- トレーニングとルーティン編集で、種目をドラッグしている間は種目名だけの一覧に切り替わります。指を離すと元の開閉状態に戻り、移動した種目を確認できます（[#158](https://github.com/ossan-engineer/opentore/issues/158)）。

## 0.26.0

### 追加

- ホームの「次のおすすめ」から、前回の次によく行うルーティンを開始できます。傾向が分からないときは一覧順で提案します（[#156](https://github.com/ossan-engineer/opentore/issues/156)）。

## 0.25.0

### 更新前の注意

- 0.23.0〜0.24.0 の専用テンキーを廃止しました。更新前にテンキーで入力中の値は「反映」を押してください。更新後は重量・回数・RIR の欄をタップして端末のキーボードで直接入力します。重量と回数の増減ボタンは引き続き使えます。保存済みの記録に変更はなく、移行作業は不要です（[#154](https://github.com/ossan-engineer/opentore/issues/154)）。

## 0.24.0

### 追加

- 端末の設定に合わせてライトモードとダークモードが自動で切り替わります（[#146](https://github.com/ossan-engineer/opentore/issues/146)）。

## 0.23.0

### 追加

- 記録画面で「専用テンキー」をオンにすると、画面下で重量・回数・RIR を続けて入力し、まとめて反映できます（[#145](https://github.com/ossan-engineer/opentore/issues/145)）。

## 0.22.0

### 追加

- ホームで最近のルーティンをすぐ開始でき、今週の実施日がわかります。他のタブからも「記録を再開」で戻れます（[#144](https://github.com/ossan-engineer/opentore/issues/144)）。

## 0.21.2

### 改善

- スマホのキーボードで表示が狭くなると下部ナビを隠し、入力欄と増減ボタンが見える位置に調整します（[#143](https://github.com/ossan-engineer/opentore/issues/143)）。

## 0.21.1

### 修正

- 最近使ったルーティンも「ルーティンから開始」に含め、一覧の先頭3件をいつも同じ順序で選べるようにしました（[#148](https://github.com/ossan-engineer/opentore/issues/148)）。

## 0.21.0

### 追加

- 全体と種目ごとの進捗を表示し、種目を折りたたんだり次の未完了種目へ移動したりできます（[#142](https://github.com/ossan-engineer/opentore/issues/142)）。

## 0.20.0

### 追加

- 重量・回数の入力欄を選ぶと、重量を2.5kg・5kgずつ、回数を1回ずつ増減できます（[#135](https://github.com/ossan-engineer/opentore/issues/135)）。

## 0.19.0

### 追加

- 休憩タイマーを1行にまとめ、休憩中に15秒短縮できるようにしました（[#134](https://github.com/ossan-engineer/opentore/issues/134)）。

## 0.18.2

### 改善

- ホームの「ルーティンから開始」は最大3件まで表示します。4件目以降は「すべて」から選べます（[#137](https://github.com/ossan-engineer/opentore/issues/137)）。

## 0.18.1

### 改善

- 入力中または次のセットを強調し、完了行を短くしました。SET・RIR・自重の説明は種目名の横の「？」で確認できます（[#133](https://github.com/ossan-engineer/opentore/issues/133)）。

## 0.18.0

### 追加

- 同じ区分の前回・直前セットから、手入力した値を残して重量・回数・RIR をコピーできます（[#132](https://github.com/ossan-engineer/opentore/issues/132)）。

## 0.17.1

### 改善

- セット行の「×」をなくし、重量・回数・RIR の入力欄と完了ボタンを広げました。左スワイプで削除でき、必要な場合は「その他の操作」から削除ボタンを表示できます（[#130](https://github.com/ossan-engineer/opentore/issues/130)、[#131](https://github.com/ossan-engineer/opentore/pull/131)）。

## 0.17.0

### 追加

- トレーニング中にセット行を左にスワイプして削除できます。削除直後は「元に戻す」で復元できます（[#128](https://github.com/ossan-engineer/opentore/issues/128)、[#129](https://github.com/ossan-engineer/opentore/pull/129)）。

## 0.16.0

### 追加

- トレーニング中に種目名をドラッグして、今回の種目の順番を変更できます（[#124](https://github.com/ossan-engineer/opentore/issues/124)、[#125](https://github.com/ossan-engineer/opentore/pull/125)）。元のルーティンの順番は変わりません。
- ルーティン編集ではカードの余白をドラッグできます。どちらの画面でも移動中の種目名と移動先の番号が表示されます。

## 0.15.0

### 追加

- スマートフォンで画面の一番上から下に引き、「離して更新」と表示されたら指を離すとページを再読み込みできます。

## 0.14.0

### 追加

- 履歴の全件または詳細で開いた1件を、プレーンテキスト（.txt）か Markdown（.md）でコピーまたはファイル保存できます（[#122](https://github.com/ossan-engineer/opentore/issues/122)、[#123](https://github.com/ossan-engineer/opentore/pull/123)）。

## 0.13.0

### 追加

- ルーティンの作成・編集で、種目のハンドルをドラッグして順番を変更できます（[#120](https://github.com/ossan-engineer/opentore/issues/120)、[#121](https://github.com/ossan-engineer/opentore/pull/121)）。従来の「順番」欄も引き続き使えます。

## 0.12.0

### 追加

- 設定で休憩タイマーをオフにできます（[#118](https://github.com/ossan-engineer/opentore/issues/118)、[#119](https://github.com/ossan-engineer/opentore/pull/119)）。これまでの休憩時間は保持されます。

## 0.11.2

### 修正

- ウォームアップを除いて通常セットを1から番号表示します（[#116](https://github.com/ossan-engineer/opentore/issues/116)、[#117](https://github.com/ossan-engineer/opentore/pull/117)）。既存の記録にも反映され、データ移行は不要です。

## 0.11.1

### 修正

- セットの入力・完了直後に同じタブを再読み込みすると変更が失われる問題を修正しました（[#110](https://github.com/ossan-engineer/opentore/issues/110)）。データ移行は不要です。

## 0.11.0

### 追加

- ルーティンの各種目で移動先の順番を選び、並べ替えられるようにしました（[#95](https://github.com/ossan-engineer/opentore/issues/95)）。データ移行は不要です。

## 0.10.0

### 追加

- 最近使ったルーティンをホームの集計より上から開始できるようにしました（[#94](https://github.com/ossan-engineer/opentore/issues/94)）。データ移行は不要です。

## 0.9.3

### 変更

- 種目追加時に既存の候補とカスタム種目の新規登録を区別しました（[#93](https://github.com/ossan-engineer/opentore/issues/93)）。データ移行は不要です。

## 0.9.2

### 変更

- 自重の重量を0kgと案内し、重量が未入力のときは該当欄にエラーを表示します（[#92](https://github.com/ossan-engineer/opentore/issues/92)）。データ移行は不要です。

## 0.9.1

### 変更

- 記録画面にWとRIRの説明を加え、セット数の表記と確認ボタンの文言を整えました（[#91](https://github.com/ossan-engineer/opentore/issues/91)）。データ移行は不要です。

## 0.9.0

### 追加

- 同じ種目の前回メモを参照し、空のメモ欄にコピーできるようにしました（[#90](https://github.com/ossan-engineer/opentore/issues/90)）。データ移行は不要です。

## 0.8.1

### 変更

- 最終種目の下からも終了確認を開けるようにし、破棄を「その他の操作」に移しました（[#89](https://github.com/ossan-engineer/opentore/issues/89)）。データ移行は不要です。

## 0.8.0

### 追加

- 同じ種目・セット種別の直前の完了重量を空欄に適用できるようにしました（[#88](https://github.com/ossan-engineer/opentore/issues/88)）。データ移行は不要です。

## 0.7.0

### 追加

- 終了前に経過時間・完了セット数・総重量を確認できます。入力済みの未完了セットがある場合は、保存されない件数を表示します（[#87](https://github.com/ossan-engineer/opentore/issues/87)）。データ移行は不要です。

## 0.6.1

### 修正

- 前回の RIR を初期入力し、値を消して完了すると未記録として保存するようにしました。入力した 0 は記録に残ります（[#86](https://github.com/ossan-engineer/opentore/issues/86)）。過去の記録に変更はなく、データ移行は不要です。

## 0.6.0

### 追加

- 記録中に削除した直近のセットを「元に戻す」で復元できます。完了と削除のボタンの間隔も広げました（[#85](https://github.com/ossan-engineer/opentore/issues/85)）。データ移行は不要です。

## 0.5.2

### 修正

- 前回値の表示と空欄の補完で、ウォームアップ（W）と通常セットを区別するようにしました。前回の W の重量や回数が通常セットに使われる問題を修正しました（[#84](https://github.com/ossan-engineer/opentore/issues/84)）。データ移行は不要です。

## 0.5.1

### 修正

- 完了済みセットの重量・Reps・RIR を訂正しても完了状態と休憩タイマーを維持します。無効な入力は保存せず、入力欄を離れると直前の有効な値に戻ります（[#83](https://github.com/ossan-engineer/opentore/issues/83)）。データ移行は不要です。

## 0.5.0

### 追加

- ヘッダーのアプリ名の右に、利用中のバージョンを表示するようにしました（[#55](https://github.com/ossan-engineer/opentore/issues/55)）。記録の保存形式に変更はなく、データ移行は不要です。

## 0.4.2

### 変更

- ヘッダーの末尾のピリオドを削除し、アプリ名を「OpenTore」に統一しました（[#54](https://github.com/ossan-engineer/opentore/issues/54)）。記録の保存形式に変更はなく、データ移行は不要です。

## 0.4.1

記録の保存形式と JSON 形式に変更はなく、データ移行は不要です。

### 変更

- 旧 Service Worker の自動解除用スクリプトの配信を終了しました。古い画面が残る場合は[旧版からの更新](README.md#旧版からの更新)を参照してください（[#53](https://github.com/ossan-engineer/opentore/issues/53)）。
- PR のプレビューは維持し、main にマージした変更を自動で[本番](https://opentore.vercel.app/)に配信する運用に戻しました。タグの作成前に変更が反映されることがあります（[#58](https://github.com/ossan-engineer/opentore/issues/58)）。

## 0.4.0

記録の保存形式と JSON 形式に変更はありません。同じ URL で引き続き利用する場合、データ移行は不要です。別の URL に切り替える場合は、元の URL の「設定」でバックアップを書き出し、移行先で復元してください。復元先の記録は置き換わります。

### 変更

- 開発中の変更をプレビューで確認できるようにし、本番への反映をリリース時に分けました。本番の案内先は [opentore.vercel.app](https://opentore.vercel.app/) です（[#48](https://github.com/ossan-engineer/opentore/pull/48)）。

### 追加

- [セキュリティ方針](SECURITY.md)に脆弱性を非公開で報告する手順をまとめました（[#41](https://github.com/ossan-engineer/opentore/pull/41)）。
- 不具合報告・機能提案のフォームと PR テンプレートを日本語で用意し、[参加ガイド](CONTRIBUTING.md)を更新しました（[#44](https://github.com/ossan-engineer/opentore/pull/44)）。
- [行動規範](CODE_OF_CONDUCT.md)に参加時のルールと相談先を記載しました（[#45](https://github.com/ossan-engineer/opentore/pull/45)）。
- [親 Issue と子 Issue の管理方法](AGENTS.md)および[リリース手順](docs/release.md)を文書化しました（[#43](https://github.com/ossan-engineer/opentore/pull/43)、[#46](https://github.com/ossan-engineer/opentore/pull/46)）。

## 0.3.0

### 更新前の注意

同じブラウザ・同じオリジンでは、初回起動時に既存の記録を自動で移行します。更新前に「設定」から JSON バックアップを書き出して保管してください。v0.3.0 では旧形式の JSON を復元できますが、v0.2.0 以前のアプリでは新形式の JSON を読み込めません。

### 変更

- 重量や回数を入力したときは、進行中のワークアウトだけを保存します。トレーニングの終了やバックアップの復元では、保存が完了してから成功通知を表示します（[#38](https://github.com/ossan-engineer/opentore/pull/38)）。
- 標準19種目を日本語で表示し、日本語名・英語名・部位で検索できるようにしました。ルーティンで種目名を変更しても、種目 ID を使って前回値を引き継ぎます（[#39](https://github.com/ossan-engineer/opentore/pull/39)）。

旧データで標準の英語名と一致する種目は、同名のカスタム種目も含めて標準種目として扱います。それ以外の旧種目は、同じ名前でも別の記録を自動で統合しません。詳しくは[種目と旧データの対応](docs/data-model.md#種目と旧データの対応)を参照してください。

## 0.2.0

### 利用者向けの変更

- [公開サイト](https://opentore.vercel.app/) で利用できるようになりました。設定画面から配信中のバージョンのソースコードとライセンスを確認できます（[#31](https://github.com/ossan-engineer/opentore/pull/31)）。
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
