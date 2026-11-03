import React from 'react';
import { cn } from '@/lib/utils';

interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  icon?: React.ReactNode;
  count?: number;
  size?: 'sm' | 'md';
}

export function Chip({ selected, icon, count, size = 'md', className, children, type = 'button', ...rest }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border font-medium',
        'transition-[background-color,color,border-color] duration-150 ease-out',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
        size === 'sm' ? 'h-8 px-3 text-[13px]' : 'h-10 px-4 text-sm',
        selected ?
        'border-fg bg-fg text-canvas' :
        'border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg',
        className
      )}
      {...rest}>
      
      {icon && <span className="[&>svg]:h-4 [&>svg]:w-4">{icon}</span>}
      {children}
      {typeof count === 'number' && count > 0 &&
      <span className={cn('rounded-full px-1.5 text-[11px] font-bold', selected ? 'bg-canvas/20' : 'bg-surface-muted')}>{count}</span>
      }
    </button>);

}

export function Tag({ children, className }: {children: React.ReactNode;className?: string;}) {
  return (
    <span className={cn('inline-flex h-7 items-center rounded-lg bg-surface-muted px-2.5 text-[13px] font-medium text-fg-muted', className)}>
      {children}
    </span>);

}