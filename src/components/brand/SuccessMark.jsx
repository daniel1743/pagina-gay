import React from 'react';
import { Check } from 'lucide-react';
import { ChactivoSymbol } from './ChactivoSymbol';

/** Blue symbol + green confirmation. The logo itself is never recolored green. */
export function SuccessMark({ size = 24 }) {
  const badge = Math.max(10, Math.round(size * 0.5));
  return (
    <span className="relative inline-flex shrink-0" style={{ height: size }} aria-hidden>
      <ChactivoSymbol size={size} />
      <span
        className="absolute flex items-center justify-center rounded-full bg-active-dot ring-2 ring-white"
        style={{ width: badge, height: badge, right: -badge * 0.35, bottom: -badge * 0.1 }}>
        
        <Check className="text-white" strokeWidth={3.5} style={{ width: badge * 0.66, height: badge * 0.66 }} />
      </span>
    </span>);
}
