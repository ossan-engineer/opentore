import type { Exercise, State } from './model';

export const catalog = [
  ['barbell-bench-press', 'バーベルベンチプレス', 'Bench Press (Barbell)', '胸'],
  ['incline-dumbbell-press', 'インクラインダンベルプレス', 'Incline Press (Dumbbell)', '胸'],
  ['cable-fly', 'ケーブルフライ', 'Cable Fly', '胸'],
  ['barbell-overhead-press', 'バーベルオーバーヘッドプレス', 'Overhead Press (Barbell)', '肩'],
  ['chin-up', '逆手懸垂', 'Chin Up', '背中'],
  ['barbell-squat', 'バーベルスクワット', 'Squat (Barbell)', '脚'],
  ['dumbbell-lateral-raise', 'ダンベルサイドレイズ', 'Lateral Raise (Dumbbell)', '肩'],
  ['barbell-curl', 'バーベルカール', 'Barbell Curl', '腕'],
  [
    'lying-triceps-extension',
    'ライイングトライセプスエクステンション',
    'Lying Triceps Extension',
    '腕',
  ],
  ['incline-dumbbell-curl', 'インクラインダンベルカール', 'Incline Curl (Dumbbell)', '腕'],
  [
    'cable-triceps-extension',
    'ケーブルトライセプスエクステンション',
    'Triceps Extension (Cable)',
    '腕',
  ],
  ['barbell-deadlift', 'バーベルデッドリフト', 'Deadlift (Barbell)', '背中'],
  ['lat-pulldown', 'ラットプルダウン', 'Lat Pulldown', '背中'],
  ['seated-row', 'シーテッドロー', 'Seated Row', '背中'],
  ['leg-press', 'レッグプレス', 'Leg Press', '脚'],
  ['leg-curl', 'レッグカール', 'Leg Curl', '脚'],
  ['calf-raise', 'カーフレイズ', 'Calf Raise', '脚'],
  ['push-up', '腕立て伏せ', 'Push Up', '胸'],
  ['dips', 'ディップス', 'Dips', '胸'],
].map(([exerciseId, name, english, bodyPart]) => ({ exerciseId, name, english, bodyPart }));

const normalize = (s: string) => s.trim().toLowerCase();
const legacyNames = new Map(catalog.map((item) => [normalize(item.english), item]));

export function identify(e: Exercise): Exercise {
  if (e.exerciseId) return e;
  const match = legacyNames.get(normalize(e.name));
  return match
    ? { ...e, exerciseId: match.exerciseId, name: match.name }
    : { ...e, exerciseId: `custom:${e.id}` };
}

export type Choice = { exerciseId: string; name: string; detail: string; english?: string };
export function choices(state: State, current: Pick<Exercise, 'name' | 'exerciseId'>[] = []) {
  const options = new Map<string, Choice>();
  for (const item of catalog) options.set(item.exerciseId, { ...item, detail: item.bodyPart });
  for (const source of [
    ...state.routines,
    ...state.history,
    { name: '編集中', exercises: current },
  ]) {
    for (const e of source.exercises) {
      if (!e.exerciseId || options.has(e.exerciseId)) continue;
      options.set(e.exerciseId, {
        exerciseId: e.exerciseId,
        name: e.name,
        detail: `カスタム · ${source.name}`,
      });
    }
  }
  return [...options.values()];
}
export function searchExercises(options: Choice[], query: string) {
  const terms = normalize(query).split(/\s+/);
  return options.filter((item) => {
    const text = normalize([item.name, item.english, item.detail].join(' '));
    return terms.every((term) => text.includes(term));
  });
}

export const canRegisterExercise = (
  query: string,
  matches: readonly Choice[],
  current: readonly Pick<Exercise, 'name'>[],
) => {
  const name = normalize(query);
  if (!name) return false;
  // 候補は ID ごとにまとまるため、編集中の改名も別途確認する。
  if (current.some((item) => normalize(item.name) === name)) return false;
  return !matches.some(
    (item) => normalize(item.name) === name || normalize(item.english ?? '') === name,
  );
};
