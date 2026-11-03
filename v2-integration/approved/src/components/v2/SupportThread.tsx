import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeftIcon, RotateCwIcon } from 'lucide-react';
import type { SupportMessageVM, SupportPorts, SupportRules, SupportTicketVM } from '@/proposals/support';
import { SUPPORT_REPLY_BLOCKED_COPY, supportPorts } from '@/proposals/support';
import { useProposalMutation, useProposalResource } from '@/v2/proposal';
import { failureView } from './ResourceView';
import { PageContainer } from './views';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';
import { ConfirmDialog } from './ui/ConfirmDialog';
import { Skeleton, SkeletonText } from './ui/Skeleton';
import { StatePanel } from './ui/StatePanel';
import { Textarea } from './ui/Textarea';
import { FormAlert } from './layout/FormAlert';
import { SupportStatusBadge } from './Support';
import { SECONDARY_LINK } from './support-styles';
import { relativeActivity } from './support-time';
import { cn } from '@/lib/utils';

/**
 * Detalle de una solicitud. Todo lo que se pinta viene del servidor: estados,
 * `canReply`, `canClose`, alias del equipo y mensajes. No hay asignación,
 * prioridad interna, notas internas, SLA ni reapertura que inventar.
 */

function BackToSupport() {
  return (
    <Link
      to="/soporte"
      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg text-sm font-semibold text-fg-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <ArrowLeftIcon className="h-4 w-4" aria-hidden /> Ayuda y soporte
    </Link>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <PageContainer className="max-w-3xl space-y-4">
      <BackToSupport />
      {children}
    </PageContainer>
  );
}

export function SupportTicketDetail({ adapter = supportPorts, ticketId }: { adapter?: SupportPorts; ticketId: string }) {
  const [revision, setRevision] = useState(0);
  const ticket = useProposalResource(() => adapter.getTicket({ ticketId }), [ticketId, revision]);
  const rules = useProposalResource(() => adapter.getRules(), []);
  const refresh = () => setRevision((r) => r + 1);

  if (ticket.status === 'loading' || ticket.status === 'idle') {
    return (
      <Shell>
        <div role="status" aria-label="Cargando" className="space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-e1">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-7 w-2/3" />
          <SkeletonText lines={4} />
        </div>
      </Shell>
    );
  }

  if (ticket.status === 'error' && ticket.error) {
    // Ajeno o inexistente: exactamente el mismo NOT_FOUND, sin confirmar existencia.
    if (ticket.error.code === 'NOT_FOUND') {
      return (
        <Shell>
          <div className="rounded-2xl border border-line bg-surface shadow-e1">
            <StatePanel kind="notfound" title="Esta solicitud no está disponible" description="No existe o no tienes acceso." />
          </div>
        </Shell>
      );
    }
    const view = failureView(ticket.error);
    return (
      <Shell>
        <div className="rounded-2xl border border-line bg-surface shadow-e1">
          <StatePanel
            {...view}
            action={ticket.error.retryable ? { label: 'Reintentar', onClick: ticket.retry, icon: <RotateCwIcon className="h-4 w-4" /> } : undefined}
          />
        </div>
      </Shell>
    );
  }

  if (ticket.status !== 'populated' || !ticket.data) {
    return (
      <Shell>
        <div className="rounded-2xl border border-line bg-surface shadow-e1">
          <StatePanel kind="notfound" title="Esta solicitud no está disponible" description="No existe o no tienes acceso." />
        </div>
      </Shell>
    );
  }

  return <TicketBody ticket={ticket.data} adapter={adapter} rules={rules.status === 'populated' ? rules.data : null} onChanged={refresh} />;
}

