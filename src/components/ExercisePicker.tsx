import { Button, Stack, TextField, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { type Choice, choices, searchExercises } from '../models/catalog';
import { type Exercise, newExercise, type State } from '../models/model';

export const ExercisePicker = ({
  state,
  onAdd,
  current,
  compact = false,
}: {
  state: State;
  onAdd: (exercise: Exercise) => void;
  current: Pick<Exercise, 'name' | 'exerciseId'>[];
  compact?: boolean;
}) => {
  const [query, setQuery] = useState('');
  const options = useMemo(() => choices(state, current), [state, current]);
  const matches = searchExercises(options, query);
  const text = query.trim();
  const exact = matches.filter((item) =>
    [item.name, item.english].some((alias) => alias?.toLowerCase() === text.toLowerCase()),
  );
  const add = (item?: Choice) => {
    onAdd(item ? newExercise(item.name, 3, item.exerciseId) : newExercise(text));
    setQuery('');
  };
  return (
    <>
      <Stack direction="row" gap={1} sx={{ my: 1 }}>
        <TextField
          fullWidth
          autoFocus={!compact}
          label="種目を検索・入力"
          placeholder="日本語・英語・部位で検索"
          value={query}
          onChange={(ev) => setQuery(ev.target.value)}
        />
      </Stack>
      {(!compact || text) && (
        <Stack sx={{ maxHeight: compact ? 180 : 320, overflow: 'auto' }}>
          {matches.map((item) => (
            <Button
              key={item.exerciseId}
              onClick={() => add(item)}
              sx={{
                justifyContent: 'space-between',
                textAlign: 'left',
                overflowWrap: 'anywhere',
                gap: 1,
              }}
            >
              {item.name}
              <Typography component="span" variant="caption" color="text.secondary">
                {item.detail}
              </Typography>
            </Button>
          ))}
        </Stack>
      )}
      {text && !exact.length && (
        <Button
          fullWidth
          sx={{ overflowWrap: 'anywhere' }}
          variant="outlined"
          onClick={() => add()}
        >
          「{text}」をカスタム種目として新規登録
        </Button>
      )}
    </>
  );
};
