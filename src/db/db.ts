import Dexie, { type Table, type Transaction } from 'dexie';
import { initial, type Routine, type State, type Workout } from '../models/model';
import { sessionOf, validateState, workoutsOf } from '../models/storage';

// Preserve array order independently of IDs and optional finish timestamps.
type Ordered<T> = { id: string; position: number; value: T };
type Session = ReturnType<typeof sessionOf>;
type Settings = { id: 'preferences'; restSeconds: number; restEnabled?: boolean };
const stores = { workouts: 'id,position', routines: 'id,position', session: 'id', settings: 'id' };

async function populate(tx: Transaction, state: State) {
  const ordered = <T extends { id: string }>(value: T, position: number) => ({
    id: value.id,
    position,
    value,
  });
  await tx.table('workouts').bulkAdd(workoutsOf(state).map(ordered));
  await tx.table('routines').bulkAdd(state.routines.map(ordered));
  await tx.table('session').add(sessionOf(state));
  await tx
    .table('settings')
    .add({ id: 'preferences', restSeconds: state.restSeconds, restEnabled: state.restEnabled });
}

class OpenToreDB extends Dexie {
  workouts!: Table<Ordered<Workout>, string>;
  routines!: Table<Ordered<Routine>, string>;
  session!: Table<Session, string>;
  settings!: Table<Settings, string>;
  constructor() {
    super('repbase-v1');
    this.version(1).stores({ snapshots: 'id' });
    this.version(2)
      .stores(stores)
      .upgrade(async (tx) => {
        const rows = await tx.table('snapshots').toArray();
        if (!rows.length) return;
        if (rows.length !== 1 || rows[0].id !== 'local') throw Error('Unexpected snapshot keys');
        await populate(tx, validateState(rows[0].state));
      });
    // Both steps run in the same IndexedDB versionchange transaction.
    this.version(3).stores({ snapshots: null });
  }
}
const db = new OpenToreDB();

function orderedValues<T extends { id: string }>(rows: Ordered<T>[]) {
  return rows
    .sort((a, b) => a.position - b.position)
    .map((row) => {
      if (row.id !== row.value.id || !Number.isSafeInteger(row.position))
        throw Error('Invalid stored record');
      return row.value;
    });
}
export async function loadState(): Promise<State> {
  return db.transaction('rw', db.tables, async (tx) => {
    const session = await db.session.get('current');
    const settings = await db.settings.get('preferences');
    const workouts = orderedValues(await db.workouts.toArray());
    const routines = orderedValues(await db.routines.toArray());
    if (
      !session &&
      !settings &&
      !workouts.length &&
      !routines.length &&
      !(await db.session.count()) &&
      !(await db.settings.count())
    ) {
      const state = initial();
      await populate(tx, state);
      return state;
    }
    if (!session || !settings) throw Error('Incomplete database');
    const active =
      session.activeId === null ? null : workouts.find((w) => w.id === session.activeId);
    return validateState({
      version: 1,
      active,
      history: workouts.filter((w) => w !== active),
      routines,
      rest: session.rest,
      restSeconds: settings.restSeconds,
      restEnabled: settings.restEnabled,
    });
  });
}

// The UI prepends workouts and appends routines. A backup can replace both arrays.
async function syncRows<T extends { id: string }>(
  table: Table<Ordered<T>, string>,
  before: T[],
  after: T[],
  prepend: boolean,
) {
  const old = new Map(before.map((row) => [row.id, row]));
  const ids = new Set(after.map((row) => row.id));
  if (ids.size !== after.length) throw Error('Duplicate ID');
  const removed = before.filter((row) => !ids.has(row.id));
  if (removed.length) await table.bulkDelete(removed.map((row) => row.id));
  const replacing = after.every((row) => old.get(row.id) !== row);
  for (const [i, value] of after.entries()) {
    if (old.get(value.id) === value) continue;

    let position = i;
    if (!replacing) {
      if (old.has(value.id)) {
        if (
          !(await table.update(value.id, (row) => {
            row.value = value;
          }))
        )
          throw Error('Missing stored record');
        continue;
      }
      if (prepend) position = ((await table.orderBy('position').first())?.position ?? 0) - 1;
      else position = ((await table.orderBy('position').last())?.position ?? 0) + 1;
    }
    await table.put({ id: value.id, position, value });
  }
}

export async function saveState(before: State, next: State) {
  await db.transaction('rw', db.tables, async () => {
    if (before.history !== next.history) {
      await syncRows(db.workouts, workoutsOf(before), workoutsOf(next), true);
    } else if (before.active !== next.active) {
      if (before.active && before.active.id !== next.active?.id)
        await db.workouts.delete(before.active.id);
      if (next.active) {
        const id = next.active.id;
        if (before.active?.id === id) {
          if (!(await db.workouts.update(id, { value: next.active })))
            throw Error('Missing workout');
        } else {
          const first = await db.workouts.orderBy('position').first();
          await db.workouts.add({ id, position: (first?.position ?? 0) - 1, value: next.active });
        }
      }
    }
    if (before.routines !== next.routines)
      await syncRows(db.routines, before.routines, next.routines, false);
    if (before.active?.id !== next.active?.id || before.rest !== next.rest)
      await db.session.put(sessionOf(next));
    if (before.restSeconds !== next.restSeconds || before.restEnabled !== next.restEnabled)
      await db.settings.put({
        id: 'preferences',
        restSeconds: next.restSeconds,
        restEnabled: next.restEnabled,
      });
  });
}
