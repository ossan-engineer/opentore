import { Box, type BoxProps, CircularProgress } from '@mui/material';
import { type ReactNode, useEffect, useRef, useState } from 'react';

const threshold = 96;

export const PullToRefresh = ({
  children,
  sx,
  onRefresh,
}: {
  children: ReactNode;
  sx: BoxProps['sx'];
  onRefresh?: () => Promise<void>;
}) => {
  const container = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const element = container.current;
    if (!element || refreshing || !onRefresh) return;
    let start: Touch | undefined;
    let pull = 0;
    function reset() {
      start = undefined;
      pull = 0;
      setDistance(0);
    }
    function begin(event: TouchEvent) {
      reset();
      if (window.scrollY > 0 || event.touches.length !== 1) return;
      if (
        !(event.target instanceof Element) ||
        event.target.closest(
          'input, textarea, select, [contenteditable], [draggable=true], [data-drag-surface]',
        ) ||
        getComputedStyle(event.target).touchAction === 'none'
      )
        return;
      start = event.touches[0];
    }
    function move(event: TouchEvent) {
      if (!start) return;
      if (event.touches.length !== 1 || window.scrollY > 0 || !event.cancelable) return reset();
      const touch = event.touches[0];
      const dy = touch.clientY - start.clientY;
      if (dy <= Math.abs(touch.clientX - start.clientX)) return reset();
      event.preventDefault();
      pull = dy;
      setDistance(dy);
    }
    function finish() {
      const ready = pull >= threshold;
      reset();
      if (ready && onRefresh) {
        setRefreshing(true);
        void onRefresh().finally(() => setRefreshing(false));
      }
    }
    element.addEventListener('touchstart', begin);
    element.addEventListener('touchmove', move, { passive: false });
    element.addEventListener('touchcancel', reset);
    element.addEventListener('touchend', finish);
    return () => {
      element.removeEventListener('touchstart', begin);
      element.removeEventListener('touchmove', move);
      element.removeEventListener('touchcancel', reset);
      element.removeEventListener('touchend', finish);
    };
  }, [onRefresh, refreshing]);

  return (
    <Box ref={container} sx={sx}>
      {(distance > 0 || refreshing) && (
        <Box
          role="status"
          sx={{
            position: 'fixed',
            top: 'max(12px, env(safe-area-inset-top))',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 'appBar',
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            bgcolor: 'background.paper',
            borderRadius: 6,
            boxShadow: 3,
            px: 2,
            py: 1,
            typography: 'body2',
            whiteSpace: 'nowrap',
          }}
        >
          <CircularProgress
            size={20}
            variant={refreshing ? 'indeterminate' : 'determinate'}
            value={Math.min(100, (distance / threshold) * 100)}
          />
          {refreshing ? '更新中…' : distance >= threshold ? '離して更新' : '下に引いて更新'}
        </Box>
      )}
      {children}
    </Box>
  );
};
