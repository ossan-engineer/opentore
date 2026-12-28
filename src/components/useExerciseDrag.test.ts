import { expect, it } from 'vitest';
import { newExercise } from '../models/model';
import { moveExercise } from './useExerciseDrag';

it('同名の種目もセットとメモを含めて移動し、元の配列を変更しない', () => {
  const first = { ...newExercise('スクワット', 2), note: '浅め' };
  const second = newExercise('スクワット', 3);
  const last = newExercise('カーフレイズ');
  const items = [first, second, last];
  const moved = moveExercise(items, 0, 2);
  expect(moved).toEqual([second, last, first]);
  expect(moved[2]).toBe(first);
  expect(moveExercise(moved, 2, 0)).toEqual(items);
  expect(items).toEqual([first, second, last]);
});
