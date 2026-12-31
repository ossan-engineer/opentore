import { Box, Button, Dialog, DialogContent, DialogTitle, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { clock, type prepareWorkoutFinish } from '../../models/model';
import { historyText } from '../history/historyText';

export type FinishSummary = NonNullable<ReturnType<typeof prepareWorkoutFinish>>;

export const WorkoutMetrics = ({ summary }: { summary: FinishSummary }) => {
  const { elapsedSeconds, completedSets, totalWeight } = summary;
  const metrics = [
    ['経過時間', clock(elapsedSeconds)],
    ['完了セット', `${completedSets}セット`],
    ['総重量', `${totalWeight.toLocaleString('ja-JP')} kg`],
  ];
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

export const WorkoutSavedDialog = ({
  summary,
  onClose,
}: {
  summary: FinishSummary;
  onClose: () => void;
}) => {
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
          <Button variant="contained" onClick={copy}>
            Markdown でコピー
          </Button>
          <Typography role="status" variant="body2" textAlign="center">
            {message}
          </Typography>
          <Button onClick={onClose}>閉じる</Button>
        </Stack>
      </DialogContent>
    </Dialog>
  );
};
