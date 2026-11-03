import { useCapability } from '@/v2/capability';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect, useState, type ReactNode } from 'react';
import { ScrollTextIcon, UsersIcon } from 'lucide-react';
import { ResourceView } from '@/components/v2/ResourceView';
import { Composer, JumpToLatest, MessageList, ThreadHeader } from '@/components/v2/ChatParts';
import { ChatShell } from '@/components/v2/ChatShell';
import { RoomMark } from '@/components/v2/chat-room-mark';
import { WithRules } from '@/components/v2/views';
import type { MessageVM, ProductRules, RoomVM } from '@/contracts/models';
import { ports, useApp, useOp, useStream } from '@/v2/runtime';
import { FormAlert } from '@/components/v2/layout/FormAlert';
import { PresenceControls } from '@/components/v2/PresenceControls';
import { ParticipantsDrawer } from '@/components/v2/ParticipantsDrawer';
import { Menu } from '@/components/v2/ui/Menu';
import { ChatRoomInfo, RoomNotice } from '@/components/v2/ChatRoomInfo';
import { useChatScroll } from '@/components/v2/chat-scroll';
import { replyFor, selectReply, type ReplySelection } from '@/components/v2/chat-reply-selection';
import { privateHead } from '@/v2/seo';
import { participationOf } from '@/v2/temporary-avatar';
import { ReadOnlyNotice } from '@/components/v2/TemporaryAvatar';
import { devReviewActive, loadReviewRoom, ReviewRoomThread } from 'virtual:chactivo-review';

export const Route = createFileRoute('/_app/chat/salas/$threadId')({ head: () => privateHead('Sala'), component: RoomThread });

const reviewRoomPath = devReviewActive();

/** The scroll container lives with the message read, so it can follow its count. */
function RoomBody({
  roomId,
  rules,
  canReply,
  onReply,
  sendSignal,
}: {
  roomId: string;
  rules: ProductRules;
  canReply: boolean;
  onReply: (m: MessageVM) => void;
  sendSignal: number;
}) {
  const rooms = useOp('rooms.list', { cursor: null, limit: rules.pageLimitMax });
  const entityCanSend = rooms.data?.items.find((room) => room.id === roomId)?.canSend === true;
  const msgs = useOp('rooms.listMessages', { roomId, cursor: null, limit: rules.pageLimitMax }, [roomId]);
  const count = msgs.status === 'populated' ? (msgs.data?.items.length ?? 0) : 0;
  const { scroller, following, unseen, onScroll, jumpToLatest } = useChatScroll({ count, jumpSignal: sendSignal });
  return (
    <div className="relative min-h-0 flex-1">
      <div ref={scroller} onScroll={onScroll} data-chat-scroller className="h-full overflow-y-auto">
        <ResourceView resource={msgs} empty={{ title: 'La sala está tranquila ahora', description: 'Rompe el hielo: cuenta qué te trae por aquí.' }}>
          {(p) => <MessageList messages={p.items} onReply={canReply && entityCanSend ? onReply : undefined} />}
        </ResourceView>
      </div>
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
function RoomReader({ roomId, children }: { roomId: string; children: (room: RoomVM | null) => ReactNode }) {
  const rules = useOp('app.getRules', undefined as never);
  if (rules.status !== 'populated' || !rules.data) return <>{children(null)}</>;
  return (
    <RoomReaderWithRules roomId={roomId} limit={rules.data.pageLimitMax}>
      {children}
    </RoomReaderWithRules>
  );
}

function RoomReaderWithRules({ roomId, limit, children }: { roomId: string; limit: number; children: (room: RoomVM | null) => ReactNode }) {
  const rooms = useOp('rooms.list', { cursor: null, limit });
  const room = rooms.data?.items.find((r) => r.id === roomId) ?? null;
  return <>{children(room)}</>;
}

function ProductionRoomThread() {
  const { threadId } = Route.useParams();
  const navigate = useNavigate();
  const { scopeRevision } = useApp();
  const canSend = useCapability('rooms.send').allowed;
  const canJoinPresence = useCapability('presence.join').allowed;
  const onboarding = useOp('onboarding.getState', undefined as never);
  const participation = participationOf(onboarding.data);
  const [selection, setSelection] = useState<ReplySelection | null>(null);
  const [sendSignal, setSendSignal] = useState(0);
  const [peopleOpen, setPeopleOpen] = useState(false);
  const reply = replyFor(selection, scopeRevision, threadId);
  const presenceError = useStream({ kind: 'presence', roomId: threadId }, () => {});
  return (
    <ChatShell section="salas" activeThreadId={threadId} people={<RoomReader roomId={threadId}>{(room) => <ChatRoomInfo room={room} presenceControls={<PresenceControls roomId={threadId} compact />} />}</RoomReader>}>
      <ThreadHeader
        title={<RoomReader roomId={threadId}>{(room) => room?.title ?? 'Sala'}</RoomReader>}
        subtitle={<RoomReader roomId={threadId}>{(room) => room?.description ?? ''}</RoomReader>}
        leading={<RoomReader roomId={threadId}>{(room) => (room ? <RoomMark title={room.title} id={room.id} size="sm" /> : undefined)}</RoomReader>}
        back="/chat/salas"
        actions={
          <Menu label="Opciones de la sala" items={[
            { label: 'Normas de la comunidad', icon: ScrollTextIcon, onSelect: () => { void navigate({ to: '/legal/$slug', params: { slug: 'normas' } }); } },
            { label: 'Personas en la sala', icon: UsersIcon, onSelect: () => setPeopleOpen(true) },
          ]} />
        }
      />
      <RoomNotice key={threadId} />
      {/* El aviso de error sólo tiene sentido si la presencia está certificada;
          sin certificar, PresenceControls ya explica el estado pendiente y no
          se dicen dos veces dos cosas distintas sobre lo mismo. */}
      {presenceError && canJoinPresence && <FormAlert tone="info" title="Presencia no disponible" />}
      <WithRules>
        {(r) => (
          <RoomBody
            roomId={threadId}
            rules={r}
            canReply={canSend && !participation.participationBlocked}
            sendSignal={sendSignal}
            onReply={(message) => setSelection(selectReply(message, scopeRevision, threadId))}
          />
        )}
      </WithRules>
      <ReadOnlyNotice state={onboarding.data} />
      <RoomComposer roomId={threadId} certified={canSend && !participation.participationBlocked} disabled={!canSend || participation.participationBlocked} key={`${scopeRevision}:${threadId}`} reply={reply} onCancelReply={() => setSelection(null)} onSend={async (i) => {
        const r = await ports.invoke('rooms.send', { roomId: threadId, content: i.content, clientId: i.clientId, clientMutationId: i.clientMutationId, mediaObjectId: null, replyToMessageId: i.replyToMessageId }, { scopeRevision });
        if (r.ok) setSendSignal((n) => n + 1);
        return r.ok ? null : r;
      }} />
      <ParticipantsDrawer open={peopleOpen} onClose={() => setPeopleOpen(false)}><PresenceControls roomId={threadId} compact /></ParticipantsDrawer>
    </ChatShell>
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
