import React from 'react';
import { BubbleMark } from './BubbleMark';
import { BRAND_COLORS } from '../../utils/brandSvg';

/** Calm waiting state: bubble + slow dot pulse. Opacity only, no movement. */
export function WaitingReply({ label = 'Esperando respuesta', hint }) {
  return (
    <div role="status" className="flex flex-col items-center gap-2.5 py-10 text-center">
      <BubbleMark size={40} fill={BRAND_COLORS.white} stroke="#D4D8DF" strokeWidth={24} dots={BRAND_COLORS.navy} dotsMotion="slow" />
      <p className="text-sm font-semibold text-ink-muted">{label}</p>
      {hint && <p className="max-w-xs text-[13px] text-ink-subtle">{hint}</p>}
    </div>);
}
