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
const holdMs = 350;
const holdTolerance = 8;
// 表示領域の端に近いほど高速にし、タイマーやナビの上でも速度に上限を設ける。
export function edgeScrollSpeed(y: number, top: number, bottom: number) {
  const zone = Math.min(28, Math.max(0, (bottom - top) / 4));
  const distance = Math.min(y - top, bottom - y);
  if (distance >= zone || !zone) return 0;
  const speed = Math.min(600, (zone - distance) * 15);
  return y < (top + bottom) / 2 ? -speed : speed;
}

// 指を動かす前から、ドラッグ面だけで長押し選択を抑止する。
const noSelection = {
  userSelect: 'none',
  WebkitUserSelect: 'none',
  WebkitTouchCallout: 'none',
} as const;
type Pointer = { id: number; x: number; start: number; y?: number };

function target(cards: NodeListOf<Element>, y: number) {
  for (let i = 0; i < cards.length; i++) {
    if (y <= cards[i].getBoundingClientRect().bottom) return i;
  }
  return cards.length - 1;
}

export function useExerciseDrag(items: Exercise[], move: (from: number, to: number) => void) {
  const content = useRef<HTMLDivElement>(null);
  const timer = useRef<HTMLDivElement>(null);
  const positions = useRef(new Map<Element, DOMRect>());
  const rememberPositions = useCallback(() => {
    positions.current.clear();
    content.current?.querySelectorAll('[data-exercise] > *').forEach((card) => {
      positions.current.set(card, card.getBoundingClientRect());
      for (const effect of card.getAnimations()) effect.cancel();
    });
  }, []);
  const animateCards = useCallback((opening = false) => {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const [card, before] of positions.current) {
        const rect = card.getBoundingClientRect();
        card.animate(
          [
            {
              translate: `0 ${before.top - rect.top}px`,
              ...(opening
                ? { clipPath: `inset(0 0 ${Math.max(0, rect.height - before.height)}px 0)` }
                : { height: `${before.height}px` }),
            },
            {
              translate: '0 0',
              ...(opening ? { clipPath: 'inset(0)' } : { height: `${rect.height}px` }),
            },
          ],
          { duration: 180, easing: 'ease-out' },
        );
      }
    }
    positions.current.clear();
  }, []);
  const pointer = useRef<Pointer | null>(null);
  const hold = useRef<number | undefined>(undefined);
  const restore = useRef<{ scroll: number; drop?: number } | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const cancel = useCallback(() => {
    window.clearTimeout(hold.current);
    if (restore.current && pointer.current) rememberPositions();
    pointer.current = null;
    setDrag(null);
  }, [rememberPositions]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancel();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', cancel);
    return () => {
      window.clearTimeout(hold.current);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', cancel);
    };
  }, [cancel]);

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
      animateCards(true);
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
    const lifted = cards[source];
    lifted.style.setProperty('--lift', `${(pointer.current.y ?? start) - start}px`);
    animateCards();
    return () => {
      lifted.style.removeProperty('--lift');
      first.style.marginTop = '';
      last.style.marginBottom = '';
    };
  }, [source, animateCards]);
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
      if (y === undefined) {
        frame = requestAnimationFrame(animate);
        previousTime = now;
        return;
      }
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
      if (source !== undefined) {
        const lifted = cards[source] as HTMLElement;
        const rect = lifted.getBoundingClientRect();
        const center = Math.max(top + rect.height / 2, Math.min(y, bottom - rect.height / 2));
        lifted.style.setProperty('--lift', `${center - rect.top - rect.height / 2}px`);
      }
      const to = target(cards, y);
      setDrag((prev) => (prev && prev.to !== to ? { ...prev, to } : prev));
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    window.addEventListener('touchmove', preventScroll, { passive: false });
    window.addEventListener('wheel', preventScroll, { passive: false });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('touchmove', preventScroll);
      window.removeEventListener('wheel', preventScroll);
    };
  }, [dragging, source]);

  function surface(from: number) {
    if (items.length < 2) return {};
    return {
      'data-drag-surface': '',
      title: `${items[from].name}を長押しして並べ替え`,
      style: {
        touchAction: dragging ? 'none' : 'pan-y pinch-zoom',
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
        const { pointerId: id, clientX: x, clientY: start } = event;
        pointer.current = { id, x, start };
        hold.current = window.setTimeout(() => {
          const panel = content.current;
          rememberPositions();
          restore.current = {
            scroll: panel?.closest('[role="dialog"]') ? panel.scrollTop : window.scrollY,
          };
          setDrag({ from, to: from });
        }, holdMs);
      },
      onPointerMove(event: PointerEvent) {
        const p = pointer.current;
        if (p?.id !== event.pointerId) return;
        if (!dragging) {
          if (Math.hypot(event.clientX - p.x, event.clientY - p.start) > holdTolerance) cancel();
          return;
        }
        pointer.current = { ...p, y: event.clientY };
      },
      onPointerUp(event: PointerEvent) {
        const p = pointer.current;
        if (p?.id !== event.pointerId) return;
        const cards = content.current?.querySelectorAll('[data-exercise]');
        cancel();
        if (!cards?.length || !drag || p.y === undefined) return;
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

  // 外枠は当たり判定用に固定し、内側のカードだけを動かす。
  function slot(index: number) {
    const selected = drag?.from === index;
    const shift = !drag
      ? 0
      : index > drag.from && index <= drag.to
        ? -1
        : index < drag.from && index >= drag.to
          ? 1
          : 0;
    return {
      'data-exercise': '',
      'data-drag-position': selected ? drag.to + 1 : undefined,
      sx: {
        overflowAnchor: 'none',
        scrollMarginTop: 'calc(84px + env(safe-area-inset-top))',
        ...(dragging && {
          height: 52,
          flexShrink: 0,
          '& + [data-exercise]': { mt: -1 },
          '& > *': {
            height: 52,
            p: '3px 12px',
            position: 'relative',
            transform: selected ? 'translateY(var(--lift, 0px))' : `translateY(${shift * 60}px)`,
            ...(selected
              ? { transition: 'none', zIndex: 2, boxShadow: '0 8px 24px #162f2b44' }
              : {
                  '@media (prefers-reduced-motion: no-preference)': {
                    transition: 'transform 140ms ease-out',
                  },
                }),
            '& > :not([data-drag-heading])': { display: 'none' },
            '& [data-drag-heading] button': { display: 'none' },
          },
        }),
      },
    };
  }
  return { content, timer, dragging, surface, slot, cancel };
}
