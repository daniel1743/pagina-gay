/**
 * MODO REVISIÓN — el adaptador real de perfil/personas/seguridad llama a
 * PostgREST con bearer; en la revisión local no hay backend. Devolvemos los
 * puertos de fixture sin envolver. Sólo se carga vía import map del harness
 * dev-only.
 */
import type { Ports } from '@/contracts/ports';

export function attachProfilePeopleSafetyPorts(base: Ports): Ports {
  return base;
}

export function mapPersonCard(value: unknown) {
  return value;
}
