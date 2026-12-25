/**
 * ai-moderate core: pure, runtime-agnostic logic for the Chactivo AI moderation boundary.
 *
 * Security invariants:
 *  - No provider credential ever appears here; credentials are injected by the runtime entry.
 *  - No user message body is logged or returned.
 *  - Failure never degrades to "allow": the ambiguous band returns review_required.
 */

export const MAX_TEXT_LENGTH = 2000;
export const MAX_BODY_BYTES = 8192;
export const PROVIDER_TIMEOUT_MS = 8000;
export const RATE_LIMIT_PER_MINUTE = 20;
export const RATE_LIMIT_PER_DAY = 300;

export const CONTEXT_TYPES = ['public_chat', 'private_chat', 'profile'] as const;
export type ContextType = (typeof CONTEXT_TYPES)[number];

export const ALLOWED_REASON_CODES = [
  'none', 'sexual_minor', 'violence', 'hate', 'drugs', 'external_contact',
  'coercion', 'harassment', 'spam', 'other',
] as const;
export type ReasonCode = (typeof ALLOWED_REASON_CODES)[number];

export type Decision = 'allow' | 'block' | 'review_required';
export type ConfidenceBand = 'high' | 'medium' | 'low';
export type ProviderName = 'deepseek' | 'openai';

export interface ModerationResponse {
  decision: Decision;
  confidence_band: ConfidenceBand;
  reason_code: ReasonCode;
  provider_used: ProviderName | null;
  degraded: boolean;
}

export type ProviderOutcome =
  | { ok: true; decision: 'allow' | 'block'; band: ConfidenceBand; reason_code: ReasonCode }
  | { ok: false; error_class: ProviderErrorClass };

export type ProviderErrorClass =
  | 'timeout' | 'unauthorized' | 'rate_limited' | 'server_error'
  | 'malformed_response' | 'unavailable' | 'misconfigured';

export interface AuthContext {
  userId: string;
}

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSeconds: number;
}

export interface Deps {
  authenticate(req: Request): Promise<AuthContext | null>;
  rateLimit(userId: string, nowMs: number): RateLimitDecision;
  callProvider(provider: ProviderName, input: { text: string; context: ContextType }, nowMs: number): Promise<ProviderOutcome>;
  now(): number;
  log(event: Record<string, unknown>): void;
  requestId(): string;
}

export interface HandlerResult {
  status: number;
  body: Record<string, unknown>;
  headers?: Record<string, string>;
}

const ALLOWED_FIELDS = new Set(['text', 'context_type', 'client_request_id']);
const CLIENT_REQUEST_ID = /^[A-Za-z0-9_-]{1,64}$/;

export function validatePayload(raw: unknown): { ok: true; text: string; context: ContextType } | { ok: false; reason: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, reason: 'body_not_object' };
  const keys = Object.keys(raw as Record<string, unknown>);
  if (keys.some((k) => !ALLOWED_FIELDS.has(k))) return { ok: false, reason: 'unknown_field' };
  const value = raw as Record<string, unknown>;
  if (typeof value.text !== 'string') return { ok: false, reason: 'text_not_string' };
  const text = value.text.trim();
  if (text.length === 0) return { ok: false, reason: 'text_empty' };
  if (text.length > MAX_TEXT_LENGTH) return { ok: false, reason: 'text_too_long' };
  let context: ContextType = 'public_chat';
  if (value.context_type !== undefined) {
    if (typeof value.context_type !== 'string' || !CONTEXT_TYPES.includes(value.context_type as ContextType)) {
      return { ok: false, reason: 'invalid_context_type' };
    }
    context = value.context_type as ContextType;
  }
  if (value.client_request_id !== undefined &&
      (typeof value.client_request_id !== 'string' || !CLIENT_REQUEST_ID.test(value.client_request_id))) {
    return { ok: false, reason: 'invalid_client_request_id' };
  }
  return { ok: true, text, context };
}

