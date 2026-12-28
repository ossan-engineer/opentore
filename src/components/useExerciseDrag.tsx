import { Box, Typography } from '@mui/material';
import {
  type MouseEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { Exercise } from '../models/model';

export function moveExercise(items: Exercise[], from: number, to: number) {
  if (from === to || !items[from] || !items[to]) return items;
  const result = [...items];
  const [item] = result.splice(from, 1);
  result.splice(to, 0, item);
  return result;
}

type Drag = { from: number; to: number };
const dragThreshold = 5;
const edgeDistance = 16;
const edgeDelay = 450;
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
  const [drag, setDrag] = useState<Drag | null>(null);
  const cancel = useCallback(() => {
    pointer.current = null;
    setDrag(null);
  }, []);

  const dragging = drag !== null;
  useEffect(() => {
    const panel = content.current;
    if (!dragging || !panel) return;
    const cards = panel.querySelectorAll('[data-exercise]');
    const nav = document.querySelector('nav');
    const inDialog = panel.closest('[role="dialog"]');
    let frame: number;
    let edge: { direction: number; y: number; since: number } | undefined;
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
      // 端を通過しただけでは動かさず、指を止めたときだけ画面外へ進む。
      const direction = y <= top + edgeDistance ? -1 : y >= bottom - edgeDistance ? 1 : 0;
      if (!direction) {
        edge = undefined;
      } else if (edge?.direction !== direction || Math.abs(edge.y - y) >= dragThreshold) {
        edge = { direction, y, since: now };
      } else if (now - edge.since >= edgeDelay) {
        const remaining =
          direction < 0
            ? top - cards[0].getBoundingClientRect().top
            : cards[cards.length - 1].getBoundingClientRect().bottom - bottom;
        if (remaining > 0)
          (inDialog ? panel : window).scrollBy(0, direction * Math.min(6, remaining));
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
        p.y = event.clientY;
        if (!dragging && Math.abs(p.y - p.start) >= dragThreshold) setDrag({ from, to: from });
      },
      onPointerUp(event: PointerEvent) {
        const p = pointer.current;
        if (p?.id !== event.pointerId) return;
        const cards = content.current?.querySelectorAll('[data-exercise]');
        cancel();
        // 短いスワイプではプレビューを描画する前に指が離れることがある。
        if (!cards?.length || (!drag && Math.abs(event.clientY - p.start) < dragThreshold)) return;
        const to = target(cards, event.clientY);
        if (to !== from) move(from, to);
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
      opacity: selected ? 0.45 : 1,
      transform: selected ? 'scale(0.98)' : undefined,
      boxShadow: destination ? `0 ${drag.from < index ? 6 : -6}px 0 #214f44` : undefined,
      '@media (prefers-reduced-motion: no-preference)': {
        transition: 'opacity 120ms, transform 120ms, box-shadow 120ms',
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
        bgcolor: 'primary.main',
        color: 'white',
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
      <Typography noWrap sx={{ flexShrink: 0, color: 'secondary.main', fontWeight: 700 }}>
        {drag.to + 1}番目
      </Typography>
    </Box>
  );
  return { content, timer, dragging, surface, cardStyle, overlay, cancel };
}
