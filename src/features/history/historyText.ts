import { clock, type Exercise, setLabels, type Workout } from '../../models/model';

const timestamp = new Intl.DateTimeFormat('ja-JP', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function historyText(workouts: readonly Workout[]) {
  const literal = (value: string) => value.replace(/[!#&()*+<=>[\]\\_`{|}~^-]/g, '\\$&');
  const exerciseLines = (exercise: Exercise) => {
    const notes = exercise.note
      ? [...exercise.note.split(/\r\n?|\n/).map((line) => `> ${literal(line)}`), '']
      : [];
    const labels = setLabels(exercise.sets);
    const sets = exercise.sets.map((set, index) => {
      const label = set.warmup ? `ウォームアップ ${labels[index]}` : `セット ${labels[index]}`;
      return `- ${label}：${set.weight || '—'} kg × ${set.reps || '—'} 回（RIR ${set.rir || '—'}）${set.done ? '' : '（未完了）'}`;
    });
    return [`### ${literal(exercise.name)}`, '', ...notes, ...sets, ''];
  };
  const lines = workouts.flatMap((workout) => {
    const end = workout.finishedAt ?? workout.startedAt;
    return [
      `## ${literal(workout.name)}`,
      '',
      timestamp.format(workout.startedAt) +
        (workout.finishedAt == null
          ? ''
          : ` ～ ${timestamp.format(end)}（所要時間 ${clock((end - workout.startedAt) / 1000)}）`),
      '',
      ...workout.exercises.flatMap(exerciseLines),
    ];
  });
  return lines.join('\n');
}
