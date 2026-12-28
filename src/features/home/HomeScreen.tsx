import ArrowForward from '@mui/icons-material/ArrowForward';
import PlayArrow from '@mui/icons-material/PlayArrow';
import { Box, Button, Card, Divider, Stack, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { Metric } from '../../components/Metric';
import {
  currentWeek,
  dateLabel,
  nextSummaryChange,
  type Routine,
  recommendRoutine,
  type State,
  setCount,
  volume,
  type Workout,
  weekDuration,
} from '../../models/model';

const SectionTitle = ({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) => {
  return (
    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.4 }}>
      <Typography variant="h6">{children}</Typography>
      {action}
    </Stack>
  );
};

export const HomeScreen = ({
  state,
  begin,
  setDetail,
  setTab,
}: {
  state: State | null;
  begin: (routine?: Routine) => void;
  setDetail: (detail: Workout | null) => void;
  setTab: (tab: 'routines') => void;
}) => {
  const recommendation = state && recommendRoutine(state);
  return (
    <Stack gap={3}>
      <Box
        sx={{
          bgcolor: '#162f2b',
          color: '#fff',
          '& .MuiButton-root.Mui-disabled': { color: '#bdcec9', backgroundColor: '#ffffff16' },
          borderRadius: '22px',
          p: 2.5,
        }}
      >
        <Typography
          role={!state ? 'status' : undefined}
          variant="body2"
          sx={{ color: '#d4fa81', fontWeight: 700 }}
        >
          {!state ? 'データを読み込み中…' : recommendation ? '次のおすすめ' : '今日のトレーニング'}
        </Typography>
        {(!state || recommendation) && (
          <>
            <Typography variant="h5" sx={{ overflowWrap: 'anywhere', mt: 0.5 }}>
              {recommendation?.routine.name ?? <LoadingLine width="45%" />}
            </Typography>
            <Typography variant="body2">
              {recommendation ? (
                <>
                  {recommendation.routine.exercises.length} 種目 ·{' '}
                  {recommendation.routine.exercises.reduce((n, e) => n + e.sets.length, 0)}
                  セット
                </>
              ) : (
                <LoadingLine width="30%" />
              )}
            </Typography>
            <Typography
              variant="body2"
              sx={{ mt: 0.5, color: '#d4fa81', overflowWrap: 'anywhere' }}
            >
              {recommendation?.reason ?? <LoadingLine width="65%" />}
            </Typography>
            <Button
              sx={{ mt: 1.5 }}
              fullWidth
              color="secondary"
              variant="contained"
              startIcon={<PlayArrow />}
              disabled={!recommendation}
              onClick={() => recommendation && begin(recommendation.routine)}
            >
              おすすめを開始
            </Button>
          </>
        )}
        <Button
          fullWidth
          sx={{ mt: 1 }}
          color="secondary"
          variant={!state || recommendation ? 'text' : 'contained'}
          startIcon={<PlayArrow />}
          disabled={!state}
          onClick={() => begin()}
        >
          空のトレーニングを開始
        </Button>
      </Box>
      <Box component="section" aria-label="ルーティンから開始">
        <SectionTitle
          action={
            <Button disabled={!state} size="small" onClick={() => setTab('routines')}>
              すべて <ArrowForward fontSize="small" />
            </Button>
          }
        >
          ルーティンから開始
        </SectionTitle>
        <Stack gap={1}>
          {!state
            ? [1, 2, 3].map((i) => (
                <Box
                  key={i}
                  aria-hidden
                  sx={{ height: 77, bgcolor: 'action.hover', borderRadius: '18px' }}
                />
              ))
            : state.routines.slice(0, 3).map((r) => <RoutineCard key={r.id} r={r} begin={begin} />)}
        </Stack>
      </Box>
      {state && <HistorySummary state={state} setDetail={setDetail} />}
    </Stack>
  );
};

const HistorySummary = ({
  state,
  setDetail,
}: {
  state: State;
  setDetail: (detail: Workout) => void;
}) => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const id = window.setTimeout(
      refresh,
      Math.max(0, nextSummaryChange(state.history, now) - Date.now()),
    );
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      clearTimeout(id);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, [state.history, now]);
  const recent = state.history[0];
  const days = currentWeek(state.history, now);
  const week = state.history.filter((w) => now - (w.finishedAt ?? 0) < weekDuration);
  return (
    <>
      <Card sx={{ p: 2 }}>
        <Typography variant="subtitle2" fontWeight={800}>
          今週の記録
        </Typography>
        <Stack
          component="ul"
          direction="row"
          justifyContent="space-between"
          sx={{ listStyle: 'none', my: 1.5, p: 0 }}
        >
          {days.map(({ day, count, today }) => (
            <Box
              key={day}
              component="li"
              aria-current={today ? 'date' : undefined}
              aria-label={`${day}曜日 ${count}回`}
              sx={{ textAlign: 'center' }}
            >
              <Typography variant="caption" fontWeight={today ? 900 : 500}>
                {day}
              </Typography>
              <Box
                sx={{
                  width: 30,
                  height: 30,
                  lineHeight: '30px',
                  borderRadius: '50%',
                  fontWeight: 800,
                  fontSize: 14,
                  bgcolor: count ? 'primary.main' : 'action.hover',
                  color: count ? 'primary.contrastText' : 'text.secondary',
                  outline: today ? '2px solid' : 'none',
                  outlineColor: 'primary.main',
                  outlineOffset: 2,
                }}
              >
                {count || '–'}
              </Box>
            </Box>
          ))}
        </Stack>
        <Divider sx={{ mb: 1.5 }} />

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
    </>
  );
};

const RoutineCard = ({ r, begin }: { r: Routine; begin: (r: Routine) => void }) => {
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
};

const LoadingLine = ({ width }: { width: string }) => {
  return (
    <Box
      component="span"
      aria-hidden
      sx={{
        display: 'inline-block',
        width,
        height: '0.65em',
        verticalAlign: 'middle',
        borderRadius: 1,
        bgcolor: '#ffffff26',
      }}
    />
  );
};
