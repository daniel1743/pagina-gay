export type VisualViewportSize = { height: number; offsetTop: number };

/**
 * Mobile: the soft keyboard resizes the visual viewport without changing
 * `dvh`, which would leave the composer behind the keyboard. The fixed thread
 * follows the visual viewport instead. Desktop clears the inline box so the
 * split pane keeps its own layout.
 */
export function applyVisualViewportSize(el: HTMLElement, vv: VisualViewportSize | null, mobile: boolean): void {
  if (!vv || !mobile) {
    el.style.height = '';
    el.style.top = '';
    return;
  }
  el.style.height = `${vv.height}px`;
  el.style.top = `${vv.offsetTop}px`;
}
