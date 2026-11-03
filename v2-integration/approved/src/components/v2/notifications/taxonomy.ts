/**
 * Modelo canónico de notificaciones del frontend — fuente única.
 *
 * Fuente de producto: `V2_NOTIFICATIONS_CANONICAL_TAXONOMY_MASTER_R1.md`
 * (§1.2 y §A.1). Copy congelado: `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R2.md`.
 *
 * Tres hechos que este módulo fija y que la UI no debe volver a deducir:
 *
 * 1. **EVENT ≠ CATEGORY.** Hay 21 eventos y 8 categorías de preferencia. Un
 *    evento nunca se convierte en un interruptor: las preferencias se expresan
 *    por categoría.
 * 2. **Las 8 categorías no se derivan de los nombres de evento.** Se declaran
 *    aquí literalmente, en el orden del documento maestro.
 * 3. **Ningún destino se inventa.** `destinationFor()` sólo abre una fila
 *    cuando el `intent` es canónico *y* su superficie está abierta. Hoy ninguna
 *    lo está: el centro y las preferencias son `BACKEND_NOT_READY`.
 *
 * El contrato `2.0.0-design.2` todavía declara 15 eventos y 7 categorías
 * (`models.ts`). Este módulo **no lo modifica**: es el modelo de frontend que se
 * reconciliará con el contrato cuando llegue el delta (`N-FE-02`). Por eso los
 * tipos de aquí son independientes de `@/contracts/models`.
 */

// ---------------------------------------------------------------------------
// Categorías de preferencia — 8, literales del maestro
// ---------------------------------------------------------------------------

export type NotificationCategoryId =
  | 'messages'
  | 'private_requests'
  | 'opin'
  | 'essences'
  | 'photo_reveal'
  | 'album'
  | 'support'
  | 'system';

export type NotificationCategoryDefinition = { id: NotificationCategoryId; label: string };

/**
 * Etiquetas de pantalla. El maestro fija los **códigos**; no fija etiquetas
 * visibles. Estas son las etiquetas de frontend, continuando las que ya existían
 * para `messages`, `private_requests` y `system`. Son nombres de categoría, nunca
 * de evento.
 */
export const NOTIFICATION_CATEGORIES: readonly NotificationCategoryDefinition[] = [
  { id: 'messages', label: 'Mensajes privados' },
  { id: 'private_requests', label: 'Solicitudes de chat' },
  { id: 'opin', label: 'OPIN' },
  { id: 'essences', label: 'Esencias' },
  { id: 'photo_reveal', label: 'Foto y revelados' },
  { id: 'album', label: 'Álbumes' },
  { id: 'support', label: 'Soporte' },
  { id: 'system', label: 'Avisos del sistema' },
] as const;

/** Grupo neutro para filas sin categoría (`N-FE-05b`). No es una novena categoría. */
export const OTHER_CATEGORY_ID = 'others';
export const OTHER_CATEGORY_LABEL = 'Otros';

const CATEGORY_IDS = new Set<string>(NOTIFICATION_CATEGORIES.map((c) => c.id));

export function isNotificationCategory(value: unknown): value is NotificationCategoryId {
  return typeof value === 'string' && CATEGORY_IDS.has(value);
}

