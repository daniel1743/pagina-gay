/**
 * MODO REVISIÓN — el adaptador real de salas habla con PostgREST y exige
 * bearer; en la revisión local no hay backend. Devolvemos los puertos de
 * fixture sin envolver. Sólo se carga vía import map del harness dev-only.
 */
import type { Ports } from '@/contracts/ports';

export function attachRoomsPorts(base: Ports): Ports {
  return base;
}
