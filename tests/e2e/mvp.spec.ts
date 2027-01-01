import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import pkg from '../../package.json' with { type: 'json' };
import { downloadBackup, firstButton, setField, tapFirstButton } from './actions';
import { waitForFirstSetSaved } from './persistence';

test('タブの並び順と選択した画面の見出しが一致する', async ({ page }) => {
  await page.goto('/');
  const tabs = page.getByRole('navigation').getByRole('button');
  const labels = ['ホーム', 'ルーティン', '履歴', '設定'];
  await expect(tabs).toHaveText(labels);
  for (const [index, name] of labels.entries()) {
    await tabs.nth(index).tap();
    await expect(tabs.nth(index)).toHaveAttribute('aria-current', 'page');
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  }
});

test('routine, training, timer, persistence, prior sets', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'ホーム', exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/home.png', fullPage: false });
  await page.getByRole('button', { name: '開始', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'トレーニング', exact: true })).toBeVisible();
  const weight = page.getByRole('textbox', {
    name: 'バーベルベンチプレス セット1 重量',
    exact: true,
  });
  await weight.fill('80');
  await page
    .getByRole('textbox', { name: 'バーベルベンチプレス セット1 回数', exact: true })
    .fill('12');
  await page
    .getByRole('textbox', { name: 'バーベルベンチプレス セット1 RIR', exact: true })
    .fill('1');
  await page.getByRole('button', { name: 'セット1 完了', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'タイマー停止' })).toBeVisible();
  await page.screenshot({ path: 'test-results/workout.png', fullPage: false });
  await waitForFirstSetSaved(page);
  await page.reload();
  await expect(weight).toHaveValue('80');
  await expect(page.getByRole('button', { name: 'セット1 完了解除', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '終了', exact: true }).click();
  await page.getByRole('button', { name: '保存して終了', exact: true }).click();
  await expect(page.getByText('トレーニングを保存しました')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: '履歴', exact: true }).click();
  await expect(page.getByRole('heading', { name: '履歴', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '胸の詳細' }).click();
  await expect(page.getByText('80 kg × 12')).toBeVisible();
  await page.getByRole('button', { name: '閉じる', exact: true }).click();
  await page.getByRole('button', { name: 'ホーム', exact: true }).click();
  await page.getByRole('button', { name: '開始', exact: true }).first().click();
  await expect(page.getByText('前回', { exact: true })).toBeVisible();
  await expect(weight).toHaveAttribute('placeholder', '80');
  await page.getByRole('button', { name: 'セット1 完了', exact: true }).first().click();
  await expect(weight).toHaveValue('80');
  await expect(page.locator('.previousRow')).toHaveCount(0);
  await page.getByRole('button', { name: 'セット1 完了解除', exact: true }).click();
  await expect(page.getByText('前回', { exact: true })).toBeVisible();
  await weight.clear();
  await page.getByRole('button', { name: '+2.5kg', exact: true }).tap();
  await expect(weight).toHaveValue('82.5');
  expect(errors).toEqual([]);
});
test('create and edit routine, custom exercise, export backup', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'ルーティン', exact: true }).click();
  await page.getByRole('button', { name: 'ルーティンを作成' }).click();
  const name = page.getByRole('textbox', { name: 'ルーティン名' });
  const save = page.getByRole('button', { name: '保存', exact: true });
  await name.fill(' 背中 ');
  await expect(save).toBeDisabled();
  await page.getByRole('textbox', { name: '種目を検索・入力' }).fill('Pull Up');
  await page
    .getByRole('button', { name: '「Pull Up」をカスタム種目として新規登録', exact: true })
    .click();
  await save.click();
  await expect(page.getByRole('heading', { name: '背中', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '背中を編集' }).click();
  await expect(name).toHaveValue('背中');
  await name.fill('　');
  await expect(save).toBeDisabled();
  await name.fill(' 背中の日 ');
  await save.click();
  await expect(page.getByRole('heading', { name: '背中の日', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'ホーム', exact: true }).click();
  await expect(page.getByRole('button', { name: '開始', exact: true })).toHaveCount(3);
  await expect(page.getByText('背中の日', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'すべて', exact: true }).click();
  await expect(page.getByRole('heading', { name: '背中の日', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'ホーム', exact: true }).click();
  await page.getByRole('button', { name: '空のトレーニングを開始' }).click();
  await page.getByRole('button', { name: '種目を追加', exact: true }).click();
  await page.getByRole('textbox', { name: '種目を検索・入力' }).fill('Custom Row');
  await page.getByRole('button', { name: '「Custom Row」をカスタム種目として新規登録' }).click();
  await expect(page.getByRole('textbox', { name: 'Custom Row セット1 重量' })).toBeVisible();
  await page.getByRole('button', { name: '設定', exact: true }).click();
  const exported = await downloadBackup(page);
  expect(exported.suggestedFilename()).toMatch(/^opentore-backup-.*\.json$/);
  const backupPath = await exported.path();
  if (!backupPath) throw new Error('Missing backup file');
  await page.getByRole('button', { name: 'ホーム', exact: true }).click();
  await page.getByRole('button', { name: 'トレーニングを破棄' }).click();
  await page.getByRole('button', { name: '破棄する', exact: true }).click();
  await page.getByRole('button', { name: '設定', exact: true }).click();
  await page.locator('input[type=file]').setInputFiles(backupPath);
  await page.getByRole('button', { name: '復元する', exact: true }).click();
  await expect(page.getByText('復元しました')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Custom Row セット1 重量' })).toBeVisible();
});

test('OpenTore branding and compatibility with Repbase v1 data', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'ホーム', exact: true })).toBeVisible();
  await expect(page).toHaveTitle('OpenTore（オープントレ） | 筋トレ記録');
  await expect(page.getByText('OpenTore', { exact: true })).toBeVisible();
  await expect(page.getByText(`v${pkg.version}`, { exact: true })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f6f7f5');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    'href',
    '/manifest.webmanifest',
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    'href',
    '/icon-192.png',
  );
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest.name).toBe('OpenTore（オープントレ）');
  expect(manifest.short_name).toBe('OpenTore');
  expect(manifest.id).toBe('/');
  for (const size of [192, 512]) {
    const src = `/icon-${size}.png`;
    expect(manifest.icons).toContainEqual(expect.objectContaining({ src }));
    const dimensions = await page.evaluate(async (url) => {
      const icon = new Image();
      icon.src = url;
      await icon.decode();
      return [icon.naturalWidth, icon.naturalHeight];
    }, src);
    expect(dimensions).toEqual([size, size]);
  }
  await page.goto('/manifest.webmanifest');
  // 旧版の IndexedDB と同じ形式でスナップショットを保存する。
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const del = indexedDB.deleteDatabase('repbase-v1');
      del.onerror = () => reject(del.error);
      const open = indexedDB.open('repbase-v1', 10);
      open.onupgradeneeded = () => open.result.createObjectStore('snapshots', { keyPath: 'id' });
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    const tx = db.transaction('snapshots', 'readwrite');
    const finishedAt = Date.now() - 60000;
    const exercise = {
      id: 'legacy-exercise',
      name: 'Bench Press (Barbell)',
      note: '旧版メモ',
      sets: [{ id: 'legacy-set', weight: '80', reps: '12', rir: '1', done: true, warmup: false }],
    };
    tx.objectStore('snapshots').put({
      id: 'local',
      state: {
        version: 1,
        active: null,
        history: [
          {
            id: 'legacy-workout',
            name: '旧版の胸',
            startedAt: finishedAt - 3600000,
            finishedAt,
            exercises: [exercise],
          },
        ],
        routines: [
          {
            id: 'legacy-routine',
            name: '旧版ルーティン',
            exercises: [{ ...exercise, sets: [{ ...exercise.sets[0], done: false }] }],
          },
        ],
        rest: null,
        restSeconds: 120,
      },
    });
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.goto('/');
  await expect(
    page
      .getByRole('region', { name: 'ルーティンから開始' })
      .getByText('旧版ルーティン', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: '履歴', exact: true }).click();
  await page.getByRole('button', { name: '旧版の胸の詳細' }).click();
  await expect(page.getByText('80 kg × 12')).toBeVisible();
  await expect(page.getByText('旧版メモ')).toBeVisible();
  await page.getByRole('button', { name: '閉じる', exact: true }).click();
  await page.getByRole('button', { name: 'ルーティン', exact: true }).click();
  await page.getByRole('button', { name: '旧版ルーティンを編集' }).click();
  const exerciseName = page.getByRole('textbox', { name: '種目名', exact: true });
  await expect(exerciseName).toHaveValue('バーベルベンチプレス');
  await exerciseName.fill('胸の日のベンチ');
  await page.getByRole('button', { name: '保存', exact: true }).click();
  await expect(page.getByText('ルーティンを保存しました')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: '開始', exact: true }).first().click();
  await expect(page.getByRole('textbox', { name: '胸の日のベンチ セット1 重量' })).toBeVisible();
  await expect(page.getByText('前回', { exact: true })).toBeVisible();
});

