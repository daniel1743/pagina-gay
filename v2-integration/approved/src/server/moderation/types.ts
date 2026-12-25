/**
 * CHACTIVO V2 — Pure Deterministic Message Safety Types
 *
 * Server-side authority module (`src/server/moderation/`).
 * - Zero external backend SDK dependencies.
 * - Zero in-memory persistence across serverless instances (context is injected).
 * - Zero automated account closure (`D-MOD-05` / `D-LEG-04`).
 * - Internal dictionaries stay server-only and are never serialized to clients.
 */

export type SafetyCategory =
  | 'external_contact'
  | 'minor_risk'
  | 'drugs'
  | 'hate_speech'
  | 'violence_threat'
  | 'harassment_coercion'
  | 'spam';

export type SafetySeverity = 'low' | 'medium' | 'high' | 'critical';

export type SafetyDecision = 'allow' | 'block' | 'flag_human_review';

/** Distinguishes recovered V1 protections from explicitly new improvements. */
export type RuleOrigin = 'v1_recovery' | 'new_improvement';

export type RecoverySourceId = 'SEC-01' | 'SEC-05' | 'SEC-06' | 'SEC-07' | 'SEC-14' | 'EXT-PHONE-WORDS';

export type SafetyRuleMatch = Readonly<{
  ruleId: string;
  sourceId: RecoverySourceId;
  origin: RuleOrigin;
  category: SafetyCategory;
  severity: SafetySeverity;
  weight: number;
  scope: 'stateless' | 'contextual';
}>;

export type NormalizedMessage = Readonly<{
  rawLength: number;
  lowered: string;
  collapsed: string;
  compact: string;
  digitsOnly: string;
  alphaOnly: string;
  /** Digits reconstructed from consecutive Spanish number words (`EXT-PHONE-WORDS`). */
  writtenDigits: string;
  hasUrlPrefix: boolean;
  hasDomainHint: boolean;
  hasEmail: boolean;
  hasBenignNumericContext: boolean;
}>;

/**
 * Snapshot of a single prior message from the SAME `(roomId, userId)` scope.
 * Must be hydrated by the server from durable storage (e.g. Supabase `messages`
 * query or distributed cache) — never trusted from client or ephemeral memory.
 */
export type ContextualMessageEntry = Readonly<{
  userId: string;
  roomId: string;
  text: string;
  createdAtMs: number;
}>;

export type SafetyEvaluationInput = Readonly<{
  roomId: string;
  userId: string;
  text: string;
  nowMs?: number;
  /** Prior messages hydrated by server for contextual rules (SEC-01, SEC-07, SEC-14). */
  recentMessages?: readonly ContextualMessageEntry[];
}>;

/**
 * Content-free audit summary safe for structured server logs.
 * NEVER includes raw message text, phone numbers, or personal data.
 */
export type ContentFreeAuditSummary = Readonly<{
  decision: SafetyDecision;
  riskScore: number;
  highestSeverity: SafetySeverity | null;
  categories: readonly SafetyCategory[];
  ruleIds: readonly string[];
  requiresHumanReview: boolean;
  automatedAccountClosure: false;
}>;

export type SafetyEvaluationResult = Readonly<{
  allowed: boolean;
  decision: SafetyDecision;
  /** Clear, non-punitive Spanish message safe to show to the user when blocked. */
  userWarning: string | null;
  riskScore: number;
  highestSeverity: SafetySeverity | null;
  /** True for critical risks (e.g. minor_risk, violence_threat) needing human review. */
  requiresHumanReview: boolean;
  /** Always false per D-MOD-05 / D-LEG-04: never auto-close accounts. */
  automatedAccountClosure: false;
  matches: readonly SafetyRuleMatch[];
  auditSummary: ContentFreeAuditSummary;
}>;
