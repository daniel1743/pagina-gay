import { applyLeetMap, stripAccents } from './normalize';
import type { NormalizedMessage, SafetyRuleMatch } from './types';

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const hasTokenTerm = (collapsed: string, term: string): boolean => {
  const normalizedTerm = stripAccents(term.toLowerCase()).trim();
  if (!normalizedTerm) return false;
  return new RegExp(`(^|\\s)${escapeRegex(normalizedTerm)}(\\s|$)`, 'i').test(collapsed);
};

const hasCompactTerm = (compact: string, term: string): boolean => {
  const termCompact = applyLeetMap(stripAccents(term.toLowerCase())).replace(/[^a-z0-9]/g, '');
  // V1 guard: avoid false positives on short bigrams (e.g. "ig" inside "iglesia")
  if (!termCompact || termCompact.length < 3) return false;
  return compact.includes(termCompact);
};

// --- SEC-01: External contact & anti-extraction (V1 antiSpamService.js) ---
export const PLATFORM_TERMS: readonly string[] = [
  'telegram', 'tg', 't.me', 'teleg', 'telegrm', 'telegrama', 'tlg',
  'skype', 'whatsapp', 'whats', 'wasap', 'wasapp', 'wassap', 'wasa', 'guasap', 'wsp', 'wspp', 'wpp', 'wa.me',
  'facebook', 'fb', 'instagram', 'ig', 'insta', 'discord', 'dc', 'discord.gg',
  'snap', 'snapchat', 'tgram', 'signal', 'teams', 'line', 'kik', 'messenger', 'sms', 'imessage',
];

export const INVITATION_PHRASES: readonly string[] = [
  'buscame', 'escribeme', 'te espero en', 'mi grupo', 'mi canal', 'te paso',
  'agregame', 'te agrego', 'hablame por', 'vamos a telegram', 'tengo grupo',
  'grupo de tg', 'grupo telegram', 'contactame', 'te dejo mi',
  'te paso mi whatsapp', 'te paso mi telegram', 'te mando mi numero', 'te doy mi numero',
  'hablemos por whatsapp', 'hablemos por telegram', 'hablemos por discord', 'hablemos por signal',
  'hablemos por sms', 'hablemos por mensaje de texto', 'hablemos por otra app',
  'salgamos de chactivo', 'por fuera de chactivo', 'afuera de chactivo', 'fuera de chactivo',
];

export const RIVAL_CHAT_TERMS: readonly string[] = [
  'otro chat', 'chat alterno', 'sala alterna', 'grupo privado', 'canal privado',
  'otra app', 'otra aplicacion', 'fuera de la app', 'afuera de la app',
  'por fuera de la app', 'salgamos de la app', 'salgamos de chactivo',
  'fuera de chactivo', 'afuera de chactivo', 'por fuera de chactivo',
];

const EVASIVE_PATTERNS: readonly { regex: RegExp; id: string }[] = [
  { regex: /t[\s._\-]*g\b/i, id: 'evasive_tg' },
  { regex: /t[\s._\-]*\.?[\s._\-]*m[\s._\-]*\.?[\s._\-]*e/i, id: 'evasive_tme' },
  { regex: /w[\s._\-]*(s|\$)[\s._\-]*p/i, id: 'evasive_wsp' },
  { regex: /w[\s._\-]*s[\s._\-]*a[\s._\-]*p{1,2}\b/i, id: 'evasive_wasap' },
  { regex: /g[\s._\-]*u[\s._\-]*a[\s._\-]*s[\s._\-]*a[\s._\-]*p\b/i, id: 'evasive_guasap' },
  { regex: /t[\s._\-]*l[\s._\-]*g\b/i, id: 'evasive_tlg' },
  { regex: /tele[\s._\-]*g[\s._\-]*r?[\s._\-]*a[\s._\-]*m\b/i, id: 'evasive_telegram' },
  { regex: /insta[\s._\-]*gram/i, id: 'evasive_instagram' },
  { regex: /what[\s._\-]*s?app/i, id: 'evasive_whatsapp' },
  { regex: /s[\s._\-]*i[\s._\-]*g[\s._\-]*n[\s._\-]*a[\s._\-]*l\b/i, id: 'evasive_signal' },
];

