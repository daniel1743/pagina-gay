import { useState, type FormEvent } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { SendHorizontalIcon } from 'lucide-react';
import type { OpinPostVM } from '@/contracts/models';
import { HiddenSurface } from '@/components/v2/HiddenSurface';
import {
  OPIN_VISUAL_PAGE_SIZE,
  OpinVisualMediaExploration,
  type OpinReactionKey,
} from '@/components/v2/OpinVisualExploration';
import { OpinCommentsModal, OpinInboxComposer } from '@/components/v2/OpinSocial';
import { Modal } from '@/components/v2/ui/Modal';
import { FormAlert } from '@/components/v2/layout/FormAlert';
import { useCapability } from '@/v2/capability';
import { ports, useApp, useMutation, useOp } from '@/v2/runtime';
import { privateHead } from '@/v2/seo';
import { devReviewActive, ReviewOpinFeed } from 'virtual:chactivo-review';

const reviewFull = devReviewActive();

export const Route = createFileRoute('/_app/opin/')({
  head: () => privateHead('OPIN'),
  component: OpinRoute,
});

/**
 * Ruta real de OPIN gobernada por `capabilities.json`:
 * - En runtime QA/producción NUNCA muestra datos ficticios `QA_VISUAL_ONLY`.
 * - Mientras `opin.list` permanezca cerrado sin gate de seguridad, muestra
 *   `HiddenSurface` sin emitir llamadas a Supabase.
 * - Con R8 certificado, renderiza el diseño aprobado 75/25 (`OpinProfileBlurredCard`),
 *   footer único (Reacciones · Respuestas · Enviar al Inbox), menú secundario
 *   Denunciar y paginación de 20 publicaciones conectado a las RPC R8 de Zeus.
 */
function OpinRoute() {
  if (reviewFull && ReviewOpinFeed) return <ReviewOpinFeed />;
  return <OpinCertifiedGate />;
}

