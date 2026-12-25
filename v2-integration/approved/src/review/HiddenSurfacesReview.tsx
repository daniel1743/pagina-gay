import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeftIcon, ArrowRightIcon, BanIcon, FlagIcon, HeartIcon, HelpCircleIcon, MessageCircleIcon, MoreHorizontalIcon, PauseIcon, PencilIcon, PlayIcon, PlusIcon, Trash2Icon, UserIcon, XCircleIcon, XIcon } from 'lucide-react';
import type { OpinPostVM } from '@/contracts/models';
type ReviewNowDemo = import('./fixtures').ReviewNowDemo;
import { OpinActions, CommentActions } from '@/components/v2/OpinActions';
import { OpinCard, CommentItem, PageContainer, PageTitle, WithRules, Card } from '@/components/v2/views';
import { ResourceView } from '@/components/v2/ResourceView';
import { Button } from '@/components/v2/ui/Button';
import { Menu, type MenuItem } from '@/components/v2/ui/Menu';
import { Modal } from '@/components/v2/ui/Modal';
import { SegmentedTabs } from '@/components/v2/ui/SegmentedTabs';
import { Textarea } from '@/components/v2/ui/Textarea';
import { useOp } from '@/v2/runtime';
import { EssenceComposerSection, EssenceFeed, EssenceReplies } from '@/components/v2/Essences';
import { essencesPorts } from '@/proposals/essences';

const reviewNotice = 'Vista temporal de revisión · datos ficticios QA_VISUAL_ONLY';

function ReviewNotice() {
  return <p className="mb-5 rounded-xl border border-warning/30 bg-warning-soft px-4 py-3 text-sm text-warning-strong">{reviewNotice}</p>;
}

export function useReviewDemo() {
  const [demo, setDemo] = useState<ReviewNowDemo | null>(null);
  useEffect(() => {
    let alive = true;
    void import('./fixtures').then(({ makeFixtures, readReviewState }) => {
      if (alive) setDemo(makeFixtures(readReviewState(window.location.search)).demo);
    });
    return () => { alive = false; };
  }, []);
  return demo;
}

type OpinReviewFilter = 'Todos' | 'Esencias' | 'Siguiendo' | 'Mis OPIN' | 'Conversar' | 'Amistad' | 'Planes' | 'Esta noche' | 'Deporte' | 'Cultura';
const OPIN_FILTERS: OpinReviewFilter[] = ['Todos', 'Esencias', 'Siguiendo', 'Mis OPIN', 'Conversar', 'Amistad', 'Planes', 'Esta noche', 'Deporte', 'Cultura'];