test('設定ではヘッダーだけに版を表示し、両リンクは同じ配布コミットを参照する', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '設定', exact: true }).click();
  const version = page.getByText(`v${pkg.version}`, { exact: true });
  await expect(version).toHaveCount(1);
  const header = page.getByRole('banner');
  await expect(header.locator(version)).toBeVisible();
  await expect(header.getByText('OpenTore', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'アプリ情報', exact: true })).toBeVisible();
  const source = page.getByRole('link', { name: 'ソースコード' });
  await expect(source).toHaveAttribute(
    'href',
    /^https:\/\/github\.com\/[^/]+\/[^/]+\/tree\/[a-f0-9]{40}$/,
  );
  const url = await source.getAttribute('href');
  await expect(page.getByRole('link', { name: 'ライセンス（AGPL v3）' })).toHaveAttribute(
    'href',
    `${url?.replace('/tree/', '/blob/')}/LICENSE`,
  );
});

test('アプリ情報のアイコンから別タブを開き、元のタブで記録を再開できる', async ({
  page,
  context,
}) => {
  await context.route('https://github.com/**', (route) => route.fulfill({ body: '外部ページ' }));
  await page.goto('/');
  const tap = tapFirstButton(page);
  await tap('開始');
  const weight = page.getByRole('textbox', { name: 'バーベルベンチプレス セット1 重量' });
  await weight.fill('45');
  await tap('設定');
  for (const label of ['ソースコード', 'ライセンス（AGPL v3）']) {
    const link = page.getByRole('link', { name: `${label}（新しいタブで開く）`, exact: true });
    const icon = link.locator('svg');
    await expect(icon).toHaveCSS('width', '16px');
    await expect(icon).toHaveCSS('color', await link.evaluate((el) => getComputedStyle(el).color));
    const [popup] = await Promise.all([page.waitForEvent('popup'), icon.tap()]);
    await expect(popup).toHaveURL((await link.getAttribute('href')) ?? '');
    expect(await popup.evaluate(() => window.opener === null)).toBe(true);
    await popup.close();
  }
  await tap('記録を再開');
  await expect(weight).toHaveValue('45');
});

