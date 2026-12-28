import { Box } from '@mui/material';
import { type ReactNode, type Touch, useRef, useState } from 'react';

const threshold = 88;

export const SwipeableSetRow = ({
  children,
  current,
  done,
  onDelete,
}: {
  children: ReactNode;
  current: boolean;
  done: boolean;
  onDelete: () => void;
}) => {
  const start = useRef<Touch | null>(null);
  const [distance, setDistance] = useState(0);

  function reset() {
    start.current = null;
    setDistance(0);
  }

  function measure(touch: Touch) {
    const origin = start.current;
    if (!origin || origin.identifier !== touch.identifier) return 0;
    const left = origin.clientX - touch.clientX;
    const vertical = Math.abs(origin.clientY - touch.clientY);
    // 縦スクロールや右スワイプで始まった操作は、途中で左に動いても無効にする。
    if (left < -8 || (vertical > 8 && vertical * 2 > left)) {
      start.current = null;
      return 0;
    }
    return left > 8 ? left : 0;
  }

  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: '10px',
        touchAction: 'pan-y pinch-zoom',
      }}
      onTouchStart={(event) => {
        reset();
        if (event.touches.length !== 1) return;
        if (event.target instanceof HTMLInputElement && event.target === document.activeElement)
          return;
        start.current = event.touches[0];
      }}
      onTouchMove={(event) => {
        if (event.touches.length !== 1) return reset();
        setDistance(measure(event.touches[0]));
      }}
      onTouchCancel={reset}
      onTouchEnd={(event) => {
        const remove = event.touches.length === 0 && measure(event.changedTouches[0]) >= threshold;
        reset();
        if (remove) {
          // 行が消えた位置にブラウザがタップを合成しないようにする。
          if (event.cancelable) event.preventDefault();
          onDelete();
        }
      }}
    >
      {distance > 0 && (
        <Box
          aria-hidden
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            pr: 2,
            bgcolor: distance >= threshold ? 'error.main' : 'grey.600',
            color: distance >= threshold ? 'error.contrastText' : 'common.white',
            typography: 'button',
          }}
        >
          削除
        </Box>
      )}
      <Box
        className="setGrid"
        aria-current={current ? 'step' : undefined}
        style={{ transform: distance ? `translateX(-${Math.min(distance, 120)}px)` : undefined }}
        sx={{
          bgcolor: (theme) =>
            current
              ? theme.palette.mode === 'dark'
                ? '#40582e'
                : '#e6f9bb'
              : done
                ? theme.palette.mode === 'dark'
                  ? '#273f37'
                  : '#edf2ef'
                : 'background.paper',
          borderRadius: '10px',
          py: done ? 0 : 0.35,
          boxShadow: (theme) => (current ? `inset 4px 0 ${theme.palette.primary.main}` : undefined),
        }}
      >
        {children}
      </Box>
    </Box>
  );
};
