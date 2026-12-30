import { expect, type Page, test } from '@playwright/test';
import { firstButton, setField, tapFirstButton } from './actions';

const waitForCards = (page: Page) =>
  page.locator('[data-exercise] > *').evaluateAll(async (cards) => {
    await Promise.allSettled(
      cards.flatMap((card) => card.getAnimations().map((effect) => effect.finished)),
    );
  });

test('ホーム画面から起動したときはヘッダーを画面上端からさらに16px離す', async ({ page }) => {
  await page.goto('/');
  const header = page.getByRole('banner');
  const top = () => header.evaluate((element) => element.getBoundingClientRect().top);
  await expect.poll(top).toBe(16);
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47 } });
  await expect.poll(top).toBe(47);

  // Chromium の通常タブでスタンドアロン用のメディア条件だけを切り替える。
  await page.evaluate(() => {
    for (const sheet of document.styleSheets) {
      for (const rule of sheet.cssRules) {
        if (
          rule instanceof CSSMediaRule &&
          rule.conditionText.includes('display-mode: standalone')
        ) {
          rule.media.mediaText = rule.conditionText.replace(
            'display-mode: standalone',
            'display-mode: browser',
          );
        }
      }
    }
  });
  await expect.poll(top).toBe(63);
  await session.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0 } });
  await expect.poll(top).toBe(32);
});

for (const width of [320, 375, 430]) {
  test(`幅${width}pxで横スクロールせずセットを記録できる`, async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    await page.goto('/');
    await page.getByRole('button', { name: '開始', exact: true }).first().tap();
    const complete = page.getByRole('button', { name: 'セット1 完了', exact: true }).first();
    await expect(complete).toBeVisible();
    await expect(page.getByText(/セット行を左にスワイプ|種目名を長押し/)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'セット1を削除' })).toHaveCount(0);
    await expect(complete).toHaveCSS('width', '44px');
    for (const label of ['SET', 'Reps', 'RIR', '完了'])
      await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/自重の場合/)).toHaveCount(0);
    await page.getByRole('button', { name: 'バーベルベンチプレスのセット入力ヘルプ' }).tap();
    const help = page.getByRole('dialog', { name: 'セット入力のヘルプ' });
    for (const text of [
      'ウォームアップ',
      'あと何回できるか',
      '自重の場合は重量に0kg',
      'セット行を左にスワイプ',
      '種目名を長押し',
    ])
      await expect(help).toContainText(text);
    await help.getByRole('button', { name: '閉じる' }).tap();
    await expect(help).toBeHidden();
    const current = page.locator('.setGrid[aria-current="step"]');
    await expect(current).toHaveCount(1);
    await expect(current).toContainText('1');
    await page.getByRole('textbox', { name: 'バーベルベンチプレス セット3 重量' }).tap();
    await expect(current).toContainText('3');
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
    await expect(current).toContainText('1');
    await complete.tap();
    await expect(current).toContainText('2');
    await expect(page.getByRole('button', { name: 'セット1 完了解除', exact: true })).toBeVisible();
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
  });
}

test('小さい画面でも記録名を編集でき、最初のセットがナビに隠れない', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/');
  const tap = tapFirstButton(page);
  await tap('開始');
  await expect(page.getByText('OpenTore', { exact: true })).toBeInViewport();
  await expect(page.getByText('記録中')).toBeVisible();
  await expect(page.getByText('経過時間')).toBeVisible();
  const name = page.getByRole('textbox', { name: 'トレーニング名' });
  const title = '胸と腕のトレーニング'.repeat(4);
  await name.fill(title);
  await tap('設定');
  await tap('記録を再開');
  await expect(name).toHaveValue(title);
  const complete = page.getByRole('button', { name: 'セット1 完了', exact: true }).first();
  await expect(complete).toBeInViewport({ ratio: 1 });
  expect(await complete.evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThan(
    await page.locator('nav').evaluate((el) => el.getBoundingClientRect().top),
  );
  await expect(page.getByRole('button', { name: '終了', exact: true })).toBeInViewport({
    ratio: 1,
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('削除した完了済みWを元の位置に戻し、他の訂正も再読み込み後に残す', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/');
  const button = firstButton(page);
  const field = setField(page, 'バーベルベンチプレス');
  const count = page.getByText('完了セット', { exact: true }).locator('..');
  await button('開始').tap();
  await field(1, '重量').fill('20');
  await button('セット2 ウォームアップ切替').tap();
  await field('W1', '重量').fill('40');
  await field('W1', '回数').fill('8');
  await field('W1', 'RIR').fill('2');
  await button('セットW1 完了').tap();
  await field(2, '重量').fill('60');
  await button('バーベルベンチプレスの削除メニュー').tap();
  await page.getByRole('menuitem', { name: 'セットW1を削除' }).tap();
  await expect(count).toContainText('0');
  await expect(field(2, '重量')).toHaveValue('60');
  await field(2, '重量').fill('65');
  await button('元に戻す').tap({ timeout: 5000 });
  await expect(count).toContainText('1');
  await expect(button('元に戻す')).toHaveCount(0);
  await page.reload();
  await expect(count).toContainText('1');
  await expect(field(1, '重量')).toHaveValue('20');
  await expect(field('W1', '重量')).toHaveValue('40');
  await expect(field('W1', '回数')).toHaveValue('8');
  await expect(field('W1', 'RIR')).toHaveValue('2');
  await expect(button('セットW1 ウォームアップ切替')).toHaveText('W');
  await expect(button('セットW1 完了解除')).toBeVisible();
  await expect(field(2, '重量')).toHaveValue('65');
});

test('折りたたんだ種目のセット削除も取り消せ、種目全体の削除には確認が必要', async ({ page }) => {
  await page.goto('/');
  const tap = tapFirstButton(page);
  await tap('開始');
  const name = 'ケーブルフライ';
  const menu = `${name}の削除メニュー`;
  await tap(`${name}を折りたたむ`);
  await tap(menu);
  await page.getByRole('menuitem', { name: 'セット2を削除' }).tap();
  await expect(page.getByRole('button', { name: `${name}を折りたたむ` })).toHaveText('0/2');
  await tap('元に戻す');
  await expect(page.getByRole('button', { name: `${name}を折りたたむ` })).toHaveText('0/3');
  for (const action of ['キャンセル', '削除する']) {
    await tap(menu);
    await page.getByRole('menuitem', { name: '種目を削除' }).tap();
    await expect(page.getByRole('dialog')).toContainText(name);
    await tap(action);
  }
  await expect(page.getByRole('button', { name: menu })).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'バーベルベンチプレスの削除メニュー' }),
  ).toBeVisible();
});

