import { expect, it } from 'vitest';
import { initial, newExercise } from './model';
import { readBackup, toBackup } from './storage';

const exercise = newExercise('スクワット');
const active = {
  id: 'z',
  name: '入力中',
  startedAt: 123,
  exercises: [
    {
      ...exercise,
      sets: [{ ...exercise.sets[0], weight: '42.' }, ...exercise.sets.slice(1)],
    },
  ],
};
const state = {
  ...initial(),
  active,
  history: ['b', 'a'].map((id) => ({ ...active, id, finishedAt: 200 })),
  rest: { end: 300, duration: 120 },
};
it('旧JSONから新形式に変換し、入力途中の値、順序、タイマーを保つ', () => {
  const original = readBackup(JSON.parse(JSON.stringify(state)));
  const backup = toBackup(original);
  expect(backup.version).toBe(2);
  expect(readBackup(JSON.parse(JSON.stringify(backup)))).toEqual(state);
});
it('配列の途中にある進行中の記録を ID で取り出し、履歴の同時刻の順を保つ', () => {
  const [first, second] = state.history;
  const workouts = [first, active, second];
  expect(readBackup({ ...toBackup(state), workouts })).toEqual(state);
  expect(workouts).toEqual([first, active, second]);
});
it('進行中の記録がない状態も復元する', () => {
  const empty = initial();
  expect(readBackup(toBackup(empty))).toEqual(empty);
});
it('重複、参照切れ、未知の形式を拒否する', () => {
  const backup = toBackup(state);
  for (const invalid of [
    { ...state, history: [active] },
    { ...state, routines: [state.routines[0], state.routines[0]] },
    { ...backup, workouts: state.history },
    { ...backup, workouts: [active, active] },
    { ...backup, workouts: {} },
    { ...backup, session: null },
    { ...backup, session: { ...backup.session, id: 'other' } },
    { ...backup, settings: null },
    { ...backup, settings: { ...backup.settings, id: 'other' } },
    { ...backup, version: 3 },
  ])
    expect(() => readBackup(invalid)).toThrow();
});

it.each([undefined, false, true])(
  '旧 JSON の restEnabled が %s のときも設定を保つ',
  (restEnabled) => {
    const legacy = JSON.parse(JSON.stringify({ ...state, restSeconds: 45, restEnabled }));
    const backup = JSON.parse(JSON.stringify(toBackup(readBackup(legacy))));
    expect(backup.settings).toStrictEqual({
      id: 'preferences',
      restSeconds: 45,
      ...(restEnabled === undefined ? {} : { restEnabled }),
    });
    const restored = readBackup(backup);
    expect(restored.restEnabled).toBe(restEnabled);
    expect(restored.restSeconds).toBe(45);
  },
);