function OpinCertifiedGate() {
  const { scopeRevision } = useApp();
  const canList = useCapability('opin.list').allowed;
  const canCreate = useCapability('opin.create').allowed;
  const canUpdate = useCapability('opin.update').allowed;
  const canRemove = useCapability('opin.remove').allowed;
  const canListComments = useCapability('opin.listComments').allowed;
  const canAddComment = useCapability('opin.addComment').allowed;
  const canReply = useCapability('opin.reply').allowed;
  const canRemoveComment = useCapability('opin.removeComment').allowed;
  const canReact = useCapability('opin.setReaction').allowed;
  const canSendInbox = useCapability('opin.sendInboxMessage').allowed;
  const canReport = useCapability('safety.report').allowed;

  const list = useOp('opin.list', { cursor: null, limit: OPIN_VISUAL_PAGE_SIZE, mode: 'live' });
  const rules = useOp('app.getRules', undefined as never);
  const own = useOp('profile.getOwn', undefined as never);

  const create = useMutation('opin.create');
  const updateOpin = useMutation('opin.update');
  const removeOpin = useMutation('opin.remove');
  const addComment = useMutation('opin.addComment');
  const replyComment = useMutation('opin.reply');
  const removeComment = useMutation('opin.removeComment');
  const setReaction = useMutation('opin.setReaction');
  const sendInbox = useMutation('opin.sendInboxMessage');
  const report = useMutation('safety.report');

  const [composerOpen, setComposerOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [composerError, setComposerError] = useState<string | null>(null);
  const [editingPost, setEditingPost] = useState<OpinPostVM | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [removingPost, setRemovingPost] = useState<OpinPostVM | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [commentsPost, setCommentsPost] = useState<OpinPostVM | null>(null);
  const [inboxPost, setInboxPost] = useState<OpinPostVM | null>(null);
  const [activeReactionsByPost, setActiveReactionsByPost] = useState<Record<string, ReadonlySet<string>>>({});
  const [reactionError, setReactionError] = useState<string | null>(null);

  if (!canList) {
    return (
      <HiddenSurface
        title="OPIN todavía no está abierto."
        description="Estamos terminando de prepararlo."
        primary={{ label: 'Ir a Salas', href: '/chat/salas' }}
        secondary={{ label: 'Volver al inicio', href: '/' }}
      />
    );
  }

  const posts = list.data?.items ?? [];
  const currentUserId = own.data?.id ?? null;
  const maxOpinLength = rules.data?.opinBody.max ?? 1000;

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || create.pending) return;
    setComposerError(null);
    const result = await create.run({ content });
    if (result.ok) {
      setDraft('');
      setComposerOpen(false);
      void list.retry();
    } else {
      setComposerError(result.message || 'No pudimos publicar en OPIN.');
    }
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingPost || updateOpin.pending) return;
    const content = editDraft.trim();
    if (!content) return;
    setEditError(null);
    const result = await updateOpin.run({ postId: editingPost.id, content });
    if (result.ok) {
      setEditingPost(null);
      setEditDraft('');
      void list.retry();
    } else {
      setEditError(result.message || 'No pudimos guardar los cambios.');
    }
  };

  const handleConfirmRemove = async () => {
    if (!removingPost || removeOpin.pending) return;
    setRemoveError(null);
    const result = await removeOpin.run({ postId: removingPost.id });
    if (result.ok) {
      setRemovingPost(null);
      void list.retry();
    } else {
      setRemoveError(result.message || 'No pudimos eliminar la publicación.');
    }
  };

  const handleToggleReaction = async (postId: string, reaction: OpinReactionKey) => {
    if (!canReact) return;
    setReactionError(null);
    const currentSet = activeReactionsByPost[postId] ?? new Set<string>();
    const desired = !currentSet.has(reaction);
    const result = await setReaction.run({ postId, reaction, desired });
    if (result.ok) {
      setActiveReactionsByPost((prev) => {
        const nextSet = new Set(prev[postId] ?? []);
        if (result.data.active) nextSet.add(result.data.reaction);
        else nextSet.delete(result.data.reaction);
        return { ...prev, [postId]: nextSet };
      });
      void list.retry();
    } else {
      setReactionError(result.message || 'No pudimos registrar tu reacción.');
    }
  };

  return (
    <>
      {list.status === 'error' && list.error && (
        <div className="mx-auto max-w-[1360px] px-3 pt-4 sm:px-6 lg:px-8">
          <FormAlert tone="error" title={list.error.message || 'No pudimos cargar OPIN.'} />
        </div>
      )}

      {reactionError && (
        <div className="mx-auto max-w-[1360px] px-3 pt-3 sm:px-6 lg:px-8">
          <FormAlert tone="error" title={reactionError} />
        </div>
      )}

      <OpinVisualMediaExploration
        posts={posts}
        currentUserId={currentUserId}
        activeReactionsByPost={activeReactionsByPost}
        pageSize={OPIN_VISUAL_PAGE_SIZE}
        qaVisualMode={false}
        onOpenComposer={canCreate ? () => { setComposerError(null); setComposerOpen(true); } : undefined}
        onToggleReaction={canReact ? (postId, reaction) => { void handleToggleReaction(postId, reaction); } : undefined}
        onOpenComments={
          canListComments
            ? (postId) => {
                const target = posts.find((p) => p.id === postId) ?? null;
                if (target) setCommentsPost(target);
              }
            : undefined
        }
        onToggleInbox={
          canSendInbox
            ? (postId) => {
                const target = posts.find((p) => p.id === postId) ?? null;
                if (target) setInboxPost(target);
              }
            : undefined
        }
        onReportPost={
          canReport
            ? (postId) => {
                void report.run({
                  targetType: 'opin',
                  targetId: postId,
                  category: 'community',
                  details: 'Reportado desde OPIN.',
                });
              }
            : undefined
        }
        onEditPost={
          canUpdate
            ? (postId) => {
                const target = posts.find((p) => p.id === postId) ?? null;
                if (target) {
                  setEditError(null);
                  setEditDraft(target.content);
                  setEditingPost(target);
                }
              }
            : undefined
        }
        onRemovePost={
          canRemove
            ? (postId) => {
                const target = posts.find((p) => p.id === postId) ?? null;
                if (target) {
                  setRemoveError(null);
                  setRemovingPost(target);
                }
              }
            : undefined
        }
      />

      <Modal
        open={composerOpen}
        onClose={() => { if (!create.pending) setComposerOpen(false); }}
        title="Publicar en OPIN"
        description="Comparte una idea o invitación respetuosa con la comunidad."
      >
        <form onSubmit={handlePublish} className="space-y-3">
          {composerError && <FormAlert tone="error" title={composerError} />}
          <label htmlFor="opin-create-textarea" className="sr-only">
            Escribe tu publicación en OPIN
          </label>
          <textarea
            id="opin-create-textarea"
            rows={4}
            maxLength={maxOpinLength}
            value={draft}
            disabled={create.pending}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="¿Qué quieres compartir hoy en OPIN?"
            className="w-full resize-none rounded-xl border border-line bg-surface-muted px-3 py-2.5 text-sm text-fg placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-60"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-fg-muted">
              {draft.length}/{maxOpinLength} · Moderación automática activa
            </span>
            <button
              type="submit"
              disabled={!draft.trim() || create.pending}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-white hover:bg-brand-strong disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <SendHorizontalIcon className="h-3.5 w-3.5" aria-hidden />
              <span>{create.pending ? 'Publicando…' : 'Publicar'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {commentsPost && (
        <OpinCommentsModal
          open
          onClose={() => setCommentsPost(null)}
          post={commentsPost}
          currentUserId={currentUserId}
          onLoadComments={async (postId) => {
            const res = await ports.invoke(
              'opin.listComments',
              { postId, cursor: null, limit: OPIN_VISUAL_PAGE_SIZE },
              { scopeRevision },
            );
            return res.ok
              ? { ok: true, comments: res.data.items }
              : { ok: false, message: res.message || 'No pudimos cargar las respuestas.' };
          }}
          onAddComment={
            canAddComment
              ? async ({ postId, content }) => {
                  const res = await addComment.run({ postId, content });
                  if (res.ok) void list.retry();
                  return res.ok
                    ? { ok: true }
                    : { ok: false, message: res.message || 'No pudimos enviar tu comentario.' };
                }
              : undefined
          }
          onReplyComment={
            canReply
              ? async ({ postId, parentCommentId, content }) => {
                  const res = await replyComment.run({ postId, parentCommentId, content });
                  if (res.ok) void list.retry();
                  return res.ok
                    ? { ok: true }
                    : { ok: false, message: res.message || 'No pudimos enviar tu respuesta.' };
                }
              : undefined
          }
          onReportComment={
            canReport
              ? async (commentId) => {
                  const res = await report.run({
                    targetType: 'comment',
                    targetId: commentId,
                    category: 'community',
                    details: 'Comentario reportado desde OPIN.',
                  });
                  return res.ok
                    ? { ok: true }
                    : { ok: false, message: res.message || 'No pudimos registrar tu denuncia.' };
                }
              : undefined
          }
          onRemoveComment={
            canRemoveComment
              ? async (commentId) => {
                  const res = await removeComment.run({ commentId });
                  if (res.ok) void list.retry();
                  return res.ok
                    ? { ok: true }
                    : { ok: false, message: res.message || 'No pudimos eliminar tu comentario.' };
                }
              : undefined
          }
        />
      )}

      {editingPost && (
        <Modal
          open
          onClose={() => { if (!updateOpin.pending) setEditingPost(null); }}
          title="Editar publicación"
          description="Actualiza el texto de tu publicación en OPIN."
        >
          <form onSubmit={handleSaveEdit} className="space-y-3">
            {editError && <FormAlert tone="error" title={editError} />}
            <textarea
              rows={4}
              maxLength={maxOpinLength}
              value={editDraft}
              disabled={updateOpin.pending}
              onChange={(e) => setEditDraft(e.target.value)}
              className="w-full resize-none rounded-xl border border-line bg-surface-muted px-3 py-2.5 text-sm text-fg placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-brand disabled:opacity-60"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-fg-muted">
                {editDraft.length}/{maxOpinLength}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={updateOpin.pending}
                  onClick={() => setEditingPost(null)}
                  className="inline-flex h-10 items-center rounded-xl border border-line bg-surface px-3.5 text-xs font-semibold text-fg-muted hover:bg-surface-muted"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!editDraft.trim() || updateOpin.pending}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-bold text-white hover:bg-brand-strong disabled:opacity-40"
                >
                  <span>{updateOpin.pending ? 'Guardando…' : 'Guardar cambios'}</span>
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}

      {removingPost && (
        <Modal
          open
          onClose={() => { if (!removeOpin.pending) setRemovingPost(null); }}
          title="Eliminar publicación"
          description="Tu publicación dejará de verse en OPIN."
        >
          <div className="space-y-4">
            {removeError && <FormAlert tone="error" title={removeError} />}
            <p className="rounded-xl border border-line bg-surface-muted p-3 text-sm text-fg line-clamp-3">
              {removingPost.content}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={removeOpin.pending}
                onClick={() => setRemovingPost(null)}
                className="inline-flex h-10 items-center rounded-xl border border-line bg-surface px-3.5 text-xs font-semibold text-fg-muted hover:bg-surface-muted"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={removeOpin.pending}
                onClick={() => { void handleConfirmRemove(); }}
                className="inline-flex h-10 items-center rounded-xl bg-danger px-4 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
              >
                {removeOpin.pending ? 'Eliminando…' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {inboxPost && inboxPost.authorProfileId && (
        <Modal
          open
          onClose={() => setInboxPost(null)}
          title={`Enviar al Inbox de ${inboxPost.authorDisplayName}`}
        >
          <OpinInboxComposer
            postId={inboxPost.id}
            recipientUserId={inboxPost.authorProfileId}
            recipientName={inboxPost.authorDisplayName}
            onSend={async ({ postId, recipientUserId, content }) => {
              const res = await sendInbox.run({ postId, recipientUserId, content });
              return res.ok
                ? { ok: true }
                : { ok: false, message: res.message || 'No pudimos enviar tu mensaje al Inbox.' };
            }}
            onCancel={() => setInboxPost(null)}
          />
        </Modal>
      )}
    </>
  );
}
