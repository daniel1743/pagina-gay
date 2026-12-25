import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { XIcon } from 'lucide-react';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';
import { IconButton } from './IconButton';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'dialog' | 'drawer';
  hideClose?: boolean;
  closeSize?: 'sm' | 'md';
}

const sizes = { sm: 'sm:max-w-sm', md: 'sm:max-w-md', lg: 'sm:max-w-2xl' };
const EASE = [0.23, 1, 0.32, 1] as const;

/* Reference-counted scroll lock: stacked modals can never leave the body frozen. */
let lockCount = 0;
let savedOverflow = '';
function lockScroll() {
  if (lockCount === 0) {
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  lockCount += 1;
}
function unlockScroll() {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) document.body.style.overflow = savedOverflow;
}

/* While a modal is open the page behind it cannot be focused, clicked or read
   by assistive tech. Every body child that does not contain an open dialog is
   inert; the previous value of each node is restored as-is when it stops being
   inert, so stacked dialogs only ever leave the top one interactive. */
const SKIP_INERT = new Set(['SCRIPT', 'STYLE', 'LINK', 'META', 'TEMPLATE', 'NOSCRIPT']);
const openPanels = new Set<HTMLElement>();
const inertBaseline = new Map<HTMLElement, { had: boolean; value: string | null }>();

function applyInert() {
  const panels = Array.from(openPanels);
  // Only the most recently opened dialog — the one on top — stays interactive.
  const top = panels[panels.length - 1];
  const shouldBeInert = (node: HTMLElement) => top !== undefined && !node.contains(top);
  Array.from(document.body.children).forEach((child) => {
    if (!(child instanceof HTMLElement) || SKIP_INERT.has(child.tagName)) return;
    if (shouldBeInert(child)) {
      if (inertBaseline.has(child)) return;
      inertBaseline.set(child, { had: child.hasAttribute('inert'), value: child.getAttribute('inert') });
      child.setAttribute('inert', '');
      return;
    }
    const previous = inertBaseline.get(child);
    if (!previous) return;
    if (previous.had) child.setAttribute('inert', previous.value ?? '');
    else child.removeAttribute('inert');
    inertBaseline.delete(child);
  });
  // Nodes that left the document while inert keep no baseline.
  Array.from(inertBaseline.keys()).forEach((node) => { if (!node.isConnected) inertBaseline.delete(node); });
}

function inertFor(panel: HTMLElement) {
  openPanels.add(panel);
  applyInert();
}

function restoreAfter(panel: HTMLElement) {
  openPanels.delete(panel);
  applyInert();
}

export function Modal({ open, onClose, title, description, children, footer, size = 'md', variant = 'dialog', hideClose, closeSize = 'sm' }: ModalProps) {
  const isDesktop = useMediaQuery('(min-width: 640px)');
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Runs only when open changes — parent re-renders (e.g. typing) must not steal focus.
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
      if (e.key === 'Tab') {
        const panel = panelRef.current;
        if (!panel) return;
        const nodes = Array.from(panel.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex="0"]'))
          .filter((n) => n.tabIndex !== -1);
        if (!nodes.length) { e.preventDefault(); panel.focus(); return; }
        const first = nodes[0]!; const last = nodes[nodes.length - 1]!;
        const active = document.activeElement;
        // Focus outside the dialog (or on the panel itself) is pulled back in first.
        if (!active || !panel.contains(active) || active === panel) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
        if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    lockScroll();
    const panel = panelRef.current;
    if (panel) inertFor(panel);
    const t = window.setTimeout(() => {
      // Un control deshabilitado no puede recibir foco: si el primer candidato
      // lo está (p. ej. «Interés» en la vista rápida), el foco se quedaba fuera
      // del diálogo. Sólo cuentan los enfocables de verdad.
      const focusable = panelRef.current?.querySelector<HTMLElement>('input:not(:disabled), textarea:not(:disabled), select:not(:disabled), button:not([data-close]):not(:disabled)');
      (focusable ?? panelRef.current)?.focus({ preventScroll: true });
    }, 30);
    return () => {
      document.removeEventListener('keydown', onKey);
      unlockScroll();
      if (panel) restoreAfter(panel);
      window.clearTimeout(t);
      // Only a real, still-mounted element can take focus back; the background
      // must be interactive again before we focus something inside it.
      if (previous && previous.isConnected && previous !== document.body) previous.focus?.({ preventScroll: true });
    };
  }, [open]);

  const drawer = variant === 'drawer' && isDesktop;
  const initial = drawer ? { x: '100%' } : isDesktop ? { opacity: 0, y: 12, scale: 0.97 } : { y: '100%' };
  const animate = drawer ? { x: 0 } : isDesktop ? { opacity: 1, y: 0, scale: 1 } : { y: 0 };

  if (typeof document === 'undefined') return null;
  return createPortal(
    <AnimatePresence>
      {open &&
      <div className={cn('fixed inset-0 z-modal flex', drawer ? 'justify-end' : 'items-end justify-center sm:items-center sm:p-6')}>
          <motion.div
          className="absolute inset-0 bg-navy/60 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: EASE }}
          onClick={onClose}
          aria-hidden />
        
          <motion.div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          aria-describedby={description ? descriptionId : undefined}
          tabIndex={-1}
          initial={initial}
          animate={animate}
          exit={{ ...initial, transition: { duration: 0.18, ease: EASE } }}
          transition={{ duration: 0.26, ease: EASE }}
          className={cn(
            'relative flex w-full flex-col bg-surface-elevated shadow-e3 focus:outline-none',
            drawer ? 'h-full max-w-md rounded-l-3xl' : cn('max-h-[92svh] rounded-t-3xl sm:rounded-3xl', sizes[size])
          )}>
          
            {!isDesktop && <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-line-strong" aria-hidden />}
            {(title || !hideClose) &&
          <div className="flex items-start gap-3 px-5 pb-2 pt-4 sm:px-6 sm:pt-5">
                <div className="min-w-0 flex-1">
                  {title &&
              <h2 id={titleId} className="text-lg font-bold tracking-tight text-fg">
                      {title}
                    </h2>
              }
                  {description && <p id={descriptionId} className="mt-1 text-sm leading-relaxed text-fg-muted">{description}</p>}
                </div>
                {!hideClose && <IconButton data-close label="Cerrar" icon={<XIcon className="h-5 w-5" />} size={closeSize} onClick={onClose} className="-mr-1.5 -mt-1" />}
              </div>
          }
            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 sm:px-6">{children}</div>
            {footer && <div className="pb-safe flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:justify-end sm:px-6">{footer}</div>}
          </motion.div>
        </div>
      }
    </AnimatePresence>,
    document.body
  );
}
