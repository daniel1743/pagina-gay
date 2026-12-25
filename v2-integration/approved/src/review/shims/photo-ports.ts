/**
 * MODO REVISIÓN — el adaptador real de foto usa Storage/RPC con bearer; en la
 * revisión local no hay backend. Devolvemos los puertos de fixture sin envolver
 * y mantenemos el puente de token vacío (nunca se envía a una red real).
 * Sólo se carga vía import map del harness dev-only.
 */
import type { Ports } from '@/contracts/ports';

export let photoRuntimeAccessToken: string | null = null;

export function setPhotoRuntimeAccessToken(token: string | null) {
  photoRuntimeAccessToken = token;
}

export function attachPhotoRuntimePorts(base: Ports): Ports {
  return base;
}
