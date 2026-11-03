import { useRef, useState, type TouchEvent as ReactTouchEvent } from 'react';

/**
 * Swipe-to-reply is an accelerator, never the only path: the same action stays
 * available as a labelled button. The gesture never calls `preventDefault`, so
 * vertical scrolling is untouched, and it abandons itself as soon as the touch
 * is more vertical than horizontal.
 */
export const SWIPE_TRIGGER_PX = 56;
export const SWIPE_MAX_PX = 112;
export const SWIPE_AXIS_LOCK_PX = 8;
export const SWIPE_AXIS_RATIO = 1.4;

export type SwipeMode = 'idle' | 'horizontal' | 'vertical';

export type SwipeSnapshot = {
  mode: SwipeMode;
  /** Distance in the "inward" direction, never negative. */
  distance: number;
  /** Visual offset, already signed for the bubble side. */
  offset: number;
  armed: boolean;
};

const IDLE: SwipeSnapshot = { mode: 'idle', distance: 0, offset: 0, armed: false };

export type SwipeTracker = {
  start: (x: number, y: number) => SwipeSnapshot;
  move: (x: number, y: number) => SwipeSnapshot;
  end: () => 'triggered' | 'cancelled';
  cancel: () => SwipeSnapshot;
};

/**
 * Magic uses one horizontal affordance for both received and own messages:
 * reply is triggered by a rightward drag in either case.
 */
export function createSwipeTracker({ direction = 1, threshold = SWIPE_TRIGGER_PX }: { direction?: 1 | -1; threshold?: number } = {}): SwipeTracker {
  let origin: { x: number; y: number } | null = null;
  let mode: SwipeMode = 'idle';
  let distance = 0;

  const snapshot = (): SwipeSnapshot => ({
    mode,
    distance,
    offset: mode === 'horizontal' ? Math.min(distance, SWIPE_MAX_PX) * direction : 0,
    armed: mode === 'horizontal' && distance >= threshold,
  });

  return {
    start(x, y) {
      origin = { x, y };
      mode = 'idle';
      distance = 0;
      return snapshot();
    },
    move(x, y) {
      if (!origin) return snapshot();
      const dx = (x - origin.x) * direction;
      const dy = y - origin.y;
      if (mode === 'idle') {
        if (Math.abs(dx) < SWIPE_AXIS_LOCK_PX && Math.abs(dy) < SWIPE_AXIS_LOCK_PX) return snapshot();
        mode = Math.abs(dx) > Math.abs(dy) * SWIPE_AXIS_RATIO ? 'horizontal' : 'vertical';
      }
      if (mode === 'horizontal') distance = Math.max(0, dx);
      return snapshot();
    },
    end() {
      const triggered = mode === 'horizontal' && distance >= threshold;
      origin = null;
      mode = 'idle';
      distance = 0;
      return triggered ? 'triggered' : 'cancelled';
    },
    cancel() {
      origin = null;
      mode = 'idle';
      distance = 0;
      return snapshot();
    },
  };
}

/** Wires the tracker to touch events and exposes the signed offset to paint. */
export function useSwipeReply({
  enabled,
  direction = 1,
  onTrigger,
}: {
  enabled: boolean;
  direction?: 1 | -1;
  onTrigger: () => void;
}) {
  const tracker = useRef(createSwipeTracker({ direction }));
  const [snapshot, setSnapshot] = useState<SwipeSnapshot>(IDLE);
  const dragging = useRef(false);

  const start = (e: ReactTouchEvent) => {
    if (!enabled) return;
    const touch = e.touches[0];
    if (!touch) return;
    dragging.current = true;
    setSnapshot(tracker.current.start(touch.clientX, touch.clientY));
  };
  const move = (e: ReactTouchEvent) => {
    if (!enabled || !dragging.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    setSnapshot(tracker.current.move(touch.clientX, touch.clientY));
  };
  const end = () => {
    if (!enabled || !dragging.current) return;
    dragging.current = false;
    const outcome = tracker.current.end();
    setSnapshot(IDLE);
    if (outcome === 'triggered') onTrigger();
  };
  const cancel = () => {
    dragging.current = false;
    setSnapshot(tracker.current.cancel());
  };

  return {
    armed: snapshot.armed,
    offset: snapshot.offset,
    mode: snapshot.mode,
    dragging: dragging.current,
    onTouchStart: start,
    onTouchMove: move,
    onTouchEnd: end,
    onTouchCancel: cancel,
  };
}
