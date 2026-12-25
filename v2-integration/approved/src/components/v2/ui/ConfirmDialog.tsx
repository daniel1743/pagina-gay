import React, { useEffect, useState } from 'react';
import { AlertTriangleIcon } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: React.ReactNode;
  confirmLabel: string;
  workingLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => Promise<void> | void;
}

export function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  children,
  confirmLabel,
  workingLabel,
  cancelLabel = 'Cancelar',
  tone = 'danger',
  onConfirm
}: ConfirmDialogProps) {
  const [state, setState] = useState<'idle' | 'working' | 'failed'>('idle');

  useEffect(() => {
    if (open) setState('idle');
  }, [open]);

  const handleConfirm = async () => {
    setState('working');
    try {
      await onConfirm();
      onClose();
    } catch {
      setState('failed');
    }
  };

  return (
    <Modal
      open={open}
      onClose={state === 'working' ? () => undefined : onClose}
      title={title}
      description={description}
      size="sm"
      footer={
      <>
          <Button variant="secondary" onClick={onClose} disabled={state === 'working'}>
            {cancelLabel}
          </Button>
          <Button variant={tone === 'danger' ? 'danger' : 'primary'} loading={state === 'working'} onClick={handleConfirm}>
            {state === 'working' ? workingLabel ?? confirmLabel : state === 'failed' ? 'Reintentar' : confirmLabel}
          </Button>
        </>
      }>
      
      {children}
      {state === 'failed' &&
      <p role="alert" className="mt-3 flex items-center gap-2 rounded-xl bg-danger-soft px-3 py-2.5 text-sm text-danger-strong">
          <AlertTriangleIcon className="h-4 w-4 shrink-0" aria-hidden />
          No pudimos completar la acción. Revisa tu conexión e inténtalo otra vez.
        </p>
      }
    </Modal>);

}