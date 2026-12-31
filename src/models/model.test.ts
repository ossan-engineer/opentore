import { describe, expect, it } from 'vitest';
import {
  adjustRest,
  adjustSetValue,
  clock,
  cloneExercises,
  copySetValues,
  createPreviousLookup,
  currentWeek,
  dateLabel,
  finishWorkout,
  initial,
  isRestEnabled,
  isState,
  matchPreviousSets,
  matchRoutine,
  newExercise,
  newSet,
  nextIncompleteExercise,
  pendingSetCount,
  prefillRir,
  prepareRoutine,
  prepareWorkoutFinish,
  recommendRoutine,
  type SetEntry,
  setCount,
  setFieldPatch,
  setForCompletion,
  startExercises,
  summarizeHistory,
  totalSetCount,
  validSet,
  type Workout,
  workoutTotals,
} from './model';

function completed(overrides: Partial<SetEntry> = {}): SetEntry {
  return { ...newSet(), weight: '40', reps: '8', done: true, ...overrides };
}

function workout(sets: SetEntry[], finishedAt?: number): Workout {
  return {
    id: `workout-${finishedAt ?? 'active'}`,
    name: 'サンプル',
    startedAt: 1000,
    finishedAt,
    exercises: [{ ...newExercise('Bench Press', 0, 'barbell-bench-press'), sets }],
  };
}

it('休憩タイマーは明示的に無効にしたときだけ停止する', () => {
  expect(isRestEnabled({})).toBe(true);
  expect(isRestEnabled({ restEnabled: true })).toBe(true);
  expect(isRestEnabled({ restEnabled: false })).toBe(false);
});

describe('次の未完了種目', () => {
  const done = { ...newExercise('完了', 0), sets: [completed()] };
  const empty = newExercise('空', 0);
  const partial = { ...newExercise('途中', 0), sets: [completed(), newSet()] };
  const other = newExercise('未着手');

  it('現在の種目が未完了または空なら移動しない', () => {
    expect(nextIncompleteExercise([partial, other], 0)).toBeUndefined();
    expect(nextIncompleteExercise([empty, other], 0)).toBeUndefined();
  });

  it('完了済みと空の種目を飛ばし、表示順に選んで先頭へ折り返す', () => {
    const items = [other, done, empty, { ...done, id: 'second' }, partial];
    expect(nextIncompleteExercise(items, 1)).toBe(partial);
    expect(nextIncompleteExercise([partial, other, done], 2)).toBe(partial);
  });

  it('単一種目や全完了なら移動先がない', () => {
    expect(nextIncompleteExercise([done], 0)).toBeUndefined();
    expect(nextIncompleteExercise([done, { ...done, id: 'second' }], 0)).toBeUndefined();
  });
});

describe('ルーティンの保存', () => {
  const row = { ...newExercise(' Row ', 2), note: ' メモ ' };
  const draft = { id: 'routine', name: ' 背中　', exercises: [row, newExercise('Pull Up')] };

  it('名前や種目が不足した場合は保存できない', () => {
    expect(prepareRoutine({ ...draft, name: '　 ' })).toBeNull();
    expect(prepareRoutine({ ...draft, exercises: [] })).toBeNull();
    expect(prepareRoutine({ ...draft, exercises: [row, newExercise(' ')] })).toBeNull();
  });

  it('元のデータを変更せず、名前の前後の空白だけを取り除く', () => {
    const before = structuredClone(draft);
    expect(prepareRoutine(draft)).toEqual({
      ...before,
      name: '背中',
      exercises: [{ ...before.exercises[0], name: 'Row' }, before.exercises[1]],
    });
    expect(draft).toEqual(before);
  });
});

describe('セットの訂正', () => {
  it('未完了なら入力途中の値を保持し、完了後は不正な訂正を拒否する', () => {
    expect(setFieldPatch(newSet(), 'reps', '')).toEqual({ reps: '' });
    expect(setFieldPatch(newSet(), 'weight', '.')).toEqual({ weight: '.' });
    const entry = completed();
    expect(setFieldPatch(entry, 'weight', '')).toBeNull();
    expect(setFieldPatch(entry, 'weight', '0')).toEqual({ weight: '0' });
    expect(setFieldPatch(entry, 'reps', '0')).toBeNull();
    expect(setFieldPatch(entry, 'reps', '1.5')).toBeNull();
    expect(setFieldPatch(entry, 'reps', '1')).toEqual({ reps: '1' });
    expect(setFieldPatch(entry, 'rir', '11')).toBeNull();
  });

  it('RIRを手入力または空欄にすると補完フラグを解除する', () => {
    const entry = completed({ rir: '2', rirPrefilled: true });
    for (const rir of ['0', '']) {
      expect(setFieldPatch(entry, 'rir', rir)).toStrictEqual({ rir, rirPrefilled: undefined });
    }
    expect(entry).toMatchObject({ rir: '2', rirPrefilled: true });
  });
});

