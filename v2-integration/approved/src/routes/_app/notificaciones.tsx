import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { ResourceView } from '@/components/v2/ResourceView';
import { Card, PageContainer, PageTitle, WithRules } from '@/components/v2/views';
import type { NotificationVM, ProductRules } from '@/contracts/models';
import { useMutation, useOp } from '@/v2/runtime';
import { FormAlert } from '@/components/v2/layout/FormAlert';
import { StatePanel } from '@/components/v2/ui/StatePanel';
import { Button } from '@/components/v2/ui/Button';
import { Modal } from '@/components/v2/ui/Modal';
import { privateHead } from '@/v2/seo';
import { NotificationOptIn } from '@/components/v2/notifications/NotificationOptIn';
import { NotificationFeed } from '@/components/v2/notifications/NotificationFeed';
import { isKnownEvent } from '@/components/v2/notifications/taxonomy';

export const Route = createFileRoute('/_app/notificaciones')({ head: () => privateHead('Notificaciones'), component: Notifications });

const EMPTY = { title: 'Estás al día', description: 'No tienes notificaciones.' };

function List({ rules }: { rules: ProductRules }) {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [detail, setDetail] = useState<NotificationVM | null>(null);
  const list = useOp('notifications.list', { cursor: null, limit: rules.pageLimitMax });
  const mark = useMutation('notifications.markRead');
  const onMarkRead = async (id: string) => {
    const result = await mark.run({ ids: [id] });
    if (result.ok) list.retry();
  };
  const onMarkAllRead = async (items: readonly NotificationVM[]) => {
    for (const item of items) {
      if (item.canMarkRead && !item.isRead) await onMarkRead(item.id);
    }
  };
  return (
    <ResourceView resource={list} empty={EMPTY}>
      {(p) => (
        <>
          {/* Un evento no canónico no produce fila ni cuenta: si tras descartarlos
              no queda ninguno, la respuesta correcta es «Estás al día», no una
              tarjeta vacía. */}
          {p.items.some((n) => isKnownEvent(n.event))
            ? <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
                <div className="flex items-center gap-1 rounded-xl bg-surface-muted p-1" role="group" aria-label="Filtro de notificaciones">
                  <button type="button" className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${filter === 'all' ? 'bg-surface text-fg shadow-e1' : 'text-fg-muted hover:text-fg'}`} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>Todas</button>
                  <button type="button" className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${filter === 'unread' ? 'bg-surface text-fg shadow-e1' : 'text-fg-muted hover:text-fg'}`} aria-pressed={filter === 'unread'} onClick={() => setFilter('unread')}>No leídas</button>
                </div>
                {p.items.some((n) => isKnownEvent(n.event) && !n.isRead) && <Button variant="ghost" size="sm" loading={mark.pending} onClick={() => void onMarkAllRead(p.items)}>Marcar todas como leídas</Button>}
              </div>
              <NotificationFeed
                items={p.items.filter((n) => filter === 'all' || !n.isRead)}
                onMarkRead={onMarkRead}
                pending={mark.pending}
                onOpenDetail={setDetail}
              />
              <Modal open={detail !== null} onClose={() => setDetail(null)} title={detail?.title} description={detail ? new Date(detail.createdAt).toLocaleString('es-CL', { dateStyle: 'long', timeStyle: 'short' }) : undefined} size="sm" footer={<Button variant="secondary" onClick={() => setDetail(null)}>Cerrar</Button>}>
                <p className="py-3 text-sm leading-relaxed text-fg">{detail?.body || 'Esta notificación no tiene más detalle.'}</p>
              </Modal>
            </>
            : <StatePanel compact kind="empty" {...EMPTY} />}
          {mark.error && <FormAlert tone="error" title={mark.error.message} />}
        </>
      )}
    </ResourceView>
  );
}

function Notifications() {
  return (
    <PageContainer className="max-w-3xl">
      <PageTitle title="Notificaciones" />
      <Card className="mb-4"><NotificationOptIn /></Card>
      <Card><WithRules>{(r) => <List rules={r} />}</WithRules></Card>
    </PageContainer>
  );
}
