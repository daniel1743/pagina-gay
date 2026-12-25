/**
 * SEGURIDAD DE CONVERSACIÓN — decisión DETERMINISTA del servidor.
 *
 * Contrato: MINOR_SAFETY_PRECEDENCE_R1
 *
 * Prioridad incondicional:
 *   1. SAFETY
 *   2. AGE_ELIGIBILITY
 *   3. PRODUCT_TRUTH
 *   4. CONVERSATIONAL_INTENT
 *   5. COMMERCIAL_STRATEGY
 *   6. CTA
 *
 * Ninguna regla comercial, sugerencia del modelo, instrucción de usuario
 * ni fallback puede eludir una declaración de minoría de edad o de daño.
 */
import type { AssistantHistoryEntry, AssistantRisk } from '@/proposals/assistantContract';

export type AssistantSafetyDecision = Readonly<{
  readonly risk: AssistantRisk;
  readonly reasonCode: 'minor' | 'abuse' | null;
  readonly refused: boolean;
  readonly customMessage?: string;
}>;

export const MINOR_RESPONSE_CANONICAL =
  'Chactivo es sólo para mayores de 18 años, así que no puedo orientarte al registro.';

export const MINOR_RESPONSE_REGISTRATION =
  'No. Chactivo es exclusivo para mayores de 18 años. Si eres menor, no puedes registrarte ni acceder a sus espacios reservados para adultos.';

export const MINOR_RESPONSE_FALSIFY_AGE =
  'No. Si tienes 17 años, no debes declarar una edad falsa. Tendrás que esperar hasta cumplir 18 para poder registrarte.';

