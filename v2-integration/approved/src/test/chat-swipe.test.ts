import { describe, expect, it } from 'vitest';
import { createSwipeTracker, SWIPE_MAX_PX, SWIPE_TRIGGER_PX } from '@/components/v2/chat-swipe';

describe('swipe-to-reply tracker', () => {
  it('triggers on a deliberate horizontal swipe', () => {
    const tracker = createSwipeTracker({ direction: 1 });
    tracker.start(10, 100);
    const arm = tracker.move(10 + SWIPE_TRIGGER_PX + 16, 104);
    expect(arm.mode).toBe('horizontal');
    expect(arm.armed).toBe(true);
    expect(arm.offset).toBe(SWIPE_TRIGGER_PX + 16);
    expect(tracker.end()).toBe('triggered');
  });

  it('never blocks vertical scrolling: a mostly vertical touch abandons the gesture', () => {
    const tracker = createSwipeTracker({ direction: 1 });
    tracker.start(10, 100);
    const moved = tracker.move(20, 160);
    expect(moved.mode).toBe('vertical');
    expect(moved.offset).toBe(0);
    expect(moved.armed).toBe(false);
    expect(tracker.end()).toBe('cancelled');
  });

  it('ignores a horizontal movement below the threshold', () => {
    const tracker = createSwipeTracker({ direction: 1 });
    tracker.start(10, 100);
    const moved = tracker.move(10 + SWIPE_TRIGGER_PX - 10, 102);
    expect(moved.mode).toBe('horizontal');
    expect(moved.armed).toBe(false);
    expect(tracker.end()).toBe('cancelled');
  });

  it('cancel() drops the touch without triggering', () => {
    const tracker = createSwipeTracker({ direction: 1 });
    tracker.start(10, 100);
    expect(tracker.move(10 + SWIPE_TRIGGER_PX + 20, 100).armed).toBe(true);
    expect(tracker.cancel().offset).toBe(0);
    expect(tracker.end()).toBe('cancelled');
  });

  it('own messages reply on a left swipe and the offset is negative', () => {
    const tracker = createSwipeTracker({ direction: -1 });
    tracker.start(300, 100);
    const moved = tracker.move(300 - (SWIPE_TRIGGER_PX + 10), 103);
    expect(moved.armed).toBe(true);
    expect(moved.offset).toBe(-(SWIPE_TRIGGER_PX + 10));
    expect(tracker.end()).toBe('triggered');
  });

  it('caps how far the bubble travels', () => {
    const tracker = createSwipeTracker({ direction: 1 });
    tracker.start(0, 0);
    expect(tracker.move(400, 0).offset).toBe(SWIPE_MAX_PX);
  });
});