test('連続削除では最後に削除したセットだけを戻し、別の記録には持ち越さない', async ({ page }) => {
  await page.goto('/');
  const tap = tapFirstButton(page);
  await tap('開始');
  const remove = async (index: number) => {
    await tap('バーベルベンチプレスの削除メニュー');
    await page.getByRole('menuitem', { name: `セット${index}を削除` }).tap();
  };
  await remove(3);
  await remove(2);
  await remove(1);
  await tap('元に戻す');
  await expect(
    page.getByRole('textbox', { name: /バーベルベンチプレス セット\d 重量/ }),
  ).toHaveCount(1);
  await remove(1);
  await expect(page.getByText('その他の操作')).toHaveCount(0);
  await expect(page.getByLabel('セットの削除ボタンを表示')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'トレーニングを終了' }).locator('+ button'),
  ).toHaveText('トレーニングを破棄');
  await tap('トレーニングを破棄');
  await tap('キャンセル');
  await expect(page.getByRole('button', { name: '元に戻す' })).toBeVisible();
  await tap('トレーニングを破棄');
  await tap('破棄する');
  await tap('開始');
  await expect(page.getByRole('button', { name: '元に戻す' })).toHaveCount(0);
});

test('次のおすすめから開始でき、一覧の先頭3件も残る', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/');
  const tap = tapFirstButton(page);
  await page.getByRole('button', { name: '開始', exact: true }).nth(1).tap();
  await page
    .getByRole('textbox', { name: /セット1 重量$/ })
    .first()
    .fill('10');
  await page
    .getByRole('textbox', { name: /セット1 回数$/ })
    .first()
    .fill('8');
  for (const n of ['セット1 完了', '終了', '保存して終了', 'ホーム']) await tap(n);
  await expect(page.getByText('次のおすすめ')).toBeVisible();
  const routines = page.getByRole('region', { name: 'ルーティンから開始' });
  await expect(routines.getByRole('button', { name: '開始', exact: true })).toHaveCount(3);
  await expect(routines.getByText(/^(胸|肩・脚|腕)$/)).toHaveText(['胸', '肩・脚', '腕']);
  await expect(page.getByText('実施回数')).toBeVisible();
  await expect(page.getByText('「肩・脚」の次のルーティンです（一覧順）')).toBeVisible();
  await tap('おすすめを開始');
  await expect(page.getByRole('textbox', { name: 'トレーニング名' })).toHaveValue('腕');
});

test('一覧順と違う胸から腕への繰り返しを再読み込み後もおすすめする', async ({ page }) => {
  await page.goto('/');
  const tap = tapFirstButton(page);
  await expect(page.getByText('一覧の先頭のルーティンです')).toBeVisible();
  const starts = page
    .getByRole('region', { name: 'ルーティンから開始' })
    .getByRole('button', { name: '開始', exact: true });
  for (const index of [0, 2, 0, 2, 0]) {
    await starts.nth(index).tap();
    await page
      .getByRole('textbox', { name: /セット1 重量$/ })
      .first()
      .fill('10');
    await page
      .getByRole('textbox', { name: /セット1 回数$/ })
      .first()
      .fill('8');
    for (const name of ['セット1 完了', '終了', '保存して終了', 'ホーム']) await tap(name);
  }
  await page.reload();
  await expect(page.getByText('「胸」の次によく行っています')).toBeVisible();
  await tap('おすすめを開始');
  await expect(page.getByRole('textbox', { name: 'トレーニング名' })).toHaveValue('腕');
});

