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

export function recoverPending(saved: State): State {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return saved;
    const navigation = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined;
    if (navigation?.type === 'reload') {
      const { active, rest, starting } = JSON.parse(raw);
      const next = { ...saved, active, rest };
      if (
        isState(next) &&
        next.active &&
        next.active.finishedAt === undefined &&
        (saved.active
          ? saved.active.id === next.active.id && saved.active.startedAt === next.active.startedAt
          : starting === true && !saved.history.some((w) => w.id === active.id))
      )
        return next;
    }
  } catch {
    // 壊れた一時データは破棄し、永続化された記録を優先する。
  }
  clearPending();
  return saved;
}