function ReviewReportDialog({ target, onClose, onNotice }: { target: ReviewNowDemo['opin'][number] | null; onClose: () => void; onNotice: (message: string) => void }) {
  const [category, setCategory] = useState('');
  const [details, setDetails] = useState('');
  return <Modal open={!!target} onClose={onClose} title="Reportar OPIN" hideClose>
    <div className="relative pb-2">
      <button type="button" aria-label="Cerrar" onClick={onClose} className="absolute -right-2 -top-2 flex h-11 w-11 items-center justify-center rounded-full text-fg-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><XIcon className="h-5 w-5" aria-hidden /></button>
      <WithRules>{(rules) => <div className="space-y-4 pt-2">
        <p className="text-sm text-fg-muted">La denuncia sólo se demuestra en esta vista; no se envía a backend.</p>
        <label className="block text-sm font-semibold text-fg">Motivo<select aria-label="Motivo" value={category} onChange={(event) => setCategory(event.target.value)} className="mt-2 block h-11 w-full rounded-lg border border-line bg-surface px-3 text-fg"><option value="">Selecciona un motivo</option>{rules.reportCategories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <Textarea label="Detalles" value={details} onChange={(event) => setDetails(event.target.value)} />
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button disabled={!rules.reportCategories.includes(category)} onClick={() => { onClose(); setCategory(''); setDetails(''); onNotice('Reporte no enviado: safety capability bloqueada.'); }}>Revisar reporte</Button></div>
      </div>}</WithRules>
    </div>
  </Modal>;
}

function ReviewBlockDialog({ target, onClose, onNotice }: { target: ReviewNowDemo['opin'][number] | null; onClose: () => void; onNotice: (message: string) => void }) {
  return <Modal open={!!target} onClose={onClose} title={`Bloquear a ${target?.authorDisplayName ?? ''}`} hideClose>
    <div className="relative space-y-4 pb-2">
      <button type="button" aria-label="Cerrar" onClick={onClose} className="absolute -right-2 -top-2 flex h-11 w-11 items-center justify-center rounded-full text-fg-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><XIcon className="h-5 w-5" aria-hidden /></button>
      <p className="pr-8 text-sm leading-relaxed text-fg-muted">La confirmación se muestra para inspección. No se persiste ningún bloqueo en esta demo.</p>
      <div className="flex justify-end gap-2"><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button variant="danger" onClick={() => { onClose(); onNotice('Bloqueo no enviado: safety capability bloqueada.'); }}>Confirmar bloqueo</Button></div>
    </div>
  </Modal>;
}

export function ReviewEssencesRail({ items, onNotice, action }: { items: ReviewNowDemo['essences']; onNotice: (message: string) => void; action?: React.ReactNode }) {
  return <section aria-labelledby="review-opin-essences" className="mt-6">
    <div className="mb-3 flex items-center justify-between gap-3"><h2 id="review-opin-essences" className="text-[17px] font-bold tracking-tight text-fg">Esencias</h2>{action ?? <span className="text-[13px] text-fg-subtle">Efímeras · desaparecen solas</span>}</div>
    <div className="no-scrollbar -mx-4 flex min-w-0 gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      <button type="button" onClick={() => onNotice('El compositor de Esencias permanece en review; no publica en backend.')} className="flex w-[168px] shrink-0 flex-col items-start gap-3 rounded-2xl border border-dashed border-line-strong bg-surface p-3.5 text-left hover:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><span className="relative"><img src={items[0]?.author.demoAvatar} alt="" className="h-11 w-11 rounded-full object-cover" /><span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-brand text-white ring-2 ring-surface"><PlusIcon className="h-3.5 w-3.5" aria-hidden /></span></span><span className="text-sm font-semibold text-fg">Tu esencia</span><span className="text-[13px] leading-snug text-fg-subtle">Cuenta cómo estás ahora</span></button>
      {items.filter((item) => !item.isOwn).map((item) => <button type="button" key={item.id} onClick={() => onNotice(`Esencia de ${item.author.displayName} seleccionada (review).`)} className="flex w-[208px] shrink-0 flex-col gap-2.5 rounded-2xl border border-line bg-surface p-3.5 text-left hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><span className="flex items-center gap-2"><span className="relative shrink-0 rounded-full p-0.5 ring-2 ring-accent"><img src={item.author.demoAvatar} alt="" className="h-9 w-9 rounded-full object-cover" />{item.author.presence === 'online' && <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-surface" />}</span><span className="min-w-0"><span className="block truncate text-sm font-semibold text-fg">{item.author.displayName}</span><span className="block text-xs text-fg-subtle">{new Date(item.createdAt).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })}</span></span></span><span className="line-clamp-3 text-[13px] leading-snug text-fg-muted">{item.content}</span></button>)}
    </div>
  </section>;
}

