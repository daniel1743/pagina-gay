import { useState } from 'react';
import { ArrowRightIcon, MailOpenIcon } from 'lucide-react';
import type { InboxItem } from '@/contracts/models';
import { useCapability } from '@/v2/capability';
import { useMutation, useOp } from '@/v2/runtime';
import { Card } from './views';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { FormAlert } from './layout/FormAlert';
import { ResourceView } from './ResourceView';

function unreadLabel(count: number) {
  return `${count} sin leer`;
}

export function UnreadMessagesCard({ className }: { className?: string }) {
  const listCapability = useCapability('systemMessages.list');
  const markCapability = useCapability('systemMessages.markRead');
  const list = useOp('systemMessages.list', { cursor: null, limit: 20 });
  const mark = useMutation('systemMessages.markRead');
  const [detail, setDetail] = useState<InboxItem | null>(null);

  const open = async (item: InboxItem) => {
    setDetail(item);
    if (!item.isRead && markCapability.allowed) {
      const result = await mark.run({ id: item.id });
      if (result.ok) {
        setDetail({ ...item, isRead: true });
        list.retry();
      }
    }
  };

  if (!listCapability.allowed) return null;

  return (
    <Card className={`overflow-hidden p-4 ${className ?? ''}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex min-w-0 items-center gap-2 text-lg font-bold tracking-tight text-fg">
          <MailOpenIcon className="h-4 w-4 shrink-0 text-brand" aria-hidden />
          <span>Mensajes</span>
        </h2>
        <span className="inline-flex shrink-0 items-center rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand">
          {list.status === 'populated' && list.data ? unreadLabel(list.data.items.filter((item) => !item.isRead).length) : '—'}
        </span>
      </div>
      <ResourceView resource={list} empty={{ title: 'No hay mensajes oficiales', description: 'Los mensajes de Chactivo aparecerán aquí cuando estén disponibles.' }}>
        {(page) => (
          <ul className="space-y-1">
            {page.items.map((item) => (
              <li key={item.id}>
                <button type="button" className={`block w-full rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${item.isRead ? '' : 'bg-brand-soft/30'}`} onClick={() => void open(item)}>
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="min-w-0">
                      {!item.isRead && <span className="sr-only">Sin leer. </span>}
                      <h3 className="truncate text-sm font-bold text-fg">{item.title}</h3>
                      <p className="mt-0.5 truncate text-xs text-fg-muted">{item.preview}</p>
                    </div>
                    {!item.isRead && <span aria-label="No leído" className="h-2 w-2 shrink-0 rounded-full bg-brand" />}
                    <ArrowRightIcon className="h-3.5 w-3.5 shrink-0 text-fg-subtle" aria-hidden />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </ResourceView>
      {mark.error && <FormAlert tone="error" title={mark.error.message} />}
      <Modal open={detail !== null} onClose={() => setDetail(null)} title={detail?.title}>
        <div className="space-y-4">
          {detail?.body && <p className="whitespace-pre-line text-sm leading-relaxed text-fg">{detail.body}</p>}
          {detail?.ctaPath && detail.ctaLabel && <a href={detail.ctaPath} className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">{detail.ctaLabel}<ArrowRightIcon className="h-4 w-4" aria-hidden /></a>}
          <div className="flex justify-end"><Button variant="secondary" onClick={() => setDetail(null)}>Cerrar</Button></div>
        </div>
      </Modal>
    </Card>
  );
}
