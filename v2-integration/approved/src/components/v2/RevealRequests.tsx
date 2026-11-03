import { useState } from 'react';
import { useOp } from '@/v2/runtime';
import { ResourceView } from './ResourceView';
import { WithRules, PersonRow } from './views';
import { SegmentedTabs } from './ui/SegmentedTabs';
import { RevealActions } from './RequestActions';
import { REVEAL_COPY, revealStateOf } from './reveal-state';
export function RevealRequests() {
  const [direction, setDirection] = useState<'incoming' | 'outgoing'>('incoming');
  return <section className="space-y-4">
    <h2 className="text-lg font-bold text-fg">Permisos de foto</h2>
    <SegmentedTabs ariaLabel="Solicitudes de foto" value={direction} onChange={setDirection} items={[{ id: 'incoming', label: 'Recibidas' }, { id: 'outgoing', label: 'Enviadas' }]} />
    <WithRules>{(r) => <List direction={direction} limit={r.pageLimitMax} />}</WithRules>
  </section>;
}
function List({ direction, limit }: { direction: 'incoming' | 'outgoing'; limit: number }) {
  const list = useOp('photo.listRevealRequests', { direction, cursor: null, limit }, [direction]);
  return <ResourceView resource={list} empty={{ title: 'No tienes solicitudes de foto' }}>{(p) => <div className="divide-y divide-line">{p.items.map((r) => {
    // `expiresAt` viaja en `photo_reveal_vm` aunque `RevealRequestVM` no lo
    // declare todavía: sin él, una concesión caducada se leería como vigente.
    const state = revealStateOf(r as typeof r & { expiresAt?: string | null });
    const copy = REVEAL_COPY[state];
    return <div key={`${r.id}:${r.revision}`}>
      <PersonRow p={r.counterparty} trailing={<span className="text-right"><span className="block text-sm text-fg-muted">{copy.label}</span>{copy.hint && <span className="block text-xs text-fg-muted">{copy.hint}</span>}</span>} />
      <RevealActions request={r} refresh={list.retry} />
    </div>;
  })}</div>}</ResourceView>;
}