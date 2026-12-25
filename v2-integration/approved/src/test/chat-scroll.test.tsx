import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useChatScroll } from '@/components/v2/chat-scroll';
import { JumpToLatest } from '@/components/v2/ChatParts';

const scrollCalls: Array<{ top?: number; behavior?: string }> = [];

function Harness({ count, jumpSignal = 0 }: { count: number; jumpSignal?: number }) {
  const { scroller, following, unseen, onScroll, jumpToLatest } = useChatScroll({ count, jumpSignal });
  return (
    <div>
      <div ref={scroller} onScroll={onScroll} data-testid="scroller">
        <ul>
          {Array.from({ length: count }, (_, i) => (
            <li key={i} data-message-id={`m-${i}`} tabIndex={-1}>
              mensaje {i}
            </li>
          ))}
        </ul>
      </div>
      {!following && <JumpToLatest count={unseen} onJump={jumpToLatest} />}
    </div>
  );
}

function setMetrics(el: HTMLElement, m: { scrollTop: number; scrollHeight: number; clientHeight: number }) {
  Object.defineProperty(el, 'scrollHeight', { configurable: true, value: m.scrollHeight });
  Object.defineProperty(el, 'clientHeight', { configurable: true, value: m.clientHeight });
  el.scrollTop = m.scrollTop;
}

const OPENED_AT_END = { scrollTop: 600, scrollHeight: 1000, clientHeight: 400 };

beforeEach(() => {
  scrollCalls.length = 0;
  // jsdom has no layout and no element scrollTo; both are stubbed here only.
  Object.defineProperty(HTMLElement.prototype, 'scrollTo', {
    configurable: true,
    writable: true,
    value: function (this: HTMLElement, opts: ScrollToOptions) {
      scrollCalls.push({ top: opts.top, behavior: String(opts.behavior) });
      if (typeof opts.top === 'number') this.scrollTop = opts.top;
    },
  });
});

afterEach(() => {
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollTo');
  vi.restoreAllMocks();
});

describe('smart auto-scroll', () => {
  it('opens the thread at the end', async () => {
    const { rerender } = render(<Harness count={0} />);
    setMetrics(screen.getByTestId('scroller'), OPENED_AT_END);
    rerender(<Harness count={5} />);
    await waitFor(() => expect(scrollCalls.length).toBeGreaterThan(0));
    expect(scrollCalls.at(-1)).toEqual({ top: 1000, behavior: 'auto' });
  });

  it('follows new messages when the reader is at the end', async () => {
    const { rerender } = render(<Harness count={0} />);
    setMetrics(screen.getByTestId('scroller'), OPENED_AT_END);
    rerender(<Harness count={3} />);
    scrollCalls.length = 0;
    rerender(<Harness count={4} />);
    await waitFor(() => expect(scrollCalls.length).toBe(1));
    expect(scrollCalls[0]).toEqual({ top: 1000, behavior: 'smooth' });
    expect(screen.queryByRole('button', { name: /mensajes nuevos|Bajar al final/ })).toBeNull();
  });

  it('does not displace a reader who is above, and offers a jump instead', async () => {
    const { rerender } = render(<Harness count={0} />);
    const scroller = screen.getByTestId('scroller');
    setMetrics(scroller, OPENED_AT_END);
    rerender(<Harness count={3} />);
    scrollCalls.length = 0;

    // The reader scrolls up into the history.
    setMetrics(scroller, { scrollTop: 100, scrollHeight: 1000, clientHeight: 400 });
    fireEvent.scroll(scroller);
    expect(screen.getByRole('button', { name: 'Bajar al final' })).toBeInTheDocument();

    rerender(<Harness count={5} />);
    expect(scrollCalls).toHaveLength(0);
    const jump = screen.getByRole('button', { name: '2 mensajes nuevos' });

    fireEvent.click(jump);
    expect(scrollCalls.at(-1)).toEqual({ top: 1000, behavior: 'auto' });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByText('mensaje 4').closest('li')));
  });

  it('counts a single new message in the singular', async () => {
    const { rerender } = render(<Harness count={0} />);
    const scroller = screen.getByTestId('scroller');
    setMetrics(scroller, OPENED_AT_END);
    rerender(<Harness count={2} />);
    setMetrics(scroller, { scrollTop: 100, scrollHeight: 1000, clientHeight: 400 });
    fireEvent.scroll(scroller);
    rerender(<Harness count={3} />);
    expect(screen.getByRole('button', { name: '1 mensaje nuevo' })).toBeInTheDocument();
  });

  it('jumps to the latest message after a successful send', async () => {
    const { rerender } = render(<Harness count={2} jumpSignal={0} />);
    scrollCalls.length = 0;
    rerender(<Harness count={2} jumpSignal={1} />);
    await waitFor(() => expect(scrollCalls.length).toBe(1));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByText('mensaje 1').closest('li')));
  });

  it('respects prefers-reduced-motion', async () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query.includes('reduce'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    })) as typeof window.matchMedia;
    try {
      const { rerender } = render(<Harness count={0} />);
      setMetrics(screen.getByTestId('scroller'), OPENED_AT_END);
      rerender(<Harness count={3} />);
      scrollCalls.length = 0;
      rerender(<Harness count={4} />);
      await waitFor(() => expect(scrollCalls.length).toBe(1));
      expect(scrollCalls[0]).toEqual({ top: 1000, behavior: 'auto' });
    } finally {
      window.matchMedia = original;
    }
  });
});
