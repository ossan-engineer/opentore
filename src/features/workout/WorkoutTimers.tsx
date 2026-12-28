import Close from '@mui/icons-material/Close';
import TimerOutlined from '@mui/icons-material/TimerOutlined';
import { Button, IconButton, LinearProgress, Stack, Typography } from '@mui/material';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { adjustRest, clock, type State } from '../../models/model';
import type { UpdateState } from '../types';

const Clock = createContext(0);

// 同じ時刻を参照する表示だけを一つのタイマーで更新する。
export const WorkoutClock = ({ children }: { children: ReactNode }) => {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, 500);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return <Clock value={now}>{children}</Clock>;
};

export const ElapsedTime = ({ startedAt }: { startedAt: number }) =>
  clock((useContext(Clock) - startedAt) / 1000);

export const RestTimer = ({
  rest,
  update,
}: {
  rest: NonNullable<State['rest']>;
  update: UpdateState;
}) => {
  const now = useContext(Clock);
  const remain = Math.max(0, Math.min(rest.duration, Math.ceil((rest.end - now) / 1000)));
  return (
    <>
      <Stack direction="row" alignItems="center" gap={0.5}>
        <TimerOutlined fontSize="small" />
        <Typography
          role="timer"
          aria-label="残り休憩時間"
          className="mono"
          sx={{ flex: 1, fontSize: 20, lineHeight: 1.15, fontWeight: 800 }}
        >
          {clock(remain)}
        </Typography>
        {([-15, 15] as const).map((seconds) => (
          <Button
            key={seconds}
            size="small"
            disabled={seconds < 0 && !remain}
            sx={{
              minWidth: 48,
              px: 0.5,
              color: '#d4fa81',
              '&.Mui-disabled': { color: '#94a49e' },
            }}
            onClick={() =>
              update((s) => ({
                ...s,
                rest: s.rest ? adjustRest(s.rest, seconds, Date.now()) : null,
              }))
            }
          >
            {seconds > 0 ? '+15秒' : '−15秒'}
          </Button>
        ))}
        <IconButton
          aria-label="タイマー停止"
          sx={{ color: '#fff', width: 44, height: 44 }}
          onClick={() => update((s) => ({ ...s, rest: null }))}
        >
          <Close />
        </IconButton>
      </Stack>
      <LinearProgress
        aria-label="休憩の残り割合"
        variant="determinate"
        value={Math.min(100, (remain / Math.max(1, rest.duration)) * 100)}
        color="secondary"
        sx={{ mb: 0.5, borderRadius: 4, bgcolor: '#45645b' }}
      />
    </>
  );
};
