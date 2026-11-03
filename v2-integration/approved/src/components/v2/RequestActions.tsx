import { useCapability } from '@/v2/capability';
import { Link } from '@tanstack/react-router';
import { CheckIcon, XIcon } from 'lucide-react';
import type { PrivateRequestVM, RevealRequestVM } from '@/contracts/models';
import { useApp, useMutation } from '@/v2/runtime';
import { OperationalButton } from './ui/OperationalButton';
import { FormAlert } from './layout/FormAlert';

export function RequestActions({ request: r, refresh }: { request: PrivateRequestVM; refresh: () => void }) {
  const canOpen = useCapability('privateChat.open').allowed;
  const respond = useMutation('requests.respond');
  const cancel = useMutation('requests.cancel');
  const input = { requestId: r.id, expectedRevision: r.revision };
  return <div className="flex flex-wrap items-center gap-1.5">
    {r.direction === 'incoming' && r.status === 'pending' && r.canReject && <OperationalButton operation="requests.respond" size="sm" variant="secondary" leftIcon={<XIcon className="h-4 w-4" aria-hidden />} loading={respond.pending} onClick={async () => { const result = await respond.run({ ...input, decision: 'reject' }); if (result.ok) refresh(); }}>Rechazar</OperationalButton>}
    {r.direction === 'incoming' && r.status === 'pending' && r.canAccept && <OperationalButton operation="requests.respond" size="sm" leftIcon={<CheckIcon className="h-4 w-4" aria-hidden />} loading={respond.pending} onClick={async () => { const result = await respond.run({ ...input, decision: 'accept' }); if (result.ok) refresh(); }}>Aceptar</OperationalButton>}
    {r.direction === 'outgoing' && r.status === 'pending' && r.canCancel && <OperationalButton operation="requests.cancel" size="sm" variant="secondary" loading={cancel.pending} onClick={async () => { const result = await cancel.run(input); if (result.ok) refresh(); }}>Cancelar</OperationalButton>}
    {canOpen && r.status === 'accepted' && r.conversationId && <Link to="/chat/privados/$threadId" params={{ threadId: r.conversationId }} className="inline-flex h-9 items-center justify-center rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-fg transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.98] hover:border-line-strong hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas">Abrir conversación</Link>}
    {(respond.error || cancel.error) && <FormAlert tone="error" title={(respond.error ?? cancel.error)?.message ?? ''} />}
  </div>;
}
export function RevealActions({ request: r, refresh }: { request: RevealRequestVM; refresh: () => void }) {
  const { bumpScope } = useApp();
  const respond = useMutation('photo.respondReveal');
  const cancel = useMutation('photo.cancelReveal');
  const revoke = useMutation('photo.revokeReveal');
  const input = { requestId: r.id, expectedRevision: r.revision };
  return <div className="flex flex-wrap gap-2 px-4 pb-3">
    {r.direction === 'incoming' && r.canGrant && <OperationalButton operation="photo.respondReveal" size="sm" loading={respond.pending} onClick={async () => { const result = await respond.run({ ...input, decision: 'grant' }); if (result.ok) refresh(); }}>Conceder</OperationalButton>}
    {r.direction === 'incoming' && r.canReject && <OperationalButton operation="photo.respondReveal" size="sm" variant="secondary" loading={respond.pending} onClick={async () => { const result = await respond.run({ ...input, decision: 'reject' }); if (result.ok) refresh(); }}>Rechazar</OperationalButton>}
    {r.direction === 'outgoing' && r.canCancel && <OperationalButton operation="photo.cancelReveal" size="sm" variant="secondary" loading={cancel.pending} onClick={async () => { const result = await cancel.run(input); if (result.ok) refresh(); }}>Cancelar</OperationalButton>}
    {r.canRevoke && <OperationalButton operation="photo.revokeReveal" size="sm" variant="secondary" loading={revoke.pending} onClick={async () => { const result = await revoke.run(input); if (result.ok) { bumpScope(); refresh(); } }}>Revocar permiso</OperationalButton>}
    {(respond.error || cancel.error || revoke.error) && <FormAlert tone="error" title={(respond.error ?? cancel.error ?? revoke.error)?.message ?? ''} />}
  </div>;
}