describe('セットの入力検証', () => {
  it('空欄だけを前回値で補完し、0kgと手動で消したRIRを優先する', () => {
    const prior = completed({ rir: '3' });
    const entry = newSet();
    expect(setForCompletion(entry, prior)).toMatchObject({
      weight: '40',
      reps: '8',
      rir: '',
      done: true,
    });
    expect(setForCompletion({ ...entry, weight: '0' }, prior)).toMatchObject({
      weight: '0',
      reps: '8',
    });
    expect(setForCompletion({ ...entry, reps: '0' }, prior)).toBeNull();
    expect(entry.done).toBe(false);
  });
  it.each([
    ['0', '1', ''],
    ['2.5', '8', '0'],
    ['100', '12', '10'],
  ])('重量 %s kg、%s 回、RIR「%s」を許可する', (weight, reps, rir) => {
    expect(validSet(completed({ weight, reps, rir }))).toBe(true);
  });

  it.each([
    { weight: '' },
    { weight: '  ' },
    { weight: '-0.5' },
    { weight: 'Infinity' },
    { weight: 'abc' },
    { reps: '' },
    { reps: '0' },
    { reps: '-1' },
    { reps: '1.5' },
    { reps: 'abc' },
    { rir: '-1' },
    { rir: '11' },
    { rir: '1.5' },
    { rir: 'abc' },
  ])('範囲外または不正な値 %o を拒否する', (values) => {
    expect(validSet(completed(values))).toBe(false);
    expect(setForCompletion({ ...completed(values), done: false })).toBeNull();
  });
});

describe('ワークアウトの集計', () => {
  it('空行・前回のRIRだけの行・完了行を除き、入力のある未完了行を1件ずつ数える', () => {
    const record = workout([
      newSet(),
      { ...newSet(), rir: '2', rirPrefilled: true },
      { ...newSet(), weight: '  ' },
      completed(),
    ]);
    expect(pendingSetCount(record)).toBe(0);
    const pending = workout([
      ...record.exercises[0].sets,
      { ...newSet(), weight: '0', reps: '8' },
      { ...newSet(), reps: '1' },
      { ...newSet(), rir: '0' },
      { ...newSet(), weight: '40', warmup: true, rirPrefilled: true },
    ]);
    expect(pendingSetCount(pending)).toBe(4);
  });

  it('完了セット数・総レップ数・総重量はウォームアップを含み、未完了を除く', () => {
    const base = workout([
      completed({ warmup: true }),
      completed({ weight: '12.5', reps: '4' }),
      completed({ done: false }),
    ]);
    const record = {
      ...base,
      exercises: [...base.exercises, { ...newExercise('Row', 0), sets: [completed()] }],
    };
    expect(totalSetCount(record.exercises)).toBe(4);
    expect(setCount(record)).toBe(3);
    expect(workoutTotals(record)).toMatchObject({
      completedSets: 3,
      totalReps: 20,
      totalWeight: 690,
    });
  });

  it('自重はセット数とレップ数に含め、加重した分だけ総重量に加える', () => {
    const record = workout([completed({ weight: '0' }), completed({ weight: '10' })]);
    expect(workoutTotals(record)).toMatchObject({
      completedSets: 2,
      totalReps: 16,
      totalWeight: 80,
    });
  });

  it('種目がなければ総数・完了数・総重量がゼロになる', () => {
    const empty = { ...workout([]), exercises: [] };
    expect(totalSetCount(empty.exercises)).toBe(0);
    expect(setCount(empty)).toBe(0);
    expect(workoutTotals(empty)).toMatchObject({ completedSets: 0, totalReps: 0, totalWeight: 0 });
  });

  it('開始時は新しいIDで複製し、種目と区分に対応する前回RIRを補完する', () => {
    const set = completed({ warmup: true, rir: '1' });
    const [exercise] = workout([set]).exercises;
    const routine = { id: 'routine', name: '胸', exercises: [exercise] };
    const history = [
      workout([completed({ rir: '2' }), completed({ warmup: true, rir: '4' })], 2000),
    ];
    const before = structuredClone({ routine, history });
    const [started] = startExercises(routine, history);
    expect(started.id).not.toBe(exercise.id);
    expect(started.exerciseId).toBe(exercise.exerciseId);
    expect(started.sets[0].id).not.toBe(set.id);
    expect(started.sets[0]).toMatchObject({
      weight: '40',
      reps: '8',
      warmup: true,
      done: false,
      rir: '4',
      rirPrefilled: true,
    });
    expect({ routine, history }).toEqual(before);
  });

  it('複製した種目とセットは別の ID を持ち、RIR を空欄にして未完了に戻る', () => {
    const set = completed({ warmup: true, rir: '2' });
    const [original] = workout([set]).exercises;
    const [copy] = cloneExercises([original]);
    expect(copy.id).not.toBe(original.id);
    expect(copy.sets[0].id).not.toBe(set.id);
    expect(copy.sets[0]).toMatchObject({
      weight: '40',
      reps: '8',
      rir: '',
      warmup: true,
      done: false,
    });
    expect(set.done).toBe(true);
    expect(set.rir).toBe('2');
  });
});

