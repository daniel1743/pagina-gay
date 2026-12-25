import { useEffect, useRef, useState } from 'react';
import { newMutationId, ports, useApp, useMutation } from '@/v2/runtime';
import { useCapability } from '@/v2/capability';
import { Button } from './ui/Button';
import { FormAlert } from './layout/FormAlert';

/**
 * Manual lease controls: no fake heartbeat, timer, connection or invented TTL.
 * Every control is gated by the centralized certified-availability layer;
 * when presence is not certified it shows an honest pending state.
 */
export function PresenceControls({ roomId, compact = false }: { roomId: string; compact?: boolean }) {
  const { scopeRevision } = useApp();
  const canJoin = useCapability('presence.join').allowed;
  const canHeartbeat = useCapability('presence.heartbeat').allowed;
  const canLeave = useCapability('presence.leave').allowed;
  const join = useMutation('presence.join');
  const heartbeat = useMutation('presence.heartbeat');
  const leave = useMutation('presence.leave');
  const [lease, setLease] = useState<{ leaseId: string; expiresAt: string } | null>(null);
  const leaseRef = useRef(lease); leaseRef.current = lease;
  useEffect(() => () => {
    if (canLeave && leaseRef.current) void ports.invoke('presence.leave', { leaseId: leaseRef.current.leaseId, clientMutationId: newMutationId() }, { scopeRevision });
  }, [roomId, scopeRevision, canLeave]);
  const error = join.error ?? heartbeat.error ?? leave.error;
  if (!canJoin && !lease) {
    return <p className={compact ? 'text-[12px] text-fg-muted' : 'px-3 py-2 text-xs text-fg-muted'}>La presencia en salas se activará cuando el servicio esté certificado.</p>;
  }
  return <div className="flex flex-wrap items-center gap-2 px-3 py-2">
    {!lease && canJoin && <Button size="sm" variant="secondary" loading={join.pending} onClick={async () => { const r = await join.run({ roomId }); if (r.ok) setLease(r.data); }}>Activar presencia</Button>}
    {lease && <><p className="text-xs text-fg-muted">Presencia hasta {new Date(lease.expiresAt).toLocaleTimeString('es-CL')}</p>
      {canHeartbeat && <Button size="sm" variant="ghost" loading={heartbeat.pending} onClick={async () => { const r = await heartbeat.run({ leaseId: lease.leaseId }); if (r.ok) setLease({ leaseId: lease.leaseId, expiresAt: r.data.expiresAt }); }}>Renovar presencia</Button>}
      {canLeave && <Button size="sm" variant="ghost" loading={leave.pending} onClick={async () => { const r = await leave.run({ leaseId: lease.leaseId }); if (r.ok) setLease(null); }}>Salir de presencia</Button>}
    </>}
    {error && <FormAlert tone="error" title={error.message} />}
  </div>;
}
