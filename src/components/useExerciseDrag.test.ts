import { expect, it } from 'vitest';
import { newExercise } from '../models/model';
import { edgeScrollSpeed, moveExercise } from './useExerciseDrag';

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

it('中央で止まり、上下端に近いほど速くスクロールする', () => {
  const speed = (y: number) => edgeScrollSpeed(y, 100, 700);
  expect(speed(400)).toBe(0);
  expect(speed(670)).toBe(0);
  expect(speed(680)).toBeGreaterThan(0);
  expect(speed(700)).toBeGreaterThan(speed(680));
  expect(speed(120)).toBe(-speed(680));
  expect(speed(100)).toBe(-speed(700));
  expect(speed(800)).toBe(600);
  expect(speed(0)).toBe(-600);
});
