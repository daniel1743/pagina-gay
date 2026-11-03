/**
 * POLÍTICA DE RESPUESTA — intención, estado de conocimiento y siguiente acción.
 *
 * Todo lo de este módulo es SERVIDOR. Nada viaja al modelo: la conversión y el
 * cierre no se piden, se deciden.
 */
import type {
  AssistantIntent,
  AssistantKnowledgeState,
  AssistantNextAction,
  AssistantRisk,
  AssistantSuggestedAction,
  AssistantTopicId,
} from '@/proposals/assistantContract';
import { ASSISTANT_KB, type AssistantKb, type AssistantKbEntry } from '@/proposals/assistantKb';
import type { ProductTruthEntry } from './productTruth';

/**
 * Intenciones que HOY no tienen fuente certificada. Se cierran con el texto de
 * `fuera_de_tema` y `knowledgeState = UNSUPPORTED_KNOWLEDGE`; el modelo no las
 * improvisa porque no produce texto de respuesta.
 */
export const UNSUPPORTED_INTENTS = Object.freeze([
  'PRIVATE_CHAT',
  'AVAILABLE_NOW',
  'SAFETY',
  'REPORTING',
  'SUPPORT',
  'FEATURE_AVAILABILITY',
] as const);

export type UnsupportedIntent = (typeof UNSUPPORTED_INTENTS)[number];

/**
 * Razones por las que un tema con copy aprobado NO se sirve.
 *
 * `feature_not_certified` — la respuesta describiría una función que el
 *   manifiesto no certifica (`available: false` en `capabilities.json`).
 * `safety_without_source` — el dominio exige copy que la KB no tiene aprobado.
 */
export type TopicPolicyBlockReason = 'feature_not_certified' | 'safety_without_source';

export type TopicPolicyBlock = Readonly<{
  readonly reason: TopicPolicyBlockReason;
  /** Operaciones del manifiesto que la respuesta daría por hechas. */
  readonly operations: readonly string[];
  /** Clasificación de esas operaciones en `src/contracts/capabilities.json`. */
  readonly classification: 'AVAILABLE_AFTER_BOUNDED_FIX' | 'NOT_IMPLEMENTED_YET';
  readonly evidence: string;
}>;

/**
 * Cierre por POLÍTICA, con razón medida. Sustituye a la lista plana anterior
 * (`TOPIC_UNSUPPORTED`, cuya nota decía «los cuatro no tienen entrada en
 * `assistant-kb-v1`»): con `assistant-kb-v2` tres de los cuatro SÍ tienen copy
 * `OWNER_APPROVED`, así que la razón cambió aunque la decisión no. Tener
 * respuesta no es servirla: la KB dice qué se podría decir; el manifiesto dice
 * si la función existe para el usuario.
 */
export const TOPIC_POLICY_BLOCKS: Readonly<Partial<Record<AssistantTopicId, TopicPolicyBlock>>> = Object.freeze({
  chat_privado: Object.freeze({
    reason: 'feature_not_certified',
    operations: Object.freeze([
      'privateChat.list',
      'privateChat.open',
      'privateChat.getMessages',
      'privateChat.send',
      'privateChat.markDelivered',
      'privateChat.markRead',
    ]),
    classification: 'AVAILABLE_AFTER_BOUNDED_FIX',
    evidence: 'capabilities.json: los 6 privateChat.* siguen available=false; ningún chat privado certificado.',
  }),
  solicitudes: Object.freeze({
    reason: 'feature_not_certified',
    operations: Object.freeze(['requests.list', 'requests.send', 'requests.respond', 'requests.cancel']),
    classification: 'AVAILABLE_AFTER_BOUNDED_FIX',
    evidence: 'capabilities.json: los 4 requests.* siguen available=false; enviar o responder sigue sin certificar.',
  }),
  perfil: Object.freeze({
    reason: 'feature_not_certified',
    operations: Object.freeze([
      'photo.requestReveal',
      'photo.listRevealRequests',
      'photo.respondReveal',
      'photo.cancelReveal',
      'photo.revokeReveal',
    ]),
    classification: 'NOT_IMPLEMENTED_YET',
    evidence: 'capabilities.json: los 5 photo.*Reveal siguen available=false; el perfil propio ya está certificado, pero el copy promete que el original sólo lo ven quienes tú autorices y esa operación no está certificada.',
  }),
  seguridad: Object.freeze({
    reason: 'safety_without_source',
    operations: Object.freeze([
      'safety.listBlocked',
      'safety.listOwnReports',
    ]),
    classification: 'AVAILABLE_AFTER_BOUNDED_FIX',
    evidence: 'Sin copy aprobado (7 HELD, §F.3). block/unblock/report ya están certificados, pero safety.listBlocked y safety.listOwnReports siguen available=false y el asistente no orienta denuncias ni bloqueos sin fuente.',
  }),
});

/** Temas que la política cierra aunque la KB tenga copy. Derivado del registro. */
export const TOPIC_UNSUPPORTED = Object.freeze(Object.keys(TOPIC_POLICY_BLOCKS) as AssistantTopicId[]);

/** Por qué un tema se sirve o se cierra. Sólo `approved_copy` permite servir. */
export type TopicPolicyReason = TopicPolicyBlockReason | 'unsupported_intent' | 'no_approved_copy' | 'approved_copy';

export type TopicPolicy = Readonly<{
  readonly state: AssistantKnowledgeState;
  readonly reason: TopicPolicyReason;
  readonly evidence: string | null;
}>;

const UNSUPPORTED_STATE = Object.freeze({ state: 'UNSUPPORTED_KNOWLEDGE' as const });

