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

test('Markdown は記録順とメモを保ち、ウォームアップと通常セット、RIR の空欄と 0 を区別する', () => {
  const text = historyText([workout, { ...workout, name: '脚', finishedAt: undefined }]);
  expect(text.startsWith('## 胸 ')).toBe(true);
  expect(text).toContain('2026');
  expect(text).toContain(
    '- 所要時間：15:00\n- 完了セット数：2セット\n- 総レップ数：16回\n- 総重量：840 kg',
  );
  expect(text).toContain('所要時間：—');
  expect(text.match(/総重量：840 kg/g)).toHaveLength(2);
  expect(text).toContain('> ゆっくり\n> \\# 注意 \\*肩\\*');
  expect(text).toContain('ウォームアップ W1：52.5 kg × 8 回（RIR —）');
  expect(text).toContain('セット 1：52.5 kg × 8 回（RIR 0）');
  expect(text.indexOf('脚')).toBeGreaterThan(text.indexOf('プレス'));
});

test('Markdown の見出しと引用内では入力した記号をエスケープする', () => {
  const text = historyText([workout]);
  expect(text).toContain('## 胸 \\[軽め\\]');
  expect(text).toContain('### プレス');
  expect(text).toContain('> ゆっくり\n> \\# 注意 \\*肩\\*');
  expect(text).toContain('- セット 1');
});