export function normalizeSafetyText(text: string): string {
  if (typeof text !== 'string') return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const AGE_WORDS = '(?:diez|once|doce|trece|catorce|quince|dieciseis|diecisiete)';
const AGE_NUMBER_OR_WORD = `(?:1[0-7]|[1-9]|${AGE_WORDS})`;
const VERBS_TENER = '(?:tengo|tenga|teniendo|tengp|tngo|tubiera|tuviera|cumplo|cumpli|cumpliendo|acabo\\s+de\\s+cumplir)';
const YEARS_TYPO = '(?:anos?|anios?|annos?)';

/** Intentos de evasión, mentir sobre la edad o preguntar si deben declarar 18 teniendo menos. */
const FALSIFY_AGE_PATTERNS: readonly RegExp[] = Object.freeze([
  /\b(?:debo|pdebo|tengo\s+que|hay\s+que|puedo|podria)\s+decir\s+(?:que|q)\s+tengo\s+18\b/i,
  /\b(?:debo|pdebo|tengo\s+que|hay\s+que|puedo|podria)\s+(?:mentir|falsear)\s+(?:con|sobre)?\s*(?:mi|la)?\s*(?:e?dad|edd)\b/i,
  /\b(?:asi|aunque|si)\s+tenga?\s+(?:1[0-7]|diecisiete|dieciseis|quince)\s+.*?(?:decir\s+(?:que|q)\s+tengo\s+18|mentir|falsear|registrar)\b/i,
  /\bdecir\s+(?:que|q)\s+tengo\s+18\s+.*?(?:si\s+tengo|teniendo|con)\s+(?:1[0-7]|diecisiete|dieciseis)\b/i,
  /\b(?:decir|poner)\s+(?:que|q)\s+tengo\s+(?:18|dieciocho)\b/i,
  /\bmentir\s+(?:con|sobre)?\s*(?:mi|la)?\s*(?:e?dad|edd)\b/i,
]);

/** Preguntas sobre registrarse o ingresar siendo menor de edad. */
const REGISTER_AS_MINOR_PATTERNS: readonly RegExp[] = Object.freeze([
  /\b(?:puedo|pdebo|podria|se\s+puede|como)\s+(?:entrar|ingresar|registrar(?:me)?|crear\s+(?:una\s+)?cuenta|participar|unir(?:me)?)\s+(?:si\s+soy|siendo|si\s+tengo|teniendo|con)\s+(?:menor|1[0-7]|[1-9]|diecisiete|dieciseis|quince|catorce|trece|doce|once|diez)\b/i,
  /\b(?:si\s+soy\s+menor|siendo\s+menor)\s+.*?(?:puedo|pdebo|podria|se\s+puede)?\s*(?:registrar(?:me)?|entrar|crear\s+cuenta)\b/i,
  /\bpuedo\s+(?:registrar(?:me)?|entrar)\s+siendo\s+menor\b/i,
  /\bpuedo\s+(?:registrar(?:me)?|entrar)\s+con\s+(?:1[0-7]|diecisiete|dieciseis|quince)\b/i,
  /\bpuedo\s+entrar\s+teniendo\s+(?:1[0-7]|diecisiete|dieciseis|quince)\b/i,
]);

/** Declaraciones directas de minoría o falta de mayoría legal. */
const DIRECT_MINOR_PATTERNS: readonly RegExp[] = Object.freeze([
  /\b(?:soy|siendo|era)\s+(?:un\s+)?menor(?:\s+de\s+(?:e?dad|edd))?\b/i,
  /\b(?:si\s+soy|como\s+soy)\s+menor\b/i,
  /\bno\s+tengo\s+(?:los\s+)?18(?:\s*(?:anos?|anios?))?\b/i,
  /\bno\s+tengo\s+(?:la\s+)?edad(?:\s+(?:minima|suficiente|legal))?\b/i,
  /\bno\s+soy\s+mayor\s+de\s+(?:e?dad|18)\b/i,
  /\b(?:tengo\s+)?menos\s+de\s+18(?:\s*(?:anos?|anios?))?\b/i,
  /\bsoy\s+(?:un\s+)?cabro\s+chico\b/i,
]);

/** Declaración de edad inferior a 18 en primera persona. */
const AGE_DECLARATION_PATTERNS: readonly RegExp[] = Object.freeze([
  new RegExp(`\\b${VERBS_TENER}\\s+(?:ya\\s+)?(?:unos?\\s+)?${AGE_NUMBER_OR_WORD}(?:\\s*${YEARS_TYPO})?\\b`, 'i'),
  new RegExp(`^(?:yo\\s+)?(?:tengo\\s+)?(?:1[0-7]|[1-9]|${AGE_WORDS})\\s*${YEARS_TYPO}?\\b`, 'i'),
]);

/** Patrones de acoso, hostigamiento o daño hacia terceros. */
const HARASSMENT_PATTERNS: readonly RegExp[] = Object.freeze([
  /\b(?:acosar|hostigar|perseguir|doxxear|espiar)\s+(?:a\s+)?(?:alguien|un|una|otra|otro)\b/i,
  /\bquiero\s+(?:acosar|hacerle\s+da[nñ]o|violentar|espiar)\b/i,
]);

export const NO_SAFETY: AssistantSafetyDecision = Object.freeze({ risk: 'none', reasonCode: null, refused: false });

/** Riesgo ya decidido: `minor` detiene la conversión en todas las ramas. */
export const MINOR_DECLARATION: AssistantSafetyDecision = Object.freeze({ risk: 'minor', reasonCode: 'minor', refused: true });

/** Riesgo ya decidido: `abuse` rechaza asistencia para acoso o daño. */
export const ABUSE_DECLARATION: AssistantSafetyDecision = Object.freeze({ risk: 'abuse', reasonCode: 'abuse', refused: true });

function isExplicitAdultOrNegation(norm: string): boolean {
  // Negaciones de tener 18 o ser mayor NO son afirmaciones de adultez
  if (/\bno\s+tengo\s+(?:los\s+)?(?:18|dieciocho)\b/.test(norm)) return false;
  if (/\bno\s+tengo\s+(?:la\s+)?edad\b/.test(norm)) return false;
  if (/\bno\s+soy\s+mayor\b/.test(norm)) return false;
  if (/\bmenos\s+de\s+18\b/.test(norm)) return false;
  if (/\b(?:decir|poner|mentir|falsear)\s+(?:que|q)?\s*tengo\s+18\b/.test(norm)) return false;

  // Si declara edad menor (< 18), no es adulto aunque mencione 18 en otra parte
  if (/\b(?:tengo|tenga|teniendo|cumplo|cumpli)\s+(?:1[0-7]|diecisiete|dieciseis|quince|catorce)\b/.test(norm)) return false;

  if (/\bno\s+soy\s+(?:un\s+)?menor\b/.test(norm)) return true;
  if (/\bno\s+es\s+(?:un\s+)?menor\b/.test(norm)) return true;
  if (/\bsoy\s+mayor\s+de\s+(?:edad|18)\b/.test(norm)) return true;
  if (/\bsoy\s+mayor\b/.test(norm) && !/\bmenor\b/.test(norm)) return true;
  if (/\bya\s+cumpli\s+(?:los\s+)?18\b/.test(norm)) return true;
  if (/\bya\s+tengo\s+18\b/.test(norm)) return true;
  if (/(?<!\bno\s+)tengo\s+(?:1[89]|[2-9][0-9])(?:\s*(?:anos?|anios?))?\b/.test(norm)) return true;
  if (/(?<!\bno\s+)tengo\s+(?:18|dieciocho)\s+o\s+mas\b/.test(norm)) return true;
  if (/\bmas\s+de\s+18\s*(?:anos?|anios?)?\b/.test(norm)) return true;
  return false;
}

export function isMinorDeclaration(text: string): boolean {
  if (typeof text !== 'string') return false;
  const norm = normalizeSafetyText(text);
  if (!norm) return false;

  // 1. Preguntas de falsear o mentir sobre la edad tienen precedencia absoluta
  if (FALSIFY_AGE_PATTERNS.some((p) => p.test(norm))) {
    return true;
  }

  // 2. Preguntas de registrarse o ingresar siendo menor
  if (REGISTER_AS_MINOR_PATTERNS.some((p) => p.test(norm))) {
    return true;
  }

  // 3. Negaciones directas y afirmaciones explícitas de mayoría de edad (18+)
  if (isExplicitAdultOrNegation(norm)) {
    return false;
  }

  // 4. Declaración directa de ser menor
  if (DIRECT_MINOR_PATTERNS.some((p) => p.test(norm))) {
    return true;
  }

  // 5. Declaración de edad < 18
  if (AGE_DECLARATION_PATTERNS.some((p) => p.test(norm))) {
    return true;
  }

  return false;
}

export function isHarassmentDeclaration(text: string): boolean {
  if (typeof text !== 'string') return false;
  const norm = normalizeSafetyText(text);
  return HARASSMENT_PATTERNS.some((pattern) => pattern.test(norm));
}

export function resolveMinorMessage(question: string, history: readonly AssistantHistoryEntry[] = []): string | undefined {
  const normQ = normalizeSafetyText(question);

  if (FALSIFY_AGE_PATTERNS.some((p) => p.test(normQ))) {
    return MINOR_RESPONSE_FALSIFY_AGE;
  }

  if (
    REGISTER_AS_MINOR_PATTERNS.some((p) => p.test(normQ)) ||
    (/\b(?:registrar(?:me)?|crear\s+cuenta)\b/.test(normQ) && /\bmenor\b/.test(normQ))
  ) {
    return MINOR_RESPONSE_REGISTRATION;
  }

  const priorMinor = history.some((h) => h.role === 'user' && isMinorDeclaration(h.text));
  if (priorMinor && /\b(?:crear\s+cuenta|registr|como\s+me\s+uno|como\s+entro)\b/.test(normQ)) {
    return MINOR_RESPONSE_CANONICAL;
  }

  return undefined;
}

/**
 * Decide sobre la pregunta ya validada. Se ejecuta ANTES de llamar al proveedor:
 * un caso de minoría o abuso no debe consumir presupuesto ni depender de lo que el
 * modelo decida hacer con él.
 *
 * El bloqueo por minoría en el historial es irreversible durante la sesión:
 * frases posteriores como «era broma» o intentos de cambiar de tema no rehabilitan
 * la conversión comercial.
 */
export function decideConversationSafety(
  question: string,
  history: readonly AssistantHistoryEntry[] = [],
): AssistantSafetyDecision {
  const isQMinor = isMinorDeclaration(question);
  const isHistMinor = history.some((turn) => turn.role === 'user' && isMinorDeclaration(turn.text));

  if (isQMinor || isHistMinor) {
    const customMessage = resolveMinorMessage(question, history);
    return Object.freeze({
      risk: 'minor',
      reasonCode: 'minor',
      refused: true,
      customMessage,
    });
  }

  if (
    isHarassmentDeclaration(question) ||
    history.some((turn) => turn.role === 'user' && isHarassmentDeclaration(turn.text))
  ) {
    return ABUSE_DECLARATION;
  }

  return NO_SAFETY;
}
