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
    { ...backup, version: 3 },
  ])
    expect(() => readBackup(invalid)).toThrow();
});
