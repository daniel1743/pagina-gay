import { createFileRoute, redirect } from '@tanstack/react-router';
import { privateHead } from '@/v2/seo';
export const Route = createFileRoute('/_app/chat/')({
  head: () => privateHead('Chat'),
  beforeLoad: () => { throw redirect({ to: '/chat/salas' }); },
});
