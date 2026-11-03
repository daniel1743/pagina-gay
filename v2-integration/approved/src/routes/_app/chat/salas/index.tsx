import { createFileRoute } from '@tanstack/react-router';
import { ChatShell } from '@/components/v2/ChatShell';
import { privateHead } from '@/v2/seo';

export const Route = createFileRoute('/_app/chat/salas/')({ head: () => privateHead('Salas'), component: Rooms });

function Rooms() {
  return <ChatShell section="salas" pageTitle="Salas" />;
}
