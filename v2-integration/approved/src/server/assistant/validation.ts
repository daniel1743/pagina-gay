/**
 * VALIDACIÓN DE ENTRADA DEL ENDPOINT.
 *
 * El servidor no confía en el cliente: todo lo que el navegador recortó o
 * validó se vuelve a comprobar aquí. Estas funciones son PURAS — reciben datos
 * ya leídos y devuelven una decisión — para poder probarlas sin servidor.
 *
 * Las cifras de tamaño son PROVISIONALES. No han sido ratificadas por el owner
 * (ver `ASSISTANT_OWNER_DECISION_REGISTER_R1.md`, DEC-CONTRACT-04): existen
 * porque el límite DEBE existir antes de abrir el endpoint, no porque estén
 * aprobadas.
 */
import {
  ASSISTANT_API_VERSION,
  ASSISTANT_KB_VERSION,
  ASSISTANT_RULESET_VERSION,
  PROVISIONAL_HISTORY_LIMITS,
  type AssistantAskRequest,
  type AssistantHistoryLimits,
} from '@/proposals/assistantContract';
import { isMinorDeclaration } from './safety';

export type AssistantEndpointLimits = Readonly<{
  /** Bytes máximos del cuerpo HTTP. */
  readonly maxBodyBytes: number;
  /** Caracteres máximos de `question` (tras `trim`). */
  readonly maxQuestionChars: number;
}>;

export const PROVISIONAL_ENDPOINT_LIMITS: AssistantEndpointLimits = Object.freeze({
  maxBodyBytes: 16 * 1024,
  maxQuestionChars: 1000,
});

/** Campos exactos del contrato. Cualquier otro se rechaza, no se ignora. */
export const ASSISTANT_REQUEST_FIELDS = Object.freeze([
  'conversationId',
  'question',
  'history',
  'locale',
  'channel',
  'expectedKbVersion',
  'expectedRulesetVersion',
  'clientContractVersion',
  'clientMutationId',
] as const);

export type AssistantRejectionReason =
  | 'method_not_allowed'
  | 'content_type_invalid'
  | 'origin_not_allowed'
  | 'body_too_large'
  | 'malformed_json'
  | 'not_an_object'
  | 'unknown_field'
  | 'missing_field'
  | 'invalid_type'
  | 'empty_question'
  | 'question_too_long'
  | 'locale_invalid'
  | 'channel_invalid'
  | 'conversation_id_invalid'
  | 'client_mutation_id_invalid'
  | 'version_mismatch';

export type AssistantVersionMismatch = 'kb' | 'rulebook' | 'api';

export type AssistantRequestRejection = Readonly<{
  readonly ok: false;
  readonly code: 'invalid_input' | 'too_large';
  readonly field: 'question' | 'history' | null;
  readonly reason: AssistantRejectionReason;
  /** Sólo presente cuando `reason === 'version_mismatch'`. */
  readonly mismatch?: AssistantVersionMismatch;
}>;

export type AssistantRequestAccepted = Readonly<{
  readonly ok: true;
  readonly request: AssistantAskRequest;
  /** Turnos de historial que sobreviven al recorte del servidor. */
  readonly historyLength: number;
  readonly questionLength: number;
}>;

export type AssistantRequestValidation = AssistantRequestAccepted | AssistantRequestRejection;

export function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

