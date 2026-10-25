import React from 'react';
import { motion } from 'framer-motion';
import { BUBBLE_PATH, BUBBLE_RATIO, BUBBLE_VIEWBOX, DOTS } from '../../utils/brandSvg';

/** The bubble + three dots of the master symbol, without the flame. */
export function BubbleMark({ size = 32, fill = '#FFFFFF', stroke, strokeWidth = 32, dots = '#172033', dotsMotion = 'none', className }) {
  const animated = dotsMotion === 'slow';
  return (
    <svg viewBox={BUBBLE_VIEWBOX} width={size * BUBBLE_RATIO} height={size} className={className} aria-hidden>
      <path d={BUBBLE_PATH} fill={fill} stroke={stroke} strokeWidth={stroke ? strokeWidth : undefined} strokeLinejoin="round" />
      {dots &&
      DOTS.map((d, i) =>
      <motion.ellipse
        key={d.cx}
        {...d}
        fill={dots}
        animate={animated ? { opacity: [0.35, 1, 0.35] } : undefined}
        transition={animated ? { duration: 1.4, delay: i * 0.35, repeat: Infinity, repeatDelay: 1.6, ease: 'easeInOut' } : undefined} />

      )}
    </svg>);
}
