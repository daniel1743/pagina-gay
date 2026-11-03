import type { ReactNode } from 'react';
import { UsersIcon } from 'lucide-react';
import { IconButton } from './ui/IconButton';
import { Modal } from './ui/Modal';
import { StatePanel } from './ui/StatePanel';

/**
 * Participants is a shell, not a feature: the contract has no participant read
 * and the brief forbids filling it with presence, messages or inferred people.
 * The drawer is real UI (focus trap, Escape, focus return) around an honest
 * pending state; there is no invite action because no operation exists.
 */
export function ParticipantsButton({ onClick, open, className }: { onClick: () => void; open: boolean; className?: string }) {
  return (
    <IconButton
      label="Participantes"
      icon={<UsersIcon className="h-5 w-5" />}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onClick}
      className={className}
    />
  );
}

export function ParticipantsDrawer({ open, onClose, children }: { open: boolean; onClose: () => void; children?: ReactNode }) {
  return (
    <Modal open={open} onClose={onClose} variant="drawer" title="Participantes">
      <div className="flex min-h-full flex-col items-center justify-center">
        <StatePanel
          kind="pending"
          title="La lista de personas no está disponible todavía."
          description="La disponibilidad y el rol de cada persona tampoco se muestran todavía."
        />
        {children && <div className="mt-4 w-full border-t border-line pt-4">{children}</div>}
      </div>
    </Modal>
  );
}