function TicketBody({ ticket, adapter, rules, onChanged }: { ticket: SupportTicketVM; adapter: SupportPorts; rules: SupportRules | null; onChanged: () => void }) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const close = useProposalMutation(adapter.closeTicket);

  return (
    <Shell>
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[13px] font-semibold text-fg-muted">#{ticket.reference}</span>
          <SupportStatusBadge status={ticket.status} />
          {ticket.unreadForUser && <Badge tone="brand">Mensaje nuevo</Badge>}
        </div>
        <h1 className="mt-1 text-[24px] font-extrabold leading-tight tracking-tight text-fg">{ticket.subject}</h1>
        <p className="mt-1 text-[13px] text-fg-muted">Última actividad: {relativeActivity(ticket.lastActivityAt)}</p>
        {ticket.unreadForUser && <p className="sr-only" aria-live="polite">Tienes un mensaje nuevo del equipo de soporte.</p>}
      </header>

      <ol aria-label="Mensajes de la solicitud" className="space-y-4">
        {ticket.messages.map((message) => <SupportMessageItem key={message.id} message={message} />)}
      </ol>

      {ticket.status === 'cerrado' ? (
        <div className="space-y-3">
          <div className="rounded-2xl border border-line bg-surface shadow-e1">
            <StatePanel
              compact
              kind="blocked"
              title="Esta solicitud está cerrada"
              description="El hilo queda en lectura. Si necesitas algo más, abre una nueva solicitud."
            />
          </div>
          <Link to="/soporte/nuevo" className={SECONDARY_LINK}>Abrir una nueva solicitud</Link>
        </div>
      ) : ticket.canReply ? (
        <SupportComposer adapter={adapter} ticketId={ticket.id} rules={rules} onSent={onChanged} />
      ) : (
        <div className="rounded-2xl border border-line bg-surface shadow-e1">
          <StatePanel
            compact
            kind="pending"
            title="Responder todavía no está disponible"
            description={SUPPORT_REPLY_BLOCKED_COPY}
          />
        </div>
      )}

      {ticket.canClose && (
        <div className="flex justify-end border-t border-line pt-3">
          <Button variant="ghost" onClick={() => setConfirmOpen(true)}>Cerrar solicitud</Button>
        </div>
      )}

      {close.error && (
        <FormAlert tone="error" title="No se pudo cerrar la solicitud">{close.error.message}</FormAlert>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="¿Cerrar esta solicitud?"
        description="Si cierras, el equipo deja de revisarla."
        confirmLabel="Cerrar solicitud"
        onConfirm={async () => {
          const r = await close.run({ ticketId: ticket.id });
          if (!r.ok) throw new Error('close-failed');
          onChanged();
        }}
      />
    </Shell>
  );
}

function SupportMessageItem({ message }: { message: SupportMessageVM }) {
  if (message.authorKind === 'system') {
    return (
      <li className="flex justify-center">
        <p role="status" className="max-w-[92%] rounded-full bg-surface-muted px-3 py-1 text-center text-[12px] font-medium text-fg-muted">
          {message.body}
        </p>
      </li>
    );
  }
  const mine = message.authorKind === 'user';
  const author = mine ? 'Tú' : message.authorLabel ?? 'Equipo de soporte';
  return (
    <li className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
      <p className="mb-1 text-[12px] font-medium text-fg-muted">{author} · {relativeActivity(message.createdAt)}</p>
      <div
        className={cn(
          'max-w-[85%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed text-fg',
          mine ? 'bg-brand-soft' : 'bg-surface-muted',
        )}
      >
        {message.body}
      </div>
    </li>
  );
}

function SupportComposer({ adapter, ticketId, rules, onSent }: { adapter: SupportPorts; ticketId: string; rules: SupportRules | null; onSent: () => void }) {
  const [body, setBody] = useState('');
  const send = useProposalMutation(adapter.addMessage);
  const trimmed = body.trim();
  const min = rules?.bodyMin ?? 1;
  const max = rules?.bodyMax;
  const valid = trimmed.length >= min && (!max || body.length <= max);

  const submit = async () => {
    if (!valid || send.pending) return;
    const r = await send.run({ ticketId, body: trimmed });
    // Sólo una confirmación real vacía el campo; en fallo el texto se conserva.
    if (r.ok) { setBody(''); onSent(); }
  };

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); void submit(); }}
      className="space-y-2"
    >
      <Textarea
        label="Escribe una respuesta"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={max}
        showCount={typeof max === 'number'}
        hint={rules ? `Al menos ${min} caracteres.` : undefined}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault();
            void submit();
          }
        }}
      />
      {send.error && (
        <FormAlert tone="error" title="No se pudo enviar la respuesta">
          {send.error.message} Tu texto se conserva.
        </FormAlert>
      )}
      <div className="flex justify-end">
        <Button type="submit" loading={send.pending} disabled={!valid}>Responder</Button>
      </div>
    </form>
  );
}
