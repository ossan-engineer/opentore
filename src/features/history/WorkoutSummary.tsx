import { Box, Stack, Typography } from '@mui/material';
import { setLabels, type Workout, type workoutTotals } from '../../models/model';
import { metricRows } from './metricRows';

export const WorkoutMetrics = ({ summary }: { summary: ReturnType<typeof workoutTotals> }) => {
  const metrics = metricRows(summary);
  return (
    <Box component="dl" sx={{ m: 0, bgcolor: 'background.default', borderRadius: 2, px: 2, py: 1 }}>
      {metrics.map(([label, value]) => (
        <Stack
          key={label}
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          gap={1}
          sx={{ py: 0.75 }}
        >
          <Typography component="dt" variant="body2" color="text.secondary">
            {label}
          </Typography>
          <Typography component="dd" className="mono" sx={{ fontWeight: 700 }}>
            {value}
          </Typography>
        </Stack>
      ))}
    </Box>
  );
};

export const WorkoutExercises = ({ workout }: { workout: Workout }) => (
  <Stack gap={2} sx={{ overflowWrap: 'anywhere' }}>
    {workout.exercises.map((e) => {
      const labels = setLabels(e.sets);
      return (
        <Box key={e.id}>
          <Typography fontWeight={800}>{e.name}</Typography>
          {e.note && (
            <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>
              {e.note}
            </Typography>
          )}
          {e.sets.map((s, i) => (
            <Stack
              key={s.id}
              direction="row"
              gap={1}
              alignItems="center"
              sx={{ py: 0.75, borderBottom: 1, borderColor: 'divider' }}
            >
              <Typography variant="caption" sx={{ width: 28 }}>
                {labels[i]}
              </Typography>
              <Typography sx={{ flex: 1, fontWeight: 700 }}>
                {s.weight} kg × {s.reps}回{!s.done && '（未完了）'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                RIR {s.rir || '—'}
              </Typography>
            </Stack>
          ))}
        </Box>
      );
    })}
  </Stack>
);
