import { expect, it } from 'vitest';
import { initial, newExercise, newSet, type State } from './model';
import { startRest, updateSet } from './setUpdates';

const exercise = newExercise('種目A');
const entry = exercise.sets[0];
const state: State = {
  ...initial(),
  active: {
    id: 'active',
    name: '記録',
    startedAt: 100,
    exercises: [exercise, newExercise('種目B')],
  },
  restSeconds: 30,
};

it('対象セットだけを更新し、履歴・ルーティンと対象外の参照を保つ', () => {
  const next = updateSet(state, exercise.id, entry.id, { weight: '0', rir: '1' }, 200);
  expect(next.active?.exercises[0].sets[0]).toEqual({ ...entry, weight: '0', rir: '1' });
  expect(entry.weight).toBe('');
  expect(next.active?.exercises[0].sets[1]).toBe(exercise.sets[1]);
  expect(next.active?.exercises[1]).toBe(state.active?.exercises[1]);
  expect(next.history).toBe(state.history);
  expect(next.routines).toBe(state.routines);
  expect(next.rest).toBeNull();
});

it('完了と休憩開始を同時に反映し、訂正・完了解除では開始し直さない', () => {
  const completed = updateSet(
    state,
    exercise.id,
    entry.id,
    { weight: '0', reps: '8', done: true },
    200,
  );
  expect(completed.active?.exercises[0].sets[0].done).toBe(true);
  expect(completed.rest).toEqual({ end: 30200, duration: 30 });
  const corrected = updateSet(completed, exercise.id, entry.id, { reps: '9' }, 500);
  expect(corrected.rest).toBe(completed.rest);
  const undone = updateSet(corrected, exercise.id, entry.id, { done: false }, 600);
  expect(undone.active?.exercises[0].sets[0]).toMatchObject({ done: false, reps: '9' });
  expect(undone.rest).toBe(completed.rest);
});

it('タイマー無効時は休憩を開始せず、対象がない場合は状態を保つ', () => {
  const disabled = { ...state, restEnabled: false };
  expect(startRest(disabled, 200)).toBeNull();
  const patch = { weight: '40', reps: '8', done: true };
  expect(updateSet(disabled, exercise.id, entry.id, patch, 200).rest).toBeNull();
  expect(updateSet(state, exercise.id, 'missing', patch, 200)).toBe(state);
  const empty = { ...state, active: null };
  expect(updateSet(empty, exercise.id, entry.id, patch, 200)).toBe(empty);
});

it.each(['0', ''])(
  'ウォームアップへの変更で未編集のRIRだけを再対応し、手入力「%s」を保つ',
  (rir) => {
    const sets = [
      { ...entry, rir: '2', rirPrefilled: true },
      { ...exercise.sets[1], rir: '1', rirPrefilled: true },
      { ...exercise.sets[2], rir },
    ];
    const prior = ['4', '2', '1'].map((value, i) => ({
      ...newSet(),
      weight: '40',
      reps: '8',
      done: true,
      warmup: i === 0,
      rir: value,
    }));
    const current = {
      ...state,
      active: { id: 'active', name: '記録', startedAt: 100, exercises: [{ ...exercise, sets }] },
      history: [
        {
          id: 'prior',
          name: '前回',
          startedAt: 10,
          finishedAt: 90,
          exercises: [{ ...exercise, id: 'previous', sets: prior }],
        },
      ],
      rest: { end: 30200, duration: 30 },
    };
    const next = updateSet(current, exercise.id, entry.id, { warmup: true, done: false }, 300);
    expect(next.active?.exercises[0].sets.map((s) => s.rir)).toEqual(['4', '2', rir]);
    expect(next.rest).toEqual(current.rest);
    expect(sets[0]).toMatchObject({ warmup: false, rir: '2' });
  },
);
