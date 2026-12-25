import React, { forwardRef } from 'react';
import { cn } from '@/lib/utils';

type Variant = 'ghost' | 'secondary' | 'solid' | 'chrome' | 'overlay';

export interface IconButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label: string;
  icon: React.ReactNode;
  variant?: Variant;
  size?: 'sm' | 'md';
  badge?: number;
  active?: boolean;
}

const variants: Record<Variant, string> = {
  ghost: 'text-fg-muted hover:text-fg hover:bg-surface-muted',
  secondary: 'bg-surface text-fg border border-line hover:bg-surface-muted',
  solid: 'bg-brand text-white hover:bg-brand-strong',
  chrome: 'text-white/75 hover:text-white hover:bg-white/10',
  overlay: 'bg-navy/55 text-white backdrop-blur hover:bg-navy/75'
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
{ label, icon, variant = 'ghost', size = 'md', badge, active, className, type = 'button', ...rest },
ref)
{
  return (
    <button
      ref={ref}
      type={type}
      aria-label={badge ? `${label} (${badge} sin leer)` : label}
      title={label}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full',
        'transition-[background-color,color,transform] duration-150 ease-out active:scale-95',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
        'disabled:pointer-events-none disabled:opacity-40',
        size === 'sm' ? 'h-9 w-9' : 'h-11 w-11',
        variants[variant],
        active && 'text-brand',
        className
      )}
      {...rest}>
      
      {icon}
      {badge ?
      <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent-strong px-1 text-[10px] font-bold text-white ring-2 ring-chrome">
          {badge > 9 ? '9+' : badge}
        </span> :
      null}
    </button>);

});