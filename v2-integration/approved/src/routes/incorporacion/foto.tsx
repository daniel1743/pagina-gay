import { createFileRoute, Link } from '@tanstack/react-router';
import { ShieldCheckIcon } from 'lucide-react';
import { AuthLayout, AuthTitle } from '@/components/v2/layout/AuthLayout';
import { PhotoPipeline } from '@/components/v2/PhotoPipeline';
import { EligibilityGate } from '@/components/v2/EligibilityGate';
import { HelpExit, OnboardingSessionControls } from '@/components/v2/HelpExit';
import { useOp } from '@/v2/runtime';
import { privateHead } from '@/v2/seo';

export const Route = createFileRoute('/incorporacion/foto')({
  head: () => privateHead('Tu foto'),
  component: () => <EligibilityGate onboarding><PhotoStep /></EligibilityGate>,
});

/** The browser never blurs or previews as "ready"; only the server-processed photo counts. */
function PhotoStep() {
  const state = useOp('onboarding.getState', undefined as never);
  const changing = state.data?.stage === 'complete';
  return (
    <AuthLayout>
      <AuthTitle
        title={changing ? 'Cambiar tu foto' : 'Tu foto de perfil'}
        subtitle={changing ? 'La foto actual sigue visible hasta que guardes la nueva.' : 'Sube tu foto personal o empieza con un avatar temporal en tu primera visita.'}
      />
      <div className="space-y-4">
        <PhotoPipeline />

        <details className="group rounded-2xl border border-line bg-surface-muted/40 p-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-bold text-fg">
            <span className="inline-flex items-center gap-2">
              <ShieldCheckIcon className="h-4 w-4 shrink-0 text-brand" aria-hidden />
              Tu foto original es privada. Los demás ven una versión desenfocada.
            </span>
            <span aria-hidden className="text-fg-subtle transition-transform group-open:rotate-90">›</span>
          </summary>
          <ul className="mt-3 space-y-2.5 border-t border-line pt-3 text-[13px] leading-relaxed text-fg-muted" aria-label="Qué pasa con tu foto">
            <li>
              <strong className="text-fg">Cada cuenta es una persona:</strong> pedimos fotografía para evitar cuentas duplicadas.
            </li>
            <li>
              <strong className="text-fg">No se publica sola:</strong> tu fotografía original no se expone ni se comparte con otras personas en esta versión.
            </li>
            <li>
              <strong className="text-fg">Acceso restringido:</strong> sólo el equipo autorizado puede acceder al original en casos de seguridad, moderación o soporte.
            </li>
          </ul>
        </details>

        <Link to="/incorporacion" search={{ motivo: undefined }} className="block text-center text-sm font-semibold text-brand hover:underline">
          Volver
        </Link>
        <OnboardingSessionControls />
        <HelpExit />
      </div>
    </AuthLayout>
  );
}
