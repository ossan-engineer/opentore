import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { downloadBackup, firstButton } from './actions';
import { readFirstActiveSet, waitForFirstSetSaved } from './persistence';

const exportBackup = async (page: Page) => {
  const file = await downloadBackup(page);
  expect(file.suggestedFilename()).toMatch(/^opentore-backup-\d{4}-\d{2}-\d{2}\.json$/);
  return readFile(await file.path(), 'utf8');
};

const selectBackup = (page: Page, json: string) =>
  page.locator('input[type=file]').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(json),
  });

test('休憩タイマーのオフを保持し、バックアップから復元して再びオンにできる', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.goto('/');
  const button = firstButton(page);
  await button('開始').click();
  await page.getByRole('textbox', { name: 'バーベルベンチプレス セット1 重量' }).fill('40');
  await page.getByRole('textbox', { name: 'バーベルベンチプレス セット1 回数' }).fill('8');
  await button('セット1 完了').click();
  await expect(button('タイマー停止')).toBeVisible();
  await button('設定').click();
  const enabled = page.getByRole('switch', { name: '休憩タイマーを使う' });
  await enabled.uncheck();
  await expect(enabled).not.toBeChecked();
  const duration = page.getByRole('combobox', { name: 'デフォルト休憩時間' });
  await expect(duration).toBeDisabled();
  const backup = await exportBackup(page);
  const { settings, session } = JSON.parse(backup);
  expect(settings.restEnabled).toBe(false);
  expect(session.rest).toBeNull();
  await enabled.check();
  await expect(duration).toBeEnabled();
  await selectBackup(page, backup);
  await button('復元する').click();
  await expect(enabled).not.toBeChecked();
  await page.reload();
  await button('設定').click();
  await expect(enabled).not.toBeChecked();
  await button('ホーム').click();
  await expect(button('休憩タイマーを開始')).toHaveCount(0);
  await expect(page.getByRole('timer')).toHaveCount(0);
  await page.getByRole('textbox', { name: 'バーベルベンチプレス セット2 重量' }).fill('40');
  await page.getByRole('textbox', { name: 'バーベルベンチプレス セット2 回数' }).fill('8');
  await button('セット2 完了').click();
  await expect(button('タイマー停止')).toHaveCount(0);
  await page.clock.fastForward('02:01');
  await expect(page.getByText('休憩終了！次のセットへ')).toHaveCount(0);
  await button('設定').click();
  await enabled.check();
  await button('ホーム').click();
  await page.getByRole('textbox', { name: 'バーベルベンチプレス セット3 重量' }).fill('40');
  await page.getByRole('textbox', { name: 'バーベルベンチプレス セット3 回数' }).fill('8');
  await button('セット3 完了').click();
  await expect(button('タイマー停止')).toBeVisible();
});

const workout = {
  id: 'active',
  name: '移行テスト',
  startedAt: 100,
  exercises: [
    {
      id: 'ex',
      name: 'Row',
      note: 'メモ',
      sets: [{ id: 'set', weight: '42', reps: '8', rir: '', done: true, warmup: false }],
    },
  ],
};
const legacy = {
  version: 1,
  active: workout,
  history: [{ ...workout, id: 'old', finishedAt: 200 }],
  routines: [],
  rest: { end: Date.now() + 120000, duration: 120 },
  restSeconds: 90,
};
async function seed(page: Page, state: unknown) {
  await page.goto('/manifest.webmanifest');
  await page.evaluate(
    (data) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('repbase-v1', 10);
        open.onupgradeneeded = () => open.result.createObjectStore('snapshots', { keyPath: 'id' });
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction('snapshots', 'readwrite');
          if (data) tx.objectStore('snapshots').put({ id: 'local', state: data });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
    state,
  );
  await page.goto('/');
}
test('履歴がキー順の先頭でも進行中のセットの保存を待つ', async ({ page }) => {
  const exercise = workout.exercises[0];
  const set = { ...exercise.sets[0], done: false };
  await seed(page, {
    ...legacy,
    active: { ...workout, id: 'z-active', exercises: [{ ...exercise, sets: [set] }] },
  });
  await expect(page.getByRole('textbox', { name: 'Row セット1 重量' })).toBeVisible();
  expect(await readFirstActiveSet(page)).toMatchObject({ done: false });
  await firstButton(page)('セット1 完了').click();
  await waitForFirstSetSaved(page);
});

test('進行中の記録がなければ履歴のセットを返さない', async ({ page }) => {
  await seed(page, { ...legacy, active: null, rest: null });
  await expect(firstButton(page)('空のトレーニングを開始')).toBeEnabled();
  expect(await readFirstActiveSet(page)).toBeUndefined();
});

