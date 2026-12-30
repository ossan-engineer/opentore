import ArrowForward from '@mui/icons-material/ArrowForward';
import History from '@mui/icons-material/History';
import { Box, Button, Card, IconButton, Stack, Typography } from '@mui/material';
import {
  clock,
  createDateFormatter,
  historyByFinish,
  type State,
  setCount,
  type Workout,
} from '../../models/model';

import { HistoryExport } from './HistoryExport';

export const HistoryScreen = ({
  state,
  setDetail,
  setTab,
}: {
  state: State;
  setDetail: (detail: Workout | null) => void;
  setTab: (tab: 'home') => void;
}) => {
  const history = historyByFinish(state.history);
  const formatter = createDateFormatter();
  return (
    <Stack gap={1.5}>
      {!state.history.length && (
        <Card sx={{ p: 3, textAlign: 'center' }}>
          <History sx={{ fontSize: 40, color: 'text.secondary' }} />
          <Typography sx={{ mt: 1, fontWeight: 700 }}>記録がまだありません</Typography>
          <Button onClick={() => setTab('home')}>ホームへ</Button>
        </Card>
      )}
      {history.length > 0 && <HistoryExport workouts={history} label="履歴をすべて書き出す" />}
      {history.map((w) => (
        <Card key={w.id} sx={{ p: 2 }}>
          <Stack direction="row" alignItems="center" gap={1}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="caption" color="text.secondary">
                {formatter.format(w.finishedAt ?? w.startedAt)}
              </Typography>
              <Typography variant="h6">{w.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {w.exercises.length} 種目 · {setCount(w)}
                {' セット · '}
                {clock(((w.finishedAt ?? w.startedAt) - w.startedAt) / 1000)}
              </Typography>
            </Box>
            <IconButton aria-label={`${w.name}の詳細`} onClick={() => setDetail(w)}>
              <ArrowForward />
            </IconButton>
          </Stack>
        </Card>
      ))}
    </Stack>
  );
};