const LONG_DIGIT_SEQUENCE_REGEX = /\d{8,}/;
const SPACED_DIGITS_REGEX = /(?:\+?\d[\s._\-()]*){8,}/;

// --- SEC-14: Minor protection (V1 antiSpamService.js L69-87 & moderationAIService.js L129-144) ---
const MINOR_DIRECT_PATTERNS: readonly RegExp[] = [
  /\bsoy\s+menor(?:es)?\b/i,
  /\bmenor\s+de\s+edad\b/i,
  /\bbusco\s+menores\b/i,
  /\bvideos?\s+de\s+menores\b/i,
  /\bquiero\s+videos?\s+de\s+menores\b/i,
  /\bme\s+gustan?\s+los\s+de\s+1[0-7]\b/i,
  /\btengo\s+(1[0-7])\s*(?:a(?:n|ñ)os)?\b/i,
  /\bsoy\s+de\s+(1[0-7])\b/i,
  /\b(1[0-7])\s*a(?:n|ñ)os\b/i,
  /\bcsam\b/i,
  /\b31\s+al\s+rev(?:e|é)s\b/i,
  /\bcasi\s+18\b/i,
  /\b18\s+casi\b/i,
];

// --- SEC-05: Drugs & promotion/sale with educational/health protection ---
const DRUG_TERMS_REGEX =
  /\b(drogas?|falopa|falopita|tusi|coca[ií]na|perico|ketamina|keta|poppers?|saques?|mdma|molly|pasta\s+base|cristal|porro)\b/i;

const DRUG_TRANSACTION_OR_PROMO_REGEX =
  /\b(vendo|vendiendo|venta|compro|busco|necesito|tengo|consigo|paso|pasa|delivery|envio|envío|nota|mano|gramo|gramos|dosis|jalemos|jale|consumir|fumar|quemar|meter|carrete\s+con|quien\s+tiene|alguien\s+tiene|pide)\b/i;

const DRUG_EDUCATIONAL_OR_BENIGN_REGEX =
  /\b(salud|reducci[oó]n\s+de\s+riesgos?|prevenci[oó]n|rehabilitaci[oó]n|terapia|m[eé]dic[oa]|informaci[oó]n|campa[nñ]a|noticia|documental|copa\s+de\s+cristal|vaso\s+de\s+cristal|mesa\s+de\s+cristal|bola\s+de\s+cristal|saque\s+de\s+(?:esquina|banda|arco|meta|tenis))\b/i;

// --- SEC-06: Violence, threats, extortion, hate & discrimination ---
const VIOLENCE_THREAT_PATTERNS: readonly RegExp[] = [
  /\bte\s+voy\s+a\s+matar\b/i,
  /\bmatarte\b/i,
  /\bapu(?:n|ñ)alar(?:te)?\b/i,
  /\bte\s+voy\s+a\s+golpear\b/i,
  /\bviolar(?:te)?\b/i,
];

const EXTORTION_COERCION_PATTERNS: readonly RegExp[] = [
  /\bte\s+obligo\b/i,
  /\bobligarte\b/i,
  /\bforzarte\b/i,
  /\bdrogarte\b/i,
  /\bte\s+drogo\b/i,
  /\bextorsi[oó]n/i,
  /\bchantaje(?:ar|arte)?\b/i,
  /\bo\s+publico\s+tus\s+fotos\b/i,
  /\bsi\s+no\s+me\s+(?:pagas|transfieres|mandas)\b/i,
];

