import { useMemo, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronDownIcon, InfoIcon, UsersIcon, XIcon } from 'lucide-react';
import type { MessageVM, PersonVM, PhotoPresentation, RoomVM } from '@/contracts/models';
import { useOp } from '@/v2/runtime';
import { cn } from '@/lib/utils';
import { ChatAvatar } from './ChatParts';
import { formatClock } from './chat-format';
import { RoomMark } from './chat-room-mark';

/** Same published state as /legal/normas; room-specific rules are absent from RoomVM. */
function CommunityNorms() {
  return <>
    <p>La versión definitiva está en preparación.</p>
    <Link to="/legal/$slug" params={{ slug: 'normas' }} className="mt-1 inline-block font-semibold text-brand hover:underline">Ver normas de la comunidad</Link>
  </>;
}

export function RoomNotice() {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  return (
    <div data-chat-notice className="shrink-0 border-b border-line bg-surface">
      <div className="flex items-center">
        <button type="button" aria-expanded={open} aria-controls="room-norms-detail" onClick={() => setOpen(!open)} className="flex h-8 min-w-0 flex-1 items-center gap-2 pl-3 pr-2 text-left text-[12.5px] text-fg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand">
          <InfoIcon className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden />
          <span className="min-w-0 flex-1 truncate">Normas de la comunidad · versión definitiva en preparación</span>
          <ChevronDownIcon className={cn('h-3.5 w-3.5 shrink-0 transition-transform', open && 'rotate-180')} aria-hidden />
        </button>
        <button type="button" aria-label="Ocultar aviso de normas" onClick={() => setDismissed(true)} className="flex h-8 w-9 shrink-0 items-center justify-center text-fg-subtle hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"><XIcon className="h-3.5 w-3.5" aria-hidden /></button>
      </div>
      {open && <div id="room-norms-detail" className="pb-2.5 pl-[34px] pr-4 text-[13px] text-fg-muted"><CommunityNorms /></div>}
    </div>
  );
}

type RoomPersonEntry = Readonly<{
  id: string;
  displayName: string;
  photo: PhotoPresentation;
  canOpenProfile: boolean;
  roleBadge: string | null;
  status: 'online' | 'recent';
  recentAt: string | null;
}>;

const MAX_ROOM_PEOPLE = 20;

export function buildRoomPeople(people: readonly PersonVM[], messages: readonly MessageVM[]): RoomPersonEntry[] {
  const byId = new Map<string, RoomPersonEntry>();

  // 1. Presencia confirmada desde people.list (verde)
  for (const person of people) {
    if (person.presence === 'online') {
      byId.set(person.id, {
        id: person.id,
        displayName: person.displayName,
        photo: person.photo,
        canOpenProfile: person.canOpenProfile,
        roleBadge: person.roleBadge ?? null,
        status: 'online',
        recentAt: null,
      });
    }
  }

  // 2. Actividad reciente en la sala (naranja con hora exacta)
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (!msg || msg.author.attribution !== 'canonical' || !msg.author.authorProfileId) continue;
    const id = msg.author.authorProfileId;
    const existing = byId.get(id);
    if (existing) {
      if (existing.status === 'recent' && (!existing.recentAt || msg.createdAt > existing.recentAt)) {
        byId.set(id, { ...existing, recentAt: msg.createdAt });
      }
      continue;
    }
    byId.set(id, {
      id,
      displayName: msg.author.authorDisplayName,
      photo: msg.author.authorAvatarPresentation,
      canOpenProfile: msg.author.canOpenAuthorProfile,
      roleBadge: msg.author.roleBadge ?? null,
      status: 'recent',
      recentAt: msg.createdAt,
    });
  }

  return [...byId.values()]
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'online' ? -1 : 1;
      if (a.recentAt && b.recentAt) return b.recentAt.localeCompare(a.recentAt);
      return a.displayName.localeCompare(b.displayName, 'es');
    })
    .slice(0, MAX_ROOM_PEOPLE);
}