describe('トレーニングの終了', () => {
  it('種目がない場合や入力があっても完了セットがない場合は終了できない', () => {
    expect(prepareWorkoutFinish({ ...workout([]), exercises: [] }, 2000)).toBeNull();
    expect(prepareWorkoutFinish(workout([completed({ done: false })]), 2000)).toBeNull();
  });

  it('確認時刻と完了分だけを記録し、入力済みの未完了分を元の記録から数える', () => {
    const warmup = completed({ warmup: true });
    const regular = completed();
    const base = workout([warmup, newSet(), regular]);
    const active = {
      ...base,
      exercises: [
        ...base.exercises,
        { ...newExercise('未完了'), sets: [{ ...newSet(), weight: '0' }] },
      ],
    };
    const summary = prepareWorkoutFinish(active, 76000);
    expect(summary).toEqual({
      record: {
        ...active,
        finishedAt: 76000,
        exercises: [{ ...base.exercises[0], sets: [warmup, regular] }],
      },
      pending: 1,
      elapsedSeconds: 75,
      completedSets: 2,
      totalReps: 16,
      totalWeight: 640,
    });
    expect(active.exercises).toHaveLength(2);
    expect(active.exercises[0].sets).toHaveLength(3);
    expect(active.finishedAt).toBeUndefined();
  });

  it('確認した記録を一度だけ先頭に追加し、別の記録は終了させない', () => {
    const active = workout([completed()]);
    const older = workout([completed()], 500);
    const state = { ...initial(), active, history: [older], rest: { end: 60000, duration: 30 } };
    const record = { ...active, finishedAt: 2000 };
    const next = finishWorkout(state, record);
    expect(next).toEqual({ ...state, active: null, rest: null, history: [record, older] });
    expect(finishWorkout(next, record)).toBe(next);
    const other = { ...state, active: { ...active, id: 'other' } };
    expect(finishWorkout(other, record)).toBe(other);
    expect(state.history).toEqual([older]);
  });
});

