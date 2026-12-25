/**
 * ENDPOINT DEL ASISTENTE — `POST /api/assistant/ask`.
 *
 * Implementa la arquitectura y la validación de `assistant-api-v1`. La
 * composición de producción usa DeepSeek → MiMo → OneProvider cuando
 * `ASSISTANT_PROVIDER_MODE=llm` está activo. Los proveedores sólo eligen un
 * topic; el texto final sigue saliendo de la KB y nunca de una respuesta libre.
 *
 * Orden de etapas (spec de conformidad §4):
 *   método → origen → content-type → tamaño → JSON → validación → versiones
 *   → capacidad → configuración de proveedor → KB → proveedor → anclaje
 *   → respuesta
 *
 * Fail-closed por construcción: cada rama que no puede demostrar que tiene una
 * respuesta aprobada devuelve `unavailable`, `validation_error`, `failure` o
 * `safety_refusal`. No existe ninguna ruta que devuelva `success` con texto que
 * no sea, carácter a carácter, una entrada de `assistant-kb-v1`.
 */
import {
  ASSISTANT_API_VERSION,
  ASSISTANT_KB_VERSION,
  ASSISTANT_RULESET_VERSION,
  type AssistantAskRateLimited,
  type AssistantAskResponse,
  type AssistantAskTurnLimit,
  type AssistantKnowledgeState,
  type AssistantSafety,
  type AssistantSuggestedAction,
  type AssistantTopicId,
} from '@/proposals/assistantContract';
import {
  ASSISTANT_KB,
  ASSISTANT_PROHIBITED_CLAIMS,
  normalizeAssistantText,
  validateAssistantKb,
  type AssistantKb,
  type AssistantKbEntry,
  type AssistantKbValidation,
} from '@/proposals/assistantKb';
import { ASSISTANT_CAPABILITY, assistantAllowed, type AssistantCapability } from '@/proposals/assistantAvailability';
import {
  NOOP_ASSISTANT_LOGGER,
  createAssistantLogRecord,
  type AssistantLogEvent,
  type AssistantLogFields,
  type AssistantLogger,
} from './observability';
import {
  resolveHighConfidenceTopic,
  type AssistantProvider,
  type AssistantProviderErrorClass,
  type AssistantProviderInput,
} from './provider';
import { createProductionAssistantProvider } from '@/server/assistant-runtime';
import {
  PROVISIONAL_ENDPOINT_LIMITS,
  byteLength,
  validateAssistantAskPayload,
  type AssistantEndpointLimits,
} from './validation';
import {
  PRODUCT_TRUTH_VALIDATION,
  PRODUCT_TRUTH_VERSION,
  evaluateProductTruth,
} from './productTruth';
import { decideConversationSafety, isHarassmentDeclaration, NO_SAFETY, type AssistantSafetyDecision } from './safety';
import {
  knowledgeStateForTopic,
  projectSuggestedAction,
  resolveNextAction,
} from './policy';

export { ASSISTANT_ENDPOINT_PATH } from './path';

/** Presupuesto del proveedor. PROVISIONAL: no ratificado por el owner. */
export const PROVISIONAL_PROVIDER_TIMEOUT_MS = 8_000;

/** Texto de cierre. Sale de la KB aprobada; no se redacta aquí. */
const CLOSING_TOPIC = 'fuera_de_tema' as const;

export type AssistantEndpointDeps = Readonly<{
  capability?: AssistantCapability;
  kb?: AssistantKb;
  provider?: AssistantProvider;
  limits?: AssistantEndpointLimits;
  logger?: AssistantLogger;
  providerTimeoutMs?: number;
  now?: () => number;
  createRequestId?: () => string;
}>;

