import type { Page } from '@playwright/test';
import type { State } from '../../src/models/model';
export async function waitForFirstSetSaved(page: Page) {
  await page.waitForFunction(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => {
      const q = indexedDB.open('repbase-v1');
      q.onsuccess = () => res(q.result);
      q.onerror = rej;
    });
    const row = await new Promise<{ value: State['active'] } | undefined>((res, rej) => {
      const q = db.transaction('workouts').objectStore('workouts').openCursor();
      q.onsuccess = () => res(q.result?.value);
      q.onerror = rej;
    });
    db.close();
    return row?.value?.exercises[0]?.sets[0]?.done;
  });
}
