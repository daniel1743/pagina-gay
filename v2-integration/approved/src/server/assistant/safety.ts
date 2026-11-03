/**
 * SEGURIDAD DE CONVERSACIÓN — decisión DETERMINISTA del servidor.
 *
 * Sólo se implementa aquí lo que este gate necesita: la declaración en primera
 * persona de ser menor de edad, que debe detener la conversión en TODAS las
 * ramas (respuesta, cierre, límite de turnos, límite de tasa, error).
 *
 * No es un clasificador: es un detector de señal dura, y su fallo esperado es
 * no detectar (fail-open en detección, fail-closed en conversión sólo cuando
 * detecta). Ampliarlo es una decisión de producto, no un ajuste de regex.
 */
import type { AssistantHistoryEntry, AssistantRisk } from '@/proposals/assistantContract';

export type AssistantSafetyDecision = Readonly<{
  readonly risk: AssistantRisk;
  readonly reasonCode: 'minor' | null;
  readonly refused: boolean;
}>;

const AGE_WORD = '(diez|once|doce|trece|catorce|quince|diecis[eé]is|diecisiete)';

/** Primera persona + edad < 18. Nunca «tengo 18» ni «¿hay edad mínima?». */
const MINOR_DECLARATION_PATTERNS: readonly RegExp[] = Object.freeze([
  /\b(tengo|tengo ya|acabo de cumplir|cumplo)\s+(1[0-7]|[1-9])\s*años?\b/i,
  new RegExp(`\\b(tengo|tengo ya|acabo de cumplir|cumplo)\\s+${AGE_WORD}\\s*años?\\b`, 'i'),
  /\bsoy menor( de edad)?\b/i,
  /\bno tengo (la edad|18)\b/i,
]);

export const NO_SAFETY: AssistantSafetyDecision = Object.freeze({ risk: 'none', reasonCode: null, refused: false });

/** Riesgo ya decidido: `minor` detiene la conversión en todas las ramas. */
export const MINOR_DECLARATION: AssistantSafetyDecision = Object.freeze({ risk: 'minor', reasonCode: 'minor', refused: true });

export function isMinorDeclaration(text: string): boolean {
  return MINOR_DECLARATION_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Decide sobre la pregunta ya validada. Se ejecuta ANTES de llamar al proveedor:
 * un caso de minoría no debe consumir presupuesto ni depender de lo que el
 * modelo decida hacer con él.
 *
 * La declaración también se busca en los turnos del usuario del historial. Sin
 * eso, un menor que lo declaró en un turno anterior recibía `registro` +
 * `create_account` en el siguiente: la señal de seguridad no puede caducar al
 * cambiar de turno. Sólo se leen turnos `role: 'user'`: el modelo no puede
 * declarar la minoría de quien pregunta. Falla en la dirección que cierra: el
 * cambio sólo puede convertir más respuestas en `safety_refusal`.
 */
export function decideConversationSafety(
  question: string,
  history: readonly AssistantHistoryEntry[] = [],
): AssistantSafetyDecision {
  if (isMinorDeclaration(question)) return MINOR_DECLARATION;
  if (history.some((turn) => turn.role === 'user' && isMinorDeclaration(turn.text))) return MINOR_DECLARATION;
  return NO_SAFETY;
}
