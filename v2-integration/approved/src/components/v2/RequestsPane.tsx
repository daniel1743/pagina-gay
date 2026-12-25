import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import type { PrivateRequestVM, ProductRules } from '@/contracts/models';
import { useOp } from '@/v2/runtime';
import { ResourceView } from './ResourceView';
import { RequestActions } from './RequestActions';
import { Badge } from './ui/Badge';
import { SegmentedTabs } from './ui/SegmentedTabs';
import { ChatAvatar } from './ChatParts';
import { WithRules } from './views';
import { displayComunaName } from '@/v2/comunas-chile';

const STATUS: Record<PrivateRequestVM['status'], string> = {
  pending: 'Pendiente',
  accepted: 'Aceptada',
  rejected: 'Rechazada',
  cancelled: 'Cancelada',
  invalidated: 'No vigente',
};

function expiryLabel(iso: string | null, now: number = Date.now()): string | null {
  if (!iso) return null;
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return null;
  const days = Math.ceil((time - now) / 86_400_000);
  if (days < 0) return null;
  if (days === 0) return 'Vence hoy';
  if (days === 1) return 'Vence mañana';
  return `Vence en ${days} días`;
}

export function requestAge(iso: string | null | undefined, now: number = Date.now()): string | null {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return null;
  const elapsed = Math.max(0, now - parsed);
  if (elapsed < 60_000) return 'ahora';
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `hace ${days} ${days === 1 ? 'día' : 'días'}`;
}

export function RequestsPane() {
  const [direction, setDirection] = useState<'incoming' | 'outgoing'>('incoming');
  return (
    <WithRules>{(rules) => <RequestsWithRules rules={rules} direction={direction} onDirectionChange={setDirection} />}</WithRules>
  );
}

function RequestsWithRules({ rules, direction, onDirectionChange }: { rules: ProductRules; direction: 'incoming' | 'outgoing'; onDirectionChange: (direction: 'incoming' | 'outgoing') => void }) {
  const list = useOp('requests.list', { direction, cursor: null, limit: rules.pageLimitMax }, [direction]);
  const pendingReceived = direction === 'incoming' && list.status === 'populated' && list.data?.nextCursor === null
    ? list.data.items.filter((request) => request.status === 'pending').length
    : undefined;
  return (
    <>
      <div className="px-3 pb-3 pt-3">
        <SegmentedTabs
          ariaLabel="Dirección"
          value={direction}
          onChange={onDirectionChange}
          fullWidth
          items={[{ id: 'incoming', label: 'Recibidas', badge: pendingReceived || undefined }, { id: 'outgoing', label: 'Enviadas' }]}
        />
      </div>
      <ResourceView
        compact
        resource={list}
        empty={{ title: direction === 'incoming' ? 'No tienes solicitudes recibidas' : 'No has enviado solicitudes' }}
      >
        {(page) => (
          <ul aria-label="Solicitudes de chat" className="space-y-2 px-3 pb-4">
            {page.items.map((request) => {
              const expiry = request.status === 'pending' ? expiryLabel(request.expiresAt) : null;
              const age = requestAge(request.createdAt);
              return (
                <li key={`${request.id}:${request.revision}`} data-request-row className="rounded-2xl border border-line bg-surface p-3.5 shadow-e1">
                  <RequestPersonRow p={request.counterparty} age={age} createdAt={request.createdAt} />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={request.status === 'accepted' ? 'success' : 'neutral'}>{STATUS[request.status]}</Badge>
                      {expiry && <span className="text-[11px] text-fg-muted">{expiry}</span>}
                    </div>
                    <RequestActions request={request} refresh={list.retry} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </ResourceView>
    </>
  );
}

function RequestPersonRow({ p, age, createdAt }: { p: PrivateRequestVM['counterparty']; age: string | null; createdAt: string }) {
  const comuna = displayComunaName(p.city);
  const inner = (
    <>
      <ChatAvatar photo={p.photo} name={p.displayName} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[15px] font-semibold text-fg">{p.displayName}</p>
          {age && <time dateTime={createdAt} className="shrink-0 text-[12px] text-fg-muted">{age}</time>}
        </div>
        {comuna && <p className="truncate text-[12px] text-fg-muted">{comuna}</p>}
      </div>
    </>
  );
  return p.canOpenProfile ? (
    <Link to="/u/$personId" params={{ personId: p.id }} className="flex min-w-0 items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset">{inner}</Link>
  ) : (
    <div className="flex min-w-0 items-center gap-3">{inner}</div>
  );
}
