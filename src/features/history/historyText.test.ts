import { expect, test } from 'vitest';
import { newExercise, newSet, type Workout } from '../../models/model';
import { historyText } from './historyText';

const set = { ...newSet(), weight: '52.5', reps: '8', done: true };
const workout: Workout = {
  id: 'sample',
  name: '胸 [軽め]',
  startedAt: new Date(2026, 0, 1, 10).getTime(),
  finishedAt: new Date(2026, 0, 1, 10, 15).getTime(),
  exercises: [
    {
      ...newExercise('プレス'),
      note: 'ゆっくり\n# 注意 *肩*',
      sets: [
        { ...set, warmup: true },
        { ...set, rir: '0' },
      ],
    },
  ],
};

test('テキストは記録順とメモを保ち、ウォームアップと通常セット、RIR の空欄と 0 を区別する', () => {
  const text = historyText([workout, { ...workout, name: '脚', finishedAt: undefined }], 'txt');
  expect(text.startsWith('胸 [軽め]')).toBe(true);
  expect(text).toContain('2026');
  expect(text).toContain('所要時間 15:00');
  expect(text).toContain('メモ：ゆっくり\nメモ：# 注意 *肩*');
  expect(text).toContain('ウォームアップ W1：52.5 kg × 8 回（RIR —）');
  expect(text).toContain('セット 1：52.5 kg × 8 回（RIR 0）');
  expect(text.indexOf('脚')).toBeGreaterThan(text.indexOf('プレス'));
});

test('Markdown の見出しと引用内では入力した記号をエスケープする', () => {
  const text = historyText([workout], 'md');
  expect(text).toContain('## 胸 \\[軽め\\]');
  expect(text).toContain('### プレス');
  expect(text).toContain('> ゆっくり\n> \\# 注意 \\*肩\\*');
  expect(text).toContain('- セット 1');
});
