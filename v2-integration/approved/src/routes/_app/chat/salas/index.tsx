import { useEffect } from 'react';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import type { ProductRules } from '@/contracts/models';
import { ChatShell } from '@/components/v2/ChatShell';
import { ResourceView } from '@/components/v2/ResourceView';
import { WithRules } from '@/components/v2/views';
import { useOp } from '@/v2/runtime';
import { privateHead } from '@/v2/seo';

export const Route = createFileRoute('/_app/chat/salas/')({ head: () => privateHead('Salas'), component: Rooms });

function Rooms() {
  return (
    <WithRules>
      {(rules) => <RoomsEntry rules={rules} />}
    </WithRules>
  );
}

function RoomsEntry({ rules }: { rules: ProductRules }) {
  const navigate = useNavigate();
  const rooms = useOp('rooms.list', { cursor: null, limit: rules.pageLimitMax });
  const singleRoom = rooms.status === 'populated' && rooms.data && rooms.data.items.length === 1
    ? rooms.data.items[0]
    : null;

  useEffect(() => {
    if (!singleRoom) return;
    void navigate({
      to: '/chat/salas/$threadId',
      params: { threadId: singleRoom.id },
      replace: true,
    });
  }, [singleRoom, navigate]);

  if (singleRoom) {
    return (
      <div className="grid h-[calc(100dvh-4rem)] place-items-center bg-canvas p-6 text-sm text-fg-muted">
        Abriendo {singleRoom.title}…
      </div>
    );
  }

  return (
    <ResourceView resource={rooms} empty={{ title: 'No hay salas abiertas' }}>
      {() => <ChatShell section="salas" pageTitle="Salas" />}
    </ResourceView>
  );
}