test('和名と英語で同じ標準種目を検索し、部位を確認して追加できる', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '空のトレーニングを開始' }).click();
  await page.getByRole('button', { name: '種目を追加', exact: true }).click();
  const input = page.getByRole('textbox', { name: '種目を検索・入力' });
  const option = page.getByRole('button', { name: /バーベルスクワット.*脚/ });
  await input.fill('スクワット');
  await expect(option).toBeVisible();
  await input.fill('SQUAT');
  await option.click();
  await expect(
    page.getByRole('textbox', { name: 'バーベルスクワット セット1 重量' }),
  ).toBeVisible();
});

test('完了したセットを訂正しても休憩と完了状態を維持し、履歴に訂正値を残す', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-01-01T00:00:00Z'));
  await page.goto('/');
  const button = firstButton(page);
  const field = (name: string) =>
    page.getByRole('textbox', { name: `バーベルベンチプレス セット1 ${name}`, exact: true });
  await button('開始').click();
  const weight = field('重量');
  const reps = field('回数');
  const rir = field('RIR');
  await weight.fill('70');
  await reps.fill('8');
  await rir.fill('2');
  await button('セット1 完了').click();
  await button('+15秒').click();
  await expect(page.getByText('02:15')).toBeVisible();
  const undo = button('セット1 完了解除');
  await reps.fill('7');
  await expect(undo).toBeVisible();
  await weight.clear();
  await expect(weight).toHaveAttribute('aria-invalid', 'true');
  await weight.fill('72.5');
  await rir.fill('0');
  await expect(undo).toBeVisible();
  await expect(page.getByText('02:15')).toBeVisible();
  await reps.fill('0');
  await expect(reps).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('回数は1以上の整数で入力してください')).toBeVisible();
  await reps.blur();
  await expect(reps).toHaveValue('7');
  await expect(reps).toHaveAttribute('aria-invalid', 'false');
  await expect(page.getByText('入力が無効なため、直前の値に戻しました')).toBeVisible();
  await rir.fill('11');
  await expect(rir).toHaveAttribute('aria-invalid', 'true');
  await page.reload();
  await expect(weight).toHaveValue('72.5');
  await expect(reps).toHaveValue('7');
  await expect(rir).toHaveValue('0');
  await expect(undo).toBeVisible();
  await expect(page.getByText('02:15')).toBeVisible();
  await button('タイマー停止').click();
  await rir.clear();
  await expect(button('タイマー停止')).toHaveCount(0);
  await expect(undo).toBeVisible();
  await undo.click();
  await expect(undo).toHaveCount(0);
  await button('セット1 完了').click();
  await rir.fill('1');
  await button('終了').click();
  await button('保存して終了').click();
  await page.getByText('トレーニングを保存しました').waitFor();
  await button('閉じる').click();
  await button('胸の詳細').click();
  await expect(page.getByText('72.5 kg × 7')).toBeVisible();
  await expect(page.getByText('RIR 1')).toBeVisible();
});

