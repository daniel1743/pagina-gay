import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ChevronRightIcon, PlusIcon } from 'lucide-react';
import type { SupportPorts, SupportStatus, SupportTicketSummaryVM } from '@/proposals/support';
import { SUPPORT_STATUS, supportPorts } from '@/proposals/support';
import { useProposalResource } from '@/v2/proposal';
import { ResourceView } from './ResourceView';
import { Card, PageContainer, PageTitle } from './views';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { StatePanel } from './ui/StatePanel';
import { relativeActivity } from './support-time';
import { LINK_ROW, PRIMARY_LINK } from './support-styles';

/**
 * Soporte — superficie de PRESENTACIÓN sobre `src/proposals/support.ts`.
 * La composición de producción no tiene backend: `getRules` responde
 * BACKEND_NOT_READY y la pantalla muestra el panel pendiente, sin botón de
 * creación y sin un solo ticket de ejemplo.
 */

/** Estado siempre con texto: el color nunca es la única señal. */
export function SupportStatusBadge({ status }: { status: SupportStatus }) {
  const meta = SUPPORT_STATUS[status];
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function SupportTicketRow({ ticket }: { ticket: SupportTicketSummaryVM }) {
  return (
    <li>
      <Link
        to="/soporte/$ticketId"
        params={{ ticketId: ticket.id }}
        className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
      >
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[13px] font-semibold text-fg-muted">#{ticket.reference}</span>
            <SupportStatusBadge status={ticket.status} />
            {ticket.unreadForUser && <Badge tone="brand">Mensaje nuevo</Badge>}
          </span>
          <span className="mt-1 block truncate text-[15px] font-semibold text-fg">{ticket.subject}</span>
          <span className="mt-0.5 block text-[13px] text-fg-muted">Última actividad: {relativeActivity(ticket.lastActivityAt)}</span>
        </span>
        <ChevronRightIcon className="h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />
      </Link>
    </li>
  );
}

/**
 * Una página con cursor explícito. «Ver más» pide la página siguiente al
 * servidor y añade sus filas; nunca reordena ni sintetiza filas.
 */
export function SupportTicketList({ adapter = supportPorts, limit }: { adapter?: SupportPorts; limit: number }) {
  const navigate = useNavigate();
  const first = useProposalResource(() => adapter.listOwnTickets({ cursor: null, limit }), [limit]);
  const [extra, setExtra] = useState<SupportTicketSummaryVM[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [more, setMore] = useState<'idle' | 'loading' | 'failed'>('idle');

  const pendingCursor = cursor ?? first.data?.nextCursor ?? null;

  const loadMore = async () => {
    if (!pendingCursor || more === 'loading') return;
    setMore('loading');
    const r = await adapter.listOwnTickets({ cursor: pendingCursor, limit });
    if (r.ok) {
      setExtra((rows) => [...rows, ...r.data.items]);
      setCursor(pendingCursor);
      setNextCursor(r.data.nextCursor);
      setMore('idle');
    } else {
      setMore('failed');
    }
  };

  if (first.status === 'empty') {
    return (
      <div className="rounded-2xl border border-line bg-surface shadow-e1">
        <StatePanel
          kind="empty"
          title="No tienes solicitudes"
          description="Cuando escribas al equipo de soporte, verás aquí el estado y las respuestas."
          action={{ label: 'Nueva solicitud', onClick: () => void navigate({ to: '/soporte/nuevo' }), icon: <PlusIcon className="h-4 w-4" /> }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <ResourceView resource={first} empty={{ title: 'No tienes solicitudes' }}>
        {(page) => (
          <>
            <Card className="overflow-hidden">
              <ul className="divide-y divide-line" aria-label="Mis solicitudes">
                {[...page.items, ...extra].map((ticket) => <SupportTicketRow key={ticket.id} ticket={ticket} />)}
              </ul>
            </Card>
            {more === 'failed' && (
              <p role="alert" className="text-sm text-danger">No se pudo cargar más. Revisa tu conexión e inténtalo otra vez.</p>
            )}
            {pendingCursor && (
              <Button variant="secondary" loading={more === 'loading'} onClick={() => void loadMore()}>
                Ver más
              </Button>
            )}
          </>
        )}
      </ResourceView>
    </div>
  );
}

/** Enlaces reales de autoservicio; ninguno promete plazos ni abre un canal nuevo. */
export function SupportHelpLinks() {
  return (
    <Card className="overflow-hidden">
      <h2 className="border-b border-line px-4 py-3 text-[15px] font-bold text-fg">Antes de escribir</h2>
      <ul className="divide-y divide-line">
        <li><Link to="/legal/$slug" params={{ slug: 'normas' }} className={LINK_ROW}>Normas de la comunidad<ChevronRightIcon className="ml-auto h-4 w-4 text-fg-subtle" aria-hidden /></Link></li>
        <li><Link to="/legal/$slug" params={{ slug: 'privacidad' }} className={LINK_ROW}>Privacidad y datos<ChevronRightIcon className="ml-auto h-4 w-4 text-fg-subtle" aria-hidden /></Link></li>
        <li><Link to="/ajustes/$section" params={{ section: 'bloqueos' }} className={LINK_ROW}>Personas bloqueadas<ChevronRightIcon className="ml-auto h-4 w-4 text-fg-subtle" aria-hidden /></Link></li>
      </ul>
    </Card>
  );
}

export function SupportHome({ adapter = supportPorts }: { adapter?: SupportPorts }) {
  const rules = useProposalResource(() => adapter.getRules(), []);

  return (
    <PageContainer className="max-w-3xl space-y-6">
      <PageTitle
        title="Ayuda y soporte"
        description="Cuéntanos qué pasa. Tu solicitud es privada: sólo tú y el equipo de soporte pueden verla."
      />

      <ResourceView resource={rules} empty={{ title: 'El servicio de soporte no está disponible' }}>
        {(r) => (
          <div className="space-y-6">
            <Link to="/soporte/nuevo" className={PRIMARY_LINK}>
              <PlusIcon className="h-4 w-4" aria-hidden />
              Nueva solicitud
            </Link>
            <section aria-labelledby="mis-solicitudes" className="space-y-3">
              <h2 id="mis-solicitudes" className="text-[17px] font-bold tracking-tight text-fg">Mis solicitudes</h2>
              <SupportTicketList adapter={adapter} limit={r.pageLimitMax} />
            </section>
          </div>
        )}
      </ResourceView>

      <SupportHelpLinks />
    </PageContainer>
  );
}