test('ルーティンを先頭・末尾に並べ替えても進行中の記録と履歴を維持する', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/');
  const tap = tapFirstButton(page);
  const move = async (name: string, to: number) => {
    await page.getByRole('combobox', { name: `${name}の順番` }).tap();
    await page.getByRole('option', { name: String(to), exact: true }).tap();
  };
  const bench = 'バーベルベンチプレス';
  const fly = 'ケーブルフライ';
  const fields = page.getByRole('textbox', { name: /セット1 重量$/ });
  await tap('開始');
  for (const i of [0, 2]) {
    await fields.nth(i).fill(i === 0 ? '70' : '15');
    await page
      .getByRole('textbox', { name: /セット1 回数$/ })
      .nth(i)
      .fill('8');
    await page
      .getByRole('button', { name: 'セット1 完了', exact: true })
      .nth(i === 0 ? 0 : 1)
      .tap();
  }
  await tap('ルーティン');
  await tap('胸を編集');
  await move(bench, 3);
  const names = page.getByRole('textbox', { name: '種目名' });
  await expect(names.last()).toHaveValue(bench);
  await tap('キャンセル');
  await tap('胸を編集');
  await expect(names.first()).toHaveValue(bench);
  await move(fly, 1);
  await expect(names.first()).toHaveValue(fly);
  await tap('保存');
  await expect(page.getByText('ルーティンを保存しました')).toBeVisible();
  await page.reload();
  await expect(fields.first()).toHaveValue('70');
  await tap('終了');
  await tap('保存して終了');
  await tap('胸の詳細');
  await expect(page.getByRole('dialog')).toHaveText(/バーベルベンチプレス[\s\S]*ケーブルフライ/);
  await tap('閉じる');
  await tap('ホーム');
  await tap('開始');
  await expect(fields.first()).toHaveAccessibleName(`${fly} セット1 重量`);
  await expect(fields.first()).toHaveAttribute('placeholder', '15');
  await expect(fields.nth(1)).toHaveAttribute('placeholder', '70');
  await expect(page.getByRole('textbox', { name: /ケーブルフライ セット\d 重量/ })).toHaveCount(3);
});

test('ルーティンの種目をドラッグして移動し、キャンセルと保存ができる', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).tap();
  await tap('ルーティン');
  const editButtons = page.getByRole('button', { name: /を編集$/ });
  const routineOrder = () =>
    editButtons.evaluateAll((buttons) =>
      buttons.map((button) => button.getAttribute('aria-label')),
    );
  await expect(editButtons.first()).toBeVisible();
  const before = await routineOrder();
  await tap('胸を編集');
  const hint = page.getByText(/カードの余白を長押し/);
  await expect(hint).toBeHidden();
  await tap('種目の並べ替えヘルプ');
  await expect(hint).toBeVisible();
  await expect(hint).toContainText('「順番」');
  await tap('種目の並べ替えヘルプ');
  await expect(hint).toBeHidden();
  const bench = 'バーベルベンチプレス';
  const fly = 'ケーブルフライ';
  const handle = (name: string) => page.getByTitle(`${name}を長押しして並べ替え`);
  const names = page.getByRole('textbox', { name: '種目名' });
  await expect(handle(fly)).toBeInViewport();
  await handle(bench).hover();
  await page.mouse.down();
  await expect(page.locator('[data-drag-position="1"]')).toBeVisible();
  await waitForCards(page);
  await handle(fly).hover();
  await page.mouse.up();
  await expect(names.last()).toHaveValue(bench);
  await tap('キャンセル');
  await tap('胸を編集');
  await expect(names.first()).toHaveValue(bench);
  await expect(handle(fly)).toBeInViewport();
  const center = (name: string) =>
    handle(name).evaluate((el) => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    });
  const session = await page.context().newCDPSession(page);
  await names.nth(1).fill('編集途中の種目');
  const start = await center(fly);
  const end = await center(bench);
  for (const type of ['touchCancel', 'touchEnd'] as const) {
    await waitForCards(page);
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
    await expect(page.locator('[data-drag-position]')).toBeVisible();
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [end] });
    await expect(names).toHaveCount(0);
    await expect(page.getByRole('combobox')).toHaveCount(0);
    await expect(page.locator('[data-drag-heading]')).toHaveText([bench, '編集途中の種目', fly]);
    await expect(handle(fly)).toHaveCSS('touch-action', 'none');
    await expect(page.locator('[data-drag-position="1"]')).toBeVisible();
    await waitForCards(page);
    if (type === 'touchCancel') await page.screenshot({ path: 'test-results/routine-drag.png' });
    await session.send('Input.dispatchTouchEvent', { type, touchPoints: [] });
    await expect(names.first()).toHaveValue(type === 'touchCancel' ? bench : fly);
  }
  await page.getByRole('button', { name: '保存', exact: true }).click();
  await expect(page.getByText('ルーティンを保存しました')).toBeVisible();
  await page.reload();
  await tap('ルーティン');
  await expect.poll(routineOrder).toEqual(before);
  await tap('胸を編集');
  await expect(names.first()).toHaveValue(fly);
  await expect(names.nth(1)).toHaveValue(bench);
  await expect(names.last()).toHaveValue('編集途中の種目');
});

