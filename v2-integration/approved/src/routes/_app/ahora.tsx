import { useEffect, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowRightIcon, Clock3Icon, HashIcon, SendIcon, SparklesIcon } from 'lucide-react';
import type { ConversationVM, OpinPostVM, PersonVM, PhotoPresentation, PrivateRequestVM, ProductRules, Resource, RoomVM } from '@/contracts/models';
import { useCapability } from '@/v2/capability';
import { useOp } from '@/v2/runtime';
import { ResourceView } from '@/components/v2/ResourceView';
import { BlurredAvatar } from '@/components/v2/PhotoPresentation';
import { EssenceCard, EssenceComposerSection } from '@/components/v2/Essences';
import { OpinCompactDashboardCard } from '@/components/v2/OpinVisualExploration';
import { PhotoAvatar, WithRules } from '@/components/v2/views';
import { Avatar } from '@/components/v2/ui/Avatar';
import { Badge } from '@/components/v2/ui/Badge';
import { essencesPorts, type EssenceDTO } from '@/proposals/essences';
import { useProposalResource } from '@/v2/proposal';
import { displayComunaName } from '@/v2/comunas-chile';
import { devReviewActive, ReviewNowExtras } from 'virtual:chactivo-review';
import { UnreadMessagesCard as SystemUnreadMessagesCard } from '@/components/v2/UnreadMessagesCard';

export const Route = createFileRoute('/_app/ahora')({
  head: () => ({ meta: [{ title: 'Ahora · Chactivo' }] }),
  component: Ahora,
});

const reviewFull = devReviewActive();

function PersonMark({ photo, name, online, isNew }: { photo: PhotoPresentation; name: string; online?: boolean; isNew?: boolean }) {
  const fallback = <Avatar name={name} size="lg" />;
  const avatar = photo.kind === 'blurred'
    ? <BlurredAvatar photo={photo} name={name} size="lg" fallback={fallback} />
    : fallback;
  return (
    <span className="relative inline-flex shrink-0">
      {avatar}
      {isNew && <Badge tone="accent" className="absolute -right-3 -top-2 z-10 px-1.5 text-[10px]">Nuevo</Badge>}
      {online && (
        <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-success ring-2 ring-surface">
          <span className="sr-only">En línea</span>
        </span>
      )}
    </span>
  );
}

