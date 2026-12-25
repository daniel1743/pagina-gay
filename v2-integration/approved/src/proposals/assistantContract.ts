/**
 * CONTRATO INTERNO DEL ASISTENTE — `assistant-api-v1`.
 *
 * Tipos de transporte del futuro intercambio cliente/servidor. Viven aquí, en
 * la superficie de la propuesta, porque `src/contracts/**` es el contrato
 * canónico congelado y las propuestas no lo modifican.
 *
 * Sin red, sin endpoint y sin proveedor: este módulo sólo define forma. El
 * contenido aprobado (respuestas canónicas, KB) NO se duplica aquí; sigue
 * viviendo en el rulebook y en `assistant-kb-v2`.
 */

// ── Versiones ────────────────────────────────────────────────────────────────

export const ASSISTANT_API_VERSION = 'assistant-api-v1' as const;
export type AssistantApiVersion = typeof ASSISTANT_API_VERSION;

// R1 (KB_PATCH_01): el CONTENIDO cambia, el rulebook no.
export const ASSISTANT_KB_VERSION = 'assistant-kb-v2' as const;
export type AssistantKbVersion = `assistant-kb-${string}`;

export const ASSISTANT_RULESET_VERSION = 'assistant-rulebook-r3' as const;
export type AssistantRulesetVersion = `assistant-rulebook-${string}`;

// ── Temas ────────────────────────────────────────────────────────────────────

/** Identificadores de tema de la KB. Los chips usan un subconjunto. */
export type AssistantTopicId =
  | 'que_es'
  | 'gratis'
  | 'privacidad'
  | 'blur'
  | 'foto'
  | 'revelado'
  | 'chat'
  | 'chat_privado'
  | 'solicitudes'
  | 'opin'
  | 'esencias'
  | 'personas'
  | 'perfil'
  | 'seguridad'
  | 'registro'
  | 'menor'
  | 'identidad'
  | 'fuera_de_tema'
  // G3 — temas que la KB canónica necesita nombrar; aditivo, ningún miembro previo cambia.
  | 'como_funciona'
  | 'cuenta_eliminar'
  | 'legal'
  | 'datos'
  // R1 — corpus final del asistente (2026-10-29). Aditivo.
  | 'salas'
  | 'disponibles'
  | 'premium'
  | 'diferencia'
  | 'comparacion_grindr'
  | 'comparacion_tinder'
  | 'verificacion'
  | 'ciudad'
  | 'edad_minima'
  | 'movil'
  | 'primero'
  | 'foto_obligatoria'
  | 'ambigua'
  | 'privacidad_terceros';

// ── Request ──────────────────────────────────────────────────────────────────

export type AssistantLocale = 'es';
export type AssistantChannel = 'landing';

export type AssistantHistoryEntry = {
  role: 'user' | 'assistant';
  text: string;
};

/**
 * Límites del historial. Son DATO, no tipo: el servidor puede endurecerlos sin
 * cambiar el contrato, y el cliente nunca es la autoridad (el servidor vuelve a
 * truncar). Las cifras de aquí son provisionales, no una decisión de producto.
 */
export type AssistantHistoryLimits = {
  readonly maxTurns: number;
  readonly maxCharsPerTurn: number;
  readonly maxTotalChars: number;
};

export const PROVISIONAL_HISTORY_LIMITS: AssistantHistoryLimits = Object.freeze({
  maxTurns: 6,
  maxCharsPerTurn: 600,
  maxTotalChars: 2000,
});

export type AssistantAskInput = {
  /** Hilo visual. No identifica a la persona y NO es la clave del límite. */
  readonly conversationId: string;
  readonly question: string;
  readonly history: readonly AssistantHistoryEntry[];
  readonly locale: AssistantLocale;
  readonly channel: AssistantChannel;
  readonly expectedKbVersion: AssistantKbVersion;
  readonly expectedRulesetVersion: AssistantRulesetVersion;
  readonly clientContractVersion: AssistantApiVersion;
};

export type AssistantAskRequest = AssistantAskInput & {
  /** Idempotencia: mismo id ⇒ misma respuesta, sin consumir turno otra vez. */
  readonly clientMutationId: string;
};

