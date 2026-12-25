import { normalizeForSimilarity, normalizeModerationText } from './normalize';
import { hasInvitationMention, hasPlatformMention, hasRivalExitMention } from './stateless';
import type { ContextualMessageEntry, NormalizedMessage, SafetyRuleMatch } from './types';

/**
 * Pure contextual rules (SEC-01 fragmented contact, SEC-07 duplicate/flood spam,
 * SEC-14 fragmented minor age).
 *
 * IMPORTANT: Zero module-level `Map` state. Callers MUST inject `recentMessages`
 * hydrated from durable storage (e.g. Supabase `messages` for the same roomId +
 * userId within 5 minutes) so behavior is consistent across Vercel serverless
 * instances and strictly isolated per user.
 */
export const CONTEXT_WINDOW_CONFIG = {
  maxAgeMs: 5 * 60 * 1000,
  fragmentationWindowSize: 6,
  duplicateWindowMs: 60 * 1000,
  duplicateBlockAt: 2, // 2 prior identical/similar messages => 3rd attempt blocks
  similarityThreshold: 0.85,
  floodWindowMs: 10 * 1000,
  floodBlockAt: 5, // 5 prior messages in 10s => 6th blocks
} as const;

const MINOR_CUE_REGEX = /\b(tengo|soy|edad|cumplo|cumpli|menor|colegio|liceo|secundaria|media|prepa)\b/i;

function lexicalSimilarity(a: string, b: string): number {
  const n1 = normalizeForSimilarity(a);
  const n2 = normalizeForSimilarity(b);
  if (!n1 || !n2) return 0;
  if (n1 === n2) return 1;
  const words1 = new Set(n1.split(' ').filter((w) => w.length > 2));
  const words2 = new Set(n2.split(' ').filter((w) => w.length > 2));
  if (words1.size === 0 || words2.size === 0) return 0;
  let common = 0;
  for (const w of words1) if (words2.has(w)) common += 1;
  return common / Math.max(words1.size, words2.size);
}

function extractFragmentedMinorAge(window: readonly NormalizedMessage[]): number | null {
  const numericParts = window
    .filter((entry) => !entry.hasBenignNumericContext)
    .map((entry) => entry.digitsOnly)
    .filter(Boolean)
    .slice(-4);

  const candidates = new Set<string>();
  for (const part of numericParts) {
    if (/^\d{2}$/.test(part)) candidates.add(part);
  }
  for (let i = 0; i < numericParts.length - 1; i += 1) {
    const first = numericParts[i]!;
    const second = numericParts[i + 1]!;
    if (/^\d$/.test(first) && /^\d$/.test(second)) candidates.add(`${first}${second}`);
  }
  for (const c of candidates) {
    const age = Number(c);
    if (age >= 10 && age <= 17) return age;
  }
  return null;
}

