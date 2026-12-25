/**
 * Chactivo AI moderation endpoint (Supabase Edge Function runtime).
 *
 * Deploy: supabase functions deploy ai-moderate --no-verify-jwt   (auth is verified in code)
 * Secrets (server only, never VITE_): DEEPSEEK_API_KEY, OPENAI_API_KEY
 * This file must never log message bodies or credentials.
 */
import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  handleModeration, createInMemoryRateLimiter, createProviderCaller,
  type Deps, type HandlerResult,
} from './core.ts';

const ALLOWED_ORIGINS = (Deno.env.get('AI_ALLOWED_ORIGINS') ?? 'https://chactivo.com')
  .split(',').map((value) => value.trim()).filter(Boolean);

const rateLimit = createInMemoryRateLimiter();
const callProvider = createProviderCaller({
  credentials: {
    deepseek: Deno.env.get('DEEPSEEK_API_KEY') ?? null,
    openai: Deno.env.get('OPENAI_API_KEY') ?? null,
  },
  timeoutMs: Number(Deno.env.get('AI_PROVIDER_TIMEOUT_MS') ?? '8000'),
});

function authenticatedUserIdFactory(supabaseUrl: string, anonKey: string): Deps['authenticate'] {
  return async (request: Request) => {
    const header = request.headers.get('Authorization') ?? '';
    if (!header.toLowerCase().startsWith('bearer ')) return null;
    try {
      const client = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: header } },
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data, error } = await client.auth.getUser();
      if (error || !data?.user?.id) return null;
      return { userId: data.user.id };
    } catch {
      return null;
    }
  };
}

function corsHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin',
  };
  if (origin && ALLOWED_ORIGINS.includes(origin)) headers['Access-Control-Allow-Origin'] = origin;
  return headers;
}

Deno.serve(async (request: Request): Promise<Response> => {
  const origin = request.headers.get('Origin');
  const headers = corsHeaders(origin);
  if (origin && !ALLOWED_ORIGINS.includes(origin)) {
    return new Response(JSON.stringify({ error: 'origin_not_allowed' }), { status: 403, headers });
  }
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...headers,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Client-Info',
        'Access-Control-Max-Age': '600',
      },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const deps: Deps = {
    authenticate: authenticatedUserIdFactory(supabaseUrl, anonKey),
    rateLimit,
    callProvider,
    now: () => Date.now(),
    requestId: () => crypto.randomUUID(),
    log: (event) => {
      // Structured, content-free logging. No text, no credentials, no provider bodies.
      try { console.log(JSON.stringify({ source: 'ai-moderate', ...event })); } catch { /* ignore */ }
    },
  };

  let result: HandlerResult;
  try {
    result = await handleModeration(request, deps);
  } catch {
    result = { status: 500, body: { error: 'internal_error' } };
  }
  return new Response(JSON.stringify(result.body), { status: result.status, headers: { ...headers, ...(result.headers ?? {}) } });
});
