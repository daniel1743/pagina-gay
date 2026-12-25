import type { ReactNode } from 'react';
import { UsersIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Modal } from './ui/Modal';

export function ParticipantsButton({ onClick, open, className }: { onClick: () => void; open: boolean; className?: string }) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onClick}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface-muted/70 px-3 text-xs font-semibold text-fg transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
        className,
      )}
    >
      <UsersIcon className="h-4 w-4 text-brand" aria-hidden />
      <span>Personas</span>
    </button>
  );
}

export function ParticipantsDrawer({ open, onClose, children }: { open: boolean; onClose: () => void; children?: ReactNode }) {
  return (
    <Modal open={open} onClose={onClose} variant="drawer" title="Personas en la sala">
      <div className="flex h-[70dvh] flex-col overflow-hidden">
        {children}
      </div>
    </Modal>
  );
}
