/**
 * MATRIZ DE CONFORMIDAD DEL ENDPOINT — `assistant-conformance-r1`.
 *
 * Compañera ejecutable de `ASSISTANT_SERVER_CONFORMANCE_SPEC_R1.md`. No es
 * código de producción: es DATO que las pruebas comprueban contra el contrato.
 *
 * Propiedad clave: el `Record` está tipado sobre los status de
 * `AssistantAskResponse`. Si el contrato gana o pierde un estado, esto deja de
 * compilar y obliga a actualizar la especificación en el mismo cambio.
 */
import type { AssistantAskResponse } from '@/proposals/assistantContract';

export const ASSISTANT_CONFORMANCE_VERSION = 'assistant-conformance-r1' as const;

export type AssistantWireStatus = AssistantAskResponse['status'];

/**
 * Estados que el modelo de amenazas y la observabilidad ya nombran pero que
 * NO existen en `assistant-api-v1`.
 *
 * `rate_limited` salió de esta lista en el gate `SERVER_TRUTH_GUARDS_R1`: el
 * estado ya está estructurado. Queda `version_mismatch` (gap C-2), que sigue
 * pendiente de firma del owner.
 */
export const ASSISTANT_CONFORMANCE_GAPS = Object.freeze(['version_mismatch'] as const);

export type AssistantHttpStatus = 200 | 400 | 429 | 503;

export type AssistantConformanceEntry = {
  readonly status: AssistantWireStatus;
  /** Código HTTP propuesto. */
  readonly http: AssistantHttpStatus;
  /** `'depends'` cuando el reintento lo decide el `code` interno. */
  readonly retryable: boolean | 'depends';
  /** Campos que el cuerpo debe contener (presencia, no valor). */
  readonly bodyFields: readonly string[];
  /** Qué hace la UI ya construida con este estado. */
  readonly uiBehavior: string;
  /** Evento del catálogo de observabilidad que le corresponde. */
  readonly logEvent: string;
  /** `true` sólo si se entrega una respuesta a la pregunta. */
  readonly deliversAnswer: boolean;
  /** `true` si el sistema queda en su estado cerrado (nada avanza). */
  readonly failClosed: boolean;
};

/** Exhaustivo por tipo: un estado nuevo en el contrato rompe la compilación aquí. */
export const ASSISTANT_CONFORMANCE_MATRIX: Record<AssistantWireStatus, AssistantConformanceEntry> = Object.freeze({
  success: {
    status: 'success',
    http: 200,
    retryable: false,
    bodyFields: [
      'status', 'answer', 'topic', 'kbVersion', 'rulesetVersion', 'productTruthVersion',
      'knowledgeState', 'safety', 'suggestedAction', 'nextAction', 'limit', 'requestId',
    ],
    uiBehavior: 'Muestra la respuesta y, si `nextAction` es CREATE_ACCOUNT, su CTA ya renderizado por contrato.',
    logEvent: 'response_completed',
    deliversAnswer: true,
    failClosed: false,
  },
  unavailable: {
    status: 'unavailable',
    http: 503,
    retryable: false,
    bodyFields: ['status', 'reason', 'message', 'retryable', 'requestId'],
    uiBehavior: 'Estado de no disponible (el que ya existe para el asistente apagado). No hay botón de reintento.',
    logEvent: 'request_rejected',
    deliversAnswer: false,
    failClosed: true,
  },
  turn_limit: {
    status: 'turn_limit',
    http: 429,
    retryable: false,
    bodyFields: ['status', 'limit', 'suggestedAction', 'nextAction', 'message', 'requestId'],
    uiBehavior: 'Aviso de límite alcanzado; la acción aprobada sigue disponible. El hilo visual se conserva.',
    logEvent: 'turn_limit',
    deliversAnswer: false,
    failClosed: true,
  },
  validation_error: {
    status: 'validation_error',
    http: 400,
    retryable: false,
    bodyFields: ['status', 'code', 'field', 'message', 'retryable', 'requestId'],
    uiBehavior: 'Error de entrada junto al campo; el borrador se conserva y se puede corregir.',
    logEvent: 'request_rejected',
    deliversAnswer: false,
    failClosed: true,
  },
  safety_refusal: {
    status: 'safety_refusal',
    http: 200,
    retryable: false,
    bodyFields: [
      'status', 'answer', 'topic', 'kbVersion', 'productTruthVersion', 'safety', 'nextAction', 'requestId',
    ],
    uiBehavior: 'Muestra el texto de cierre, ya anclado a su tema y versión. No es una respuesta y no lleva CTA.',
    logEvent: 'safety_refusal',
    deliversAnswer: false,
    failClosed: true,
  },
  rate_limited: {
    status: 'rate_limited',
    http: 429,
    retryable: false,
    bodyFields: ['status', 'code', 'retryAfterSeconds', 'message', 'nextAction', 'requestId'],
    uiBehavior: 'Aviso de demasiadas peticiones. `retryAfterSeconds` puede ser null mientras no exista sujeto del límite.',
    logEvent: 'rate_limited',
    deliversAnswer: false,
    failClosed: true,
  },
  failure: {
    status: 'failure',
    http: 503,
    retryable: 'depends',
    bodyFields: ['status', 'code', 'message', 'retryable', 'requestId'],
    uiBehavior: 'Error con posibilidad de reintentar cuando `retryable` sea true; sin detalle interno.',
    logEvent: 'provider_failure',
    deliversAnswer: false,
    failClosed: true,
  },
});

export const ASSISTANT_CONFORMANCE_STATUSES = Object.freeze(
  Object.keys(ASSISTANT_CONFORMANCE_MATRIX),
) as readonly AssistantWireStatus[];

/** Eventos del catálogo de observabilidad (Gate 4) que esta matriz puede emitir. */
export const ASSISTANT_CONFORMANCE_LOG_EVENTS = Object.freeze([
  'request_received',
  'request_validated',
  'request_rejected',
  'kb_validation_failed',
  'version_mismatch',
  'rate_limited',
  'turn_limit',
  'provider_request_started',
  'provider_request_completed',
  'provider_timeout',
  'provider_failure',
  'safety_refusal',
  'response_completed',
] as const);

export function conformanceFor(status: AssistantWireStatus): AssistantConformanceEntry {
  return ASSISTANT_CONFORMANCE_MATRIX[status];
}
