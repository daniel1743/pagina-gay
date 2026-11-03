import { useId } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface SegmentedItem<T extends string> {
  id: T;
  label: string;
  badge?: number;
  disabled?: boolean;
}

interface SegmentedTabsProps<T extends string> {
  items: SegmentedItem<T>[];
  value: T;
  onChange: (id: T) => void;
  fullWidth?: boolean;
  ariaLabel: string;
  className?: string;
}

/**
 * A segmented FILTER, not a tab set: every consumer (Esencias, solicitudes,
 * permisos de foto) uses it to change what an existing list shows, and none
 * renders a panel it could own via `aria-controls`. It is therefore a labelled
 * group of toggle buttons — no `tablist` / `tab` roles that promise a tabpanel.
 */
export function SegmentedTabs<T extends string>({ items, value, onChange, fullWidth, ariaLabel, className }: SegmentedTabsProps<T>) {
  const groupId = useId();
  return (
    <div role="group" aria-label={ariaLabel} className={cn('inline-flex rounded-xl bg-surface-muted p-1', fullWidth && 'flex w-full', className)}>
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            disabled={item.disabled}
            aria-pressed={active}
            onClick={() => onChange(item.id)}
            className={cn(
              'relative inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 text-sm font-semibold',
              'transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
              fullWidth && 'flex-1',
              active ? 'text-fg' : 'text-fg-muted hover:text-fg'
            )}>
            
            {active &&
            <motion.span
              layoutId={`seg-${groupId}`}
              className="absolute inset-0 rounded-lg bg-surface shadow-e1"
              transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }} />

            }
            <span className="relative">{item.label}</span>
            {item.badge ?
            <span className="relative rounded-full bg-accent-strong px-1.5 text-[11px] font-bold leading-[18px] text-white">{item.badge}</span> :
            null}
          </button>);

      })}
    </div>);

}