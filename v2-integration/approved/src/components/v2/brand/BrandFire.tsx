import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

/** Official Chactivo fire. Never redraw, recolor or crop — always render this asset. */
export const FIRE_SRC = "/favicon-chactivo.svg";
const RATIO = 1290 / 924;

interface BrandFireProps {
  size?: number;
  motion?: 'none' | 'pulse' | 'glow';
  label?: string;
  className?: string;
}

export function BrandFire({ size = 32, motion: mode = 'none', label, className }: BrandFireProps) {
  const reduce = useReducedMotion();
  const common = {
    src: FIRE_SRC,
    width: size,
    height: Math.round(size * RATIO),
    alt: label ?? '',
    'aria-hidden': label ? undefined : true,
    draggable: false,
    className: cn('select-none object-contain', className),
    style: { width: size, height: Math.round(size * RATIO) }
  } as const;

  if (mode === 'none' || reduce) return <img {...common} />;

  if (mode === 'pulse') {
    return (
      <motion.img
        {...common}
        animate={{ scale: [1, 1.06, 1] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} />);


  }

  return (
    <motion.img
      {...common}
      animate={{
        filter: ['drop-shadow(0 0 0px rgba(23,98,240,0))', 'drop-shadow(0 0 14px rgba(23,98,240,0.55))', 'drop-shadow(0 0 0px rgba(23,98,240,0))']
      }}
      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }} />);


}