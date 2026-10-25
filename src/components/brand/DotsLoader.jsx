import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { twMerge } from 'tailwind-merge';

const dims = { xs: 'h-1 w-1', sm: 'h-1.5 w-1.5', md: 'h-2 w-2' };
const gaps = { xs: 'gap-[3px]', sm: 'gap-1', md: 'gap-1.5' };

/** Micro loader derived from the three dots of the symbol. Inherits currentColor. */
export function DotsLoader({ size = 'sm', pattern = 'pulse', label, className }) {
  const reduce = useReducedMotion();
  const wave = pattern === 'wave' && !reduce;
  const duration = pattern === 'wave' ? 0.9 : 0.8;

  return (
    <span
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={twMerge('inline-flex items-center', gaps[size], className)}>
      
      {[0, 1, 2].map((i) =>
      <motion.span
        key={i}
        className={twMerge('block rounded-full bg-current', dims[size])}
        animate={wave ? { y: [0, -3, 0], opacity: [0.45, 1, 0.45] } : { opacity: [0.3, 1, 0.3] }}
        transition={{ duration, delay: i * 0.15, repeat: Infinity, repeatDelay: pattern === 'wave' ? 0.45 : 0.5, ease: 'easeInOut' }} />

      )}
    </span>);
}
