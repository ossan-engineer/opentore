import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import { dateLabel, type Workout, workoutTotals } from '../../models/model';
import type { Confirmation, UpdateState } from '../types';

import { HistoryExport } from './HistoryExport';
import { WorkoutExercises, WorkoutMetrics } from './WorkoutSummary';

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
              <WorkoutMetrics summary={workoutTotals(detail)} />
              <WorkoutExercises workout={detail} />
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
