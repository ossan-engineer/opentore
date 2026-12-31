import { catalog } from './catalog';
export type SetEntry = {
  id: string;
  weight: string;
  reps: string;
  rir: string;
  rirPrefilled?: boolean;
  done: boolean;
  warmup: boolean;
};
export function setLabels(sets: SetEntry[]): string[] {
  let warmup = 0;
  let regular = 0;
  return sets.map((set) => (set.warmup ? `W${++warmup}` : `${++regular}`));
}
export type Exercise = {
  id: string;
  exerciseId?: string;
  name: string;
  sets: SetEntry[];
  note: string;
};
export type Workout = {
  id: string;
  name: string;
  routineId?: string | null;
  startedAt: number;
  finishedAt?: number;
  exercises: Exercise[];
};
export type Routine = { id: string; name: string; exercises: Exercise[] };
export type State = {
  version: 1;
  active: Workout | null;
  history: Workout[];
  routines: Routine[];
  rest: { end: number; duration: number } | null;
  restSeconds: number;
  restEnabled?: boolean;
};
export const uid = () => crypto.randomUUID();
export const newSet = (from?: SetEntry): SetEntry => ({
  id: uid(),
  weight: from?.weight ?? '',
  reps: from?.reps ?? '',
  rir: '',
  done: false,
  warmup: from?.warmup ?? false,
});
export const newExercise = (name: string, count = 3, exerciseId = `custom:${uid()}`): Exercise => ({
  exerciseId,
  id: uid(),
  name,
  sets: Array.from({ length: count }, () => newSet()),
  note: '',
});
function standardExercise(id: string) {
  const item = catalog.find((item) => item.exerciseId === id);
  if (!item) throw Error(`Unknown exercise: ${id}`);
  return newExercise(item.name, 3, item.exerciseId);
}
export const initial = (): State => ({
  version: 1,
  active: null,
  history: [],
  rest: null,
  restSeconds: 120,
  restEnabled: true,
  routines: [
    {
      id: uid(),
      name: '胸',
      exercises: ['barbell-bench-press', 'incline-dumbbell-press', 'cable-fly'].map(
        standardExercise,
      ),
    },
    {
      id: uid(),
      name: '肩・脚',
      exercises: [
        'barbell-overhead-press',
        'chin-up',
        'barbell-squat',
        'dumbbell-lateral-raise',
      ].map(standardExercise),
    },
    {
      id: uid(),
      name: '腕',
      exercises: [
        'barbell-curl',
        'lying-triceps-extension',
        'incline-dumbbell-curl',
        'cable-triceps-extension',
      ].map(standardExercise),
    },
  ],
});
export const nextIncompleteExercise = (exercises: readonly Exercise[], index: number) => {
  const current = exercises[index];
  if (!current?.sets.length || current.sets.some((set) => !set.done)) return undefined;
  return [...exercises.slice(index + 1), ...exercises.slice(0, index)].find((item) =>
    item.sets.some((set) => !set.done),
  );
};

export const prepareRoutine = (draft: Routine): Routine | null => {
  const name = draft.name.trim();
  if (!name || !draft.exercises.length) return null;
  const exercises = draft.exercises.map((e) => ({ ...e, name: e.name.trim() }));
  if (exercises.some((e) => !e.name)) return null;
  return { ...draft, name, exercises };
};

export const cloneExercises = (items: Exercise[]): Exercise[] =>
  items.map((e) => ({ ...e, id: uid(), sets: e.sets.map((s) => newSet(s)) }));
export const validSetField = {
  weight: (value: string) => value.trim() !== '' && Number.isFinite(+value) && +value >= 0,
  reps: (value: string) => value.trim() !== '' && Number.isInteger(+value) && +value > 0,
  rir: (value: string) => value === '' || (Number.isInteger(+value) && +value >= 0 && +value <= 10),
};

export type SetField = keyof typeof validSetField;

export const validSet = (s: SetEntry) =>
  validSetField.weight(s.weight) && validSetField.reps(s.reps) && validSetField.rir(s.rir);