test('ウォームアップを除いて番号を振り、履歴にも反映する', async ({ page }) => {
  await page.goto('/');
  const button = firstButton(page);
  const field = setField(page, 'バーベルベンチプレス');
  await button('開始').click();
  await button('セット1 ウォームアップ切替').click();
  await expect(button('セットW1 ウォームアップ切替')).toHaveText('W');
  await expect(button('セット1 ウォームアップ切替')).toHaveText('1');
  await button('セット2 ウォームアップ切替').click();
  await expect(button('セットW2 ウォームアップ切替')).toHaveText('W');
  await button('バーベルベンチプレスの削除メニュー').click();
  await page.getByRole('menuitem', { name: 'セットW2を削除' }).click();
  await button('元に戻す').click();
  await expect(button('セットW2 ウォームアップ切替')).toHaveText('W');
  for (const label of ['W1', '1']) {
    await field(label, '重量').fill(label === 'W1' ? '40' : '70');
    await field(label, '回数').fill('8');
    await button(`セット${label} 完了`).click();
  }
  await button('終了').click();
  await button('保存して終了').click();
  await button('閉じる').click();
  await button('胸の詳細').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('40 kg × 8').locator('..')).toContainText('W');
  await expect(dialog.getByText('70 kg × 8').locator('..')).toContainText('1');
});

