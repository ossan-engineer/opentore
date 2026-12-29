import { expect, it } from 'vitest';
import { canRegisterExercise, catalog, choices, identify, searchExercises } from './catalog';
import { cloneExercises, createPreviousLookup, initial, newExercise } from './model';
import { readBackup, toBackup } from './storage';

it('全19種目に固有IDと一意な旧英語名があり、日本語・英語・部位で検索できる', () => {
  const options = choices(initial());
  expect(catalog).toHaveLength(19);
  expect(new Set(catalog.map((x) => x.exerciseId)).size).toBe(19);
  expect(new Set(catalog.map((x) => x.english.toLowerCase())).size).toBe(19);
  for (const item of catalog) {
    expect(item.name).toMatch(/[ァ-ヶ一-龠]/);
    for (const query of [item.name, item.english.toUpperCase(), item.bodyPart]) {
      expect(searchExercises(options, query).some((x) => x.exerciseId === item.exerciseId)).toBe(
        true,
      );
    }
  }
  expect(searchExercises(options, 'barbell bench')[0].exerciseId).toBe('barbell-bench-press');
});

it('旧英語名から固定IDを引き継ぎ、ルーティンの改名とJSON復元後も前回値を参照する', () => {
  const old = { ...newExercise('  bench press (BARBELL) '), exerciseId: undefined };
  const set = { ...old.sets[0], weight: '50', reps: '8', done: true };
  const legacy = readBackup({
    ...initial(),
    routines: [{ id: 'r', name: '胸', exercises: [old] }],
    history: [
      { id: 'w', name: '前回', startedAt: 1, exercises: [{ ...old, id: 'another', sets: [set] }] },
    ],
  });
  const e = legacy.routines[0].exercises[0];
  expect(e.name).toBe('バーベルベンチプレス');
  const renamed = { ...e, name: '胸の日のベンチ' };
  const updated = { ...legacy, routines: [{ ...legacy.routines[0], exercises: [renamed] }] };
  const restored = readBackup(JSON.parse(JSON.stringify(toBackup(updated))));
  const [copy] = cloneExercises(restored.routines[0].exercises);
  expect(copy.name).toBe(renamed.name);
  expect(copy.id).not.toBe(e.id);
  expect(createPreviousLookup(restored.history)(copy.exerciseId).sets).toEqual([set]);
});
it('曖昧な旧名や同名の別種目は統合せず、選択したカスタム種目だけを追跡する', () => {
  const make = () => identify({ ...newExercise('Bench Press'), exerciseId: undefined });
  const a = make(),
    b = make();
  const set = { ...a.sets[0], weight: '20', reps: '5', done: true };
  const history = [{ id: 'w', name: '前回', startedAt: 1, exercises: [{ ...a, sets: [set] }] }];
  expect(createPreviousLookup(history)(b.exerciseId).sets).toEqual([]);
  expect(createPreviousLookup(history)('barbell-bench-press').sets).toEqual([]);
  const renamed = { ...a, name: 'Bench Press (Barbell)' };
  const restored = readBackup(
    toBackup({
      ...initial(),
      history,
      routines: [{ id: 'r', name: '別種目', exercises: [renamed, b] }],
    }),
  );
  expect(
    createPreviousLookup(restored.history)(restored.routines[0].exercises[0].exerciseId).sets,
  ).toEqual([set]);
  expect(choices(restored).filter((x) => x.exerciseId.startsWith('custom:'))).toHaveLength(2);
});

it('空欄と完全一致の登録を防ぎ、部分一致と部位の一致は許可する', () => {
  const options = choices(initial());
  for (const query of ['', '　 ', ' 逆手懸垂 ', ' CHIN up ']) {
    expect(canRegisterExercise(query, searchExercises(options, query), [])).toBe(false);
  }
  for (const query of ['懸垂', '背中']) {
    expect(canRegisterExercise(query, searchExercises(options, query), [])).toBe(true);
  }
});

it('候補や編集中の名前に空白があっても同名の種目は新規登録できない', () => {
  const current = [{ name: '　片手懸垂 ', exerciseId: 'custom:1' }];
  const options = choices(initial(), current);
  expect(canRegisterExercise('片手懸垂', options, [])).toBe(false);
  expect(canRegisterExercise(' 片手懸垂', [], current)).toBe(false);
});