describe('前回記録', () => {
  it('同時刻なら保存順を優先し、別の履歴を検索しても元の結果を変えない', () => {
    const first = workout([completed({ weight: '40' })], 3000);
    const second = { ...workout([completed({ weight: '60' })], 3000), id: 'second' };
    const lookup = createPreviousLookup([first, second]);
    expect(lookup('barbell-bench-press').sets[0].weight).toBe('40');
    expect(createPreviousLookup([second])('barbell-bench-press').sets[0].weight).toBe('60');
    expect(lookup('barbell-bench-press').sets[0].weight).toBe('40');
  });

  it('前回の同じ区分から RIR を初期入力し、編集済みの空欄と既存の値は保持する', () => {
    const lookup = createPreviousLookup([
      workout([completed({ warmup: true, rir: '3' }), completed({ rir: '0' })], 2000),
    ]);
    const [exercise] = workout([newSet(), newSet(), newSet()]).exercises;
    const initialized = prefillRir(exercise, lookup, true);
    expect(initialized.sets.map((s) => s.rir)).toEqual(['0', '', '']);
    const changed = prefillRir(
      {
        ...initialized,
        sets: [{ ...initialized.sets[0], warmup: true }, ...initialized.sets.slice(1)],
      },
      lookup,
    );
    expect(changed.sets.map((s) => s.rir)).toEqual(['3', '0', '']);
    const edited = {
      ...changed,
      sets: [
        { ...changed.sets[0], rir: '', rirPrefilled: undefined },
        { ...changed.sets[1], rir: '4', rirPrefilled: undefined },
        changed.sets[2],
      ],
    };
    expect(prefillRir(edited, lookup).sets.map((s) => s.rir)).toEqual(['', '4', '']);
    expect(prefillRir(exercise, lookup)).toEqual(exercise);
  });

  it('W と通常セットが混在し、本数が違っても同じ区分の順番で対応する', () => {
    const warmup = completed({ warmup: true });
    const first = completed({ weight: '70' });
    const second = completed({ weight: '65' });
    const prior = [warmup, first, second];
    const w = { ...newSet(), warmup: true };
    expect(matchPreviousSets([newSet(), newSet()], prior)).toEqual([first, second]);
    expect(matchPreviousSets([w, newSet(), w, newSet(), newSet()], prior)).toEqual([
      warmup,
      first,
      undefined,
      second,
      undefined,
    ]);
    expect(matchPreviousSets([w, newSet()], [first])).toEqual([undefined, first]);
  });

  it('直近が W のみなら通常セットに古い記録を補わず、W の重量を集計する', () => {
    const warmup = completed({ warmup: true });
    const latest = workout([warmup], 3000);
    const prior = createPreviousLookup([workout([completed()], 2000), latest])(
      'barbell-bench-press',
    ).sets;
    expect(matchPreviousSets([newSet()], prior)).toEqual([undefined]);
    expect(workoutTotals(latest).totalWeight).toBe(320);
  });

  it('履歴の順序を変えず、対象種目が完了した最新回のセットを表示順で返す', () => {
    const first = completed({ weight: '50' });
    const second = completed({ weight: '55' });
    const base = workout([first, newSet()], 3000);
    const match = {
      ...base,
      exercises: [
        ...base.exercises,
        { ...newExercise('改名後', 0, 'barbell-bench-press'), sets: [second] },
      ],
    };
    const history = [workout([completed()], 2000), workout([newSet()], 4000), match];
    expect(createPreviousLookup(history)('barbell-bench-press').sets).toEqual([first, second]);
    expect(history.map((w) => w.finishedAt)).toEqual([2000, 4000, 3000]);
  });

  it('終了時刻を持つ履歴を時刻のない履歴より優先する', () => {
    const set = completed({ weight: '60' });
    const dated = workout([set], 2000);
    const undated = workout([completed()]);
    expect(createPreviousLookup([undated, dated])('barbell-bench-press').sets).toEqual([set]);
    expect(createPreviousLookup([dated, undated])('barbell-bench-press').sets).toEqual([set]);
  });

  it('履歴が空、または一致する種目がない場合は空配列を返す', () => {
    expect(createPreviousLookup([])('barbell-bench-press').sets).toEqual([]);
    expect(createPreviousLookup([workout([completed()], 2000)])('Press').sets).toEqual([]);
  });
});

describe('バックアップの検証', () => {
  it.each([15, 600])(
    '休憩設定 %i 秒で入力途中のセット・履歴・タイマーを復元できる',
    (restSeconds) => {
      const state = {
        ...initial(),
        restSeconds,
        active: workout([newSet()]),
        history: [workout([completed()], 2000)],
        rest: { end: 122000, duration: 120 },
      };
      expect(isState(JSON.parse(JSON.stringify(state)))).toBe(true);
    },
  );

  it('初期状態を受け入れ、完了済みセットの入力漏れは拒否する', () => {
    const state = initial();
    expect(isState(state)).toBe(true);
    expect(isState({ ...state, history: [workout([completed({ reps: '' })], 2000)] })).toBe(false);
  });

  it.each([
    { version: 2 },
    { restSeconds: 14 },
    { restSeconds: 601 },
    { restEnabled: 'false' },
    { rest: { end: 'invalid', duration: 60 } },
    { active: {} },
    { history: null },
    { routines: [{ id: 'r', name: '胸', exercises: [{}] }] },
  ])('不正なバックアップ項目 %o を拒否する', (patch) => {
    expect(isState({ ...initial(), ...patch })).toBe(false);
  });
});

