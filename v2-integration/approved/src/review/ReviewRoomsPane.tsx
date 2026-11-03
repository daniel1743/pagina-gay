import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { RoomMark } from '@/components/v2/chat-room-mark';

type DemoRoom = import('./fixtures').ReviewNowDemo['rooms'][number];

export function ReviewRoomsPane({ activeThreadId }: { activeThreadId?: string }) {
  const [rooms, setRooms] = useState<DemoRoom[]>([]);
  useEffect(() => {
    let alive = true;
    void import('./fixtures').then(({ makeFixtures, readReviewState }) => {
      if (alive) setRooms(makeFixtures(readReviewState(window.location.search)).demo.rooms);
    });
    return () => { alive = false; };
  }, []);
  return (
    <ul aria-label="Salas" className="min-w-0 space-y-0.5 px-2 pb-4 pt-2.5">
      {rooms.map((room) => {
        const active = room.id === activeThreadId;
        return (
          <li key={room.id} className="min-w-0">
            <Link
              to="/chat/salas/$threadId"
              params={{ threadId: room.id }}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-16 min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand ${active ? 'bg-brand-soft' : 'active:bg-surface-muted hover:bg-surface-muted'}`}
            >
              <RoomMark title={room.title} id={room.id} />
              <span className="min-w-0 flex-1">
                <span className="block break-words text-[15.5px] font-semibold leading-5 text-fg">{room.title}</span>
                <span className="block truncate text-[13px] text-fg-muted">{room.preview}</span>
                  {room.id === 'r0' && <span className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-success"><span className="h-2 w-2 rounded-full bg-success" aria-hidden />Activa ahora</span>}
              </span>
              <span className="flex shrink-0 flex-col items-end gap-1 text-[11px] text-fg-muted">
                <span>{room.time}</span>
                {room.unreadCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent-strong px-1.5 text-[11px] font-bold text-white" aria-label={`${room.unreadCount} mensajes sin leer`}>{room.unreadCount}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