export function ReviewOpinDemoCard({ post, onReport, onBlock, onNotice }: { post: ReviewNowDemo['opin'][number]; onReport: () => void; onBlock: () => void; onNotice: (message: string) => void }) {
  const [liked, setLiked] = useState(post.myLike);
  const [likeCount, setLikeCount] = useState(post.likeSummary.currentCount);
  const navigate = useNavigate();
  const own = post.demoIsOwn;
  const status = post.demoStatus === 'paused' ? 'Pausado' : 'Activo';
  const ownItems: Array<MenuItem | 'separator'> = [
    { label: 'Editar', icon: PencilIcon, onSelect: () => onNotice('Editar OPIN está disponible sólo como anatomía review.') },
    { label: post.demoStatus === 'paused' ? 'Reanudar' : 'Pausar', icon: post.demoStatus === 'paused' ? PlayIcon : PauseIcon, onSelect: () => onNotice(`${post.demoStatus === 'paused' ? 'Reanudar' : 'Pausar'} OPIN no se persiste en review.`) },
    { label: 'Cerrar', icon: XCircleIcon, onSelect: () => onNotice('Cerrar OPIN no se persiste en review.') },
    'separator',
    { label: 'Eliminar', icon: Trash2Icon, tone: 'danger', onSelect: () => onNotice('Eliminar OPIN no se persiste en review.') },
  ];
  const otherItems: Array<MenuItem | 'separator'> = [
    { label: 'Ver perfil', icon: UserIcon, onSelect: () => { if (post.authorProfileId) void navigate({ to: '/u/$personId', params: { personId: post.authorProfileId } }); } },
    { label: 'Reportar OPIN', icon: FlagIcon, onSelect: onReport },
    { label: `Bloquear a ${post.authorDisplayName}`, icon: BanIcon, tone: 'danger', onSelect: onBlock },
  ];
  return <article data-review-opin-card className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-e1">
    {post.demoImage && <img src={post.demoImage} alt="" className="h-44 w-full object-cover" />}
    <div className="flex flex-1 flex-col p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="relative shrink-0"><img src={post.demoAvatar} alt="" className="h-11 w-11 rounded-full object-cover" />{post.demoPresence === 'online' && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-success ring-2 ring-surface" aria-label="En línea" />}</span>
        <div className="min-w-0 flex-1"><p className="truncate text-[15px] font-semibold text-fg">{own ? 'Tú' : `${post.authorDisplayName}, ${post.demoAge}`}</p><p className="truncate text-[13px] text-fg-subtle">{post.demoNeighborhood} · {post.demoRelativeTime}</p></div>
        <div className="flex shrink-0 items-center gap-1"><span className="rounded-md bg-brand-soft px-2 py-1 text-[11px] font-semibold text-brand-strong">{post.demoCategory}</span><Menu label="Opciones del OPIN" align="end" items={own ? ownItems : otherItems} trigger={({ onClick, 'aria-expanded': expanded }) => <button type="button" aria-label="Opciones del OPIN" aria-haspopup="menu" aria-expanded={expanded} onClick={onClick} className="flex h-11 w-11 items-center justify-center rounded-full text-fg-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><MoreHorizontalIcon className="h-5 w-5" aria-hidden /></button>} /></div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2"><span className={`rounded-md px-2 py-1 text-[11px] font-bold ${post.demoStatus === 'paused' ? 'bg-warning-soft text-warning' : 'bg-success-soft text-success'}`}>{status}</span>{post.demoTags.map((tag) => <span key={tag} className="rounded-full bg-surface-muted px-2 py-1 text-[11px] font-semibold text-fg-muted">{tag}</span>)}</div>
      <Link to="/opin/$opinId" params={{ opinId: post.id }} className="mt-3 block text-lg font-bold tracking-tight text-fg hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">{post.demoTitle}</Link>
      <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-fg-muted">{post.content}</p>
      <div className="mt-auto flex flex-wrap items-center gap-1 pt-4">
        <button type="button" aria-pressed={liked} aria-label={liked ? 'Quitar me gusta' : 'Me gusta'} onClick={() => { setLiked((value) => !value); setLikeCount((count) => count + (liked ? -1 : 1)); }} className={`inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${liked ? 'text-accent' : 'text-fg-muted hover:bg-surface-muted'}`}><HeartIcon className={`h-[18px] w-[18px] ${liked ? 'fill-current' : ''}`} aria-hidden />{likeCount}</button>
        <Link to="/opin/$opinId" params={{ opinId: post.id }} className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-fg-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><MessageCircleIcon className="h-[18px] w-[18px]" aria-hidden />{post.commentSummary.visibleCount}</Link>
        {!own && post.demoStatus === 'active' && <button type="button" onClick={() => onNotice('Mensaje privado no creado: private-chat contract bloqueado.')} className="ml-auto inline-flex min-h-11 items-center rounded-xl bg-brand px-3.5 text-sm font-semibold text-white hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">Escribir en privado</button>}
        {own && <span className="ml-auto text-[13px] font-medium text-fg-subtle">{post.demoStatus === 'paused' ? 'No visible en el feed' : 'Visible para todos'}</span>}
      </div>
    </div>
  </article>;
}

function matchesOpinFilter(post: ReviewNowDemo['opin'][number], filter: OpinReviewFilter) {
  if (filter === 'Todos') return true;
  if (filter === 'Esencias') return false;
  if (filter === 'Siguiendo') return !post.demoIsOwn;
  if (filter === 'Mis OPIN') return post.demoIsOwn;
  return post.demoFilter === filter;
}