export const setFieldPatch = (
  entry: SetEntry,
  key: SetField,
  value: string,
): Partial<SetEntry> | null => {
  if (entry.done && !validSet({ ...entry, [key]: value })) return null;
  return key === 'rir' ? { rir: value, rirPrefilled: undefined } : { [key]: value };
};

// ボタンの有効判定と実際に保存する値を一致させる。手動で消したRIRは補完しない。
export function setForCompletion(entry: SetEntry, previous?: SetEntry): SetEntry | null {
  const filled = {
    ...entry,
    done: true,
    rirPrefilled: undefined,
    weight: entry.weight || previous?.weight || '',
    reps: entry.reps || previous?.reps || '',
  };
  return validSet(filled) ? filled : null;
}

export function pendingSetCount(workout: Workout) {
  const hasNumber = (value: string) => value.trim() !== '' && Number.isFinite(Number(value));
  return workout.exercises.reduce(
    (total, exercise) =>
      total +
      exercise.sets.filter(
        (set) =>
          !set.done &&
          (hasNumber(set.weight) ||
            hasNumber(set.reps) ||
            (!set.rirPrefilled && hasNumber(set.rir))),
      ).length,
    0,
  );
}

export const totalSetCount = (exercises: readonly Exercise[]) =>
  exercises.reduce((count, exercise) => count + exercise.sets.length, 0);

export const setCount = (w: Workout) =>
  w.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
export const workoutTotals = (workout: Workout) => {
  let completedSets = 0;
  let totalReps = 0;
  let totalWeight = 0;
  for (const exercise of workout.exercises) {
    for (const set of exercise.sets) {
      if (!set.done) continue;
      const reps = Number(set.reps);
      completedSets += 1;
      totalReps += reps;
      totalWeight += Number(set.weight) * reps;
    }
  }
  return {
    elapsedSeconds:
      workout.finishedAt == null ? null : (workout.finishedAt - workout.startedAt) / 1000,
    completedSets,
    totalReps,
    totalWeight,
  };
};

// 確認画面に表示した時刻と内容をそのまま履歴に保存する。
export const prepareWorkoutFinish = (active: Workout, finishedAt: number) => {
  const exercises = active.exercises
    .map((exercise) => ({ ...exercise, sets: exercise.sets.filter((set) => set.done) }))
    .filter((exercise) => exercise.sets.length > 0);
  if (!exercises.length) return null;

  const record = { ...active, finishedAt, exercises };
  return {
    record,
    pending: pendingSetCount(active),
    ...workoutTotals(record),
  };
};

export const finishWorkout = (state: State, record: Workout & { finishedAt: number }): State => {
  if (state.active?.id !== record.id) return state;
  return { ...state, history: [record, ...state.history], active: null, rest: null };
};

// 復元した履歴の保存順を維持し、同時刻の記録は元の順で参照する。
export const historyByFinish = (history: readonly Workout[]) =>
  [...history].sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0));

export const createPreviousLookup = (history: readonly Workout[]) => {
  const ordered = historyByFinish(history);
  return (exerciseId: string | undefined) => {
    if (exerciseId) {
      for (const w of ordered) {
        const matches = w.exercises.filter(
          (e) => e.exerciseId === exerciseId && e.sets.some((s) => s.done),
        );
        if (matches.length)
          return {
            sets: matches.flatMap((e) => e.sets.filter((s) => s.done)),
            note: matches
              .map((e) => e.note)
              .filter((n) => n?.trim())
              .join(' / '),
          };
      }
    }
    return { sets: [], note: '' };
  };
};
export const startExercises = (routine: Routine, history: Workout[]) => {
  const lookup = createPreviousLookup(history);
  return cloneExercises(routine.exercises).map((e) => prefillRir(e, lookup, true));
};

// 表示と空欄補完で、同じ区分の何本目かを基準に前回値を対応させる。
export function matchPreviousSets(
  current: SetEntry[],
  prior: SetEntry[],
): (SetEntry | undefined)[] {
  const warmups = prior.filter((set) => set.warmup);
  const regular = prior.filter((set) => !set.warmup);
  let w = 0;
  let r = 0;
  return current.map((set) => (set.warmup ? warmups[w++] : regular[r++]));
}

