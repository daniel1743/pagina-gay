import { describe, expect, it } from 'vitest';
import { applyVisualViewportSize } from '@/components/v2/chat-viewport';

describe('applyVisualViewportSize', () => {
  it('follows the visual viewport on mobile', () => {
    const el = document.createElement('div');
    applyVisualViewportSize(el, { height: 512, offsetTop: 96 }, true);
    expect(el.style.height).toBe('512px');
    expect(el.style.top).toBe('96px');
    applyVisualViewportSize(el, { height: 604, offsetTop: 0 }, true);
    expect(el.style.height).toBe('604px');
    expect(el.style.top).toBe('0px');
  });

  it('clears the inline box on desktop and when there is no visual viewport', () => {
    const el = document.createElement('div');
    applyVisualViewportSize(el, { height: 512, offsetTop: 96 }, true);
    applyVisualViewportSize(el, { height: 900, offsetTop: 0 }, false);
    expect(el.style.height).toBe('');
    expect(el.style.top).toBe('');
    applyVisualViewportSize(el, { height: 512, offsetTop: 96 }, true);
    applyVisualViewportSize(el, null, true);
    expect(el.style.height).toBe('');
    expect(el.style.top).toBe('');
  });
});
