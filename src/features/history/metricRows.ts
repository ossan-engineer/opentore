import { clock, type workoutTotals } from '../../models/model';

export const metricRows = ({
  elapsedSeconds,
  completedSets,
  totalReps,
  totalWeight,
}: ReturnType<typeof workoutTotals>) => [
  ['所要時間', elapsedSeconds == null ? '—' : clock(elapsedSeconds)],
  ['完了セット数', `${completedSets}セット`],
  ['総レップ数', `${totalReps.toLocaleString('ja-JP')}回`],
  ['総重量', `${totalWeight.toLocaleString('ja-JP')} kg`],
];
