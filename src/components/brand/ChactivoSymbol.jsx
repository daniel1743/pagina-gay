import React, { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { BUBBLE_PATH, DOTS, FLAME_PATH, SYMBOL_BOX, SYMBOL_PALETTES, SYMBOL_RATIO, SYMBOL_VIEWBOX } from '../../utils/brandSvg';

const ease = [0.45, 0, 0.55, 1];

export function ChactivoSymbol({ variant = 'primary', size = 32, motion: mode = 'none', title, hideDots, className }) {
  const id = useId().replace(/:/g, '');
  const reduce = useReducedMotion();
  const p = SYMBOL_PALETTES[variant];
  const { x, y, w, h } = SYMBOL_BOX;

  // Flame: slow breathing (loading) or soft pulse (connecting). Disabled with reduced motion.
  const flameScale = !reduce && mode === 'loading' ? [1, 1.025, 1] : !reduce && mode === 'connecting' ? [1, 1.018, 1] : null;
  // Dots: sequential opacity pulse. With reduced motion, loading keeps opacity-only; connecting becomes static.
  const dotsActive = mode === 'loading' || (mode === 'connecting' && !reduce);
  const dotDuration = mode === 'connecting' ? 1.1 : 0.8;
  const dotStagger = mode === 'connecting' ? 0.3 : 0.2;
  const reconnecting = mode === 'reconnecting' && !reduce;

  return (
    <motion.svg
      viewBox={SYMBOL_VIEWBOX}
      width={size * SYMBOL_RATIO}
      height={size}
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      animate={reconnecting ? { opacity: [0.5, 1, 0.5] } : undefined}
      transition={reconnecting ? { duration: 2.4, repeat: Infinity, ease } : undefined}>
      
      <defs>
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x={x} y={y} width={w} height={h}>
          <rect x={x} y={y} width={w} height={h} fill="#fff" />
          <path d={BUBBLE_PATH} fill="#000" />
        </mask>
        <clipPath id={`${id}c`}>
          <path d={FLAME_PATH} />
        </clipPath>
      </defs>
      <motion.g
        style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
        animate={flameScale ? { scale: flameScale } : undefined}
        transition={flameScale ? { duration: mode === 'loading' ? 2.4 : 1.8, repeat: Infinity, ease } : undefined}>
        
        <path d={FLAME_PATH} fill={p.flame} mask={`url(#${id}m)`} />
        {p.bubble && <path d={BUBBLE_PATH} fill={p.bubble} clipPath={`url(#${id}c)`} />}
      </motion.g>
      {!hideDots &&
      DOTS.map((d, i) =>
      <motion.ellipse
        key={d.cx}
        cx={d.cx}
        cy={d.cy}
        rx={d.rx}
        ry={d.ry}
        fill={p.dots}
        animate={dotsActive ? { opacity: [0.3, 1, 0.3] } : undefined}
        transition={dotsActive ? { duration: dotDuration, delay: i * dotStagger, repeat: Infinity, repeatDelay: dotDuration, ease } : undefined} />

      )}
    </motion.svg>);
}