it('休憩の残り時間は秒未満を切り捨て、負の値を表示しない', () => {
  expect(clock(61.9)).toBe('01:01');
  expect(clock(-1)).toBe('00:00');
});

it('端末の現地時刻で月日と曜日と時分を表示する', () => {
  const label = dateLabel(new Date(2025, 0, 6, 14, 5).getTime());
  expect(label).toMatch(/1月6日.*月.*14:05/);
});

it('種目名に依存せず最新の記録だけからメモを取得する', () => {
  const base = workout([completed()], 1000);
  const old = {
    ...base,
    exercises: [{ ...base.exercises[0], name: '旧名称', note: '肩を下げる' }],
  };
  expect(createPreviousLookup([old])('barbell-bench-press').note).toBe('肩を下げる');
  expect(
    createPreviousLookup([old, workout([completed()], 2000)])('barbell-bench-press').note,
  ).toBe('');
});

it('旧記録の候補は一意な場合に限り、開始元IDは改名後も優先する', () => {
  const state = initial();
  const r = state.routines[1];
  const w = { ...r, startedAt: 1, finishedAt: 2 };
  expect(matchRoutine(w, state.routines)).toBe(r);
  const duplicated = [...state.routines, { ...r, id: 'other' }];
  expect(matchRoutine(w, duplicated)).toBeUndefined();
  expect(matchRoutine({ ...w, routineId: null }, duplicated)).toBeUndefined();
  const linked = { ...w, routineId: r.id };
  const renamed = { ...r, name: '変更後' };
  const routines = duplicated.map((item) => (item === r ? renamed : item));
  expect(matchRoutine(linked, routines)).toBe(renamed);
  expect(
    matchRoutine(
      linked,
      routines.filter((item) => item !== renamed),
    ),
  ).toBeUndefined();
});

describe('次のおすすめ', () => {
  function recommend(...order: number[]) {
    const state = initial();
    const history = order.map((index, i) => ({
      ...workout([completed()], order.length - i),
      routineId: state.routines[index]?.id ?? 'deleted',
    }));
    return recommendRoutine({ ...state, history });
  }

  it('履歴なし、一覧の次、末尾から先頭、候補なしに対応する', () => {
    expect(recommend()?.routine.name).toBe('胸');
    expect(recommend(0)?.routine.name).toBe('肩・脚');
    expect(recommend(2)?.routine.name).toBe('胸');
    expect(recommend(0, 2, 0)?.routine.name).toBe('肩・脚');
    expect(recommendRoutine({ ...initial(), routines: [] })).toBeUndefined();
  });

  it('削除済みの候補を除き、前回の次に繰り返したルーティンを優先する', () => {
    expect(recommend(0, 1, 0, 2, 0, 9, 2, 0)?.routine.name).toBe('腕');
    expect(recommend(0, 2, 0, 1, 0, 1, 0, 2, 0)?.routine.name).toBe('腕');
  });

  it('保存順を変えずに終了時刻順で次のルーティンを選ぶ', () => {
    const state = initial();
    const [chest, legs, arms] = state.routines;
    const older = { ...workout([completed()], 2000), routineId: chest.id };
    const latest = { ...workout([completed()], 3000), routineId: legs.id };
    const history = [older, latest];
    expect(recommendRoutine({ ...state, history })?.routine).toBe(arms);
    expect(history).toEqual([older, latest]);
    expect(recommendRoutine({ ...state, history: [latest, older] })?.routine).toBe(arms);
    const tied = { ...older, finishedAt: latest.finishedAt };
    expect(recommendRoutine({ ...state, history: [tied, latest] })?.routine).toBe(legs);
  });

  it('前回と同じルーティンに続く直近10回だけを使う', () => {
    const pairs = (n: number, index: number) => Array(n).fill([index, 0]).flat();
    expect(recommend(0, ...pairs(5, 2), ...pairs(6, 1))?.routine.name).toBe('腕');
  });
});

