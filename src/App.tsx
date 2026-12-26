import Add from '@mui/icons-material/Add';
import ArrowForward from '@mui/icons-material/ArrowForward';
import Check from '@mui/icons-material/Check';
import Close from '@mui/icons-material/Close';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import Download from '@mui/icons-material/Download';
import EditOutlined from '@mui/icons-material/EditOutlined';
import FitnessCenter from '@mui/icons-material/FitnessCenter';
import History from '@mui/icons-material/History';
import HomeRounded from '@mui/icons-material/HomeRounded';
import PlayArrow from '@mui/icons-material/PlayArrow';
import SettingsOutlined from '@mui/icons-material/SettingsOutlined';
import TimerOutlined from '@mui/icons-material/TimerOutlined';
import Upload from '@mui/icons-material/Upload';
import ViewListOutlined from '@mui/icons-material/ViewListOutlined';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  CssBaseline,
  createTheme,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  LinearProgress,
  MenuItem,
  Snackbar,
  Stack,
  TextField,
  ThemeProvider,
  Typography,
} from '@mui/material';
import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { loadState, saveState } from '../lib/db';
import {
  clock,
  cloneExercises,
  dateLabel,
  type Exercise,
  isState,
  newExercise,
  newSet,
  previous,
  type Routine,
  type SetEntry,
  type State,
  setCount,
  uid,
  validSet,
  volume,
  type Workout,
} from '../lib/model';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#214f44', contrastText: '#fff' },
    secondary: { main: '#d4fa81', contrastText: '#162f2b' },
    background: { default: '#f6f7f5', paper: '#fff' },
    text: { primary: '#162f2b', secondary: '#65746e' },
    divider: '#e6eae5',
  },
  shape: { borderRadius: 16 },
  typography: {
    fontFamily: 'Arial, "Hiragino Kaku Gothic ProN", "Yu Gothic", Meiryo, sans-serif',
    button: { textTransform: 'none', fontWeight: 700 },
    h4: { fontWeight: 800, letterSpacing: '-.045em' },
    h5: { fontWeight: 800, letterSpacing: '-.035em' },
    h6: { fontWeight: 800 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 12, minHeight: 44 } },
    },
    MuiCard: {
      styleOverrides: {
        root: { border: '1px solid #e1e7e1', boxShadow: 'none', borderRadius: 18 },
      },
    },
    MuiTextField: { defaultProps: { size: 'small' } },
    MuiIconButton: { styleOverrides: { root: { borderRadius: 12 } } },
  },
});
const repository = `https://github.com/${import.meta.env.SOURCE_REPOSITORY}`;
const revision = import.meta.env.SOURCE_REVISION;

