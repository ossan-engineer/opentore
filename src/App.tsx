import FitnessCenter from '@mui/icons-material/FitnessCenter';
import History from '@mui/icons-material/History';
import HomeRounded from '@mui/icons-material/HomeRounded';
import SettingsOutlined from '@mui/icons-material/SettingsOutlined';
import ViewListOutlined from '@mui/icons-material/ViewListOutlined';
import {
  Alert,
  Box,
  Button,
  Chip,
  CssBaseline,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Snackbar,
  Stack,
  ThemeProvider,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PullToRefresh } from './components/PullToRefresh';
import { useKeyboardInset } from './components/useKeyboardInset';
import { loadState, saveState } from './db/db';
import { clearPending, recoverPending, rememberPending } from './db/pending';
import { HistoryScreen } from './features/history/HistoryScreen';
import { WorkoutDetail } from './features/history/WorkoutDetail';
import { HomeScreen } from './features/home/HomeScreen';
import { RoutinesScreen } from './features/routines/RoutinesScreen';
import { SettingsScreen } from './features/settings/SettingsScreen';
import type { Confirmation } from './features/types';
import { type FinishSummary, WorkoutSavedDialog } from './features/workout/WorkoutSavedDialog';
import { WorkoutScreen } from './features/workout/WorkoutScreen';
import {
  isRestEnabled,
  type Routine,
  type State,
  startExercises,
  uid,
  type Workout,
} from './models/model';
import { lightTheme } from './theme';

const tabs = [
  { key: 'home', label: 'ホーム', Icon: HomeRounded },
  { key: 'routines', label: 'ルーティン', Icon: ViewListOutlined },
  { key: 'history', label: '履歴', Icon: History },
  { key: 'settings', label: '設定', Icon: SettingsOutlined },
] as const;
type Tab = (typeof tabs)[number]['key'];

