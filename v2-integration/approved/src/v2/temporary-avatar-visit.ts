import type { OnboardingState } from '@/contracts/models';
import { temporaryAvatarOf } from './temporary-avatar';

const FIRST_VISIT_LOCAL_PREFIX = 'chactivo:v2:temp-avatar:first-visit:';
const FIRST_VISIT_SESSION_PREFIX = 'chactivo:v2:temp-avatar:session-visit:';

export type TemporaryAvatarVisitGate = Readonly<{
  /** True cuando el avatar temporal sigue vigente en la primera visita y dentro de las 24 h. */
  allowed: boolean;
  /** Motivo por el cual se exige foto personal para seguir participando. */
  reason: 'none' | 'expired' | 'new_session';
}>;

/**
 * Regla de primera visita sin contar recargas:
 * - `sessionStorage` sobrevive a recargas de página en la misma sesión de navegador.
 * - `localStorage` recuerda que la primera visita ya se inició para ese `profileId`.
 * - Si el usuario regresa en una nueva sesión (otra pestaña/reinicio/nuevo login tras salir)
 *   o si el servidor ya marcó `TEMPORARY_AVATAR_EXPIRED`, se solicita foto personal.
 *
 * Nota: la validación entre distintos dispositivos requiere soporte SQL/RPC en el servidor.
 */
export function evaluateTemporaryAvatarVisit(
  profileId: string | null | undefined,
  onboarding: OnboardingState | null | undefined,
): TemporaryAvatarVisitGate {
  const temp = temporaryAvatarOf(onboarding);
  if (!temp) return { allowed: true, reason: 'none' };
  if (temp.photoRequirementState === 'REAL_PHOTO' || temp.photoRequirementState === 'LEGACY_UNOWNED') {
    return { allowed: true, reason: 'none' };
  }
  if (temp.photoRequirementState === 'TEMPORARY_AVATAR_EXPIRED') {
    return { allowed: false, reason: 'expired' };
  }
  if (temp.photoRequirementState !== 'TEMPORARY_AVATAR_ACTIVE' || !profileId || typeof window === 'undefined') {
    return { allowed: true, reason: 'none' };
  }

  const localKey = `${FIRST_VISIT_LOCAL_PREFIX}${profileId}`;
  const sessionKey = `${FIRST_VISIT_SESSION_PREFIX}${profileId}`;
  const startedStamp = temp.startedAt ?? 'active';

  try {
    const storedFirst = window.localStorage.getItem(localKey);
    const currentSession = window.sessionStorage.getItem(sessionKey);

    // Primera visita: sellar en sessionStorage y localStorage.
    if (!storedFirst) {
      const token = `${startedStamp}:${Date.now()}`;
      window.localStorage.setItem(localKey, token);
      window.sessionStorage.setItem(sessionKey, token);
      return { allowed: true, reason: 'none' };
    }

    // Recarga dentro de la misma sesión: NO cuenta como visita nueva.
    if (currentSession === storedFirst) {
      return { allowed: true, reason: 'none' };
    }

    // Nueva sesión tras haber usado el avatar temporal en una visita previa.
    return { allowed: false, reason: 'new_session' };
  } catch {
    return { allowed: true, reason: 'none' };
  }
}

/** Al cerrar sesión explícitamente, la próxima entrada cuenta como nueva sesión. */
export function markTemporaryAvatarSessionEnded(profileId: string | null | undefined): void {
  if (!profileId || typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(`${FIRST_VISIT_SESSION_PREFIX}${profileId}`);
  } catch {
    /* ignore */
  }
}