export function createInMemoryRateLimiter(
  options: { perMinute?: number; perDay?: number } = {},
): (userId: string, nowMs: number) => RateLimitDecision {
  const perMinute = options.perMinute ?? RATE_LIMIT_PER_MINUTE;
  const perDay = options.perDay ?? RATE_LIMIT_PER_DAY;
  const minuteWindow = new Map<string, number[]>();
  const dayWindow = new Map<string, number[]>();
  const DAY_MS = 24 * 60 * 60 * 1000;
  return (userId: string, nowMs: number): RateLimitDecision => {
    const minute = (minuteWindow.get(userId) ?? []).filter((t) => nowMs - t < 60_000);
    const day = (dayWindow.get(userId) ?? []).filter((t) => nowMs - t < DAY_MS);
    if (minute.length >= perMinute) {
      const oldest = Math.min(...minute);
      minuteWindow.set(userId, minute);
      dayWindow.set(userId, day);
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((60_000 - (nowMs - oldest)) / 1000)) };
    }
    if (day.length >= perDay) {
      const oldest = day[0];
      minuteWindow.set(userId, minute);
      dayWindow.set(userId, day);
      return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((DAY_MS - (nowMs - oldest)) / 1000)) };
    }
    minute.push(nowMs);
    day.push(nowMs);
    minuteWindow.set(userId, minute);
    dayWindow.set(userId, day);
    return { allowed: true, retryAfterSeconds: 0 };
  };
}


export const PROVIDER_ENDPOINTS: Record<ProviderName, { url: string; model: string }> = {
  deepseek: { url: 'https://api.deepseek.com/v1/chat/completions', model: 'deepseek-chat' },
  openai: { url: 'https://api.openai.com/v1/chat/completions', model: 'gpt-4o-mini' },
};

export const CLASSIFIER_PROMPT = [
  'You are a strict content-safety classifier for a public chat application.',
  'Return ONLY compact JSON: {"decision":"allow"|"block","reason_code":"<code>"}.',
  'reason_code must be one of: none, sexual_minor, violence, hate, drugs, external_contact, coercion, harassment, spam, other.',
  'Use "block" only for clear violations. Use "allow" when the text is acceptable. Never explain.',
].join(' ');

export function buildRequestBody(model: string, text: string, context: ContextType): Record<string, unknown> {
  return {
    model,
    temperature: 0,
    max_tokens: 40,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: `${CLASSIFIER_PROMPT} context_type=${context}` },
      { role: 'user', content: text },
    ],
  };
}

export function coerceReasonCode(value: unknown): ReasonCode {
  return typeof value === 'string' && (ALLOWED_REASON_CODES as readonly string[]).includes(value)
    ? (value as ReasonCode)
    : 'other';
}

export function parseProviderAnswer(payload: unknown): ProviderOutcome {
  try {
    const content = (payload as any)?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || content.trim().length === 0) {
      return { ok: false, error_class: 'malformed_response' };
    }
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) return { ok: false, error_class: 'malformed_response' };
    const parsed = JSON.parse(match[0]);
    if (parsed?.decision !== 'allow' && parsed?.decision !== 'block') {
      return { ok: false, error_class: 'malformed_response' };
    }
    return {
      ok: true,
      decision: parsed.decision,
      band: 'medium',
      reason_code: parsed.decision === 'allow' ? 'none' : coerceReasonCode(parsed.reason_code),
    };
  } catch {
    return { ok: false, error_class: 'malformed_response' };
  }
}

