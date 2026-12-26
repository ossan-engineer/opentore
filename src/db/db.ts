import Dexie, { type Table } from 'dexie';
import { initial, type State } from '../models/model';

class OpenToreDB extends Dexie {
  snapshots!: Table<{ id: string; state: State }, string>;
  // Keep the original database name to retain existing Repbase records.
  constructor() {
    super('repbase-v1');
    this.version(1).stores({ snapshots: 'id' });
  }
}
const db = new OpenToreDB();
export async function loadState() {
  const row = await db.snapshots.get('local');
  if (row) return row.state;
  const state = initial();
  await saveState(state);
  return state;
}
export async function saveState(state: State) {
  await db.snapshots.put({ id: 'local', state });
}