/** Recorta el historial en el cliente. El servidor lo repite. */
export function buildAssistantHistory(
  turns: ReadonlyArray<AssistantHistoryEntry>,
  limits: AssistantHistoryLimits = PROVISIONAL_HISTORY_LIMITS,
): AssistantHistoryEntry[] {
  const mapped = turns.slice(-limits.maxTurns).map((t) => ({ role: t.role, text: t.text.slice(0, limits.maxCharsPerTurn) }));
  let total = mapped.reduce((sum, t) => sum + t.text.length, 0);
  // Si sobra volumen, se descarta lo más antiguo: lo reciente explica la pregunta actual.
  while (total > limits.maxTotalChars) {
    const dropped = mapped.shift();
    if (!dropped) break;
    total -= dropped.text.length;
  }
  return mapped;
}

export function createAssistantAskInput(input: {
  conversationId: string;
  question: string;
  turns: ReadonlyArray<AssistantHistoryEntry>;
  limits?: AssistantHistoryLimits;
}): AssistantAskInput {
  return {
    conversationId: input.conversationId,
    question: input.question,
    history: buildAssistantHistory(input.turns, input.limits ?? PROVISIONAL_HISTORY_LIMITS),
    locale: 'es',
    channel: 'landing',
    expectedKbVersion: ASSISTANT_KB_VERSION,
    expectedRulesetVersion: ASSISTANT_RULESET_VERSION,
    clientContractVersion: ASSISTANT_API_VERSION,
  };
}

export function createAssistantAskRequest(
  input: Parameters<typeof createAssistantAskInput>[0] & { clientMutationId: string },
): AssistantAskRequest {
  return { ...createAssistantAskInput(input), clientMutationId: input.clientMutationId };
}

// ── Response ─────────────────────────────────────────────────────────────────

export type AssistantSafetyStatus = 'ok' | 'redacted' | 'refused' | 'escalated';
export type AssistantRisk = 'none' | 'minor' | 'self_harm' | 'abuse' | 'pii' | 'evasion';

/** Allowlist cerrada: nunca texto libre del modelo. */
export type AssistantReasonCode =
  | 'no_confirmed_information'
  | 'out_of_scope'
  | 'minor'
  | 'self_harm'
  | 'abuse'
  | 'pii'
  | 'evasion';

export type AssistantSafety = {
  readonly status: AssistantSafetyStatus;
  readonly risk: AssistantRisk;
  readonly reasonCode: AssistantReasonCode | null;
};

/** Única vía por la que puede aparecer un CTA. La UI decide el render. */
export type AssistantSuggestedAction =
  | { readonly kind: 'create_account' }
  | { readonly kind: 'sign_in' }
  | {
      readonly kind: 'open_section';
      readonly section: 'chat' | 'opin' | 'personas' | 'esencias' | 'perfil';
    };

/**
 * Intención cerrada. El clasificador (E1/E2) devuelve uno de estos valores; la
 * política de fuentes decide después si puede responderse.
 */
export type AssistantIntent =
  | 'PRODUCT'
  | 'PRIVACY'
  | 'CHAT'
  | 'PRIVATE_CHAT'
  | 'AVAILABLE_NOW'
  | 'SAFETY'
  | 'REPORTING'
  | 'SUPPORT'
  | 'FEATURE_AVAILABILITY'
  | 'ACCOUNT'
  | 'PROFILE'
  | 'OUT_OF_SCOPE';

export type AssistantTurnLimit = {
  readonly remaining: number;
  readonly limit: number;
  readonly resetAt: string | null;
};

/**
 * Acción de producto decidida por el SERVIDOR a partir de la verdad de producto.
 *
 * Es independiente de `suggestedAction` (que es la forma que la UI ya renderiza):
 * `nextAction` es la decisión, `suggestedAction` su proyección compatible.
 * `OPEN_SECTION` y `HANDOFF_SUPPORT` existen en el tipo pero NO se producen
 * mientras el producto no certifique el destino; un test lo verifica.
 */
export type AssistantNextAction =
  | { readonly kind: 'NONE' }
  | { readonly kind: 'CREATE_ACCOUNT' }
  | { readonly kind: 'OPEN_SECTION'; readonly section: 'chat' | 'opin' | 'personas' | 'esencias' | 'perfil' }
  | { readonly kind: 'HANDOFF_SUPPORT' }
  | { readonly kind: 'STOP_CONVERSION' };

/**
 * Si la respuesta se apoya en conocimiento certificado o es un cierre por falta
 * de fuente. `UNSUPPORTED_KNOWLEDGE` nunca puede acompañar texto afirmativo.
 */
