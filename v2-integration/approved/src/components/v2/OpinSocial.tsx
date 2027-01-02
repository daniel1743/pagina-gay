import { useEffect, useId, useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import {
  CheckCircle2Icon,
  CornerDownRightIcon,
  FlagIcon,
  MailIcon,
  MessageCircleIcon,
  SendHorizontalIcon,
  SparklesIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react';
import type { OpinCommentVM, OpinPostVM, PhotoPresentation } from '@/contracts/models';
import { cn } from '@/lib/utils';
import { BlurredAvatar } from './PhotoPresentation';
import { TemporaryAvatarVisual } from './TemporaryAvatar';
import { Modal } from './ui/Modal';
import { FormAlert } from './layout/FormAlert';

const MAX_COMMENT_LENGTH = 500;
const MAX_INBOX_MESSAGE_LENGTH = 500;
const OPIN_TRUNCATE_LENGTH = 220;
const DEFAULT_REACTION_OPTIONS = ['Me interesa', 'Apoyo', 'Buena onda'] as const;

/**
 * Metadata visual opcional que Codex/Zeus conectarán al feed OPIN social
 * sin romper el contrato actual de `OpinPostVM`.
 */
export type OpinSocialPostMeta = Readonly<{
  /** Variante de avatar temporal (1..50) como segundo fallback tras `profile-blurred`. */
  temporaryAvatarVariant?: number | null;
  /** Vista previa real (0..2 respuestas) entregada por servidor; nunca datos ficticios. */
  commentsPreview?: readonly OpinCommentVM[];
  /** Habilitación server-side para enviar un mensaje al Inbox asociado a esta publicación. */
  canSendInboxMessage?: boolean;
}>;

export type OpinCommentsLoadResult =
  | Readonly<{ ok: true; comments: readonly OpinCommentVM[] }>
  | Readonly<{ ok: false; message: string }>;

export type OpinActionResult =
  | Readonly<{ ok: true }>
  | Readonly<{ ok: false; message: string }>;

export type OpinSocialHandlers = Readonly<{
  currentUserId?: string | null;
  /** Lista de reacciones permitidas por el servidor (ej. ProductRules.reactions). */
  availableReactions?: readonly string[];
  /** Mapa opcional por `post.id` con fallback temporal, preview real de respuestas y permiso Inbox. */
  postMetaById?: Readonly<Record<string, OpinSocialPostMeta | undefined>>;
  onToggleReaction?: (input: { postId: string; reaction: string; desired: boolean }) => Promise<OpinActionResult> | OpinActionResult;
  onLoadComments?: (postId: string) => Promise<OpinCommentsLoadResult> | OpinCommentsLoadResult;
  onAddComment?: (input: { postId: string; content: string }) => Promise<OpinActionResult> | OpinActionResult;
  onReplyComment?: (input: { postId: string; parentCommentId: string; content: string }) => Promise<OpinActionResult> | OpinActionResult;
  onReportComment?: (commentId: string) => Promise<OpinActionResult> | OpinActionResult;
  onSendInboxMessage?: (input: { postId: string; recipientUserId: string; content: string }) => Promise<OpinActionResult> | OpinActionResult;
  onReportPost?: (postId: string) => Promise<boolean> | boolean;
}>;

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts.map((p) => p[0]).slice(0, 2).join('').toUpperCase();
}

function formatOpinDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleString('es-CL', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function SquareInitials({ name, sizeClass }: { name: string; sizeClass: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-xl border border-line bg-surface-muted font-bold text-fg-muted select-none',
        sizeClass,
      )}
      aria-hidden="true"
    >
      {initialsOf(name)}
    </span>
  );
}

/**
 * Avatar seguro de OPIN social:
 * 1. `profile-blurred` (nunca `profile-original`)
 * 2. `temporary-avatar` (variante aprobada)
 * 3. Iniciales del nombre
 *
 * Geometría cuadrada ligeramente redondeada (`rounded-xl`) para diferenciarlo
 * visualmente del avatar circular de Esencias.
 */
