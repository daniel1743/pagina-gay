import { evaluateContextualMessageSafety } from './contextual';
import { normalizeModerationText } from './normalize';
import { evaluateStatelessMessageSafety } from './stateless';
import type {
  SafetyCategory,
  SafetyDecision,
  SafetyEvaluationInput,
  SafetyEvaluationResult,
  SafetyRuleMatch,
  SafetySeverity,
} from './types';

export * from './types';
export { normalizeModerationText, normalizeForSimilarity, extractWrittenSpanishDigits } from './normalize';
export { evaluateStatelessMessageSafety } from './stateless';
export { evaluateContextualMessageSafety, CONTEXT_WINDOW_CONFIG } from './contextual';

const SEVERITY_RANK: Readonly<Record<SafetySeverity, number>> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

const BLOCK_SCORE_THRESHOLD = 6;

const CATEGORY_WARNINGS: Readonly<Record<SafetyCategory, string>> = {
  minor_risk:
    'Este mensaje no puede publicarse. Chactivo es exclusivo para mayores de 18 años y protegemos estrictamente a menores.',
  violence_threat:
    'Este mensaje no puede publicarse porque contiene amenazas o lenguaje violento contrario a las normas de la comunidad.',
  hate_speech:
    'Este mensaje no puede publicarse porque contiene lenguaje de odio o discriminación.',
  harassment_coercion:
    'Este mensaje no puede publicarse porque contiene acoso, coerción o extorsión.',
  drugs:
    'Este mensaje no puede publicarse porque promueve, ofrece o solicita sustancias ilegales.',
  external_contact:
    'Por seguridad, no se permite compartir teléfonos, correos, enlaces ni invitar a plataformas externas en la sala pública.',
  spam:
    'Estás enviando mensajes repetitivos o demasiado rápido. Espera unos segundos antes de volver a escribir.',
};

function pickHighestSeverity(matches: readonly SafetyRuleMatch[]): SafetySeverity | null {
  let highest: SafetySeverity | null = null;
  for (const m of matches) {
    if (!highest || SEVERITY_RANK[m.severity] > SEVERITY_RANK[highest]) {
      highest = m.severity;
    }
  }
  return highest;
}

function pickPrimaryCategory(matches: readonly SafetyRuleMatch[]): SafetyCategory | null {
  if (matches.length === 0) return null;
  const sorted = [...matches].sort((a, b) => {
    const sevDiff = SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity];
    return sevDiff !== 0 ? sevDiff : b.weight - a.weight;
  });
  return sorted[0]!.category;
}

/**
 * Unified pure message safety evaluator (`CHACTIVO_SECURITY_RECOVERY_IMPLEMENTATION`).
 *
 * - Runs stateless rules first, then contextual rules on server-hydrated history.
 * - Never closes accounts automatically (`automatedAccountClosure: false`).
 * - Never logs or returns raw sensitive text in `auditSummary`.
 */
export function evaluateMessageSafety(input: SafetyEvaluationInput): SafetyEvaluationResult {
  const nowMs = input.nowMs ?? Date.now();
  const normalized = normalizeModerationText(input.text);

  const statelessMatches = evaluateStatelessMessageSafety(normalized);
  const contextualMatches = evaluateContextualMessageSafety({
    roomId: input.roomId,
    userId: input.userId,
    rawText: input.text,
    normalized,
    nowMs,
    recentMessages: input.recentMessages ?? [],
  });

  const matches: SafetyRuleMatch[] = [...statelessMatches, ...contextualMatches];
  const riskScore = matches.reduce((sum, m) => sum + m.weight, 0);
  const highestSeverity = pickHighestSeverity(matches);
  const primaryCategory = pickPrimaryCategory(matches);

  const shouldBlock = riskScore >= BLOCK_SCORE_THRESHOLD || highestSeverity === 'critical' || highestSeverity === 'high';
  const requiresHumanReview =
    highestSeverity === 'critical' ||
    matches.some((m) => m.category === 'minor_risk' || m.category === 'violence_threat');

  const decision: SafetyDecision = shouldBlock ? 'block' : requiresHumanReview ? 'flag_human_review' : 'allow';
  const categories = [...new Set(matches.map((m) => m.category))];
  const ruleIds = [...new Set(matches.map((m) => m.ruleId))];

  return {
    allowed: decision === 'allow',
    decision,
    userWarning: decision === 'block' && primaryCategory ? CATEGORY_WARNINGS[primaryCategory] : null,
    riskScore,
    highestSeverity,
    requiresHumanReview,
    automatedAccountClosure: false,
    matches,
    auditSummary: {
      decision,
      riskScore,
      highestSeverity,
      categories,
      ruleIds,
      requiresHumanReview,
      automatedAccountClosure: false,
    },
  };
}
