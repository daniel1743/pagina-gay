import { useRef, useState, type PointerEvent as ReactPointerEvent, type TouchEvent as ReactTouchEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { BanIcon, ChevronDownIcon, CopyIcon, FlagIcon, ReplyIcon, SmilePlusIcon, Trash2Icon, UserIcon, UsersIcon } from 'lucide-react';
type ReviewRoomDemo = import('./fixtures').ReviewRoomDemo;
type ReviewRoomMessage = import('./fixtures').ReviewRoomMessage;
import { ChatShell } from '@/components/v2/ChatShell';
import { ChatQuickProfile, Composer, JumpToLatest, ThreadHeader } from '@/components/v2/ChatParts';
import { RoomMark } from '@/components/v2/chat-room-mark';
import { useChatScroll } from '@/components/v2/chat-scroll';
import { Modal } from '@/components/v2/ui/Modal';
import { ParticipantsButton } from '@/components/v2/ParticipantsDrawer';
import { ports, useApp } from '@/v2/runtime';
import { findReviewSticker, ReviewSticker, ReviewStickerPicker } from './stickers';
import { createSwipeTracker } from '@/components/v2/chat-swipe';
import type { MessageVM } from '@/contracts/models';

const QUICK_REACTIONS = ['❤️', '😂', '😮', '🔥', '👏', '😈'] as const;
const MAGIC_SWIPE_THRESHOLD = 56;

function useMagicReviewSwipe({ direction, onTrigger }: { direction: 1 | -1; onTrigger: () => void }) {
  const tracker = useRef(createSwipeTracker({ direction, threshold: MAGIC_SWIPE_THRESHOLD }));
  const [snapshot, setSnapshot] = useState({ offset: 0, armed: false });
  const dragging = useRef(false);
  const onTouchStart = (event: ReactTouchEvent) => { const touch = event.touches[0]; if (!touch) return; dragging.current = true; tracker.current.start(touch.clientX, touch.clientY); };
  const onTouchMove = (event: ReactTouchEvent) => { const touch = event.touches[0]; if (!touch || !dragging.current) return; const next = tracker.current.move(touch.clientX, touch.clientY); setSnapshot({ offset: next.offset, armed: next.armed }); };
  const onTouchEnd = () => { if (!dragging.current) return; dragging.current = false; if (tracker.current.end() === 'triggered') onTrigger(); setSnapshot({ offset: 0, armed: false }); };
  const onTouchCancel = () => { dragging.current = false; tracker.current.cancel(); setSnapshot({ offset: 0, armed: false }); };
  const onPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch') return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    dragging.current = true;
    tracker.current.start(event.clientX, event.clientY);
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch' || !dragging.current) return;
    const next = tracker.current.move(event.clientX, event.clientY);
    setSnapshot({ offset: next.offset, armed: next.armed });
  };
  const onPointerUp = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch' || !dragging.current) return;
    dragging.current = false;
    if (tracker.current.end() === 'triggered') onTrigger();
    setSnapshot({ offset: 0, armed: false });
  };
  const onPointerCancel = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch') return;
    dragging.current = false;
    tracker.current.cancel();
    setSnapshot({ offset: 0, armed: false });
  };
  return { ...snapshot, dragging: dragging.current, onTouchStart, onTouchMove, onTouchEnd, onTouchCancel, onPointerDown, onPointerMove, onPointerUp, onPointerCancel };
}

