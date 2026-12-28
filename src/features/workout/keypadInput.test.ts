import { expect, it } from 'vitest';
import { keypadInput } from './keypadInput';

it('入力開始時の置き換え、小数点、先頭ゼロ、削除を扱う', () => {
  expect(keypadInput('80', '7', true)).toBe('7');
  expect(keypadInput('80', '削除', true)).toBe('8');
  expect(keypadInput('', '.', true)).toBe('0.');
  expect(keypadInput('0.5', '.', false)).toBe('0.5');
  expect(keypadInput('0', '9', false)).toBe('9');
  expect(keypadInput('1', '0', false)).toBe('10');
});
