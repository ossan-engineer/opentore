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
