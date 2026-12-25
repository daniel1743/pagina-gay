import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { CheckCheckIcon, ClockIcon, LockIcon, RotateCcwIcon, ShieldCheckIcon } from 'lucide-react';
import type { ProductRules } from '@/contracts/models';
import { useOp } from '@/v2/runtime';
import { cn } from '@/lib/utils';
import { formatListTimestamp, previewOf } from './chat-format';
import { ResourceView } from './ResourceView';
import { ChatAvatar, ChatTabs } from './ChatParts';
import { Chip } from './ui/Chip';
import { BrandFire } from './brand/BrandFire';
import { WithRules } from './views';
import { applyVisualViewportSize } from './chat-viewport';
import { RequestsPane } from './RequestsPane';
import { RoomsPane } from './RoomsPane';

export type ChatSection = 'salas' | 'privados' | 'solicitudes';

const SECTION_TITLE: Record<ChatSection, string> = {
  salas: 'Salas',
  privados: 'Privados',
  solicitudes: 'Solicitudes',
};

/**
 * Chat is one screen, not one page per viewport: the section list is the
 * master pane on mobile and the left column from `md`, and the thread takes
 * over the whole viewport on mobile while sharing the desktop frame.
 * No route-level layout was added: the private route tree and its 28-route
 * invariant stay untouched.
 */
