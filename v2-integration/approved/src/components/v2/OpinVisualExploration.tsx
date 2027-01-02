import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  FlagIcon,
  ImageIcon,
  MailIcon,
  MessageCircleIcon,
  MessageSquareQuoteIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
} from 'lucide-react';
import type { OpinPostVM } from '@/contracts/models';
import { cn } from '@/lib/utils';
import { BrandFire } from './brand/BrandFire';
import { BlurredAvatar } from './PhotoPresentation';
import { TemporaryAvatarVisual } from './TemporaryAvatar';
import type { OpinSocialHandlers, OpinSocialPostMeta } from './OpinSocial';

const TRUNCATE_LIMIT = 180;
export const OPIN_VISUAL_PAGE_SIZE = 20;

/**
 * Catálogo visual de 5 reacciones (Opción A) mapeado 1-a-1 a las 5 claves
 * aceptadas por `public.product_rules.reactions` en QA (`like`, `love`, `laugh`, `wow`, `sad`).
 */
export const OPIN_REACTION_OPTIONS = [
  { key: 'wow', emoji: '🔥', label: 'Fuego' },
  { key: 'sad', emoji: '😈', label: 'Diablo' },
  { key: 'love', emoji: '❤️', label: 'Corazón' },
  { key: 'laugh', emoji: '😂', label: 'Risa' },
  { key: 'like', emoji: '👍', label: 'Pulgar arriba' },
] as const;

export type OpinReactionKey = (typeof OPIN_REACTION_OPTIONS)[number]['key'];

function formatShortDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleString('es-CL', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts.map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

/**
 * Dataset QA estrictamente visual local (`QA_VISUAL_ONLY`) para validar
 * textos cortos, textos largos con "Ver más", footer único y paginación de 20
 * OPIN por página sin tocar SQL, backend ni fotos privadas reales.
 */
export function createOpinVisualQaPosts(total = 45): {
  posts: OpinPostVM[];
  metaById: Record<string, OpinSocialPostMeta>;
} {
  const authors = [
    { name: 'Matías Valdés', role: 'Versátil activo', variant: 1 },
    { name: 'Sebastián Rojas', role: 'Activo', variant: 2 },
    { name: 'Tomás Fuentes', role: 'Pasivo', variant: 3 },
    { name: 'Diego Araya', role: 'Versátil', variant: 4 },
    { name: 'Nicolás Paredes', role: 'Versátil pasivo', variant: 5 },
    { name: 'Cristóbal Vega', role: 'Activo', variant: 6 },
    { name: 'Felipe Morales', role: 'Versátil', variant: 7 },
    { name: 'Andrés Silva', role: 'Pasivo', variant: 8 },
  ];

  const shortTexts = [
    '¿Alguien por Providencia con ganas de conversar un rato y salir por un café hoy en la tarde?',
    'Buscando buena conversación sin apuros, gente respetuosa y con ganas de conectar de verdad.',
    'Recién llegando a Santiago esta semana, abierto a conocer personas tranquilas para panoramas.',
    'Por aquí conectado un rato después del trabajo. Si hay buena onda, feliz de seguir por Inbox.',
  ];

  const longTexts = [
    'Llevo un tiempo buscando un espacio más tranquilo donde se pueda conversar de verdad antes de quedar. Me encanta salir a caminar por parques, tomar un buen café de especialidad, hablar de cine o series y conocer gente con buena disposición y respeto mutuo. Si te resuena este ritmo más pausado y claro, escríbeme directo al Inbox y coordinamos sin presiones.',
    'Este fin de semana quiero desconectarme un poco de la rutina y armar un panorama relajado en la ciudad. Valoro mucho la comunicación directa, la buena onda y que ambos estemos en la misma sintonía desde el principio. No busco vueltas ni perfiles vacíos, sino personas reales con ganas de compartir una conversación interesante o una salida espontánea.',
    'Me gusta combinar conversación previa con encuentros claros y respetuosos. Trabajo gran parte de la semana frente al computador, así que en las tardes y fines de semana disfruto salir al aire libre, entrenar un rato o simplemente conversar largo y tendido con alguien que tenga temas entretenidos y cero dramas.',
  ];

  const baseTime = Date.UTC(2026, 11, 31, 20, 0, 0);
  const posts: OpinPostVM[] = [];
  const metaById: Record<string, OpinSocialPostMeta> = {};

  for (let i = 0; i < total; i++) {
    const author = authors[i % authors.length]!;
    const isLong = i % 2 === 1;
    const content = isLong
      ? longTexts[i % longTexts.length]!
      : shortTexts[i % shortTexts.length]!;
    const id = `qa-opin-visual-${String(i + 1).padStart(2, '0')}`;

    posts.push({
      id,
      content,
      createdAt: new Date(baseTime - i * 25 * 60_000).toISOString(),
      editedAt: null,
      isHistorical: false,
      displayState: 'live',
      discussionState: 'open',
      discussionActivityAt: null,
      authorDisplayName: author.name,
      authorAvatarPresentation: { kind: 'none', alt: author.name, photoVersion: null },
      authorProfileId: `qa-user-${(i % authors.length) + 1}`,
      attribution: 'canonical',
      roleBadge: author.role,
      canOpenAuthorProfile: false,
      canRequestPrivateChat: false,
      canStartPrivateChat: false,
      canComment: true,
      canReact: true,
      canLike: false,
      canFavorite: false,
      canShare: false,
      canEdit: false,
      canRemove: false,
      canReport: true,
      isFavorited: false,
      myLike: false,
      myReactions: [],
      likeSummary: { currentCount: 0, historicalCount: null, historicalCountVerified: false },
      reactionSummary: i % 3 === 0 ? [{ reaction: 'spark', currentCount: (i % 5) + 1, historicalCount: null, historicalCountVerified: false }] : [],
      commentSummary: { visibleCount: i % 4 === 0 ? (i % 3) + 1 : 0, hasMore: false },
    });

    metaById[id] = { temporaryAvatarVariant: author.variant };
  }

  return { posts, metaById };
}

/**
 * Panel lateral 25% (`profile-blurred`, fallback `temporary-avatar`, luego iniciales).
 * Acompaña naturalmente la altura de la tarjeta sin altura fija que rompa textos largos.
 * Nunca expone `profile-original` ni fotos grandes de publicaciones.
 */
function ProfileBlurredMediaPane({
  post,
  temporaryAvatarVariant,
}: {
  post: OpinPostVM;
  temporaryAvatarVariant?: number | null;
}) {
  const fallback = temporaryAvatarVariant ? (
    <TemporaryAvatarVisual
      variant={temporaryAvatarVariant}
      size="xl"
      className="h-full w-full rounded-none border-0"
    />
  ) : (
    <div
      aria-hidden="true"
      className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-soft via-surface-muted to-surface text-2xl font-extrabold tracking-tight text-brand/70 select-none"
    >
      {initialsOf(post.authorDisplayName)}
    </div>
  );

  return (
    <div
      data-opin-media-pane="profile-blurred"
      className="relative min-h-[140px] w-full overflow-hidden rounded-b-2xl border-t border-line/60 bg-surface-muted sm:min-h-[180px] sm:self-stretch sm:rounded-b-none sm:rounded-r-2xl sm:border-l sm:border-t-0"
    >
      {post.authorAvatarPresentation.kind === 'blurred' ? (
        <div className="h-full w-full [&_span]:h-full [&_span]:w-full [&_span]:rounded-none">
          <BlurredAvatar
            photo={post.authorAvatarPresentation}
            name={post.authorDisplayName}
            size="xl"
            fallback={fallback}
          />
        </div>
      ) : (
        fallback
      )}
      <span className="pointer-events-none absolute bottom-2 right-2 rounded-full bg-slate-950/65 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
        Blur seguro
      </span>
    </div>
  );
}

/**
 * Panel lateral 25% del Prototipo B (OPIN_POST_MEDIA_FUTURE).
 * Placeholder visual controlado sin backend, sin SQL, sin R2 y sin fotos reales de prueba.
 */
function PostMediaFuturePlaceholderPane() {
  return (
    <div
      data-opin-media-pane="post-media-future"
      className="relative flex min-h-[140px] w-full flex-col items-center justify-center gap-2 border-t border-dashed border-brand/30 bg-gradient-to-br from-brand-soft/45 via-surface-muted/70 to-surface p-3 text-center sm:min-h-[180px] sm:self-stretch sm:border-l sm:border-t-0"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand/25 bg-surface text-brand shadow-xs">
        <ImageIcon className="h-5 w-5" aria-hidden />
      </span>
      <span className="rounded-full border border-brand/25 bg-brand-soft px-2 py-0.5 text-[10px] font-bold tracking-wide text-brand">
        FUTURA_FASE_MEDIA_OPIN
      </span>
      <p className="max-w-[140px] text-[11px] leading-snug text-fg-muted">
        Placeholder visual para foto propia de publicación
      </p>
    </div>
  );
}

function CardTextColumn({
  post,
  currentUserId,
  activeReactions,
  onToggleReaction,
  onOpenComments,
  onToggleInbox,
  onReportPost,
  onEditPost,
  onRemovePost,
}: {
  post: OpinPostVM;
  currentUserId?: string | null;
  activeReactions?: ReadonlySet<string>;
  onToggleReaction?: (postId: string, reaction: OpinReactionKey) => void;
  onOpenComments?: (postId: string) => void;
  onToggleInbox?: (postId: string) => void;
  onReportPost?: (postId: string) => void;
  onEditPost?: (postId: string) => void;
  onRemovePost?: (postId: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reactionsOpen, setReactionsOpen] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const reactionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen && !reactionsOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuOpen && menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
      if (reactionsOpen && reactionsRef.current && !reactionsRef.current.contains(e.target as Node)) setReactionsOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setReactionsOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen, reactionsOpen]);

  const isLong = post.content.length > TRUNCATE_LIMIT;
  const isOwn = Boolean(currentUserId && post.authorProfileId && currentUserId === post.authorProfileId);
  const canOpenProfile = post.attribution !== 'historical_snapshot' && post.canOpenAuthorProfile && Boolean(post.authorProfileId);
  const reactionCounts = new Map(post.reactionSummary.map((item) => [item.reaction, item.currentCount || 0]));
  const totalReactions = post.reactionSummary.reduce((acc, item) => acc + (item.currentCount || 0), 0);
  const topEmojis = OPIN_REACTION_OPTIONS.filter((opt) => (reactionCounts.get(opt.key) ?? 0) > 0)
    .slice(0, 3)
    .map((opt) => opt.emoji)
    .join('');

  const handleVisualOrCallback = (label: string, callback?: (id: string) => void) => {
    if (callback) {
      callback(post.id);
      return;
    }
    setActionNotice(`${label} · Vista previa visual local (sin persistencia)`);
  };

  return (
    <div data-opin-text-pane="75" className="flex min-w-0 flex-col justify-between p-4 sm:p-5">
      <div>
        {/* Cabecera limpia con menú secundario para Denunciar */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              {canOpenProfile && post.authorProfileId ? (
                <Link
                  to="/u/$personId"
                  params={{ personId: post.authorProfileId }}
                  className="truncate text-[15.5px] font-bold text-fg hover:underline"
                >
                  {post.authorDisplayName}
                </Link>
              ) : (
                <p className="truncate text-[15.5px] font-bold text-fg">{post.authorDisplayName}</p>
              )}
              {post.roleBadge && (
                <span className="rounded-full border border-brand/20 bg-brand-soft/60 px-2 py-0.5 text-[10.5px] font-semibold text-brand">
                  {post.roleBadge}
                </span>
              )}
            </div>
            <time dateTime={post.createdAt} className="mt-0.5 block text-[12px] text-fg-muted">
              {formatShortDate(post.createdAt)}
            </time>
          </div>

          {(post.canReport || (isOwn && (onEditPost || onRemovePost))) && (
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label={`Más opciones para publicación de ${post.authorDisplayName}`}
                onClick={() => setMenuOpen((prev) => !prev)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <MoreHorizontalIcon className="h-4 w-4" aria-hidden />
              </button>
              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Opciones de publicación"
                  data-opin-secondary-menu
                  className="absolute right-0 z-20 mt-1.5 w-48 overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-e2"
                >
                  {isOwn && onEditPost && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onEditPost(post.id);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-fg transition-colors hover:bg-surface-muted"
                    >
                      <PencilIcon className="h-3.5 w-3.5 text-fg-muted" aria-hidden />
                      <span>Editar publicación</span>
                    </button>
                  )}
                  {isOwn && onRemovePost && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onRemovePost(post.id);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-danger transition-colors hover:bg-danger/10"
                    >
                      <Trash2Icon className="h-3.5 w-3.5" aria-hidden />
                      <span>Eliminar publicación</span>
                    </button>
                  )}
                  {post.canReport && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        handleVisualOrCallback('Denunciar', onReportPost);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-fg transition-colors hover:bg-surface-muted"
                    >
                      <FlagIcon className="h-3.5 w-3.5 text-fg-muted" aria-hidden />
                      <span>Denunciar</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Texto principal (75% de peso visual) que crece naturalmente con Ver más */}
        <p
          className={cn(
            'mt-3 whitespace-pre-wrap break-words text-[15px] leading-[1.65] text-fg',
            isLong && !expanded && 'line-clamp-3',
          )}
        >
          {post.content}
        </p>
        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="mt-1.5 text-xs font-semibold text-brand hover:underline"
          >
            {expanded ? 'Ver menos' : 'Ver más'}
          </button>
        )}
      </div>

      {/* Único footer inferior: Reacciones · Respuestas · Enviar al Inbox (acción primaria) */}
      <footer
        data-opin-card-footer
        className="mt-5 flex flex-wrap items-center gap-2 border-t border-line/70 pt-3.5"
      >
        <div ref={reactionsRef} className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={reactionsOpen}
            onClick={() => setReactionsOpen((prev) => !prev)}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors',
              activeReactions && activeReactions.size > 0
                ? 'border-brand/40 bg-brand-soft/60 text-brand'
                : 'border-line bg-surface text-fg hover:bg-surface-muted',
            )}
          >
            <BrandFire size={13} className="shrink-0" />
            <span className="tabular-nums">
              {totalReactions > 0
                ? `Reacciones ${topEmojis ? `${topEmojis} ` : ''}(${totalReactions})`
                : 'Reacciones'}
            </span>
          </button>

          {reactionsOpen && (
            <div
              role="menu"
              aria-label="Elegir reacción"
              data-opin-reaction-picker
              className="absolute bottom-full left-0 z-30 mb-2 flex items-center gap-1 rounded-2xl border border-line bg-surface p-1.5 shadow-e2"
            >
              {OPIN_REACTION_OPTIONS.map((opt) => {
                const count = reactionCounts.get(opt.key) ?? 0;
                const isActive = Boolean(activeReactions?.has(opt.key));
                return (
                  <button
                    key={opt.key}
                    type="button"
                    role="menuitem"
                    aria-label={`${opt.label}${count > 0 ? ` (${count})` : ''}`}
                    aria-pressed={isActive}
                    title={opt.label}
                    onClick={() => {
                      setReactionsOpen(false);
                      if (onToggleReaction) {
                        onToggleReaction(post.id, opt.key);
                      } else {
                        setActionNotice(`${opt.emoji} ${opt.label} · Vista previa visual local (sin persistencia)`);
                      }
                    }}
                    className={cn(
                      'inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-xl px-2 text-base transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                      isActive
                        ? 'bg-brand-soft ring-1 ring-brand/40'
                        : 'hover:bg-surface-muted',
                    )}
                  >
                    <span aria-hidden="true">{opt.emoji}</span>
                    {count > 0 && (
                      <span className="text-[11px] font-bold tabular-nums text-fg-muted">{count}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => handleVisualOrCallback('Respuestas', onOpenComments)}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-fg transition-colors hover:bg-surface-muted"
        >
          <MessageCircleIcon className="h-3.5 w-3.5 text-brand" aria-hidden />
          <span className="tabular-nums">
            {post.commentSummary.visibleCount > 0
              ? `Respuestas (${post.commentSummary.visibleCount})`
              : 'Respuestas'}
          </span>
        </button>

        {!isOwn && (
          <button
            type="button"
            data-opin-primary-action="inbox"
            onClick={() => handleVisualOrCallback('Enviar al Inbox', onToggleInbox)}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-brand px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:ml-auto sm:w-auto"
          >
            <MailIcon className="h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>Enviar al Inbox</span>
          </button>
        )}
      </footer>

      {actionNotice && (
        <p role="status" className="mt-2 text-[11.5px] font-medium text-brand">
          {actionNotice}
        </p>
      )}
    </div>
  );
}

/**
 * Variante compacta fiel al diseño 75/25 (`OPIN_PROFILE_BLURRED_CARD`)
 * exclusiva para la sección «Lo último en OPIN» del tablero `/ahora`.
 */
export function OpinCompactDashboardCard({ post }: { post: OpinPostVM }) {
  const reactionCounts = new Map(post.reactionSummary.map((item) => [item.reaction, item.currentCount || 0]));
  const totalReactions = post.reactionSummary.reduce((acc, item) => acc + (item.currentCount || 0), 0);
  const topEmojis = OPIN_REACTION_OPTIONS.filter((opt) => (reactionCounts.get(opt.key) ?? 0) > 0)
    .slice(0, 3)
    .map((opt) => opt.emoji)
    .join('');
  const fallback = (
    <div
      aria-hidden="true"
      className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-soft via-surface-muted to-surface text-lg font-extrabold tracking-tight text-brand/70 select-none"
    >
      {initialsOf(post.authorDisplayName)}
    </div>
  );

  return (
    <Link
      to="/opin"
      aria-label={`Abrir publicación OPIN de ${post.authorDisplayName}`}
      className="group grid min-w-0 grid-cols-[minmax(0,3fr)_minmax(88px,1fr)] overflow-hidden rounded-2xl border border-line bg-surface shadow-e1 transition-shadow hover:shadow-e2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <div className="flex min-w-0 flex-col justify-between p-3.5">
        <div className="min-w-0">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-sm font-bold text-fg group-hover:text-brand transition-colors">
              {post.authorDisplayName}
            </p>
            <time dateTime={post.createdAt} className="shrink-0 text-[11px] text-fg-muted">
              {formatShortDate(post.createdAt)}
            </time>
          </div>
          <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-fg">
            {post.content}
          </p>
        </div>

        <footer className="mt-3 flex items-center gap-3 border-t border-line/60 pt-2 text-[11.5px] font-semibold text-fg-muted">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <BrandFire size={12} className="shrink-0" />
            <span>{topEmojis ? `${topEmojis} ${totalReactions}` : totalReactions}</span>
          </span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <MessageCircleIcon className="h-3.5 w-3.5 text-brand" aria-hidden />
            <span>{post.commentSummary.visibleCount}</span>
          </span>
        </footer>
      </div>

      <div
        data-opin-media-pane="profile-blurred"
        className="relative min-h-[116px] w-full overflow-hidden border-l border-line/60 bg-surface-muted self-stretch"
      >
        {post.authorAvatarPresentation.kind === 'blurred' ? (
          <div className="h-full w-full [&_span]:h-full [&_span]:w-full [&_span]:rounded-none">
            <BlurredAvatar
              photo={post.authorAvatarPresentation}
              name={post.authorDisplayName}
              size="lg"
              fallback={fallback}
            />
          </div>
        ) : (
          fallback
        )}
        <span className="pointer-events-none absolute bottom-1.5 right-1.5 rounded-full bg-slate-950/65 px-1.5 py-0.5 text-[9px] font-semibold text-white backdrop-blur-xs">
          Blur seguro
        </span>
      </div>
    </Link>
  );
}

/**
 * PROTOTIPO A — OPIN_PROFILE_BLURRED_CARD
 * Proporción 75% texto / 25% imagen (`profile-blurred`), amplia horizontalmente,
 * sin altura fija para textos largos, footer único (Reacciones, Respuestas, Enviar al Inbox)
 * y Denunciar en el menú secundario.
 */
export function OpinProfileBlurredCard({
  post,
  meta,
  currentUserId,
  activeReactions,
  onToggleReaction,
  onOpenComments,
  onToggleInbox,
  onReportPost,
  onEditPost,
  onRemovePost,
}: {
  post: OpinPostVM;
  meta?: OpinSocialPostMeta;
  currentUserId?: string | null;
  activeReactions?: ReadonlySet<string>;
  onToggleReaction?: (postId: string, reaction: OpinReactionKey) => void;
  onOpenComments?: (postId: string) => void;
  onToggleInbox?: (postId: string) => void;
  onReportPost?: (postId: string) => void;
  onEditPost?: (postId: string) => void;
  onRemovePost?: (postId: string) => void;
}) {
  return (
    <article
      data-opin-prototype="OPIN_PROFILE_BLURRED_CARD"
      aria-label={`Publicación OPIN de ${post.authorDisplayName}`}
      className="grid min-w-0 grid-cols-1 overflow-visible rounded-2xl border border-line bg-surface shadow-e1 transition-shadow hover:shadow-e2 sm:grid-cols-[minmax(0,3fr)_minmax(140px,1fr)]"
    >
      <CardTextColumn
        post={post}
        currentUserId={currentUserId}
        activeReactions={activeReactions}
        onToggleReaction={onToggleReaction}
        onOpenComments={onOpenComments}
        onToggleInbox={onToggleInbox}
        onReportPost={onReportPost}
        onEditPost={onEditPost}
        onRemovePost={onRemovePost}
      />
      <ProfileBlurredMediaPane post={post} temporaryAvatarVariant={meta?.temporaryAvatarVariant} />
    </article>
  );
}

/**
 * PROTOTIPO B — OPIN_POST_MEDIA_FUTURE
 */
export function OpinPostMediaFutureCard({
  post,
  currentUserId,
  activeReactions,
  onToggleReaction,
  onOpenComments,
  onToggleInbox,
  onReportPost,
}: {
  post: OpinPostVM;
  currentUserId?: string | null;
  activeReactions?: ReadonlySet<string>;
  onToggleReaction?: (postId: string, reaction: OpinReactionKey) => void;
  onOpenComments?: (postId: string) => void;
  onToggleInbox?: (postId: string) => void;
  onReportPost?: (postId: string) => void;
}) {
  return (
    <article
      data-opin-prototype="OPIN_POST_MEDIA_FUTURE"
      aria-label={`Publicación OPIN de ${post.authorDisplayName}`}
      className="grid min-w-0 grid-cols-1 overflow-visible rounded-2xl border border-line bg-surface shadow-e1 transition-shadow hover:shadow-e2 sm:grid-cols-[minmax(0,3fr)_minmax(140px,1fr)]"
    >
      <CardTextColumn
        post={post}
        currentUserId={currentUserId}
        activeReactions={activeReactions}
        onToggleReaction={onToggleReaction}
        onOpenComments={onOpenComments}
        onToggleInbox={onToggleInbox}
        onReportPost={onReportPost}
      />
      <PostMediaFuturePlaceholderPane />
    </article>
  );
}

export function OpinVisualPagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize = OPIN_VISUAL_PAGE_SIZE,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
}) {
  if (totalItems === 0) return null;
  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(currentPage * pageSize, totalItems);
  const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1);

  return (
    <nav
      aria-label="Paginación de OPIN"
      data-opin-pagination
      className="mt-8 flex flex-col items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3.5 shadow-e1 sm:flex-row"
    >
      <p className="text-xs font-medium text-fg-muted">
        Mostrando <span className="font-semibold text-fg">{start}–{end}</span> de{' '}
        <span className="font-semibold text-fg">{totalItems}</span> OPIN · Página{' '}
        <span className="font-semibold text-fg">{currentPage}</span> de{' '}
        <span className="font-semibold text-fg">{totalPages}</span>
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="inline-flex h-9 items-center gap-1 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-fg transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeftIcon className="h-3.5 w-3.5" aria-hidden />
          <span>Anterior</span>
        </button>

        {pages.map((page) => {
          const active = page === currentPage;
          return (
            <button
              key={page}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onPageChange(page)}
              className={cn(
                'inline-flex h-9 min-w-9 items-center justify-center rounded-xl border px-2.5 text-xs font-semibold tabular-nums transition-colors',
                active
                  ? 'border-brand bg-brand text-white shadow-xs'
                  : 'border-line bg-surface text-fg hover:bg-surface-muted',
              )}
            >
              {page}
            </button>
          );
        })}

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="inline-flex h-9 items-center gap-1 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-fg transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span>Siguiente</span>
          <ChevronRightIcon className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    </nav>
  );
}

export type OpinPrototypeVariant = 'OPIN_PROFILE_BLURRED_CARD' | 'OPIN_POST_MEDIA_FUTURE';

/**
 * Muro visual OPIN 75/25 con tarjetas amplias, crecimiento vertical natural,
 * footer único (Reacciones · Respuestas · Enviar al Inbox), Denunciar en menú
 * secundario y paginación visual de 20 OPIN por página.
 */
export function OpinVisualMediaExploration({
  posts,
  initialVariant = 'OPIN_PROFILE_BLURRED_CARD',
  postMetaById,
  currentUserId,
  activeReactionsByPost,
  pageSize = OPIN_VISUAL_PAGE_SIZE,
  qaVisualMode = false,
  onOpenComposer,
  onToggleReaction,
  onOpenComments,
  onToggleInbox,
  onReportPost,
  onEditPost,
  onRemovePost,
}: {
  posts: readonly OpinPostVM[];
  initialVariant?: OpinPrototypeVariant;
  postMetaById?: OpinSocialHandlers['postMetaById'];
  currentUserId?: string | null;
  activeReactionsByPost?: Readonly<Record<string, ReadonlySet<string>>>;
  pageSize?: number;
  qaVisualMode?: boolean;
  onOpenComposer?: () => void;
  onToggleReaction?: (postId: string, reaction: OpinReactionKey) => void;
  onOpenComments?: (postId: string) => void;
  onToggleInbox?: (postId: string) => void;
  onReportPost?: (postId: string) => void;
  onEditPost?: (postId: string) => void;
  onRemovePost?: (postId: string) => void;
}) {
  const [variant] = useState<OpinPrototypeVariant>(initialVariant);
  const [currentPage, setCurrentPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(posts.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pagePosts = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return posts.slice(start, start + pageSize);
  }, [posts, safePage, pageSize]);

  const handlePageChange = (next: number) => {
    const clamped = Math.max(1, Math.min(totalPages, next));
    setCurrentPage(clamped);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <section
      aria-label="Muro visual de OPIN 75/25"
      className="mx-auto w-full max-w-[1360px] px-3 pb-24 pt-5 sm:px-6 lg:px-8"
    >
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line/70 pb-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <MessageSquareQuoteIcon className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-[24px] font-extrabold tracking-tight text-fg sm:text-[28px]">OPIN</h1>
            <p className="text-[13.5px] text-fg-muted">
              Publicaciones sociales · 75% texto / 25% avatar difuminado · {pageSize} por página.
            </p>
          </div>
        </div>

        {qaVisualMode && (
          <span className="rounded-full border border-brand/25 bg-brand-soft px-3 py-1 text-[11px] font-bold tracking-wide text-brand">
            QA_VISUAL_ONLY · {posts.length} OPIN
          </span>
        )}
      </header>

      {pagePosts.length === 0 ? (
        <div className="mx-auto max-w-lg rounded-2xl border border-line bg-surface p-8 text-center shadow-e1">
          <p className="text-base font-bold text-fg">Sin publicaciones cargadas</p>
          <p className="mt-1 text-sm text-fg-muted">
            Cuando existan publicaciones disponibles, aparecerán aquí organizadas de {pageSize} en {pageSize}.
          </p>
        </div>
      ) : (
        <>
          <ul
            data-opin-exploration-grid
            className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2"
          >
            {pagePosts.map((post) => (
              <li key={post.id} className="min-w-0">
                {variant === 'OPIN_PROFILE_BLURRED_CARD' ? (
                  <OpinProfileBlurredCard
                    post={post}
                    meta={postMetaById?.[post.id]}
                    currentUserId={currentUserId}
                    activeReactions={activeReactionsByPost?.[post.id]}
                    onToggleReaction={onToggleReaction}
                    onOpenComments={onOpenComments}
                    onToggleInbox={onToggleInbox}
                    onReportPost={onReportPost}
                    onEditPost={onEditPost}
                    onRemovePost={onRemovePost}
                  />
                ) : (
                  <OpinPostMediaFutureCard
                    post={post}
                    currentUserId={currentUserId}
                    onReportPost={onReportPost}
                  />
                )}
              </li>
            ))}
          </ul>

          <OpinVisualPagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={posts.length}
            pageSize={pageSize}
            onPageChange={handlePageChange}
          />
        </>
      )}

      {/* Botón flotante expandible Publicar OPIN */}
      <button
        type="button"
        onClick={onOpenComposer}
        aria-label="Publicar en OPIN"
        title="Publicar en OPIN"
        data-opin-fab
        className="group fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-40 inline-flex h-[52px] min-w-[52px] items-center justify-center rounded-full bg-brand px-3.5 text-white shadow-[0_12px_28px_-8px_rgba(13,74,161,0.6)] transition-all duration-[180ms] ease-out hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:bottom-7 sm:right-7 sm:hover:px-5 sm:focus-visible:px-5"
      >
        <PlusIcon className="h-6 w-6 shrink-0" aria-hidden />
        <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-bold opacity-0 transition-all duration-[180ms] ease-out sm:group-hover:ml-2 sm:group-hover:max-w-[140px] sm:group-hover:opacity-100 sm:group-focus-visible:ml-2 sm:group-focus-visible:max-w-[140px] sm:group-focus-visible:opacity-100">
          Publicar OPIN
        </span>
      </button>
    </section>
  );
}