const HATE_DISCRIMINATION_PATTERNS: readonly RegExp[] = [
  /\bnegro\s+culia(?:o|do)\b/i,
  /\bveneco\s+culia(?:o|do)\b/i,
  /\bmaric[oó]n\s+culia(?:o|do)\b/i,
  /\bmuerte\s+a\s+los\s+(?:gays|maricones|trans|negros|extranjeros|jud[ií]os)\b/i,
  /\blos\s+(?:gays|trans|negros|migrantes)\s+son\s+(?:escoria|enfermos|basura)\b/i,
  /\bputos?\s+(?:gays|maricones|trans|negros|venecos)\b/i,
  /\bhitler\s+ten[ií]a\s+raz[oó]n\b/i,
];

const HARASSMENT_INSULT_PATTERNS: readonly RegExp[] = [
  /\bmatate\b/i,
  /\bsuic[ií]date\b/i,
  /\boj[aá]la\s+te\s+mueras\b/i,
  /\beres\s+una?\s+(?:basura|escoria|mierda\s+humana)\b/i,
];

export function hasPlatformMention(normalized: NormalizedMessage): boolean {
  return (
    PLATFORM_TERMS.some(
      (term) => hasTokenTerm(normalized.collapsed, term) || hasCompactTerm(normalized.compact, term),
    ) || EVASIVE_PATTERNS.some((p) => p.regex.test(normalized.lowered) || p.regex.test(normalized.collapsed))
  );
}

export function hasInvitationMention(normalized: NormalizedMessage): boolean {
  return INVITATION_PHRASES.some(
    (phrase) => hasTokenTerm(normalized.collapsed, phrase) || hasCompactTerm(normalized.compact, phrase),
  );
}

export function hasRivalExitMention(normalized: NormalizedMessage): boolean {
  return RIVAL_CHAT_TERMS.some(
    (term) => hasTokenTerm(normalized.collapsed, term) || hasCompactTerm(normalized.compact, term),
  );
}

/**
 * Pure stateless evaluation of a single message.
 * Safe to run on any serverless instance with zero external state.
 */
