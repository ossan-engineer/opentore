import { expect, test } from '@playwright/test';
import { firstButton, setField, tapFirstButton } from './actions';
import { waitForFirstSetSaved } from './persistence';

test('直前と同じは現在の行だけに表示し、自重の0kgと手入力のRIRを保持する', async ({ page }) => {
  const button = firstButton(page);
  const field = setField(page, 'バーベルベンチプレス');
  await page.goto('/');
  await button('開始').click();

  await field(1, '重量').fill('70');
  await field(1, '回数').fill('8');
  await field(1, 'RIR').fill('2');
  await button('セット1 完了').click();
  const use = button('セット2 直前と同じ');
  await expect(use).toBeVisible();
  await expect(page.getByText(/直前の重量/)).toHaveCount(0);
  await field(3, '回数').focus();
  await expect(use).toBeHidden();
  await field(2, '重量').fill('0');
  await field(2, 'RIR').fill('1');
  await use.click();
  await expect(field(2, '重量')).toHaveValue('0');
  await expect(field(2, '回数')).toHaveValue('8');
  await expect(field(2, 'RIR')).toHaveValue('1');
  await expect(use).toBeHidden();
});

test('前回メモは明示的にコピーしたときだけ入力する', async ({ page }) => {
  const button = firstButton(page);
  const field = setField(page, 'バーベルベンチプレス');
  await page.goto('/');
  await button('開始').click();

  const note = page.getByRole('textbox', { name: 'バーベルベンチプレスのメモ' });
  const add = button('バーベルベンチプレスのメモを追加');
  await expect(note).toHaveCount(0);
  await add.tap();
  await expect(note).toBeFocused();
  await button('バーベルベンチプレスのメモを閉じる').tap();
  await expect(note).toHaveCount(0);
  await add.tap();
  await note.fill('肩を下げる');
  await field(1, '重量').fill('50');
  await field(1, '回数').fill('8');
  for (const n of ['セット1 完了', '終了', '保存して終了', '閉じる', 'ホーム', '開始'])
    await button(n).click();
  await expect(page.getByText('肩を下げる')).toBeVisible();
  await expect(note).toHaveCount(0);
  await button('今回のメモにコピー').click();
  await expect(note).toHaveValue('肩を下げる');
  await expect(button('今回のメモにコピー')).toBeHidden();
  await note.clear();
  await expect(note).toBeFocused();
  await note.fill('胸を張る');
  await button('バーベルベンチプレスを折りたたむ').tap();
  await expect(page.getByText('肩を下げる')).toBeHidden();
  await button('バーベルベンチプレスを開く').tap();
  await expect(page.getByText('肩を下げる')).toBeVisible();
  await expect(field(1, '重量')).toHaveAttribute('placeholder', '50');
  await expect(field(1, '回数')).toHaveAttribute('placeholder', '8');
  await expect(note).toHaveValue('胸を張る');
});
test('自重の重量欄を案内し、0kgで完了した懸垂を保持する', async ({ page: p }) => {
  await p.goto('/');
  const tap = tapFirstButton(p);
  await tap('空のトレーニングを開始');
  await tap('種目を追加');
  await p.getByRole('textbox', { name: '種目を検索・入力' }).fill('懸垂');
  await p.getByRole('button', { name: /逆手懸垂.*背中/ }).tap();
  const weight = p.getByRole('textbox', { name: '逆手懸垂 セット1 重量' });
  const reps = p.getByRole('textbox', { name: '逆手懸垂 セット1 回数' });
  const complete = p.getByRole('button', { name: 'セット1 完了', exact: true });
  await expect(complete).toBeDisabled();
  await reps.fill('8');
  await expect(complete).toBeDisabled();
  await expect(weight).toHaveAttribute('aria-invalid', 'false');
  await expect(weight).toHaveAccessibleDescription(/自重は0kg/);
  await expect(reps).toHaveValue('8');
  await weight.fill('0');
  await expect(complete).toBeEnabled();
  await tap('セット1 完了');
  await waitForFirstSetSaved(p);
  await p.reload();
  await expect(p.getByRole('button', { name: 'セット1 完了解除' })).toBeVisible();
  await expect(weight).toHaveValue('0');
  await expect(reps).toHaveValue('8');
  await tap('終了');
  await tap('保存して終了');
  await tap('閉じる');
  await p
    .getByRole('button', { name: /の詳細$/ })
    .first()
    .tap();
  await expect(p.getByRole('dialog')).toContainText('0 kg × 8');
});