// 区分や行順が変わったときは未編集の初期値だけを対応し直す。旧データの空欄も維持する。
export function prefillRir(
  exercise: Exercise,
  lookup: ReturnType<typeof createPreviousLookup>,
  initialize = false,
): Exercise {
  const matched = matchPreviousSets(exercise.sets, lookup(exercise.exerciseId).sets);
  return {
    ...exercise,
    sets: exercise.sets.map((set, i) =>
      !set.done && (initialize || set.rirPrefilled)
        ? { ...set, rir: matched[i]?.rir ?? '', rirPrefilled: true }
        : set,
    ),
  };
}

export const clock = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  return [Math.floor(t / 60), t % 60].map((x) => String(x).padStart(2, '0')).join(':');
};
export const createDateFormatter = () =>
  new Intl.DateTimeFormat('ja-JP', {
    month: 'short',
    day: 'numeric',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
export const dateLabel = (time: number) => createDateFormatter().format(time);
const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object';
const str = (x: unknown): x is string => typeof x === 'string';
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const arr = <T>(x: unknown, p: (v: unknown) => v is T): x is T[] => Array.isArray(x) && x.every(p);
const isSet = (x: unknown): x is SetEntry =>
  obj(x) &&
  str(x.id) &&
  str(x.weight) &&
  str(x.reps) &&
  str(x.rir) &&
  (x.rirPrefilled === undefined || typeof x.rirPrefilled === 'boolean') &&
  typeof x.done === 'boolean' &&
  typeof x.warmup === 'boolean' &&
  (!x.done || validSet(x as SetEntry));
const isExercise = (x: unknown): x is Exercise =>
  obj(x) &&
  str(x.id) &&
  (x.exerciseId === undefined || (str(x.exerciseId) && x.exerciseId.trim().length > 0)) &&
  str(x.name) &&
  str(x.note) &&
  arr(x.sets, isSet);
const isRoutine = (x: unknown): x is Routine =>
  obj(x) && str(x.id) && str(x.name) && arr(x.exercises, isExercise);
const isWorkout = (x: unknown): x is Workout =>
  obj(x) &&
  (x.routineId == null || typeof x.routineId === 'string') &&
  num(x.startedAt) &&
  (x.finishedAt === undefined || num(x.finishedAt)) &&
  isRoutine(x);
export const isState = (x: unknown): x is State =>
  obj(x) &&
  x.version === 1 &&
  (x.active === null || isWorkout(x.active)) &&
  arr(x.history, isWorkout) &&
  arr(x.routines, isRoutine) &&
  num(x.restSeconds) &&
  x.restSeconds >= 15 &&
  x.restSeconds <= 600 &&
  (x.restEnabled === undefined || typeof x.restEnabled === 'boolean') &&
  (x.rest === null || (obj(x.rest) && num(x.rest.end) && num(x.rest.duration)));

export function matchRoutine(w: Workout, routines: Routine[]) {
  if (w.routineId === null) return;
  if (w.routineId !== undefined) return routines.find((r) => r.id === w.routineId);
  // 旧記録では名前と種目の両方が一致する一意な候補だけを使う。
  const matches = routines.filter(
    (r) =>
      r.name === w.name &&
      w.exercises.some(
        (e) => e.exerciseId && r.exercises.some((x) => x.exerciseId === e.exerciseId),
      ),
  );
  if (matches.length === 1) return matches[0];
}

export function recommendRoutine({ history, routines }: State) {
  if (!routines.length) return;
  let last: Routine | undefined;
  let newer: Routine | undefined;
  const counts = new Map<Routine, number>();
  let samples = 0;
  for (const workout of historyByFinish(history)) {
    const current = matchRoutine(workout, routines);
    if (!current) continue;
    last ??= current;
    if (current === last && newer) {
      counts.set(newer, (counts.get(newer) ?? 0) + 1);
      if (++samples === 10) break;
    }
    newer = current;
  }
  if (!last) return { routine: routines[0], reason: '一覧の先頭のルーティンです' };
  // Map の挿入順が新しい順なので、同数なら先に見つけた候補を残す。
  let best: Routine | undefined;
  let most = 1;
  for (const [candidate, count] of counts) {
    if (count > most) {
      best = candidate;
      most = count;
    }
  }
  if (best) return { routine: best, reason: `「${last.name}」の次によく行っています` };
  const next = routines[(routines.indexOf(last) + 1) % routines.length];
  return {
    routine: next,
    reason:
      routines.length === 1
        ? '登録中のルーティンです'
        : `「${last.name}」の次のルーティンです（一覧順）`,
  };
}

export function copySetValues(target: SetEntry, source: SetEntry): Partial<SetEntry> | null {
  if (target.done || !source.done || target.warmup !== source.warmup) return null;
  // 手動で消したRIRも保持する。
  const patch = {
    ...(!target.weight && source.weight && { weight: source.weight }),
    ...(!target.reps && source.reps && { reps: source.reps }),
    ...(target.rirPrefilled &&
      source.rir &&
      target.rir !== source.rir && {
        rir: source.rir,
        rirPrefilled: undefined,
      }),
  };
  return Object.keys(patch).length ? patch : null;
}

// 設定のない旧データでも休憩タイマーを利用できる。
export const isRestEnabled = (state: Pick<State, 'restEnabled'>) => state.restEnabled !== false;

export function adjustRest(rest: NonNullable<State['rest']>, seconds: -15 | 15, now: number) {
  // 終了後の延長はその時点から数え直し、短縮は残り0秒で止める。
  const remaining = Math.max(0, rest.end - now);
  const next = Math.max(0, remaining + seconds * 1000);
  return {
    end: now + next,
    duration:
      remaining === 0
        ? Math.max(1, seconds)
        : Math.max(1, rest.duration + (next - remaining) / 1000),
  };
}

// 変更は0.5刻みなので、小数第2位以降を計算から分けて丸め誤差を防ぐ。
export function adjustSetValue(value: string, step: -5 | -2.5 | -1 | 1 | 2.5 | 5): string | null {
  const reps = Math.abs(step) === 1;
  const raw = value.trim() || '0';
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(raw)) return null;
  const [whole, fraction = ''] = raw.split('.');
  const tail = fraction.slice(1).replace(/0+$/, '');
  const tenths = Number(whole) * 10 + Number(fraction[0] || 0);
  if (!Number.isSafeInteger(tenths) || (reps && (tenths % 10 || tail))) return null;
  const next = tenths + step * 10;
  if (!Number.isSafeInteger(next)) return null;
  if (next < (reps ? 10 : 0)) return reps ? '1' : '0';
  const digits = (String(next % 10) + tail).replace(/0+$/, '');
  return String(Math.floor(next / 10)) + (digits ? `.${digits}` : '');
}

// 端末の現地時刻で月曜始まり。日付の境界は夏時間の変化も含めて求める。
export function currentWeek(history: Workout[], now: number) {
  const start = new Date(now);
  const today = (start.getDay() + 6) % 7;
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - today);
  const days = Array.from('月火水木金土日', (day, i) => ({ day, count: 0, today: i === today }));
  for (const w of history) {
    const time = w.finishedAt ?? w.startedAt;
    if (time >= start.getTime() && time <= now) days[(new Date(time).getDay() + 6) % 7].count++;
  }
  return days;
}

// 直近7日間は現在を含み、ちょうど7日前は含めない。
export const summarizeHistory = (history: readonly Workout[], now: number) => {
  const midnight = new Date(now);
  let nextChange = midnight.setHours(24, 0, 0, 0);
  let recent: Workout | undefined;
  let recentTime = -Infinity;
  let sessions = 0;
  let sets = 0;
  let weight = 0;
  for (const workout of history) {
    const time = workout.finishedAt ?? workout.startedAt;
    if (time > now) {
      nextChange = Math.min(nextChange, time);
      continue;
    }
    if (time > recentTime) {
      recent = workout;
      recentTime = time;
    }
    const expiry = time + 7 * 86400000;
    if (expiry <= now) continue;
    nextChange = Math.min(nextChange, expiry);
    sessions++;
    const totals = workoutTotals(workout);
    sets += totals.completedSets;
    weight += totals.totalWeight;
  }
  return { recent, sessions, sets, weight, nextChange };
};
