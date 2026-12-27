import { expect, test } from '@playwright/test';

test('直前の重量だけを空欄に適用できる', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true }).first();
  const field = (i: number, n: string) =>
    page.getByRole('textbox', { name: `バーベルベンチプレス セット${i} ${n}` });
  await page.goto('/');
  await button('開始').click();

  await field(1, '重量').fill('70');
  await field(1, '回数').fill('8');
  await field(1, 'RIR').fill('2');
  await button('セット1 完了').click();
  const use = button('直前の重量 70kg を使う');
  await expect(use).toBeVisible();
  await field(2, '重量').fill('0');
  await expect(use).toBeHidden();
  await field(2, '重量').clear();
  await use.click();
  await expect(field(2, '重量')).toHaveValue('70');
  for (const key of ['回数', 'RIR']) await expect(field(2, key)).toHaveValue('');
});

test('前回メモは明示的にコピーしたときだけ入力する', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true }).first();
  const field = (i: number, n: string) =>
    page.getByRole('textbox', { name: `バーベルベンチプレス セット${i} ${n}` });
  await page.goto('/');
  await button('開始').click();

  const note = page.getByRole('textbox', { name: 'バーベルベンチプレスのメモ' });
  await note.fill('肩を下げる');
  await field(1, '重量').fill('50');
  await field(1, '回数').fill('8');
  for (const n of ['セット1 完了', '終了', '保存して終了', 'ホーム', '開始'])
    await button(n).click();
  await expect(page.getByText('肩を下げる')).toBeVisible();
  await expect(note).toHaveValue('');
  await button('今回のメモにコピー').click();
  await expect(note).toHaveValue('肩を下げる');
  await expect(button('今回のメモにコピー')).toBeHidden();
});
