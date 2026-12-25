import React from 'react';
import { twMerge } from 'tailwind-merge';
import { ChactivoSymbol } from './ChactivoSymbol';
import { wordmarkClass } from './ChactivoLogo';

/** Full-page loading: breathing flame + sequential dots. Never combined with a generic spinner. */
export function BrandLoader({ message = 'Cargando Chactivo…', showWordmark, className }) {
  return (
    <div role="status" aria-live="polite" className={twMerge('flex flex-col items-center justify-center gap-4', className)}>
      <ChactivoSymbol size={64} motion="loading" />
      {showWordmark && <span className={twMerge(wordmarkClass, 'text-[26px] text-navy')}>Chactivo</span>}
      <p className="text-sm font-medium text-ink-muted">{message}</p>
    </div>);
}