test('画面の下端までドラッグすると画面外の種目までスクロールして移動できる', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 540 });
  await page.goto('/');
  await page.getByRole('button', { name: 'ルーティン', exact: true }).tap();
  await page.getByRole('button', { name: '胸を編集' }).tap();
  const first = page.getByTitle('バーベルベンチプレスを長押しして並べ替え');
  const last = page.getByTitle('ケーブルフライを長押しして並べ替え');
  await first.hover();
  await expect(last).not.toBeInViewport();
  await last.scrollIntoViewIfNeeded();
  const help = page.getByRole('button', { name: '種目の並べ替えヘルプ' });
  await help.tap();
  await expect(page.getByText(/カードの余白を長押し/)).toBeInViewport({ ratio: 1 });
  await help.tap();
  await first.hover();
  await expect(last).not.toBeInViewport();
  const bottom = await page
    .getByRole('button', { name: 'キャンセル' })
    .evaluate((el) => el.getBoundingClientRect().top);
  await page.mouse.down();
  await expect(page.locator('[data-drag-position]')).toBeVisible();
  await page.mouse.move(60, bottom - 16);
  await expect(last).toBeInViewport({ ratio: 1 });
  await page.mouse.up();
  await expect(page.getByRole('textbox', { name: '種目名' }).last()).toHaveValue(
    'バーベルベンチプレス',
  );
});

test('種目名のタップや長押し前のスワイプでは並べ替えず、縦にスクロールできる', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 600 });
  await page.goto('/');
  await firstButton(page)('開始').tap();
  const first = page.getByTitle(/を長押しして並べ替え$/).first();
  const lifted = page.locator('[data-drag-position]');
  await first.tap();
  await page.waitForTimeout(450);
  await expect(lifted).toHaveCount(0);
  const start = await first.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { x: rect.left + 20, y: rect.top + 12 };
  });
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
  await expect(lifted).toHaveCount(0);
  for (const dy of [30, 70]) {
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: start.x, y: start.y - dy }],
    });
  }
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.waitForTimeout(450);
  await expect(lifted).toHaveCount(0);
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(first).toHaveText('バーベルベンチプレス');
});

test('トレーニングの種目を画面外へドラッグしても入力とタイマーを維持し、元のルーティンは変えない', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.goto('/');
  const button = firstButton(page);
  await button('開始').tap();
  const bench = 'バーベルベンチプレス';
  const fly = 'ケーブルフライ';
  await button(`${fly}を折りたたむ`).tap();
  const titles = page.getByTitle(/を長押しして並べ替え$/);
  const field = (name: string) => page.getByRole('textbox', { name, exact: true });
  await button(`${bench}のメモを追加`).tap();
  await field(`${bench}のメモ`).fill('確認用メモ');
  await field(`${bench} セット1 重量`).fill('45');
  await field(`${bench} セット1 回数`).fill('8');
  await button('セット1 完了').tap();
  await field(`${bench} セット2 重量`).fill('40');
  await expect(button('タイマー停止')).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await titles.first().hover();
  const y = await titles.first().evaluate((el) => el.getBoundingClientRect().top + 20);
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.down();
  await expect(page.locator('[data-drag-position]')).toBeVisible();
  await page.mouse.move(120, y + 10);
  await expect(page.locator('[data-drag-position="1"]')).toBeVisible();
  const cards = page.locator('[data-exercise]');
  await expect(cards.locator('input:visible,button:visible')).toHaveCount(0);
  await waitForCards(page);
  await expect(cards.nth(1)).toHaveCSS('height', '52px');
  await expect(titles.last()).toBeInViewport();
  await page.mouse.move(
    120,
    await titles.nth(1).evaluate((el) => el.getBoundingClientRect().top + 20),
  );
  await expect(page.locator('[data-drag-position="2"]')).toBeVisible();
  await expect(cards.first().locator(':scope > *')).not.toHaveCSS('box-shadow', 'none');
  await expect
    .poll(async () =>
      titles.evaluateAll(
        (rows) => rows[1].getBoundingClientRect().top < rows[0].getBoundingClientRect().top,
      ),
    )
    .toBe(true);
  await expect(page.getByText('2番目', { exact: true })).toHaveCount(0);
  await waitForCards(page);
  await page.screenshot({ path: 'test-results/workout-drag.png' });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(titles.first()).toHaveText(bench);
  await expect(button(`${fly}を開く`)).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
  await page.evaluate(() => window.scrollTo(0, 0));
  await waitForCards(page);
  const start = await titles.first().evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return { x: rect.left + 40, y: rect.top + 20 };
  });
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
  await expect(page.locator('[data-drag-position]')).toBeVisible();
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: 120, y: 685 }],
  });
  await expect(page.locator('[data-drag-position="3"]')).toBeVisible();
  await expect(page.getByText('離して更新')).toBeHidden();
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(titles.last()).toHaveText(bench);
  await expect(titles.last()).toBeInViewport({ ratio: 1 });
  await expect(button(`${fly}を開く`)).toBeVisible();
  await expect(field(`${bench} セット2 重量`)).toHaveValue('40');
  await expect(page.locator('[data-drag-position="3"]')).toHaveCount(0);
  const order = await titles.allTextContents();
  await button('設定').tap();
  await page.evaluate(() => window.scrollTo(0, 0));
  await button('ホーム').tap();
  await expect(titles).toHaveText(order);
  await expect(button(`${fly}を開く`)).toBeVisible();
  await expect(titles.last()).toBeInViewport({ ratio: 1 });
  await page.reload();
  await expect(titles.last()).toHaveText(bench);
  await expect(titles.nth(1)).toHaveText(fly);
  await expect(field(`${bench}のメモ`)).toHaveValue('確認用メモ');
  await expect(field(`${bench} セット1 重量`)).toHaveValue('45');
  await expect(field(`${bench} セット2 重量`)).toHaveValue('40');
  await expect(button('セット1 完了解除')).toBeVisible();
  await expect(button('タイマー停止')).toBeVisible();
  await button('ルーティン').tap();
  await button('胸を編集').tap();
  await expect(page.getByRole('textbox', { name: '種目名' }).first()).toHaveValue(bench);
});

