import React from 'react';
import { twMerge } from 'tailwind-merge';
import { ChactivoSymbol } from './ChactivoSymbol';
import { BubbleMark } from './BubbleMark';
import { AVATAR_STYLES } from '../../utils/brandSvg';

/** Neutral system avatars. No gender, age or face — clearly distinct from a real photo. Fills its parent. */
export function BrandAvatar({ kind, label, className }) {
  const s = AVATAR_STYLES[kind];
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={twMerge('flex h-full w-full items-center justify-center overflow-hidden rounded-full', className)}
      style={{ background: s.bg, boxShadow: s.border ? `inset 0 0 0 1px ${s.border}` : undefined }}>
      
      {s.content === 'symbol' ?
      <ChactivoSymbol variant={s.symbolVariant} className="h-[58%]" /> :

      <BubbleMark className="ml-[3%] mt-[4%] h-[50%]" fill={s.bubbleFill} stroke={s.bubbleStroke} strokeWidth={48} dots={s.dots ?? null} />
      }
    </span>);
}
