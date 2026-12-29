import { identify } from './catalog';
import { isState, type State } from './model';

export function sessionOf(state: State) {
  return { id: 'current' as const, activeId: state.active?.id ?? null, rest: state.rest };
}
type Settings = { id: 'preferences' } & Pick<State, 'restSeconds' | 'restEnabled'>;

export const settingsOf = ({ restSeconds, restEnabled }: State): Settings => ({
  id: 'preferences',
  restSeconds,
  restEnabled,
});

export function workoutsOf(state: State) {
  return state.active ? [state.active, ...state.history] : state.history;
}
export function toBackup(state: State) {
  return {
    version: 2,
    workouts: workoutsOf(state),
    routines: state.routines,
    session: sessionOf(state),
    settings: settingsOf(state),
  };
}
function unique(rows: { id: string }[]) {
  return new Set(rows.map((row) => row.id)).size === rows.length;
}
export function validateState(value: unknown): State {
  if (!isState(value) || !unique(workoutsOf(value)) || !unique(value.routines))
    throw Error('Invalid or duplicate records');
  const withIds = <T extends State['routines'][number]>(row: T) => ({
    ...row,
    exercises: row.exercises.map(identify),
  });
  return {
    ...value,
    active: value.active ? withIds(value.active) : null,
    history: value.history.map(withIds),
    routines: value.routines.map(withIds),
  };
}
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
export function readBackup(value: unknown): State {
  if (!record(value) || value.version !== 2) return validateState(value);
  const { workouts, routines, session, settings } = value;
  if (
    !Array.isArray(workouts) ||
    !record(session) ||
    session.id !== 'current' ||
    !record(settings) ||
    settings.id !== 'preferences'
  )
    throw Error('Invalid backup');
  const { activeId, rest } = session;
  const rows: unknown[] = workouts;
  const index =
    activeId === null ? -1 : rows.findIndex((row) => record(row) && row.id === activeId);
  if (activeId !== null && index < 0) throw Error('Missing active workout');
  return validateState({
    version: 1,
    active: index < 0 ? null : rows[index],
    history: rows.filter((_, i) => i !== index),
    routines,
    rest,
    restSeconds: settings.restSeconds,
    restEnabled: settings.restEnabled,
  });
}
