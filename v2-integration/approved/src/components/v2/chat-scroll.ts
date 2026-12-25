import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Scroll behaviour for a message thread. It only moves the viewport when the
 * reader is already at (or near) the end, so reading history is never
 * interrupted; when the reader is above, new messages accumulate in a local
 * counter that is presented as "mensajes nuevos" — a UI nudge, never a backend
 * unread state.
 */
export const NEAR_BOTTOM_PX = 96;

export type ScrollMetrics = { scrollTop: number; scrollHeight: number; clientHeight: number };

export function distanceFromBottom({ scrollTop, scrollHeight, clientHeight }: ScrollMetrics): number {
  return Math.max(0, scrollHeight - clientHeight - scrollTop);
}

export function isNearBottom(m: ScrollMetrics, threshold = NEAR_BOTTOM_PX): boolean {
  return distanceFromBottom(m) <= threshold;
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function useChatScroll({
  count,
  newestKey = null,
  historySignal = 0,
  jumpSignal = 0,
}: {
  count: number;
  newestKey?: string | null;
  historySignal?: number;
  jumpSignal?: number;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [following, setFollowing] = useState(true);
  const [unseen, setUnseen] = useState(0);
  const lastCount = useRef(0);
  const lastNewestKey = useRef<string | null>(null);
  const lastHistorySignal = useRef(historySignal);
  const followingRef = useRef(true);
  followingRef.current = following;

  const scrollToEnd = useCallback((smooth: boolean) => {
    const el = scroller.current;
    if (!el) return;
    const behavior: ScrollBehavior = smooth && !prefersReducedMotion() ? 'smooth' : 'auto';
    if (typeof el.scrollTo === 'function') el.scrollTo({ top: el.scrollHeight, behavior });
    else el.scrollTop = el.scrollHeight;
    followingRef.current = true;
    setFollowing(true);
    setUnseen(0);
  }, []);

  /** Correction, not an animation: pins without going through scrollTo. */
  const pin = useCallback(() => {
    const el = scroller.current;
    if (!el || !followingRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, []);

  const focusNewest = useCallback(() => {
    const nodes = scroller.current?.querySelectorAll<HTMLElement>('[data-message-id]');
    const last = nodes?.[nodes.length - 1];
    last?.focus({ preventScroll: true });
  }, []);

  const jumpToLatest = useCallback(() => {
    // Jumping is instant on purpose: an animated travel would emit intermediate
    // scroll positions and make the "new messages" button flicker.
    scrollToEnd(false);
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(focusNewest);
    else focusNewest();
  }, [scrollToEnd, focusNewest]);

  // First payload of a thread opens at the end; later growth only follows when
  // the reader had not scrolled away. `newestKey` catches a new message even
  // when the fixed-size latest page keeps the same number of rows. History
  // prepends update `historySignal`, so they never move the reader or inflate
  // the new-message counter.
  useEffect(() => {
    const historyChanged = historySignal !== lastHistorySignal.current;
    const previousCount = lastCount.current;
    const previousNewestKey = lastNewestKey.current;
    const newestChanged = newestKey !== previousNewestKey;
    lastHistorySignal.current = historySignal;
    lastCount.current = count;
    lastNewestKey.current = newestKey;

    if (count === 0) {
      followingRef.current = true;
      setFollowing(true);
      setUnseen(0);
      return;
    }

    if (previousCount === 0) {
      scrollToEnd(false);
      // The composer and the safe-area settle a frame later; re-pin after it.
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(pin);
      return;
    }

    if (historyChanged && !newestChanged) return;
    const delta = Math.max(count - previousCount, newestChanged ? 1 : 0);
    if (delta === 0) return;
    if (followingRef.current) scrollToEnd(true);
    else setUnseen((n) => n + delta);
  }, [count, newestKey, historySignal, scrollToEnd, pin]);

  // Web-font swaps reflow the bubbles after the first paint, which leaves the
  // end a few pixels short. One re-pin once fonts settle fixes it.
  useEffect(() => {
    if (typeof document === 'undefined' || !document.fonts?.ready) return;
    let cancelled = false;
    document.fonts.ready
      .then(() => {
        if (cancelled) return;
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(pin);
        else pin();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pin]);

  // Composer growth, font swaps and safe-area changes resize the viewport after
  // the first paint. While the reader is at the end, the thread stays pinned.
  useEffect(() => {
    const el = scroller.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => pin());
    observer.observe(el);
    return () => observer.disconnect();
  }, [pin]);

  const lastJump = useRef(jumpSignal);
  useEffect(() => {
    if (jumpSignal === lastJump.current) return;
    lastJump.current = jumpSignal;
    jumpToLatest();
  }, [jumpSignal, jumpToLatest]);

  const onScroll = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const near = isNearBottom(el);
    followingRef.current = near;
    setFollowing(near);
    if (near) setUnseen(0);
  }, []);

  return { scroller, following, unseen, onScroll, jumpToLatest };
}
