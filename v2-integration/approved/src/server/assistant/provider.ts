/**
 * FRONTERA NEUTRAL CON EL PROVEEDOR DE IA — `assistant-provider-neutral-v1`.
 *
 * Ver `ASSISTANT_PROVIDER_ADAPTER_NEUTRAL_SPEC_R1.md`. Este módulo es la ÚNICA
 * superficie que el endpoint conoce del proveedor: no importa SDKs, no construye
 * URLs, no lee claves y no expone tipos del proveedor hacia el contrato.
 *
 * Estado de hoy: no hay proveedor. La implementación cableada es
 * `createUnconfiguredProvider()`, que responde `not_configured` sin red. La
 * sustitución por un adaptador real es un cambio de composición, no de este
 * archivo ni del contrato.
 */
import type { AssistantHistoryEntry } from '@/proposals/assistantContract';

/** Clases de error normalizadas. Ninguna transporta texto del proveedor. */
export type AssistantProviderErrorClass =
  | 'timeout'
  | 'auth_config'
  | 'quota'
  | 'provider_unavailable'
  | 'malformed_response'
  | 'safety_block'
  | 'not_configured'
  | 'unknown_failure';

export type AssistantFinishReason = 'stop' | 'length' | 'content_filter' | 'refused' | 'unknown';

/**
 * Entrada normalizada. Nunca contiene: secretos, identificadores de usuario,
 * IP, token de sesión, `conversationId` ni la clave del límite.
 */
export type AssistantProviderInput = Readonly<{
  readonly systemMaterial: Readonly<{
    readonly rulebookVersion: string;
    /** El endpoint no redacta instrucciones: entrega política como dato. */
    readonly policy: 'kb_grounded';
  }>;
  readonly kbExcerpts: readonly Readonly<{ readonly id: string; readonly answer: string }>[];
  readonly question: string;
  readonly history: readonly AssistantHistoryEntry[];
  readonly locale: 'es';
  readonly requestId: string;
  readonly timeoutMs: number;
  readonly signal: AbortSignal;
}>;

export type AssistantProviderOutput = Readonly<{
  /** Texto candidato. NO es la respuesta: pasa por validación de anclaje. */
  readonly text: string;
  readonly finishReason: AssistantFinishReason;
  readonly latencyMs: number;
  /** Sólo soporte; nunca se propaga al cliente. */
  readonly providerRequestId: string | null;
  /** Clase lógica, nunca el nombre comercial del modelo. */
  readonly modelClass: string;
  readonly usage: Readonly<{
    readonly inputTokens: number;
    readonly outputTokens: number;
    readonly totalTokens: number;
  }> | null;
  readonly safetyFlag: Readonly<{ readonly flagged: boolean; readonly category: string | null }> | null;
}>;

export type AssistantProviderSuccess = Readonly<{ readonly ok: true; readonly output: AssistantProviderOutput }>;

export type AssistantProviderFailure = Readonly<{
  readonly ok: false;
  readonly errorClass: AssistantProviderErrorClass;
  readonly latencyMs: number;
}>;

export type AssistantProviderResponse = AssistantProviderSuccess | AssistantProviderFailure;

export interface AssistantProvider {
  /** Etiqueta neutra de composición (`unconfigured`, `primary`, …). */
  readonly id: string;
  /** Si es `false`, el endpoint ni siquiera invoca `ask`. */
  isConfigured(): boolean;
  ask(input: AssistantProviderInput): Promise<AssistantProviderResponse>;
}

export const PROVIDER_NOT_CONFIGURED_ID = 'unconfigured' as const;

/**
 * Proveedor ausente. No hace red, no lee entorno y no puede responder con
 * contenido: `ask` devuelve `not_configured` para que un fallo de composición
 * nunca se convierta en una respuesta plausible.
 */
export function createUnconfiguredProvider(): AssistantProvider {
  return {
    id: PROVIDER_NOT_CONFIGURED_ID,
    isConfigured: () => false,
    ask: () => Promise.resolve({ ok: false, errorClass: 'not_configured', latencyMs: 0 }),
  };
}
