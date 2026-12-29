import Add from '@mui/icons-material/Add';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import EditOutlined from '@mui/icons-material/EditOutlined';
import HelpOutline from '@mui/icons-material/HelpOutline';
import PlayArrow from '@mui/icons-material/PlayArrow';
import {
  Box,
  Button,
  Card,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { ExercisePicker } from '../../components/ExercisePicker';
import { moveExercise, useExerciseDrag } from '../../components/useExerciseDrag';
import { newSet, type Routine, type State, uid } from '../../models/model';
import type { Confirmation, UpdateState } from '../types';

const setCounts = Array.from({ length: 12 }, (_, index) => index + 1);
const RoutineEditor = ({
  state,
  routine,
  onClose,
  onSave,
}: {
  state: State;
  routine: Routine;
  onClose: () => void;
  onSave: (r: Routine) => void;
}) => {
  const [helpOpen, setHelpOpen] = useState(false);
  const [draft, setDraft] = useState(routine);
  function move(from: number, to: number) {
    setDraft((r) => ({ ...r, exercises: moveExercise(r.exercises, from, to) }));
  }
  const { content, dragging, surface, slot, cancel } = useExerciseDrag(draft.exercises, move);
  return (
    <Dialog
      open
      onClose={dragging ? cancel : onClose}
      fullWidth
      maxWidth="sm"
      sx={{ '& .MuiDialog-paper': { mx: 1.5, width: 'calc(100% - 24px)' } }}
    >
      <Stack direction="row" alignItems="center" sx={{ pr: 1.5 }}>
        <DialogTitle sx={{ flex: 1, pr: 0 }}>ルーティンを編集</DialogTitle>
        {draft.exercises.length > 1 && (
          <IconButton
            aria-label="種目の並べ替えヘルプ"
            aria-expanded={helpOpen}
            onClick={() => setHelpOpen((open) => !open)}
            sx={{ width: 44, height: 44 }}
          >
            <HelpOutline />
          </IconButton>
        )}
      </Stack>
      {helpOpen && draft.exercises.length > 1 && (
        <Typography variant="body2" color="text.secondary" sx={{ px: 2, pb: 1 }}>
          カードの余白を長押しし、浮いてからドラッグするか、「順番」で移動先を選んでください。
        </Typography>
      )}
      <DialogContent ref={content} sx={{ px: 2, userSelect: dragging ? 'none' : undefined }}>
        <Stack gap={2} sx={{ pt: 1 }}>
          <TextField
            label="ルーティン名"
            value={draft.name}
            onChange={(e) => setDraft((r) => ({ ...r, name: e.target.value }))}
            fullWidth
          />
          {draft.exercises.map((e, i) => (
            <Box key={e.id} {...slot(i)}>
              <Card sx={{ p: 1.5, position: 'relative' }}>
                {draft.exercises.length > 1 && (
                  <Box
                    data-drag-heading=""
                    {...surface(i)}
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      px: 1.5,
                    }}
                  >
                    {dragging && (
                      <Typography noWrap fontWeight={800}>
                        {e.name || '種目'}
                      </Typography>
                    )}
                  </Box>
                )}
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
                      setDraft((r) => ({
                        ...r,
                        exercises: r.exercises.filter((x) => x.id !== e.id),
                      }))
                    }
                  >
                    <DeleteOutline />
                  </IconButton>
                </Stack>
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  sx={{ mt: draft.exercises.length > 1 ? 4 : 2, flexWrap: 'wrap', gap: 1 }}
                >
                  <TextField
                    select
                    label="順番"
                    value={i}
                    sx={{ minWidth: 82 }}
                    SelectProps={{ SelectDisplayProps: { 'aria-label': `${e.name}の順番` } }}
                    onChange={(ev) => move(i, Number(ev.target.value))}
                  >
                    {draft.exercises.map((item, index) => (
                      <MenuItem key={item.id} value={index}>
                        {index + 1}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    select
                    value={e.sets.length}
                    label="セット数"
                    sx={{ minWidth: 90 }}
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
            </Box>
          ))}
          <ExercisePicker
            current={draft.exercises}
            compact
            state={state}
            onAdd={(exercise) => setDraft((r) => ({ ...r, exercises: [...r.exercises, exercise] }))}
          />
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
};

export const RoutinesScreen = ({
  state,
  begin,
  update,
  setConfirm,
  setToast,
}: {
  state: State;
  begin: (routine?: Routine) => void;
  update: UpdateState;
  setConfirm: (confirmation: Confirmation) => void;
  setToast: (message: string) => void;
}) => {
  const [editing, setEditing] = useState<Routine | null>(null);
  return (
    <>
      {' '}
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
                    actionLabel: '削除する',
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
                    {e.sets.length}セット
                  </Typography>
                </Stack>
              ))}
            </Stack>
            <Button fullWidth variant="outlined" startIcon={<PlayArrow />} onClick={() => begin(r)}>
              開始
            </Button>
          </Card>
        ))}
      </Stack>
      {editing && (
        <RoutineEditor
          state={state}
          routine={editing}
          onClose={() => setEditing(null)}
          onSave={(r) => {
            update(
              (s) => ({
                ...s,
                routines: s.routines.some((x) => x.id === r.id)
                  ? s.routines.map((x) => (x.id === r.id ? r : x))
                  : [...s.routines, r],
              }),
              () => setToast('ルーティンを保存しました'),
            );
            setEditing(null);
          }}
        />
      )}
    </>
  );
};
