import {
  createPreviousLookup,
  isRestEnabled,
  prefillRir,
  type SetEntry,
  type State,
} from './model';

export const startRest = (state: State, now: number): State['rest'] =>
  isRestEnabled(state)
    ? { end: now + state.restSeconds * 1000, duration: state.restSeconds }
    : null;

export const updateSet = (
  state: State,
  exerciseId: string,
  setId: string,
  patch: Partial<SetEntry>,
  now: number,
): State => {
  const { active } = state;
  const exercise = active?.exercises.find((e) => e.id === exerciseId);
  const entry = exercise?.sets.find((s) => s.id === setId);
  if (!active || !exercise || !entry) return state;

  const updated = {
    ...exercise,
    sets: exercise.sets.map((s) => (s === entry ? { ...s, ...patch } : s)),
  };
  // 区分の変更で前回値の対応順が変わる場合だけ、未編集の RIR を再計算する。
  const next =
    patch.warmup !== undefined && patch.warmup !== entry.warmup
      ? prefillRir(updated, createPreviousLookup(state.history))
      : updated;
  return {
    ...state,
    active: { ...active, exercises: active.exercises.map((e) => (e === exercise ? next : e)) },
    rest: !entry.done && patch.done ? startRest(state, now) : state.rest,
  };
};