test('空の旧DBを初期化し、旧JSONの進行中記録とタイマーを復元する', async ({ page }) => {
  await seed(page, null);
  await expect(page.getByRole('button', { name: '開始', exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: '設定', exact: true }).click();
  await selectBackup(page, JSON.stringify(legacy));
  await page.getByRole('button', { name: '復元する', exact: true }).click();
  await expect(page.getByText('復元しました')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'タイマー停止' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Row セット1 重量' })).toHaveValue('42');
});
test('前回の記録をカードのタップとキーボードで開閉できる', async ({ page }) => {
  await seed(page, { ...legacy, active: null, rest: null });
  const card = page.getByRole('button', { name: /移行テスト.*詳細を見る/ });
  const dialog = page.getByRole('dialog');
  await expect(card).toBeVisible();
  await expect(card.getByRole('button')).toHaveCount(0);
  await card.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await page.screenshot({ path: 'test-results/recent-card.png' });
  await card.getByText('移行テスト').tap();
  await expect(dialog).toContainText('移行テスト');
  await dialog.getByRole('button', { name: '閉じる' }).tap();
  await expect(dialog).toBeHidden();
  await card.focus();
  for (const key of ['Enter', 'Space']) {
    await page.keyboard.press(key);
    await expect(dialog).toContainText('移行テスト');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(card).toBeFocused();
  }
});

test('ルーティンが空でも履歴を復元して空の記録を開始できる', async ({ page }) => {
  await seed(page, { ...legacy, active: null, rest: null });
  await expect(page.getByText('移行テスト', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'おすすめを開始' })).toHaveCount(0);
  await page.getByRole('button', { name: '空のトレーニングを開始' }).tap();
  await expect(page.getByRole('heading', { name: 'トレーニング', exact: true })).toBeVisible();
});

test('長いルーティン名と種目名を復元し、スマホ幅で開始できる', async ({ page }) => {
  const name = '長いルーティン'.repeat(8);
  const exercise = '長い種目名'.repeat(12);
  await page.setViewportSize({ width: 320, height: 760 });
  await seed(page, {
    ...legacy,
    active: null,
    rest: null,
    routines: [{ id: 'long', name, exercises: [{ ...workout.exercises[0], name: exercise }] }],
  });
  const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  expect(await fits()).toBe(true);
  await page.getByRole('button', { name: 'おすすめを開始' }).tap();
  await expect(page.getByText(exercise, { exact: true })).toBeVisible();
  expect(await fits()).toBe(true);
});

test('重複IDで移行に失敗しても旧スキーマと元の行を保持する', async ({ page }) => {
  const invalid = { ...legacy, history: [workout] };
  await seed(page, invalid);
  await expect(page.getByRole('status')).toContainText('データベースを開けません');
  await expect(page.locator('button:enabled')).toHaveCount(0);
  await expect(page.getByText('データを読み込み中…')).toHaveCount(0);
  const result = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('repbase-v1');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const stores = Array.from(db.objectStoreNames);
          const q = db.transaction('snapshots').objectStore('snapshots').get('local');
          q.onsuccess = () => {
            resolve([db.version, stores, q.result.state]);
            db.close();
          };
        };
      }),
  );
  expect(result).toEqual([10, ['snapshots'], invalid]);
});
const failWrite = async (page: Page, store: 'session' | 'settings') => {
  await page.evaluate((name) => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      if (this.name === name) throw new Error('simulated failure');
      return put.call(this, value, key);
    };
  }, store);
};

test('復元時に設定の保存が失敗したら履歴・進行中の記録・設定をすべて元に戻す', async ({ page }) => {
  await seed(page, legacy);
  const button = firstButton(page);
  await button('設定').click();
  await failWrite(page, 'settings');
  const replacement = {
    ...legacy,
    active: null,
    rest: null,
    history: [],
    restSeconds: 45,
    restEnabled: false,
  };
  await selectBackup(page, JSON.stringify(replacement));
  await button('復元する').click();
  await expect(page.getByText(/データの保存に失敗/)).toBeVisible();
  await page.reload();
  await expect(button('タイマー停止')).toBeVisible();
  await button('設定').click();
  const backup = JSON.parse(await exportBackup(page));
  expect(backup.workouts).toMatchObject([workout, ...legacy.history]);
  expect(backup.session).toEqual({ id: 'current', activeId: workout.id, rest: legacy.rest });
  expect(backup.settings).toStrictEqual({ id: 'preferences', restSeconds: legacy.restSeconds });
  await expect(page.getByRole('switch', { name: '休憩タイマーを使う' })).toBeChecked();
});

