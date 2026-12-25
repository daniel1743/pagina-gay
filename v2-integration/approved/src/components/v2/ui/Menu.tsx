import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { MoreHorizontalIcon, BoxIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { IconButton } from './IconButton';

export interface MenuItem {
  label: string;
  icon?: typeof BoxIcon;
  onSelect: () => void;
  tone?: 'danger';
  disabled?: boolean;
}

interface MenuProps {
  items: Array<MenuItem | 'separator'>;
  label: string;
  align?: 'start' | 'end';
  variant?: 'ghost' | 'overlay' | 'chrome' | 'secondary';
  trigger?: (props: {onClick: () => void;'aria-expanded': boolean;}) => React.ReactNode;
  className?: string;
}

interface Position {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
  maxHeight: number;
}

const PANEL_ESTIMATE = 320;

/**
 * Dropdown menu rendered in a portal with fixed positioning, so it can never be
 * clipped by overflow containers or covered by sticky banners / headers.
 */
export function Menu({ items, label, align = 'end', variant = 'ghost', trigger, className }: MenuProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Position>({ top: 0, maxHeight: PANEL_ESTIMATE });
  const anchorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  /** Set only when closing the menu moved focus nowhere else (Escape / selection). */
  const returnFocusRef = useRef(false);

  const focusTrigger = useCallback(() => {
    const el = anchorRef.current?.querySelector<HTMLElement>('button, a[href], input, select, textarea, [tabindex]');
    (el ?? anchorRef.current)?.focus({ preventScroll: true });
  }, []);

  // Closing with Escape or by choosing an item returns focus to the trigger;
  // an outside click is a deliberate move elsewhere and leaves focus alone.
  useEffect(() => {
    if (open || !returnFocusRef.current) return;
    returnFocusRef.current = false;
    focusTrigger();
  }, [open, focusTrigger]);

  const place = useCallback(() => {
    const r = anchorRef.current?.getBoundingClientRect();
    if (!r) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const spaceBelow = vh - r.bottom - 12;
    const spaceAbove = r.top - 12;
    const flipUp = spaceBelow < Math.min(PANEL_ESTIMATE, 240) && spaceAbove > spaceBelow;
    // Clamped on both sides: an end-aligned menu near the left edge would
    // otherwise open off-screen (the trigger says where, not how much room).
    const horizontal =
      align === 'end'
        ? { right: Math.max(8, Math.min(vw - r.right, vw - 228)) }
        : { left: Math.max(8, Math.min(r.left, vw - 236)) };
    setPos(
      flipUp ?
      { bottom: vh - r.top + 6, maxHeight: spaceAbove, ...horizontal } :
      { top: r.bottom + 6, maxHeight: Math.max(160, spaceBelow), ...horizontal }
    );
  }, [align]);

  const toggle = () => {
    if (!open) place();
    setOpen((o) => !o);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (anchorRef.current?.contains(t) || panelRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { returnFocusRef.current = true; setOpen(false); }
    };
    const onReflow = () => place();
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onReflow);
    window.addEventListener('scroll', onReflow, true);
    const t = window.setTimeout(() => panelRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus({ preventScroll: true }), 20);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onReflow);
      window.removeEventListener('scroll', onReflow, true);
      window.clearTimeout(t);
    };
  }, [open, place]);

  const onKeyNav = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const nodes = Array.from(panelRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? []);
    const idx = nodes.indexOf(document.activeElement as HTMLElement);
    const next = e.key === 'ArrowDown' ? (idx + 1) % nodes.length : (idx - 1 + nodes.length) % nodes.length;
    nodes[next]?.focus();
  };

  const fromTop = pos.top !== undefined;

  return (
    <div ref={anchorRef} className={cn('relative inline-flex', className)} onClick={(e) => e.stopPropagation()}>
      {trigger ?
      trigger({ onClick: toggle, 'aria-expanded': open }) :

      <IconButton label={label} aria-haspopup="menu" aria-expanded={open} variant={variant} size="sm" icon={<MoreHorizontalIcon className="h-5 w-5" />} onClick={toggle} />
      }
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {open &&
          <motion.div
            ref={panelRef}
            role="menu"
            aria-label={label}
            onKeyDown={onKeyNav}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.96, y: fromTop ? -4 : 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12 } }}
            transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
            style={{ position: 'fixed', top: pos.top, bottom: pos.bottom, left: pos.left, right: pos.right, maxHeight: pos.maxHeight, zIndex: 55 }}
            className={cn(
              'min-w-[220px] max-w-[calc(100vw-16px)] overflow-y-auto rounded-2xl border border-line bg-surface-elevated p-1.5 shadow-e3',
              fromTop ? align === 'end' ? 'origin-top-right' : 'origin-top-left' : align === 'end' ? 'origin-bottom-right' : 'origin-bottom-left'
            )}>
            
              {items.map((item, i) =>
            item === 'separator' ?
            <div key={`sep-${i}`} className="my-1 h-px bg-line" role="separator" /> :

            <button
              key={item.label}
              role="menuitem"
              type="button"
              disabled={item.disabled}
              onClick={() => {
                returnFocusRef.current = true;
                setOpen(false);
                item.onSelect();
              }}
              className={cn(
                'flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium',
                'transition-colors duration-120 focus:outline-none disabled:opacity-40',
                item.tone === 'danger' ? 'text-danger-strong hover:bg-danger-soft focus:bg-danger-soft' : 'text-fg hover:bg-surface-muted focus:bg-surface-muted'
              )}>
              
                    {item.icon && <item.icon className="h-4 w-4 shrink-0" aria-hidden />}
                    {item.label}
                  </button>

            )}
            </motion.div>
          }
        </AnimatePresence>,
        document.body
      )}
    </div>);

}