test('前回のWを通常セットに流用せず、区分ごとに前回値を引き継ぐ', async ({ page }) => {
  await page.goto('/');
  const button = firstButton(page);
  const field = setField(page, 'バーベルベンチプレス');
  const finish = async () => {
    await button('終了').click();
    await button('保存して終了').click();
    await button('閉じる').click();
    await expect(page.getByRole('heading', { name: '履歴' })).toBeVisible();
    await button('ホーム').click();
  };

  await button('開始').click();
  await button('セット1 ウォームアップ切替').click();
  await field('W1', '重量').fill('40');
  await field('W1', '回数').fill('10');
  await button('セットW1 完了').click();
  await finish();

  await button('開始').click();
  await expect(field(1, '重量')).toHaveAttribute('placeholder', '–');
  await expect(button('セット1 完了')).toBeDisabled();
  await expect(field(1, '重量')).toHaveValue('');
  await expect(button('セット1 完了解除')).toHaveCount(0);
  await button('セット1 ウォームアップ切替').click();
  await expect(page.getByText('前回W', { exact: true })).toBeVisible();
  await button('セットW1 完了').click();
  await expect(field('W1', '重量')).toHaveValue('40');
  await field(1, '重量').fill('70');
  await field(1, '回数').fill('10');
  await button('セット1 完了').click();
  await finish();
  // 2回のウォームアップ（各400 kg）と通常セット（700 kg）を合計する。
  await expect(page.getByText(/^1\.5\s*t$/)).toBeVisible();

  await button('開始').click();
  await expect(field(1, '重量')).toHaveAttribute('placeholder', '70');
  await button('セット1 ウォームアップ切替').click();
  await button('セット1 ウォームアップ切替').click();
  await expect(field('W2', '重量')).toHaveAttribute('placeholder', '–');
  await button('セット1 完了').click();
  await expect(field(1, '重量')).toHaveValue('70');
  await expect(field(1, '回数')).toHaveValue('10');
});

test('前回のRIRを初期入力し、削除した空欄・明示した0・初期値を区別する', async ({ page }) => {
  await page.goto('/');
  const button = firstButton(page);
  const field = setField(page, 'バーベルベンチプレス');
  const finish = async () => {
    await button('終了').click();
    await button('保存して終了').click();
    await expect(page.getByText('トレーニングを保存しました')).toBeVisible();
    await button('閉じる').click();
  };

  await button('開始').click();
  for (const index of [1, 2, 3]) {
    await field(index, '重量').fill('70');
    await field(index, '回数').fill('8');
    await field(index, 'RIR').fill(index === 2 ? '0' : '2');
    await button(`セット${index} 完了`).click();
  }
  await finish();
  await button('ホーム').click();
  await button('開始').click();
  await expect(page.locator('.previousRow').first().getByText('2', { exact: true })).toBeVisible();
  await expect(field(1, 'RIR')).toHaveValue('2');
  await expect(field(2, 'RIR')).toHaveValue('0');
  await field(1, 'RIR').clear();
  await field(1, '重量').fill('72.5');
  await field(1, '回数').fill('6');
  await waitForFirstSetSaved(page, { weight: '72.5', reps: '6', rir: '' });
  await page.reload();
  await expect(field(1, '重量')).toHaveValue('72.5');
  await expect(field(1, '回数')).toHaveValue('6');
  await expect(field(1, 'RIR')).toHaveValue('');
  await button('セット1 完了').click();
  await expect(field(1, 'RIR')).toHaveValue('');
  await expect(field(1, 'RIR')).toHaveAttribute('placeholder', '–');
  await expect(field(3, 'RIR')).toHaveValue('2');
  await button('セットを追加').click();
  await expect(field(4, 'RIR')).toHaveValue('');
  await field(2, 'RIR').fill('1');
  await field(2, 'RIR').fill('0');
  await button('セット2 完了').click();
  await expect(field(2, '重量')).toHaveValue('70');
  await expect(field(2, '回数')).toHaveValue('8');
  await field(3, '回数').fill('5');
  await button('セット3 完了').click();
  await finish();
  await page.reload();
  await button('履歴').click();
  await button('胸の詳細').click();
  const detail = page.getByRole('dialog');
  await expect(detail.getByText('70 kg × 5').locator('..')).toContainText('RIR 2');
  await expect(detail.getByText('72.5 kg × 6').locator('..')).toContainText('RIR —');
  await expect(detail.getByText('70 kg × 8').locator('..')).toContainText('RIR 0');
});

