/**
 * CH-01 A5.1E — Decisión de rutas protegidas con hidratación de sesión.
 *
 * Contrato (la razón de este módulo):
 *  - `loading === true` significa "la verdad de auth aún no se conoce" ⇒ PENDING
 *    (no se redirige; jamás se asume autenticado).
 *  - Sin `loading` y con usuario válido (no invitado) ⇒ ALLOWED.
 *  - Sin `loading` y sin usuario válido ⇒ REDIRECT (protección intacta).
 *
 * Sin timers, sin polling y sin fallback a Firebase.
 *
 * PENDING no es un estado de autenticación: es la ausencia de decisión.
 */
export const PROTECTED_ROUTE_PENDING = 'pending';
export const PROTECTED_ROUTE_ALLOWED = 'allowed';
export const PROTECTED_ROUTE_REDIRECT = 'redirect';

/** Un invitado/anónimo nunca cuenta como identidad autenticada de ruta. */
export const isGuestIdentity = (user = null) => Boolean(user && (user.isGuest || user.isAnonymous));

/**
 * @param {{ loading?: boolean, user?: object|null, allowGuests?: boolean }} input
 * @returns {'pending'|'allowed'|'redirect'}
 */
export const resolveProtectedRoute = ({ loading = false, user = null, allowGuests = false } = {}) => {
  if (loading) return PROTECTED_ROUTE_PENDING;
  if (user && (allowGuests || !isGuestIdentity(user))) return PROTECTED_ROUTE_ALLOWED;
  return PROTECTED_ROUTE_REDIRECT;
};
