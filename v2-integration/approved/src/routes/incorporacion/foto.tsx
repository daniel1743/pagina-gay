import { createFileRoute, Link } from '@tanstack/react-router';
import { AuthLayout, AuthTitle } from '@/components/v2/layout/AuthLayout';
import { PhotoPipeline } from '@/components/v2/PhotoPipeline';
import { EligibilityGate } from '@/components/v2/EligibilityGate';
import { HelpExit } from '@/components/v2/HelpExit';
import { useOp } from '@/v2/runtime';
import { privateHead } from '@/v2/seo';

export const Route = createFileRoute('/incorporacion/foto')({
  head: () => privateHead('Tu foto'),
  component: () => <EligibilityGate onboarding><PhotoStep /></EligibilityGate>,
});

/** The browser never blurs or previews as "ready"; only the server-processed photo counts. */
function PhotoStep() {
  /**
   * La misma pantalla sirve para la incorporación y para cambiar la foto desde
   * `/perfil`. `onboarding.getState` es la única fuente que distingue los dos
   * casos —y ya la lee `PhotoPipeline` bajo el mismo scope, así que no añade
   * ninguna lectura—. Sin ella se diría «es obligatoria para entrar» a alguien
   * que ya está dentro.
   */
  const state = useOp('onboarding.getState', undefined as never);
  const changing = state.data?.stage === 'complete';
  return (
    <AuthLayout>
      <AuthTitle
        title={changing ? 'Cambiar tu foto' : 'Tu foto de perfil'}
        subtitle={changing ? 'La foto actual sigue visible hasta que guardes la nueva.' : 'Es obligatoria para entrar.'}
      />
      <div className="space-y-4">
        <ul className="space-y-3 rounded-2xl border border-line bg-surface-muted/40 p-4" aria-label="Qué pasa con tu foto">
          <li>
            <p className="text-sm font-semibold text-fg">Pedimos una foto porque aquí cada cuenta es una persona.</p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-fg-muted">No es para publicarla: es para que nadie pueda tener dos cuentas y desaparecer.</p>
          </li>
          <li>
            <p className="text-sm font-semibold text-fg">Tu foto original es privada.</p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-fg-muted">Los demás ven una versión desenfocada. La foto completa no se muestra a otras personas en esta versión.</p>
          </li>
          <li>
            <p className="text-sm font-semibold text-fg">No se publica sola.</p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-fg-muted">La foto completa no se publica ni se comparte con otras personas en esta versión.</p>
          </li>
          <li>
            <p className="text-sm font-semibold text-fg">Acceso restringido.</p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-fg-muted">Sólo el equipo autorizado puede acceder al original, y únicamente para seguridad, moderación o soporte.</p>
          </li>
        </ul>
        <PhotoPipeline />
        <Link to="/incorporacion" search={{ motivo: undefined }} className="block text-center text-sm font-semibold text-brand hover:underline">Volver</Link>
        {/* D-SUP-01: el paso de foto es uno de los estados que bloquean la
            entrada; la salida de ayuda vive aquí además de en el gate. */}
        <HelpExit />
      </div>
    </AuthLayout>
  );
}
