import { Link } from '@tanstack/react-router';
import type { ProductRules } from '@/contracts/models';
import { useOp } from '@/v2/runtime';
import { cn } from '@/lib/utils';
import { devReviewActive, ReviewRoomsPane } from 'virtual:chactivo-review';
import { ResourceView } from './ResourceView';
import { RoomMark } from './chat-room-mark';
import { WithRules } from './views';

const reviewFull = devReviewActive();

export function RoomsPane({ activeThreadId }: { activeThreadId?: string }) {
  if (reviewFull && ReviewRoomsPane) return <ReviewRoomsPane activeThreadId={activeThreadId} />;
  return <WithRules>{(rules) => <RoomsWithRules rules={rules} activeThreadId={activeThreadId} />}</WithRules>;
}

function RoomsWithRules({ rules, activeThreadId }: { rules: ProductRules; activeThreadId?: string }) {
  const rooms = useOp('rooms.list', { cursor: null, limit: rules.pageLimitMax });
  return (
    <ResourceView compact resource={rooms} empty={{ title: 'No hay salas abiertas' }}>
      {(page) => (
        <ul aria-label="Salas" className="pt-2.5 md:pt-1.5">
          {page.items.map((room) => {
            const active = room.id === activeThreadId;
            return (
              <li key={room.id} data-room-row>
                <Link
                  to="/chat/salas/$threadId"
                  params={{ threadId: room.id }}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 px-4 py-2.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand md:mx-2 md:rounded-xl md:px-3',
                    active ? 'bg-brand-soft' : 'active:bg-surface-muted md:hover:bg-surface-muted',
                  )}
                >
                  <RoomMark title={room.title} id={room.id} />
                  <div className="min-w-0 flex-1 border-b border-line pb-2.5 pt-0.5 md:border-0 md:p-0">
                    <p className="truncate text-[15.5px] font-semibold text-fg">{room.title}</p>
                    {room.description && <p className="truncate text-[13.5px] text-fg-muted">{room.description}</p>}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </ResourceView>
  );
}