const App = () => {
  const keyboardInset = useKeyboardInset();
  const [state, setState] = useState<State | null>(null);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const workoutScroll = useRef(0);
  const [tab, setTab] = useState<Tab>('home');
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<FinishSummary | null>(null);
  const [detail, setDetail] = useState<Workout | null>(null);
  const [confirm, setConfirm] = useState<Confirmation | null>(null);
  const latest = useRef<State | null>(null);
  const persisted = useRef<State | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const refresh = useCallback(async () => {
    await queue.current;
    // 保存失敗時や待機中に新たな入力があった場合は画面を維持する。
    if (persisted.current === latest.current) window.location.reload();
  }, []);
  const timerAlert = useRef<number | null>(null);
  const update = useCallback((fn: (s: State) => State, onSaved?: () => void) => {
    if (!latest.current) return;
    const next = fn(latest.current);
    if (latest.current.active?.id !== next.active?.id) {
      setCollapsed([]);
      workoutScroll.current = 0;
    }
    if (
      persisted.current &&
      (latest.current.active !== next.active || latest.current.rest !== next.rest)
    )
      rememberPending(persisted.current, next);
    latest.current = next;
    setState(next);
    queue.current = queue.current
      .then(async () => {
        if (!persisted.current) throw Error('Missing initial state');
        await saveState(persisted.current, next);
        persisted.current = next;
        if (latest.current === next) clearPending();
        setError('');
        onSaved?.();
      })
      .catch(() => {
        setError('データの保存に失敗しました。設定からバックアップを取得してください。');
      });
  }, []);
  useEffect(() => {
    loadState()
      .then((s) => {
        persisted.current = s;
        latest.current = s;
        const restored = recoverPending(s);
        if (restored === s) setState(s);
        else update(() => restored);
      })
      .catch(() =>
        setError('データベースを開けません。ブラウザのストレージ設定を確認してください。'),
      );
  }, [update]);
  const restEnd = state && isRestEnabled(state) ? state.rest?.end : undefined;
  // 記録画面を離れても休憩終了を通知する。
  useEffect(() => {
    if (restEnd === undefined) {
      timerAlert.current = null;
      return;
    }
    let timeout: number;
    const check = () => {
      clearTimeout(timeout);
      if (timerAlert.current === restEnd) return;
      const delay = restEnd - Date.now();
      if (delay > 0) {
        timeout = window.setTimeout(check, Math.min(delay, 2_147_483_647));
        return;
      }
      timerAlert.current = restEnd;
      setToast('休憩終了！次のセットへ');
      if ('vibrate' in navigator) navigator.vibrate(200);
    };
    check();
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', check);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pageshow', check);
    };
  }, [restEnd]);
  const active = state?.active;
  const begin = (r?: Routine) => {
    if (!state) return;
    if (active) {
      setToast('進行中のトレーニングがあります');
      setTab('home');
      return;
    }
    update((s) => ({
      ...s,
      active: {
        id: uid(),
        name: r?.name ?? 'フリートレーニング',
        routineId: r?.id ?? null,
        startedAt: Date.now(),
        exercises: r ? startExercises(r, s.history) : [],
      },
      rest: null,
    }));
    setTab('home');
  };
  const recording = active && tab === 'home';
  useLayoutEffect(() => {
    if (recording) window.scrollTo(0, workoutScroll.current);
  }, [recording]);
  const title = tabs.find(({ key }) => key === tab)?.label;
  return (
    <ThemeProvider theme={lightTheme}>
      <CssBaseline enableColorScheme />
      <PullToRefresh
        onRefresh={state ? refresh : undefined}
        sx={{
          maxWidth: 660,
          minHeight: '100dvh',
          mx: 'auto',
          px: { xs: 2, sm: 3 },
          pb: `calc(${110 + keyboardInset}px + env(safe-area-inset-bottom))`,
          pt: 'max(16px, env(safe-area-inset-top))',
          '@media (display-mode: standalone) and (pointer: coarse)': {
            pt: 'calc(max(16px, env(safe-area-inset-top)) + 16px)',
          },
        }}
      >
        <Stack
          component="header"
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          flexWrap="wrap"
          gap={1}
          sx={{ mb: recording ? 1.5 : 3 }}
        >
          <Stack direction="row" alignItems="center" gap={1}>
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: '11px',
                bgcolor: '#162f2b',
                color: '#d4fa81',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <FitnessCenter fontSize="small" />
            </Box>
            <Stack direction="row" alignItems="baseline" gap={0.5}>
              <Typography
                sx={{
                  fontWeight: 900,
                  fontSize: 22,
                  letterSpacing: '-.05em',
                  '@media (max-width: 340px)': { fontSize: 19 },
                }}
              >
                OpenTore
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                v{import.meta.env.APP_VERSION}
              </Typography>
            </Stack>
          </Stack>
          {active && tab !== 'home' ? (
            <Button
              variant="contained"
              color="secondary"
              sx={{ '@media (max-width: 340px)': { px: 1 } }}
              onClick={() => setTab('home')}
            >
              記録を再開
            </Button>
          ) : (
            <Chip
              size="small"
              label={active ? '記録中' : 'ローカル保存'}
              sx={{
                bgcolor: active ? 'secondary.main' : 'action.selected',
                color: active ? 'secondary.contrastText' : 'text.primary',
                fontWeight: 700,
              }}
            />
          )}
        </Stack>
        {error && (
          <Alert role={state ? 'alert' : 'status'} severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {recording ? (
          <Typography
            variant="h4"
            sx={{
              position: 'absolute',
              width: '1px',
              height: '1px',
              overflow: 'hidden',
              clipPath: 'inset(50%)',
            }}
          >
            トレーニング
          </Typography>
        ) : (
          <Typography variant="h4" sx={{ mb: 2.5, fontSize: 34 }}>
            {title}
          </Typography>
        )}
        {(state || !error) && tab === 'home' && !active && (
          <HomeScreen state={state} begin={begin} setDetail={setDetail} setTab={setTab} />
        )}
        {state && tab === 'home' && active && (
          <WorkoutScreen
            onSaved={setSaved}
            state={state}
            active={active}
            collapsed={collapsed}
            setCollapsed={setCollapsed}
            update={update}
            setConfirm={setConfirm}
            setToast={setToast}
            setTab={setTab}
          />
        )}
        {state && tab === 'routines' && (
          <RoutinesScreen
            state={state}
            begin={begin}
            update={update}
            setConfirm={setConfirm}
            setToast={setToast}
          />
        )}
        {state && tab === 'history' && (
          <HistoryScreen state={state} setDetail={setDetail} setTab={setTab} />
        )}
        {state && tab === 'settings' && (
          <SettingsScreen state={state} latest={latest} update={update} setToast={setToast} />
        )}
      </PullToRefresh>
      <Box
        component="nav"
        inert={!state}
        aria-label="メインナビゲーション"
        sx={{
          display: keyboardInset ? 'none' : 'block',
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          bgcolor: 'background.paper',
          borderTop: 1,
          borderColor: 'divider',
          zIndex: 4,
          pb: 'env(safe-area-inset-bottom)',
        }}
      >
        <Stack direction="row" sx={{ maxWidth: 660, mx: 'auto', px: 1, py: 0.75 }}>
          {tabs.map(({ key, label, Icon }) => (
            <Button
              key={key}
              disabled={!state}
              aria-current={tab === key ? 'page' : undefined}
              onClick={() => {
                if (recording && key !== 'home') workoutScroll.current = window.scrollY;
                setTab(key);
              }}
              sx={{
                flex: 1,
                flexDirection: 'column',
                gap: 0.35,
                color: tab === key ? 'primary.main' : 'text.secondary',
                fontSize: 11,
                minWidth: 0,
                py: 0.65,
              }}
            >
              <Box
                sx={{
                  borderRadius: '18px',
                  bgcolor: tab === key ? 'secondary.main' : 'transparent',
                  color: tab === key ? 'secondary.contrastText' : 'inherit',
                  px: 2,
                  py: 0.35,
                  display: 'flex',
                }}
              >
                <Icon sx={{ fontSize: 22 }} />
              </Box>
              {label}
            </Button>
          ))}
        </Stack>
      </Box>
      <WorkoutDetail
        detail={detail}
        setDetail={setDetail}
        setConfirm={setConfirm}
        update={update}
      />
      {saved && <WorkoutSavedDialog summary={saved} onClose={() => setSaved(null)} />}
      <Dialog open={!!confirm} onClose={() => setConfirm(null)}>
        <DialogTitle>{confirm?.title}</DialogTitle>
        <DialogContent>{confirm?.body}</DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(null)}>{confirm?.cancelLabel ?? 'キャンセル'}</Button>
          <Button
            variant="contained"
            onClick={() => {
              confirm?.action();
              setConfirm(null);
            }}
          >
            {confirm?.actionLabel}
          </Button>
        </DialogActions>
      </Dialog>
      <Snackbar
        open={!!toast}
        message={toast}
        autoHideDuration={3500}
        onClose={() => setToast('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{ bottom: { xs: 'calc(84px + env(safe-area-inset-bottom))', sm: 84 } }}
      />
    </ThemeProvider>
  );
};

export default App;
