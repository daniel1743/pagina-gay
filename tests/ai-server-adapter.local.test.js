import { describe, it, expect, vi } from 'vitest';
import {
  handleModeration, createInMemoryRateLimiter, createProviderCaller,
  MAX_TEXT_LENGTH, MAX_BODY_BYTES,
} from '../supabase/functions/ai-moderate/core.ts';

const AUTH = 'Bearer test-session-token';

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function providerOk(decision, reasonCode = 'none') {
  return jsonResponse(200, {
    choices: [{ message: { content: JSON.stringify({ decision, reason_code: reasonCode }) } }],
  });
}

function makeDeps(overrides = {}) {
  const logs = [];
  const calls = [];
  const base = {
    authenticate: async (req) => (req.headers.get('Authorization') === AUTH ? { userId: 'user-1' } : null),
    rateLimit: () => ({ allowed: true, retryAfterSeconds: 0 }),
    callProvider: async (provider, input) => {
      calls.push({ provider, input });
      return { ok: true, decision: 'allow', band: 'medium', reason_code: 'none' };
    },
    now: () => 1_700_000_000_000,
    log: (event) => logs.push(event),
    requestId: () => 'req-1',
    ...overrides,
  };
  return { deps: base, logs, calls };
}

function post(body, { auth = AUTH, method = 'POST' } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) headers.Authorization = auth;
  return new Request('https://project.supabase.co/functions/v1/ai-moderate', {
    method,
    headers,
    body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  });
}

describe('ai-moderate endpoint contract', () => {
  it('rejects unauthenticated requests with 401 and does not call any provider', async () => {
    const { deps, calls, logs } = makeDeps();
    const res = await handleModeration(post({ text: 'hola mundo' }, { auth: 'Bearer wrong' }), deps);
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('unauthorized');
    expect(calls).toHaveLength(0);
    expect(logs.some((l) => l.result === 'unauthorized')).toBe(true);
  });

  it('rejects non-POST methods', async () => {
    const { deps } = makeDeps();
    const res = await handleModeration(post(null, { method: 'GET' }), deps);
    expect(res.status).toBe(405);
  });

  it('accepts an authenticated bounded request with a mocked provider', async () => {
    const { deps, calls, logs } = makeDeps();
    const res = await handleModeration(post({ text: 'mensaje normal', context_type: 'public_chat' }), deps);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ decision: 'allow', provider_used: 'deepseek', degraded: false });
    expect(calls).toHaveLength(1);
    expect(JSON.stringify(logs)).not.toContain('mensaje normal');
  });

  it('rejects malformed payloads with 400 and specific reason codes', async () => {
    const cases = [
      ['not-json', 'invalid_json'],
      [JSON.stringify([]), 'body_not_object'],
      [{ text: 'ok', extra: 1 }, 'unknown_field'],
      [{ text: '' }, 'text_empty'],
      [{ text: 'x', context_type: 'other' }, 'invalid_context_type'],
      [{ text: 'x', client_request_id: 'bad id!' }, 'invalid_client_request_id'],
      [{ text: 42 }, 'text_not_string'],
    ];
    for (const [body, reason] of cases) {
      const { deps } = makeDeps();
      const res = await handleModeration(post(body), deps);
      expect(res.status, `body=${String(body).slice(0, 40)}`).toBe(400);
      expect(res.body.reason_code || res.body.error).toBe(reason);
    }
  });

  it('rejects oversized text and oversized bodies', async () => {
    const tooLong = makeDeps();
    const resText = await handleModeration(post({ text: 'a'.repeat(MAX_TEXT_LENGTH + 1) }), tooLong.deps);
    expect(resText.status).toBe(400);
    expect(resText.body.reason_code).toBe('text_too_long');

    const tooBig = makeDeps();
    const resBody = await handleModeration(post({ text: 'b'.repeat(MAX_BODY_BYTES + 10) }), tooBig.deps);
    expect(resBody.status).toBe(413);
    expect(tooBig.calls).toHaveLength(0);
  });

  it('enforces the rate limit with 429 and Retry-After', async () => {
    const rateLimit = createInMemoryRateLimiter({ perMinute: 2, perDay: 10 });
    let clock = 1_700_000_000_000;
    const { deps } = makeDeps({ rateLimit: (userId, now) => rateLimit(userId, now), now: () => clock });
    const first = await handleModeration(post({ text: 'uno' }), deps);
    const second = await handleModeration(post({ text: 'dos' }), deps);
    const third = await handleModeration(post({ text: 'tres' }), deps);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(third.status).toBe(429);
    expect(Number(third.headers['Retry-After'])).toBeGreaterThan(0);
    clock += 61_000;
    const afterWindow = await handleModeration(post({ text: 'cuatro' }), deps);
    expect(afterWindow.status).toBe(200);
  });
});

