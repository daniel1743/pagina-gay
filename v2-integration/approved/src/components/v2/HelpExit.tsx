import { Link, useNavigate } from '@tanstack/react-router';
import { LogOutIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useApp, ports } from '@/v2/runtime';
import { useCapability } from '@/v2/capability';
import { markTemporaryAvatarSessionEnded } from '@/v2/temporary-avatar-visit';

/**
 * Salida de ayuda común para los estados que bloquean a una persona antes de ser
 * elegible (D-SUP-01): el gate de las rutas protegidas y las dos pantallas de la
 * incorporación —pasos y foto—, que es donde de verdad aterriza quien queda
 * atrapado, porque el gate redirige ahí.
 *
 * Lleva a `/faq`, que es pública y publica contenido real. No promete un ticket
 * ni un canal de contacto: el canal de soporte no existe y el de quien no puede
 * iniciar sesión (S-01) sigue pendiente de decisión del owner.
 */
export function HelpExit({ className }: { className?: string }) {
  return (
    <p className={cn('mt-4 text-center', className)}>
      <Link
        to="/faq"
        className="inline-flex items-center rounded-lg px-2 py-1 text-[13px] font-semibold text-fg-muted underline decoration-line underline-offset-4 hover:text-fg"
      >
        ¿Necesitas ayuda? Preguntas frecuentes
      </Link>
    </p>
  );
}

/** Salida explícita para cuentas autenticadas que siguen en BOOTSTRAP. */
export function OnboardingSessionControls({ className }: { className?: string }) {
  const { session, scopeRevision, bumpScope } = useApp();
  const navigate = useNavigate();
  const canSignOut = useCapability('auth.signOut').allowed;
  if (session.data?.status !== 'bootstrap') return null;

  const signOut = async () => {
    if (!canSignOut) return;
    const result = await ports.invoke('auth.signOut', undefined as never, { scopeRevision });
    if (!result.ok) return;
    markTemporaryAvatarSessionEnded(session.data?.ownProfileId);
    bumpScope();
    void navigate({ to: '/entrar', replace: true });
  };

  return (
    <div className={cn('mt-3 text-center', className)}>
      <button
        type="button"
        onClick={() => void signOut()}
        disabled={!canSignOut}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-1 text-[13px] font-semibold text-fg-muted underline decoration-line underline-offset-4 hover:text-fg disabled:cursor-not-allowed disabled:opacity-50"
      >
        <LogOutIcon className="h-3.5 w-3.5" aria-hidden />
        Cerrar sesión
      </button>
    </div>
  );
}
