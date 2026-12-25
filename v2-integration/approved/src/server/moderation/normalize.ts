import type { NormalizedMessage } from './types';

const DOMAIN_HINT_REGEX =
  /\b[a-z0-9-]{2,}\.(com|net|org|me|gg|io|ru|app|xyz|cl|es|co|ar|mx)\b/i;
const URL_REGEX = /(https?:\/\/|www\.)\S+/i;
const EMAIL_REGEX = /[a-z0-9._%+-]+\s*@\s*[a-z0-9.-]+\s*\.\s*[a-z]{2,}/i;

/**
 * Benign numeric expressions (body measurements, times, dates, ages in adult
 * context, percentages) recovered from V1 `antiSpamService.js` (L247, L375–385)
 * to prevent false positives on normal adult conversations.
 */
const BENIGN_NUMERIC_CONTEXT_REGEX =
  /\b(?:cm|kg|kilos?|metros?|mts?|m|hrs?|horas?|hora|min|mins|minutos?|años?|anos?|edad|x|por\s+ciento|%|capitulo|episodio|pesos|clp|lucas)\b/i;

/**
 * NEW IMPROVEMENT (`EXT-PHONE-WORDS`, NOT recovered from V1):
 * Maps standalone Spanish number words (0–9) so sequences like
 * "nueve ocho siete seis cinco cuatro tres" can be detected deterministically.
 */
const SPANISH_DIGIT_WORDS: Readonly<Record<string, string>> = {
  cero: '0',
  uno: '1',
  una: '1',
  dos: '2',
  tres: '3',
  cuatro: '4',
  cinco: '5',
  seis: '6',
  siete: '7',
  ocho: '8',
  nueve: '9',
};

export function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** V1 `antiSpamService.js` L314–325 leetspeak normalization. */
export function applyLeetMap(value: string): string {
  return value
    .replace(/@/g, 'a')
    .replace(/\$/g, 's')
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/8/g, 'b');
}

/**
 * Extracts the longest consecutive run of Spanish digit words (allowing light
 * filler connectors like "y" or punctuation separators) — e.g.
 * "mi fono es nueve, ocho, siete, seis, cinco, cuatro, tres, dos".
 */
export function extractWrittenSpanishDigits(collapsedLower: string): string {
  const tokens = collapsedLower.replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  let longest = '';
  let current = '';

  for (const token of tokens) {
    const mapped = SPANISH_DIGIT_WORDS[token];
    if (mapped !== undefined) {
      current += mapped;
      if (current.length > longest.length) longest = current;
    } else if (/^\d$/.test(token)) {
      current += token;
      if (current.length > longest.length) longest = current;
    } else if (token === 'y' || token === 'guion' || token === 'mas') {
      // Allow minimal separator words inside a dictated phone number
      continue;
    } else {
      current = '';
    }
  }
  return longest;
}

export function isBenignNumericText(collapsed: string): boolean {
  if (!collapsed) return false;
  return (
    BENIGN_NUMERIC_CONTEXT_REGEX.test(collapsed) ||
    /^\d{1,2}:\d{2}$/.test(collapsed) ||
    /\b\d{1,2}:\d{2}\b/.test(collapsed) ||
    /^\d{1,2}\/\d{1,2}(?:\/\d{2,4})?$/.test(collapsed) ||
    /\b\d{1,2}\s*(?:am|pm)\b/i.test(collapsed)
  );
}

/** Normalizes a message identically to V1 `normalizeModerationText` + `EXT-PHONE-WORDS`. */
export function normalizeModerationText(rawMessage: string): NormalizedMessage {
  const raw = String(rawMessage ?? '');
  const lowered = stripAccents(raw.toLowerCase());
  const separatorNormalized = lowered.replace(/[|\\/:;,[\](){}<>]+/g, ' ');
  const collapsed = separatorNormalized.replace(/\s+/g, ' ').trim();
  const leetComparable = applyLeetMap(collapsed);
  const compact = leetComparable.replace(/[^a-z0-9]/g, '');
  const digitsOnly = raw.replace(/\D/g, '');
  const alphaOnly = collapsed.replace(/[^a-z]/g, '');
  const writtenDigits = extractWrittenSpanishDigits(collapsed);

  return {
    rawLength: raw.length,
    lowered,
    collapsed,
    compact,
    digitsOnly,
    alphaOnly,
    writtenDigits,
    hasUrlPrefix: URL_REGEX.test(lowered),
    hasDomainHint: DOMAIN_HINT_REGEX.test(lowered),
    hasEmail: EMAIL_REGEX.test(lowered),
    hasBenignNumericContext: isBenignNumericText(collapsed),
  };
}

/** Normalized text for duplicate/similarity comparison (V1 `spamDetectionService.js` L26–35). */
export function normalizeForSimilarity(rawMessage: string): string {
  return stripAccents(String(rawMessage ?? '').toLowerCase())
    .replace(/[.,!?;:()'"«»¿¡]/g, '')
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}
