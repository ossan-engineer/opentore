import Add from '@mui/icons-material/Add';
import Check from '@mui/icons-material/Check';
import Close from '@mui/icons-material/Close';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import ExpandMore from '@mui/icons-material/ExpandMore';
import HelpOutline from '@mui/icons-material/HelpOutline';
import TimerOutlined from '@mui/icons-material/TimerOutlined';
import {
  Box,
  Button,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  LinearProgress,
  Menu,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { ExercisePicker } from '../../components/ExercisePicker';
import { moveExercise, useExerciseDrag } from '../../components/useExerciseDrag';
import {
  adjustRest,
  adjustSetValue,
  clock,
  copySetValues,
  type Exercise,
  matchPreviousSets,
  newSet,
  pendingSetCount,
  prefillRir,
  previousRecord,
  type SetEntry,
  type State,
  setCount,
  setForCompletion,
  setLabels,
  validSet,
  validSetField,
  volume,
  type Workout,
} from '../../models/model';
import type { Confirmation, UpdateState } from '../types';
import { SwipeableSetRow } from './SwipeableSetRow';

const correctionErrors = {
  weight: '重量は0以上で入力してください（自重は0kg）',
  reps: '回数は1以上の整数で入力してください',
  rir: 'RIR は0〜10の整数または空欄にしてください',
};

const labelStyle = {
  fontSize: 11,
  fontWeight: 700,
  color: 'text.secondary',
  textAlign: 'center',
} as const;

export const WorkoutScreen = ({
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
}) => {
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const total = active.exercises.reduce((count, e) => count + e.sets.length, 0);
  const completed = setCount(active);
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [focused, setFocused] = useState<{ id: string; key: keyof typeof correctionErrors } | null>(
    null,
  );
  const currentSet =
    focused?.id ?? active.exercises.flatMap((e) => e.sets).find((set) => !set.done)?.id;
  const [deleteMenu, setDeleteMenu] = useState<{ id: string; anchor: HTMLElement } | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [removed, setRemoved] = useState<{
    exerciseId: string;
    index: number;
    entry: SetEntry;
    label: string;
  } | null>(null);

  // 完了済みセットの入力途中の値は、検証を通るまで保存済みの記録と分ける。
  const [invalid, setInvalid] = useState<{
    exerciseId: string;
    setId: string;
    key: keyof typeof correctionErrors;
    value: string;
  } | null>(null);

  const remain = state.rest
    ? Math.max(0, Math.min(state.rest.duration, Math.ceil((state.rest.end - now) / 1000)))
    : 0;
  const changeActive = (fn: (w: Workout) => Workout) =>
    update((s) => (s.active ? { ...s, active: fn(s.active) } : s));
  const { content, timer, dragging, surface, slot } = useExerciseDrag(
    active.exercises,
    (from, to) => changeActive((w) => ({ ...w, exercises: moveExercise(w.exercises, from, to) })),
  );
  const modifyExercise = (id: string, fn: (e: Exercise) => Exercise) =>
    changeActive((w) => ({ ...w, exercises: w.exercises.map((e) => (e.id === id ? fn(e) : e)) }));
  const changeSetOrder = (id: string, fn: (e: Exercise) => Exercise) =>
    modifyExercise(id, (e) => prefillRir(fn(e), state.history));
  const modifySet = (eid: string, sid: string, patch: Partial<SetEntry>) =>
    (patch.warmup === undefined ? modifyExercise : changeSetOrder)(eid, (e) => ({
      ...e,
      sets: e.sets.map((s) => (s.id === sid ? { ...s, ...patch } : s)),
    }));
  const undoAt = (exerciseId: string, index: number) => {
    if (removed?.exerciseId !== exerciseId || removed.index !== index) return null;
    const restore = () => {
      // 削除後の入力やセット追加を残すため、最新の配列に削除した1件だけを戻す。
      changeSetOrder(exerciseId, (exercise) => ({
        ...exercise,
        sets: [...exercise.sets.slice(0, index), removed.entry, ...exercise.sets.slice(index)],
      }));
      setRemoved(null);
    };
    return (
      <Stack
        direction="row"
        alignItems="center"
        sx={{ bgcolor: 'background.default', borderRadius: 2, pl: 1, mb: 0.65 }}
      >
        <Typography role="status" variant="body2" sx={{ flex: 1 }}>
          セット{removed.label}を削除
        </Typography>
        <Button onClick={restore}>元に戻す</Button>
        <IconButton aria-label="取り消しの案内を閉じる" onClick={() => setRemoved(null)}>
          <Close fontSize="small" />
        </IconButton>
      </Stack>
    );
  };
  const toggleSet = (eid: string, entry: SetEntry, completion: SetEntry | null) => {
    if (entry.done) {
      modifySet(eid, entry.id, { done: false });
      return;
    }
    if (!completion) return;
    update((s) => ({
      ...s,
      active: s.active
        ? {
            ...s.active,
            exercises: s.active.exercises.map((e) =>
              e.id === eid
                ? {
                    ...e,
                    sets: e.sets.map((x) => (x.id === entry.id ? completion : x)),
                  }
                : e,
            ),
          }
        : null,
      rest:
        s.restEnabled === false
          ? null
          : { end: Date.now() + s.restSeconds * 1000, duration: s.restSeconds },
    }));
  };
  const finish = () => {
    if (!active || setCount(active) === 0) {
      setToast('セットを1つ以上完了してください');
      return;
    }
    const pending = pendingSetCount(active);
    const record = {
      ...active,
      finishedAt: Date.now(),
      exercises: active.exercises
        .map((e) => ({ ...e, sets: e.sets.filter((set) => set.done) }))
        .filter((e) => e.sets.length),
    };
    const metrics = [
      ['経過時間', clock((record.finishedAt - record.startedAt) / 1000)],
      ['完了セット', `${setCount(record)}セット`],
      ['総重量', `${volume(record).toLocaleString('ja-JP')} kg`],
    ];
    setConfirm({
      title: 'トレーニングの終了',
      body: (
        <Stack gap={2}>
          <Typography variant="body2">完了分を履歴に保存します。</Typography>
          <Box
            component="dl"
            sx={{ m: 0, bgcolor: 'background.default', borderRadius: 2, px: 2, py: 1 }}
          >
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
          {pending > 0 && (
            <Typography
              role="alert"
              variant="body2"
              sx={{
                color: '#82420c',
                bgcolor: '#fff2df',
                p: 1.5,
                borderRadius: 2,
              }}
            >
              入力済みの{pending}セットは未完了のため保存されません。
            </Typography>
          )}
        </Stack>
      ),
      cancelLabel: '記録に戻る',
      actionLabel: '保存して終了',
      action: () => {
        update(
          (s) =>
            s.active?.id === active.id
              ? { ...s, history: [record, ...s.history], active: null, rest: null }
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
      actionLabel: '破棄する',
      body: '進行中の記録が削除されます。',
      action: () => update((s) => ({ ...s, active: null, rest: null })),
    });
  const addExercise = (exercise: Exercise) => {
    changeActive((w) => ({
      ...w,
      exercises: [...w.exercises, prefillRir(exercise, state.history, true)],
    }));
    setAddOpen(false);
  };
  return (
    <>
      <Stack
        ref={content}
        gap={2}
        // 行の移動やスイッチの更新を妨げないよう、子要素のクリック処理後に閉じる。
        onClick={(event) => {
          if (
            event.target instanceof Element &&
            !event.target.closest('.numeric, [data-adjust]') &&
            !document.activeElement?.closest('.numeric')
          )
            setFocused(null);
        }}
        onKeyDownCapture={(event) => {
          if (event.key === 'Tab' || event.key === 'Escape') setFocused(null);
        }}
      >
        <Card sx={{ px: 1.5, py: 1.25 }}>
          <Stack direction="row" alignItems="center" gap={1.5}>
            <TextField
              fullWidth
              variant="standard"
              label="トレーニング名"
              sx={{ minWidth: 0, '& input': { fontWeight: 700, fontSize: 18 } }}
              value={active.name}
              onChange={(e) => changeActive((w) => ({ ...w, name: e.target.value }))}
              inputProps={{ maxLength: 100 }}
            />
            {state.restEnabled !== false && !state.rest && (
              <IconButton
                aria-label="休憩タイマーを開始"
                title={`休憩タイマーを開始（${clock(state.restSeconds)}）`}
                sx={{ width: 44, height: 44, color: 'primary.main' }}
                onClick={() =>
                  update((s) => ({
                    ...s,
                    rest: { end: Date.now() + s.restSeconds * 1000, duration: s.restSeconds },
                  }))
                }
              >
                <TimerOutlined />
              </IconButton>
            )}
            <Button variant="contained" onClick={finish}>
              終了
            </Button>
          </Stack>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            flexWrap="wrap"
            gap={0.5}
            sx={{ mt: 1 }}
          >
            <Box className="mono" sx={{ fontWeight: 700 }}>
              <Typography variant="caption" color="text.secondary" sx={{ mr: 0.75 }}>
                経過時間
              </Typography>
              {clock((now - active.startedAt) / 1000)}
            </Box>
            <Box className="mono" sx={{ fontWeight: 700 }}>
              <Typography variant="caption" color="text.secondary" sx={{ mr: 0.75 }}>
                完了セット
              </Typography>
              {completed} / {total}
            </Box>
          </Stack>
          <LinearProgress
            aria-label="全体の進捗"
            variant="determinate"
            value={total ? (completed / total) * 100 : 0}
            sx={{ mt: 0.75, borderRadius: 4 }}
          />
        </Card>
        {state.restEnabled !== false && state.rest && (
          <Box
            ref={timer}
            data-rest-timer=""
            sx={{
              position: 'sticky',
              top: 'max(8px, env(safe-area-inset-top))',
              zIndex: 3,
              bgcolor: '#162f2b',
              color: '#fff',
              borderRadius: '16px',
              px: 1,
              py: 0.5,
              boxShadow: '0 4px 12px #162f2b22',
            }}
          >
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
              value={Math.min(100, (remain / Math.max(1, state.rest.duration)) * 100)}
              color="secondary"
              sx={{ mb: 0.5, borderRadius: 4, bgcolor: '#45645b' }}
            />
          </Box>
        )}
        {active.exercises.map((e, i) => {
          const prior = previousRecord(state.history, e.exerciseId);
          const prev = matchPreviousSets(e.sets, prior.sets);
          const done = e.sets.filter((set) => set.done).length;
          const closed = collapsed.includes(e.id);
          const next =
            done && done === e.sets.length
              ? [...active.exercises.slice(i + 1), ...active.exercises.slice(0, i)].find((item) =>
                  item.sets.some((set) => !set.done),
                )
              : undefined;
          const labels = setLabels(e.sets);
          const removeSet = (index: number) => {
            const entry = e.sets[index];
            if (closed) setCollapsed((ids) => ids.filter((id) => id !== e.id));
            setRemoved({ exerciseId: e.id, index, entry, label: labels[index] });
            changeSetOrder(e.id, (x) => ({ ...x, sets: x.sets.filter((y) => y.id !== entry.id) }));
          };
          const heading = (
            <Stack
              data-drag-heading=""
              direction="row"
              alignItems="center"
              gap={0.25}
              sx={{ mb: closed || dragging ? 0 : 1 }}
            >
              <Typography
                {...surface(i)}
                noWrap={dragging}
                sx={{
                  fontWeight: 800,
                  flex: 1,
                  overflowWrap: 'anywhere',
                  minHeight: 44,
                  display: dragging ? 'block' : 'flex',
                  lineHeight: dragging ? '44px' : undefined,
                  alignItems: 'center',
                }}
              >
                {e.name}
              </Typography>
              <Button
                aria-expanded={!closed}
                aria-label={`${e.name}を${closed ? '開く' : '折りたたむ'}`}
                sx={{ px: 0, minWidth: 48 }}
                onClick={() =>
                  setCollapsed((ids) => (closed ? ids.filter((id) => id !== e.id) : [...ids, e.id]))
                }
              >
                {done}/{e.sets.length}
                <ExpandMore
                  fontSize="small"
                  sx={{ transform: closed ? 'none' : 'rotate(180deg)' }}
                />
              </Button>
              <IconButton
                aria-label={`${e.name}のセット入力ヘルプ`}
                aria-haspopup="dialog"
                sx={{ width: 44, height: 44 }}
                onClick={() => setHelpOpen(true)}
              >
                <HelpOutline />
              </IconButton>
              <IconButton
                aria-label={`${e.name}の削除メニュー`}
                aria-haspopup="menu"
                aria-expanded={deleteMenu?.id === e.id}
                sx={{ width: 44, height: 44 }}
                onClick={(event) => setDeleteMenu({ id: e.id, anchor: event.currentTarget })}
              >
                <DeleteOutline fontSize="small" />
              </IconButton>
              {deleteMenu?.id === e.id && (
                <Menu
                  open
                  anchorEl={deleteMenu.anchor}
                  onClose={() => setDeleteMenu(null)}
                  slotProps={{ list: { 'aria-label': `${e.name}の削除` } }}
                >
                  {e.sets.map((entry, index) => (
                    <MenuItem
                      key={entry.id}
                      onClick={() => {
                        setDeleteMenu(null);
                        removeSet(index);
                      }}
                    >
                      セット{labels[index]}を削除
                    </MenuItem>
                  ))}
                  {e.sets.length > 0 && <Divider />}
                  <MenuItem
                    sx={{ color: 'error.main' }}
                    onClick={() => {
                      setDeleteMenu(null);

                      setConfirm({
                        title: '種目を削除しますか？',
                        actionLabel: '削除する',
                        body: e.name,
                        action: () =>
                          changeActive((w) => ({
                            ...w,
                            exercises: w.exercises.filter((x) => x.id !== e.id),
                          })),
                      });
                    }}
                  >
                    種目を削除
                  </MenuItem>
                </Menu>
              )}
            </Stack>
          );
          return (
            <Box key={e.id} {...slot(i)}>
              <Card sx={{ p: { xs: 1.25, sm: 2 } }}>
                {heading}
                {!closed && (
                  <>
                    {prior.note && (
                      <Box sx={{ mb: 1, bgcolor: 'action.hover', p: 1, borderRadius: 1 }}>
                        <Typography variant="caption" color="text.secondary">
                          前回メモ
                        </Typography>
                        <Typography
                          variant="body2"
                          sx={{ overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' }}
                        >
                          {prior.note}
                        </Typography>
                        {!e.note && (
                          <Button
                            size="small"
                            onClick={() =>
                              modifyExercise(e.id, (x) => ({ ...x, note: prior.note }))
                            }
                          >
                            今回のメモにコピー
                          </Button>
                        )}
                      </Box>
                    )}
                    {(e.note || editingNote === e.id) && (
                      <TextField
                        fullWidth
                        autoFocus={!e.note}
                        onFocus={() => setEditingNote(e.id)}
                        placeholder="メモ（フォーム、可動域など）"
                        value={e.note}
                        onChange={(ev) =>
                          modifyExercise(e.id, (x) => ({ ...x, note: ev.target.value }))
                        }
                        variant="standard"
                        sx={{ mb: 1.5 }}
                        inputProps={{ 'aria-label': `${e.name}のメモ` }}
                      />
                    )}
                    <Box className="setGrid" sx={{ mb: 0.5 }}>
                      {['SET', 'kg', 'Reps', 'RIR', '完了'].map((t) => (
                        <Typography key={t} sx={labelStyle}>
                          {t}
                        </Typography>
                      ))}
                    </Box>
                    {e.sets.map((s, i) => {
                      const p = prev[i];
                      const completion = s.done ? null : setForCompletion(s, p);
                      const label = labels[i];
                      const last = e.sets[i - 1];
                      const patch = currentSet === s.id && last ? copySetValues(s, last) : null;
                      const adjustKey = focused?.id === s.id ? focused.key : null;
                      const error =
                        invalid?.exerciseId === e.id && invalid.setId === s.id ? invalid : null;
                      return (
                        <Box key={s.id} data-set="" sx={{ mb: 0.65 }}>
                          {undoAt(e.id, i)}
                          {patch && (
                            <Button
                              size="small"
                              sx={{ minHeight: 44 }}
                              aria-label={`セット${label} 直前と同じ`}
                              onClick={() => modifySet(e.id, s.id, patch)}
                            >
                              直前と同じ
                            </Button>
                          )}
                          {p && !s.done && (
                            <Box className="previousRow">
                              <span>{p.warmup ? '前回W' : '前回'}</span>
                              <span style={{ textAlign: 'center' }}>{p.weight}</span>
                              <span style={{ textAlign: 'center' }}>{p.reps}</span>
                              <span style={{ textAlign: 'center' }}>{p.rir || '—'}</span>
                              <span />
                            </Box>
                          )}
                          <SwipeableSetRow
                            current={currentSet === s.id}
                            done={s.done}
                            onDelete={() => removeSet(i)}
                          >
                            <Button
                              size="small"
                              variant="text"
                              aria-label={`セット${label} ウォームアップ切替`}
                              onClick={() =>
                                modifySet(e.id, s.id, { warmup: !s.warmup, done: false })
                              }
                              sx={{
                                minWidth: 0,
                                minHeight: 36,
                                p: 0,
                                color: s.warmup ? 'warning.main' : 'text.primary',
                              }}
                            >
                              {s.warmup ? 'W' : label}
                            </Button>
                            {(['weight', 'reps', 'rir'] as const).map((key, k) => (
                              <TextField
                                key={key}
                                className="numeric"
                                value={error?.key === key ? error.value : s[key]}
                                error={
                                  error?.key === key ||
                                  (!s.done && s[key] !== '' && !validSetField[key](s[key]))
                                }
                                placeholder={key === 'rir' ? '–' : p?.[key] || '–'}
                                onChange={(ev) => {
                                  const value = ev.target.value;
                                  if (s.done && !validSet({ ...s, [key]: value })) {
                                    setInvalid({ exerciseId: e.id, setId: s.id, key, value });
                                    return;
                                  }
                                  setInvalid(null);
                                  modifySet(
                                    e.id,
                                    s.id,
                                    key === 'rir'
                                      ? { rir: value, rirPrefilled: undefined }
                                      : { [key]: value },
                                  );
                                }}
                                onFocus={() => setFocused({ id: s.id, key })}
                                onBlur={() => {
                                  if (!s.done || error?.key !== key) return;
                                  setInvalid(null);
                                  setToast('入力が無効なため、直前の値に戻しました');
                                }}
                                inputProps={{
                                  'aria-description':
                                    key === 'weight' && !s.weight && !p?.weight
                                      ? '自重は0kg'
                                      : undefined,
                                  'aria-describedby':
                                    error?.key === key ? `error-${s.id}` : undefined,
                                  inputMode: k === 0 ? 'decimal' : 'numeric',
                                  'aria-label': `${e.name} セット${label} ${['重量', '回数', 'RIR'][k]}`,
                                }}
                              />
                            ))}
                            <IconButton
                              aria-label={`セット${label}${s.done ? ' 完了解除' : ' 完了'}`}
                              disabled={!s.done && !completion}
                              onClick={() => toggleSet(e.id, s, completion)}
                              sx={{
                                bgcolor: s.done ? 'primary.main' : 'background.paper',
                                color: s.done ? 'primary.contrastText' : 'primary.main',
                                boxShadow: 'inset 0 0 0 2px currentColor',
                                '&.Mui-disabled': {
                                  bgcolor: 'grey.100',
                                  color: 'grey.400',
                                  boxShadow: 'none',
                                },
                                '&:hover': { bgcolor: s.done ? 'primary.main' : 'action.hover' },
                              }}
                            >
                              <Check fontSize="small" />
                            </IconButton>
                          </SwipeableSetRow>
                          {adjustKey && adjustKey !== 'rir' && (
                            <Stack
                              direction="row"
                              gap={0.5}
                              sx={{ mt: 0.5 }}
                              data-adjust=""
                              role="group"
                              aria-label={adjustKey === 'weight' ? '重量を調整' : '回数を調整'}
                            >
                              {(adjustKey === 'weight'
                                ? ([-5, -2.5, 2.5, 5] as const)
                                : ([-1, 1] as const)
                              ).map((step) => {
                                const value = adjustSetValue(
                                  s[adjustKey] || p?.[adjustKey] || '',
                                  step,
                                );
                                return (
                                  <Button
                                    key={step}
                                    variant="outlined"
                                    size="small"
                                    sx={{
                                      flex: 1,
                                      minWidth: 0,
                                      px: 0,
                                      minHeight: 44,
                                      whiteSpace: 'nowrap',
                                    }}
                                    disabled={
                                      value === null ||
                                      value === s[adjustKey] ||
                                      error?.key === adjustKey
                                    }
                                    onMouseDown={(event) => event.preventDefault()}
                                    onClick={() => {
                                      if (value !== null) {
                                        setInvalid(null);
                                        modifySet(e.id, s.id, { [adjustKey]: value });
                                      }
                                    }}
                                  >
                                    {step > 0 ? '+' : '−'}
                                    {Math.abs(step)}
                                    {adjustKey === 'weight' ? 'kg' : '回'}
                                  </Button>
                                );
                              })}
                            </Stack>
                          )}
                          {error && (
                            <Typography
                              id={`error-${s.id}`}
                              role="alert"
                              variant="caption"
                              color="error"
                            >
                              {correctionErrors[error.key]}
                            </Typography>
                          )}
                        </Box>
                      );
                    })}
                    {undoAt(e.id, e.sets.length)}
                    <Stack direction="row" gap={1}>
                      <Button
                        sx={{ flex: 1 }}
                        startIcon={<Add />}
                        onClick={() =>
                          changeSetOrder(e.id, (x) => ({
                            ...x,
                            sets: [
                              ...x.sets,
                              {
                                ...newSet(),
                                warmup: x.sets.at(-1)?.warmup ?? false,
                                rirPrefilled: true,
                              },
                            ],
                          }))
                        }
                      >
                        セットを追加
                      </Button>
                      {!e.note && (
                        <Button
                          aria-label={`${e.name}のメモを${editingNote === e.id ? '閉じる' : '追加'}`}
                          aria-expanded={editingNote === e.id}
                          onClick={() => setEditingNote(editingNote === e.id ? null : e.id)}
                          sx={{ minHeight: 44 }}
                        >
                          {editingNote === e.id ? '閉じる' : 'メモ'}
                        </Button>
                      )}
                    </Stack>
                    {next && (
                      <Button
                        variant="outlined"
                        fullWidth
                        onClick={() => {
                          setCollapsed((ids) => [...ids.filter((id) => id !== next.id), e.id]);
                          const target = active.exercises.indexOf(next);
                          requestAnimationFrame(() =>
                            content.current
                              ?.querySelectorAll('[data-exercise]')
                              [target]?.scrollIntoView({ block: 'start' }),
                          );
                        }}
                      >
                        次の種目へ
                      </Button>
                    )}
                  </>
                )}
              </Card>
            </Box>
          );
        })}
        <Button
          fullWidth
          variant="outlined"
          startIcon={<Add />}
          onClick={() => {
            setAddOpen(true);
          }}
        >
          種目を追加
        </Button>
        <Button fullWidth variant="contained" onClick={finish}>
          トレーニングを終了
        </Button>
        <Button color="error" size="small" sx={{ alignSelf: 'center', mt: -1 }} onClick={discard}>
          トレーニングを破棄
        </Button>
      </Stack>
      <Dialog open={helpOpen} onClose={() => setHelpOpen(false)} aria-labelledby="set-help-title">
        <DialogTitle id="set-help-title">セット入力のヘルプ</DialogTitle>
        <DialogContent>
          <Stack gap={1.5}>
            <Typography>
              SET番号をタップすると、W（ウォームアップ）に切り替わります。もう一度タップすると通常セットに戻ります。
            </Typography>
            <Typography>
              RIRには、あと何回できるかを0〜10で入力します。空欄でも記録できます。
            </Typography>
            <Typography>自重の場合は重量に0kgを入力してください。</Typography>
            <Typography>
              セット行を左にスワイプすると削除できます。種目名の横のごみ箱から削除するセットを選ぶこともできます。
            </Typography>
            {active.exercises.length > 1 && (
              <Typography>
                種目名をドラッグすると、今回のトレーニングだけ順番を変更できます。
              </Typography>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHelpOpen(false)}>閉じる</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} fullWidth>
        <DialogTitle>種目を追加</DialogTitle>
        <DialogContent>
          <ExercisePicker current={active.exercises} state={state} onAdd={addExercise} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddOpen(false)}>閉じる</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