export function createProviderCaller(options: {
  credentials: Record<ProviderName, string | null>;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Deps['callProvider'] {
  const doFetch = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? PROVIDER_TIMEOUT_MS;
  return async (provider, input) => {
    const credential = options.credentials[provider];
    if (!credential) return { ok: false, error_class: 'misconfigured' };
    const endpoint = PROVIDER_ENDPOINTS[provider];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await doFetch(endpoint.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${credential}` },
        body: JSON.stringify(buildRequestBody(endpoint.model, input.text, input.context)),
        signal: controller.signal,
      });
      if (response.status === 401 || response.status === 403) return { ok: false, error_class: 'unauthorized' };
      if (response.status === 429) return { ok: false, error_class: 'rate_limited' };
      if (response.status >= 500) return { ok: false, error_class: 'server_error' };
      if (!response.ok) return { ok: false, error_class: 'unavailable' };
      const payload = await response.json().catch(() => null);
      return parseProviderAnswer(payload);
    } catch (error) {
      const name = (error as { name?: string })?.name;
      return { ok: false, error_class: name === 'AbortError' ? 'timeout' : 'unavailable' };
    } finally {
      clearTimeout(timer);
    }
  };
}


const PROVIDER_ORDER: ProviderName[] = ['deepseek', 'openai'];

export async function handleModeration(req: Request, deps: Deps): Promise<HandlerResult> {
  const requestId = deps.requestId();
  const startedAt = deps.now();
  const base = { request_id: requestId };
  if (req.method !== 'POST') {
    deps.log({ ...base, result: 'method_not_allowed' });
    return { status: 405, body: { error: 'method_not_allowed' }, headers: { Allow: 'POST' } };
  }
  let raw: string;
  try {
    raw = await req.text();
  } catch {
    deps.log({ ...base, result: 'unreadable_body', error_class: 'unreadable_body' });
    return { status: 400, body: { error: 'unreadable_body' } };
  }
  if (raw.length > MAX_BODY_BYTES) {
    deps.log({ ...base, result: 'payload_too_large' });
    return { status: 413, body: { error: 'payload_too_large' } };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    deps.log({ ...base, result: 'invalid_json' });
    return { status: 400, body: { error: 'invalid_json' } };
  }
  const auth = await deps.authenticate(req);
  if (!auth) {
    deps.log({ ...base, result: 'unauthorized' });
    return { status: 401, body: { error: 'unauthorized' } };
  }
  const validated = validatePayload(parsed);
  if (!validated.ok) {
    deps.log({ ...base, user_id: auth.userId, result: 'invalid_payload', reason_code: validated.reason });
    return { status: 400, body: { error: 'invalid_payload', reason_code: validated.reason } };
  }
  const limit = deps.rateLimit(auth.userId, startedAt);
  if (!limit.allowed) {
    deps.log({ ...base, user_id: auth.userId, result: 'rate_limited' });
    return {
      status: 429,
      body: { error: 'rate_limited', retry_after_seconds: limit.retryAfterSeconds },
      headers: { 'Retry-After': String(limit.retryAfterSeconds) },
    };
  }
  for (const provider of PROVIDER_ORDER) {
    const attemptStart = deps.now();
    const outcome = await deps.callProvider(provider, { text: validated.text, context: validated.context }, attemptStart);
    const latency = deps.now() - attemptStart;
    if (outcome.ok) {
      const body: ModerationResponse = {
        decision: outcome.decision,
        confidence_band: outcome.band,
        reason_code: outcome.reason_code,
        provider_used: provider,
        degraded: false,
      };
      deps.log({ ...base, user_id: auth.userId, provider, latency_ms: latency, result: body.decision, reason_code: body.reason_code });
      return { status: 200, body: { ...body } };
    }
    deps.log({ ...base, user_id: auth.userId, provider, latency_ms: latency, result: 'provider_failed', error_class: outcome.error_class });
  }
  const degraded: ModerationResponse = {
    decision: 'review_required',
    confidence_band: 'low',
    reason_code: 'other',
    provider_used: null,
    degraded: true,
  };
  deps.log({ ...base, user_id: auth.userId, result: 'all_providers_unavailable', latency_ms: deps.now() - startedAt });
  return { status: 200, body: { ...degraded } };
}
