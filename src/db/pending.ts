import { isState, type State } from '../models/model';

const key = 'opentore:pending-workout';

export function clearPending() {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // 一時保存が禁止された環境でも IndexedDB は利用する。
  }
}

export function rememberPending(saved: State, next: State) {
  if (!next.active || next.history !== saved.history) {
    clearPending();
    return;
  }
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({ active: next.active, rest: next.rest, starting: !saved.active }),
    );
  } catch {
    // 容量超過時に前の入力が復元されないようにする。
    clearPending();
  }
}

export const pendingState = (saved: State, value: unknown): State | null => {
  if (!value || typeof value !== 'object' || !('active' in value) || !('rest' in value))
    return null;
  const next = { ...saved, active: value.active, rest: value.rest };
  if (!isState(next) || !next.active || next.active.finishedAt !== undefined) return null;
  const { id, startedAt } = next.active;
  if (saved.active) {
    return saved.active.id === id && saved.active.startedAt === startedAt ? next : null;
  }
  // 開始直後にまだ保存されていない記録だけを復元し、履歴を再開しない。
  if (!('starting' in value) || value.starting !== true || saved.history.some((w) => w.id === id))
    return null;
  return next;
};

export function recoverPending(saved: State): State {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return saved;
    const navigation = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined;
    if (navigation?.type === 'reload') {
      const next = pendingState(saved, JSON.parse(raw));
      if (next) return next;
    }
  } catch {
    // 壊れた一時データは破棄し、永続化された記録を優先する。
  }
  clearPending();
  return saved;
}
