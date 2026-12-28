import { type PointerEvent, useEffect, useRef, useState } from 'react';

type Drag = { pointerId: number; from: number; to: number };

function target(panel: HTMLDivElement | null, y: number) {
  const cards = panel?.querySelectorAll('[data-exercise]') ?? [];
  if (!cards.length) return -1;
  for (let i = 0; i < cards.length; i++) {
    if (y <= cards[i].getBoundingClientRect().bottom) return i;
  }
  return cards.length - 1;
}

export function useExerciseDrag(move: (from: number, to: number) => void) {
  const content = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const pointerY = useRef<number | null>(null);

  const dragging = drag !== null;
  useEffect(() => {
    const panel = content.current;
    if (!dragging || !panel) return;
    const cards = panel.querySelectorAll('[data-exercise]');
    let frame: number;
    const scroll = () => {
      frame = requestAnimationFrame(scroll);
      const { top, bottom } = panel.getBoundingClientRect();
      const y = pointerY.current;
      if (y !== null) {
        // 種目の一覧を越えて検索欄までスクロールしない。
        if (y < top + 40 && cards[0].getBoundingClientRect().top < top) {
          panel.scrollTop -= 8;
        } else if (
          y > bottom - 40 &&
          cards[cards.length - 1].getBoundingClientRect().bottom > bottom
        ) {
          panel.scrollTop += 8;
        } else {
          return;
        }
        const to = target(panel, y);
        setDrag((prev) => (prev && prev.to !== to ? { ...prev, to } : prev));
      }
    };
    frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [dragging]);

  function handle(from: number) {
    return {
      onPointerDown(event: PointerEvent) {
        if (!event.isPrimary || event.button !== 0 || drag) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        pointerY.current = null;
        setDrag({ pointerId: event.pointerId, from, to: from });
      },
      onPointerMove(event: PointerEvent) {
        if (drag?.pointerId !== event.pointerId) return;
        pointerY.current = event.clientY;
        const to = target(content.current, event.clientY);
        if (to !== drag.to) setDrag({ ...drag, to });
      },
      onPointerUp(event: PointerEvent) {
        if (drag?.pointerId !== event.pointerId) return;
        setDrag(null);
        const to = target(content.current, event.clientY);
        if (to >= 0) move(drag.from, to);
      },
      onLostPointerCapture(event: PointerEvent) {
        if (drag?.pointerId === event.pointerId) setDrag(null);
      },
    };
  }

  return { content, drag, handle, cancel: () => setDrag(null) };
}
