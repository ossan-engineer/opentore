import { clock, setLabels, type Workout } from '../../models/model';

export type HistoryFormat = 'txt' | 'md';

const timestamp = new Intl.DateTimeFormat('ja-JP', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function historyText(workouts: Workout[], format: HistoryFormat) {
  const markdown = format === 'md';
  const literal = (value: string) =>
    markdown ? value.replace(/[!#&()*+<=>[\]\\_`{|}~^-]/g, '\\$&') : value;
  const lines: string[] = [];
  for (const workout of workouts) {
    const end = workout.finishedAt ?? workout.startedAt;
    lines.push(
      (markdown ? '## ' : '') + literal(workout.name),
      '',
      timestamp.format(workout.startedAt) +
        (workout.finishedAt == null
          ? ''
          : ` ～ ${timestamp.format(end)}（所要時間 ${clock((end - workout.startedAt) / 1000)}）`),
      '',
    );
    for (const exercise of workout.exercises) {
      lines.push((markdown ? '### ' : '') + literal(exercise.name), '');
      if (exercise.note) {
        for (const line of exercise.note.split(/\r\n?|\n/)) {
          lines.push((markdown ? '> ' : 'メモ：') + literal(line));
        }
        lines.push('');
      }
      const labels = setLabels(exercise.sets);
      exercise.sets.forEach((set, index) => {
        const label = set.warmup ? `ウォームアップ ${labels[index]}` : `セット ${labels[index]}`;
        lines.push(
          `- ${label}：${set.weight || '—'} kg × ${set.reps || '—'} 回（RIR ${set.rir || '—'}）${set.done ? '' : '（未完了）'}`,
        );
      });
      lines.push('');
    }
  }
  return lines.join('\n');
}