describe('provider failure matrix', () => {
  const scenarios = [
    ['timeout', () => { const e = new Error('aborted'); e.name = 'AbortError'; throw e; }],
    ['401', () => jsonResponse(401, { error: 'nope' })],
    ['429', () => jsonResponse(429, {})],
    ['5xx', () => jsonResponse(503, {})],
    ['malformed', () => jsonResponse(200, { choices: [{ message: { content: 'not json' } }] })],
  ];

  for (const [label, failure] of scenarios) {
    it(`handles provider ${label} safely without leaking provider bodies or secrets`, async () => {
      const caller = createProviderCaller({
        credentials: { deepseek: 'server-key-a', openai: null },
        fetchImpl: async () => failure(),
        timeoutMs: 50,
      });
      const { deps, logs } = makeDeps({ callProvider: caller });
      const res = await handleModeration(post({ text: 'texto de prueba' }), deps);
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ decision: 'review_required', degraded: true, provider_used: null });
      const serialized = JSON.stringify({ res: res.body, logs });
      expect(serialized).not.toContain('server-key-a');
      expect(serialized).not.toContain('nope');
    });
  }

  it('falls back from DeepSeek to OpenAI and reports the provider used', async () => {
    const seen = [];
    const caller = createProviderCaller({
      credentials: { deepseek: 'server-key-a', openai: 'server-key-b' },
      fetchImpl: async (url) => {
        seen.push(url);
        if (String(url).includes('deepseek')) return jsonResponse(500, { error: 'down' });
        return providerOk('block', 'harassment');
      },
      timeoutMs: 50,
    });
    const { deps } = makeDeps({ callProvider: caller });
    const res = await handleModeration(post({ text: 'texto ambiguo' }), deps);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      decision: 'block', reason_code: 'harassment', provider_used: 'openai', degraded: false,
    });
    expect(seen).toHaveLength(2);
    expect(seen[0]).toContain('api.deepseek.com');
    expect(seen[1]).toContain('api.openai.com');
  });

  it('returns review_required when credentials are absent (no network call)', async () => {
    const fetchImpl = vi.fn();
    const caller = createProviderCaller({ credentials: { deepseek: null, openai: null }, fetchImpl, timeoutMs: 50 });
    const { deps } = makeDeps({ callProvider: caller });
    const res = await handleModeration(post({ text: 'texto ambiguo' }), deps);
    expect(res.body).toMatchObject({ decision: 'review_required', degraded: true, provider_used: null });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('normalizes an allow decision to reason_code none and a block to an allowlisted code', async () => {
    const allowCaller = createProviderCaller({
      credentials: { deepseek: 'k', openai: null },
      fetchImpl: async () => providerOk('allow', 'violence'),
      timeoutMs: 50,
    });
    const allowRes = await handleModeration(post({ text: 'hola' }), makeDeps({ callProvider: allowCaller }).deps);
    expect(allowRes.body).toMatchObject({ decision: 'allow', reason_code: 'none' });

    const blockCaller = createProviderCaller({
      credentials: { deepseek: 'k', openai: null },
      fetchImpl: async () => providerOk('block', 'not-a-real-code'),
      timeoutMs: 50,
    });
    const blockRes = await handleModeration(post({ text: 'hola' }), makeDeps({ callProvider: blockCaller }).deps);
    expect(blockRes.body).toMatchObject({ decision: 'block', reason_code: 'other' });
  });

  it('never returns provider error details or stack traces to the caller', async () => {
    const caller = createProviderCaller({
      credentials: { deepseek: 'k', openai: 'k2' },
      fetchImpl: async () => jsonResponse(400, { error: { message: 'internal-provider-detail', stack: 'x' } }),
      timeoutMs: 50,
    });
    const { deps } = makeDeps({ callProvider: caller });
    const res = await handleModeration(post({ text: 'texto' }), deps);
    const serialized = JSON.stringify(res.body);
    expect(serialized).not.toContain('internal-provider-detail');
    expect(serialized).not.toContain('stack');
    expect(Object.keys(res.body).sort()).toEqual(['confidence_band', 'decision', 'degraded', 'provider_used', 'reason_code']);
  });
});
