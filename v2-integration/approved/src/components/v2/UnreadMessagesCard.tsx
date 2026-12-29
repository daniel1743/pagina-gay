import { useState } from 'react';
import { ArrowRightIcon, MailOpenIcon } from 'lucide-react';
import type { InboxItem } from '@/contracts/models';
import { useCapability } from '@/v2/capability';
import { useMutation, useOp } from '@/v2/runtime';
import { Card } from './views';
import { Logo } from './brand/Logo';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';
import { FormAlert } from './layout/FormAlert';
import { ResourceView } from './ResourceView';

function unreadLabel(count: number) {
  return `${count} ${count === 1 ? 'mensaje no leído' : 'mensajes no leídos'}`;
}

export function UnreadMessagesCard() {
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
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <Logo size="sm" showTagline={false} />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand">
          <MailOpenIcon className="h-3.5 w-3.5" aria-hidden />
          {list.status === 'populated' && list.data ? unreadLabel(list.data.items.filter((item) => !item.isRead).length) : 'Mensajes oficiales'}
        </span>
      </div>
      <ResourceView resource={list} empty={{ title: 'No hay mensajes oficiales', description: 'Los mensajes de Chactivo aparecerán aquí cuando estén disponibles.' }}>
        {(page) => (
          <ul className="divide-y divide-line">
            {page.items.map((item) => (
              <li key={item.id} className={item.isRead ? '' : 'bg-brand-soft/30'}>
                <button type="button" className="block w-full px-5 py-4 text-left transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand" onClick={() => void open(item)}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {!item.isRead && <span className="sr-only">Sin leer. </span>}
                      <h3 className="truncate text-sm font-bold text-fg">{item.title}</h3>
                      <p className="mt-1 truncate text-sm text-fg-muted">{item.preview}</p>
                    </div>
                    {!item.isRead && <span aria-label="No leído" className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-brand" />}
                  </div>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand">Leer mensaje <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden /></span>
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
