/**
 * MODO REVISIÓN — el adaptador real de onboarding exige bearer y responde
 * AUTH_REQUIRED; en la revisión local no hay backend. Devolvemos los puertos de
 * fixture sin envolver para que sus lecturas lleguen intactas a la presentación.
 * Sólo se carga vía import map del harness dev-only.
 */
import type { Ports } from '@/contracts/ports';

export function attachOnboardingPorts(base: Ports): Ports {
  return base;
}

export async function loadOnboardingSession() {
  return { ok: false as const, code: 'AUTH_REQUIRED' as const, message: 'Modo revisión local.', retryable: false };
}

export function mapOnboardingState(value: unknown) {
  return value ?? null;
}