/**
 * Política de un tema, en orden estricto:
 *  1. bloqueo por política (razón medida arriba),
 *  2. intención sin fuente certificada,
 *  3. **ausencia de copy**: sin entrada en la KB no hay nada que servir.
 *
 * El paso 3 es el que quita el *default permissive*: antes un tema nuevo con
 * intención `PRODUCT` era `SUPPORTED` por el simple hecho de existir. Ahora
 * «servible» exige copy aprobado; el resto lo cierra la verdad de producto en
 * el handler.
 */
export function topicPolicy(topic: AssistantTopicId, kb: AssistantKb = ASSISTANT_KB): TopicPolicy {
  const block = TOPIC_POLICY_BLOCKS[topic];
  if (block !== undefined) return Object.freeze({ ...UNSUPPORTED_STATE, reason: block.reason, evidence: block.evidence });

  const intent = intentForTopic(topic);
  if ((UNSUPPORTED_INTENTS as readonly string[]).includes(intent)) {
    return Object.freeze({ ...UNSUPPORTED_STATE, reason: 'unsupported_intent', evidence: `intent ${intent} sin fuente certificada` });
  }

  if (!kb.entries.some((entry) => entry.id === topic)) {
    return Object.freeze({ ...UNSUPPORTED_STATE, reason: 'no_approved_copy', evidence: `${kb.version} no tiene entrada para «${topic}»` });
  }

  return Object.freeze({ state: 'SUPPORTED' as const, reason: 'approved_copy', evidence: null });
}

// `INTENT_TOPIC` (inverso de `intentForTopic`, sin uso) se retiró en
// `V2_LANDING_ASSISTANT_PRODUCT_TRUTH_CAPABILITY_ALIGNMENT_R1`: era la fuente de
// K-GAP-2, porque declaraba `SUPPORT: 'solicitudes'`. Una solicitud es la puerta
// del chat privado (`requests.*`), no soporte; `SUPPORT` sigue sin tema real.
export function knowledgeStateForIntent(intent: AssistantIntent): AssistantKnowledgeState {
  return (UNSUPPORTED_INTENTS as readonly string[]).includes(intent) ? 'UNSUPPORTED_KNOWLEDGE' : 'SUPPORTED';
}

export function intentForTopic(topic: AssistantTopicId | null): AssistantIntent {
  switch (topic) {
    case 'privacidad':
    case 'blur':
    case 'foto':
    case 'revelado':
    case 'datos':
      return 'PRIVACY';
    case 'chat':
      return 'CHAT';
    case 'chat_privado':
    case 'solicitudes':
      // Una solicitud es el paso previo al chat privado, no soporte (K-GAP-2).
      return 'PRIVATE_CHAT';
    case 'seguridad':
      return 'SAFETY';
    case 'perfil':
      return 'PROFILE';
    case 'cuenta_eliminar':
    case 'registro':
      return 'ACCOUNT';
    case 'fuera_de_tema':
    case null:
      return 'OUT_OF_SCOPE';
    default:
      return 'PRODUCT';
  }
}

/**
 * Estado de conocimiento de un tema — proyección de `topicPolicy`.
 * Necesita la KB: sin copy no hay nada que servir. El cierre por verdad de
 * producto se añade en el handler, porque depende de la respuesta concreta.
 */
export function knowledgeStateForTopic(topic: AssistantTopicId, kb: AssistantKb = ASSISTANT_KB): AssistantKnowledgeState {
  return topicPolicy(topic, kb).state;
}

/**
 * Decide la acción de producto. Es la ÚNICA vía por la que puede aparecer un
 * CTA en la respuesta.
 *
 * `OPEN_SECTION` y `HANDOFF_SUPPORT` no se producen: sus destinos no están
 * certificados, y prometer un destino que no existe es exactamente el fallo que
 * este gate previene. Quedan en el tipo para que añadirlos exija certificar el
 * destino y tocar una sola función.
 */
export function resolveNextAction(input: {
  readonly risk: AssistantRisk;
  readonly knowledgeState: AssistantKnowledgeState;
  readonly feature: ProductTruthEntry | null;
  readonly entry: AssistantKbEntry | null;
}): AssistantNextAction {
  // La regla de seguridad va PRIMERO: ninguna otra condición puede devolver una
  // acción si la conversación tiene riesgo.
  if (input.risk !== 'none') return { kind: 'STOP_CONVERSION' };
  if (input.knowledgeState !== 'SUPPORTED') return { kind: 'NONE' };

  const nextActionAllowed = input.feature === null ? true : input.feature.nextActionAllowed;
  const cta = input.entry?.cta ?? null;
  if (nextActionAllowed && cta !== null && cta.kind === 'create_account') {
    return { kind: 'CREATE_ACCOUNT' };
  }
  return { kind: 'NONE' };
}

/** Proyección compatible: la UI de hoy sólo entiende `AssistantSuggestedAction`. */
export function projectSuggestedAction(nextAction: AssistantNextAction): AssistantSuggestedAction | null {
  switch (nextAction.kind) {
    case 'CREATE_ACCOUNT':
      return { kind: 'create_account' };
    case 'OPEN_SECTION':
      return { kind: 'open_section', section: nextAction.section };
    case 'NONE':
    case 'HANDOFF_SUPPORT':
    case 'STOP_CONVERSION':
      return null;
  }
}

/**
 * Invariante del contrato: `STOP_CONVERSION` ⇒ `suggestedAction === null`.
 * Se exporta para que las pruebas lo midan sin duplicar la regla.
 */
export function nextActionIsConsistent(response: {
  nextAction?: AssistantNextAction;
  suggestedAction?: AssistantSuggestedAction | null;
}): boolean {
  return response.nextAction?.kind === 'STOP_CONVERSION' ? response.suggestedAction == null : true;
}