it('コピーは未入力の値と未編集のRIRだけを補い、区分をまたがない', () => {
  const source = { ...newSet(), done: true, weight: '70', reps: '8', rir: '0' };
  const target = Object.freeze({ ...newSet(), weight: '0', rir: '2', rirPrefilled: true });
  expect(copySetValues(target, source)).toEqual({ reps: '8', rir: '0', rirPrefilled: undefined });
  expect(copySetValues({ ...target, rir: '', rirPrefilled: undefined }, source)).toEqual({
    reps: '8',
  });
  expect(copySetValues(target, { ...source, rir: '' })).toEqual({ reps: '8' });
  expect(copySetValues(target, { ...source, warmup: true })).toBeNull();
  expect(copySetValues(target, { ...source, done: false })).toBeNull();
  expect(copySetValues(source, source)).toBeNull();
});

it('休憩は残り0秒まで短縮し、終了後の延長は現在から15秒にする', () => {
  const rest = { end: 60000, duration: 60 };
  expect(adjustRest(rest, -15, 10000)).toEqual({ end: 45000, duration: 45 });
  expect(adjustRest(rest, 15, 10000)).toEqual({ end: 75000, duration: 75 });
  expect(adjustRest(rest, -15, 55000)).toEqual({ end: 55000, duration: 55 });
  expect(adjustRest(rest, 15, 65000)).toEqual({ end: 80000, duration: 15 });
});

it('増減は小数を保ち、重量0と回数1を下回らず不正値は変更しない', () => {
  expect(adjustSetValue('62.75', -2.5)).toBe('60.25');
  expect(adjustSetValue('0.1', 5)).toBe('5.1');
  expect(adjustSetValue('1.2', -5)).toBe('0');
  expect(adjustSetValue('', 2.5)).toBe('2.5');
  expect(adjustSetValue('1', -1)).toBe('1');
  expect(adjustSetValue('8', 1)).toBe('9');
  expect(adjustSetValue('8.5', 1)).toBeNull();
  expect(adjustSetValue('abc', 5)).toBeNull();
});

it('今週は端末の月曜0時から現在までを曜日別に集計し、年をまたいでも前週と未来を除く', () => {
  const now = new Date(2027, 0, 3, 12).getTime();
  const start = new Date(2026, 11, 28).getTime();
  const days = currentWeek(
    [start - 1, start, start + 1, now, now + 1].map((time) => workout([completed()], time)),
    now,
  );
  expect(days.map((d) => d.count)).toEqual([2, 0, 0, 0, 0, 0, 1]);
  expect(days.find((d) => d.today)?.day).toBe('日');
});

it('ホームは日付が変わるか、記録が直近7日から外れるときに更新する', () => {
  const now = new Date(2026, 0, 4, 23, 59).getTime();
  const monday = new Date(2026, 0, 5).getTime();
  const week = 7 * 86400000;
  expect(summarizeHistory([], now).nextChange).toBe(monday);
  expect(summarizeHistory([workout([], now - week + 1000)], now).nextChange).toBe(now + 1000);
  expect(summarizeHistory([workout([], now - week)], now).nextChange).toBe(monday);
  expect(summarizeHistory([workout([], now + 2000)], now).nextChange).toBe(now + 2000);
});

it('直近7日間は終了日時を優先し、現在と旧記録を含めて未来と7日前を除く', () => {
  const now = new Date(2026, 0, 8, 12).getTime();
  const start = now - 7 * 86400000;
  const legacy = { ...workout([completed()]), startedAt: start + 1 };
  const latest = workout([completed(), completed({ warmup: true }), newSet()], now);
  const history = [
    workout([completed()], start),
    legacy,
    workout([completed()], now + 500),
    latest,
  ];
  const summary = summarizeHistory(history, now);
  expect(summary.recent).toBe(latest);
  expect(summary).toMatchObject({ sessions: 2, sets: 3, weight: 960, nextChange: now + 1 });
  expect(summarizeHistory(history, now + 1).sessions).toBe(1);
  expect(summarizeHistory(history, now + 500).recent).toBe(history[2]);
});

it('前回は7日より古くても表示し、同時刻なら保存順を保ち、未来しかなければ表示しない', () => {
  const now = 10 * 86400000;
  const first = { ...workout([]), startedAt: 2000 };
  const history = [workout([], 1000), first, workout([], 2000)];
  expect(summarizeHistory(history, now)).toMatchObject({ sessions: 0, sets: 0, weight: 0 });
  expect(summarizeHistory(history, now).recent).toBe(first);
  expect(history[1]).toBe(first);
  expect(summarizeHistory([workout([], now + 1)], now).recent).toBeUndefined();
  expect(summarizeHistory([], now).recent).toBeUndefined();
});
