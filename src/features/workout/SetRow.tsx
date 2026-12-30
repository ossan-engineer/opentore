import Check from '@mui/icons-material/Check';
import { Box, Button, IconButton, Stack, TextField, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import {
  adjustSetValue,
  copySetValues,
  type SetEntry,
  type SetField,
  setFieldPatch,
  setForCompletion,
  validSetField,
} from '../../models/model';
import { SwipeableSetRow } from './SwipeableSetRow';

const fields = {
  weight: {
    label: '重量',
    heading: 'kg',
    inputMode: 'decimal',
    error: '重量は0以上で入力してください（自重は0kg）',
  },
  reps: {
    label: '回数',
    heading: 'Reps',
    inputMode: 'numeric',
    error: '回数は1以上の整数で入力してください',
  },
  rir: {
    label: 'RIR',
    heading: 'RIR',
    inputMode: 'numeric',
    error: 'RIR は0〜10の整数または空欄にしてください',
  },
} as const satisfies Record<SetField, unknown>;

const fieldKeys = Object.keys(fields) as SetField[];
export const setHeadings = ['SET', ...fieldKeys.map((key) => fields[key].heading), '完了'];

export type CorrectionError = { key: SetField; value: string };

type SetRowProps = {
  exerciseName: string;
  entry: SetEntry;
  label: string;
  previous?: SetEntry;
  last?: SetEntry;
  current: boolean;
  adjustKey: SetField | null;
  error: CorrectionError | null;
  undo: ReactNode;
  onFocus: (key: SetField) => void;
  onError: (error: CorrectionError | null) => void;
  onChange: (patch: Partial<SetEntry>) => void;
  onDelete: () => void;
  setToast: (message: string) => void;
};

export const SetRow = ({
  exerciseName,
  entry,
  label,
  previous,
  last,
  current,
  adjustKey,
  error,
  undo,
  onFocus,
  onError,
  onChange,
  onDelete,
  setToast,
}: SetRowProps) => {
  const completion = entry.done ? null : setForCompletion(entry, previous);
  const patch = current && last ? copySetValues(entry, last) : null;
  return (
    <Box data-set="" sx={{ mb: 0.65 }}>
      {undo}
      {patch && (
        <Button
          size="small"
          sx={{ minHeight: 44 }}
          aria-label={`セット${label} 直前と同じ`}
          onClick={() => onChange(patch)}
        >
          直前と同じ
        </Button>
      )}
      {previous && !entry.done && (
        <Box className="previousRow">
          <span>{previous.warmup ? '前回W' : '前回'}</span>
          <span style={{ textAlign: 'center' }}>{previous.weight}</span>
          <span style={{ textAlign: 'center' }}>{previous.reps}</span>
          <span style={{ textAlign: 'center' }}>{previous.rir || '—'}</span>
          <span />
        </Box>
      )}
      <SwipeableSetRow current={current} done={entry.done} onDelete={onDelete}>
        <Button
          size="small"
          variant="text"
          aria-label={`セット${label} ウォームアップ切替`}
          onClick={() => onChange({ warmup: !entry.warmup, done: false })}
          sx={{
            minWidth: 0,
            minHeight: 36,
            p: 0,
            color: entry.warmup ? 'warning.main' : 'text.primary',
          }}
        >
          {entry.warmup ? 'W' : label}
        </Button>
        {fieldKeys.map((key) => (
          <TextField
            key={key}
            className="numeric"
            value={error?.key === key ? error.value : entry[key]}
            error={
              error?.key === key ||
              (!entry.done && entry[key] !== '' && !validSetField[key](entry[key]))
            }
            placeholder={key === 'rir' ? '–' : previous?.[key] || '–'}
            onChange={(ev) => {
              const value = ev.target.value;
              const patch = setFieldPatch(entry, key, value);
              if (!patch) {
                onError({ key, value });
                return;
              }
              onError(null);
              onChange(patch);
            }}
            onFocus={() => onFocus(key)}
            onBlur={() => {
              if (!entry.done || error?.key !== key) return;
              onError(null);
              setToast('入力が無効なため、直前の値に戻しました');
            }}
            inputProps={{
              'aria-description':
                key === 'weight' && !entry.weight && !previous?.weight ? '自重は0kg' : undefined,
              'aria-describedby': error?.key === key ? `error-${entry.id}` : undefined,
              inputMode: fields[key].inputMode,
              'aria-label': `${exerciseName} セット${label} ${fields[key].label}`,
            }}
          />
        ))}
        <IconButton
          aria-label={`セット${label}${entry.done ? ' 完了解除' : ' 完了'}`}
          disabled={!entry.done && !completion}
          onClick={() => {
            if (entry.done) onChange({ done: false });
            else if (completion) onChange(completion);
          }}
          sx={{
            bgcolor: entry.done ? 'primary.main' : 'background.paper',
            color: entry.done ? 'primary.contrastText' : 'primary.main',
            boxShadow: 'inset 0 0 0 2px currentColor',
            '&.Mui-disabled': {
              bgcolor: 'grey.100',
              color: 'grey.400',
              boxShadow: 'none',
            },
            '&:hover': { bgcolor: entry.done ? 'primary.main' : 'action.hover' },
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
          {(adjustKey === 'weight' ? ([-5, -2.5, 2.5, 5] as const) : ([-1, 1] as const)).map(
            (step) => {
              const value = adjustSetValue(entry[adjustKey] || previous?.[adjustKey] || '', step);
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
                    value === null || value === entry[adjustKey] || error?.key === adjustKey
                  }
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    if (value !== null) {
                      onError(null);
                      onChange({ [adjustKey]: value });
                    }
                  }}
                >
                  {step > 0 ? '+' : '−'}
                  {Math.abs(step)}
                  {adjustKey === 'weight' ? 'kg' : '回'}
                </Button>
              );
            },
          )}
        </Stack>
      )}
      {error && (
        <Typography id={`error-${entry.id}`} role="alert" variant="caption" color="error">
          {fields[error.key].error}
        </Typography>
      )}
    </Box>
  );
};