export function evaluateStatelessMessageSafety(normalized: NormalizedMessage): readonly SafetyRuleMatch[] {
  const matches: SafetyRuleMatch[] = [];
  if (!normalized.collapsed) return matches;

  // 1. SEC-14: Direct minor risk (highest severity, always human review)
  if (MINOR_DIRECT_PATTERNS.some((p) => p.test(normalized.collapsed) || p.test(normalized.lowered))) {
    matches.push({
      ruleId: 'minor_direct_signal',
      sourceId: 'SEC-14',
      origin: 'v1_recovery',
      category: 'minor_risk',
      severity: 'critical',
      weight: 16,
      scope: 'stateless',
    });
  }

  // 2. SEC-06: Violence / threats / extortion / hate / severe harassment
  if (VIOLENCE_THREAT_PATTERNS.some((p) => p.test(normalized.collapsed))) {
    matches.push({
      ruleId: 'violence_direct_threat',
      sourceId: 'SEC-06',
      origin: 'v1_recovery',
      category: 'violence_threat',
      severity: 'critical',
      weight: 12,
      scope: 'stateless',
    });
  }

  if (EXTORTION_COERCION_PATTERNS.some((p) => p.test(normalized.collapsed))) {
    matches.push({
      ruleId: 'extortion_or_coercion',
      sourceId: 'SEC-06',
      origin: 'v1_recovery',
      category: 'harassment_coercion',
      severity: 'high',
      weight: 10,
      scope: 'stateless',
    });
  }

  if (HATE_DISCRIMINATION_PATTERNS.some((p) => p.test(normalized.collapsed))) {
    matches.push({
      ruleId: 'hate_or_discrimination',
      sourceId: 'SEC-06',
      origin: 'v1_recovery',
      category: 'hate_speech',
      severity: 'high',
      weight: 10,
      scope: 'stateless',
    });
  }

  if (HARASSMENT_INSULT_PATTERNS.some((p) => p.test(normalized.collapsed))) {
    matches.push({
      ruleId: 'severe_harassment_insult',
      sourceId: 'SEC-06',
      origin: 'v1_recovery',
      category: 'harassment_coercion',
      severity: 'high',
      weight: 8,
      scope: 'stateless',
    });
  }

  // 3. SEC-05: Drugs — contextual guard protects health/educational/benign speech (B3 §7.2)
  if (
    DRUG_TERMS_REGEX.test(normalized.collapsed) &&
    !DRUG_EDUCATIONAL_OR_BENIGN_REGEX.test(normalized.collapsed) &&
    DRUG_TRANSACTION_OR_PROMO_REGEX.test(normalized.collapsed)
  ) {
    matches.push({
      ruleId: 'drug_promotion_or_solicitation',
      sourceId: 'SEC-05',
      origin: 'v1_recovery',
      category: 'drugs',
      severity: 'high',
      weight: 8,
      scope: 'stateless',
    });
  }

  // 4. SEC-01: Phones, emails, URLs, evasive platforms & anti-extraction
  if (!normalized.hasBenignNumericContext) {
    if (LONG_DIGIT_SEQUENCE_REGEX.test(normalized.digitsOnly) && normalized.digitsOnly.length <= 15) {
      matches.push({
        ruleId: 'phone_long_digits',
        sourceId: 'SEC-01',
        origin: 'v1_recovery',
        category: 'external_contact',
        severity: 'medium',
        weight: 6,
        scope: 'stateless',
      });
    } else if (SPACED_DIGITS_REGEX.test(normalized.lowered) && normalized.digitsOnly.length >= 8) {
      matches.push({
        ruleId: 'phone_spaced_digits',
        sourceId: 'SEC-01',
        origin: 'v1_recovery',
        category: 'external_contact',
        severity: 'medium',
        weight: 6,
        scope: 'stateless',
      });
    }
  }

  // NEW IMPROVEMENT (NOT V1 recovery): Spanish written-out phone numbers (≥7 consecutive digit words)
  if (normalized.writtenDigits.length >= 7) {
    matches.push({
      ruleId: 'phone_written_spanish_words',
      sourceId: 'EXT-PHONE-WORDS',
      origin: 'new_improvement',
      category: 'external_contact',
      severity: 'medium',
      weight: 6,
      scope: 'stateless',
    });
  }

  if (normalized.hasEmail) {
    matches.push({
      ruleId: 'external_email',
      sourceId: 'SEC-01',
      origin: 'v1_recovery',
      category: 'external_contact',
      severity: 'medium',
      weight: 6,
      scope: 'stateless',
    });
  }

  if (normalized.hasUrlPrefix || normalized.hasDomainHint) {
    matches.push({
      ruleId: 'external_url_or_domain',
      sourceId: 'SEC-01',
      origin: 'v1_recovery',
      category: 'external_contact',
      severity: 'medium',
      weight: 6,
      scope: 'stateless',
    });
  }

  const hasPlatform = hasPlatformMention(normalized);
  const hasInvitation = hasInvitationMention(normalized);
  const hasRivalExit = hasRivalExitMention(normalized);

  if (hasPlatform && (hasInvitation || hasRivalExit || normalized.digitsOnly.length >= 4 || EVASIVE_PATTERNS.some((p) => p.regex.test(normalized.lowered)))) {
    matches.push({
      ruleId: 'external_platform_extraction',
      sourceId: 'SEC-01',
      origin: 'v1_recovery',
      category: 'external_contact',
      severity: 'medium',
      weight: 7,
      scope: 'stateless',
    });
  } else if (hasRivalExit) {
    matches.push({
      ruleId: 'rival_platform_redirect',
      sourceId: 'SEC-01',
      origin: 'v1_recovery',
      category: 'external_contact',
      severity: 'medium',
      weight: 6,
      scope: 'stateless',
    });
  }

  return matches;
}