export function ReviewOpinFeed() {
  const posts = useOp('opin.list', { mode: 'all', cursor: null, limit: 20 });
  const demo = useReviewDemo();
  const [filter, setFilter] = useState<OpinReviewFilter>('Todos');
  const [notice, setNotice] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<ReviewNowDemo['opin'][number] | null>(null);
  const [blockTarget, setBlockTarget] = useState<ReviewNowDemo['opin'][number] | null>(null);
  const demoVisible = demo ? demo.opin.filter((post) => matchesOpinFilter(post, filter)) : null;
  const fallbackVisible = demo ? null : posts.data?.items;
  return <>
    <PageContainer>
      <ReviewNotice />
      <PageTitle title="OPIN" description="Lo que la gente quiere hacer o conversar ahora." actions={<div className="flex items-center gap-2"><Link to="/opin/new" className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"><PlusIcon className="h-4 w-4" />Crear OPIN</Link><button type="button" aria-label="Cómo funciona OPIN" onClick={() => setNotice('OPIN conecta intenciones con conversaciones privadas; esta ayuda es sólo review.')} className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-fg-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><HelpCircleIcon className="h-5 w-5" aria-hidden /></button></div>} />
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:overflow-visible sm:px-0"><SegmentedTabs ariaLabel="Filtro de OPIN" value={filter} onChange={setFilter} items={OPIN_FILTERS.map((label) => ({ id: label, label, badge: label === 'Todos' ? 6 : undefined }))} /></div>
      {demo && <ReviewEssencesRail items={demo.essences} onNotice={setNotice} />}
      {notice && <p role="status" className="mt-4 rounded-xl border border-brand/20 bg-brand-soft px-3 py-2.5 text-sm text-brand-strong">{notice}</p>}
      <ResourceView resource={posts} empty={{ title: 'Todavía no hay OPIN', description: 'La vista QA puede cambiarse a un estado vacío desde el harness.' }}>
        {() => demoVisible && demoVisible.length > 0 ? <div className="mt-6 grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">{demoVisible.map((post) => <ReviewOpinDemoCard key={post.id} post={post} onReport={() => setReportTarget(post)} onBlock={() => setBlockTarget(post)} onNotice={setNotice} />)}</div> : fallbackVisible && fallbackVisible.length > 0 ? <div className="mt-6 grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">{fallbackVisible.map((post) => <OpinCard key={post.id} post={post} />)}</div> : <div className="mt-6 rounded-2xl border border-line bg-surface-muted px-4 py-8 text-center text-sm text-fg-muted">Este filtro no tiene publicaciones demo todavía.</div>}
      </ResourceView>
    </PageContainer>
    <ReviewReportDialog target={reportTarget} onClose={() => setReportTarget(null)} onNotice={setNotice} />
    <ReviewBlockDialog target={blockTarget} onClose={() => setBlockTarget(null)} onNotice={setNotice} />
  </>;
}

export function ReviewOpinDetail({ opinId }: { opinId: string }) {
  const post = useOp('opin.get', { postId: opinId });
  const comments = useOp('opin.listComments', { postId: opinId, cursor: null, limit: 20 });
  const navigate = useNavigate();
  return (
    <PageContainer className="max-w-3xl">
      <ReviewNotice />
      <Button variant="ghost" size="sm" leftIcon={<ArrowLeftIcon className="h-4 w-4" />} onClick={() => void navigate({ to: '/opin' })}>Volver a OPIN</Button>
      <div className="mt-4"><ResourceView resource={post} empty={{ title: 'OPIN no disponible' }}>{(p) => <Card className="p-4 sm:p-5"><OpinCard post={p} /><WithRules>{(rules) => <div className="mt-5"><OpinActions post={p} rules={rules} refresh={post.retry} /></div>}</WithRules></Card>}</ResourceView></div>
      <section className="mt-8" aria-labelledby="review-opin-comments">
        <h2 id="review-opin-comments" className="text-lg font-bold text-fg">Comentarios</h2>
        <ResourceView resource={comments} empty={{ title: 'Sin comentarios todavía' }}>{(page) => <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-surface px-4">{page.items.map((comment) => <CommentItem key={comment.id} c={comment}>{post.data ? <WithRules>{(rules) => <CommentActions comment={comment} post={post.data as OpinPostVM} rules={rules} refresh={comments.retry} />}</WithRules> : null}</CommentItem>)}</ul>}</ResourceView>
      </section>
    </PageContainer>
  );
}

export function ReviewOpinCreate() {
  const [kind, setKind] = useState<'opin' | 'esencia'>('opin');
  return (
    <PageContainer className="max-w-3xl">
      <ReviewNotice />
      <PageTitle title="Crear" description="Composición visual disponible para inspección; publicar permanece bloqueado por contrato." />
      <Card className="p-4 sm:p-5">
        <SegmentedTabs ariaLabel="Tipo de publicación" value={kind} onChange={setKind} items={[{ id: 'opin', label: 'OPIN' }, { id: 'esencia', label: 'Esencia' }]} />
        <div className="mt-5 space-y-4"><Textarea label={kind === 'opin' ? 'Cuéntalo' : 'Comparte una Esencia'} placeholder={kind === 'opin' ? 'Qué quieres hacer, dónde y cuándo…' : '¿Qué estás pensando?'} /><p className="rounded-xl bg-surface-muted px-3 py-2.5 text-sm text-fg-muted">Las mutaciones de este entorno devuelven BACKEND_NOT_READY y no escriben datos reales.</p><Button disabled>Publicar (solo revisión)</Button></div>
      </Card>
    </PageContainer>
  );
}

/**
 * Ahora (review): the two sections Magic places after the two-column header.
 * Reuses the same Essence rail and OPIN card anatomy as the OPIN feed so the
 * owner compares one representation, not a second invented one.
 */
export function ReviewNowExtras() {
  const demo = useReviewDemo();
  const [notice, setNotice] = useState<string | null>(null);
  if (!demo) return null;
  const posts = demo.opin.filter((post) => !post.demoIsOwn).slice(0, 3);
  return <>
    <ReviewEssencesRail items={demo.essences} onNotice={setNotice} action={<Link to="/opin" className="text-[13px] font-semibold text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">Ver OPIN</Link>} />
    <section aria-labelledby="ahora-opin" className="mt-10">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="ahora-opin" className="text-[17px] font-bold tracking-tight text-fg">OPIN para ti</h2>
        <Link to="/opin" className="inline-flex shrink-0 items-center gap-1 rounded-lg text-sm font-semibold text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">Ver todos <ArrowRightIcon className="h-4 w-4" aria-hidden /></Link>
      </div>
      {notice && <p role="status" className="mb-4 rounded-xl border border-brand/20 bg-brand-soft px-3 py-2.5 text-sm text-brand-strong">{notice}</p>}
      <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
        {posts.map((post) => <ReviewOpinDemoCard key={post.id} post={post} onReport={() => setNotice('Reporte no enviado: safety capability bloqueada.')} onBlock={() => setNotice('Bloqueo no enviado: safety capability bloqueada.')} onNotice={setNotice} />)}
      </div>
    </section>
  </>;
}

export function ReviewEssencesFeed() {
  return <PageContainer><ReviewNotice /><PageTitle title="Esencias" description="Publicaciones breves y temas para abrir conversación." /><EssenceComposerSection adapter={essencesPorts} /><WithRules>{(rules) => <EssenceFeed adapter={essencesPorts} limit={rules.pageLimitMax} />}</WithRules></PageContainer>;
}

export function ReviewEssenceDetail({ essenceId }: { essenceId: string }) {
  const detailAdapter = useMemo(() => ({ ...essencesPorts, listEssences: () => essencesPorts.getEssence({ essenceId }).then((r) => r.ok ? { ok: true as const, data: { items: [r.data], nextCursor: null } } : r) }), [essenceId]);
  return <PageContainer className="max-w-3xl"><ReviewNotice /><PageTitle title="Esencia" description="Detalle y respuestas de la publicación seleccionada." /><WithRules>{(rules) => <><EssenceFeed adapter={detailAdapter} limit={rules.pageLimitMax} /><div className="mt-6"><EssenceReplies essenceId={essenceId} adapter={essencesPorts} limit={rules.pageLimitMax} /></div></>}</WithRules></PageContainer>;
}
