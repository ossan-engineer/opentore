import { expect, test } from '@playwright/test';

test('直前の重量だけを空欄に適用できる', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true }).first();
  const field = (i: number, n: string) =>
    page.getByRole('textbox', { name: 'バーベルベンチプレス セット' + i + ' ' + n });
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