test('終了時にsessionの書き込みが失敗したら進行中の記録もロールバックする', async ({ page }) => {
  await seed(page, legacy);
  await expect(page.getByRole('button', { name: 'タイマー停止' })).toBeVisible();
  await failWrite(page, 'session');
  await page.getByRole('button', { name: '終了', exact: true }).click();
  await page.getByRole('button', { name: '保存して終了', exact: true }).click();
  await expect(page.getByText(/データの保存に失敗/)).toBeVisible();
  await expect(page.getByText('トレーニングを保存しました')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: 'タイマー停止' })).toBeVisible();
  await page.getByRole('button', { name: '設定', exact: true }).click();
  const backup = JSON.parse(await exportBackup(page));
  expect(backup.workouts).toMatchObject([workout, ...legacy.history]);
  expect(backup.workouts).toHaveLength(2);
  expect(backup.session.rest).toEqual(legacy.rest);
});

test('重量を編集したときは進行中の1件だけを書き込む', async ({ page }) => {
  await seed(page, legacy);
  const weight = page.getByRole('textbox', { name: 'Row セット1 重量' });
  await expect(weight).toHaveValue('42');
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    const writes: string[] = [];
    IDBObjectStore.prototype.put = function (value, key) {
      writes.push(`${this.name}/${value.id}`);
      const request = put.call(this, value, key);
      this.transaction.addEventListener('complete', () => {
        document.documentElement.dataset.writes = JSON.stringify(writes);
      });
      return request;
    };
  });
  await weight.fill('45');
  await expect(page.locator('html')).toHaveAttribute(
    'data-writes',
    JSON.stringify(['workouts/active']),
  );
  await page.reload();
  await expect(weight).toHaveValue('45');
});

test('旧DBから書き出した現行JSONを復元し、不正な復元後も記録を保持する', async ({ page }) => {
  await seed(page, legacy);
  const weight = page.getByRole('textbox', { name: 'Row セット1 重量' });
  const settings = page.getByRole('button', { name: '設定', exact: true });
  await expect(weight).toHaveValue('42');
  await settings.click();
  const original = await exportBackup(page);
  const backup = JSON.parse(original);
  expect(backup.workouts).toMatchObject([workout, ...legacy.history]);
  await page.reload();
  await weight.fill('77');
  await settings.click();
  expect(JSON.parse(await exportBackup(page)).workouts[0].exercises[0].sets[0].weight).toBe('77');
  await selectBackup(page, original);
  await page.getByRole('button', { name: '復元する', exact: true }).click();
  await expect(page.getByText('復元しました')).toBeVisible();
  await page.reload();
  await expect(weight).toHaveValue('42');
  await settings.click();
  const missing = { ...backup, session: { ...backup.session, activeId: 'missing' } };
  for (const invalid of [missing, { version: 2 }]) {
    await selectBackup(page, JSON.stringify(invalid));
    await expect(page.getByText('有効なOpenToreのバックアップではありません')).toBeVisible();
    await page.reload();
    await expect(weight).toHaveValue('42');
    await settings.click();
    expect(JSON.parse(await exportBackup(page))).toEqual(backup);
  }
});

test('未保存の入力と完了を再読み込みで復元し、次の読み込みにも残す', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '開始', exact: true }).first().click();
  const field = (label: string) =>
    page.getByRole('textbox', { name: `バーベルベンチプレス セット1 ${label}` });
  await expect(field('重量')).toBeVisible();
  // 最初のページだけ書き込みを止め、保存が間に合わない状況を再現する。
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      if (this.name === 'workouts') throw Error('write unavailable');
      return put.call(this, value, key);
    };
  });
  await field('重量').fill('72.5');
  await field('回数').fill('6');
  await field('RIR').fill('0');
  await page.getByRole('button', { name: 'セット1 完了', exact: true }).first().click();
  await page.reload();
  await expect(field('重量')).toHaveValue('72.5');
  await expect(field('回数')).toHaveValue('6');
  await expect(field('RIR')).toHaveValue('0');
  await expect(page.getByRole('button', { name: 'タイマー停止' })).toBeVisible();
  await page.waitForFunction(() => sessionStorage.getItem('opentore:pending-workout') === null);
  await page.reload();
  await expect(page.getByRole('button', { name: 'セット1 完了解除', exact: true })).toBeVisible();
});

test('別の記録の一時データを破棄して保存済みの記録を維持する', async ({ page }) => {
  await seed(page, legacy);
  const field = page.getByRole('textbox', { name: 'Row セット1 重量' });
  await expect(field).toHaveValue('42');
  await page.evaluate(
    (active) =>
      sessionStorage.setItem('opentore:pending-workout', JSON.stringify({ active, rest: null })),
    { ...workout, id: 'other' },
  );
  await page.reload();
  await expect(field).toHaveValue('42');
  await expect(page.getByRole('button', { name: 'タイマー停止' })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('opentore:pending-workout'))).toBeNull();
});

