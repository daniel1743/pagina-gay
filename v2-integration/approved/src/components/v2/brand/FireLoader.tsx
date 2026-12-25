import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { BrandFire } from './BrandFire';

interface FireLoaderProps {
  label?: string;
  progress?: number;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'auto' | 'light';
  className?: string;
}

const dims = { sm: { box: 40, fire: 14, stroke: 3 }, md: { box: 64, fire: 22, stroke: 3.5 }, lg: { box: 96, fire: 34, stroke: 4 } };

/** Official fire inside a progress ring. Indeterminate = rotating arc (the ring rotates, never the fire). */
export function FireLoader({ label, progress, size = 'md', tone = 'auto', className }: FireLoaderProps) {
  const reduce = useReducedMotion();
  const { box, fire, stroke } = dims[size];
  const r = (box - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const determinate = typeof progress === 'number';
  const offset = determinate ? circ * (1 - Math.min(100, Math.max(0, progress)) / 100) : circ * 0.72;

  return (
    <div role="status" aria-live="polite" className={cn('inline-flex flex-col items-center gap-3', className)}>
      <div className="relative" style={{ width: box, height: box }}>
        <motion.svg
          width={box}
          height={box}
          viewBox={`0 0 ${box} ${box}`}
          className="absolute inset-0 -rotate-90"
          animate={!determinate && !reduce ? { rotate: [-90, 270] } : undefined}
          transition={!determinate ? { duration: 1.1, repeat: Infinity, ease: 'linear' } : undefined}>
          
          <circle cx={box / 2} cy={box / 2} r={r} fill="none" strokeWidth={stroke} className={tone === 'light' ? 'stroke-white/15' : 'stroke-line'} />
          <circle
            cx={box / 2}
            cy={box / 2}
            r={r}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            className="stroke-brand transition-[stroke-dashoffset] duration-200 ease-out" />
          
        </motion.svg>
        <span className="absolute inset-0 flex items-center justify-center">
          <BrandFire size={fire} motion={determinate ? 'none' : 'pulse'} />
        </span>
      </div>
      {label &&
      <span className={cn('text-sm font-medium', tone === 'light' ? 'text-white/80' : 'text-fg-muted')}>
          {label}
          {determinate && <span className="ml-1 tabular-nums">{Math.round(progress)}%</span>}
        </span>
      }
    </div>);

}