test('終了前に保存対象を確認し、入力に戻ってから完了分だけを保存できる', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.clock.setFixedTime(new Date('2026-01-01T00:00:00Z'));
  await page.goto('/');
  const tap = tapFirstButton(page);
  const field = setField(page, 'バーベルベンチプレス');
  await tap('開始');
  await tap('終了');
  await expect(page.getByText('セットを1つ以上完了してください')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await tap('セット1 ウォームアップ切替');
  await tap('バーベルベンチプレスのメモを追加');
  await page.getByRole('textbox', { name: 'バーベルベンチプレスのメモ' }).fill('肩を下げる');
  await field(1, 'RIR').fill('0');
  for (const [i, weight] of ['40', '72.5'].entries()) {
    await field(i === 0 ? 'W1' : 1, '重量').fill(weight);
    await field(i === 0 ? 'W1' : 1, '回数').fill('8');
    await tap(`セット${i === 0 ? 'W1' : 1} 完了`);
  }
  await page.clock.setFixedTime(new Date('2026-01-01T00:01:15Z'));
  await tap('終了');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('01:15');
  await expect(dialog).toContainText('2セット');
  await expect(dialog).toContainText('900 kg');
  await expect(dialog.getByRole('alert')).toHaveCount(0);
  await tap('記録に戻る');
  await field(2, '重量').fill('60');
  await field(2, '回数').fill('5');
  await tap('終了');
  await expect(dialog.getByRole('alert')).toContainText('1セット');
  await tap('記録に戻る');
  await expect(field(2, '重量')).toHaveValue('60');
  await expect(field(2, '回数')).toHaveValue('5');
  await tap('トレーニングを終了');
  await expect(dialog).toContainText('900 kg');
  await page.clock.setFixedTime(new Date('2026-01-01T00:01:25Z'));
  await tap('保存して終了');
  await expect(dialog).toHaveAccessibleName('トレーニングを保存しました');
  await expect(dialog).toContainText('胸');
  await expect(dialog).toContainText('01:15');
  await expect(dialog).toContainText('2セット');
  await expect(dialog).toContainText('900 kg');
  await expect(dialog).toContainText('16回');
  await page.setViewportSize({ width: 320, height: 568 });
  const toggle = dialog.getByRole('button', { name: 'トレーニング詳細' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(dialog.getByText('肩を下げる')).toBeHidden();
  await toggle.tap();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(dialog.getByText('肩を下げる')).toBeVisible();
  await expect(dialog.getByText('40 kg × 8回').locator('..')).toContainText('W1');
  const last = dialog.getByText('72.5 kg × 8回');
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await expect(last.locator('..')).toContainText('RIR 0');
  await expect(dialog).not.toContainText('60 kg × 5');
  for (const name of ['Markdown でコピー', '閉じる']) {
    await expect(dialog.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
  }
  await page.screenshot({
    path: 'test-results/expanded.png',
    animations: 'disabled',
    scale: 'css',
  });
  await toggle.tap();
  await expect(dialog.getByText('肩を下げる')).toBeHidden();
  await tap('閉じる');
  await page.reload();
  await tap('履歴');
  await expect(page.getByText(/2 セット · 01:15/)).toBeVisible();
  await tap('胸の詳細');
  await expect(dialog).toContainText('900 kg');
  await expect(dialog).toContainText('16回');
  await expect(dialog).toContainText('肩を下げる');
  await expect(dialog).toContainText('40 kg × 8');
  await expect(dialog).toContainText('72.5 kg × 8');
  await expect(dialog).not.toContainText('60 kg × 5');
});
test('部分一致の候補と新規登録を区別し、同名の登録を防ぐ', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'ルーティン', exact: true }).click();
  await page.getByRole('button', { name: 'ルーティンを作成' }).click();
  const input = page.getByRole('textbox', { name: '種目を検索・入力' });
  await input.fill('懸垂');
  await expect(page.getByRole('button', { name: /「懸垂」をカスタム/ })).toBeVisible();
  await page.getByRole('button', { name: /逆手懸垂.*背中/ }).click();
  await expect(page.locator('input[value="逆手懸垂"]')).toBeVisible();
  await input.fill('Chin Up');
  await expect(page.getByRole('button', { name: /新規登録/ })).toHaveCount(0);
  await input.fill('片手懸垂');
  await page.getByRole('button', { name: /新規登録/ }).click();
  await input.fill('片手懸垂');
  await expect(page.getByRole('button', { name: /新規登録/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /片手懸垂.*編集中/ })).toBeVisible();
  await page.getByRole('textbox', { name: '種目名', exact: true }).last().fill(' 片手懸垂　');
  await input.fill('片手懸垂');
  await expect(page.getByRole('button', { name: /新規登録/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /片手懸垂.*編集中/ })).toBeVisible();
});