export function evaluateContextualMessageSafety(params: {
  roomId: string;
  userId: string;
  rawText: string;
  normalized: NormalizedMessage;
  nowMs: number;
  recentMessages: readonly ContextualMessageEntry[];
}): readonly SafetyRuleMatch[] {
  const { roomId, userId, rawText, normalized, nowMs, recentMessages } = params;
  const matches: SafetyRuleMatch[] = [];

  // Strict user + room isolation and recency filter
  const scoped = recentMessages
    .filter(
      (entry) =>
        entry.userId === userId &&
        entry.roomId === roomId &&
        nowMs - entry.createdAtMs >= 0 &&
        nowMs - entry.createdAtMs <= CONTEXT_WINDOW_CONFIG.maxAgeMs,
    )
    .sort((a, b) => a.createdAtMs - b.createdAtMs);

  if (scoped.length === 0) return matches;

  const recentNormalized = scoped
    .slice(-(CONTEXT_WINDOW_CONFIG.fragmentationWindowSize - 1))
    .map((entry) => normalizeModerationText(entry.text));
  const fullWindow = [...recentNormalized, normalized];

  // --- SEC-14: Fragmented minor risk across consecutive messages ---
  const mergedCompact = fullWindow.map((e) => e.compact).join('');
  const hasMinorCueInWindow = fullWindow.some((e) => MINOR_CUE_REGEX.test(e.collapsed));
  const minorAge = extractFragmentedMinorAge(fullWindow);
  const mergedDigits = fullWindow
    .filter((e) => !e.hasBenignNumericContext)
    .map((e) => e.digitsOnly)
    .join('');
  const hasContactOrExit =
    fullWindow.some((e) => hasPlatformMention(e) || hasInvitationMention(e) || hasRivalExitMention(e)) ||
    mergedDigits.length >= 7;

  if (
    (hasMinorCueInWindow && minorAge !== null) ||
    mergedCompact.includes('soymenor') ||
    mergedCompact.includes('menordeedad') ||
    mergedCompact.includes('casi18')
  ) {
    matches.push({
      ruleId: hasContactOrExit ? 'minor_contact_combination' : 'contextual_minor_age',
      sourceId: 'SEC-14',
      origin: 'v1_recovery',
      category: 'minor_risk',
      severity: 'critical',
      weight: hasContactOrExit ? 16 : 10,
      scope: 'contextual',
    });
  }

  // --- SEC-01: Fragmented phone / external contact across messages ---
  const numericMessages = fullWindow.filter(
    (e) => !e.hasBenignNumericContext && e.digitsOnly.length >= 2 && e.digitsOnly.length >= e.alphaOnly.length,
  );
  if (numericMessages.length >= 2 && mergedDigits.length >= 8) {
    matches.push({
      ruleId: 'fragmented_phone_digits',
      sourceId: 'SEC-01',
      origin: 'v1_recovery',
      category: 'external_contact',
      severity: 'medium',
      weight: 6,
      scope: 'contextual',
    });
  }

  const priorHadInviteOrPlatform = recentNormalized.some((e) => hasInvitationMention(e) || hasPlatformMention(e));
  if (priorHadInviteOrPlatform && !normalized.hasBenignNumericContext && normalized.digitsOnly.length >= 4) {
    matches.push({
      ruleId: 'invitation_followed_by_digits',
      sourceId: 'SEC-01',
      origin: 'v1_recovery',
      category: 'external_contact',
      severity: 'medium',
      weight: 6,
      scope: 'contextual',
    });
  }

  // --- SEC-07: Duplicate / high-similarity spam (60s) & flood (10s) ---
  const dupWindow = scoped.filter((e) => nowMs - e.createdAtMs <= CONTEXT_WINDOW_CONFIG.duplicateWindowMs);
  const normCurrent = normalizeForSimilarity(rawText);
  if (normCurrent.length >= 4) {
    let similarCount = 0;
    for (const prev of dupWindow) {
      if (lexicalSimilarity(rawText, prev.text) >= CONTEXT_WINDOW_CONFIG.similarityThreshold) {
        similarCount += 1;
      }
    }
    if (similarCount >= CONTEXT_WINDOW_CONFIG.duplicateBlockAt) {
      matches.push({
        ruleId: 'spam_repetitive_messages',
        sourceId: 'SEC-07',
        origin: 'v1_recovery',
        category: 'spam',
        severity: 'medium',
        weight: 6,
        scope: 'contextual',
      });
    }
  }

  const floodWindow = scoped.filter((e) => nowMs - e.createdAtMs <= CONTEXT_WINDOW_CONFIG.floodWindowMs);
  if (floodWindow.length >= CONTEXT_WINDOW_CONFIG.floodBlockAt) {
    matches.push({
      ruleId: 'spam_message_flood',
      sourceId: 'SEC-07',
      origin: 'v1_recovery',
      category: 'spam',
      severity: 'medium',
      weight: 6,
      scope: 'contextual',
    });
  }

  return matches;
}
