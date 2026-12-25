import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useRef } from 'react';
import { AuthLayout, AuthTitle } from '@/components/v2/layout/AuthLayout';
import { FormAlert } from '@/components/v2/layout/FormAlert';
import { privateHead } from '@/v2/seo';
import { useApp } from '@/v2/runtime';
import { sessionDestination } from '@/v2/presentation-rules';
import { parseRecoveryRedirectParams } from '@/v2/auth/supabase-auth-session';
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
  const initialRecovery = useRef(
    typeof window !== 'undefined'
      ? parseRecoveryRedirectParams(window.location.hash, window.location.search)
      : { isRecovery: false, linkError: null },
  );

  useEffect(() => {
    if (initialRecovery.current.linkError !== null) {
      void navigate({
        to: '/restablecer',
        search: { recovery_error: initialRecovery.current.linkError } as never,
        replace: true,
      });
      return;
    }
    if (!session.data) return;
    if (initialRecovery.current.isRecovery && session.data.status !== 'signed_out') {
      void navigate({ to: '/restablecer', replace: true });
      return;
    }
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
