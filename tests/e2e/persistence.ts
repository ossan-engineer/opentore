import { expect, type Page } from '@playwright/test';
import type { SetEntry } from '../../src/models/model';

export const readFirstActiveSet = (page: Page): Promise<SetEntry | undefined> =>
  page.evaluate(async () => {
    const read = <T>(request: IDBRequest<T>) =>
      new Promise<T>((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    const db = await read(indexedDB.open('repbase-v1'));
    try {
      const tx = db.transaction(['session', 'workouts']);
      const session = await read(tx.objectStore('session').get('current'));
      if (session?.activeId == null) return undefined;
      const row = await read(tx.objectStore('workouts').get(session.activeId));
      return row?.value.exercises[0]?.sets[0];
    } finally {
      db.close();
    }
  });

export const waitForFirstSetSaved = (page: Page, expected: Partial<SetEntry> = { done: true }) =>
  expect.poll(() => readFirstActiveSet(page)).toMatchObject(expected);
