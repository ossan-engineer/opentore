import { Box, Typography } from '@mui/material';
import {
  type MouseEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { Exercise } from '../models/model';

export function moveExercise(items: Exercise[], from: number, to: number) {
  if (from === to || !items[from] || !items[to]) return items;
  const remaining = items.filter((_, index) => index !== from);
  return [...remaining.slice(0, to), items[from], ...remaining.slice(to)];
}

type Drag = { from: number; to: number };
const dragThreshold = 5;
// 表示領域の端に近いほど高速にし、タイマーやナビの上でも速度に上限を設ける。
export function edgeScrollSpeed(y: number, top: number, bottom: number) {
  const zone = Math.min(28, Math.max(0, (bottom - top) / 4));
  const distance = Math.min(y - top, bottom - y);
  if (distance >= zone || !zone) return 0;
  const speed = Math.min(600, (zone - distance) * 15);
  return y < (top + bottom) / 2 ? -speed : speed;
}

// 指を動かす前から、ドラッグ面と追従表示だけで長押し選択を抑止する。
const noSelection = {
  userSelect: 'none',
  WebkitUserSelect: 'none',
  WebkitTouchCallout: 'none',
} as const;
type Pointer = { id: number; start: number; y: number };

function target(cards: NodeListOf<Element>, y: number) {
  for (let i = 0; i < cards.length; i++) {
    if (y <= cards[i].getBoundingClientRect().bottom) return i;
  }
  return cards.length - 1;
}

export function useExerciseDrag(items: Exercise[], move: (from: number, to: number) => void) {
  const content = useRef<HTMLDivElement>(null);
  const timer = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const pointer = useRef<Pointer | null>(null);
  const restore = useRef<{ scroll: number; drop?: number } | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const cancel = useCallback(() => {
    pointer.current = null;
    setDrag(null);
  }, []);

  const dragging = drag !== null;
  const source = drag?.from;
  useLayoutEffect(() => {
    const panel = content.current;
    const origin = restore.current;
    if (!panel || !origin) return;
    const cards = panel.querySelectorAll<HTMLElement>('[data-exercise]');
    const scroller = panel.closest('[role="dialog"]') ? panel : window;
    if (source === undefined) {
      restore.current = null;
      const dropped = origin.drop === undefined ? undefined : cards[origin.drop];
      if (!dropped) scroller.scrollTo(0, origin.scroll);
      else dropped.scrollIntoView({ block: 'start' });
      return;
    }
    if (!pointer.current || !cards[source]) return;
    // 行が縮んでも、つかんだ種目の中心を押し始めた位置に合わせる。
    // 先頭・末尾付近でも必要な距離をスクロールできるよう、一時的に余白を取る。
    const first = cards[0];
    const last = cards[cards.length - 1];
    const start = pointer.current.start;
    last.style.marginBottom = `${window.innerHeight}px`;
    const rect = cards[source].getBoundingClientRect();
    const offset = rect.top + rect.height / 2 - start;
    scroller.scrollBy(0, offset);
    const gap = start - cards[source].getBoundingClientRect().top - rect.height / 2;
    if (gap > 1) first.style.marginTop = `${gap}px`;
    return () => {
      first.style.marginTop = '';
      last.style.marginBottom = '';
    };
  }, [source]);
  useEffect(() => {
    const panel = content.current;
    if (!dragging || !panel) return;
    const cards = panel.querySelectorAll('[data-exercise]');
    const nav = document.querySelector('nav');
    const inDialog = panel.closest('[role="dialog"]');
    let frame: number;
    let previousTime = performance.now();
    let fraction = 0;
    function preventScroll(event: Event) {
      if (pointer.current && event.cancelable) event.preventDefault();
    }
    function animate(now: number) {
      if (!pointer.current || !panel || !cards.length) return;
      const { y } = pointer.current;
      // 休憩タイマーと固定ナビに隠れる手前でスクロールする。
      const { top, bottom } = inDialog
        ? panel.getBoundingClientRect()
        : {
            top: timer.current?.getBoundingClientRect().bottom ?? 0,
            bottom: nav?.getBoundingClientRect().top ?? window.innerHeight,
          };
      // フレーム間隔に合わせて進み、低速時の1px未満の移動も次のフレームに繰り越す。
      const elapsed = Math.min(50, Math.max(0, now - previousTime));
      previousTime = now;
      const speed = edgeScrollSpeed(y, top, bottom);
      if (speed * fraction <= 0) fraction = 0;
      fraction += (speed * elapsed) / 1000;
      const step = Math.trunc(fraction);
      if (step) {
        fraction -= step;
        const remaining =
          step < 0
            ? top - cards[0].getBoundingClientRect().top
            : cards[cards.length - 1].getBoundingClientRect().bottom - bottom;
        if (remaining > 0) {
          (inDialog ? panel : window).scrollBy(
            0,
            Math.sign(step) * Math.min(Math.abs(step), remaining),
          );
        }
      }
      if (preview.current) {
        preview.current.style.visibility = 'visible';
        preview.current.style.top = `${Math.max(8, Math.min(y - 66, window.innerHeight - 60))}px`;
      }
      const to = target(cards, y);
      setDrag((prev) => (prev && prev.to !== to ? { ...prev, to } : prev));
      frame = requestAnimationFrame(animate);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') cancel();
    }
    frame = requestAnimationFrame(animate);
    window.addEventListener('touchmove', preventScroll, { passive: false });
    window.addEventListener('wheel', preventScroll, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', cancel);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('touchmove', preventScroll);
      window.removeEventListener('wheel', preventScroll);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', cancel);
    };
  }, [dragging, cancel]);

  function surface(from: number) {
    if (items.length < 2) return {};
    return {
      title: `${items[from].name}をドラッグして並べ替え`,
      style: {
        touchAction: 'none',
        ...noSelection,
        cursor: dragging ? 'grabbing' : 'grab',
      } as const,
      onContextMenu(event: MouseEvent) {
        event.preventDefault();
      },
      onPointerDown(event: PointerEvent) {
        if (!event.isPrimary || event.button !== 0 || pointer.current) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        pointer.current = { id: event.pointerId, start: event.clientY, y: event.clientY };
      },
      onPointerMove(event: PointerEvent) {
        const p = pointer.current;
        if (p?.id !== event.pointerId) return;
        pointer.current = { ...p, y: event.clientY };
        if (!dragging && Math.abs(event.clientY - p.start) >= dragThreshold) {
          const panel = content.current;
          restore.current = {
            scroll: panel?.closest('[role="dialog"]') ? panel.scrollTop : window.scrollY,
          };
          setDrag({ from, to: from });
        }
      },
      onPointerUp(event: PointerEvent) {
        const p = pointer.current;
        if (p?.id !== event.pointerId) return;
        const cards = content.current?.querySelectorAll('[data-exercise]');
        cancel();
        // 短いスワイプではプレビューを描画する前に指が離れることがある。
        if (!cards?.length || (!drag && Math.abs(event.clientY - p.start) < dragThreshold)) return;
        const to = target(cards, event.clientY);
        if (to !== from) {
          if (restore.current) restore.current = { ...restore.current, drop: to };
          move(from, to);
        }
      },
      onPointerCancel(event: PointerEvent) {
        if (pointer.current?.id === event.pointerId) cancel();
      },
      onLostPointerCapture(event: PointerEvent) {
        if (pointer.current?.id === event.pointerId) cancel();
      },
    };
  }

  function cardStyle(index: number) {
    const selected = drag?.from === index;
    const destination = drag?.to === index && !selected;
    return {
      // 並べ替え後にブラウザが元のカードを追って表示位置を変えないようにする。
      overflowAnchor: 'none' as const,
      ...(dragging && {
        height: 52,
        flexShrink: 0,
        p: '3px 12px',
        '& > :not([data-drag-heading])': { display: 'none' },
        '& [data-drag-heading] button': { display: 'none' },
        '& + [data-exercise]': { mt: -1 },
      }),
      opacity: selected ? 0.55 : 1,
      transform: selected ? 'scale(0.98)' : undefined,
      boxShadow: destination ? `0 ${drag.from < index ? 6 : -6}px 0 var(--drag-marker)` : undefined,
      '@media (prefers-reduced-motion: no-preference)': {
        transition: 'opacity 120ms, transform 120ms',
      },
    };
  }

  const overlay = drag && (
    <Box
      ref={preview}
      style={noSelection}
      aria-hidden="true"
      sx={{
        position: 'fixed',
        visibility: 'hidden',
        width: 'max-content',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1500,
        pointerEvents: 'none',
        bgcolor: 'secondary.main',
        color: 'secondary.contrastText',
        borderRadius: 2,
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        px: 2,
        py: 1,
        maxWidth: '90vw',
        boxShadow: '0 8px 24px #162f2b44',
      }}
    >
      <Typography noWrap fontWeight={700}>
        {items[drag.from]?.name || '種目'}
      </Typography>
      <Typography noWrap sx={{ flexShrink: 0, fontWeight: 700 }}>
        {drag.to + 1}番目
      </Typography>
    </Box>
  );
  return { content, timer, dragging, surface, cardStyle, overlay, cancel };
}
