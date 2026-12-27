import type { Page } from '@playwright/test';
import type { SetEntry, State } from '../../src/models/model';
export async function waitForFirstSetSaved(
  page: Page,
  expected: Partial<SetEntry> = { done: true },
) {
  await page.waitForFunction(async (values) => {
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
    const set = row?.value?.exercises[0]?.sets[0];
    return (
      set && Object.entries(values).every(([key, value]) => set[key as keyof SetEntry] === value)
    );
  }, expected);
}