function ReviewMembers({ demo }: { demo: ReviewRoomDemo }) {
  return (
    <div className="p-5">
      <div className="flex flex-col items-center text-center">
        <RoomMark title={demo.room.title} id={demo.room.id} size="lg" />
        <h2 className="mt-3 text-[17px] font-bold text-fg">{demo.room.title}</h2>
        {demo.room.description && <p className="mt-1 text-[13px] text-fg-muted">{demo.room.description}</p>}
      </div>
      <h3 className="mt-6 text-[13px] font-bold text-fg">Normas</h3>
      <p className="mt-1 text-[13px] leading-5 text-fg-muted">Respeto ante todo. Nada de spam ni contenido ilegal.</p>
      <h3 className="mt-6 text-[13px] font-bold text-fg">En la sala</h3>
      <ul className="mt-2 space-y-1.5" aria-label="Personas en la sala">
        {demo.participants.map(({ person, status, chip }) => (
          <li key={person.id} className="flex min-w-0 items-center gap-2 rounded-xl px-2 py-2 hover:bg-surface-muted">
            <span className="relative shrink-0">
              <img src={person.demoAvatar} alt="" className="h-9 w-9 rounded-full object-cover" />
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-success ring-2 ring-surface" aria-label="En línea" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block break-words text-[13px] font-semibold text-fg">{person.displayName}</span>
              <span className="block text-[11px] text-fg-muted">{status}</span>
            </span>
            <span className="max-w-[8rem] shrink-0 rounded-full bg-brand-soft px-2 py-1 text-[10px] font-semibold text-brand">{chip}</span>
            <Link to="/u/$personId" params={{ personId: person.id }} aria-label={`Ver perfil de ${person.displayName}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-fg-muted hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
              <UsersIcon className="h-4 w-4" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReviewMessage({ item, deleted, reactionAdds, onOpenActions, onReply, onProfile }: { item: ReviewRoomMessage; deleted?: boolean; reactionAdds: string[]; onOpenActions: () => void; onReply: () => void; onProfile: () => void }) {
  const sticker = item.stickerId ? findReviewSticker(item.stickerId) : undefined;
  const nativeSticker = Boolean(sticker && !deleted && !item.moderation);
  const longPress = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const triggerReply = () => { suppressClick.current = true; onReply(); };
  const swipe = useMagicReviewSwipe({ direction: 1, onTrigger: triggerReply });
  const clearLongPress = () => { if (longPress.current !== null) window.clearTimeout(longPress.current); longPress.current = null; };
  const startLongPress = (event: React.PointerEvent) => {
    if (event.pointerType !== 'touch') return;
    clearLongPress();
    longPress.current = window.setTimeout(() => { suppressClick.current = true; onOpenActions(); }, 420);
  };
  const clickActions = () => { clearLongPress(); if (suppressClick.current) { suppressClick.current = false; return; } onOpenActions(); };
  const addedCounts = reactionAdds.reduce<Record<string, number>>((counts, emoji) => ({ ...counts, [emoji]: (counts[emoji] ?? 0) + 1 }), {});
  const reactions = item.reactions
    .map((reaction) => ({ emoji: reaction.emoji, count: reaction.count + (addedCounts[reaction.emoji] ?? 0) }))
    .concat(Object.entries(addedCounts).filter(([emoji]) => !item.reactions.some((reaction) => reaction.emoji === emoji)).map(([emoji, count]) => ({ emoji, count })));
  const time = new Date(item.createdAt).toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' });
  const showTime = !deleted && !item.moderation;
  // Con imagen o respuesta la burbuja la ensancha otro bloque, así que el
  // timestamp absoluto se montaría sobre la última línea de texto. En esos
  // casos va en una fila propia abajo a la derecha; en texto puro se reserva
  // espacio en línea (como el modelo) para que no choque con la última línea.
  const flowTime = showTime && !nativeSticker && Boolean(item.demoImage || item.reply);
  const absoluteTime = showTime && !nativeSticker && !flowTime;
  return (
    <li className={`group flex w-full min-w-0 ${item.isOwn ? 'justify-end' : 'justify-start'}`} style={{ transform: swipe.offset ? `translateX(${swipe.offset}px)` : undefined, transition: swipe.dragging ? 'none' : 'transform 150ms ease-out' }} onTouchStart={swipe.onTouchStart} onTouchMove={swipe.onTouchMove} onTouchEnd={swipe.onTouchEnd} onTouchCancel={swipe.onTouchCancel} onPointerDown={swipe.onPointerDown} onPointerMove={swipe.onPointerMove} onPointerUp={swipe.onPointerUp} onPointerCancel={swipe.onPointerCancel}>
      <div className={`relative flex min-w-0 max-w-[86%] flex-col sm:max-w-[72%] ${item.isOwn ? 'items-end' : 'items-start'}`}>
        <div className={`flex min-w-0 max-w-full items-end gap-2 ${item.isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
          {!item.isOwn && (
            <div className="w-9 shrink-0 self-start pt-0.5">
              <button type="button" aria-label={`Vista rápida de ${item.author.displayName}`} onClick={(event) => { event.stopPropagation(); onProfile(); }} className="flex h-9 w-9 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"><img src={item.author.demoAvatar} alt="" className="h-9 w-9 rounded-full object-cover" /></button>
            </div>
          )}
          <div className={`relative min-w-0 max-w-full text-[15px] leading-[1.38] ${nativeSticker ? 'overflow-visible' : `overflow-hidden rounded-[18px] ${item.isOwn ? 'rounded-br-[6px] bg-brand text-primary-foreground' : 'rounded-bl-[6px] bg-surface text-fg shadow-e1'}`}`} onPointerDown={startLongPress} onPointerUp={clearLongPress} onPointerLeave={clearLongPress} onContextMenu={(event) => { event.preventDefault(); onOpenActions(); }} onClick={clickActions}>
            {!item.isOwn && <div className="flex flex-wrap items-center gap-1 px-3 pt-1.5"><button type="button" onClick={(event) => { event.stopPropagation(); onProfile(); }} className="break-words text-left text-[13.5px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand">{item.author.displayName}</button>{item.chips.map((chip) => <span key={chip} className="rounded-full bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold text-brand">{chip}</span>)}</div>}
            {item.isOwn && item.chips.length > 0 && <div className="flex flex-wrap justify-end gap-1 px-3 pt-2">{item.chips.map((chip) => <span key={chip} className="rounded-full bg-primary-foreground/15 px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">{chip}</span>)}</div>}
            {deleted ? <p className="mx-2 mb-2 mt-2 rounded-xl border border-dashed border-line-strong px-2.5 py-1.5 text-[12px] italic text-fg-muted">Mensaje eliminado (solo revisión)</p> : item.moderation && <p className="mx-2 mb-2 mt-2 rounded-xl border border-dashed border-line-strong px-2.5 py-1.5 text-[12px] italic text-fg-muted">{item.moderation}</p>}
            {item.reply && <div className="mx-1 mt-1 overflow-hidden rounded-[12px] border-l-[3px] border-brand bg-surface-muted py-1 pl-2 pr-2.5 text-[13px] text-fg-muted"><p className="break-words font-semibold">{item.reply.authorName}</p><p className="break-words">{item.reply.preview}</p></div>}
            {item.demoImage && <img src={item.demoImage} alt="Imagen compartida en la sala" className="mx-2 mt-2 block aspect-video max-w-[calc(100%-1rem)] rounded-xl object-cover" />}
            {nativeSticker && sticker && <div className="relative px-1 pb-2 pt-1"><ReviewSticker sticker={sticker} size={124} /></div>}
            {!deleted && !item.moderation && item.content && <p className={`break-words whitespace-pre-wrap px-3 pt-1.5 ${flowTime ? 'pb-1' : 'pb-2'}`}>{item.content}{absoluteTime && <span aria-hidden className={`inline-block ${item.isOwn ? 'w-[72px]' : 'w-[60px]'}`} />}</p>}
            {flowTime && <div className="flex justify-end px-3 pb-1.5"><time className={`flex items-center gap-0.5 text-[11px] leading-none ${item.isOwn ? 'text-primary-foreground/75' : 'text-fg-subtle'}`} dateTime={item.createdAt}>{time}{item.isOwn && <span aria-label="Enviado">✓</span>}</time></div>}
            {showTime && nativeSticker && <time className="pointer-events-none absolute bottom-1 right-0 rounded-full bg-navy/60 px-1.5 py-0.5 text-[10px] text-white" dateTime={item.createdAt}>{time}</time>}
            {absoluteTime && item.content && <time className={`pointer-events-none absolute bottom-[6px] right-2.5 flex items-center gap-0.5 text-[11px] leading-none ${item.isOwn ? 'text-primary-foreground/75' : 'text-fg-subtle'}`} dateTime={item.createdAt}>{time}{item.isOwn && <span aria-label="Enviado">✓</span>}</time>}
          </div>
          <div className="hidden shrink-0 items-center self-center opacity-0 transition-opacity duration-150 focus-within:opacity-100 group-hover:opacity-100 md:flex">
            <button type="button" aria-label="Reaccionar" className="flex h-8 w-8 items-center justify-center rounded-full text-fg-subtle hover:bg-surface-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" onClick={(event) => { event.stopPropagation(); onOpenActions(); }}>
              <SmilePlusIcon className="h-4 w-4" aria-hidden />
            </button>
            <button type="button" aria-label="Responder" className="flex h-8 w-8 items-center justify-center rounded-full text-fg-subtle hover:bg-surface-muted hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" onClick={(event) => { event.stopPropagation(); triggerReply(); }}>
              <ReplyIcon className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
        {reactions.length > 0 && (
          <div className={`relative z-[2] -mt-1.5 flex flex-wrap gap-1 ${item.isOwn ? 'justify-end pr-2' : 'pl-12'}`} aria-label="Reacciones">
            {reactions.map((reaction) => (
              <span key={reaction.emoji} className="flex h-6 items-center gap-0.5 rounded-full bg-surface-elevated px-1.5 text-[12px] font-semibold text-fg-muted shadow-e1 ring-2 ring-canvas">
                <span className="text-[13px] leading-none">{reaction.emoji}</span>
                {reaction.count > 1 && <span className="tabular-nums">{reaction.count}</span>}
              </span>
            ))}
          </div>
        )}
      </div>
    </li>
  );
}

function ReviewMessageActions({ item, onClose, onReaction, onCopy, onDelete, onProfile, onNotice }: { item: ReviewRoomMessage; onClose: () => void; onReaction: (emoji: string) => void; onCopy: () => void; onDelete: () => void; onProfile: () => void; onNotice: (message: string) => void }) {
  const [more, setMore] = useState(false);
  return (
    <Modal open onClose={onClose} title="Acciones del mensaje" size="sm" closeSize="md">
      <div className="space-y-3 pb-safe">
        <div className="flex flex-wrap justify-center gap-1.5 rounded-full bg-surface-muted p-1.5" aria-label="Reacciones rápidas">
          {QUICK_REACTIONS.map((emoji) => <button key={emoji} type="button" aria-label={`Reaccionar con ${emoji}`} className="flex h-11 w-11 items-center justify-center rounded-full text-[25px] hover:bg-surface hover:shadow-e1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" onClick={() => { onReaction(emoji); onClose(); }}>{emoji}</button>)}
        </div>
        <div className={`flex ${item.isOwn ? 'justify-end' : 'justify-start'}`}><div className="max-w-[85%] rounded-[18px] bg-surface-muted px-3.5 py-2 text-[14px] text-fg"><p className="font-semibold">{item.author.displayName}</p><p className="line-clamp-3">{item.content ?? (item.stickerId ? 'Sticker' : item.demoImage ? 'Foto' : 'Mensaje')}</p></div></div>
        <div className="overflow-hidden rounded-2xl bg-surface-muted">
          {item.content && <button type="button" className="flex h-12 w-full items-center gap-3 border-b border-line px-4 text-left text-[15px] font-medium text-fg hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" onClick={() => { onCopy(); onClose(); }}><CopyIcon className="h-[18px] w-[18px]" aria-hidden />Copiar mensaje</button>}
          {item.isOwn ? <button type="button" className="flex h-12 w-full items-center gap-3 px-4 text-left text-[15px] font-medium text-danger hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" onClick={() => { onDelete(); onClose(); }}><Trash2Icon className="h-[18px] w-[18px]" aria-hidden />Eliminar para todos</button> : <>
            <button type="button" className="flex h-12 w-full items-center gap-3 border-b border-line px-4 text-left text-[15px] font-medium text-fg hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" onClick={() => { onProfile(); onClose(); }}><UserIcon className="h-[18px] w-[18px]" aria-hidden />Ver perfil</button>
            <button type="button" aria-expanded={more} className="flex h-12 w-full items-center gap-3 px-4 text-left text-[15px] font-medium text-fg hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" onClick={() => setMore((value) => !value)}><ChevronDownIcon className={`h-[18px] w-[18px] transition-transform ${more ? 'rotate-180' : ''}`} aria-hidden />{more ? 'Menos' : 'Más'}</button>
            {more && <div className="border-t border-line"><button type="button" className="flex h-12 w-full items-center gap-3 border-b border-line px-4 text-left text-[15px] font-medium text-fg hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" onClick={() => { onNotice('Reportar queda pendiente de backend en esta demo.'); onClose(); }}><FlagIcon className="h-[18px] w-[18px]" aria-hidden />Reportar mensaje</button><button type="button" className="flex h-12 w-full items-center gap-3 px-4 text-left text-[15px] font-medium text-danger hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand" onClick={() => { onNotice('Bloquear queda pendiente de backend en esta demo.'); onClose(); }}><BanIcon className="h-[18px] w-[18px]" aria-hidden />Bloquear a {item.author.displayName}</button></div>}
          </>}
        </div>
      </div>
    </Modal>
  );
}

function reviewMessageAsVM(item: ReviewRoomMessage): MessageVM {
  return {
    id: item.id, clientId: null, conversationId: null, roomId: 'r0', author: { authorDisplayName: item.author.displayName, authorAvatarPresentation: item.author.photo, authorProfileId: item.author.id, attribution: 'canonical', canOpenAuthorProfile: true, canRequestPrivateChat: true, canStartPrivateChat: false }, content: item.content, media: item.demoImage ? { kind: 'image', presentationHandle: item.id, alt: 'Imagen compartida en la sala' } : null, createdAt: item.createdAt, editedAt: null, isOwn: Boolean(item.isOwn), canRemove: Boolean(item.isOwn), canReport: !item.isOwn, reply: null, receipt: 'read',
  };
}

function ReviewRoomBody({ demo, deletedIds, reactionAdds, onOpenActions, onReply, onProfile }: { demo: ReviewRoomDemo; deletedIds: Set<string>; reactionAdds: Record<string, string[]>; onOpenActions: (item: ReviewRoomMessage) => void; onReply: (item: ReviewRoomMessage) => void; onProfile: (item: ReviewRoomMessage) => void }) {
  const { scroller, following, unseen, onScroll, jumpToLatest } = useChatScroll({ count: demo.messages.length });
  return (
    <div className="relative min-h-0 flex-1">
      <div ref={scroller} onScroll={onScroll} data-chat-scroller className="h-full min-w-0 overflow-y-auto overflow-x-hidden">
        <ul aria-label="Mensajes de la sala" className="mx-auto flex min-h-full min-w-0 max-w-3xl flex-col justify-end gap-2.5 px-2 pb-3 pt-2 sm:px-4">
          <li className="flex items-center gap-3 py-1.5" aria-label="Hoy"><span className="h-px flex-1 bg-line" /><span className="rounded-full bg-surface px-2.5 py-1 text-[11px] font-bold text-fg-muted shadow-e1">Hoy</span><span className="h-px flex-1 bg-line" /></li>
          {demo.messages.map((item) => <ReviewMessage item={item} key={item.id} deleted={deletedIds.has(item.id)} reactionAdds={reactionAdds[item.id] ?? []} onOpenActions={() => onOpenActions(item)} onReply={() => onReply(item)} onProfile={() => onProfile(item)} />)}
        </ul>
      </div>
      {!following && <JumpToLatest count={unseen} onJump={jumpToLatest} />}
    </div>
  );
}

export function ReviewRoomThread({ demo, roomId }: { demo: ReviewRoomDemo; roomId: string }) {
  const [membersOpen, setMembersOpen] = useState(false);
  const [selectedSticker, setSelectedSticker] = useState<string | null>(null);
  const [selectedReply, setSelectedReply] = useState<ReviewRoomMessage | null>(null);
  const [actionsFor, setActionsFor] = useState<ReviewRoomMessage | null>(null);
  const [profileFor, setProfileFor] = useState<ReviewRoomMessage | null>(null);
  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => new Set());
  const [reactionAdds, setReactionAdds] = useState<Record<string, string[]>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const { scopeRevision } = useApp();
  const navigate = useNavigate();
  return (
    <>
      <ChatShell section="salas" activeThreadId={roomId} people={<ReviewMembers demo={demo} />}>
        <ThreadHeader
          title={demo.room.title}
          subtitle={demo.room.description ?? undefined}
          leading={<RoomMark title={demo.room.title} id={demo.room.id} size="sm" />}
          back="/chat/salas"
          actions={<ParticipantsButton open={membersOpen} onClick={() => setMembersOpen(true)} />}
        />
        <div className="shrink-0 border-b border-line bg-surface px-3 py-2 text-[12px] text-fg-muted">Activa ahora · La sala de todos. Preséntate y conversa.</div>
        <ReviewRoomBody demo={demo} deletedIds={deletedIds} reactionAdds={reactionAdds} onOpenActions={setActionsFor} onReply={setSelectedReply} onProfile={setProfileFor} />
        {notice && <p role="status" className="shrink-0 border-t border-line bg-surface px-3 py-1.5 text-center text-[12px] text-fg-muted">{notice}</p>}
        {selectedSticker && <p className="sr-only" aria-live="polite">Sticker {findReviewSticker(selectedSticker)?.label} seleccionado. El envío real de stickers queda pendiente de contrato.</p>}
        <Composer
          placeholder={`Mensaje en ${demo.room.title}`}
          reply={selectedReply ? reviewMessageAsVM(selectedReply) : null}
          onCancelReply={() => setSelectedReply(null)}
          stickerPicker={<ReviewStickerPicker onSelect={setSelectedSticker} />}
          onSend={async (input) => {
            const result = await ports.invoke('rooms.send', { roomId, content: input.content, clientId: input.clientId, clientMutationId: input.clientMutationId, mediaObjectId: null, replyToMessageId: input.replyToMessageId }, { scopeRevision });
            return result.ok ? null : result;
          }}
        />
      </ChatShell>
      <ChatQuickProfile author={profileFor ? reviewMessageAsVM(profileFor).author : null} onClose={() => setProfileFor(null)} />
      <Modal open={membersOpen} onClose={() => setMembersOpen(false)} variant="drawer" title="Personas en la sala">
        <ReviewMembers demo={demo} />
      </Modal>
      {actionsFor && <ReviewMessageActions
        item={actionsFor}
        onClose={() => setActionsFor(null)}
        onReaction={(emoji) => setReactionAdds((current) => ({ ...current, [actionsFor.id]: [...(current[actionsFor.id] ?? []), emoji] }))}
        onCopy={() => { if (!actionsFor.content) return; void navigator.clipboard?.writeText(actionsFor.content).catch(() => undefined); setNotice('Mensaje copiado (review).'); }}
        onDelete={() => setDeletedIds((current) => new Set(current).add(actionsFor.id))}
        onProfile={() => { void navigate({ to: '/u/$personId', params: { personId: actionsFor.author.id } }); }}
        onNotice={setNotice}
      />}
    </>
  );
}