export function ChatShell({
  section,
  activeThreadId,
  pageTitle,
  people,
  hideSidebar = false,
  children,
}: {
  section: ChatSection;
  activeThreadId?: string;
  /** Rendered as the document heading only on the list-only routes. */
  pageTitle?: string;
  /** Tercera columna del prototipo ("En la sala"). Sólo aparece con hilo abierto en `xl`. */
  people?: ReactNode;
  /** Oculta el selector lateral de salas mientras exista una sola sala activa. */
  hideSidebar?: boolean;
  children?: ReactNode;
}) {
  const hasThread = Boolean(activeThreadId);
  const threadRef = useRef<HTMLElement>(null);

  // A soft keyboard changes the visual viewport without changing `dvh`: follow
  // it on mobile so the composer stays visible. Desktop keeps its own layout.
  useEffect(() => {
    const el = threadRef.current;
    if (!hasThread || !el || typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const mq = window.matchMedia('(max-width: 767px)');
    const apply = () => applyVisualViewportSize(el, { height: vv.height, offsetTop: vv.offsetTop }, mq.matches);
    apply();
    vv.addEventListener('resize', apply);
    vv.addEventListener('scroll', apply);
    mq.addEventListener('change', apply);
    return () => {
      vv.removeEventListener('resize', apply);
      vv.removeEventListener('scroll', apply);
      mq.removeEventListener('change', apply);
      applyVisualViewportSize(el, null, false);
    };
  }, [hasThread]);

  return (
    <div data-chat-layout className="w-full md:flex md:h-[calc(100dvh-4rem)]">
      {pageTitle && !hasThread && <h1 className="sr-only">{pageTitle}</h1>}

      {!hideSidebar && (
        <aside
          aria-label="Conversaciones"
          className={cn(
            'flex w-full flex-col bg-surface md:w-[340px] md:shrink-0 md:border-r md:border-line lg:w-[380px]',
            hasThread && 'hidden md:flex',
          )}
        >
          <div className="sticky top-14 z-[5] bg-surface md:static">
            <h2 className="sr-only md:not-sr-only md:block md:px-5 md:pb-1 md:pt-5 md:text-[26px] md:font-extrabold md:tracking-tight md:text-fg">Chat</h2>
            <ChatTabs />
          </div>
          <div className="min-h-0 flex-1 pb-4 md:overflow-y-auto">
            {section === 'salas' && <RoomsPane activeThreadId={activeThreadId} />}
            {section === 'privados' && <InboxList activeThreadId={activeThreadId} />}
            {section === 'solicitudes' && <RequestsPane />}
          </div>
        </aside>
      )}

      <section
        ref={threadRef}
        aria-label={SECTION_TITLE[section]}
        data-chat-thread
        className={cn(
          // El hilo vive sobre el lienzo y las burbujas ajenas sobre superficie:
          // el contraste es del sistema visual aprobado, no un color nuevo.
          'min-w-0 flex-1 bg-canvas',
          hasThread
            ? 'fixed inset-0 z-overlay flex h-[100dvh] flex-col md:static md:z-auto md:h-full'
            : 'hidden md:flex md:flex-col',
        )}
      >
        {children ?? <ChatPlaceholder section={section} />}
      </section>

      {/* Panel derecho de Personas (72% superior) y Normas (inferior). Visible desde lg (1024px+). */}
      {hasThread && people && (
        <aside aria-label="Personas en la sala" data-chat-info className="hidden w-[272px] shrink-0 overflow-hidden border-l border-line bg-surface lg:flex lg:flex-col xl:flex xl:w-[300px]">
          {people}
        </aside>
      )}
    </div>
  );
}

/**
 * Contadores de las pestañas. Cada uno es su propia lectura: si no está
 * disponible no hay número (nunca un `0` inventado) y no se pinta ningún error
 * dentro de la navegación.
 */
function UnreadChatsBadge() {
  const rules = useOp('app.getRules', undefined as never);
  if (rules.status !== 'populated' || !rules.data) return null;
  return <UnreadChatsWithRules limit={rules.data.pageLimitMax} />;
}

function UnreadChatsWithRules({ limit }: { limit: number }) {
  const inbox = useOp('privateChat.list', { cursor: null, limit });
  const unread = inbox.data?.items.filter((c) => c.unreadCount > 0).length ?? 0;
  return unread > 0 ? <>{unread}</> : null;
}

function PendingRequestsBadge() {
  const rules = useOp('app.getRules', undefined as never);
  if (rules.status !== 'populated' || !rules.data) return null;
  return <PendingRequestsWithRules limit={rules.data.pageLimitMax} />;
}

function PendingRequestsWithRules({ limit }: { limit: number }) {
  const list = useOp('requests.list', { direction: 'incoming', cursor: null, limit }, ['incoming']);
  const pending = list.data?.items.filter((r) => r.status === 'pending').length ?? 0;
  return pending > 0 ? <>{pending}</> : null;
}

/** Desktop-only placeholder before choosing a thread. No invented conversation. */
function ChatPlaceholder({ section }: { section: ChatSection }) {
  if (section === 'solicitudes') return <RequestsExplainer />;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 bg-canvas p-8 text-center">
      <BrandFire size={44} />
      <div>
        <h2 className="text-xl font-bold text-fg">{section === 'salas' ? 'Elige una sala' : 'Elige una conversación'}</h2>
        <p className="mt-1 max-w-xs text-sm text-fg-muted">
          {section === 'salas'
            ? 'Salas públicas por tema.'
            : 'Tus conversaciones privadas aparecen aquí cuando aceptan tu solicitud.'}
        </p>
      </div>
    </div>
  );
}

/**
 * Qué garantiza una solicitud. Todo lo que se afirma aquí está en el contrato:
 * el chat privado nace de una solicitud aceptada, cada una trae su `expiresAt`,
 * una solicitud que no avanza no bloquea pedir de nuevo, y bloquear invalida
 * las pendientes. No hay plazo fijo inventado porque `ProductRules` no lo trae.
 */
const REQUEST_RULES = [
  { icon: LockIcon, title: 'Nada privado sin tu permiso', text: 'Nadie puede escribirte en privado hasta que aceptes su solicitud.' },
  { icon: ClockIcon, title: 'Vencen solas', text: 'Cada solicitud tiene su propio plazo. Si no respondes, expira; quien la envió puede cancelarla antes.' },
  { icon: RotateCcwIcon, title: 'Se puede reintentar', text: 'Una solicitud que no avanza no cierra la puerta: se puede volver a pedir.' },
  { icon: ShieldCheckIcon, title: 'Bloquear lo cancela todo', text: 'Al bloquear a alguien se cancelan sus solicitudes pendientes.' },
];