export type AssistantKnowledgeState = 'SUPPORTED' | 'UNSUPPORTED_KNOWLEDGE';

export type AssistantProductTruthVersion = `product-truth-${string}`;


export type AssistantAskSuccess = {
  readonly status: 'success';
  readonly answer: string;
  readonly topic: AssistantTopicId | null;
  readonly kbVersion: AssistantKbVersion;
  readonly rulesetVersion: AssistantRulesetVersion;
  readonly productTruthVersion: AssistantProductTruthVersion;
  readonly knowledgeState: AssistantKnowledgeState;
  readonly safety: AssistantSafety;
  readonly suggestedAction: AssistantSuggestedAction | null;
  readonly nextAction: AssistantNextAction;
  readonly limit: AssistantTurnLimit | null;
  readonly requestId: string;
};

/** Sin capacidad certificada o asistente apagado en el servidor. */
export type AssistantAskUnavailable = {
  readonly status: 'unavailable';
  readonly reason: 'backend_not_ready' | 'assistant_disabled';
  readonly message: string;
  readonly retryable: false;
  readonly requestId: string | null;
};

export type AssistantAskTurnLimit = {
  readonly status: 'turn_limit';
  readonly limit: AssistantTurnLimit;
  readonly suggestedAction: AssistantSuggestedAction | null;
  readonly nextAction: AssistantNextAction;
  readonly message: string;
  readonly requestId: string | null;
};

/**
 * Estado del gap C-1, ya estructurado.
 *
 * NO hay cifra de límite: el sujeto del límite sigue sin decidirse
 * (`D-ASSIST-COOKIE` / IP / cuenta), así que `retryAfterSeconds` es opcional y
 * hoy siempre `null` cuando no hay decisión que lo respalde. El servidor no
 * emite este estado hasta que exista un limitador real.
 */
export type AssistantAskRateLimited = {
  readonly status: 'rate_limited';
  readonly code: 'too_many_requests';
  readonly retryAfterSeconds: number | null;
  readonly message: string;
  readonly nextAction: AssistantNextAction;
  readonly requestId: string | null;
};

export type AssistantAskValidationError = {
  readonly status: 'validation_error';
  readonly code: 'invalid_input' | 'too_large';
  readonly field: 'question' | 'history' | null;
  readonly message: string;
  readonly retryable: false;
  readonly requestId: string | null;
};

/** Rechazo de seguridad: devuelve texto de cierre, no una explicación. */
export type AssistantAskSafetyRefusal = {
  readonly status: 'safety_refusal';
  readonly answer: string;
  /** Ancla de la respuesta: ningún texto de cierre puede quedar huérfano. */
  readonly topic: AssistantTopicId;
  readonly kbVersion: AssistantKbVersion;
  readonly productTruthVersion: AssistantProductTruthVersion;
  readonly safety: AssistantSafety;
  readonly nextAction: AssistantNextAction;
  readonly requestId: string;
};

export type AssistantAskFailure = {
  readonly status: 'failure';
  readonly code: 'provider_unavailable' | 'timeout' | 'internal_error';
  readonly message: string;
  readonly retryable: boolean;
  readonly requestId: string | null;
};

export type AssistantAskResponse =
  | AssistantAskSuccess
  | AssistantAskUnavailable
  | AssistantAskTurnLimit
  | AssistantAskRateLimited
  | AssistantAskValidationError
  | AssistantAskSafetyRefusal
  | AssistantAskFailure;

export type AssistantAskError = Exclude<AssistantAskResponse, { status: 'success' }>;

export function isAssistantSuccess(response: AssistantAskResponse): response is AssistantAskSuccess {
  return response.status === 'success';
}

// ── Reset ────────────────────────────────────────────────────────────────────

/**
 * `client reset != server reset`.
 *
 * "Nueva conversación" descarta el hilo visual y pide un `conversationId`
 * nuevo, pero NO reinicia ningún contador del servidor: el límite se clavea por
 * sesión/IP y sigue vigente. Por eso el reset jamás envía una señal de "reset"
 * y la UI debe aceptar `remaining = 0` inmediatamente después.
 */
export type AssistantResetScope = 'visual_only';
export const ASSISTANT_RESET_SCOPE: AssistantResetScope = 'visual_only';

export function createConversationId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `conv-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
