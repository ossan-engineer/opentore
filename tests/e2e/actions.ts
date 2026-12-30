import type { Page } from '@playwright/test';

export const firstButton = (page: Page) => (name: string) =>
  page.getByRole('button', { name, exact: true }).first();

export const tapFirstButton = (page: Page) => (name: string) => firstButton(page)(name).tap();

export const setField = (page: Page, exercise: string) => (index: number | string, label: string) =>
  page.getByRole('textbox', { name: `${exercise} セット${index} ${label}` });

export const downloadBackup = async (page: Page) => {
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'バックアップを書き出す' }).click();
  return pending;
};

type TouchPoint = { x: number; y: number };

export const touchActions = async (page: Page) => {
  const session = await page.context().newCDPSession(page);
  return {
    start: (point: TouchPoint) =>
      session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] }),
    move: (point: TouchPoint) =>
      session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] }),
    end: () => session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }),
    cancel: () =>
      session.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }),
  };
};