test('長押しによる選択メニューをドラッグ面だけで抑え、入力欄では選択できる', async ({ page }) => {
  await page.goto('/');
  const tap = tapFirstButton(page);
  const name = 'バーベルベンチプレス';
  const surface = page.getByTitle(`${name}を長押しして並べ替え`);
  const menuAllowed = (el: Element) =>
    el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
  async function checkSelection(fieldName: string, value: string) {
    await expect(surface).toHaveCSS('user-select', 'none');
    expect(await surface.evaluate(menuAllowed)).toBe(false);
    const field = page.getByRole('textbox', { name: fieldName }).first();
    expect(await field.evaluate(menuAllowed)).toBe(true);
    await field.selectText();
    expect(
      await field.evaluate((el: HTMLInputElement) =>
        el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0),
      ),
    ).toBe(value);
  }
  await tap('開始');
  const memo = `${name}のメモ`;
  await tap(`${memo}を追加`);
  await page.getByRole('textbox', { name: memo }).fill('確認用メモ');
  await checkSelection(memo, '確認用メモ');
  await tap('ルーティン');
  await tap('胸を編集');
  await checkSelection('種目名', name);
});

test('画面上端で十分に引いて離したときだけ更新し、進行中の記録を復元する', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '開始', exact: true }).first().tap();
  const weight = page.getByRole('textbox', {
    name: 'バーベルベンチプレス セット1 重量',
    exact: true,
  });
  await weight.fill('47');
  await weight.blur();
  const session = await page.context().newCDPSession(page);
  const pull = async (distance: number) => {
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: 50, y: 36 }],
    });
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: 50, y: 36 + distance }],
    });
  };
  const release = () =>
    session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await pull(60);
  await expect(page.getByText('下に引いて更新')).toBeVisible();
  await release();
  await expect(page.getByText('下に引いて更新')).toBeHidden();
  await pull(130);
  await expect(page.getByText('離して更新')).toBeVisible();
  await session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await expect(page.getByText('離して更新')).toBeHidden();
  await pull(130);
  await expect(page.getByText('離して更新')).toBeVisible();
  await Promise.all([
    page.waitForEvent('framenavigated', (frame) => frame === page.mainFrame()),
    release(),
  ]);
  await expect(weight).toHaveValue('47');
});