export function RoomPeopleList({
  messages = [],
  onSelectPerson,
}: {
  messages?: readonly MessageVM[];
  onSelectPerson?: () => void;
}) {
  const peopleRead = useOp('people.list', { cursor: null, limit: MAX_ROOM_PEOPLE });
  const entries = useMemo(
    () => buildRoomPeople(peopleRead.data?.items ?? [], messages),
    [peopleRead.data?.items, messages],
  );

  const onlineCount = entries.filter((item) => item.status === 'online').length;
  const recentCount = entries.length - onlineCount;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <UsersIcon className="h-4 w-4 text-brand" aria-hidden />
          <h3 className="text-[13.5px] font-bold text-fg">Personas</h3>
        </div>
        <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11.5px] font-semibold text-fg-muted">
          {entries.length}/{MAX_ROOM_PEOPLE}
        </span>
      </div>

      <div className="flex items-center gap-3 border-b border-line/70 px-4 py-1.5 text-[11.5px] text-fg-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-success" aria-hidden />
          Conectados ({onlineCount})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-warning" aria-hidden />
          Recientes ({recentCount})
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        {peopleRead.status === 'loading' && entries.length === 0 ? (
          <p className="px-2 py-4 text-xs text-fg-muted">Cargando personas…</p>
        ) : entries.length === 0 ? (
          <p className="px-2 py-4 text-xs text-fg-muted">Sin personas conectadas ni actividad reciente por ahora.</p>
        ) : (
          <ul aria-label="Personas conectadas o recientes" className="space-y-0.5">
            {entries.map((person) => {
              const roleBadge = person.roleBadge;
              const time = person.recentAt ? formatClock(person.recentAt) : '';
              const row = (
                <div className="flex items-center gap-2.5 rounded-xl px-2 py-2 transition-colors hover:bg-surface-muted">
                  <div className="relative shrink-0">
                    <ChatAvatar photo={person.photo} name={person.displayName} size="sm" />
                    <span
                      title={person.status === 'online' ? 'Presencia confirmada' : `Actividad reciente${time ? ` · ${time}` : ''}`}
                      aria-label={person.status === 'online' ? 'Conectado' : 'Actividad reciente'}
                      className={cn(
                        'absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface',
                        person.status === 'online' ? 'bg-success' : 'bg-warning',
                      )}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-[13.5px] font-semibold text-fg">{person.displayName}</p>
                      {roleBadge && (
                        <span className="shrink-0 rounded-md bg-brand-soft px-1.5 py-0.5 text-[10.5px] font-semibold text-brand">
                          {roleBadge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11.5px] text-fg-muted">
                      {person.status === 'online' ? 'En línea' : `Activo ${time || 'reciente'}`}
                    </p>
                  </div>
                </div>
              );
              return (
                <li key={person.id}>
                  {person.canOpenProfile ? (
                    <Link to="/u/$personId" params={{ personId: person.id }} onClick={onSelectPerson}>
                      {row}
                    </Link>
                  ) : row}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

/**
 * Panel derecho del chat: 72% superior para hasta 20 personas conectadas (verde)
 * o con actividad reciente (naranja + hora), y bloque inferior para Normas.
 */
export function ChatRoomInfo({
  room,
  messages = [],
  presenceControls,
}: {
  room: RoomVM | null;
  messages?: readonly MessageVM[];
  presenceControls?: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="min-h-0 basis-[72%] overflow-hidden">
        <RoomPeopleList messages={messages} />
      </div>
      <div className="min-h-0 basis-[28%] shrink-0 overflow-y-auto border-t border-line bg-surface-muted/30 p-4">
        <div className="flex items-center gap-2.5">
          {room && <RoomMark title={room.title} id={room.id} size="sm" />}
          <div className="min-w-0">
            <h3 className="truncate text-[13px] font-bold text-fg">Normas · {room?.title ?? 'Principal'}</h3>
            {room?.description && <p className="truncate text-[11.5px] text-fg-muted">{room.description}</p>}
          </div>
        </div>
        <div className="mt-2 text-[12.5px] leading-snug text-fg-muted">
          <CommunityNorms />
        </div>
        {presenceControls && (
          <details className="mt-2 text-[12px] text-fg-muted">
            <summary className="cursor-pointer py-1 font-medium">Estado de presencia</summary>
            {presenceControls}
          </details>
        )}
      </div>
    </div>
  );
}