export function OpinSquareAvatar({
  photo,
  temporaryAvatarVariant,
  name,
  profileId,
  canOpenProfile,
  size = 'md',
}: {
  photo: PhotoPresentation;
  temporaryAvatarVariant?: number | null;
  name: string;
  profileId: string | null;
  canOpenProfile: boolean;
  size?: 'sm' | 'md';
}) {
  const frameSize = size === 'sm' ? 'h-9 w-9 text-xs' : 'h-12 w-12 text-sm sm:h-[52px] sm:w-[52px]';
  const fallbackVisual = temporaryAvatarVariant ? (
    <TemporaryAvatarVisual
      variant={temporaryAvatarVariant}
      size={size === 'sm' ? 'sm' : 'md'}
      className="h-full w-full rounded-xl border-0"
    />
  ) : (
    <SquareInitials name={name} sizeClass="h-full w-full" />
  );

  const visual =
    photo.kind === 'blurred' ? (
      <span className="block h-full w-full [&_span]:h-full [&_span]:w-full [&_span]:rounded-xl">
        <BlurredAvatar photo={photo} name={name} size={size === 'sm' ? 'sm' : 'md'} fallback={fallbackVisual} />
      </span>
    ) : (
      fallbackVisual
    );

  const frameClass = cn(
    'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-surface-muted',
    frameSize,
  );

  if (canOpenProfile && profileId) {
    return (
      <Link
        to="/u/$personId"
        params={{ personId: profileId }}
        aria-label={`Ver perfil de ${name}`}
        className={cn(
          frameClass,
          'transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        )}
      >
        {visual}
      </Link>
    );
  }

  return <span className={frameClass}>{visual}</span>;
}

/**
 * Compositor compacto para enviar un mensaje al Inbox del autor vinculado a
 * una publicación OPIN. Nunca abre chat privado automáticamente.
 */
export function OpinInboxComposer({
  postId,
  recipientUserId,
  recipientName,
  onSend,
  onCancel,
}: {
  postId: string;
  recipientUserId: string;
  recipientName: string;
  onSend: (input: { postId: string; recipientUserId: string; content: string }) => Promise<OpinActionResult> | OpinActionResult;
  onCancel: () => void;
}) {
  const inputId = useId();
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError(null);
    try {
      const result = await onSend({ postId, recipientUserId, content: trimmed });
      if (result.ok) {
        setContent('');
        setSent(true);
      } else {
        setError(result.message || 'No pudimos enviar tu mensaje al Inbox.');
      }
    } catch {
      setError('No pudimos conectar con el servicio. Inténtalo nuevamente.');
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div
        role="status"
        className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand/25 bg-brand-soft/40 px-3.5 py-3 text-sm text-fg"
      >
        <span className="inline-flex items-center gap-2 font-semibold text-brand">
          <CheckCircle2Icon className="h-4 w-4 shrink-0" aria-hidden />
          Mensaje enviado al Inbox de {recipientName}
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs font-semibold text-fg-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded-md px-2 py-1"
        >
          Cerrar
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label={`Enviar mensaje al Inbox de ${recipientName}`}
      className="mt-3 space-y-2.5 rounded-xl border border-brand/25 bg-surface-muted/70 p-3.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <label htmlFor={inputId} className="block text-xs font-bold text-fg">
            Mensaje directo al Inbox de {recipientName}
          </label>
          <p className="text-[11.5px] text-fg-muted">
            Llegará a su bandeja vinculado a esta publicación OPIN. No abre chat privado.
          </p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cerrar compositor de mensaje"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-fg-muted hover:bg-surface hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <XIcon className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <textarea
        id={inputId}
        rows={2}
        maxLength={MAX_INBOX_MESSAGE_LENGTH}
        value={content}
        disabled={sending}
        onChange={(e) => setContent(e.target.value)}
        placeholder={`Escribe un mensaje respetuoso para ${recipientName}…`}
        className="w-full resize-none rounded-xl border border-line bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-60"
      />

      {error && <FormAlert tone="error" title={error} />}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11.5px] text-fg-muted">
          {content.length}/{MAX_INBOX_MESSAGE_LENGTH}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={sending}
            className="inline-flex h-10 items-center rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-fg-muted hover:bg-surface-muted hover:text-fg disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!content.trim() || sending}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand px-3.5 text-xs font-bold text-white transition-opacity hover:bg-brand-strong disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <SendHorizontalIcon className="h-3.5 w-3.5" aria-hidden />
            <span>{sending ? 'Enviando…' : 'Enviar al Inbox'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}

/**
 * Modal de comentarios y respuestas para una publicación OPIN.
 * Maneja estados explícitos de carga, vacío, error con reintento, respuesta a
 * comentario específico y denuncia de comentarios.
 */
export function OpinCommentsModal({
  open,
  onClose,
  post,
  currentUserId,
  onLoadComments,
  onAddComment,
  onReplyComment,
  onReportComment,
  onRemoveComment,
}: {
  open: boolean;
  onClose: () => void;
  post: OpinPostVM;
  currentUserId?: string | null;
  onLoadComments?: (postId: string) => Promise<OpinCommentsLoadResult> | OpinCommentsLoadResult;
  onAddComment?: (input: { postId: string; content: string }) => Promise<OpinActionResult> | OpinActionResult;
  onReplyComment?: (input: { postId: string; parentCommentId: string; content: string }) => Promise<OpinActionResult> | OpinActionResult;
  onReportComment?: (commentId: string) => Promise<OpinActionResult> | OpinActionResult;
  onRemoveComment?: (commentId: string) => Promise<OpinActionResult> | OpinActionResult;
}) {
  const commentFieldId = useId();
  const [comments, setComments] = useState<readonly OpinCommentVM[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [replyTarget, setReplyTarget] = useState<{ id: string; authorDisplayName: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [reportedCommentIds, setReportedCommentIds] = useState<ReadonlySet<string>>(new Set());
  const [reportingCommentId, setReportingCommentId] = useState<string | null>(null);
  const [reportCommentError, setReportCommentError] = useState<string | null>(null);
  const [confirmRemoveCommentId, setConfirmRemoveCommentId] = useState<string | null>(null);
  const [removingCommentId, setRemovingCommentId] = useState<string | null>(null);

  const loadThread = async () => {
    if (!onLoadComments) {
      setComments([]);
      setLoadError(null);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const result = await onLoadComments(post.id);
      if (result.ok) {
        setComments(result.comments);
      } else {
        setLoadError(result.message || 'No pudimos cargar las respuestas.');
      }
    } catch {
      setLoadError('No pudimos cargar las respuestas. Inténtalo nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    void loadThread();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, post.id]);

  const canWrite =
    post.discussionState === 'open' &&
    (replyTarget ? Boolean(onReplyComment) : Boolean(post.canComment && onAddComment));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || submitting || !canWrite) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = replyTarget
        ? await onReplyComment?.({ postId: post.id, parentCommentId: replyTarget.id, content: trimmed })
        : await onAddComment?.({ postId: post.id, content: trimmed });

      if (result?.ok) {
        setDraft('');
        setReplyTarget(null);
        await loadThread();
      } else {
        setSubmitError(result?.message || 'No pudimos publicar tu respuesta.');
      }
    } catch {
      setSubmitError('No pudimos conectar con el servicio. Tu borrador se mantuvo intacto.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportComment = async (commentId: string) => {
    if (!onReportComment || reportingCommentId !== null) return;
    setReportingCommentId(commentId);
    setReportCommentError(null);
    try {
      const res = await onReportComment(commentId);
      if (res.ok) {
        setReportedCommentIds((prev) => new Set(prev).add(commentId));
      } else {
        setReportCommentError(res.message || 'No pudimos registrar la denuncia del comentario.');
      }
    } finally {
      setReportingCommentId(null);
    }
  };

  const handleRemoveComment = async (commentId: string) => {
    if (!onRemoveComment || removingCommentId !== null) return;
    setRemovingCommentId(commentId);
    setReportCommentError(null);
    try {
      const res = await onRemoveComment(commentId);
      if (res.ok) {
        setConfirmRemoveCommentId(null);
        await loadThread();
      } else {
        setReportCommentError(res.message || 'No pudimos eliminar tu comentario.');
      }
    } finally {
      setRemovingCommentId(null);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Respuestas a ${post.authorDisplayName}`}>
      <div className="space-y-4">
        {/* Resumen de la publicación original */}
        <div className="rounded-xl border border-line bg-surface-muted/70 p-3.5">
          <div className="flex items-center justify-between gap-2 text-xs text-fg-muted">
            <span className="font-bold text-fg">{post.authorDisplayName}</span>
            <time dateTime={post.createdAt}>{formatOpinDate(post.createdAt)}</time>
          </div>
          <p className="mt-1.5 line-clamp-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-fg">
            {post.content}
          </p>
        </div>

        {reportCommentError && <FormAlert tone="error" title={reportCommentError} />}

        {/* Lista de comentarios y respuestas */}
        <div className="max-h-[42svh] overflow-y-auto pr-1">
          {loading ? (
            <p className="py-6 text-center text-sm text-fg-muted">Cargando respuestas…</p>
          ) : loadError ? (
            <div className="space-y-3 py-3">
              <FormAlert tone="error" title={loadError} />
              <button
                type="button"
                onClick={() => { void loadThread(); }}
                className="inline-flex h-10 items-center rounded-xl border border-line bg-surface-muted px-3.5 text-xs font-semibold text-fg hover:bg-canvas"
              >
                Reintentar
              </button>
            </div>
          ) : comments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line px-4 py-6 text-center">
              <p className="text-sm font-semibold text-fg">Todavía no hay respuestas</p>
              <p className="mt-1 text-xs text-fg-muted">
                {canWrite
                  ? 'Sé la primera persona en responder a esta publicación.'
                  : 'Las respuestas estarán disponibles cuando se habilite esta conversación.'}
              </p>
            </div>
          ) : (
            <ul aria-label="Respuestas de la publicación" className="divide-y divide-line">
              {comments.map((comment) => {
                const isReply = Boolean(comment.replyToCommentId);
                const commentReported = reportedCommentIds.has(comment.id);
                return (
                  <li key={comment.id} className={cn('py-3', isReply && 'ml-5 border-l-2 border-brand/25 pl-3')}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <OpinSquareAvatar
                          photo={comment.authorAvatarPresentation}
                          name={comment.authorDisplayName}
                          profileId={comment.authorProfileId}
                          canOpenProfile={comment.canOpenAuthorProfile}
                          size="sm"
                        />
                        <div className="min-w-0">
                          {comment.canOpenAuthorProfile && comment.authorProfileId ? (
                            <Link
                              to="/u/$personId"
                              params={{ personId: comment.authorProfileId }}
                              className="block truncate text-xs font-bold text-fg hover:underline"
                            >
                              {comment.authorDisplayName}
                            </Link>
                          ) : (
                            <span className="block truncate text-xs font-bold text-fg">{comment.authorDisplayName}</span>
                          )}
                          <time dateTime={comment.createdAt} className="block text-[11px] text-fg-muted">
                            {formatOpinDate(comment.createdAt)}
                          </time>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {comment.canReply && onReplyComment && post.discussionState === 'open' && (
                          <button
                            type="button"
                            onClick={() => setReplyTarget({ id: comment.id, authorDisplayName: comment.authorDisplayName })}
                            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11.5px] font-semibold text-brand hover:bg-brand-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                          >
                            <CornerDownRightIcon className="h-3.5 w-3.5" aria-hidden />
                            <span>Responder</span>
                          </button>
                        )}
                        {comment.canReport && onReportComment && (
                          <button
                            type="button"
                            disabled={commentReported || reportingCommentId !== null}
                            onClick={() => { void handleReportComment(comment.id); }}
                            aria-label={`Denunciar comentario de ${comment.authorDisplayName}`}
                            className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11.5px] font-semibold text-fg-muted hover:bg-surface-muted hover:text-fg disabled:opacity-50"
                          >
                            <FlagIcon className="h-3 w-3" aria-hidden />
                            <span>{commentReported ? 'Denunciado' : 'Denunciar'}</span>
                          </button>
                        )}
                        {onRemoveComment && (comment.canRemove || (currentUserId && comment.authorProfileId === currentUserId)) && (
                          confirmRemoveCommentId === comment.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={removingCommentId !== null}
                                onClick={() => { void handleRemoveComment(comment.id); }}
                                className="inline-flex h-7 items-center rounded-lg bg-danger px-2 text-[11px] font-bold text-white hover:opacity-90 disabled:opacity-50"
                              >
                                {removingCommentId === comment.id ? 'Eliminando…' : 'Confirmar'}
                              </button>
                              <button
                                type="button"
                                disabled={removingCommentId !== null}
                                onClick={() => setConfirmRemoveCommentId(null)}
                                className="inline-flex h-7 items-center rounded-lg border border-line px-2 text-[11px] font-semibold text-fg-muted hover:bg-surface-muted"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveCommentId(comment.id)}
                              aria-label="Eliminar tu comentario"
                              className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11.5px] font-semibold text-danger hover:bg-danger/10"
                            >
                              <Trash2Icon className="h-3 w-3" aria-hidden />
                              <span>Eliminar</span>
                            </button>
                          )
                        )}
                      </div>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-fg">
                      {comment.content}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Compositor de comentario o respuesta */}
        {post.discussionState !== 'open' ? (
          <p className="rounded-xl bg-surface-muted px-3.5 py-2.5 text-xs text-fg-muted">
            Esta conversación está cerrada y no admite nuevas respuestas.
          </p>
        ) : canWrite ? (
          <form onSubmit={handleSubmit} className="space-y-2.5 border-t border-line pt-3">
            {replyTarget && (
              <div className="flex items-center justify-between gap-2 rounded-lg bg-brand-soft/40 px-3 py-1.5 text-xs text-brand">
                <span>
                  Respondiendo a <strong>{replyTarget.authorDisplayName}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setReplyTarget(null)}
                  aria-label="Cancelar respuesta dirigida"
                  className="rounded p-0.5 hover:bg-brand-soft"
                >
                  <XIcon className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            )}
            <label htmlFor={commentFieldId} className="sr-only">
              {replyTarget ? `Responder a ${replyTarget.authorDisplayName}` : 'Escribe un comentario'}
            </label>
            <textarea
              id={commentFieldId}
              rows={2}
              maxLength={MAX_COMMENT_LENGTH}
              value={draft}
              disabled={submitting}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={replyTarget ? `Responde a ${replyTarget.authorDisplayName}…` : 'Agrega tu comentario a esta publicación…'}
              className="w-full resize-none rounded-xl border border-line bg-surface-muted px-3 py-2 text-sm text-fg placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-60"
            />
            {submitError && <FormAlert tone="error" title={submitError} />}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11.5px] text-fg-muted">
                {draft.length}/{MAX_COMMENT_LENGTH}
              </span>
              <button
                type="submit"
                disabled={!draft.trim() || submitting}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-white hover:bg-brand-strong disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <SendHorizontalIcon className="h-3.5 w-3.5" aria-hidden />
                <span>{submitting ? 'Enviando…' : replyTarget ? 'Responder' : 'Comentar'}</span>
              </button>
            </div>
          </form>
        ) : (
          <p className="rounded-xl bg-surface-muted px-3.5 py-2.5 text-xs text-fg-muted">
            Los comentarios se habilitarán cuando la integración social esté activa para tu cuenta.
          </p>
        )}
      </div>
    </Modal>
  );
}

/**
 * Tarjeta OPIN social (CHACTIVO_OPIN_SOCIAL_UX_R1).
 *
 * Diferenciada de Esencias:
 * - Feed vertical de publicaciones más amplias y con intención social.
 * - Avatar cuadrado ligeramente redondeado (`rounded-xl`) con fallback seguro
 *   `profile-blurred -> temporary-avatar -> iniciales`.
 * - Acceso seguro al perfil (`/u/$personId`).
 * - Reacciones, vista previa real de respuestas, modal de comentarios/respuestas,
 *   compositor compacto hacia Inbox y denuncia.
 */
export function OpinSocialCard({
  post,
  meta,
  currentUserId,
  availableReactions,
  reported = false,
  reporting = false,
  onReportPost,
  onToggleReaction,
  onLoadComments,
  onAddComment,
  onReplyComment,
  onReportComment,
  onSendInboxMessage,
}: {
  post: OpinPostVM;
  meta?: OpinSocialPostMeta;
  currentUserId?: string | null;
  availableReactions?: readonly string[];
  reported?: boolean;
  reporting?: boolean;
  onReportPost?: (postId: string) => void;
  onToggleReaction?: OpinSocialHandlers['onToggleReaction'];
  onLoadComments?: OpinSocialHandlers['onLoadComments'];
  onAddComment?: OpinSocialHandlers['onAddComment'];
  onReplyComment?: OpinSocialHandlers['onReplyComment'];
  onReportComment?: OpinSocialHandlers['onReportComment'];
  onSendInboxMessage?: OpinSocialHandlers['onSendInboxMessage'];
}) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [pendingReaction, setPendingReaction] = useState<string | null>(null);
  const [reactionError, setReactionError] = useState<string | null>(null);

  const isLongPost = post.content.length > OPIN_TRUNCATE_LENGTH;
  const isOwnPost = Boolean(currentUserId && post.authorProfileId && currentUserId === post.authorProfileId);
  const canOpenProfile = post.attribution !== 'historical_snapshot' && post.canOpenAuthorProfile && Boolean(post.authorProfileId);
  const canReact = Boolean(post.canReact && onToggleReaction);
  const canOpenComments = Boolean(onLoadComments || post.canComment || post.commentSummary.visibleCount > 0 || (meta?.commentsPreview?.length ?? 0) > 0);
  const canSendInbox = Boolean(!isOwnPost && post.authorProfileId && onSendInboxMessage && (meta?.canSendInboxMessage ?? true));

  const reactionOptions =
    availableReactions && availableReactions.length > 0
      ? availableReactions
      : post.reactionSummary.length > 0
        ? post.reactionSummary.map((item) => item.reaction)
        : DEFAULT_REACTION_OPTIONS;

  const previewComments = (meta?.commentsPreview ?? []).slice(0, 2);

  const handleReaction = async (reaction: string) => {
    if (!canReact || !onToggleReaction || pendingReaction !== null) return;
    setPendingReaction(reaction);
    setReactionError(null);
    const desired = !post.myReactions.includes(reaction);
    try {
      const result = await onToggleReaction({ postId: post.id, reaction, desired });
      if (!result.ok) {
        setReactionError(result.message || 'No pudimos actualizar tu reacción.');
      }
    } catch {
      setReactionError('No pudimos conectar con el servicio para guardar tu reacción.');
    } finally {
      setPendingReaction(null);
    }
  };

  return (
    <article
      aria-label={`Publicación OPIN de ${post.authorDisplayName}`}
      className="flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-line bg-surface shadow-e1 transition-all duration-150 hover:border-brand/25 hover:shadow-e2"
    >
      <div>
        {/* Cabecera de autor con avatar cuadrado redondeado, rol y acceso seguro a perfil */}
        <div className="flex items-start justify-between gap-2.5 border-b border-line/60 bg-surface-muted/30 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <OpinSquareAvatar
              photo={post.authorAvatarPresentation}
              temporaryAvatarVariant={meta?.temporaryAvatarVariant}
              name={post.authorDisplayName}
              profileId={post.authorProfileId}
              canOpenProfile={canOpenProfile}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {canOpenProfile && post.authorProfileId ? (
                  <Link
                    to="/u/$personId"
                    params={{ personId: post.authorProfileId }}
                    className="truncate text-[14.5px] font-bold text-fg hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded"
                  >
                    {post.authorDisplayName}
                  </Link>
                ) : (
                  <p className="truncate text-[14.5px] font-bold text-fg">{post.authorDisplayName}</p>
                )}
                {post.roleBadge && (
                  <span className="rounded-full border border-brand/20 bg-brand-soft/60 px-2 py-0.5 text-[10.5px] font-semibold text-brand">
                    {post.roleBadge}
                  </span>
                )}
                {isOwnPost && (
                  <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10.5px] font-semibold text-brand">
                    Tu publicación
                  </span>
                )}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] text-fg-muted">
                <time dateTime={post.createdAt}>{formatOpinDate(post.createdAt)}</time>
                {canOpenProfile && post.authorProfileId && (
                  <>
                    <span aria-hidden="true">·</span>
                    <Link
                      to="/u/$personId"
                      params={{ personId: post.authorProfileId }}
                      className="font-semibold text-brand hover:underline"
                    >
                      Ver perfil
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>

          {post.canReport && onReportPost && (
            <button
              type="button"
              disabled={reported || reporting}
              onClick={() => onReportPost(post.id)}
              aria-label={`Denunciar publicación de ${post.authorDisplayName}`}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-line bg-surface px-2.5 text-[11.5px] font-semibold text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <FlagIcon className="h-3.5 w-3.5" aria-hidden />
              <span>{reported ? 'Denunciado' : 'Denunciar'}</span>
            </button>
          )}
        </div>

        {/* Cuerpo de la publicación OPIN (solo texto, con truncado + Ver más si es extenso) */}
        <div className="px-4 pt-3.5">
          <p
            className={cn(
              'whitespace-pre-wrap break-words text-[14.5px] leading-[1.6] text-fg',
              isLongPost && !expanded && 'line-clamp-5',
            )}
          >
            {post.content}
          </p>
          {isLongPost && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              aria-expanded={expanded}
              className="mt-1.5 text-xs font-semibold text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded"
            >
              {expanded ? 'Ver menos' : 'Ver más'}
            </button>
          )}
        </div>
      </div>

      {/* Zona inferior: reacciones, vista previa de respuestas, acciones e Inbox */}
      <div className="px-4 pb-4 pt-3">
        {/* Barra de reacciones reales */}
        {(canReact || post.reactionSummary.some((r) => r.currentCount > 0)) && (
          <div className="mb-3 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Reacciones">
              {reactionOptions.map((reaction) => {
                const count = post.reactionSummary.find((item) => item.reaction === reaction)?.currentCount ?? 0;
                const active = post.myReactions.includes(reaction);
                const isPending = pendingReaction === reaction;
                return (
                  <button
                    key={reaction}
                    type="button"
                    disabled={!canReact || pendingReaction !== null}
                    aria-pressed={active}
                    onClick={() => { void handleReaction(reaction); }}
                    className={cn(
                      'inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-60',
                      active
                        ? 'border-brand bg-brand-soft text-brand'
                        : 'border-line bg-surface-muted/70 text-fg-muted hover:bg-surface-muted hover:text-fg',
                    )}
                  >
                    <SparklesIcon className="h-3 w-3" aria-hidden />
                    <span>{reaction}</span>
                    {count > 0 && <span className="tabular-nums font-bold">{count}</span>}
                    {isPending && <span className="sr-only">Actualizando</span>}
                  </button>
                );
              })}
            </div>
            {reactionError && <FormAlert tone="error" title={reactionError} />}
          </div>
        )}

        {/* Vista previa de respuestas reales */}
        {previewComments.length > 0 && (
          <div className="mb-3 rounded-xl border border-line/80 bg-surface-muted/50 p-2.5">
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-fg-muted">
              Respuestas recientes
            </p>
            <ul className="space-y-1.5">
              {previewComments.map((reply) => (
                <li key={reply.id} className="text-xs leading-snug text-fg">
                  <span className="font-bold">{reply.authorDisplayName}: </span>
                  <span className="break-words text-fg-muted">{reply.content}</span>
                </li>
              ))}
            </ul>
            {post.commentSummary.visibleCount > previewComments.length && (
              <button
                type="button"
                onClick={() => setCommentsOpen(true)}
                className="mt-1.5 text-xs font-semibold text-brand hover:underline"
              >
                Ver las {post.commentSummary.visibleCount} respuestas
              </button>
            )}
          </div>
        )}

        {/* Acciones inferiores diferenciadas */}
        {(canOpenComments || canSendInbox) && (
          <div className="flex flex-wrap items-center gap-2 border-t border-line/70 pt-3">
            {canOpenComments && (
              <button
                type="button"
                onClick={() => setCommentsOpen(true)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-fg transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <MessageCircleIcon className="h-3.5 w-3.5 text-brand" aria-hidden />
                <span>
                  {post.commentSummary.visibleCount > 0
                    ? `Respuestas (${post.commentSummary.visibleCount})`
                    : 'Comentar'}
                </span>
              </button>
            )}

            {canSendInbox && (
              <button
                type="button"
                aria-expanded={inboxOpen}
                onClick={() => setInboxOpen((prev) => !prev)}
                className={cn(
                  'inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                  inboxOpen
                    ? 'border-brand bg-brand-soft text-brand'
                    : 'border-line bg-surface text-fg hover:bg-surface-muted',
                )}
              >
                <MailIcon className="h-3.5 w-3.5 text-brand" aria-hidden />
                <span>Enviar mensaje</span>
              </button>
            )}
          </div>
        )}

        {/* Compositor compacto de mensaje hacia Inbox */}
        {inboxOpen && canSendInbox && post.authorProfileId && onSendInboxMessage && (
          <OpinInboxComposer
            postId={post.id}
            recipientUserId={post.authorProfileId}
            recipientName={post.authorDisplayName}
            onSend={onSendInboxMessage}
            onCancel={() => setInboxOpen(false)}
          />
        )}
      </div>

      {/* Modal de comentarios y respuestas */}
      {commentsOpen && (
        <OpinCommentsModal
          open={commentsOpen}
          onClose={() => setCommentsOpen(false)}
          post={post}
          onLoadComments={onLoadComments}
          onAddComment={onAddComment}
          onReplyComment={onReplyComment}
          onReportComment={onReportComment}
        />
      )}
    </article>
  );
}