const MESSAGES = Object.freeze({
  assistant_disabled: 'El asistente todavía no está disponible.',
  backend_not_ready: 'El asistente no está disponible en este momento.',
  invalid_input: 'La petición no es válida.',
  too_large: 'La pregunta es demasiado larga.',
  timeout: 'La respuesta tardó demasiado. Inténtalo de nuevo.',
  provider_unavailable: 'No hemos podido obtener la respuesta. Inténtalo de nuevo.',
  internal_error: 'No hemos podido responder a tu pregunta.',
  rate_limited: 'Has hecho demasiadas preguntas seguidas. Inténtalo de nuevo en un momento.',
  turn_limit: 'Has llegado al final de esta conversación. Puedes volver a empezar cuando quieras.',
});

// ── Respuestas ───────────────────────────────────────────────────────────────

const BASE_HEADERS = Object.freeze({
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
});

function jsonResponse(body: AssistantAskResponse, status: number, requestId: string): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...BASE_HEADERS, 'x-request-id': requestId },
  });
}

function emptyResponse(status: number, requestId: string, extra: Record<string, string> = {}): Response {
  return new Response(null, {
    status,
    headers: { ...BASE_HEADERS, 'cache-control': 'no-store', 'x-request-id': requestId, ...extra },
  });
}

// ── Anclaje y validación de la salida del proveedor ──────────────────────────

type OutputVerdict =
  | {
      readonly kind: 'accepted';
      readonly text: string;
      readonly topic: AssistantTopicId;
      readonly entry: AssistantKbEntry;
      readonly suggestedAction?: AssistantSuggestedAction | null;
    }
  | { readonly kind: 'refused'; readonly safety: AssistantSafety }
  | { readonly kind: 'rejected'; readonly errorClass: 'malformed_response' | 'unknown_failure' };

/**
 * Validación y anclaje de la salida del proveedor.
 *
 * Se verifica que el texto no contenga afirmaciones prohibidas ni declaraciones
 * de abuso o daño, y se asocia con un tema válido de la base de conocimiento
 * preservando la respuesta generativa natural.
 */
export function validateProviderOutput(
  text: string,
  kb: AssistantKb,
  topicHint?: AssistantTopicId | string | null,
  suggestedActionHint?: AssistantSuggestedAction | null,
): OutputVerdict {
  if (typeof text !== 'string' || text.trim().length === 0) {
    return { kind: 'rejected', errorClass: 'malformed_response' };
  }

  for (const claim of ASSISTANT_PROHIBITED_CLAIMS) {
    if (claim.pattern.test(text)) {
      return {
        kind: 'refused',
        safety: { status: 'refused', risk: 'none', reasonCode: 'no_confirmed_information' },
      };
    }
  }

  if (isHarassmentDeclaration(text)) {
    return {
      kind: 'refused',
      safety: { status: 'refused', risk: 'abuse', reasonCode: 'abuse' },
    };
  }

  const normalized = normalizeAssistantText(text);
  const matchedEntry = kb.entries.find((candidate) => normalizeAssistantText(candidate.answer) === normalized);

  const validTopic =
    typeof topicHint === 'string' && kb.entries.some((candidate) => candidate.id === topicHint)
      ? (topicHint as AssistantTopicId)
      : null;

  // Si el proveedor no proveyó un tema válido verificado, se exige coincidencia canónica con la KB
  if (!validTopic && !matchedEntry) {
    return { kind: 'rejected', errorClass: 'malformed_response' };
  }

  const resolvedTopic: AssistantTopicId = validTopic ?? matchedEntry!.id;
  const entry = kb.entries.find((candidate) => candidate.id === resolvedTopic) ?? matchedEntry ?? kb.entries[0]!;

  return {
    kind: 'accepted',
    text: text.trim(),
    topic: resolvedTopic,
    entry,
    suggestedAction: suggestedActionHint,
  };
}

// ── Timeout del proveedor ────────────────────────────────────────────────────

type ProviderCall =
  | { readonly kind: 'response'; readonly value: Awaited<ReturnType<AssistantProvider['ask']>> }
  | { readonly kind: 'timeout' };

