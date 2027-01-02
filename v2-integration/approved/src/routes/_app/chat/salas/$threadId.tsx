import { useCapability } from '@/v2/capability';
import { effectiveAvailability } from '@/v2/availability';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ScrollTextIcon, UsersIcon } from 'lucide-react';
import { ResourceView } from '@/components/v2/ResourceView';
import { Composer, JumpToLatest, MessageList, ThreadHeader } from '@/components/v2/ChatParts';
import { ChatStickerPicker, LocalStickerBubble, type ChatStickerEntry } from '@/components/v2/ChatStickerPicker';
import { ChatShell } from '@/components/v2/ChatShell';
import { RoomMark } from '@/components/v2/chat-room-mark';
import { WithRules } from '@/components/v2/views';
import type { MessageVM, ProductRules, RoomVM } from '@/contracts/models';
import { ports, useApp, useMutation, useOp, useStream, useStreamState } from '@/v2/runtime';
import { FormAlert } from '@/components/v2/layout/FormAlert';
import { Modal } from '@/components/v2/ui/Modal';
import { Button } from '@/components/v2/ui/Button';
import { PresenceControls } from '@/components/v2/PresenceControls';
import { ParticipantsButton, ParticipantsDrawer } from '@/components/v2/ParticipantsDrawer';
import { Menu } from '@/components/v2/ui/Menu';
import { ChatRoomInfo, RoomNotice } from '@/components/v2/ChatRoomInfo';
import { EntryProfileForm } from '@/components/v2/EntryProfileForm';
import { useChatScroll } from '@/components/v2/chat-scroll';
import { replyFor, selectReply, type ReplySelection } from '@/components/v2/chat-reply-selection';
import { privateHead } from '@/v2/seo';
import { chatPhotoGateOf, participationOf } from '@/v2/temporary-avatar';
import { evaluateTemporaryAvatarVisit } from '@/v2/temporary-avatar-visit';
import { useEntryProfile } from '@/v2/entry-profile';
import { devReviewActive, loadReviewRoom, ReviewRoomThread } from 'virtual:chactivo-review';

export const Route = createFileRoute('/_app/chat/salas/$threadId')({ head: () => privateHead('Sala'), component: RoomThread });

const reviewRoomPath = devReviewActive();
const ROOM_REFRESH_INTERVAL_MS = 5_000;
const MESSAGE_PAGE_SIZE = 100;
const roomRealtimeCertified = effectiveAvailability('realtime.room').allowed;