test('壊れた一時 JSON は再読み込み時に破棄し、保存済みの記録を維持する', async ({ page }) => {
  await seed(page, legacy);
  const field = page.getByRole('textbox', { name: 'Row セット1 重量' });
  await expect(field).toHaveValue('42');
  await page.evaluate(() => sessionStorage.setItem('opentore:pending-workout', '{'));
  await page.reload();
  await expect(field).toHaveValue('42');
  await expect(page.getByRole('button', { name: 'タイマー停止' })).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem('opentore:pending-workout'))).toBeNull();
});

test('未完了の入力を直後の再読み込みで維持する', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '開始', exact: true }).first().click();
  const weight = page.getByRole('textbox', { name: 'バーベルベンチプレス セット1 重量' });
  await weight.fill('72.5');
  await page.reload();
  await expect(weight).toHaveValue('72.5');
  await expect(
    page.getByRole('button', { name: 'セット1 完了', exact: true }).first(),
  ).toBeVisible();
});

test('順不同の履歴を復元し、最新回を削除すると次の前回値に切り替わる', async ({ page }) => {
  const exercise = workout.exercises[0];
  const record = (id: string, finishedAt: number, weight: string) => ({
    ...workout,
    id,
    name: id,
    finishedAt,
    exercises: [{ ...exercise, sets: [{ ...exercise.sets[0], weight }] }],
  });
  const original = {
    ...legacy,
    active: {
      ...workout,
      exercises: [{ ...exercise, sets: [{ ...exercise.sets[0], weight: '', done: false }] }],
    },
    history: [record('初回', 200, '10'), record('最新', 400, '30'), record('中間', 300, '20')],
  };
  await seed(page, original);
  const button = firstButton(page);
  const field = page.getByRole('textbox', { name: 'Row セット1 重量' });
  await expect(field).toHaveAttribute('placeholder', '30');
  await button('履歴').click();
  await button('最新の詳細').click();
  await button('削除').click();
  await button('削除する').click();
  await button('記録を再開').click();
  await expect(field).toHaveAttribute('placeholder', '20');
  await button('設定').click();
  await selectBackup(page, JSON.stringify(original));
  await button('復元する').click();
  await expect(page.getByText('復元しました')).toBeVisible();
  await page.reload();
  await expect(field).toHaveAttribute('placeholder', '30');
  await button('設定').click();
  const backup = JSON.parse(await exportBackup(page));
  expect(backup.workouts.map((w: { id: string }) => w.id)).toEqual([
    'active',
    '初回',
    '最新',
    '中間',
  ]);
});

test('古い記録が先頭でも、最後に行ったルーティンの次を開始できる', async ({ page }) => {
  await seed(page, {
    ...legacy,
    active: null,
    rest: null,
    routines: ['胸', '肩・脚', '腕'].map((name) => ({
      id: name,
      name,
      exercises: workout.exercises,
    })),
    history: [
      { ...workout, id: 'older', routineId: '胸', finishedAt: 200 },
      { ...workout, id: 'latest', routineId: '肩・脚', finishedAt: 300 },
    ],
  });
  await page.getByRole('button', { name: 'おすすめを開始' }).tap();
  await expect(page.getByRole('textbox', { name: 'トレーニング名' })).toHaveValue('腕');
});

test('ホームは復元した履歴を日時で集計し、未来の記録はその時刻に表示する', async ({ page }) => {
  const now = Date.UTC(2026, 0, 8, 12);
  await page.clock.install({ time: now });
  const history = [
    { ...workout, id: 'old', name: '古い記録', startedAt: now - 9 * 86400000 },
    {
      ...workout,
      id: 'future',
      name: '未来の記録',
      startedAt: now - 5000,
      finishedAt: now + 60000,
    },
    { ...workout, id: 'latest', name: '終了日時のない記録', startedAt: now - 1000 },
  ];
  await seed(page, { ...legacy, history, active: null, rest: null });
  const count = page.getByText('実施回数').locator('..');
  await expect(count).toContainText('1回');
  await expect(page.getByText('終了日時のない記録')).toBeVisible();
  await expect(page.getByText('未来の記録')).toHaveCount(0);
  await page.clock.fastForward('01:01');
  await expect(count).toContainText('2回');
  await expect(page.getByText('未来の記録')).toBeVisible();
});

test.describe('履歴一覧の現地時刻', () => {
  test.use({ timezoneId: 'Asia/Tokyo' });
  test('日付をまたぐ終了時刻と終了時刻がない記録の開始時刻を表示する', async ({ page }) => {
    const startedAt = Date.UTC(2026, 0, 1, 14, 55);
    const history = [
      { ...workout, id: 'first', startedAt },
      { ...workout, id: 'second', startedAt, finishedAt: startedAt + 600000 },
    ];
    await seed(page, { ...legacy, active: null, rest: null, history });
    await firstButton(page)('履歴').click();
    await expect(page.getByText(/1月1日.*木.*23:55/)).toBeVisible();
    await expect(page.getByText(/1月2日.*金.*00:05/)).toBeVisible();
  });
});