test('ドラッグ中は長い一覧の端でスクロールし、中央で止まり、ドロップした種目を表示する', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const tap = tapFirstButton(page);
  await tap('開始');
  // 名前だけに縮めても画面外まで続く一覧にする。
  for (let i = 1; i <= 11; i++) {
    await tap('種目を追加');
    const name = `追加種目${i}`;
    await page.getByRole('textbox', { name: '種目を検索・入力' }).fill(name);
    await tap(`「${name}」をカスタム種目として新規登録`);
  }
  const titles = page.getByTitle(/を長押しして並べ替え$/);
  const bottom = await page.locator('nav').evaluate((el) => el.getBoundingClientRect().top);
  const scrollY = () => page.evaluate(() => window.scrollY);
  await page.evaluate(() => window.scrollTo(0, 0));
  await titles.first().hover();
  await page.mouse.down();
  await expect(page.locator('[data-drag-position]')).toBeVisible();
  await page.mouse.move(110, bottom - 30);
  await expect(titles.last()).not.toBeInViewport();
  await expect(page.locator('[data-exercise]').last()).toHaveCSS('height', '52px');
  const initial = await scrollY();
  await page.mouse.wheel(0, 90);
  await page.waitForTimeout(550);
  expect(await scrollY()).toBe(initial);
  await page.mouse.move(110, bottom - 4);
  await expect.poll(scrollY, { timeout: 350, intervals: [25] }).toBeGreaterThan(initial);
  await expect
    .poll(() => titles.last().evaluate((el) => el.getBoundingClientRect().bottom))
    .toBeLessThanOrEqual(bottom);
  await expect(titles.last()).toBeInViewport({ ratio: 1 });
  await page.mouse.move(
    110,
    await page
      .locator('[data-exercise]')
      .nth(10)
      .evaluate((el) => el.getBoundingClientRect().top + 22),
  );
  await expect(page.locator('[data-drag-position="11"]')).toBeVisible();
  const stopped = await scrollY();
  await page.waitForTimeout(200);
  expect(await scrollY()).toBe(stopped);
  await page.screenshot({ path: 'test-results/long-drag.png' });
  await page.mouse.up();
  await expect(titles.nth(10)).toHaveText('バーベルベンチプレス');
  await expect(titles.nth(10)).toBeInViewport({ ratio: 1 });
  // 長い一覧の途中から持ち上げても、つかんだ行が指から離れない。
  await waitForCards(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const moved = titles.nth(10);
  await moved.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const position = await scrollY();
  const center = await moved.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return rect.top + rect.height / 2;
  });
  await page.mouse.move(95, center);
  await page.mouse.down();
  await expect(page.locator('[data-drag-position]')).toBeVisible();
  await page.mouse.move(95, center - 10);
  await expect(page.locator('[data-drag-position="11"]')).toBeVisible();
  await expect
    .poll(async () => {
      const row = await moved.boundingBox();
      return Math.abs((row?.y ?? 0) + (row?.height ?? 0) / 2 - (center - 10));
    })
    .toBeLessThan(2);
  expect(
    await moved.evaluate(
      (el) => el.closest('[data-exercise]')?.getAnimations({ subtree: true }).length,
    ),
  ).toBe(0);
  // 待機中は固定タイマーがないため、画面上端まで指を移動する。
  const beforeUp = await scrollY();
  await page.mouse.move(95, 4);
  await expect.poll(scrollY).toBeLessThan(beforeUp);
  await expect(page.locator('[data-drag-position="1"]')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(moved).toHaveText('バーベルベンチプレス');
  await expect.poll(scrollY).toBe(position);
  await page.mouse.wheel(0, 80);
  await expect.poll(scrollY).toBeGreaterThan(position);
});

test('セットを左スワイプで削除し、完了状態を復元できる', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/');
  const button = firstButton(page);
  const field = setField(page, 'バーベルベンチプレス');
  await button('開始').tap();
  await field(1, '重量').fill('40');
  await field(2, '重量').fill('50');
  await field(2, '回数').fill('8');
  await field(3, '重量').fill('60');
  await button('セット2 完了').tap();
  await expect(button('セット2 完了解除')).toBeVisible();
  const session = await page.context().newCDPSession(page);
  const swipe = async (dx: number, dy = 0, finish: 'release' | 'return' | 'cancel' = 'release') => {
    const input = field(2, 'RIR');
    await input.evaluate((element) =>
      element.scrollIntoView({ block: 'center', behavior: 'instant' }),
    );
    await input.tap({ trial: true });
    const start = await input.evaluate((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    });
    const move = (x: number, y: number) =>
      session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: start.x + x, y: start.y + y }],
      });
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
    // 1フレームで終点へ飛ばさず、指で行を引く途中の移動も送る。
    for (let step = 1; step <= 6; step++) await move((dx * step) / 6, (dy * step) / 6);
    if (dx === -110 && !dy) await expect(page.getByText('削除', { exact: true })).toBeVisible();
    if (finish === 'return') await move(-10, 0);
    await session.send('Input.dispatchTouchEvent', {
      type: finish === 'cancel' ? 'touchCancel' : 'touchEnd',
      touchPoints: [],
    });
  };
  await swipe(-40);
  await swipe(95);
  await swipe(-110, 0, 'return');
  await swipe(-110, 0, 'cancel');
  await expect(button('元に戻す')).toHaveCount(0);
  await expect(button('セット2 完了解除')).toBeVisible();
  await swipe(-110);
  await expect(field(1, '重量')).toHaveValue('40');
  await expect(field(2, '重量')).toHaveValue('60');
  await expect(field(3, '重量')).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: 'セット2を削除' })).toBeVisible();
  // フリック直後のタップ抑制期間を避け、案内を読んでからの独立したタップを再現する。
  await page.waitForTimeout(500);
  await button('元に戻す').tap();
  await expect(button('元に戻す')).toHaveCount(0);
  await expect(button('セット2 完了解除')).toBeVisible();
  await expect(field(2, '重量')).toHaveValue('50');
  await expect(field(2, '回数')).toHaveValue('8');
  await swipe(-110);
  await expect(button('元に戻す')).toBeVisible();
  await page.reload();
  await expect(field(2, '重量')).toHaveValue('60');
  await expect(field(3, '重量')).toHaveCount(0);
  await swipe(-100, -140);
  await expect(button('元に戻す')).toHaveCount(0);
  await expect(field(2, '重量')).toHaveValue('60');
});

