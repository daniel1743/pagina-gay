import React from 'react';
import { twMerge } from 'tailwind-merge';
import { ChactivoSymbol } from './ChactivoSymbol';
import { BRAND_COLORS } from '../../utils/brandSvg';

export const wordmarkClass = 'font-extrabold leading-none tracking-[-0.035em]';

const tones = {
  default: { symbol: 'primary', text: BRAND_COLORS.navy },
  inverse: { symbol: 'inverse', text: BRAND_COLORS.white },
  dark: { symbol: 'dark', text: BRAND_COLORS.white },
  'mono-black': { symbol: 'mono-black', text: BRAND_COLORS.black },
  'mono-white': { symbol: 'mono-white', text: BRAND_COLORS.white }
};

const lockups = {
  horizontal: { symbol: 28, text: 'text-[22px]', gap: 'gap-2' },
  compact: { symbol: 24, text: 'text-[19px]', gap: 'gap-1.5' },
  symbol: { symbol: 28, text: '', gap: '' }
};

export function ChactivoLogo({ lockup = 'horizontal', tone = 'default', className }) {
  const t = tones[tone];
  const l = lockups[lockup];
  return (
    <span className={twMerge('inline-flex items-center', l.gap, className)} aria-hidden>
      <ChactivoSymbol variant={t.symbol} size={l.symbol} />
      {lockup !== 'symbol' &&
      <span className={twMerge(wordmarkClass, l.text)} style={{ color: t.text }}>
          Chactivo
        </span>
      }
    </span>);
}
export default ChactivoLogo;
