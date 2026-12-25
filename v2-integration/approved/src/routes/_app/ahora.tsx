import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowRightIcon, Clock3Icon, MessageCircleIcon, MessagesSquareIcon, RotateCwIcon, SendIcon, SparklesIcon, UserRoundIcon } from 'lucide-react';
import type { AhoraSummary, ConversationVM, OpinPostVM, PersonVM, PhotoPresentation, PrivateRequestVM, ProductRules, Resource, RoomVM } from '@/contracts/models';
import { useCapability } from '@/v2/capability';
import { useOp } from '@/v2/runtime';
import { ResourceView } from '@/components/v2/ResourceView';
import { BlurredAvatar } from '@/components/v2/PhotoPresentation';
import { Avatar } from '@/components/v2/ui/Avatar';
import { StatePanel } from '@/components/v2/ui/StatePanel';
import { PageContainer, Card, OpinCard, PhotoAvatar, WithRules } from '@/components/v2/views';
import { BrandFire } from '@/components/v2/brand/BrandFire';
import { cn } from '@/lib/utils';
import { essencesPorts, type EssenceDTO } from '@/proposals/essences';
import { useProposalResource } from '@/v2/proposal';
import { devReviewActive, ReviewNowExtras } from 'virtual:chactivo-review';
import { displayComunaName } from '@/v2/comunas-chile';

export const Route = createFileRoute('/_app/ahora')({ head: () => ({ meta: [{ title: 'Ahora · Chactivo' }] }), component: Ahora });

const reviewFull = devReviewActive();

const LOADING: Resource<never> = { status: 'loading', data: null, error: null, scopeRevision: '' };
const linkCls = 'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg text-sm font-semibold text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