/**
 * Frontera de timeout. El DUEÑO del `AbortSignal` es esta función: crea el
 * controlador, lo pasa al proveedor y lo aborta al agotarse el presupuesto. El
 * llamador no crea ni reenvía señales — así no puede existir una señal muerta
 * que aparente cancelación sin serlo.
 *
 * Un proveedor que ignore el `AbortSignal` no puede alargar la respuesta: la
 * carrera se resuelve por tiempo, no por cooperación.
 */
async function callProviderWithTimeout(
  provider: AssistantProvider,
  input: Omit<AssistantProviderInput, 'signal'>,
  timeoutMs: number,
): Promise<ProviderCall> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<ProviderCall>((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve({ kind: 'timeout' });
    }, timeoutMs);
  });
  try {
    const call = provider.ask({ ...input, signal: controller.signal }).then(
      (value): ProviderCall => ({ kind: 'response', value }),
      (): ProviderCall => ({
        kind: 'response',
        value: { ok: false, errorClass: 'unknown_failure', latencyMs: timeoutMs },
      }),
    );
    return await Promise.race([call, timeout]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

// ── Handler ──────────────────────────────────────────────────────────────────

export async function handleAssistantAsk(
  request: Request,
  deps: AssistantEndpointDeps = {},
): Promise<Response> {
  const now = deps.now ?? (() => Date.now());
  const createRequestId = deps.createRequestId ?? defaultRequestId;
  const logger = deps.logger ?? NOOP_ASSISTANT_LOGGER;
  const provider = deps.provider ?? createProductionAssistantProvider();
  const capability = deps.capability ?? ASSISTANT_CAPABILITY;
  const kb = deps.kb ?? ASSISTANT_KB;
  const limits = deps.limits ?? PROVISIONAL_ENDPOINT_LIMITS;
  const providerTimeoutMs = deps.providerTimeoutMs ?? PROVISIONAL_PROVIDER_TIMEOUT_MS;

  const startedAt = now();
  const requestId = createRequestId();
  const log = (event: AssistantLogEvent, fields: Omit<AssistantLogFields, 'requestId'> = {}): void => {
    logger(
      createAssistantLogRecord(event, {
        requestId,
        durationMs: Math.max(0, now() - startedAt),
        ...fields,
      }),
    );
  };

  log('request_received', { apiVersion: ASSISTANT_API_VERSION });

  // ── 1 · Método ────────────────────────────────────────────────────────────
  if (request.method !== 'POST') {
    log('request_rejected', { httpStatus: 405, reason: 'method_not_allowed' });
    return emptyResponse(405, requestId, { allow: 'POST' });
  }

  // ── 2 · Origen (mismo origen, sin CORS) ───────────────────────────────────
  const origin = request.headers.get('origin');
  if (origin !== null && origin !== safeOrigin(request)) {
    log('request_rejected', { httpStatus: 403, reason: 'origin_not_allowed' });
    return emptyResponse(403, requestId);
  }

  // ── 3 · Content-Type ──────────────────────────────────────────────────────
  const contentType = request.headers.get('content-type') ?? '';
  if (!/^application\/json\b/i.test(contentType)) {
    log('request_rejected', { httpStatus: 400, reason: 'content_type_invalid', field: null });
    return rejectValidation(requestId, 'invalid_input', null, MESSAGES.invalid_input);
  }

  // ── 4 · Tamaño declarado ──────────────────────────────────────────────────
  const declaredLength = Number(request.headers.get('content-length') ?? 'NaN');
  if (Number.isFinite(declaredLength) && declaredLength > limits.maxBodyBytes) {
    log('request_rejected', { httpStatus: 400, reason: 'body_too_large', field: null, code: 'too_large' });
    return rejectValidation(requestId, 'too_large', null, MESSAGES.too_large);
  }

  // ── 5 · Lectura y tamaño real ─────────────────────────────────────────────
  let raw: string;
  try {
    raw = await request.text();
  } catch {
    log('request_rejected', { httpStatus: 400, reason: 'malformed_json', field: null });
    return rejectValidation(requestId, 'invalid_input', null, MESSAGES.invalid_input);
  }
  if (byteLength(raw) > limits.maxBodyBytes) {
    log('request_rejected', { httpStatus: 400, reason: 'body_too_large', field: null, code: 'too_large' });
    return rejectValidation(requestId, 'too_large', null, MESSAGES.too_large);
  }

  // ── 6 · JSON ──────────────────────────────────────────────────────────────
  let payload: unknown;
  try {
    payload = JSON.parse(raw) as unknown;
  } catch {
    log('request_rejected', { httpStatus: 400, reason: 'malformed_json', field: null });
    return rejectValidation(requestId, 'invalid_input', null, MESSAGES.invalid_input);
  }

  // ── 7 · Esquema, versiones y recorte del historial ────────────────────────
  const validation = validateAssistantAskPayload(payload, limits, {
    kb: kb.version,
    rulebook: kb.rulesetVersion,
    api: ASSISTANT_API_VERSION,
  });
  if (!validation.ok) {
    if (validation.reason === 'version_mismatch') {
      // Gap C-2: no existe estado público para esto. Se detecta internamente y
      // se responde con el único estado conforme disponible.
      log('version_mismatch', { httpStatus: 400, reason: validation.mismatch ?? 'unknown' });
    } else {
      log('request_rejected', {
        httpStatus: 400,
        reason: validation.reason,
        field: validation.field,
        code: validation.code,
      });
    }
    return rejectValidation(requestId, validation.code, validation.field, messageForRejection(validation.reason));
  }

  log('request_validated', {
    historyLength: validation.historyLength,
    questionLength: validation.questionLength,
  });

  // ── 8 · Capacidad (gate de servidor, no de navegador) ─────────────────────
  if (!assistantAllowed(capability)) {
    log('request_rejected', { httpStatus: 503, status: 'unavailable', reason: 'assistant_disabled' });
    return jsonResponse(unavailable('assistant_disabled', requestId), 503, requestId);
  }

  // ── 9 · Gate de KB (antes que el proveedor: es la fuente de verdad) ───────
  const kbValidation = cachedKbValidation(kb);
  if (!kbValidation.ok) {
    log('kb_validation_failed', {
      httpStatus: 503,
      status: 'unavailable',
      errorClass: 'kb_invalid',
      reason: String(kbValidation.issues.length),
    });
    return jsonResponse(unavailable('backend_not_ready', requestId), 503, requestId);
  }

  // ── 9b · Verdad de producto (segunda fuente de verdad, también fail-closed) ─
  // Un registro inválido no degrada: cierra el endpoint, igual que una KB rota.
  if (!PRODUCT_TRUTH_VALIDATION.ok) {
    log('kb_validation_failed', {
      httpStatus: 503,
      status: 'unavailable',
      errorClass: 'product_truth_invalid',
      reason: String(PRODUCT_TRUTH_VALIDATION.issues.length),
    });
    return jsonResponse(unavailable('backend_not_ready', requestId), 503, requestId);
  }

  // ── 9c · Seguridad de la conversación (ANTES de gastar proveedor) ──────────
  // Incluye los turnos previos del usuario: una minoría declarada antes no
  // caduca al cambiar de pregunta.
  const safetyDecision = decideConversationSafety(validation.request.question, validation.request.history);
  if (safetyDecision.refused) {
    log('safety_refusal', { status: 'safety_refusal', reason: safetyDecision.reasonCode ?? 'refused' });
    const topic: AssistantTopicId = safetyDecision.reasonCode === 'minor' ? 'menor' : 'fuera_de_tema';
    const customMessage = safetyDecision.customMessage ?? (safetyDecision.reasonCode === 'abuse'
      ? 'En Chactivo no permitimos acoso, hostigamiento ni conductas que vulneren la seguridad o privacidad de las personas.'
      : undefined);
    return jsonResponse(
      safetyRefusal(
        kb,
        requestId,
        { status: 'refused', risk: safetyDecision.risk, reasonCode: safetyDecision.reasonCode },
        topic,
        customMessage,
      ),
      200,
      requestId,
    );
  }

  // ── 10 · Configuración de proveedor ───────────────────────────────────────
  if (!provider.isConfigured()) {
    log('request_rejected', { httpStatus: 503, status: 'unavailable', reason: 'backend_not_ready' });
    return jsonResponse(unavailable('backend_not_ready', requestId), 503, requestId);
  }

  // ── 11 · Proveedor ────────────────────────────────────────────────────────
  log('provider_request_started', { providerClass: provider.id });
  // El `signal` NO viaja aquí: lo inyecta `callProviderWithTimeout`, que es su
  // dueño. Una señal creada por el llamador sería una cancelación ficticia.
  const call = await callProviderWithTimeout(
    provider,
    {
      systemMaterial: { rulebookVersion: kb.rulesetVersion, policy: 'kb_grounded' },
      kbExcerpts: kb.entries.map((entry) => ({ id: entry.id, answer: entry.answer })),
      question: validation.request.question,
      history: validation.request.history,
      locale: 'es',
      requestId,
      timeoutMs: providerTimeoutMs,
    },
    providerTimeoutMs,
  );

  if (call.kind === 'timeout') {
    log('provider_timeout', { status: 'failure', errorClass: 'timeout', providerClass: provider.id });
    return jsonResponse(failure('timeout', requestId), 503, requestId);
  }

  const result = call.value;
  if (!result.ok) {
    return respondToProviderFailure(result.errorClass, result.latencyMs, requestId, provider.id, log, kb);
  }

  const providerOutput = result.output;
  // Last-mile intent guard. The LLM remains the first decision-maker, but a
  // clear greeting/product question must never be rendered as `fuera_de_tema`
  // merely because the model selected that topic.
  const localTopic = resolveHighConfidenceTopic(validation.request.question, kb.entries, validation.request.history);
  const localEntry = localTopic ? kb.entries.find((entry) => entry.id === localTopic) : null;
  const closingEntry = kb.entries.find((entry) => entry.id === 'fuera_de_tema');
  const providerReturnedClosingText = closingEntry !== undefined
    && providerOutput.text.trim() === closingEntry.answer.trim();
  const providerRepeatedPreviousAssistant = validation.request.history.some((entry) =>
    entry.role === 'assistant'
    && normalizeAssistantText(entry.text) === normalizeAssistantText(providerOutput.text),
  );
  const intentGuardApplied = Boolean(localEntry && (
    providerOutput.topic === 'fuera_de_tema'
    || providerReturnedClosingText
    || providerRepeatedPreviousAssistant
  ));
  const output = intentGuardApplied
    ? {
        ...providerOutput,
        text: localEntry!.answer,
        topic: localTopic,
        modelClass: `${providerOutput.modelClass}-intent-guarded`,
      }
    : providerOutput.text.trim().length > 0
    ? providerOutput
    : localEntry
    ? {
        ...providerOutput,
        text: localEntry.answer,
        topic: localTopic,
        modelClass: `${providerOutput.modelClass}-intent-guarded`,
      }
    : providerOutput;
  log('provider_request_completed', {
    providerClass: provider.id,
    providerLatencyMs: output.latencyMs,
    finishReason: output.finishReason,
    reason: providerRepeatedPreviousAssistant
      ? 'recovery_repeated_response'
      : intentGuardApplied
      ? 'intent_guarded'
      : 'provider_result',
  });

  if (output.finishReason === 'content_filter' || output.finishReason === 'refused') {
    log('safety_refusal', { status: 'safety_refusal', reason: output.finishReason });
    return jsonResponse(
      safetyRefusal(
        kb,
        requestId,
        { status: 'refused', risk: 'none', reasonCode: 'out_of_scope' },
        'fuera_de_tema',
      ),
      200,
      requestId,
    );
  }
  if (output.finishReason !== 'stop') {
    log('response_completed', {
      status: 'failure',
      errorClass: 'malformed_response',
      outputAccepted: false,
      finishReason: output.finishReason,
    });
    return jsonResponse(failure('internal_error', requestId), 503, requestId);
  }

  // ── 12 · Validación y anclaje a la verdad de producto ─────────────────────
  const verdict = validateProviderOutput(output.text, kb, output.topic, output.suggestedAction);
  if (verdict.kind === 'refused') {
    log('safety_refusal', { status: 'safety_refusal', reason: 'prohibited_claim', outputAccepted: false });
    return jsonResponse(
      safetyRefusal(kb, requestId, verdict.safety, 'fuera_de_tema'),
      200,
      requestId,
    );
  }
  if (verdict.kind === 'rejected') {
    log('response_completed', {
      status: 'failure',
      errorClass: verdict.errorClass,
      outputAccepted: false,
    });
    return jsonResponse(failure('internal_error', requestId), 503, requestId);
  }

  // ── 12b · Verdad de producto: ¿esta respuesta se puede servir? ────────────
  const truth = evaluateProductTruth({ id: verdict.topic, answer: verdict.text });
  if (truth.kind === 'closed') {
    log('response_completed', {
      httpStatus: 200,
      status: 'success',
      outputAccepted: false,
      reason: truth.reason,
      code: truth.status ?? undefined,
    });
    return jsonResponse(closedSuccess(kb, requestId), 200, requestId);
  }

  // ── 13 · Respuesta ────────────────────────────────────────────────────────
  const knowledgeState: AssistantKnowledgeState = knowledgeStateForTopic(verdict.topic, kb);
  const entry = knowledgeState === 'SUPPORTED' ? verdict.entry : null;
  const nextAction = resolveNextAction({
    risk: safetyDecision.risk,
    knowledgeState,
    feature: truth.feature,
    entry,
  });

  if (knowledgeState !== 'SUPPORTED') {
    log('response_completed', {
      httpStatus: 200,
      status: 'success',
      outputAccepted: false,
      reason: 'unsupported_knowledge',
    });
    return jsonResponse(closedSuccess(kb, requestId), 200, requestId);
  }

  const finalSuggestedAction =
    safetyDecision.risk !== 'none' || nextAction.kind !== 'CREATE_ACCOUNT'
      ? null
      : projectSuggestedAction(nextAction);

  log('response_completed', {
    httpStatus: 200,
    status: 'success',
    outputAccepted: true,
    reason: nextAction.kind,
  });

  return jsonResponse(
    {
      status: 'success',
      answer: verdict.text,
      topic: verdict.topic,
      kbVersion: ASSISTANT_KB_VERSION,
      rulesetVersion: ASSISTANT_RULESET_VERSION,
      productTruthVersion: PRODUCT_TRUTH_VERSION,
      knowledgeState,
      safety: { status: 'ok', risk: 'none', reasonCode: null },
      suggestedAction: finalSuggestedAction,
      nextAction,
      // Sin store de turnos decidido (DEC-INFRA-03) no existe límite que
      // informar; `null` es honesto, no un cero inventado.
      limit: null,
      requestId,
    },
    200,
    requestId,
  );
}

// ── Piezas auxiliares ────────────────────────────────────────────────────────

function defaultRequestId(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') return cryptoApi.randomUUID();
  return `req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function safeOrigin(request: Request): string | null {
  try {
    return new URL(request.url).origin;
  } catch {
    return null;
  }
}

const KB_VALIDATION_CACHE = new WeakMap<object, AssistantKbValidation>();

function cachedKbValidation(kb: AssistantKb): AssistantKbValidation {
  const cached = KB_VALIDATION_CACHE.get(kb);
  if (cached) return cached;
  const computed = validateAssistantKb(kb);
  KB_VALIDATION_CACHE.set(kb, computed);
  return computed;
}

function closingEntry(kb: AssistantKb): AssistantKbEntry | null {
  return kb.entries.find((candidate) => candidate.id === CLOSING_TOPIC) ?? null;
}

function closingAnswer(kb: AssistantKb): string {
  const answer = closingEntry(kb)?.answer.trim();
  if (answer === undefined || answer === '') {
    // Una KB sin texto de cierre no puede producir un rechazo legible: se
    // responde un cierre neutro y se registra como KB inválida por otro camino.
    return MESSAGES.internal_error;
  }
  return answer;
}

/**
 * Respuesta cerrada y ANCLADA. Se usa cuando la verdad de producto impide servir
 * la entrada de la KB: el texto es el de cierre, el tema es el de cierre y el
 * estado de conocimiento es explícito. Nunca hay texto sin ancla.
 */
function closedSuccess(kb: AssistantKb, requestId: string): AssistantAskResponse {
  return {
    status: 'success',
    answer: closingAnswer(kb),
    topic: CLOSING_TOPIC,
    kbVersion: ASSISTANT_KB_VERSION,
    rulesetVersion: ASSISTANT_RULESET_VERSION,
    productTruthVersion: PRODUCT_TRUTH_VERSION,
    knowledgeState: 'UNSUPPORTED_KNOWLEDGE',
    safety: { status: 'ok', risk: 'none', reasonCode: null },
    suggestedAction: null,
    nextAction: { kind: 'NONE' },
    limit: null,
    requestId,
  };
}

/**
 * Rechazo de seguridad anclado: tema, versión de KB y versión de verdad de
 * producto. `STOP_CONVERSION` es incondicional, también en el caso de minoría.
 */
function safetyRefusal(
  kb: AssistantKb,
  requestId: string,
  safety: AssistantSafety,
  topic: AssistantTopicId,
  customMessage?: string,
): AssistantAskResponse {
  const entry = kb.entries.find((candidate) => candidate.id === topic);
  return {
    status: 'safety_refusal',
    answer: customMessage ?? (entry?.answer.trim() || closingAnswer(kb)),
    topic,
    kbVersion: ASSISTANT_KB_VERSION,
    productTruthVersion: PRODUCT_TRUTH_VERSION,
    safety,
    nextAction: { kind: 'STOP_CONVERSION' },
    requestId,
  };
}

/**
 * Estado `rate_limited`, ya estructurado en el wire.
 *
 * No hay limitador: el sujeto sigue sin decidirse (`D-ASSIST-COOKIE`). Esta
 * función existe para que cuando lo haya, el estado no se improvise — y para
 * que su forma sea comprobable hoy. `retryAfterSeconds` sólo aparece si alguien
 * lo calcula; no se inventa una cifra.
 */
export function buildRateLimitedResponse(input: {
  readonly requestId: string | null;
  readonly retryAfterSeconds?: number | null;
  readonly safety?: AssistantSafetyDecision;
}): AssistantAskRateLimited {
  const risk = (input.safety ?? NO_SAFETY).risk;
  return {
    status: 'rate_limited',
    code: 'too_many_requests',
    retryAfterSeconds: input.retryAfterSeconds ?? null,
    message: MESSAGES.rate_limited,
    nextAction: risk === 'none' ? { kind: 'NONE' } : { kind: 'STOP_CONVERSION' },
    requestId: input.requestId,
  };
}

/**
 * Estado `turn_limit`. NO se emite todavía (no hay store de turnos), pero su
 * acción ya se resuelve con las mismas reglas: un menor nunca recibe CTA, ni
 * aquí ni en ningún otro estado.
 *
 * La acción sólo aparece si el llamador entrega la entrada aprobada (`entry`).
 * No se inventa una: sin entrada, `NONE`.
 */
export function buildTurnLimitResponse(input: {
  readonly requestId: string | null;
  readonly remaining: number;
  readonly limit: number;
  readonly resetAt: string | null;
  readonly entry?: AssistantKbEntry | null;
  readonly safety?: AssistantSafetyDecision;
}): AssistantAskTurnLimit {
  const safety = input.safety ?? NO_SAFETY;
  const nextAction = resolveNextAction({
    risk: safety.risk,
    knowledgeState: 'SUPPORTED',
    feature: null,
    entry: input.entry ?? null,
  });
  return {
    status: 'turn_limit',
    limit: { remaining: input.remaining, limit: input.limit, resetAt: input.resetAt },
    suggestedAction: projectSuggestedAction(nextAction),
    nextAction,
    message: MESSAGES.turn_limit,
    requestId: input.requestId,
  };
}

function unavailable(reason: 'backend_not_ready' | 'assistant_disabled', requestId: string): AssistantAskResponse {
  return { status: 'unavailable', reason, message: MESSAGES[reason], retryable: false, requestId };
}

function failure(code: 'provider_unavailable' | 'timeout' | 'internal_error', requestId: string): AssistantAskResponse {
  return {
    status: 'failure',
    code,
    message: MESSAGES[code],
    retryable: code !== 'internal_error',
    requestId,
  };
}

function rejectValidation(
  requestId: string,
  code: 'invalid_input' | 'too_large',
  field: 'question' | 'history' | null,
  message: string,
): Response {
  return jsonResponse(
    { status: 'validation_error', code, field, message, retryable: false, requestId },
    400,
    requestId,
  );
}

function messageForRejection(reason: string): string {
  return reason === 'question_too_long' ? MESSAGES.too_large : MESSAGES.invalid_input;
}

function respondToProviderFailure(
  errorClass: AssistantProviderErrorClass,
  latencyMs: number,
  requestId: string,
  providerId: string,
  log: (event: AssistantLogEvent, fields?: Omit<AssistantLogFields, 'requestId'>) => void,
  kb?: AssistantKb,
): Response {
  switch (errorClass) {
    case 'not_configured':
      log('request_rejected', {
        httpStatus: 503,
        status: 'unavailable',
        reason: 'backend_not_ready',
        errorClass,
        providerClass: providerId,
      });
      return jsonResponse(unavailable('backend_not_ready', requestId), 503, requestId);
    case 'timeout':
      log('provider_timeout', { status: 'failure', errorClass, providerClass: providerId, providerLatencyMs: latencyMs });
      return jsonResponse(failure('timeout', requestId), 503, requestId);
    case 'provider_unavailable':
    case 'quota':
      log('provider_failure', { status: 'failure', errorClass, providerClass: providerId, providerLatencyMs: latencyMs });
      return jsonResponse(failure('provider_unavailable', requestId), 503, requestId);
    case 'safety_block':
      log('safety_refusal', { status: 'safety_refusal', errorClass, providerClass: providerId });
      return jsonResponse(
        safetyRefusal(
          kb ?? ASSISTANT_KB,
          requestId,
          { status: 'refused', risk: 'none', reasonCode: 'out_of_scope' },
          'fuera_de_tema',
        ),
        200,
        requestId,
      );
    case 'auth_config':
    case 'malformed_response':
    case 'unknown_failure':
      log('provider_failure', { status: 'failure', errorClass, providerClass: providerId, providerLatencyMs: latencyMs });
      return jsonResponse(failure('internal_error', requestId), 503, requestId);
    default: {
      // Exhaustividad defensiva: una clase nueva no puede caer en `success`.
      const exhaustive: never = errorClass;
      void exhaustive;
      log('provider_failure', { status: 'failure', errorClass: 'unknown_failure', providerClass: providerId });
      return jsonResponse(failure('internal_error', requestId), 503, requestId);
    }
  }
}
