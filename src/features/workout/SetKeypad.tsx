import BackspaceOutlined from '@mui/icons-material/BackspaceOutlined';
import { Box, Button, Drawer, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { adjustSetValue, type SetEntry, validSet } from '../../models/model';
import { keypadInput } from './keypadInput';

const fields = ['weight', 'reps', 'rir'] as const;
type Field = (typeof fields)[number];
const labels = { weight: '重量 kg', reps: '回数', rir: 'RIR' };
export type KeypadTarget = {
  exerciseId: string;
  name: string;
  label: string;
  entry: SetEntry;
  prior?: SetEntry;
  initial: Field;
};

export function SetKeypad({
  target,
  onClose,
  onApply,
}: {
  target: KeypadTarget;
  onClose: () => void;
  onApply: (patch: Partial<SetEntry>) => void;
}) {
  const { entry, prior, name, label, initial } = target;
  const [patch, setPatch] = useState<Partial<SetEntry>>({});
  const [field, setField] = useState<Field>(initial);
  const [replace, setReplace] = useState(true);
  const draft = { ...entry, ...patch };
  const value = draft[field];
  const fallback = (key: Field) => (key === 'rir' ? '' : prior?.[key] || '');
  const valid = validSet({
    ...draft,
    weight: draft.weight || (entry.done ? '' : '0'),
    reps: draft.reps || (entry.done ? '' : '1'),
  });
  const select = (next: Field) => {
    setField(next);
    setReplace(true);
  };
  const write = (text: string) => {
    setPatch({ ...patch, [field]: text, ...(field === 'rir' ? { rirPrefilled: undefined } : {}) });
    setReplace(false);
  };
  const steps = field === 'weight' ? ([-5, -2.5, 2.5, 5] as const) : ([-1, 1] as const);
  const index = fields.indexOf(field);
  return (
    <Drawer
      open
      anchor="bottom"
      onClose={onClose}
      PaperProps={{
        role: 'dialog',
        'aria-modal': true,
        'aria-label': 'セット入力テンキー',
        sx: { borderRadius: '20px 20px 0 0', maxHeight: '95dvh' },
      }}
    >
      <Stack
        gap={1}
        sx={{
          width: '100%',
          maxWidth: 480,
          mx: 'auto',
          p: 1.5,
          pb: 'max(12px,env(safe-area-inset-bottom))',
          '& button': { minWidth: 0, px: 0.5, minHeight: 44 },
        }}
      >
        <Stack direction="row" gap={1} alignItems="center">
          <Typography fontWeight={800} noWrap sx={{ flex: 1 }}>
            {name}
          </Typography>
          <Typography variant="caption">SET {label}</Typography>
          <Button onClick={onClose}>キャンセル</Button>
        </Stack>
        <Stack direction="row" gap={0.5}>
          {fields.map((key) => (
            <Button
              key={key}
              aria-pressed={field === key}
              variant={key === field ? 'contained' : 'outlined'}
              sx={{ flex: 1, flexDirection: 'column' }}
              onClick={() => select(key)}
            >
              <Typography variant="caption">{labels[key]}</Typography>
              <Typography
                noWrap
                sx={{
                  maxWidth: '100%',
                  fontSize: !draft[key] && fallback(key) ? 13 : 20,
                  fontWeight: 800,
                }}
              >
                {draft[key] || (fallback(key) ? `前回 ${fallback(key)}` : '–')}
              </Typography>
            </Button>
          ))}
        </Stack>
        <Stack direction="row" gap={0.5}>
          {field === 'rir'
            ? [0, 1, 2, 3, 4, 5].map((n) => (
                <Button
                  key={n}
                  variant="outlined"
                  sx={{ flex: 1 }}
                  aria-label={`RIRを${n}に設定`}
                  onClick={() => {
                    write(String(n));
                    setReplace(true);
                  }}
                >
                  {n}
                </Button>
              ))
            : steps.map((step) => {
                const next = adjustSetValue(value || fallback(field), step);
                return (
                  <Button
                    key={step}
                    sx={{ flex: 1 }}
                    variant="outlined"
                    disabled={next === null || next === value}
                    onClick={() => {
                      if (next !== null) {
                        write(next);
                        setReplace(true);
                      }
                    }}
                  >
                    {step > 0 ? '+' : '−'}
                    {Math.abs(step)}
                    {field === 'weight' ? 'kg' : '回'}
                  </Button>
                );
              })}
        </Stack>
        <Box sx={{ display: 'grid', gap: 0.5, gridTemplateColumns: 'repeat(3,1fr)' }}>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '削除'].map((key) => (
            <Button
              key={key}
              aria-label={key === '削除' ? '1文字削除' : key}
              disabled={key === '.' && field !== 'weight'}
              sx={{ fontSize: 21, bgcolor: 'action.hover' }}
              onClick={() => write(keypadInput(value, key, replace))}
            >
              {key === '削除' ? <BackspaceOutlined /> : key}
            </Button>
          ))}
        </Box>
        {!valid && (
          <Typography role="alert" variant="caption" color="error">
            重量は0以上、回数は1以上の整数、RIRは0〜10の整数か空欄にしてください。
          </Typography>
        )}
        <Stack direction="row" gap={1}>
          <Button sx={{ flex: 1 }} disabled={!index} onClick={() => select(fields[index - 1])}>
            前へ
          </Button>
          <Button sx={{ flex: 1 }} disabled={index === 2} onClick={() => select(fields[index + 1])}>
            次へ
          </Button>
          <Button
            sx={{ flex: 1.5 }}
            variant="contained"
            disabled={!valid}
            onClick={() => onApply(patch)}
          >
            反映
          </Button>
        </Stack>
      </Stack>
    </Drawer>
  );
}
