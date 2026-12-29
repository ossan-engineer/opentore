import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import { dateLabel, setLabels, type Workout } from '../../models/model';
import type { Confirmation, UpdateState } from '../types';

import { HistoryExport } from './HistoryExport';

export const WorkoutDetail = ({
  detail,
  setDetail,
  setConfirm,
  update,
}: {
  detail: Workout | null;
  setDetail: (detail: Workout | null) => void;
  setConfirm: (confirmation: Confirmation) => void;
  update: UpdateState;
}) => {
  return (
    <Dialog open={!!detail} onClose={() => setDetail(null)} fullWidth maxWidth="sm">
      {detail && (
        <>
          <DialogTitle>
            {detail.name}
            <Typography variant="body2" color="text.secondary">
              {dateLabel(detail.finishedAt ?? detail.startedAt)}
            </Typography>
          </DialogTitle>
          <DialogContent>
            <Stack gap={2}>
              <HistoryExport workouts={[detail]} label="この記録を書き出す" />
              {detail.exercises.map((e) => {
                const labels = setLabels(e.sets);
                return (
                  <Box key={e.id}>
                    <Typography fontWeight={800}>{e.name}</Typography>
                    {e.note && (
                      <Typography variant="caption" color="text.secondary">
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
                          {s.warmup ? 'W' : labels[i]}
                        </Typography>
                        <Typography sx={{ flex: 1, fontWeight: 700 }}>
                          {s.weight} kg × {s.reps}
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
          </DialogContent>
          <DialogActions>
            <Button
              color="error"
              onClick={() => {
                const id = detail.id;
                setDetail(null);
                setConfirm({
                  title: '履歴を削除しますか？',
                  actionLabel: '削除する',
                  body: 'この記録は元に戻せません。',
                  action: () =>
                    update((s) => ({ ...s, history: s.history.filter((w) => w.id !== id) })),
                });
              }}
            >
              削除
            </Button>
            <Button onClick={() => setDetail(null)}>閉じる</Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
};
