import { expect, it } from 'vitest';
import { initial } from '../models/model';
import { pendingState } from './pending';

const active = { id: 'workout', name: '入力中', startedAt: 100, exercises: [] };
const saved = { ...initial(), active };
const pending = { active: { ...active, name: '変更後' }, rest: { end: 30100, duration: 30 } };

it('同じ ID と開始時刻なら記録と休憩だけを復元する', () => {
  const result = pendingState(saved, { ...pending, restSeconds: 15, history: [active] });
  expect(result).toEqual({ ...saved, ...pending });
  expect(saved.active.name).toBe('入力中');
  expect(saved.rest).toBeNull();
});

it('進行中の記録がない場合は未保存の新規開始分だけを復元する', () => {
  const empty = { ...saved, active: null };
  const starting = { ...pending, starting: true };
  expect(pendingState(empty, starting)).toEqual({ ...empty, ...pending });
  expect(pendingState(empty, pending)).toBeNull();
  expect(pendingState(empty, { ...pending, starting: false })).toBeNull();
  expect(
    pendingState({ ...empty, history: [{ ...active, finishedAt: 200 }] }, starting),
  ).toBeNull();
});

it.each([
  null,
  {},
  { active },
  { ...pending, active: null },
  { ...pending, rest: {} },
  { ...pending, active: { ...active, id: 'other' }, starting: true },
  { ...pending, active: { ...active, startedAt: 101 } },
  { ...pending, active: { ...active, finishedAt: 200 } },
  { ...pending, active: { ...active, exercises: [{}] } },
])('不正・別記録・終了済みの一時データを拒否する（%#）', (value) => {
  expect(pendingState(saved, value)).toBeNull();
});