test('幅320pxで休憩を調整し、終了通知と入力を維持する', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const start = Date.UTC(2026, 0, 1);
  await page.clock.setFixedTime(start);
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'vibrate', {
      value: (ms: number) => {
        document.body.dataset.vibration = String(ms);
        return true;
      },
    }),
  );
  await page.goto('/');
  const tap = tapFirstButton(page);
  await tap('開始');
  const timer = page.getByRole('timer');
  const manual = page.getByRole('button', { name: '休憩タイマーを開始' });
  await expect(timer).toHaveCount(0);
  await expect(manual).toHaveCSS('width', '44px');
  await expect(manual).toHaveCSS('height', '44px');
  await manual.tap();
  await expect(manual).toHaveCount(0);
  await expect(timer).toHaveText('02:00');
  expect(
    await page.locator('[data-rest-timer]').evaluate((el) => el.clientHeight),
  ).toBeLessThanOrEqual(60);
  await page.evaluate(() => window.scrollTo(0, 500));
  await expect(page.getByText('OpenTore', { exact: true })).not.toBeInViewport();
  await expect(page.getByText('記録中')).not.toBeInViewport();
  await expect(timer).toBeInViewport({ ratio: 1 });
  await tap('−15秒');
  await expect(timer).toHaveText('01:45');
  await tap('+15秒');
  await expect(timer).toHaveText('02:00');
  const weight = page.getByRole('textbox', { name: 'バーベルベンチプレス セット1 重量' });
  await weight.fill('45');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.clock.setFixedTime(start + 110000);
  await expect(timer).toHaveText('00:10');
  await tap('−15秒');
  await expect(timer).toHaveText('00:00');
  await expect(page.locator('body')).toHaveAttribute('data-vibration', '200');
  await expect(page.getByRole('progressbar', { name: '休憩の残り割合' })).toHaveAttribute(
    'aria-valuenow',
    '0',
  );
  await tap('タイマー停止');
  await expect(timer).toHaveCount(0);
  await expect(manual).toBeVisible();
  await manual.tap();
  await expect(timer).toHaveText('02:00');
  await expect(weight).toHaveValue('45');
});

