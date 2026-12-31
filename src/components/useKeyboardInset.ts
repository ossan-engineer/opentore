import { useEffect, useLayoutEffect, useRef, useState } from 'react';

export function useKeyboardInset() {
  const manualScroll = useRef(false);
  const [{ inset, field }, setKeyboard] = useState<{ inset: number; field: Element | null }>({
    inset: 0,
    field: null,
  });
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    function sync() {
      if (!viewport) return;
      const field = document.activeElement;
      const editing = field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement;
      const lost = window.innerHeight - viewport.height;
      // ブラウザのツールバーやピンチズームだけでは切り替えない。
      const height = editing && viewport.scale === 1 && lost > 100 ? Math.ceil(lost) : 0;
      const target = editing ? field : null;
      setKeyboard((previous) =>
        previous.inset === height && previous.field === target
          ? previous
          : { inset: height, field: target },
      );
    }
    // 手動でスクロールした後は、次の入力欄に移るまで表示位置を利用者に任せる。
    const onScrollGesture = () => {
      manualScroll.current = true;
    };
    const onFocus = () => {
      manualScroll.current = false;
      sync();
    };
    document.addEventListener('touchmove', onScrollGesture, { passive: true });
    document.addEventListener('wheel', onScrollGesture, { passive: true });
    viewport.addEventListener('resize', sync);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', sync);
    return () => {
      document.removeEventListener('touchmove', onScrollGesture);
      document.removeEventListener('wheel', onScrollGesture);
      viewport.removeEventListener('resize', sync);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', sync);
    };
  }, []);
  // 画面末尾でも必要な距離をスクロールできるよう、下余白の反映後に位置を測る。
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport || !inset || !field || field.closest('[role="dialog"]')) return;
    const frame = requestAnimationFrame(() => {
      if (manualScroll.current || field !== document.activeElement) return;
      const rect = field.getBoundingClientRect();
      const adjust = field
        .closest('[data-set]')
        ?.querySelector('[data-adjust]')
        ?.getBoundingClientRect();
      const timer = document.querySelector('[data-rest-timer]')?.getBoundingClientRect();
      const top = Math.max(viewport.offsetTop, timer && timer.top < 50 ? timer.bottom : 0) + 12;
      const bottom = viewport.offsetTop + viewport.height - 12;
      const end = adjust && adjust.bottom - rect.top <= bottom - top ? adjust.bottom : rect.bottom;
      if (rect.top < top) window.scrollBy(0, rect.top - top);
      else if (end > bottom) window.scrollBy(0, end - bottom);
    });
    return () => cancelAnimationFrame(frame);
  }, [inset, field]);
  return inset;
}
