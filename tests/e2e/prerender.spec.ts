import { expect, test } from '@playwright/test';
import pkg from '../../package.json' with { type: 'json' };

test('JS の取得前にホームを表示し、復元後も同じ見出しとナビを使う', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const version = page.getByText(`v${pkg.version}`, { exact: true });
  const errors: string[] = [];
  const stylesheets: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'stylesheet') stylesheets.push(request.url());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) errors.push(message.text());
  });
  const scripts = Promise.withResolvers<void>();
  await page.route('**/assets/*.js', async (route) => {
    await scripts.promise;
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  const heading = page.getByRole('heading', { name: 'ホーム', exact: true });
  const nav = page.locator('nav');
  const start = page.getByRole('button', { name: '空のトレーニングを開始' });
  try {
    await expect(heading).toBeVisible();
    await expect(version).toBeInViewport({ ratio: 1 });
    await expect(version.locator('..')).toHaveCSS('align-items', 'baseline');
    const versionBottom = await version.evaluate((el) => el.getBoundingClientRect().bottom);
    expect(
      await page.getByText('ローカル保存').evaluate((el) => el.getBoundingClientRect().top),
    ).toBeLessThan(versionBottom);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await expect(page.locator('link[rel~="stylesheet"]')).toHaveCount(0);
    await expect(page.locator('html')).toHaveCSS('overscroll-behavior-y', 'contain');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(246, 247, 245)');
    await expect(heading).toHaveCSS('font-size', '34px');
    await expect(nav).toHaveCSS('position', 'fixed');
    await expect(nav).toHaveAttribute('inert', '');
    await expect(page.getByRole('status')).toHaveText('データを読み込み中…');
    await expect(start).toBeDisabled();
    await expect(page.locator('button:enabled')).toHaveCount(0);
    const originalNav = await nav.elementHandle();
    const originalHeading = await heading.elementHandle();
    await page.screenshot({ path: 'test-results/prerender.png' });
    scripts.resolve();
    await expect(start).toBeEnabled();
    await expect(version).toBeVisible();
    await expect(nav).not.toHaveAttribute('inert', '');
    await expect(heading).toHaveCSS('font-size', '34px');
    expect(await nav.evaluate((el, original) => el === original, originalNav)).toBe(true);
    expect(await heading.evaluate((el, original) => el === original, originalHeading)).toBe(true);
  } finally {
    scripts.resolve();
  }
  const styles = await page.locator('style').allTextContents();
  expect(styles.filter((css) => css.includes('.setGrid'))).toHaveLength(1);
  expect(stylesheets).toEqual([]);
  await start.tap();
  const workout = page.getByRole('heading', { name: 'トレーニング', exact: true });
  await expect(workout).toBeVisible();
  await expect(version).toBeVisible();
  await page.reload();
  await expect(workout).toBeVisible();
  await expect(version).toBeVisible();
  await page.getByRole('button', { name: '履歴', exact: true }).tap();
  await expect(version).toBeVisible();
  expect(errors).toEqual([]);
});

test('幅320pxで全タブのヘッダーにバージョンと操作を一行で表示する', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  const header = page.getByRole('banner');
  const version = header.getByText(`v${pkg.version}`, { exact: true });
  const tap = async (name: string) => page.getByRole('button', { name, exact: true }).first().tap();
  for (const recording of [false, true]) {
    if (recording) await tap('開始');
    for (const tab of ['ホーム', 'ルーティン', '履歴', '設定']) {
      await tap(tab);
      const label = recording ? (tab === 'ホーム' ? '記録中' : '記録を再開') : 'ローカル保存';
      const action = header.getByText(label, { exact: true });
      await expect(version).toBeInViewport({ ratio: 1 });
      await expect(action).toBeInViewport({ ratio: 1 });
      const bottom = await version.evaluate((el) => el.getBoundingClientRect().bottom);
      expect(await action.evaluate((el) => el.getBoundingClientRect().top)).toBeLessThan(bottom);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    }
    await tap(recording ? '記録を再開' : 'ホーム');
  }
  await expect(header.getByText('記録中')).toBeVisible();
});
