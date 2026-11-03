import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';
import { AuthLayout, AuthTitle } from '@/components/v2/layout/AuthLayout';
import { FormAlert } from '@/components/v2/layout/FormAlert';
import { privateHead } from '@/v2/seo';
import { useApp } from '@/v2/runtime';
import { sessionDestination } from '@/v2/presentation-rules';
import { ResourceView } from '@/components/v2/ResourceView';
import { Button } from '@/components/v2/ui/Button';

/** Never grants completion from query params; waits for a certified Auth adapter. */
export const Route = createFileRoute('/auth/callback')({
  head: () => privateHead('Confirmando acceso'),
  component: Callback,
});
function Callback() {
  const { session, refreshSession } = useApp();
  const navigate = useNavigate();
  useEffect(() => {
    if (!session.data) return;
    const to = sessionDestination(session.data.status);
    if (to && session.data.status !== 'signed_out') void navigate({ to, replace: true });
  }, [session.data, navigate]);
  return (
    <AuthLayout>
      <AuthTitle title="Confirmando acceso" />
      <ResourceView resource={session} empty={{ title: 'Confirmación no disponible' }}>{() => <FormAlert tone="info" title="Esperando confirmación de acceso" />}</ResourceView>
      <Button variant="secondary" onClick={refreshSession}>Consultar confirmación</Button>
      <p className="mt-6 text-center text-sm"><Link to="/entrar" className="font-semibold text-brand hover:underline">Ir a entrar</Link></p>
    </AuthLayout>
  );
}
