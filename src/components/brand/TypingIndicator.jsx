import React from 'react';
import { DotsLoader } from './DotsLoader';

/** Bubble + three dots (wave). Never uses the flame — conversation stays the protagonist. */
export function TypingIndicator({ name }) {
  const text = `${name ?? 'Alguien'} está escribiendo`;
  return (
    <div className="mt-3 flex items-end gap-2" role="status" aria-label={text}>
      <div className="w-8 shrink-0" />
      <div className="inline-flex h-9 items-center rounded-[20px] rounded-bl-md border border-line bg-surface px-3.5 text-navy">
        <DotsLoader size="sm" pattern="wave" />
      </div>
      {name &&
      <span className="pb-2 text-[13px] text-ink-subtle" aria-hidden>
          {text}
        </span>
      }
    </div>);
}