function mergeMessages(...lists: readonly (readonly MessageVM[])[]): MessageVM[] {
  const byId = new Map<string, MessageVM>();
  for (const list of lists) for (const message of list) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

/** The scroll container lives with the message read, so it can follow its count. */
function RoomBody({
  roomId,
  rules,
  canReply,
  onReply,
  onMessagesChange,
  onMessageDeleted,
  extraMessages = [],
  localStickers = [],
  sendSignal,
}: {
  roomId: string;
  rules: ProductRules;
  canReply: boolean;
  onReply: (m: MessageVM) => void;
  onMessagesChange?: (messages: readonly MessageVM[]) => void;
  onMessageDeleted?: (messageId: string) => void;
  extraMessages?: readonly MessageVM[];
  localStickers?: readonly { id: string; sticker: ChatStickerEntry; createdAt: string }[];
  sendSignal: number;
}) {
  const { scopeRevision } = useApp();
  const canDeleteMessage = useCapability('rooms.deleteMessage').allowed;
  const deleteMessage = useMutation('rooms.deleteMessage');
  const [deletingMessage, setDeletingMessage] = useState<MessageVM | null>(null);
  const [deletedIds, setDeletedIds] = useState<ReadonlySet<string>>(() => new Set());
  const rooms = useOp('rooms.list', { cursor: null, limit: rules.pageLimitMax });
  const entityCanSend = rooms.data?.items.find((room) => room.id === roomId)?.canSend === true;
  const msgs = useOp('rooms.listMessages', { roomId, cursor: null, limit: MESSAGE_PAGE_SIZE }, [roomId]);
  const roomStream = useStreamState({ kind: 'room', roomId }, msgs.retry);
  const items = msgs.data?.items;
  const [historySignal, setHistorySignal] = useState(0);
  const [older, setOlder] = useState<{ items: MessageVM[]; cursor: string | null; loading: boolean; error: string | null }>({
    items: [], cursor: null, loading: false, error: null,
  });
  useEffect(() => {
    setOlder({ items: [], cursor: null, loading: false, error: null });
    setHistorySignal(0);
  }, [roomId, scopeRevision]);
  useEffect(() => {
    if (older.items.length === 0 && older.cursor === null && msgs.data) {
      setOlder((current) => ({ ...current, cursor: msgs.data?.nextCursor ?? null }));
    }
  }, [msgs.data, older.items.length, older.cursor]);
  const visibleItems = useMemo(
    () => mergeMessages(older.items, items ?? [], extraMessages).filter((m) => !deletedIds.has(m.id)),
    [older.items, items, extraMessages, deletedIds],
  );
  useEffect(() => {
    if (items && onMessagesChange) onMessagesChange(visibleItems);
  }, [items, onMessagesChange, visibleItems]);
  const count = msgs.data ? visibleItems.length + localStickers.length : 0;
  const newestKey = localStickers.at(-1)?.id ?? visibleItems.at(-1)?.id ?? null;
  const { scroller, following, unseen, onScroll, jumpToLatest } = useChatScroll({
    count,
    newestKey,
    historySignal,
    jumpSignal: sendSignal,
  });
  const loadOlder = async () => {
    if (!older.cursor || older.loading) return;
    const element = scroller.current;
    const beforeHeight = element?.scrollHeight ?? 0;
    const beforeTop = element?.scrollTop ?? 0;
    setOlder((current) => ({ ...current, loading: true, error: null }));
    const result = await ports.invoke(
      'rooms.listMessages',
      { roomId, cursor: older.cursor, limit: MESSAGE_PAGE_SIZE },
      { scopeRevision },
    );
    if (!result.ok) {
      setOlder((current) => ({ ...current, loading: false, error: result.message }));
      return;
    }
    setOlder((current) => ({
      items: mergeMessages(result.data.items, current.items),
      cursor: result.data.nextCursor,
      loading: false,
      error: null,
    }));
    setHistorySignal((signal) => signal + 1);
    requestAnimationFrame(() => {
      if (!element) return;
      element.scrollTop = beforeTop + (element.scrollHeight - beforeHeight);
    });
  };
  useEffect(() => {
    const realtimeHealthy = roomRealtimeCertified && roomStream.status === 'connected' && roomStream.receivedEvent;
    if (realtimeHealthy) return;
    let timer: number | null = null;
    const stop = () => {
      if (timer !== null) { window.clearInterval(timer); timer = null; }
    };
    const sync = () => {
      if (document.visibilityState !== 'visible') { stop(); return; }
      if (timer === null) timer = window.setInterval(msgs.retry, ROOM_REFRESH_INTERVAL_MS);
    };
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => { stop(); document.removeEventListener('visibilitychange', sync); };
  }, [msgs.retry, roomStream.receivedEvent, roomStream.status]);
  return (
    <div className="relative min-h-0 flex-1">
      <div ref={scroller} onScroll={onScroll} data-chat-scroller className="h-full overflow-y-auto">
        {older.cursor && (
          <div className="flex flex-col items-center gap-1 px-4 py-3">
            <button
              type="button"
              onClick={() => { void loadOlder(); }}
              disabled={older.loading}
              className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-fg-muted hover:bg-surface-muted disabled:opacity-60"
            >
              {older.loading ? 'Cargando mensajes anteriores…' : 'Cargar mensajes anteriores'}
            </button>
            {older.error && <p role="alert" className="text-xs text-danger">{older.error}</p>}
          </div>
        )}
        <ResourceView resource={msgs} empty={{ title: 'La sala está tranquila ahora', description: 'Rompe el hielo: cuenta qué te trae por aquí.' }}>
          {() => (
            <MessageList
              messages={visibleItems}
              onReply={canReply && entityCanSend ? onReply : undefined}
              onDelete={canDeleteMessage ? (message) => setDeletingMessage(message) : undefined}
              trailingItems={localStickers.map((item) => (
                <LocalStickerBubble key={item.id} sticker={item.sticker} createdAt={item.createdAt} />
              ))}
            />
          )}
        </ResourceView>
      </div>
      <Modal
        open={Boolean(deletingMessage)}
        onClose={() => { if (!deleteMessage.pending) setDeletingMessage(null); }}
        title="Eliminar mensaje"
        description="Tu mensaje dejará de mostrarse en la sala."
      >
        <div className="space-y-4">
          {deletingMessage?.content && (
            <p className="rounded-xl border border-line bg-surface-muted p-3 text-sm text-fg line-clamp-3">
              {deletingMessage.content}
            </p>
          )}
          {deleteMessage.error && <FormAlert tone="error" title={deleteMessage.error.message} />}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" disabled={deleteMessage.pending} onClick={() => setDeletingMessage(null)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              loading={deleteMessage.pending}
              onClick={async () => {
                if (!deletingMessage) return;
                const targetId = deletingMessage.id;
                const res = await deleteMessage.run({ messageId: targetId });
                if (res.ok) {
                  setDeletedIds((prev) => new Set(prev).add(targetId));
                  setOlder((current) => ({ ...current, items: current.items.filter((item) => item.id !== targetId) }));
                  onMessageDeleted?.(targetId);
                  setDeletingMessage(null);
                  void msgs.retry();
                }
              }}
            >
              Sí, eliminar
            </Button>
          </div>
        </div>
      </Modal>
      {/* Persistent live region: new messages are announced once, without
          turning the jump button itself into a noisy status widget. */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {unseen > 0 ? `${unseen} ${unseen === 1 ? 'mensaje nuevo' : 'mensajes nuevos'}` : ''}
      </p>
      {!following && <JumpToLatest count={unseen} onJump={jumpToLatest} />}
    </div>
  );
}

/**
 * Lectura de la sala para el cromo del hilo (marca, título, descripción,
 * bienvenida). Si la lectura no está disponible, `children` recibe `null` y
 * cada hueco decide qué mostrar: nunca un nombre ni una descripción inventados.
 */
function RoomReader({ roomId, children }: { roomId: string; children: (room: RoomVM | null, totalRooms: number) => ReactNode }) {
  const rules = useOp('app.getRules', undefined as never);
  if (rules.status !== 'populated' || !rules.data) return <>{children(null, 1)}</>;
  return (
    <RoomReaderWithRules roomId={roomId} limit={rules.data.pageLimitMax}>
      {children}
    </RoomReaderWithRules>
  );
}

function RoomReaderWithRules({ roomId, limit, children }: { roomId: string; limit: number; children: (room: RoomVM | null, totalRooms: number) => ReactNode }) {
  const rooms = useOp('rooms.list', { cursor: null, limit });
  const list = rooms.data?.items ?? [];
  const room = list.find((r) => r.id === roomId) ?? null;
  return <>{children(room, list.length || 1)}</>;
}

function ProductionRoomThread() {
  const { threadId } = Route.useParams();
  const navigate = useNavigate();
  const { scopeRevision, session } = useApp();
  const canSend = useCapability('rooms.send').allowed;
  const canJoinPresence = useCapability('presence.join').allowed;
  const onboarding = useOp('onboarding.getState', undefined as never);
  const ownProfile = useOp('profile.getOwn', undefined as never);
  const ownProfileId = session.data?.ownProfileId ?? ownProfile.data?.id ?? null;
  const entryProfile = useEntryProfile(ownProfileId);
  const needsEntryProfile = Boolean(ownProfileId && !entryProfile && !ownProfile.data?.entryProfile?.role);

  const participation = participationOf(onboarding.data);
  const visitGate = evaluateTemporaryAvatarVisit(ownProfileId, onboarding.data);
  const blockedByVisit = !visitGate.allowed;
  const photoGate = chatPhotoGateOf(onboarding.data, visitGate.allowed);
  const canParticipateNow = canSend && !participation.participationBlocked && !blockedByVisit && !photoGate.blocked && !needsEntryProfile;

  const [selection, setSelection] = useState<ReplySelection | null>(null);
  const [sendSignal, setSendSignal] = useState(0);
  const [peopleOpen, setPeopleOpen] = useState(false);
  const [roomMessages, setRoomMessages] = useState<readonly MessageVM[]>([]);
  const [confirmedMessages, setConfirmedMessages] = useState<readonly MessageVM[]>([]);
  const [localStickers, setLocalStickers] = useState<readonly { id: string; sticker: ChatStickerEntry; createdAt: string }[]>([]);
  useEffect(() => {
    setConfirmedMessages([]);
    setRoomMessages([]);
    setLocalStickers([]);
  }, [threadId, scopeRevision]);
  const reply = replyFor(selection, scopeRevision, threadId);
  const presenceError = useStream({ kind: 'presence', roomId: threadId }, () => {});
  const onMessagesChange = useCallback((messages: readonly MessageVM[]) => setRoomMessages(messages), []);

  return (
    <RoomReader roomId={threadId}>
      {(room, totalRooms) => {
        const singleRoomMode = totalRooms <= 1;
        const peoplePanel = (
          <ChatRoomInfo
            room={room}
            messages={roomMessages}
            presenceControls={<PresenceControls roomId={threadId} compact />}
          />
        );
        return (
          <ChatShell
            section="salas"
            activeThreadId={threadId}
            hideSidebar={singleRoomMode}
            people={peoplePanel}
          >
            <ThreadHeader
              title={room?.title ?? 'Principal'}
              subtitle={room?.description ?? ''}
              leading={room ? <RoomMark title={room.title} id={room.id} size="sm" /> : undefined}
              back="/chat/salas"
              hideBack={singleRoomMode}
              actions={
                <div className="flex items-center gap-1">
                  <ParticipantsButton onClick={() => setPeopleOpen(true)} open={peopleOpen} className="xl:hidden" />
                  <Menu label="Opciones de la sala" items={[
                    { label: 'Normas de la comunidad', icon: ScrollTextIcon, onSelect: () => { void navigate({ to: '/legal/$slug', params: { slug: 'normas' } }); } },
                    { label: 'Personas en la sala', icon: UsersIcon, onSelect: () => setPeopleOpen(true) },
                  ]} />
                </div>
              }
            />
            <RoomNotice key={threadId} />
            {presenceError && canJoinPresence && <FormAlert tone="info" title="Presencia no disponible" />}
            {needsEntryProfile && ownProfileId ? (
              <div className="min-h-0 flex-1 overflow-y-auto bg-canvas p-4 sm:p-6">
                <div className="mx-auto max-w-xl rounded-2xl border border-line bg-surface p-5 shadow-e1">
                  <h2 className="text-lg font-extrabold tracking-tight text-fg">Completa tu perfil de entrada</h2>
                  <p className="mt-1 text-sm text-fg-muted">
                    Antes de participar en Principal, elige tu comuna de Chile y tu rol. Puedes editar tus preferencias cuando quieras.
                  </p>
                  <div className="mt-4">
                    <EntryProfileForm
                      profileId={ownProfileId}
                      initialCity={ownProfile.data?.city ?? null}
                      displayName={ownProfile.data?.displayName}
                      serverValues={ownProfile.data?.entryProfile}
                      onSaved={() => {}}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <>
                <WithRules>
                  {(r) => (
                    <RoomBody
                      roomId={threadId}
                      rules={r}
                      canReply={canParticipateNow}
                      onMessagesChange={onMessagesChange}
                      onMessageDeleted={(messageId) => {
                        setConfirmedMessages((current) => current.filter((item) => item.id !== messageId));
                        setRoomMessages((current) => current.filter((item) => item.id !== messageId));
                      }}
                      extraMessages={confirmedMessages}
                      localStickers={localStickers}
                      sendSignal={sendSignal}
                      onReply={(message) => setSelection(selectReply(message, scopeRevision, threadId))}
                    />
                  )}
                </WithRules>
                <RoomComposer
                  roomId={threadId}
                  certified={canParticipateNow}
                  disabled={!canParticipateNow}
                  photoRequiredNotice={photoGate.notice}
                  stickerPicker={
                    <ChatStickerPicker
                      disabled={!canParticipateNow}
                      onPickSticker={(sticker) => {
                        setLocalStickers((prev) => [
                          ...prev,
                          { id: `local-sticker-${Date.now()}-${prev.length}`, sticker, createdAt: new Date().toISOString() },
                        ]);
                        setSendSignal((n) => n + 1);
                      }}
                    />
                  }
                  key={`${scopeRevision}:${threadId}`}
                  reply={reply}
                  onCancelReply={() => setSelection(null)}
                  onSend={async (i) => {
                    const r = await ports.invoke('rooms.send', { roomId: threadId, content: i.content, clientId: i.clientId, clientMutationId: i.clientMutationId, mediaObjectId: null, replyToMessageId: i.replyToMessageId }, { scopeRevision });
                    if (r.ok) {
                      setConfirmedMessages((current) => mergeMessages(current, [r.data]));
                      setRoomMessages((current) => mergeMessages(current, [r.data]));
                      setSendSignal((n) => n + 1);
                    } else if (r.code === 'ONBOARDING_REQUIRED') {
                      onboarding.retry();
                    }
                    return r.ok ? null : r;
                  }}
                />
              </>
            )}
            <ParticipantsDrawer open={peopleOpen} onClose={() => setPeopleOpen(false)}>
              {peoplePanel}
            </ParticipantsDrawer>
          </ChatShell>
        );
      }}
    </RoomReader>
  );
}

function ReviewRoomGate({ roomId }: { roomId: string }) {
  const [demo, setDemo] = useState<Awaited<ReturnType<typeof loadReviewRoom>>>(null);
  useEffect(() => {
    let alive = true;
    void loadReviewRoom().then((roomDemo) => { if (alive) setDemo(roomDemo); });
    return () => { alive = false; };
  }, []);
  if (!demo || !ReviewRoomThread) return <div className="grid h-full min-h-[50vh] place-items-center bg-canvas p-6 text-sm text-fg-muted">Cargando sala de revisión…</div>;
  return <ReviewRoomThread demo={demo} roomId={roomId} />;
}

function RoomThread() {
  const { threadId } = Route.useParams();
  return reviewRoomPath && ReviewRoomThread ? <ReviewRoomGate roomId={threadId} /> : <ProductionRoomThread />;
}

function RoomComposer({ roomId, certified, ...props }: React.ComponentProps<typeof Composer> & { roomId: string; certified: boolean }) {
  const rules = useOp('app.getRules', undefined as never);
  return rules.data ? <RoomComposerWithRules {...props} roomId={roomId} certified={certified} limit={rules.data.pageLimitMax} /> : <Composer {...props} disabled />;
}
function RoomComposerWithRules({ roomId, certified, limit, ...props }: React.ComponentProps<typeof Composer> & { roomId: string; certified: boolean; limit: number }) {
  const rooms = useOp('rooms.list', { cursor: null, limit });
  const room = rooms.data?.items.find((item) => item.id === roomId);
  const entityAllows = room?.canSend === true;
  return <Composer {...props} placeholder={room ? `Mensaje en ${room.title}` : 'Mensaje'} disabled={props.disabled || !certified || !entityAllows} />;
}
