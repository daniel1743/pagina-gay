import { useEffect, type ReactNode } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useApp, useOp } from '@/v2/runtime';
import { sessionDestination } from '@/v2/presentation-rules';
import { effectiveSessionStatus } from '@/v2/temporary-avatar';
import { ResourceView } from './ResourceView';
import { StatePanel } from './ui/StatePanel';
import { AuthLayout } from './layout/AuthLayout';
import { HelpExit } from './HelpExit';

type GateView = {
  title: string;
  description: string;
  primary: { label: string; to: '/crear-cuenta' | '/entrar' | '/incorporacion/foto' | '/incorporacion' | '/soporte' | '/' };
  secondary?: { label: string; to: '/crear-cuenta' | '/entrar' | '/incorporacion' | '/soporte' | '/' };
};

const NEED_ACCOUNT: GateView = {
  title: 'Necesitas una cuenta para entrar.',
  description: 'Es gratis y toma un minuto. Así cada persona es quien dice ser.',
  primary: { label: 'Crear cuenta', to: '/crear-cuenta' },
  secondary: { label: 'Ya tengo cuenta', to: '/entrar' },
};

const NEED_PHOTO: GateView = {
  title: 'Te falta la foto.',
  description: 'Puedes usar un avatar temporal durante 24 horas o subir tu foto real para participar sin límite.',
  primary: { label: 'Ver opciones', to: '/incorporacion' },
  secondary: { label: 'Volver al inicio', to: '/' },
};

const ONBOARDING: GateView = {
  title: 'Completa tu incorporación',
  description: 'Cuatro pasos para empezar a participar.',
  primary: { label: 'Continuar', to: '/incorporacion' },
  secondary: { label: 'Volver al inicio', to: '/' },
};

const NOT_AVAILABLE: GateView = {
  title: 'Esto no está disponible por ahora.',
  description: 'Puedes seguir usando el resto de Chactivo.',
  primary: { label: 'Volver al inicio', to: '/' },
};

const BLOCKED: GateView = {
  title: 'Tu cuenta está restringida.',
  description: 'No puedes participar ahora mismo. Puedes leer la ayuda y contactar con soporte.',
  primary: { label: 'Ayuda y soporte', to: '/soporte' },
  secondary: { label: 'Volver al inicio', to: '/' },
};

/** Presentation only; each certified adapter must independently authorize every call. */
export function EligibilityGate({ children, onboarding = false }: { children: ReactNode; onboarding?: boolean }) {
  const { session, scopeRevision, refreshSession } = useApp();
  const navigate = useNavigate();
  // `onboarding.getState` carries the additive server state when the auth
  // adapter has not folded it into the session yet. The server decides; this
  // read only makes that decision visible to presentation.
  const onboardingRead = useOp('onboarding.getState', undefined as never);
  // La lectura fresca de onboarding manda: tras aceptar política/edad o
  // completar el alta, la copia embebida en `auth.getState` puede ser anterior.
  // Si esa lectura no está disponible, se usa la del estado de sesión.
  const onboardingState = onboardingRead.data ?? session.data?.onboarding;
  // En una recarga dura auth.getState y onboarding_get_state pueden notificar
  // en renders distintos. Sólo usamos el segundo como recuperación de
  // presentación cuando auth ya entregó una identidad propia.
  const restoredBootstrap = onboardingRead.status === 'populated'
    && onboardingRead.data !== null
    && session.data?.ownProfileId !== null
    && session.data?.ownProfileId !== undefined;
  const authenticated = session.data?.status === 'bootstrap' || session.data?.status === 'eligible'
    || session.data?.status === 'read_only' || session.data?.status === 'blocked';
  const status = authenticated || restoredBootstrap
    ? effectiveSessionStatus(session.data?.status ?? 'bootstrap', onboardingState)
    : session.data?.status ?? 'loading';
  const stage = onboardingState?.stage ?? session.data?.onboarding?.stage;
  const code = session.error?.code;

  useEffect(() => {
    if (!status) return;
    const destination = sessionDestination(status);
    if (destination && (status === 'signed_out' || (!onboarding && status === 'bootstrap'))) {
      // Contextual (never authorizing) notice when the redirect is caused by the mandatory photo.
      const motivo = status === 'bootstrap' && stage === 'photo' ? 'foto' : undefined;
      void navigate({ to: destination, search: motivo ? { motivo } : undefined, replace: true });
    }
  }, [status, onboarding, navigate, stage]);

  // `read_only` is a first-class authenticated state: it may enter and read,
  // and on `/incorporacion` it must reach the photo step to restore full access.
  if ((session.status === 'populated' || restoredBootstrap)
    && (status === 'eligible' || status === 'read_only' || (onboarding && status === 'bootstrap'))) {
    return <div key={scopeRevision}>{children}</div>;
  }

  // El panel del gate es el contenido principal de la página (AuthLayout ya no aporta un h1),
  // así que su título es el encabezado de nivel 1 de esta pantalla.
  if (session.status === 'loading' || session.status === 'idle') {
    return (
      <AuthLayout>
        <ResourceView headingLevel="h1" resource={{ ...session, retry: refreshSession }} empty={{ title: 'Sesión no disponible' }}>{() => null}</ResourceView>
      </AuthLayout>
    );
  }

  // Ninguno de estos estados deja al visitante sin una salida que hace algo.
  const view: GateView =
    status === 'blocked' ? BLOCKED
    : status === 'bootstrap' && stage === 'photo' ? NEED_PHOTO
    : status === 'bootstrap' ? ONBOARDING
    : code === 'SERVICE_ERROR' ? NOT_AVAILABLE
    : NEED_ACCOUNT;

  return (
    <AuthLayout>
      <StatePanel
        headingLevel="h1"
        kind={code === 'SERVICE_ERROR' ? 'error' : 'permission'}
        title={view.title}
        description={view.description}
        action={{ label: view.primary.label, onClick: () => { void navigate({ to: view.primary.to }); } }}
        secondaryAction={view.secondary ? { label: view.secondary.label, onClick: () => { void navigate({ to: view.secondary!.to }); } } : undefined}
      />
      {/* D-SUP-01: ningún estado bloqueante deja a la persona sin una salida de
          ayuda. `/faq` es pública y publica contenido real; no promete un canal
          de soporte ni un ticket que todavía no existen. */}
      <HelpExit />
    </AuthLayout>
  );
}
