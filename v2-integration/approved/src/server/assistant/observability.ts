/**
 * OBSERVABILIDAD DEL ENDPOINT — catálogo cerrado.
 *
 * Ver `ASSISTANT_OBSERVABILITY_PRIVACY_SPEC_R1.md`. El evento se construye por
 * una función que sólo acepta campos de una allowlist: no se puede "añadir por
 * descuido" el contenido de una pregunta, una cabecera o un token.
 *
 * Lo que NUNCA sale por aquí: contenido completo de pregunta o respuesta,
 * secretos, tokens, cookies, contraseñas, IP cruda ni correos.
 */

export const ASSISTANT_LOG_EVENTS = Object.freeze([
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

export type AssistantLogEvent = (typeof ASSISTANT_LOG_EVENTS)[number];

/** Campos permitidos en un evento. Todos escalares y sin contenido de usuario. */
export type AssistantLogFields = Readonly<{
  readonly requestId: string | null;
  readonly status?: string;
  readonly httpStatus?: number;
  readonly durationMs?: number;
  readonly kbVersion?: string;
  readonly rulesetVersion?: string;
  readonly apiVersion?: string;
  readonly errorClass?: string;
  readonly providerClass?: string;
  readonly reason?: string;
  readonly field?: string | null;
  readonly code?: string;
  readonly historyLength?: number;
  readonly questionLength?: number;
  readonly providerLatencyMs?: number;
  readonly finishReason?: string;
  readonly outputAccepted?: boolean;
}>;

export type AssistantLogRecord = Readonly<{
  readonly event: AssistantLogEvent;
  readonly ts: string;
}> & AssistantLogFields;

export type AssistantLogger = (record: AssistantLogRecord) => void;

export function createAssistantLogRecord(
  event: AssistantLogEvent,
  fields: AssistantLogFields,
  now: () => Date = () => new Date(),
): AssistantLogRecord {
  // Construcción explícita campo a campo: la allowlist es el tipo, no un filtro
  // que pueda olvidarse. Un campo no declarado no llega al registro.
  return Object.freeze({
    event,
    ts: now().toISOString(),
    requestId: fields.requestId,
    ...(fields.status !== undefined ? { status: fields.status } : {}),
    ...(fields.httpStatus !== undefined ? { httpStatus: fields.httpStatus } : {}),
    ...(fields.durationMs !== undefined ? { durationMs: fields.durationMs } : {}),
    ...(fields.kbVersion !== undefined ? { kbVersion: fields.kbVersion } : {}),
    ...(fields.rulesetVersion !== undefined ? { rulesetVersion: fields.rulesetVersion } : {}),
    ...(fields.apiVersion !== undefined ? { apiVersion: fields.apiVersion } : {}),
    ...(fields.errorClass !== undefined ? { errorClass: fields.errorClass } : {}),
    ...(fields.providerClass !== undefined ? { providerClass: fields.providerClass } : {}),
    ...(fields.reason !== undefined ? { reason: fields.reason } : {}),
    ...(fields.field !== undefined ? { field: fields.field } : {}),
    ...(fields.code !== undefined ? { code: fields.code } : {}),
    ...(fields.historyLength !== undefined ? { historyLength: fields.historyLength } : {}),
    ...(fields.questionLength !== undefined ? { questionLength: fields.questionLength } : {}),
    ...(fields.providerLatencyMs !== undefined ? { providerLatencyMs: fields.providerLatencyMs } : {}),
    ...(fields.finishReason !== undefined ? { finishReason: fields.finishReason } : {}),
    ...(fields.outputAccepted !== undefined ? { outputAccepted: fields.outputAccepted } : {}),
  });
}

/**
 * Sink de producción: una línea JSON por evento en el log del servidor.
 * Si algo falla al serializar, se descarta el evento: la observabilidad nunca
 * puede tumbar una petición.
 */
export function createConsoleAssistantLogger(
  sink: Pick<Console, 'info'> = console,
): AssistantLogger {
  return (record) => {
    try {
      sink.info(JSON.stringify(record));
    } catch {
      // Silencio deliberado: un fallo de logging no es un fallo del endpoint.
    }
  };
}

export const NOOP_ASSISTANT_LOGGER: AssistantLogger = () => {};
