import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { BookmarkIcon, HeartIcon, Share2Icon } from 'lucide-react';
import type { OpinCommentVM, OpinPostVM, ProductRules } from '@/contracts/models';
import { ports, useApp, useMutation } from '@/v2/runtime';
import { useCapability } from '@/v2/capability';
import { Button } from './ui/Button';
import { Textarea } from './ui/Textarea';
import { Modal } from './ui/Modal';
import { FormAlert } from './layout/FormAlert';
import { ReportAction } from './SafetyActions';

export function OpinActions({ post: p, rules, refresh }: { post: OpinPostVM; rules: ProductRules; refresh: () => void }) {
  const like = useMutation('opin.setLike');
  const reaction = useMutation('opin.setReaction');
  const favorite = useMutation('opin.setFavorite');
  const update = useMutation('opin.update');
  const remove = useMutation('opin.remove');
  const state = useMutation('opin.setState');
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [text, setText] = useState(p.content);
  const [share, setShare] = useState<string | null>(null);
  const [shareError, setShareError] = useState('');
  const { scopeRevision } = useApp();
  const navigate = useNavigate();
  const error = like.error ?? reaction.error ?? favorite.error ?? update.error ?? remove.error ?? state.error;
  const postId = p.id;
  // Entity capability AND certified availability must both allow the action; otherwise it is hidden (fail-closed).
  const canLike = useCapability('opin.setLike', p.canLike).allowed;
  const canReact = useCapability('opin.setReaction', p.canReact).allowed;
  const canFavorite = useCapability('opin.setFavorite', p.canFavorite).allowed;
  const canShare = useCapability('opin.shareIntent', p.canShare).allowed;
  const canEdit = useCapability('opin.update', p.canEdit).allowed;
  const canSetState = useCapability('opin.setState', p.canEdit).allowed;
  const canRemove = useCapability('opin.remove', p.canRemove).allowed;
  return <div className="space-y-3">
    <p className="text-sm text-fg-muted">{p.discussionState === 'open' ? 'Conversación abierta' : 'Conversación cerrada'}</p>
    <div className="flex flex-wrap gap-2">
      {canLike && <Button size="sm" variant="ghost" aria-pressed={p.myLike} loading={like.pending} leftIcon={<HeartIcon className="h-4 w-4" />} onClick={async () => { const r = await like.run({ postId, desired: !p.myLike }); if (r.ok) refresh(); }}>{p.myLike ? 'Quitar me gusta' : 'Me gusta'}</Button>}
      {canFavorite && <Button size="sm" variant="ghost" aria-pressed={p.isFavorited} loading={favorite.pending} leftIcon={<BookmarkIcon className="h-4 w-4" />} onClick={async () => { const r = await favorite.run({ postId, desired: !p.isFavorited }); if (r.ok) refresh(); }}>{p.isFavorited ? 'Quitar guardado' : 'Guardar'}</Button>}
      {canShare && <Button size="sm" variant="ghost" leftIcon={<Share2Icon className="h-4 w-4" />} onClick={async () => { const r = await ports.invoke('opin.shareIntent', { postId }, { scopeRevision }); if (r.ok && r.data.postId === postId && r.data.internalRoute === `/opin/${encodeURIComponent(postId)}`) setShare(r.data.internalRoute); else setShareError(r.ok ? 'Enlace no confirmado' : r.message); }}>Compartir</Button>}
      {canEdit && <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>Editar</Button>}
      {canSetState && <Button size="sm" variant="ghost" loading={state.pending} onClick={async () => { const r = await state.run({ postId, discussionState: p.discussionState === 'open' ? 'closed' : 'open' }); if (r.ok) refresh(); }}>{p.discussionState === 'open' ? 'Cerrar conversación' : 'Abrir conversación'}</Button>}
      {canRemove && <Button size="sm" variant="ghost" onClick={() => setRemoving(true)}>Eliminar</Button>}
      {p.canReport && <ReportAction targetType="opin" targetId={postId} />}
    </div>
    {canReact && <div className="flex flex-wrap gap-2">{rules.reactions.map((r) => <Button size="sm" variant="secondary" key={r} aria-label={`Reacción ${r}`} aria-pressed={p.myReactions.includes(r)} loading={reaction.pending} onClick={async () => { const result = await reaction.run({ postId, reaction: r, desired: !p.myReactions.includes(r) }); if (result.ok) refresh(); }}>{r}{p.reactionSummary.find((s) => s.reaction === r)?.currentCount ?? ''}</Button>)}</div>}
    {error && <FormAlert tone="error" title={error.message} />}
    {shareError && <FormAlert tone="error" title={shareError} />}
    {share && <Link to="/opin/$opinId" params={{ opinId: postId }} className="block break-all text-sm text-brand underline">{share}</Link>}
    <Modal open={editing} onClose={() => setEditing(false)} title="Editar OPIN"><div className="space-y-3"><Textarea label="Publicación" value={text} onChange={(e) => setText(e.target.value)} maxLength={rules.opinBody.max} showCount />{update.error && <FormAlert tone="error" title={update.error.message} />}<Button loading={update.pending} disabled={text.trim().length < rules.opinBody.min} onClick={async () => { const r = await update.run({ postId, content: text.trim() }); if (r.ok) { setEditing(false); refresh(); } }}>Guardar</Button></div></Modal>
    <Modal open={removing} onClose={() => setRemoving(false)} title="Eliminar publicación">{remove.error && <FormAlert tone="error" title={remove.error.message} />}<Button variant="danger" loading={remove.pending} onClick={async () => { const r = await remove.run({ postId }); if (r.ok) void navigate({ to: '/opin' }); }}>Confirmar eliminación</Button></Modal>
  </div>;
}

export function CommentActions({ comment: c, post, rules, refresh }: { comment: OpinCommentVM; post: OpinPostVM; rules: ProductRules; refresh: () => void }) {
  const reply = useMutation('opin.reply');
  const remove = useMutation('opin.removeComment');
  const [open, setOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [text, setText] = useState('');
  const canReply = useCapability('opin.reply', c.canReply).allowed;
  const canRemoveComment = useCapability('opin.removeComment', c.canRemove).allowed;
  return <div className="mt-3 space-y-3"><div className="flex flex-wrap gap-2">
    {canReply && post.discussionState === 'open' && <Button size="sm" variant="ghost" onClick={() => setOpen((v) => !v)}>Responder</Button>}
    {canRemoveComment && <Button size="sm" variant="ghost" onClick={() => setRemoving(true)}>Eliminar comentario</Button>}
    {c.canReport && <ReportAction targetType="comment" targetId={c.id} />}
  </div>{open && <><Textarea label={`Responder a ${c.authorDisplayName}`} value={text} onChange={(e) => setText(e.target.value)} maxLength={rules.commentBody.max} showCount />{reply.error && <FormAlert tone="error" title={reply.error.message} />}<Button size="sm" loading={reply.pending} disabled={text.trim().length < rules.commentBody.min} onClick={async () => { const r = await reply.run({ postId: post.id, parentCommentId: c.id, content: text.trim() }); if (r.ok) { setText(''); setOpen(false); refresh(); } }}>Enviar respuesta</Button></>}
    <Modal open={removing} onClose={() => setRemoving(false)} title="Eliminar comentario">{remove.error && <FormAlert tone="error" title={remove.error.message} />}<Button variant="danger" loading={remove.pending} onClick={async () => { const r = await remove.run({ commentId: c.id }); if (r.ok) { setRemoving(false); refresh(); } }}>Confirmar eliminación</Button></Modal>
  </div>;
}