function reject(
  code: 'invalid_input' | 'too_large',
  field: 'question' | 'history' | null,
  reason: AssistantRejectionReason,
  mismatch?: AssistantVersionMismatch,
): AssistantRequestRejection {
  return mismatch ? { ok: false, code, field, reason, mismatch } : { ok: false, code, field, reason };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Recorta y sanea el historial EN SERVIDOR, con sus propios límites.
 *
 * Una entrada con rol desconocido o texto no string se DESCARTA: el historial
 * es contexto, no autoridad, así que un turno malformado no invalida la
 * pregunta. Un `history` que no es array sí se rechaza, porque indica que el
 * cliente no habla el contrato.
 */
export function sanitizeAssistantHistory(
  history: unknown,
  limits: AssistantHistoryLimits = PROVISIONAL_HISTORY_LIMITS,
): { ok: true; entries: AssistantAskRequest['history'] } | { ok: false } {
  if (history === undefined || history === null) return { ok: true, entries: [] };
  if (!Array.isArray(history)) return { ok: false };

  const usable: { role: 'user' | 'assistant'; text: string }[] = [];
  for (const item of history) {
    if (!isObject(item)) continue;
    const role = item['role'];
    const text = item['text'];
    if (role !== 'user' && role !== 'assistant') continue;
    if (typeof text !== 'string') continue;
    usable.push({ role, text: text.slice(0, limits.maxCharsPerTurn) });
  }

  const minorEntry = usable.find((entry) => entry.role === 'user' && isMinorDeclaration(entry.text));
  let mapped = usable.slice(-limits.maxTurns);
  if (minorEntry && !mapped.some((m) => m === minorEntry)) {
    mapped = [minorEntry, ...mapped.slice(1)];
  }

  let total = mapped.reduce((sum, entry) => sum + entry.text.length, 0);
  while (total > limits.maxTotalChars && mapped.length > 1) {
    if (mapped[0] === minorEntry) {
      const dropped = mapped.splice(1, 1)[0];
      if (!dropped) break;
      total -= dropped.text.length;
    } else {
      const dropped = mapped.shift();
      if (!dropped) break;
      total -= dropped.text.length;
    }
  }
  return { ok: true, entries: mapped };
}

/**
 * Valida el cuerpo ya parseado contra `assistant-api-v1`.
 *
 * Diferencia internamente los tres desajustes de versión para poder emitir el
 * evento `version_mismatch`; hacia el cliente NO existe una variante pública
 * (gap C-2): se responde `validation_error / invalid_input` con `field: null`.
 * Ese comportamiento interino está documentado, no improvisado.
 */
export function validateAssistantAskPayload(
  payload: unknown,
  limits: AssistantEndpointLimits = PROVISIONAL_ENDPOINT_LIMITS,
  versions: {
    readonly kb: string;
    readonly rulebook: string;
    readonly api: string;
  } = { kb: ASSISTANT_KB_VERSION, rulebook: ASSISTANT_RULESET_VERSION, api: ASSISTANT_API_VERSION },
  historyLimits: AssistantHistoryLimits = PROVISIONAL_HISTORY_LIMITS,
): AssistantRequestValidation {
  if (!isObject(payload)) return reject('invalid_input', null, 'not_an_object');

  for (const key of Object.keys(payload)) {
    if (!(ASSISTANT_REQUEST_FIELDS as readonly string[]).includes(key)) {
      return reject('invalid_input', null, 'unknown_field');
    }
  }

  for (const field of ASSISTANT_REQUEST_FIELDS) {
    if (!(field in payload)) return reject('invalid_input', null, 'missing_field');
  }

  // ── Versiones: se comprueban antes que el resto del contenido ─────────────
  if (payload['expectedKbVersion'] !== versions.kb) {
    return reject('invalid_input', null, 'version_mismatch', 'kb');
  }
  if (payload['expectedRulesetVersion'] !== versions.rulebook) {
    return reject('invalid_input', null, 'version_mismatch', 'rulebook');
  }
  if (payload['clientContractVersion'] !== versions.api) {
    return reject('invalid_input', null, 'version_mismatch', 'api');
  }

  // ── Identificadores ───────────────────────────────────────────────────────
  const conversationId = payload['conversationId'];
  if (typeof conversationId !== 'string' || conversationId.trim() === '' || conversationId.length > 128) {
    return reject('invalid_input', null, 'conversation_id_invalid');
  }

  const clientMutationId = payload['clientMutationId'];
  if (typeof clientMutationId !== 'string' || clientMutationId.trim() === '' || clientMutationId.length > 200) {
    return reject('invalid_input', null, 'client_mutation_id_invalid');
  }

  // ── Pregunta ──────────────────────────────────────────────────────────────
  const question = payload['question'];
  if (typeof question !== 'string') return reject('invalid_input', 'question', 'invalid_type');
  const trimmed = question.trim();
  if (trimmed === '') return reject('invalid_input', 'question', 'empty_question');
  if (trimmed.length > limits.maxQuestionChars) {
    return reject('too_large', 'question', 'question_too_long');
  }

  // ── Locale y canal ────────────────────────────────────────────────────────
  if (payload['locale'] !== 'es') return reject('invalid_input', null, 'locale_invalid');
  if (payload['channel'] !== 'landing') return reject('invalid_input', null, 'channel_invalid');

  // ── Historial (saneado, no rechazado por tamaño) ──────────────────────────
  const history = sanitizeAssistantHistory(payload['history'], historyLimits);
  if (!history.ok) return reject('invalid_input', 'history', 'invalid_type');

  return {
    ok: true,
    request: {
      conversationId,
      question: trimmed,
      history: history.entries,
      locale: 'es',
      channel: 'landing',
      expectedKbVersion: ASSISTANT_KB_VERSION,
      expectedRulesetVersion: ASSISTANT_RULESET_VERSION,
      clientContractVersion: ASSISTANT_API_VERSION,
      clientMutationId,
    },
    historyLength: history.entries.length,
    questionLength: trimmed.length,
  };
}
