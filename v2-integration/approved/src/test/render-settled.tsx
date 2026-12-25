import type { ReactElement } from 'react';
import { act, render } from '@testing-library/react';

/** Await the actual async bootstrap; do not intercept or mute React diagnostics. */
export async function renderSettled(element: ReactElement) {
  let view: ReturnType<typeof render> | undefined;
  await act(async () => { view = render(element); });
  if (!view) throw new Error('Render did not complete');
  return view;
}