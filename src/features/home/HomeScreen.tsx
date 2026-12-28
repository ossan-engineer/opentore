import ArrowForward from '@mui/icons-material/ArrowForward';
import PlayArrow from '@mui/icons-material/PlayArrow';
import { Box, Button, Card, Divider, Stack, Typography } from '@mui/material';
import { Metric } from '../../components/Metric';
import {
  dateLabel,
  type Routine,
  recentRoutine,
  type State,
  setCount,
  volume,
  type Workout,
} from '../../models/model';

function SectionTitle({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.4 }}>
      <Typography variant="h6">{children}</Typography>
      {action}
    </Stack>
  );
}

export function HomeScreen({
  state,
  now,
  begin,
  setDetail,
  setTab,
}: {
  state: State;
  now: number;
  begin: (routine?: Routine) => void;
  setDetail: (detail: Workout | null) => void;
  setTab: (tab: 'routines') => void;
}) {
  const last = recentRoutine(state);
  const recent = state.history[0];
  const week = state.history.filter((w) => now - (w.finishedAt ?? 0) < 7 * 86400000);
  return (
    <Stack gap={3}>
      <Box sx={{ bgcolor: '#162f2b', color: '#fff', borderRadius: '22px', p: 2.5 }}>
        <Typography variant="h5" sx={{ fontSize: 27, mb: 2 }}>
          今日のトレーニング
        </Typography>
        <Button
          fullWidth
          color="secondary"
          variant="contained"
          startIcon={<PlayArrow />}
          onClick={() => begin()}
        >
          空のトレーニングを開始
        </Button>
      </Box>
      {last && (
        <Box>
          <SectionTitle>最近使ったルーティン</SectionTitle>
          <RoutineCard r={last} begin={begin} />
        </Box>
      )}
      <Card sx={{ p: 2 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5 }}>
          直近7日間
        </Typography>
        <Stack direction="row" divider={<Divider orientation="vertical" flexItem />} gap={1}>
          <Metric label="実施回数" value={week.length} unit="回" />
          <Metric label="完了セット" value={week.reduce((n, w) => n + setCount(w), 0)} unit="set" />
          <Metric
            label="総重量"
            value={(week.reduce((n, w) => n + volume(w), 0) / 1000).toFixed(1)}
            unit="t"
          />
        </Stack>
      </Card>
      <Box>
        <SectionTitle
          action={
            <Button size="small" onClick={() => setTab('routines')}>
              すべて <ArrowForward fontSize="small" />
            </Button>
          }
        >
          ルーティンから開始
        </SectionTitle>
        <Stack gap={1}>
          {state.routines
            .filter((r) => r.id !== last?.id)
            .slice(0, 3)
            .map((r) => (
              <RoutineCard key={r.id} r={r} begin={begin} />
            ))}
        </Stack>
      </Box>
      <Box>
        <SectionTitle>前回の記録</SectionTitle>
        {recent ? (
          <Card sx={{ p: 2, cursor: 'pointer' }} onClick={() => setDetail(recent)}>
            <Typography fontWeight={800}>{recent.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {dateLabel(recent.finishedAt ?? recent.startedAt)} · {setCount(recent)} セット
            </Typography>
            <Button sx={{ mt: 1 }} onClick={() => setDetail(recent)}>
              詳細を見る
            </Button>
          </Card>
        ) : (
          <Typography color="text.secondary" variant="body2">
            まだ記録がありません。最初のトレーニングを始めましょう。
          </Typography>
        )}
      </Box>
    </Stack>
  );
}

function RoutineCard({ r, begin }: { r: Routine; begin: (r: Routine) => void }) {
  return (
    <Card key={r.id} sx={{ p: 1.7 }}>
      <Stack direction="row" alignItems="center" gap={1}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography fontWeight={800} sx={{ overflowWrap: 'anywhere' }}>
            {r.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {r.exercises.length}
            {' 種目 · '}
            {r.exercises.reduce((n, e) => n + e.sets.length, 0)}セット
          </Typography>
        </Box>
        <Button variant="outlined" startIcon={<PlayArrow />} onClick={() => begin(r)}>
          開始
        </Button>
      </Stack>
    </Card>
  );
}
