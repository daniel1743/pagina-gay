import type { PhotoPresentation } from '@/contracts/models';

/**
 * Los siete estados que la persona puede llegar a ver en una foto o en una
 * solicitud de reveal. No son siete valores del contrato: son siete situaciones
 * reales del dominio, y tres de ellas (`revoked`, `invalidated`, `expired`) sólo
 * existen en la lista de solicitudes.
 *
 * `expired` no lo emite el servidor. `photo_reveal_requests` deja la fila en
 * `granted` con `expires_at` en el pasado y lo que cambia es la autorización:
 * `photo_authorize_original` filtra `expires_at > now()`, así que la foto deja
 * de abrirse sin que el estado cambie. Por eso se deriva aquí, de `expiresAt`,
 * que sí viaja en `photo_reveal_vm`.
 */
export type RevealStateName = 'none' | 'pending' | 'granted' | 'rejected' | 'revoked' | 'invalidated' | 'expired';

const REVEAL_STATES: readonly RevealStateName[] = ['none', 'pending', 'granted', 'rejected', 'revoked', 'invalidated', 'expired'];

/**
 * Normaliza lo que llega del servidor contra la lista cerrada. Un valor que no
 * está en el contrato no se adivina: cae en `none`, que nunca abre nada.
 */
export function asRevealState(value: unknown): RevealStateName {
  return typeof value === 'string' && (REVEAL_STATES as readonly string[]).includes(value)
    ? (value as RevealStateName)
    : 'none';
}

export type RevealCopy = { label: string; hint: string | null };

/**
 * `invalidated` cubre dos causas que el dominio escribe pero no publica
 * (`blocked` y `photo_replaced`): `photo_reveal_events` guarda el motivo y
 * `photo_reveal_vm` no lo entrega. Hasta que el contrato lo transporte, la copia
 * dice lo único que es verdad en los dos casos —el acceso dejó de estar
 * vigente— en vez de inventar la causa. `invalidated` y `revoked` no se funden:
 * son dos hechos distintos (lo invalidó el sistema / lo retiró una persona) y
 * así se nombran.
 */
export const REVEAL_COPY: Record<RevealStateName, RevealCopy> = {
  none: { label: 'Foto privada', hint: null },
  pending: { label: 'Solicitud de foto pendiente', hint: 'Podrás verla cuando la otra persona acepte.' },
  granted: { label: 'Permiso concedido', hint: null },
  rejected: { label: 'Solicitud de foto rechazada', hint: null },
  revoked: { label: 'Permiso retirado', hint: 'La otra persona retiró el acceso.' },
  invalidated: { label: 'Permiso no vigente', hint: 'El acceso dejó de estar vigente.' },
  expired: { label: 'Permiso caducado', hint: 'Vuelve a solicitarla si la necesitas.' },
};

/** La foto propia no se pide: ya se tiene. Nunca se muestra como «privada». */
export const OWN_PHOTO_COPY: RevealCopy = { label: 'Tu foto', hint: 'Sólo tú la ves completa.' };

/**
 * Estado a mostrar para una solicitud. `state` se normaliza; `expiresAt` es
 * opcional a propósito: `photo_reveal_vm` lo entrega (SQL §4.5) pero
 * `RevealRequestVM` todavía no lo declara, así que se lee sin asumir que existe.
 */
export function revealStateOf(
  request: { state: unknown; expiresAt?: string | null },
  now: number = Date.now(),
): RevealStateName {
  const state = asRevealState(request.state);
  if (state !== 'granted' || !request.expiresAt) return state;
  const expiresAt = Date.parse(request.expiresAt);
  return Number.isNaN(expiresAt) ? state : expiresAt <= now ? 'expired' : state;
}

/**
 * ¿Es la foto de quien mira? El dominio lo dice así: `revealState = 'none'` +
 * `canOpenOriginal = true`. Un viewer externo nunca recibe esa forma, y si
 * llegara con un `pending` o un `granted` no cuentan como propios.
 */
export function isOwnPhoto(photo: PhotoPresentation): boolean {
  return photo.kind === 'blurred' && photo.canOpenOriginal === true && asRevealState(photo.revealState) === 'none';
}

/**
 * Única regla para montar el original (D-PHOTO-SELF-01): concesión vigente, o
 * ser la persona dueña. Cualquier otro estado —`pending`, `rejected`, `revoked`,
 * `invalidated`, `expired`— no abre, aunque el VM diga `canOpenOriginal` (un
 * grant retirado deja el flag viejo en el snapshot).
 *
 * Abrir aquí no autoriza nada por sí solo: el servidor vuelve a decidir en cada
 * petición de bytes.
 */
export function canOpenOriginal(photo: PhotoPresentation): boolean {
  if (photo.kind !== 'blurred' || photo.canOpenOriginal !== true) return false;
  return isOwnPhoto(photo) || asRevealState(photo.revealState) === 'granted';
}