export function categoryLabel(id: NotificationCategoryId): string {
  return NOTIFICATION_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

// ---------------------------------------------------------------------------
// Eventos — 21
// ---------------------------------------------------------------------------

export type NotificationEventId =
  | 'private_message'
  | 'private_request_received'
  | 'private_request_accepted'
  | 'private_request_rejected'
  | 'opin_comment'
  | 'opin_reply'
  | 'opin_reaction'
  | 'essence_reply'
  | 'essence_like'
  | 'essence_repost'
  | 'photo_reveal_request'
  | 'photo_reveal_granted'
  | 'photo_reveal_rejected'
  | 'album_access_changed'
  | 'system_notification'
  | 'report_status_changed'
  | 'moderation_decision'
  | 'moderation_appeal_result'
  | 'support_ticket_reply'
  | 'support_ticket_resolved'
  | 'support_ticket_closed';

export type NotificationIntentKind =
  | 'none'
  | 'opin'
  | 'conversation'
  | 'request'
  | 'reveal'
  | 'essence'
  | 'album'
  | 'support'
  | 'report'
  | 'moderation';

export type NotificationEventDefinition = {
  event: NotificationEventId;
  category: NotificationCategoryId;
  /** Destino declarado por el producto; no implica que esté abierto. */
  intent: NotificationIntentKind;
};

/** Los 21 eventos canónicos, en el orden del maestro (§A.1). */
export const NOTIFICATION_EVENTS: readonly NotificationEventDefinition[] = [
  { event: 'private_message', category: 'messages', intent: 'conversation' },
  { event: 'private_request_received', category: 'private_requests', intent: 'request' },
  { event: 'private_request_accepted', category: 'private_requests', intent: 'conversation' },
  { event: 'private_request_rejected', category: 'private_requests', intent: 'request' },
  { event: 'opin_comment', category: 'opin', intent: 'opin' },
  { event: 'opin_reply', category: 'opin', intent: 'opin' },
  { event: 'opin_reaction', category: 'opin', intent: 'opin' },
  { event: 'essence_reply', category: 'essences', intent: 'essence' },
  { event: 'essence_like', category: 'essences', intent: 'essence' },
  { event: 'essence_repost', category: 'essences', intent: 'essence' },
  { event: 'photo_reveal_request', category: 'photo_reveal', intent: 'reveal' },
  { event: 'photo_reveal_granted', category: 'photo_reveal', intent: 'reveal' },
  { event: 'photo_reveal_rejected', category: 'photo_reveal', intent: 'reveal' },
  { event: 'album_access_changed', category: 'album', intent: 'album' },
  { event: 'system_notification', category: 'system', intent: 'none' },
  { event: 'report_status_changed', category: 'system', intent: 'report' },
  { event: 'moderation_decision', category: 'system', intent: 'moderation' },
  { event: 'moderation_appeal_result', category: 'system', intent: 'moderation' },
  { event: 'support_ticket_reply', category: 'support', intent: 'support' },
  { event: 'support_ticket_resolved', category: 'support', intent: 'support' },
  { event: 'support_ticket_closed', category: 'support', intent: 'support' },
] as const;

const EVENT_IDS = new Set<string>(NOTIFICATION_EVENTS.map((e) => e.event));

/**
 * Un evento no canónico se descarta **antes** de pintar y **antes** de contar
 * (`AC-N-11` / `N-FE-03`). No se pinta en gris: eso ya sería contarlo.
 */
export function isKnownEvent(event: unknown): event is NotificationEventId {
  return typeof event === 'string' && EVENT_IDS.has(event);
}

export function categoryForEvent(event: string): NotificationCategoryId | null {
  return NOTIFICATION_EVENTS.find((e) => e.event === event)?.category ?? null;
}

/**
 * Nombres que **no** son eventos y no se reintroducen (§A.3). `private_request`
 * y `request_accepted` estaban en la lista de ajustes anterior: nombraban mal
 * `private_request_received` y `private_request_accepted`.
 */
export const EXCLUDED_NOTIFICATION_NAMES: readonly string[] = [
  'support_ticket_created',
  'support_ticket_updated',
  'support_ticket_needs_info',
  'support_ticket_reopened',
  'support_ticket_assigned',
  'support_ticket_priority_changed',
  'private_contact_request',
  'private_contact_accepted',
  'report_update',
  'private_request',
  'request_accepted',
];

// ---------------------------------------------------------------------------
// Intents — 10, y por qué ninguno navega todavía
// ---------------------------------------------------------------------------

/**
 * Estado de la superficie de un `intent`. Sólo `OPEN` autoriza un enlace.
 * Los tres estados cerrados son distintos a propósito: mandar a una superficie
 * oculta, a una inexistente o a una bloqueada son fallos distintos.
 */
export type IntentSurfaceState = 'OPEN' | 'BACKEND_BLOCKED' | 'SURFACE_HIDDEN' | 'NO_SURFACE';

export type IntentTarget = {
  kind: NotificationIntentKind;
  /** Ruta que abriría el producto cuando la superficie esté abierta; `null` si no existe. */
  surface: string | null;
  state: IntentSurfaceState;
  reason: string;
};

/**
 * Tabla de destinos. Hoy **ningún** intent está `OPEN`, y por eso ninguna fila
 * del centro es un enlace:
 *
 * - `conversation`, `request`, `support`: la superficie existe pero la lectura
 *   que la pinta no está certificada (`notifications.list` tampoco lo está).
 * - `opin`, `essence`: superficies ocultas (`§F`); emitir ya está desaconsejado
 *   mientras el feature esté oculto.
 * - `reveal`: no hay ruta propia que reciba un `requestId`.
 * - `album`, `report`, `moderation`, `none`: no hay superficie en V2.
 */
export const INTENT_TARGETS: readonly IntentTarget[] = [
  { kind: 'none', surface: null, state: 'NO_SURFACE', reason: 'El evento no declara destino.' },
  { kind: 'conversation', surface: '/chat/privados/$conversationId', state: 'BACKEND_BLOCKED', reason: 'La conversación existe; su lectura no está certificada.' },
  { kind: 'request', surface: '/chat/solicitudes', state: 'BACKEND_BLOCKED', reason: 'La lista de solicitudes existe; su lectura no está certificada.' },
  { kind: 'opin', surface: '/opin/$postId', state: 'SURFACE_HIDDEN', reason: 'OPIN está oculta en V2.' },
  { kind: 'essence', surface: '/esencias/$essenceId', state: 'SURFACE_HIDDEN', reason: 'Esencias está oculta en V2.' },
  { kind: 'reveal', surface: null, state: 'NO_SURFACE', reason: 'No hay ruta que reciba un requestId de revelado.' },
  { kind: 'album', surface: null, state: 'NO_SURFACE', reason: 'El álbum se ve dentro del perfil; no hay ruta propia.' },
  { kind: 'support', surface: '/soporte/$ticketId', state: 'BACKEND_BLOCKED', reason: 'La ruta existe pero sirve `SupportUnavailable`: no hay backend de tickets.' },
  { kind: 'report', surface: null, state: 'NO_SURFACE', reason: 'No hay superficie de denuncia en V2.' },
  { kind: 'moderation', surface: null, state: 'NO_SURFACE', reason: 'No hay superficie de moderación ni de apelación.' },
] as const;

const INTENT_BY_KIND = new Map<string, IntentTarget>(INTENT_TARGETS.map((t) => [t.kind, t]));

export function isKnownIntentKind(kind: unknown): kind is NotificationIntentKind {
  return typeof kind === 'string' && INTENT_BY_KIND.has(kind);
}

export function intentTarget(kind: unknown): IntentTarget | null {
  return typeof kind === 'string' ? INTENT_BY_KIND.get(kind) ?? null : null;
}

/**
 * Destino navegable de una fila. `null` significa **texto, no enlace**
 * (`N-FE-04`, `N-FE-05`).
 *
 * Reglas, en orden:
 * 1. Sin `intent` o sin `kind` → `null`.
 * 2. `kind` no canónico → `null`. **Nunca** un destino por defecto: ni `/`, ni
 *    `/notificaciones`, ni un modal genérico.
 * 3. `kind` canónico pero superficie no `OPEN` → `null`.
 */
export function destinationFor(intent: { kind?: unknown } | null | undefined): string | null {
  const kind = intent?.kind;
  const target = intentTarget(kind);
  if (!target || target.state !== 'OPEN') return null;
  return target.surface;
}

// ---------------------------------------------------------------------------
// Preferencias — por categoría, jamás por evento
// ---------------------------------------------------------------------------

export type NotificationPreferenceChannel = 'inApp' | 'push';
export const PREFERENCE_CHANNELS: readonly NotificationPreferenceChannel[] = ['inApp', 'push'] as const;

export type CategoryPreference = { inApp: boolean; push: boolean };
export type NotificationPreferencesModel = Record<NotificationCategoryId, CategoryPreference>;

/**
 * Parche de preferencias con la forma del contrato (`NotificationPreferencesPatch`)
 * pero con las 8 categorías. No se importa el tipo del contrato porque hoy
 * declara 7: cuando llegue el delta, ambas formas coincidirán.
 */
export type CategoryPreferencesPatch = {
  categories: Partial<Record<NotificationCategoryId, Partial<CategoryPreference>>>;
};

/** Estado inicial del modelo: ninguna categoría silenciada. */
export function defaultPreferences(value = true): NotificationPreferencesModel {
  return Object.fromEntries(
    NOTIFICATION_CATEGORIES.map((c) => [c.id, { inApp: value, push: value }]),
  ) as NotificationPreferencesModel;
}

/** Un cambio en un canal de una categoría produce un parche de **una** categoría. */
export function preferencePatch(
  category: NotificationCategoryId,
  channel: NotificationPreferenceChannel,
  value: boolean,
): CategoryPreferencesPatch {
  return { categories: { [category]: { [channel]: value } } };
}

/**
 * `globalInApp` no se expone nunca: no es mutable en el contrato (§E.1).
 * `globalPush` tampoco se modela aquí: no hay pantalla que lo consuma.
 */
export const EXPOSED_CHANNELS = PREFERENCE_CHANNELS;