function RequestsExplainer() {
  return (
    <div className="flex h-full items-center justify-center bg-canvas p-8">
      <div className="max-w-md">
        <h2 className="text-2xl font-extrabold tracking-tight text-fg">Así funcionan las solicitudes</h2>
        <ul className="mt-6 space-y-5">
          {REQUEST_RULES.map((r) => (
            <li key={r.title} className="flex gap-3.5">
              <r.icon className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden />
              <div>
                <p className="font-semibold text-fg">{r.title}</p>
                <p className="mt-0.5 text-sm text-fg-muted">{r.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function InboxList({ activeThreadId }: { activeThreadId?: string }) {
  return <WithRules>{(rules) => <InboxWithRules rules={rules} activeThreadId={activeThreadId} />}</WithRules>;
}

function InboxWithRules({ rules, activeThreadId }: { rules: ProductRules; activeThreadId?: string }) {
  const list = useOp('privateChat.list', { cursor: null, limit: rules.pageLimitMax });
  // Filtro de cliente sobre `unreadCount` real: no hay lectura nueva ni estado
  // inventado. «Favoritos» del prototipo no existe en el contrato y no se pinta.
  const [filter, setFilter] = useState<'todos' | 'sin-leer'>('todos');
  return (
    <ResourceView
      compact
      resource={list}
      empty={{ title: 'Sin conversaciones privadas', description: 'Un chat privado empieza cuando alguien acepta tu solicitud.' }}
    >
      {(p) => {
        const unreadTotal = p.items.filter((c) => c.unreadCount > 0).length;
        const items = filter === 'sin-leer' ? p.items.filter((c) => c.unreadCount > 0) : p.items;
        return (
          <>
            <div className="flex gap-2 px-4 pb-2">
              <Chip size="sm" selected={filter === 'todos'} onClick={() => setFilter('todos')}>
                Todos
              </Chip>
              <Chip size="sm" selected={filter === 'sin-leer'} onClick={() => setFilter('sin-leer')} count={unreadTotal}>
                No leídos
              </Chip>
            </div>
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-fg-muted">No tienes conversaciones sin leer.</p>
            ) : (
              <ul aria-label="Conversaciones privadas" className="space-y-0.5 px-2 pb-4">
                {items.map((c) => {
                  const active = c.id === activeThreadId;
                  const unread = c.unreadCount > 0;
                  const last = c.lastMessage;
                  const preview = last ? previewOf(last) : 'Sin mensajes todavía';
                  return (
                    <li key={c.id}>
                      <Link
                        to="/chat/privados/$threadId"
                        params={{ threadId: c.id }}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors duration-150',
                          active ? 'bg-brand-soft' : 'hover:bg-surface-muted',
                        )}
                      >
                        <ChatAvatar photo={c.counterparty.photo} name={c.counterparty.displayName} />
                        <div className="min-w-0 flex-1">
                          <p className={cn('truncate text-[15px] text-fg', unread ? 'font-bold' : 'font-semibold')}>{c.counterparty.displayName}</p>
                          <p className={cn('flex items-center gap-1 truncate text-[13px]', unread ? 'font-medium text-fg' : 'text-fg-muted')}>
                            {/* Acuse real del último mensaje propio: `receipt` del contrato, nunca un doble check decorativo. */}
                            {last?.isOwn && last.receipt === 'read' && (
                              <span className="shrink-0 text-brand">
                                <CheckCheckIcon className="h-3.5 w-3.5" aria-hidden />
                                <span className="sr-only">Leído. </span>
                              </span>
                            )}
                            <span className="truncate">{last?.isOwn ? `Tú: ${preview}` : preview}</span>
                          </p>
                        </div>
                        <span className="flex shrink-0 flex-col items-end gap-1 self-start pt-0.5">
                          {last && <span className="text-xs text-fg-muted">{formatListTimestamp(last.createdAt)}</span>}
                          {unread && (
                            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-strong px-1.5 text-[11px] font-bold text-white">
                              {c.unreadCount}
                              <span className="sr-only"> mensajes sin leer</span>
                            </span>
                          )}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        );
      }}
    </ResourceView>
  );
}

