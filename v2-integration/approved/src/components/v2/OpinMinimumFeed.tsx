import { useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { FlagIcon, MessageSquareQuoteIcon, SendHorizontalIcon } from 'lucide-react';
import type { OpinPostVM } from '@/contracts/models';
import { ChatAvatar } from './ChatParts';
import { FormAlert } from './layout/FormAlert';

const MAX_OPIN_LENGTH = 1000;

export type OpinMinimumFeedProps = {
  posts: readonly OpinPostVM[];
  loading?: boolean;
  loadError?: string | null;
  canPublish: boolean;
  publishing?: boolean;
  publishError?: string | null;
  simulationMode?: boolean;
  onPublish: (content: string) => Promise<boolean> | boolean;
  onRetryLoad?: () => void;
  onReportPost?: (postId: string) => void;
};

function formatPostDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleString('es-CL', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * OPIN mínimo para Chactivo V2 (GAP-020).
 *
 * Alcance estricto:
 * - Feed cronológico de publicaciones reales de texto con perfil autorizado.
 * - Composer de texto con contador y feedback real de envío/error/moderación.
 * - Acción de denuncia por publicación.
 * - Sin reacciones avanzadas, multimedia, seguidores ni monetización.
 */
export function OpinMinimumFeed({
  posts,
  loading = false,
  loadError = null,
  canPublish,
  publishing = false,
  publishError = null,
  simulationMode = false,
  onPublish,
  onRetryLoad,
  onReportPost,
}: OpinMinimumFeedProps) {
  const [draft, setDraft] = useState('');
  const [reportedIds, setReportedIds] = useState<ReadonlySet<string>>(new Set());

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || publishing || !canPublish) return;
    const ok = await onPublish(trimmed);
    if (ok) setDraft('');
  };

  const handleReport = (postId: string) => {
    onReportPost?.(postId);
    setReportedIds((prev) => new Set(prev).add(postId));
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-3 pb-16 pt-4 sm:px-6 sm:pt-6">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-soft text-brand">
            <MessageSquareQuoteIcon className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-[22px] font-extrabold tracking-tight text-fg sm:text-[26px]">OPIN</h1>
            <p className="text-[13px] text-fg-muted">Publicaciones de texto de la comunidad.</p>
          </div>
        </div>
        {simulationMode && (
          <span className="rounded-full border border-warning/30 bg-warning-soft px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-warning-strong">
            Simulación local
          </span>
        )}
      </header>

      {/* Composer de texto mínimo */}
      <section aria-label="Crear publicación en OPIN" className="mb-5 rounded-2xl border border-line bg-surface p-4 shadow-e1">
        {canPublish ? (
          <form onSubmit={handleSubmit} className="space-y-3">
            <label htmlFor="opin-minimum-composer" className="block text-[13.5px] font-semibold text-fg">
              Comparte una publicación en OPIN
            </label>
            <textarea
              id="opin-minimum-composer"
              rows={3}
              maxLength={MAX_OPIN_LENGTH}
              value={draft}
              disabled={publishing}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Cuenta qué buscas o qué quieres conversar hoy…"
              className="w-full resize-none rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-[14.5px] text-fg placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-60"
            />
            {publishError && <FormAlert tone="error" title={publishError} />}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] text-fg-muted">
                {draft.length}/{MAX_OPIN_LENGTH} · Moderación automática activa
              </span>
              <button
                type="submit"
                disabled={!draft.trim() || publishing}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white transition-opacity hover:bg-brand-strong disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <SendHorizontalIcon className="h-4 w-4" aria-hidden />
                <span>{publishing ? 'Publicando…' : 'Publicar'}</span>
              </button>
            </div>
          </form>
        ) : (
          <p className="text-[13.5px] text-fg-muted">
            Completa tu incorporación y autorización de cuenta para publicar en OPIN.
          </p>
        )}
      </section>

      {/* Feed cronológico */}
      {loadError ? (
        <div className="space-y-3 rounded-2xl border border-line bg-surface p-5">
          <FormAlert tone="error" title={loadError} />
          {onRetryLoad && (
            <button
              type="button"
              onClick={onRetryLoad}
              className="inline-flex h-11 items-center rounded-xl border border-line bg-surface-muted px-4 text-sm font-semibold text-fg hover:bg-canvas"
            >
              Reintentar
            </button>
          )}
        </div>
      ) : loading && posts.length === 0 ? (
        <p className="rounded-2xl border border-line bg-surface p-6 text-center text-sm text-fg-muted">
          Cargando publicaciones de OPIN…
        </p>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center shadow-e1">
          <p className="text-[16px] font-bold text-fg">Todavía no hay publicaciones en OPIN</p>
          <p className="mt-1 text-[13.5px] text-fg-muted">
            Cuando la comunidad publique, aparecerán aquí en orden cronológico.
          </p>
        </div>
      ) : (
        <ul aria-label="Publicaciones de OPIN" className="space-y-3">
          {posts.map((post) => {
            const reported = reportedIds.has(post.id);
            return (
              <li key={post.id} className="rounded-2xl border border-line bg-surface p-4 shadow-e1">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <ChatAvatar photo={post.authorAvatarPresentation} name={post.authorDisplayName} size="sm" />
                    <div className="min-w-0">
                      {post.canOpenAuthorProfile && post.authorProfileId ? (
                        <Link
                          to="/u/$personId"
                          params={{ personId: post.authorProfileId }}
                          className="block truncate text-[14.5px] font-bold text-fg hover:underline"
                        >
                          {post.authorDisplayName}
                        </Link>
                      ) : (
                        <p className="truncate text-[14.5px] font-bold text-fg">{post.authorDisplayName}</p>
                      )}
                      <time dateTime={post.createdAt} className="block text-[12px] text-fg-muted">
                        {formatPostDate(post.createdAt)}
                      </time>
                    </div>
                  </div>

                  {post.canReport && (
                    <button
                      type="button"
                      disabled={reported}
                      onClick={() => handleReport(post.id)}
                      aria-label={`Denunciar publicación de ${post.authorDisplayName}`}
                      className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-fg-muted transition-colors hover:bg-surface-muted hover:text-fg disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    >
                      <FlagIcon className="h-3.5 w-3.5" aria-hidden />
                      <span>{reported ? 'Denunciado' : 'Denunciar'}</span>
                    </button>
                  )}
                </div>

                <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed text-fg">
                  {post.content}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
