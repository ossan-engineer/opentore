import Add from '@mui/icons-material/Add';
import Check from '@mui/icons-material/Check';
import Close from '@mui/icons-material/Close';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import TimerOutlined from '@mui/icons-material/TimerOutlined';
import {
  Box,
  Button,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { Metric } from '../../components/Metric';
import {
  clock,
  type Exercise,
  newExercise,
  newSet,
  previous,
  type SetEntry,
  type State,
  setCount,
  validSet,
  type Workout,
} from '../../models/model';
import type { Confirmation, UpdateState } from '../types';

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
const labelStyle = {
  fontSize: 11,
  fontWeight: 700,
  color: 'text.secondary',
  textAlign: 'center',
} as const;

export function WorkoutScreen({
  state,
  active,
  now,
  update,
  setConfirm,
  setToast,
  setTab,
}: {
  state: State;
  active: Workout;
  now: number;
  update: UpdateState;
  setConfirm: (confirmation: Confirmation) => void;
  setToast: (message: string) => void;
  setTab: (tab: 'history') => void;
}) {
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState('');
  const remain = state.rest
    ? Math.max(0, Math.min(state.rest.duration, Math.ceil((state.rest.end - now) / 1000)))
    : 0;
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
        update(
          (s) =>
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
          () => setToast('トレーニングを保存しました'),
        );
        setTab('history');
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
  const options = [
    ...new Set([
      ...catalog,
      ...state.history.flatMap((w) => w.exercises.map((e) => e.name)),
      ...state.routines.flatMap((r) => r.exercises.map((e) => e.name)),
    ]),
  ].filter((n) => n.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <>
      {' '}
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
              <Typography className="mono" sx={{ fontSize: 24, lineHeight: 1.15, fontWeight: 800 }}>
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
                onChange={(ev) => modifyExercise(e.id, (x) => ({ ...x, note: ev.target.value }))}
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
    </>
  );
}