test('種目を開閉し、次の未完了種目へ進んでから戻って訂正できる', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  const button = firstButton(page);
  await button('開始').tap();
  const bench = 'バーベルベンチプレス';
  const weight = page.getByRole('textbox', { name: `${bench} セット1 重量` });
  await weight.fill('50');
  await page.getByRole('textbox', { name: `${bench} セット1 回数` }).fill('8');
  for (const i of [1, 2, 3]) {
    await expect(button('次の種目へ')).toHaveCount(0);
    if (i > 1) await button(`セット${i} 直前と同じ`).tap();
    await button(`セット${i} 完了`).tap();
  }
  await expect(button(`${bench}を折りたたむ`)).toHaveText('3/3');
  await expect(page.getByRole('progressbar', { name: '全体の進捗' })).toHaveAttribute(
    'aria-valuenow',
    '33',
  );
  await button('次の種目へ').tap();
  await expect(weight).toHaveCount(0);
  await expect(
    page.locator('[data-exercise]').nth(1).getByRole('textbox').first(),
  ).toBeInViewport();
  await button(`${bench}を開く`).tap();
  await weight.fill('55');
  await button(`${bench}を折りたたむ`).tap();
  await button(`${bench}を開く`).tap();
  await expect(weight).toHaveValue('55');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('キーボードで表示領域が縮むと入力欄と増減ボタンを表示し、閉じるとナビが戻る', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  await page.getByRole('button', { name: '開始', exact: true }).first().tap();
  const field = page.getByRole('textbox', { name: 'ケーブルフライ セット3 重量' });
  await field.tap();
  const nav = page.getByRole('navigation');
  await expect(nav).toBeVisible();
  const resize = (height: number) =>
    page.evaluate((h) => {
      const viewport = window.visualViewport;
      if (!viewport) throw new Error('VisualViewport がありません');
      Object.defineProperty(viewport, 'height', { value: h, configurable: true });
      viewport.dispatchEvent(new Event('resize'));
    }, height);
  await resize(340);
  await expect(nav).toBeHidden();
  await expect
    .poll(() =>
      page
        .getByRole('group', { name: '重量を調整' })
        .evaluate((el) => el.getBoundingClientRect().bottom),
    )
    .toBeLessThanOrEqual(340);
  expect(await field.evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThan(60);
  await page.getByRole('button', { name: '+2.5kg', exact: true }).tap();
  await expect(field).toHaveValue('2.5');
  await resize(340);
  const reps = setField(page, 'バーベルベンチプレス')(1, '回数');
  await reps.evaluate((el) => (el as HTMLInputElement).focus({ preventScroll: true }));
  await expect.poll(() => reps.evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThan(0);
  await resize(280);
  await expect(nav).toBeHidden();
  await expect
    .poll(() =>
      page
        .getByRole('group', { name: '回数を調整' })
        .evaluate((el) => el.getBoundingClientRect().bottom),
    )
    .toBeLessThanOrEqual(280);
  await resize(740);
  await expect(nav).toBeVisible();
});

test('今週の実施日を表示し、別タブから記録を再開できる', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.clock.setFixedTime(new Date('2026-12-30T12:00:00'));
  await page.goto('/');
  const tap = tapFirstButton(page);
  await tap('開始');
  const weight = page.getByRole('textbox', { name: 'バーベルベンチプレス セット1 重量' });
  await weight.fill('40');
  await tap('設定');
  await tap('記録を再開');
  await expect(weight).toHaveValue('40');
  await page.getByRole('textbox', { name: 'バーベルベンチプレス セット1 回数' }).fill('6');
  for (const name of ['セット1 完了', '終了', '保存して終了', 'ホーム']) await tap(name);
  const today = page.getByRole('listitem', { name: '水曜日 1回' });
  await expect(today).toHaveAttribute('aria-current', 'date');
  await expect(page.getByText('次のおすすめ').locator('..')).toContainText('4 種目 · 12セット');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await tap('空のトレーニングを開始');
  await expect(page.getByRole('textbox', { name: 'トレーニング名' })).toHaveValue(
    'フリートレーニング',
  );
});

test('明暗設定を切り替えてもセット入力、増減、履歴とナビを使える', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const btn = firstButton(page);
  const expectLight = async () => {
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(246, 247, 245)');
    await expect(page.getByRole('navigation')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f6f7f5');
  };
  await expectLight();
  for (const tab of ['ルーティン', '履歴', '設定', 'ホーム']) {
    await btn(tab).tap();
    await expect(page.getByRole('heading', { name: tab, exact: true })).toBeVisible();
    await expectLight();
  }
  await btn('開始').tap();
  const weight = page.getByRole('textbox', { name: 'バーベルベンチプレス セット1 重量' });
  await weight.fill('42.5');
  await expect(page.locator('.setGrid[aria-current="step"]')).toHaveCSS(
    'background-color',
    'rgb(230, 249, 187)',
  );
  await page.emulateMedia({ colorScheme: 'light' });
  await expectLight();
  await expect(weight).toHaveValue('42.5');
  const reps = page.getByRole('textbox', { name: 'バーベルベンチプレス セット1 回数' });
  await reps.fill('7');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(reps).toHaveValue('7');
  await btn('+1回').tap();
  await expect(reps).toHaveValue('8');
  await btn('セット1 完了').tap();
  await expect(page.locator('.setGrid').filter({ has: weight })).toHaveCSS(
    'background-color',
    'rgb(237, 242, 239)',
  );
  await expectLight();
  await page.screenshot({ path: 'test-results/workout-light.png' });
  await btn('終了').tap();
  await expect(page.getByRole('dialog')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await btn('保存して終了').tap();
  await btn('胸の詳細').tap();
  await expect(page.getByRole('dialog')).toContainText('42.5 kg × 8');
});

test('休憩を延長して別タブに移っても復帰時の終了通知は一度だけ届く', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'vibrate', {
      value: () => {
        document.body.dataset.alerts = String(Number(document.body.dataset.alerts ?? 0) + 1);
        return true;
      },
    }),
  );
  await page.goto('/');
  const tap = tapFirstButton(page);
  await tap('開始');
  await tap('休憩タイマーを開始');
  await tap('+15秒');
  await tap('履歴');
  await page.clock.fastForward('02:01');
  const body = page.locator('body');
  await expect(body).not.toHaveAttribute('data-alerts', '1');
  await page.clock.fastForward('00:15');
  await expect(body).toHaveAttribute('data-alerts', '1');
  await page.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pageshow'));
  });
  await tap('記録を再開');
  await expect(page.getByRole('timer')).toHaveText('00:00');
  await tap('+15秒');
  await tap('タイマー停止');
  await page.clock.fastForward('00:16');
  await expect(body).toHaveAttribute('data-alerts', '1');
});
