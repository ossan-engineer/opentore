import { expect, test } from '@playwright/test';
import { preview } from 'vite';

// 旧版の dist がない通常の CI では /sw.js の旧登録だけを再現する。
const previous = process.env.OPENTORE_PREVIOUS_DIST;
const host = '127.0.0.1';

test('旧登録だけを解除し、記録とバックアップを引き継ぐ', async ({ page }) => {
  let server = await preview({
    configFile: false,
    preview: { host, port: 0, cors: false },
    build: { outDir: previous || 'dist' },
    plugins: previous
      ? []
      : [
          {
            name: 'legacy-worker',
            configurePreviewServer({ middlewares }) {
              middlewares.use('/sw.js', (_, response) => {
                response.setHeader('Content-Type', 'application/javascript');
                response.end(
                  "self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))",
                );
              });
            },
          },
        ],
  });

  try {
    const address = server.httpServer.address();
    if (!address || typeof address === 'string') throw new Error('Missing preview port');
    const port = address.port;
    await page.goto(`http://${host}:${port}/`);
    if (!previous)
      await page.evaluate(async () => {
        await navigator.serviceWorker.register('/sw.js');
      });
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page.evaluate(async () => {
      await caches.open('opentore-0123456789abcdef');
      await caches.open('repbase-0123456789abcdef');
      await caches.open('opentore-other');
      await caches.open('unrelated');
    });

    await page.getByRole('button', { name: '開始', exact: true }).first().click();
    const weight = page.getByRole('textbox', {
      name: /^(Bench Press \(Barbell\)|バーベルベンチプレス) セット1 重量$/,
    });
    await weight.fill('42');
    await page.getByRole('button', { name: '設定', exact: true }).click();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'バックアップを書き出す' }).click();
    const backup = await (await download).path();

    // ブラウザの保存領域とオリジンを維持したまま配信内容を切り替える。
    await server.close();
    server = await preview({ configFile: false, preview: { host, port, strictPort: true } });
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      await registration.update();
    });
    await page.waitForFunction(async () => !(await navigator.serviceWorker.getRegistration()));
    await page.reload();
    await expect(weight).toHaveValue('42');
    expect(await page.evaluate(() => caches.keys())).toEqual(['opentore-other', 'unrelated']);

    await weight.fill('50');
    await page.getByRole('button', { name: '設定', exact: true }).click();
    await expect(page.getByText(/起動や再読み込みには/)).toBeVisible();
    await page.locator('input[type=file]').setInputFiles(backup);
    await page.getByRole('button', { name: '復元', exact: true }).click();
    await page.getByRole('button', { name: 'ホーム', exact: true }).click();
    await expect(weight).toHaveValue('42');

    // 登録解除後も既存のタブには controller が残り得るため、新規タブでも確認する。
    const context = page.context();
    const url = page.url();
    await page.close();
    const fresh = await context.newPage();
    await fresh.goto(url);
    await expect(
      fresh.getByRole('textbox', { name: 'バーベルベンチプレス セット1 重量' }),
    ).toHaveValue('42');
    expect(await fresh.evaluate(() => navigator.serviceWorker.controller === null)).toBe(true);
    expect(
      await fresh.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length),
    ).toBe(0);
  } finally {
    await server.close();
  }
});
