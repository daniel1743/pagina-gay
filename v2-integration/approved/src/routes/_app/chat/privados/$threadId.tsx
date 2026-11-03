import { createFileRoute } from '@tanstack/react-router';
import { HiddenSurface } from '@/components/v2/HiddenSurface';
import { privateHead } from '@/v2/seo';

export const Route = createFileRoute('/_app/chat/privados/$threadId')({ head: () => privateHead('Chat privado'), component: PrivateThread });

function PrivateThread() {
  return (
    <HiddenSurface
      title="El chat privado todavía no está disponible."
      description="Estamos terminando de prepararlo. Mientras tanto, puedes conversar en las salas abiertas."
      primary={{ label: 'Ir a Salas', href: '/chat/salas' }}
      secondary={{ label: 'Volver al inicio', href: '/' }}
    />
  );
}