test('入力に応じて完了ボタンを切り替え、不正な欄だけを示す', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '開始', exact: true }).first().tap();
  const complete = page.getByRole('button', { name: 'セット1 完了', exact: true }).first();
  const field = (name: string) =>
    page.getByRole('textbox', { name: `バーベルベンチプレス セット1 ${name}` });
  await field('重量').fill('52.5');
  await expect(complete).toBeDisabled();
  await field('回数').fill('8');
  for (const [name, invalid, valid] of [
    ['重量', '-1', '0'],
    ['回数', '1.5', '1'],
    ['RIR', '11', '10'],
  ]) {
    await expect(complete).toBeEnabled();
    await field(name).fill(invalid);
    await expect(complete).toBeDisabled();
    await expect(field(name)).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('input[aria-invalid=true]')).toHaveCount(1);
    await expect(page.getByRole('timer')).toHaveCount(0);
    await field(name).fill(valid);
    await expect(field(name)).toHaveAttribute('aria-invalid', 'false');
  }
  await expect(complete).toBeEnabled();
  await field('回数').clear();
  await expect(complete).toBeDisabled();
  await expect(field('回数')).toHaveAttribute('aria-invalid', 'false');
});

test('直前のコピーと前回値での完了は入力値と休憩状態を守り、再読み込み後も残る', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  const tap = tapFirstButton(page);
  const field = setField(page, 'バーベルベンチプレス');
  await tap('開始');
  await field(1, '重量').fill('60');
  await field(1, '回数').fill('8');
  await field(1, 'RIR').fill('0');
  await tap('セット1 完了');
  await field(2, '重量').fill('65');
  await tap('セット2 直前と同じ');
  await expect(field(2, '重量')).toHaveValue('65');
  await expect(field(2, '回数')).toHaveValue('8');
  await expect(field(2, 'RIR')).toHaveValue('0');
  await expect(page.getByLabel('タイマー停止')).toBeVisible();
  await tap('終了');
  await tap('保存して終了');
  await tap('閉じる');
  await tap('ホーム');
  await tap('開始');
  await expect(page.getByText('前回をコピー')).toHaveCount(0);
  await expect(field(1, '重量')).toHaveValue('');
  await expect(field(1, '回数')).toHaveValue('');
  await tap('セット1 完了');
  await waitForFirstSetSaved(page, { weight: '60', reps: '8', done: true });
  await page.reload();
  await expect(field(1, '重量')).toHaveValue('60');
  await expect(field(1, '回数')).toHaveValue('8');
  await expect(page.getByLabel('タイマー停止')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

for (const width of [320, 375, 430]) {
  test(`幅${width}pxで重量と回数を増減して再読み込みできる`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('/');
    const button = firstButton(page);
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

test('数値欄を直接入力し、完了後の訂正とRIRの空欄を再読み込み後も保持する', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await page.getByRole('button', { name: '開始', exact: true }).first().tap();
  await expect(page.getByRole('switch', { name: '専用テンキー' })).toHaveCount(0);
  const field = (name: string) =>
    page.getByRole('textbox', { name: `バーベルベンチプレス セット1 ${name}` });
  for (const [name, value] of [
    ['重量', '60.5'],
    ['回数', '9'],
    ['RIR', '10'],
  ]) {
    const input = field(name);
    await input.tap();
    await expect(input).toBeEditable();
    await expect(input).toHaveAttribute('inputmode', name === '重量' ? 'decimal' : 'numeric');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await input.fill(value);
  }
  await page.getByRole('button', { name: 'セット1 完了', exact: true }).first().tap();
  await field('回数').clear();
  await expect(field('回数')).toHaveAttribute('aria-invalid', 'true');
  await expect(field('回数')).toHaveAccessibleDescription('回数は1以上の整数で入力してください');
  await field('回数').blur();
  await expect(field('回数')).toHaveValue('9');
  await field('回数').fill('7');
  await field('RIR').fill('0');
  await waitForFirstSetSaved(page, { rir: '0', done: true });
  await field('RIR').clear();
  await waitForFirstSetSaved(page, { weight: '60.5', reps: '7', rir: '', done: true });
  await page.reload();
  await expect(field('重量')).toHaveValue('60.5');
  await expect(field('回数')).toHaveValue('7');
  await expect(field('RIR')).toHaveValue('');
});

test('完了済みの行から次の行に移ると無効な訂正を戻し、移動先だけで増減できる', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  const tap = tapFirstButton(page);
  const field = setField(page, 'バーベルベンチプレス');
  await tap('開始');
  await field(1, '重量').fill('40');
  await field(1, '回数').fill('8');
  await tap('セット1 完了');
  await field(1, '回数').fill('0');
  await expect(field(1, '回数')).toHaveAccessibleDescription('回数は1以上の整数で入力してください');
  await field(2, '重量').tap();
  await expect(field(1, '回数')).toHaveValue('8');
  await expect(field(1, '回数')).toHaveAttribute('aria-invalid', 'false');
  await expect(page.getByRole('group', { name: '回数を調整' })).toHaveCount(0);
  const controls = page.getByRole('group', { name: '重量を調整' });
  await controls.getByRole('button', { name: '+2.5kg', exact: true }).tap();
  await expect(field(2, '重量')).toHaveValue('2.5');
  await expect(field(1, '重量')).toHaveValue('40');
});
