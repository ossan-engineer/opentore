import { expect, test } from '@playwright/test';
import { waitForFirstSetSaved } from './persistence';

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
test('自重の重量欄を案内し、0kgで完了した懸垂を保持する', async ({ page: p }) => {
  await p.goto('/');
  const tap = (name: string) => p.getByRole('button', { name, exact: true }).first().tap();
  await tap('空のトレーニングを開始');
  await tap('種目を追加');
  await p.getByRole('textbox', { name: '種目を検索・入力' }).fill('懸垂');
  await p.getByRole('button', { name: /逆手懸垂.*背中/ }).tap();
  const weight = p.getByRole('textbox', { name: '逆手懸垂 セット1 重量' });
  const reps = p.getByRole('textbox', { name: '逆手懸垂 セット1 回数' });
  await reps.fill('8');
  await tap('セット1 完了');
  await expect(weight).toHaveAccessibleDescription(/自重は0kg/);
  await expect(reps).toHaveValue('8');
  await weight.fill('0');
  await tap('セット1 完了');
  await waitForFirstSetSaved(p);
  await p.reload();
  await expect(p.getByRole('button', { name: 'セット1 完了解除' })).toBeVisible();
  await expect(weight).toHaveValue('0');
  await expect(reps).toHaveValue('8');
  await tap('終了');
  await tap('保存して終了');
  await p
    .getByRole('button', { name: /の詳細$/ })
    .first()
    .tap();
  await expect(p.getByRole('dialog')).toContainText('0 kg × 8');
});

test('直前と前回のコピーは入力値と休憩状態を守り、再読み込み後も残る', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).first().tap();
  const field = (i: number, n: string) =>
    page.getByRole('textbox', { name: `バーベルベンチプレス セット${i} ${n}` });
  await tap('開始');
  await field(1, '重量').fill('60');
  await field(1, '回数').fill('8');
  await field(1, 'RIR').fill('0');
  await tap('セット1 完了');
  await field(2, '重量').fill('65');
  await tap('セット2 直前をコピー');
  await expect(field(2, '重量')).toHaveValue('65');
  await expect(field(2, '回数')).toHaveValue('8');
  await expect(field(2, 'RIR')).toHaveValue('0');
  await expect(page.getByLabel('タイマー停止')).toBeVisible();
  await tap('終了');
  await tap('保存して終了');
  await tap('ホーム');
  await tap('開始');
  await tap('セット1 前回をコピー');
  await waitForFirstSetSaved(page, { weight: '60', reps: '8', done: false });
  await page.reload();
  await expect(field(1, '重量')).toHaveValue('60');
  await expect(field(1, '回数')).toHaveValue('8');
  await expect(page.getByLabel('タイマー停止')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

for (const width of [320, 375, 430]) {
  test(`幅${width}pxで重量と回数を増減して再読み込みできる`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/');
    const button = (name: string) => page.getByRole('button', { name, exact: true }).first();
    const field = (name: string) =>
      page.getByRole('textbox', { name: `バーベルベンチプレス セット1 ${name}` });
    await button('開始').tap();
    await field('重量').fill('60.25');
    await button('+2.5kg').tap();
    await expect(field('重量')).toHaveValue('62.75');
    await button('−5kg').tap();
    await expect(field('重量')).toHaveValue('57.75');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await field('回数').tap();
    await button('+1回').tap();
    await expect(button('−1回')).toBeDisabled();
    await button('+1回').tap();
    await expect(field('回数')).toHaveValue('2');
    await button('セット1 完了').tap();
    await field('回数').tap();
    await button('−1回').tap();
    await waitForFirstSetSaved(page, { weight: '57.75', reps: '1', done: true });
    await page.reload();
    await expect(field('重量')).toHaveValue('57.75');
    await expect(field('回数')).toHaveValue('1');
    await expect(button('セット1 完了解除')).toBeVisible();
  });
}

test('専用テンキーで入力、訂正、取消、RIR空欄と再読み込みを扱う', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await page.getByRole('button', { name: '開始', exact: true }).first().tap();
  await page.getByRole('switch', { name: '専用テンキー' }).tap();
  const field = (name: string) =>
    page.getByRole('textbox', { name: `バーベルベンチプレス セット1 ${name}` });
  const pad = page.getByRole('dialog', { name: 'セット入力テンキー' });
  const key = (name: string) => pad.getByRole('button', { name, exact: true });
  const press = async (...names: string[]) => {
    for (const name of names) await key(name).tap();
  };
  await field('重量').tap();
  await press('6', '0', '.', '5', '+2.5kg', '次へ', '8', '+1回', '次へ', '1', '1');
  await expect(key('反映')).toBeDisabled();
  await press('1文字削除', '0', '前へ', '次へ');
  expect(await pad.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await press('反映');
  await expect(field('重量')).toHaveValue('63');
  await expect(field('回数')).toHaveValue('9');
  await expect(field('RIR')).toHaveValue('10');
  await page.getByRole('button', { name: 'セット1 完了', exact: true }).first().tap();
  await field('回数').tap();
  await press('1文字削除');
  await expect(key('反映')).toBeDisabled();
  await press('キャンセル');
  await expect(field('回数')).toHaveValue('9');
  await field('RIR').tap();
  await press('RIRを0に設定', '1文字削除', '前へ', '7', '反映');
  await waitForFirstSetSaved(page, { weight: '63', reps: '7', rir: '', done: true });
  await page.reload();
  await expect(field('回数')).toHaveValue('7');
  await expect(field('RIR')).toHaveValue('');
});