function Panel({ title, icon, action, children, className }: { title: string; icon?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <Card className={cn('p-5 sm:p-6', className)}><div className="mb-5 flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 whitespace-nowrap text-xl font-bold tracking-tight text-fg">{icon}{title}</h2>{action}</div>{children}</Card>;
}

function ResourceSection<T>({ resource, empty, children }: { resource: Resource<T> | null; empty: { title: string; description?: string }; children: (data: T) => React.ReactNode }) {
  return <ResourceView compact resource={resource ?? LOADING} empty={empty}>{children}</ResourceView>;
}

/**
 * Sección anidada de `ahora.getSummary`. Mientras el resumen carga muestra su
 * propio skeleton; si el resumen falló lo dice con el reintento real de la
 * lectura, sin heredar el error de otra sección.
 */
function SummarySection<T>({ source, summary, empty, children }: {
  source: Resource<T> | null;
  summary: Resource<AhoraSummary> & { retry: () => void };
  empty: { title: string; description?: string };
  children: (data: T) => React.ReactNode;
}) {
  if (source) return <ResourceView compact resource={{ ...source, retry: summary.retry }} empty={empty}>{children}</ResourceView>;
  if (summary.status === 'error') {
    return <StatePanel compact kind="pending" title="Aún no disponible" description="Esta sección depende de Ahora. Cuando responda, aparecerá aquí." action={summary.error?.retryable ? { label: 'Reintentar', onClick: summary.retry, icon: <RotateCwIcon className="h-4 w-4" /> } : undefined} />;
  }
  return <ResourceView compact resource={LOADING} empty={empty}>{children}</ResourceView>;
}

function PersonMark({ photo, name, online }: { photo: PhotoPresentation; name: string; online?: boolean }) {
  return <span className="relative inline-flex shrink-0"><BlurredAvatar photo={photo} name={name} size="lg" />{online && <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-success ring-2 ring-surface"><span className="sr-only">En línea</span></span>}</span>;
}

function ConversationCard({ conversation }: { conversation: ConversationVM }) {
  const last = conversation.lastMessage;
  return <article className="flex min-w-0 items-center gap-3 rounded-2xl bg-surface-muted p-3"><PhotoAvatar photo={conversation.counterparty.photo} name={conversation.counterparty.displayName} size="lg" /><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h3 className="truncate text-sm font-bold text-fg">{conversation.counterparty.displayName}</h3>{conversation.unreadCount > 0 && <span aria-label={`${conversation.unreadCount} mensajes sin leer`} className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-strong px-1.5 text-[11px] font-bold text-white">{conversation.unreadCount}</span>}</div><p className="mt-1 truncate text-[13px] text-fg-muted">{last?.content ?? 'Conversación disponible'}</p></div><MessageCircleIcon className="h-4 w-4 shrink-0 text-fg-subtle" aria-hidden /></article>;
}

function RequestCard({ request }: { request: PrivateRequestVM }) {
  return <article className="flex min-w-0 items-center gap-3 rounded-2xl bg-surface-muted p-3"><PhotoAvatar photo={request.counterparty.photo} name={request.counterparty.displayName} size="lg" /><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h3 className="truncate text-sm font-bold text-fg">{request.counterparty.displayName}</h3><span className="inline-flex h-5 items-center gap-1 rounded-full bg-accent-soft px-2 text-[11px] font-bold text-accent-strong"><SendIcon className="h-3 w-3" aria-hidden />Solicitud</span></div><p className="mt-1 truncate text-[13px] text-fg-muted">Quiere ponerse en contacto contigo.</p></div><Clock3Icon className="h-4 w-4 shrink-0 text-fg-subtle" aria-hidden /></article>;
}

function ContinuePanel({ conversations, requests, className }: { conversations: Resource<{ items: ConversationVM[] }> | null; requests: Resource<{ items: PrivateRequestVM[] }> | null; className?: string }) {
  const conv = conversations?.status === 'populated' && conversations.data ? conversations.data.items.slice(0, 2) : [];
  const req = requests?.status === 'populated' && requests.data ? requests.data.items.filter((x) => x.status === 'pending').slice(0, 2) : [];
  const known = conversations?.status === 'populated' || requests?.status === 'populated';
  return <Panel className={className} title="Continuar donde ibas" icon={<BrandFire size={18} />} action={<Link to="/chat/privados" className={linkCls}>Ver chat <ArrowRightIcon className="h-4 w-4" aria-hidden /></Link>}><div className="grid gap-3 md:grid-cols-2">{req.map((x) => <RequestCard key={x.id} request={x} />)}{conv.map((x) => <ConversationCard key={x.id} conversation={x} />)}{!known && <StatePanel compact kind="pending" title="Tus conversaciones aparecerán aquí" description="El servicio de chat todavía no está disponible." />}{known && req.length === 0 && conv.length === 0 && <StatePanel compact kind="empty" title="No hay conversaciones pendientes" description="Cuando alguien te escriba o envíe una solicitud, aparecerá aquí." />}</div></Panel>;
}

function PeoplePanel({ resource, presenceCertified, className }: { resource: Resource<{ items: PersonVM[] }> | null; presenceCertified: boolean; className?: string }) {
  const people = resource?.status === 'populated' && resource.data ? resource.data.items.filter((p) => p.presence === 'online').slice(0, 4) : [];
  const safeResource = presenceCertified ? resource : { status: 'empty' as const, data: { items: [] }, error: null, scopeRevision: '' };
  return <Panel className={className} title="Disponibles ahora" icon={<UserRoundIcon className="h-5 w-5 text-brand" aria-hidden />} action={<Link to="/personas" className={linkCls}>Ver Personas <ArrowRightIcon className="h-4 w-4" aria-hidden /></Link>}><ResourceSection resource={safeResource} empty={{ title: 'Nadie visible en línea ahora', description: 'La presencia sólo se muestra cuando está certificada.' }}>{() => people.length ? <ul aria-label="Personas disponibles ahora" className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">{people.map((p) => <li key={p.id}><Link to="/u/$personId" params={{ personId: p.id }} className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-surface-muted"><PersonMark photo={p.photo} name={p.displayName} online /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-fg">{p.displayName}</span><span className="block truncate text-xs text-fg-subtle">{displayComunaName(p.city) ?? 'Disponible'}</span></span></Link></li>)}</ul> : <StatePanel compact kind="empty" title="Nadie visible en línea ahora" description="Vuelve más tarde o revisa Personas." />}</ResourceSection></Panel>;
}

function EssencePreview({ resource }: { resource: Resource<{ items: EssenceDTO[] }> }) {
  return <Panel title="Esencias" icon={<SparklesIcon className="h-5 w-5 text-accent" aria-hidden />} action={<span className="text-[13px] font-semibold text-fg-muted">Próximamente</span>}><ResourceSection resource={resource} empty={{ title: 'Esencias todavía no disponibles', description: 'La superficie visual está preparada; el servicio permanece gated.' }}>{(page) => <div className="flex gap-3 overflow-x-auto pb-1">{page.items.slice(0, 3).map((e) => <article key={e.id} className="min-w-[240px] flex-1 rounded-2xl border border-line bg-surface-muted p-4"><div className="flex items-center gap-2"><Avatar name={e.author.displayName} size="sm" /><div className="min-w-0"><p className="truncate text-sm font-semibold text-fg">{e.author.displayName}</p><p className="text-[12px] text-fg-muted">{new Date(e.createdAt).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })}</p></div></div><p className="mt-3 line-clamp-3 text-sm leading-relaxed text-fg">{e.content}</p></article>)}</div>}</ResourceSection></Panel>;
}

/** `OPIN para ti` ocupa el lugar que Magic le da: después de Esencias. */
function OpinNowSection({ resource }: { resource: Resource<{ items: OpinPostVM[] }> | null }) {
  return <section aria-labelledby="ahora-opin">
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 id="ahora-opin" className="text-[17px] font-bold tracking-tight text-fg">OPIN para ti</h2>
      <Link to="/opin" className={linkCls}>Ver todos <ArrowRightIcon className="h-4 w-4" aria-hidden /></Link>
    </div>
    <ResourceSection resource={resource} empty={{ title: 'Todavía no hay OPIN para ti', description: 'Cuando haya publicaciones relevantes, aparecerán aquí.' }}>
      {(page) => page.items.length > 0 ? <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">{page.items.slice(0, 3).map((post) => <OpinCard key={post.id} post={post} />)}</div> : null}
    </ResourceSection>
  </section>;
}

function AhoraBody({ rules }: { rules: ProductRules }) {
  const presenceCertified = useCapability('presence.join').allowed;
  const opinCertified = useCapability('opin.list').allowed;
  const own = useOp('profile.getOwn', undefined as never);
  const summary = useOp('ahora.getSummary', undefined as never);
  const conversations = useOp('privateChat.list', { cursor: null, limit: rules.pageLimitMax });
  const requests = useOp('requests.list', { direction: 'incoming', cursor: null, limit: rules.pageLimitMax });
  const essences = useProposalResource((signal) => signal.aborted ? Promise.resolve({ ok: false as const, code: 'SERVICE_ERROR' as const, message: '', retryable: false }) : essencesPorts.listEssences({ filter: 'all', cursor: null, limit: 3 }), [rules.pageLimitMax]);
  const name = own.status === 'populated' && own.data ? own.data.displayName : null;
  const s: AhoraSummary | null = summary.status === 'populated' ? summary.data : null;
  const waiting = conversations.status === 'populated' && conversations.data ? conversations.data.items.reduce((n, c) => n + c.unreadCount, 0) : null;
  // Si chat privado o solicitudes no están certificados, la superficie no se
  // anuncia: no se promete una bandeja que todavía no existe (la regla de
  // aislamiento de superficies diferidas depende de esto).
  const chatKnown = conversations.status === 'populated' || requests.status === 'populated';
  const subtitle = !chatKnown ? 'Lo que está pasando en Chactivo en este momento.' : waiting && waiting > 0 ? `Tienes ${waiting} ${waiting === 1 ? 'conversación' : 'conversaciones'} esperando.` : 'Esto es lo que está pasando ahora.';
  return <PageContainer className="max-w-7xl space-y-6 sm:space-y-8"><header><h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-fg sm:text-[32px]">Hola{name ? `, ${name}` : ''}</h1><p className="mt-1 text-[15px] text-fg-muted">{subtitle}</p></header><div className={cn('grid items-start gap-5', chatKnown && presenceCertified && 'lg:grid-cols-[minmax(0,1fr)_360px]')}>{chatKnown && <ContinuePanel className="rounded-3xl" conversations={conversations} requests={requests} />}{presenceCertified && <PeoplePanel className="rounded-3xl" resource={s?.people ?? null} presenceCertified={presenceCertified} />}</div>{reviewFull && ReviewNowExtras ? <ReviewNowExtras /> : <><EssencePreview resource={essences} />{opinCertified && <OpinNowSection resource={s?.opin ?? null} />}</>}<section aria-labelledby="ahora-salas"><div className="mb-3 flex items-center justify-between"><h2 id="ahora-salas" className="text-xl font-bold tracking-tight text-fg">Salas con conversación</h2><Link to="/chat/salas" className={linkCls}>Ver salas <ArrowRightIcon className="h-4 w-4" aria-hidden /></Link></div><Card className="overflow-hidden"><SummarySection summary={summary} source={s?.rooms ?? null} empty={{ title: 'No hay salas abiertas' }}>{(page) => <ul className="divide-y divide-line">{page.items.map((r: RoomVM) => <li key={r.id}><Link to="/chat/salas/$threadId" params={{ threadId: r.id }} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-muted"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand"><MessagesSquareIcon className="h-[18px] w-[18px]" aria-hidden /></span><span className="min-w-0"><span className="block truncate text-sm font-bold text-fg">{r.title}</span><span className="block truncate text-[13px] text-fg-muted">{r.description ?? 'Sala abierta para conversar.'}</span></span></Link></li>)}</ul>}</SummarySection></Card></section></PageContainer>;
}

function Ahora() { return <WithRules>{(rules) => <AhoraBody rules={rules} />}</WithRules>; }