/** Franja superior horizontal de personas — copia fiel del strip superior de Magic Patterns `Home.tsx`. */
function PeopleStrip({ resource, presenceCertified }: { resource: Resource<{ items: PersonVM[] }>; presenceCertified: boolean }) {
  if (resource.status === 'loading') {
    return (
      <section aria-labelledby="ahora-people-strip-heading" className="mt-6">
        <h2 id="ahora-people-strip-heading" className="sr-only">Personas en Chactivo</h2>
        <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0" aria-hidden>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex w-[72px] shrink-0 flex-col items-center gap-1.5 py-1">
              <span className="h-14 w-14 animate-pulse rounded-full bg-surface-muted" />
              <span className="h-3.5 w-12 animate-pulse rounded bg-surface-muted" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (resource.status !== 'populated' || !resource.data || resource.data.items.length === 0) {
    return null;
  }

  const items = resource.data.items.slice(0, 12);

  return (
    <section aria-labelledby="ahora-people-strip-heading" className="mt-6">
      <h2 id="ahora-people-strip-heading" className="sr-only">Personas en Chactivo</h2>
      <ul className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        {items.map((p) => {
          const online = presenceCertified && p.presence === 'online';
          const content = (
            <>
              <PersonMark photo={p.photo} name={p.displayName} online={online} isNew={p.isNew} />
              <span className="w-full truncate text-center text-[13px] font-medium text-fg">
                {p.displayName}
              </span>
            </>
          );
          return (
            <li key={p.id} className="shrink-0">
              {p.canOpenProfile ? (
                <Link
                  to="/u/$personId"
                  params={{ personId: p.id }}
                  className="flex w-[72px] flex-col items-center gap-1.5 rounded-2xl py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  {content}
                </Link>
              ) : (
                <div className="flex w-[72px] flex-col items-center gap-1.5 rounded-2xl py-1">
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * Sección viva de Esencias MVP en `/ahora`:
 * sustituye el panel antiguo «Próximamente» conectando listado, publicación
 * textual y denuncia (`essences.list / create / report`). Likes, reposts,
 * guardados, respuestas y realtime permanecen cerrados.
 */
function EssencesNowSection() {
  const [revision, setRevision] = useState(0);
  const essences = useProposalResource(
    (signal) =>
      signal.aborted
        ? Promise.resolve({ ok: false as const, code: 'SERVICE_ERROR' as const, message: '', retryable: false })
        : essencesPorts.listEssences({ filter: 'all', cursor: null, limit: 4 }),
    [revision],
  );

  return (
    <section aria-labelledby="ahora-esencias-heading">
      <EssenceComposerSection
        onPublished={() => setRevision((n) => n + 1)}
        header={
          <div className="flex items-center gap-3">
            <h2 id="ahora-esencias-heading" className="flex items-center gap-2 text-xl font-bold text-fg">
              <SparklesIcon className="h-5 w-5 text-accent" aria-hidden />
              Esencias
            </h2>
            <Link
              to="/esencias"
              className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-sm font-semibold text-brand hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Ver todo
              <ArrowRightIcon className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        }
      />
      <ResourceView
        compact
        resource={essences}
        empty={{ title: 'Aún no hay Esencias', description: 'Comparte una Esencia breve para empezar la conversación.' }}
      >
        {(page) => (
          <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 md:gap-5">
            {page.items.slice(0, 4).map((e: EssenceDTO) => (
              <EssenceCard key={e.id} essence={e} compact onDeleted={() => setRevision((r) => r + 1)} />
            ))}
          </div>
        )}
      </ResourceView>
    </section>
  );
}

/** Columna principal adicional cuando `opin.list` está certificada. */
function OpinLatestSection({ limit }: { limit: number }) {
  const opin = useOp('opin.list', { cursor: null, limit: Math.min(limit, 4), mode: 'live' });

  // Revalidación silenciosa para reflejar actividad reciente de OPIN sin publicar
  // tablas privadas en Realtime (refresca al entrar, al volver foco y cada 15s visible).
  useEffect(() => {
    void opin.retry();
    const refreshIfVisible = () => {
      if (document.visibilityState === 'visible') void opin.retry();
    };
    window.addEventListener('focus', refreshIfVisible);
    document.addEventListener('visibilitychange', refreshIfVisible);
    const intervalId = window.setInterval(refreshIfVisible, 15_000);
    return () => {
      window.removeEventListener('focus', refreshIfVisible);
      document.removeEventListener('visibilitychange', refreshIfVisible);
      window.clearInterval(intervalId);
    };
  }, [opin.retry]);

  return (
    <section aria-labelledby="latest-heading">
      <div className="flex items-center justify-between">
        <h2 id="latest-heading" className="text-xl font-bold text-fg">
          Lo último en OPIN
        </h2>
        <Link
          to="/opin"
          className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-brand hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          Ver todo
          <ArrowRightIcon className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <div className="mt-4">
        <ResourceView
          compact
          resource={{ ...opin, streamError: null }}
          empty={{ title: 'Todavía no hay publicaciones en OPIN', description: 'Cuando la comunidad publique, aparecerá aquí.' }}
        >
          {(page) => (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
              {page.items.slice(0, 4).map((post: OpinPostVM) => (
                <OpinCompactDashboardCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </ResourceView>
      </div>
    </section>
  );
}

/** Tarjeta lateral «Mensajes sin leer» — sólo montada cuando chat privado o solicitudes están certificados. */
function UnreadMessagesCard({ limit }: { limit: number }) {
  const conversations = useOp('privateChat.list', { cursor: null, limit });
  const requests = useOp('requests.list', { direction: 'incoming', cursor: null, limit });
  const unread = conversations.status === 'populated' && conversations.data
    ? conversations.data.items.filter((c: ConversationVM) => c.unreadCount > 0).slice(0, 3)
    : [];
  const pending = requests.status === 'populated' && requests.data
    ? requests.data.items.filter((r: PrivateRequestVM) => r.status === 'pending').slice(0, 2)
    : [];

  if (unread.length === 0 && pending.length === 0) return null;

  return (
    <section aria-labelledby="unread-heading" className="rounded-[20px] border border-line bg-surface p-2">
      <div className="flex items-center justify-between px-3 pb-1 pt-2">
        <h2 id="unread-heading" className="text-base font-bold text-fg">
          Mensajes sin leer
        </h2>
        <Link
          to="/chat/privados"
          className="rounded-md text-sm font-semibold text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          Abrir
        </Link>
      </div>
      <ul>
        {pending.map((r) => (
          <li key={r.id}>
            <Link
              to="/chat/privados"
              className="flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors duration-150 hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <PhotoAvatar photo={r.counterparty.photo} name={r.counterparty.displayName} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold text-fg">{r.counterparty.displayName}</span>
                <span className="flex items-center gap-1 truncate text-sm text-fg-muted">
                  <SendIcon className="h-3 w-3 shrink-0 text-accent-strong" aria-hidden />
                  Quiere ponerse en contacto contigo
                </span>
              </span>
              <Clock3Icon className="h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />
            </Link>
          </li>
        ))}
        {unread.map((c) => (
          <li key={c.id}>
            <Link
              to="/chat/privados/$threadId"
              params={{ threadId: c.id }}
              className="flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors duration-150 hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <PhotoAvatar photo={c.counterparty.photo} name={c.counterparty.displayName} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-bold text-fg">{c.counterparty.displayName}</span>
                <span className="block truncate text-sm text-fg-muted">{c.lastMessage?.content ?? 'Conversación disponible'}</span>
              </span>
              <span
                aria-label={`${c.unreadCount} mensajes sin leer`}
                className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-strong px-1.5 text-[11px] font-bold text-white"
              >
                {c.unreadCount}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Tarjeta lateral «Salas de chat» — copia fiel de Magic Patterns `Home.tsx`, conectada a `rooms.list` real. */
function RoomsCard({ resource }: { resource: Resource<{ items: RoomVM[] }> }) {
  const singleRoom = resource.status === 'populated' && resource.data?.items.length === 1;
  if (singleRoom) return null;

  return (
    <section aria-labelledby="rooms-heading" className="rounded-[20px] border border-line bg-surface p-2">
      <div className="flex items-center justify-between px-3 pb-1 pt-2">
        <h2 id="rooms-heading" className="text-base font-bold text-fg">
          Salas de chat
        </h2>
        <Link
          to="/chat/salas"
          className="rounded-md text-sm font-semibold text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          Entrar
        </Link>
      </div>
      <ResourceView compact resource={resource} empty={{ title: 'No hay salas abiertas' }}>
        {(page) => (
          <ul>
            {page.items.map((r: RoomVM) => (
              <li key={r.id}>
                <Link
                  to="/chat/salas/$threadId"
                  params={{ threadId: r.id }}
                  className="flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors duration-150 hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-canvas text-fg-muted">
                    <HashIcon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-fg">{r.title}</span>
                    <span className="block truncate text-[13px] text-fg-subtle">
                      {r.description ?? 'Sala abierta para conversar.'}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </ResourceView>
    </section>
  );
}

/** Tarjeta lateral «Personas» conectada a `people.list` real con el mismo patrón visual de Magic Patterns. */
function PeopleCompactCard({ resource }: { resource: Resource<{ items: PersonVM[] }> }) {
  return (
    <section aria-labelledby="people-card-heading" className="rounded-[20px] border border-line bg-surface p-2">
      <div className="flex items-center justify-between px-3 pb-1 pt-2">
        <h2 id="people-card-heading" className="text-base font-bold text-fg">
          Personas
        </h2>
        <Link
          to="/personas"
          className="rounded-md text-sm font-semibold text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          Ver todo
        </Link>
      </div>
      <ResourceView compact resource={resource} empty={{ title: 'Aún no hay personas visibles' }}>
        {(page) => (
          <ul>
            {page.items.slice(0, 4).map((p: PersonVM) => {
              const comuna = displayComunaName(p.city);
              const row = (
                <>
                  <BlurredAvatar photo={p.photo} name={p.displayName} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-bold text-fg">{p.displayName}</span>
                    {comuna && <span className="block truncate text-sm text-fg-muted">{comuna}</span>}
                  </span>
                </>
              );
              return (
                <li key={p.id}>
                  {p.canOpenProfile ? (
                    <Link
                      to="/u/$personId"
                      params={{ personId: p.id }}
                      className="flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors duration-150 hover:bg-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                      {row}
                    </Link>
                  ) : (
                    <div className="flex items-center gap-3 rounded-2xl px-3 py-2.5">
                      {row}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </ResourceView>
    </section>
  );
}

function AhoraBody({ rules }: { rules: ProductRules }) {
  const presenceCertified = useCapability('presence.join').allowed;
  const opinCertified = useCapability('opin.list').allowed;
  const privateChatCertified = useCapability('privateChat.list').allowed || useCapability('requests.list').allowed;
  const systemMessagesCertified = useCapability('systemMessages.list').allowed && useCapability('systemMessages.markRead').allowed;

  const own = useOp('profile.getOwn', undefined as never);
  const people = useOp('people.list', { cursor: null, limit: rules.pageLimitMax });
  const rooms = useOp('rooms.list', { cursor: null, limit: rules.pageLimitMax });

  const name = own.status === 'populated' && own.data ? own.data.displayName : null;

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-5 md:px-6 md:py-8 lg:px-8">
      <h1 className="text-[26px] font-extrabold tracking-tight text-fg md:text-[32px]">
        Hola{name ? `, ${name}` : ''}
      </h1>
      <p className="mt-1 text-[15px] text-fg-muted">
        Esto es lo que está pasando en Chactivo.
      </p>

      <PeopleStrip resource={people} presenceCertified={presenceCertified} />

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-8">
          {reviewFull && ReviewNowExtras ? (
            <ReviewNowExtras />
          ) : (
            <>
              <EssencesNowSection />
              {opinCertified && <OpinLatestSection limit={rules.pageLimitMax} />}
            </>
          )}
        </div>

        <div className="flex flex-col gap-6">
          {systemMessagesCertified && <SystemUnreadMessagesCard />}
          {privateChatCertified && <UnreadMessagesCard limit={rules.pageLimitMax} />}
          <RoomsCard resource={rooms} />
          <PeopleCompactCard resource={people} />
        </div>
      </div>
    </div>
  );
}

function Ahora() {
  return <WithRules>{(rules) => <AhoraBody rules={rules} />}</WithRules>;
}
