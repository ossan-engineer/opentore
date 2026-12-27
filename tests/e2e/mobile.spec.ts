import { expect, test } from '@playwright/test';

for (const width of [320, 375, 430]) {
  test(`幅${width}pxで横スクロールせずセットを記録できる`, async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    await page.goto('/');
    await page.getByRole('button', { name: '開始', exact: true }).first().tap();
    const complete = page.getByRole('button', { name: 'セット1 完了', exact: true }).first();
    await expect(complete).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    for (const [field, value] of [
      ['重量', '45'],
      ['回数', '8'],
    ]) {
      const input = page.getByRole('textbox', {
        name: `バーベルベンチプレス セット1 ${field}`,
        exact: true,
      });
      await input.tap();
      await expect(input).toBeFocused();
      await input.fill(value);
      await expect(input).toHaveValue(value);
      expect(await page.evaluate(() => window.scrollX)).toBe(0);
    }
    await complete.tap();
    await expect(page.getByRole('button', { name: 'セット1 完了解除', exact: true })).toBeVisible();
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
  });
}