const setCounts = Array.from({ length: 12 }, (_, index) => index + 1);
const catalog = [
  'Bench Press (Barbell)',
  'Incline Press (Dumbbell)',
  'Cable Fly',
  'Overhead Press (Barbell)',
  'Chin Up',
  'Squat (Barbell)',
  'Lateral Raise (Dumbbell)',
  'Barbell Curl',
  'Lying Triceps Extension',
  'Incline Curl (Dumbbell)',
  'Triceps Extension (Cable)',
  'Deadlift (Barbell)',
  'Lat Pulldown',
  'Seated Row',
  'Leg Press',
  'Leg Curl',
  'Calf Raise',
  'Push Up',
  'Dips',
];
type Tab = 'home' | 'routines' | 'history' | 'settings';
const tabs = [
  { key: 'home', label: 'ホーム', Icon: HomeRounded },
  { key: 'routines', label: 'ルーティン', Icon: ViewListOutlined },
  { key: 'history', label: '履歴', Icon: History },
  { key: 'settings', label: '設定', Icon: SettingsOutlined },
] as const;
const labelStyle = {
  fontSize: 11,
  fontWeight: 700,
  color: 'text.secondary',
  textAlign: 'center',
} as const;
function Metric({ label, value, unit }: { label: string; value: string | number; unit?: string }) {
  return (
    <Box sx={{ minWidth: 0, flex: 1 }}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography
        className="mono"
        sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.04em', lineHeight: 1.3 }}
      >
        {value}
        <Typography
          component="span"
          sx={{ fontSize: 12, ml: 0.5, fontWeight: 500, color: 'text.secondary' }}
        >
          {unit}
        </Typography>
      </Typography>
    </Box>
  );
}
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
function RoutineEditor({
  routine,
  onClose,
  onSave,
}: {
  routine: Routine;
  onClose: () => void;
  onSave: (r: Routine) => void;
}) {
  const [draft, setDraft] = useState(routine);
  const [name, setName] = useState('');
  const add = () => {
    if (name.trim()) {
      setDraft((r) => ({ ...r, exercises: [...r.exercises, newExercise(name.trim())] }));
      setName('');
    }
  };
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>ルーティンを編集</DialogTitle>
      <DialogContent>
        <Stack gap={2} sx={{ pt: 1 }}>
          <TextField
            label="ルーティン名"
            value={draft.name}
            onChange={(e) => setDraft((r) => ({ ...r, name: e.target.value }))}
            fullWidth
          />
          {draft.exercises.map((e, i) => (
            <Card key={e.id} sx={{ p: 1.5 }}>
              <Stack direction="row" alignItems="center" gap={1}>
                <TextField
                  fullWidth
                  label="種目名"
                  value={e.name}
                  onChange={(ev) =>
                    setDraft((r) => ({
                      ...r,
                      exercises: r.exercises.map((x, j) =>
                        j === i ? { ...x, name: ev.target.value } : x,
                      ),
                    }))
                  }
                />
                <IconButton
                  aria-label="種目を削除"
                  onClick={() =>
                    setDraft((r) => ({ ...r, exercises: r.exercises.filter((x) => x.id !== e.id) }))
                  }
                >
                  <DeleteOutline />
                </IconButton>
              </Stack>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{ mt: 1 }}
              >
                <Typography color="text.secondary" variant="body2">
                  セット数
                </Typography>
                <TextField
                  select
                  value={e.sets.length}
                  aria-label="セット数"
                  onChange={(ev) =>
                    setDraft((r) => ({
                      ...r,
                      exercises: r.exercises.map((x, j) =>
                        j === i
                          ? {
                              ...x,
                              sets: Array.from(
                                { length: +ev.target.value },
                                (_, k) => x.sets[k] ?? newSet(),
                              ),
                            }
                          : x,
                      ),
                    }))
                  }
                >
                  {setCounts.map((count) => (
                    <MenuItem key={count} value={count}>
                      {count}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
            </Card>
          ))}
          <Stack direction="row" gap={1}>
            <TextField
              label="追加する種目"
              value={name}
              onChange={(e) => setName(e.target.value)}
              fullWidth
            />
            <Button onClick={add} disabled={!name.trim()}>
              追加
            </Button>
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>キャンセル</Button>
        <Button
          variant="contained"
          disabled={
            !draft.name.trim() ||
            !draft.exercises.length ||
            draft.exercises.some((e) => !e.name.trim())
          }
          onClick={() =>
            onSave({
              ...draft,
              name: draft.name.trim(),
              exercises: draft.exercises.map((e) => ({ ...e, name: e.name.trim() })),
            })
          }
        >
          保存
        </Button>
      </DialogActions>
    </Dialog>
  );
}
export default function App() {
  const [state, setState] = useState<State | null>(null);
  const [tab, setTab] = useState<Tab>('home');
  const [now, setNow] = useState(0);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Routine | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [detail, setDetail] = useState<Workout | null>(null);
  const [confirm, setConfirm] = useState<{
    title: string;
    body: string;
    action: () => void;
  } | null>(null);
  const [backup, setBackup] = useState<State | null>(null);
  const upload = useRef<HTMLInputElement>(null);
  const latest = useRef<State | null>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const timerAlert = useRef<number | null>(null);
  useEffect(() => {
    loadState()
      .then((s) => {
        latest.current = s;
        setState(s);
        setNow(Date.now());
      })
      .catch(() =>
        setError('データベースを開けません。ブラウザのストレージ設定を確認してください。'),
      );
  }, []);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  const update = (fn: (s: State) => State) => {
    if (!latest.current) return;
    const next = fn(latest.current);
    latest.current = next;
    setState(next);
    queue.current = queue.current
      .catch(() => {})
      .then(() => saveState(next))
      .catch(() => {
        setError('データの保存に失敗しました。設定からバックアップを取得してください。');
        throw new Error('IndexedDB write failed');
      });
    queue.current.catch(() => {});
  };
  const restEnd = state?.rest?.end ?? 0;
  useEffect(() => {
    if (restEnd && now >= restEnd && timerAlert.current !== restEnd) {
      timerAlert.current = restEnd;
      setToast('休憩終了！次のセットへ');
      if ('vibrate' in navigator) navigator.vibrate(200);
    }
  }, [now, restEnd]);
  if (!state)
    return (
      <main style={{ maxWidth: 520, margin: '0 auto', padding: 24 }}>
        <h1 style={{ fontSize: 24 }}>OpenTore</h1>
        <p role="status">{error || 'データを読み込み中…'}</p>
      </main>
    );
  const active = state.active;
  const remain = state.rest
    ? Math.max(0, Math.min(state.rest.duration, Math.ceil((state.rest.end - now) / 1000)))
    : 0;
  const begin = (r?: Routine) => {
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
        startedAt: Date.now(),
        exercises: r ? cloneExercises(r.exercises) : [],
      },
      rest: null,
    }));
    setTab('home');
  };
  const changeActive = (fn: (w: Workout) => Workout) =>
    update((s) => (s.active ? { ...s, active: fn(s.active) } : s));
  const modifyExercise = (id: string, fn: (e: Exercise) => Exercise) =>
    changeActive((w) => ({ ...w, exercises: w.exercises.map((e) => (e.id === id ? fn(e) : e)) }));
  const modifySet = (eid: string, sid: string, patch: Partial<SetEntry>) =>
    modifyExercise(eid, (e) => ({
      ...e,
      sets: e.sets.map((s) => (s.id === sid ? { ...s, ...patch, done: false } : s)),
    }));
  const toggleSet = (eid: string, entry: SetEntry, prev?: SetEntry) => {
    if (entry.done) {
      modifySet(eid, entry.id, { done: false });
      return;
    }
    const filled = {
      ...entry,
      weight: entry.weight || prev?.weight || '',
      reps: entry.reps || prev?.reps || '',
      rir: entry.rir || prev?.rir || '',
    };
    if (!validSet(filled)) {
      setToast('重量（0以上）、回数（1以上の整数）、RIR（0〜10または空欄）を確認してください');
      return;
    }
    update((s) => ({
      ...s,
      active: s.active
        ? {
            ...s.active,
            exercises: s.active.exercises.map((e) =>
              e.id === eid
                ? {
                    ...e,
                    sets: e.sets.map((x) => (x.id === entry.id ? { ...filled, done: true } : x)),
                  }
                : e,
            ),
          }
        : null,
      rest: { end: Date.now() + s.restSeconds * 1000, duration: s.restSeconds },
    }));
  };
  const finish = () => {
    if (!active || setCount(active) === 0) {
      setToast('セットを1つ以上完了してください');
      return;
    }
    const pending = active.exercises.some((e) => e.sets.some((s) => !s.done));
    setConfirm({
      title: 'トレーニングを終了しますか？',
      body: pending
        ? '完了済みセットだけを履歴に保存します。未完了セットは保存されません。'
        : '完了したトレーニングを履歴に保存します。',
      action: () => {
        update((s) =>
          s.active
            ? {
                ...s,
                history: [
                  {
                    ...s.active,
                    finishedAt: Date.now(),
                    exercises: s.active.exercises
                      .map((e) => ({ ...e, sets: e.sets.filter((x) => x.done) }))
                      .filter((e) => e.sets.length),
                  },
                  ...s.history,
                ],
                active: null,
                rest: null,
              }
            : s,
        );
        setTab('history');
        setToast('トレーニングを保存しました');
      },
    });
  };
  const discard = () =>
    setConfirm({
      title: 'トレーニングを破棄しますか？',
      body: '進行中の記録が削除されます。',
      action: () => update((s) => ({ ...s, active: null, rest: null })),
    });
  const addExercise = (n: string) => {
    if (!n.trim()) return;
    changeActive((w) => ({ ...w, exercises: [...w.exercises, newExercise(n.trim())] }));
    setAddOpen(false);
    setSearch('');
  };
  const download = () => {
    const file = new Blob([JSON.stringify(latest.current, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = `opentore-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToast('バックアップを書き出しました');
  };
  const readBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const b: unknown = JSON.parse(await file.text());
      if (!isState(b)) throw Error();
      setBackup(b);
    } catch {
      setToast('有効なOpenToreのバックアップではありません');
    }
  };
  const recent = state.history[0];
  const week = state.history.filter((w) => now - (w.finishedAt ?? 0) < 7 * 86400000);
  const options = [
    ...new Set([
      ...catalog,
      ...state.history.flatMap((w) => w.exercises.map((e) => e.name)),
      ...state.routines.flatMap((r) => r.exercises.map((e) => e.name)),
    ]),
  ].filter((n) => n.toLowerCase().includes(search.trim().toLowerCase()));
  const title =
    active && tab === 'home'
      ? 'トレーニング'
      : { home: 'ホーム', routines: 'ルーティン', history: '履歴', settings: '設定' }[tab];
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box
        sx={{
          maxWidth: 660,
          mx: 'auto',
          px: { xs: 2, sm: 3 },
          pb: 'calc(110px + env(safe-area-inset-bottom))',
          pt: 'max(16px, env(safe-area-inset-top))',
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ mb: active && tab === 'home' ? 1.5 : 3 }}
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
            <Typography sx={{ fontWeight: 900, fontSize: 22, letterSpacing: '-.05em' }}>
              OpenTore<span style={{ color: '#84a57c' }}>.</span>
            </Typography>
          </Stack>
          <Chip
            size="small"
            label={active ? '記録中' : 'ローカル保存'}
            sx={{ bgcolor: active ? '#d4fa81' : '#e6ebe5', fontWeight: 700 }}
          />
        </Stack>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        <Typography
          variant="h4"
          sx={{
            mb: active && tab === 'home' ? 1.5 : 2.5,
            fontSize: active && tab === 'home' ? 24 : 34,
          }}
        >
          {title}
        </Typography>
        {tab === 'home' && !active && (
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
            <Card sx={{ p: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 800, mb: 1.5 }}>
                直近7日間
              </Typography>
              <Stack direction="row" divider={<Divider orientation="vertical" flexItem />} gap={2}>
                <Metric label="ワークアウト" value={week.length} unit="回" />
                <Metric
                  label="完了セット"
                  value={week.reduce((n, w) => n + setCount(w), 0)}
                  unit="set"
                />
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
                {state.routines.slice(0, 4).map((r) => (
                  <Card key={r.id} sx={{ p: 1.7 }}>
                    <Stack direction="row" alignItems="center" gap={1}>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography fontWeight={800}>{r.name}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {r.exercises.length}
                          {' 種目 · '}
                          {r.exercises.reduce((n, e) => n + e.sets.length, 0)} セット
                        </Typography>
                      </Box>
                      <Button variant="outlined" startIcon={<PlayArrow />} onClick={() => begin(r)}>
                        開始
                      </Button>
                    </Stack>
                  </Card>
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
        )}
        {tab === 'home' && active && (
          <Stack gap={2}>
            <Card sx={{ p: 2 }}>
              <TextField
                fullWidth
                variant="standard"
                label="トレーニング名"
                value={active.name}
                onChange={(e) => changeActive((w) => ({ ...w, name: e.target.value }))}
                inputProps={{ maxLength: 100 }}
              />
              <Stack direction="row" alignItems="center" gap={2} sx={{ mt: 2 }}>
                <Metric label="経過時間" value={clock((now - active.startedAt) / 1000)} />
                <Metric label="完了セット" value={setCount(active)} />
                <Button variant="contained" onClick={finish}>
                  終了
                </Button>
              </Stack>
            </Card>
            <Box
              sx={{
                position: 'sticky',
                top: 'max(8px, env(safe-area-inset-top))',
                zIndex: 3,
                bgcolor: '#162f2b',
                color: '#fff',
                borderRadius: '16px',
                p: 1.5,
                boxShadow: '0 4px 12px #162f2b22',
              }}
            >
              <Stack direction="row" alignItems="center" gap={1}>
                <TimerOutlined />
                <Box sx={{ flex: 1 }}>
                  <Typography variant="caption" sx={{ color: '#b7c9c0' }}>
                    休憩タイマー
                  </Typography>
                  <Typography
                    className="mono"
                    sx={{ fontSize: 24, lineHeight: 1.15, fontWeight: 800 }}
                  >
                    {clock(state.rest ? remain : state.restSeconds)}
                  </Typography>
                </Box>
                {state.rest ? (
                  <>
                    <Button
                      size="small"
                      sx={{ color: '#d4fa81' }}
                      onClick={() =>
                        update((s) => ({
                          ...s,
                          rest: s.rest
                            ? {
                                end: Math.max(Date.now(), s.rest.end) + 15000,
                                duration: s.rest.duration + 15,
                              }
                            : null,
                        }))
                      }
                    >
                      +15秒
                    </Button>
                    <IconButton
                      aria-label="タイマー停止"
                      sx={{ color: '#fff' }}
                      onClick={() => update((s) => ({ ...s, rest: null }))}
                    >
                      <Close />
                    </IconButton>
                  </>
                ) : (
                  <Button
                    color="secondary"
                    variant="contained"
                    onClick={() =>
                      update((s) => ({
                        ...s,
                        rest: { end: Date.now() + s.restSeconds * 1000, duration: s.restSeconds },
                      }))
                    }
                  >
                    開始
                  </Button>
                )}
              </Stack>
              {state.rest && (
                <LinearProgress
                  variant="determinate"
                  value={Math.min(100, (remain / state.rest.duration) * 100)}
                  color="secondary"
                  sx={{ mt: 1, borderRadius: 4, bgcolor: '#45645b' }}
                />
              )}
            </Box>
            {active.exercises.map((e) => {
              const prev = previous(state.history, e.name);
              return (
                <Card key={e.id} sx={{ p: { xs: 1.25, sm: 2 } }}>
                  <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1 }}>
                    <Typography sx={{ fontWeight: 800, flex: 1, overflowWrap: 'anywhere' }}>
                      {e.name}
                    </Typography>
                    <IconButton
                      size="small"
                      aria-label={`${e.name}を削除`}
                      onClick={() =>
                        setConfirm({
                          title: '種目を削除しますか？',
                          body: e.name,
                          action: () =>
                            changeActive((w) => ({
                              ...w,
                              exercises: w.exercises.filter((x) => x.id !== e.id),
                            })),
                        })
                      }
                    >
                      <DeleteOutline fontSize="small" />
                    </IconButton>
                  </Stack>
                  <TextField
                    fullWidth
                    placeholder="メモ（フォーム、可動域など）"
                    value={e.note}
                    onChange={(ev) =>
                      modifyExercise(e.id, (x) => ({ ...x, note: ev.target.value }))
                    }
                    variant="standard"
                    sx={{ mb: 1.5 }}
                    inputProps={{ 'aria-label': `${e.name}のメモ` }}
                  />
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: 'block', mb: 0.5 }}
                  >
                    SET番号タップでウォームアップ（W）
                  </Typography>
                  <Box className="setGrid" sx={{ mb: 0.5 }}>
                    {['SET', 'kg', 'Reps', 'RIR', '完了', ''].map((t) => (
                      <Typography key={t} sx={labelStyle}>
                        {t}
                      </Typography>
                    ))}
                  </Box>
                  {e.sets.map((s, i) => {
                    const p = prev[i];
                    return (
                      <Box key={s.id} sx={{ mb: 0.65 }}>
                        {p && (
                          <Box className="previousRow">
                            <span>前回</span>
                            <span style={{ textAlign: 'center' }}>{p.weight}</span>
                            <span style={{ textAlign: 'center' }}>{p.reps}</span>
                            <span style={{ textAlign: 'center' }}>{p.rir || '—'}</span>
                            <span />
                            <span />
                          </Box>
                        )}
                        <Box
                          className="setGrid"
                          sx={{
                            bgcolor: s.done ? '#edf5df' : 'transparent',
                            borderRadius: '10px',
                            py: 0.35,
                          }}
                        >
                          <Button
                            size="small"
                            variant="text"
                            aria-label={`セット${i + 1} ウォームアップ切替`}
                            onClick={() => modifySet(e.id, s.id, { warmup: !s.warmup })}
                            sx={{
                              minWidth: 0,
                              minHeight: 36,
                              p: 0,
                              color: s.warmup ? '#b66b20' : 'text.primary',
                            }}
                          >
                            {s.warmup ? 'W' : i + 1}
                          </Button>
                          {(['weight', 'reps', 'rir'] as const).map((key, k) => (
                            <TextField
                              key={key}
                              className="numeric"
                              value={s[key]}
                              placeholder={p?.[key] || '–'}
                              onChange={(ev) => modifySet(e.id, s.id, { [key]: ev.target.value })}
                              inputProps={{
                                inputMode: k === 0 ? 'decimal' : 'numeric',
                                'aria-label': `${e.name} セット${i + 1} ${['重量', '回数', 'RIR'][k]}`,
                              }}
                            />
                          ))}
                          <IconButton
                            aria-label={`セット${i + 1}${s.done ? ' 完了解除' : ' 完了'}`}
                            onClick={() => toggleSet(e.id, s, p)}
                            sx={{
                              bgcolor: s.done ? '#214f44' : '#e8ede7',
                              color: s.done ? 'white' : '#6b7e73',
                              '&:hover': { bgcolor: s.done ? '#214f44' : '#dce8d9' },
                            }}
                          >
                            <Check fontSize="small" />
                          </IconButton>
                          <IconButton
                            aria-label={`セット${i + 1}を削除`}
                            size="small"
                            onClick={() =>
                              modifyExercise(e.id, (x) => ({
                                ...x,
                                sets: x.sets.filter((y) => y.id !== s.id),
                              }))
                            }
                          >
                            <Close sx={{ fontSize: 17 }} />
                          </IconButton>
                        </Box>
                      </Box>
                    );
                  })}
                  <Button
                    fullWidth
                    startIcon={<Add />}
                    onClick={() =>
                      modifyExercise(e.id, (x) => ({
                        ...x,
                        sets: [...x.sets, newSet(x.sets.at(-1))],
                      }))
                    }
                  >
                    セットを追加
                  </Button>
                </Card>
              );
            })}
            <Button
              fullWidth
              variant="outlined"
              startIcon={<Add />}
              onClick={() => {
                setSearch('');
                setAddOpen(true);
              }}
            >
              種目を追加
            </Button>
            <Button color="error" onClick={discard}>
              トレーニングを破棄
            </Button>
          </Stack>
        )}
        {tab === 'routines' && (
          <Stack gap={1.5}>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => setEditing({ id: uid(), name: '', exercises: [] })}
            >
              ルーティンを作成
            </Button>
            {state.routines.map((r) => (
              <Card key={r.id} sx={{ p: 2 }}>
                <Stack direction="row" alignItems="center">
                  <Typography variant="h6" sx={{ flex: 1 }}>
                    {r.name}
                  </Typography>
                  <IconButton aria-label={`${r.name}を編集`} onClick={() => setEditing(r)}>
                    <EditOutlined />
                  </IconButton>
                  <IconButton
                    aria-label={`${r.name}を削除`}
                    onClick={() =>
                      setConfirm({
                        title: 'ルーティンを削除しますか？',
                        body: r.name,
                        action: () =>
                          update((s) => ({
                            ...s,
                            routines: s.routines.filter((x) => x.id !== r.id),
                          })),
                      })
                    }
                  >
                    <DeleteOutline />
                  </IconButton>
                </Stack>
                <Stack gap={0.5} sx={{ my: 1.5 }}>
                  {r.exercises.map((e) => (
                    <Stack key={e.id} direction="row" justifyContent="space-between" gap={1}>
                      <Typography variant="body2">{e.name}</Typography>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ whiteSpace: 'nowrap' }}
                      >
                        {e.sets.length} set
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
                <Button
                  fullWidth
                  variant="outlined"
                  startIcon={<PlayArrow />}
                  onClick={() => begin(r)}
                >
                  開始
                </Button>
              </Card>
            ))}
          </Stack>
        )}
        {tab === 'history' && (
          <Stack gap={1.5}>
            {!state.history.length && (
              <Card sx={{ p: 3, textAlign: 'center' }}>
                <History sx={{ fontSize: 40, color: 'text.secondary' }} />
                <Typography sx={{ mt: 1, fontWeight: 700 }}>記録がまだありません</Typography>
                <Button onClick={() => setTab('home')}>ホームへ</Button>
              </Card>
            )}
            {[...state.history]
              .sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0))
              .map((w) => (
                <Card key={w.id} sx={{ p: 2 }}>
                  <Stack direction="row" alignItems="center" gap={1}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="caption" color="text.secondary">
                        {dateLabel(w.finishedAt ?? w.startedAt)}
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
        )}
        {tab === 'settings' && (
          <Stack gap={2}>
            <Card sx={{ p: 2 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                休憩タイマー
              </Typography>
              <TextField
                select
                fullWidth
                label="デフォルト休憩時間"
                value={state.restSeconds}
                onChange={(e) => update((s) => ({ ...s, restSeconds: +e.target.value }))}
              >
                {[15, 30, 45, 60, 90, 120, 150, 180, 240, 300, 600].map((s) => (
                  <MenuItem key={s} value={s}>
                    {s} 秒
                  </MenuItem>
                ))}
              </TextField>
            </Card>
            <Card sx={{ p: 2 }}>
              <Typography variant="h6" sx={{ mb: 1 }}>
                データ管理
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                記録はこの端末のIndexedDBに保存されます。端末変更やブラウザデータ削除に備え、定期的にバックアップしてください。
              </Typography>
              <Stack gap={1}>
                <Button variant="outlined" startIcon={<Download />} onClick={download}>
                  バックアップを書き出す
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<Upload />}
                  onClick={() => upload.current?.click()}
                >
                  バックアップを復元
                </Button>
                <input
                  type="file"
                  accept=".json,application/json"
                  hidden
                  ref={upload}
                  onChange={readBackup}
                />
              </Stack>
            </Card>
            <Card sx={{ p: 2 }}>
              <Typography variant="h6" sx={{ mb: 1 }}>
                ホーム画面に追加
              </Typography>
              <Typography variant="body2" color="text.secondary">
                iPhoneのSafariでは共有メニューから「ホーム画面に追加」。Androidではブラウザのメニューからインストールできます。起動や再読み込みにはインターネット接続が必要です。
              </Typography>
            </Card>
            <Card sx={{ p: 2 }}>
              <Typography variant="h6">OpenTore</Typography>
              <Stack gap={1} sx={{ mt: 1 }}>
                <a href={`${repository}/tree/${revision}`}>ソースコード</a>
                <a href={`${repository}/blob/${revision}/LICENSE`}>ライセンス（AGPL v3）</a>
              </Stack>
            </Card>
          </Stack>
        )}
      </Box>
      <Box
        component="nav"
        aria-label="メインナビゲーション"
        sx={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          bgcolor: '#fff',
          borderTop: '1px solid #e1e7e1',
          zIndex: 4,
          pb: 'env(safe-area-inset-bottom)',
        }}
      >
        <Stack direction="row" sx={{ maxWidth: 660, mx: 'auto', px: 1, py: 0.75 }}>
          {tabs.map(({ key, label, Icon }) => (
            <Button
              key={key}
              aria-current={tab === key ? 'page' : undefined}
              onClick={() => setTab(key)}
              sx={{
                flex: 1,
                flexDirection: 'column',
                gap: 0.35,
                color: tab === key ? '#214f44' : '#6b7e73',
                fontSize: 11,
                minWidth: 0,
                py: 0.65,
              }}
            >
              <Box
                sx={{
                  borderRadius: '18px',
                  bgcolor: tab === key ? '#d4fa81' : 'transparent',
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
      {editing && (
        <RoutineEditor
          routine={editing}
          onClose={() => setEditing(null)}
          onSave={(r) => {
            update((s) => ({
              ...s,
              routines: s.routines.some((x) => x.id === r.id)
                ? s.routines.map((x) => (x.id === r.id ? r : x))
                : [...s.routines, r],
            }));
            setEditing(null);
            setToast('ルーティンを保存しました');
          }}
        />
      )}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} fullWidth>
        <DialogTitle>種目を追加</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            autoFocus
            placeholder="種目を検索・入力"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            inputProps={{ 'aria-label': '種目を検索・入力' }}
            sx={{ my: 1 }}
          />
          <Stack sx={{ maxHeight: 320, overflow: 'auto' }}>
            {options.map((n) => (
              <Button
                key={n}
                onClick={() => addExercise(n)}
                sx={{ justifyContent: 'flex-start', textAlign: 'left' }}
              >
                {n}
              </Button>
            ))}
          </Stack>
          {search.trim() && !options.includes(search.trim()) && (
            <Button fullWidth variant="outlined" onClick={() => addExercise(search)}>
              ＋「{search.trim()}」を登録
            </Button>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddOpen(false)}>閉じる</Button>
        </DialogActions>
      </Dialog>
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
                {detail.exercises.map((e) => (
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
                        sx={{ py: 0.75, borderBottom: '1px solid #e6eae5' }}
                      >
                        <Typography variant="caption" sx={{ width: 28 }}>
                          {s.warmup ? 'W' : i + 1}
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
                ))}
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
      <Dialog open={!!confirm} onClose={() => setConfirm(null)}>
        <DialogTitle>{confirm?.title}</DialogTitle>
        <DialogContent>{confirm?.body}</DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirm(null)}>キャンセル</Button>
          <Button
            variant="contained"
            onClick={() => {
              confirm?.action();
              setConfirm(null);
            }}
          >
            実行
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!backup} onClose={() => setBackup(null)}>
        <DialogTitle>バックアップを復元しますか？</DialogTitle>
        <DialogContent>
          現在のデータを置き換えます。復元する履歴は {backup?.history.length} 件、ルーティンは{' '}
          {backup?.routines.length} 件です。
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBackup(null)}>キャンセル</Button>
          <Button
            variant="contained"
            onClick={() => {
              if (backup) {
                update(() => backup);
                setBackup(null);
                setToast('復元しました');
              }
            }}
          >
            復元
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
}
