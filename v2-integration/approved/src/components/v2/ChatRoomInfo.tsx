import { useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronDownIcon, InfoIcon, XIcon } from 'lucide-react';
import type { RoomVM } from '@/contracts/models';
import { cn } from '@/lib/utils';
import { RoomMark } from './chat-room-mark';

/** Same published state as /legal/normas; room-specific rules are absent from RoomVM. */
function CommunityNorms() {
  return <>
    <p>La versión definitiva está en preparación.</p>
    <Link to="/legal/$slug" params={{ slug: 'normas' }} className="mt-1 inline-block font-semibold text-brand hover:underline">Ver normas de la comunidad</Link>
  </>;
}

export function RoomNotice() {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return (
    <div data-chat-notice className="shrink-0 border-b border-line bg-surface">
      <div className="flex items-center">
        <button type="button" aria-expanded={open} aria-controls="room-norms-detail" onClick={() => setOpen(!open)} className="flex h-8 min-w-0 flex-1 items-center gap-2 pl-3 pr-2 text-left text-[12.5px] text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand">
          <InfoIcon className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden />
          <span className="min-w-0 flex-1 truncate">Normas de la comunidad · versión definitiva en preparación</span>
          <ChevronDownIcon className={cn('h-3.5 w-3.5 shrink-0 transition-transform', open && 'rotate-180')} aria-hidden />
        </button>
        <button type="button" aria-label="Ocultar aviso de normas" onClick={() => setDismissed(true)} className="flex h-8 w-9 shrink-0 items-center justify-center text-fg-subtle hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"><XIcon className="h-3.5 w-3.5" aria-hidden /></button>
      </div>
      {open && <div id="room-norms-detail" className="pb-2.5 pl-[34px] pr-4 text-[13px] text-fg-muted"><CommunityNorms /></div>}
    </div>
  );
}

/** Magic geometry, with honest pending content instead of demo rules or participants. */
export function ChatRoomInfo({ room, presenceControls }: { room: RoomVM | null; presenceControls?: ReactNode }) {
  return (
    <div className="p-5">
      <div className="flex flex-col items-center text-center">
        {room && <RoomMark title={room.title} id={room.id} size="lg" />}
        <h2 className="mt-3 text-[17px] font-bold text-fg">{room?.title ?? 'Información de la sala'}</h2>
        {room?.description && <p className="mt-1 text-[13px] text-fg-muted">{room.description}</p>}
      </div>
      <h3 className="mt-6 text-[13px] font-bold text-fg">Normas</h3>
      <div className="mt-1.5 text-[13px] text-fg-muted"><CommunityNorms /></div>
      <h3 className="mt-6 text-[13px] font-bold text-fg">En la sala</h3>
      <p className="text-[12px] text-fg-muted">La lista de personas se activará cuando la presencia esté certificada.</p>
      {presenceControls && <details className="mt-2 text-[12px] text-fg-muted"><summary className="cursor-pointer py-1">Estado de presencia</summary>{presenceControls}</details>}
    </div>
  );
}