test('保存後のコピーを再試行し、履歴詳細と一括出力の Markdown を照合する', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    let fail = true;
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          if (fail) {
            fail = false;
            throw new Error('コピー失敗');
          }
          document.body.dataset.copied = text;
        },
      },
    });
  });
  const tap = tapFirstButton(page);
  const field = setField(page, 'バーベルベンチプレス');
  const dialog = page.getByRole('dialog');
  for (const weight of ['50', '70']) {
    await tap('開始');
    await field(1, '重量').fill(weight);
    await field(1, '回数').fill('8');
    await tap('セット1 完了');
    await field(2, '重量').fill('65');
    await field(2, '回数').fill('5');
    await tap('終了');
    await tap('保存して終了');
    await expect(dialog).toHaveAccessibleName('トレーニングを保存しました');
    if (weight === '50') {
      await tap('閉じる');
      await tap('ホーム');
    }
  }
  await expect(dialog.getByRole('button', { name: 'Markdown でコピー' })).toBeInViewport();
  await page.screenshot({ path: 'test-results/saved.png', animations: 'disabled', scale: 'css' });
  await tap('Markdown でコピー');
  await expect(dialog.getByRole('status')).toContainText('コピーできませんでした');
  await tap('Markdown でコピー');
  await expect(dialog.getByRole('status')).toHaveText('コピーしました');
  const body = page.locator('body');
  const saved = await body.getAttribute('data-copied');
  expect(saved).toContain('### バーベルベンチプレス');
  expect(saved).toContain('70 kg × 8 回');
  expect(saved).toContain('- 完了セット数：1セット\n- 総レップ数：8回\n- 総重量：560 kg');
  expect(saved).not.toContain('50 kg');
  expect(saved).not.toContain('65 kg');
  await tap('閉じる');
  await expect(page.getByRole('button', { name: '胸の詳細' })).toHaveCount(2);
  const exportMarkdown = async (label: string) => {
    await tap(label);
    const items = page.getByRole('menuitem');
    await expect(items).toHaveText(['Markdown でコピー', 'ファイル保存（.md）']);
    const download = page.waitForEvent('download');
    await items.last().click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/^opentore-history-\d{4}-\d{2}-\d{2}\.md$/);
    const markdown = await readFile(await file.path(), 'utf8');
    await page.evaluate(() => {
      delete document.body.dataset.copied;
    });
    await tap(label);
    await items.first().click();
    await expect(page.getByText('コピーしました').first()).toBeVisible();
    expect(await body.getAttribute('data-copied')).toBe(markdown);
    return markdown;
  };
  const all = await exportMarkdown('履歴をすべて書き出す');
  expect(all).toContain('50 kg × 8 回');
  expect(all).toContain(saved);
  expect(all.match(/^## /gm)).toHaveLength(2);
  await tap('胸の詳細');
  expect(await exportMarkdown('この記録を書き出す')).toBe(saved);
});
