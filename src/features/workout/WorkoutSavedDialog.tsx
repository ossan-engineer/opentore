import ExpandMore from '@mui/icons-material/ExpandMore';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import type { prepareWorkoutFinish } from '../../models/model';
import { historyText } from '../history/historyText';
import { WorkoutExercises, WorkoutMetrics } from '../history/WorkoutSummary';

export type FinishSummary = NonNullable<ReturnType<typeof prepareWorkoutFinish>>;

export const WorkoutSavedDialog = ({
  summary,
  onClose,
}: {
  summary: FinishSummary;
  onClose: () => void;
}) => {
  const [expanded, setExpanded] = useState(false);
  const [message, setMessage] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(historyText([summary.record]));
      setMessage('コピーしました');
    } catch {
      setMessage('コピーできませんでした。再試行するか、履歴からファイルを保存してください。');
    }
  };
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>トレーニングを保存しました</DialogTitle>
      <DialogContent>
        <Stack gap={1.5}>
          <Typography fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>
            {summary.record.name}
          </Typography>
          <WorkoutMetrics summary={summary} />
          <Button
            aria-expanded={expanded}
            onClick={() => setExpanded((open) => !open)}
            endIcon={<ExpandMore sx={{ transform: expanded ? 'rotate(180deg)' : 'none' }} />}
          >
            トレーニング詳細
          </Button>
          {expanded && <WorkoutExercises workout={summary.record} />}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Stack width="100%" gap={1}>
          <Button variant="contained" onClick={copy}>
            Markdown でコピー
          </Button>
          <Typography role="status" variant="body2" textAlign="center">
            {message}
          </Typography>
          <Button onClick={onClose}>閉じる</Button>
        </Stack>
      </DialogActions>
    </Dialog>
  );
};
