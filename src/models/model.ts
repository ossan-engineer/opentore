export type SetEntry = {
  id: string;
  weight: string;
  reps: string;
  rir: string;
  done: boolean;
  warmup: boolean;
};
export type Exercise = { id: string; name: string; sets: SetEntry[]; note: string };
export type Workout = {
  id: string;
  name: string;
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
};
export const uid = () => crypto.randomUUID();
export const newSet = (from?: SetEntry): SetEntry => ({
  id: uid(),
  weight: from?.weight ?? '',
  reps: from?.reps ?? '',
  rir: from?.rir ?? '',
  done: false,
  warmup: from?.warmup ?? false,
});
export const newExercise = (name: string, count = 3): Exercise => ({
  id: uid(),
  name,
  sets: Array.from({ length: count }, () => newSet()),
  note: '',
});
export const initial = (): State => ({
  version: 1,
  active: null,
  history: [],
  rest: null,
  restSeconds: 120,
  routines: [
    {
      id: uid(),
      name: '胸',
      exercises: ['Bench Press (Barbell)', 'Incline Press (Dumbbell)', 'Cable Fly'].map((n) =>
        newExercise(n),
      ),
    },
    {
      id: uid(),
      name: '肩・脚',
      exercises: [
        'Overhead Press (Barbell)',
        'Chin Up',
        'Squat (Barbell)',
        'Lateral Raise (Dumbbell)',
      ].map((n) => newExercise(n)),
    },
    {
      id: uid(),
      name: '腕',
      exercises: [
        'Barbell Curl',
        'Lying Triceps Extension',
        'Incline Curl (Dumbbell)',
        'Triceps Extension (Cable)',
      ].map((n) => newExercise(n)),
    },
  ],
});
export const cloneExercises = (items: Exercise[]): Exercise[] =>
  items.map((e) => ({ ...e, id: uid(), sets: e.sets.map((s) => newSet(s)) }));
export const validSet = (s: SetEntry) =>
  s.weight.trim() !== '' &&
  Number.isFinite(+s.weight) &&
  +s.weight >= 0 &&
  s.reps.trim() !== '' &&
  Number.isInteger(+s.reps) &&
  +s.reps > 0 &&
  (s.rir === '' || (Number.isInteger(+s.rir) && +s.rir >= 0 && +s.rir <= 10));
export const setCount = (w: Workout) =>
  w.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
export const volume = (w: Workout) =>
  w.exercises.reduce(
    (n, e) =>
      n +
      e.sets
        .filter((s) => s.done && !s.warmup)
        .reduce((v, s) => v + Number(s.weight) * Number(s.reps), 0),
    0,
  );
export function previous(history: Workout[], name: string) {
  for (const w of [...history].sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0))) {
    const matches = w.exercises
      .filter((e) => e.name.trim().toLowerCase() === name.trim().toLowerCase())
      .flatMap((e) => e.sets.filter((s) => s.done));
    if (matches.length) return matches;
  }
  return [];
}
export const clock = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  return [Math.floor(t / 60), t % 60].map((x) => String(x).padStart(2, '0')).join(':');
};
export const dateLabel = (time: number) =>
  new Intl.DateTimeFormat('ja-JP', {
    month: 'short',
    day: 'numeric',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(time);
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
  typeof x.done === 'boolean' &&
  typeof x.warmup === 'boolean' &&
  (!x.done || validSet(x as SetEntry));
const isExercise = (x: unknown): x is Exercise =>
  obj(x) && str(x.id) && str(x.name) && str(x.note) && arr(x.sets, isSet);
const isRoutine = (x: unknown): x is Routine =>
  obj(x) && str(x.id) && str(x.name) && arr(x.exercises, isExercise);
const isWorkout = (x: unknown): x is Workout =>
  obj(x) && num(x.startedAt) && (x.finishedAt === undefined || num(x.finishedAt)) && isRoutine(x);
export const isState = (x: unknown): x is State =>
  obj(x) &&
  x.version === 1 &&
  (x.active === null || isWorkout(x.active)) &&
  arr(x.history, isWorkout) &&
  arr(x.routines, isRoutine) &&
  num(x.restSeconds) &&
  x.restSeconds >= 15 &&
  x.restSeconds <= 600 &&
  (x.rest === null || (obj(x.rest) && num(x.rest.end) && num(x.rest.duration)));
