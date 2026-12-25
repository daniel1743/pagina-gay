import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createUnavailablePorts } from '@/contracts/runtime';
import { PRODUCTION_REF, RUNTIME_ENVIRONMENTS } from '@/shared/runtime-environment';
import { createMemorySessionVault } from '@/v2/auth/session-vault';
import {
  createSupabaseAuthSession,
  parseRecoveryRedirectParams,
} from '@/v2/auth/supabase-auth-session';
import { attachAuthSessionPorts } from '@/v2/auth/auth-ports';
import { effectiveAvailability } from '@/v2/availability';

const PROD_URL = RUNTIME_ENVIRONMENTS.production.supabaseUrl;
const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const anonJwt = (ref: string) => `h.${b64({ role: 'anon', ref })}.s`;
const userJwt = (sub: string, nonce: string) => `h.${b64({ role: 'authenticated', sub, s: nonce })}.s`;
const PROD_ENV = { url: PROD_URL, anonKey: anonJwt(PRODUCTION_REF) } as const;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

function sessionBody(userId = 'user-rec') {
  return {
    access_token: userJwt(userId, 'r1'),
    refresh_token: 'rt-rec-1',
    expires_in: 3600,
    user: { id: userId },
  };
}

describe('GAP-011 · Recuperación de contraseña (adaptador, seguridad y anti-enumeración)', () => {
  afterEach(async () => {
    await act(async () => {});
    cleanup();
    vi.restoreAllMocks();
  });

  it('requestRecovery envía POST /auth/v1/recover con email normalizado y redirect_to', async () => {
    const calls: Array<{ url: string; body: unknown }> = [];
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), body: init?.body ? JSON.parse(String(init.body)) : null });
      return json({}, 200);
    }) as unknown as typeof fetch;

    const session = createSupabaseAuthSession({
      env: PROD_ENV,
      fetchImpl,
      vault: createMemorySessionVault(),
      recoveryRedirectTo: 'https://www.chactivo.com/restablecer',
    });
    const ports = attachAuthSessionPorts(createUnavailablePorts(), session);

    const res = await ports.invoke('auth.requestRecovery', { email: '  User@Example.CL ' }, { scopeRevision: 's0' });
    expect(res).toEqual({ ok: true, data: { confirmed: true } });
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe(`${PROD_URL}/auth/v1/recover`);
    expect(calls[0]!.body).toEqual({
      email: 'user@example.cl',
      redirect_to: 'https://www.chactivo.com/restablecer',
    });
  });

  it('anti-enumeración: correo inexistente (404 / user_not_found) responde igual que uno existente', async () => {
    const fetchImpl = (async () => json({ error_code: 'user_not_found' }, 404)) as unknown as typeof fetch;
    const session = createSupabaseAuthSession({ env: PROD_ENV, fetchImpl, vault: createMemorySessionVault() });
    const ports = attachAuthSessionPorts(createUnavailablePorts(), session);

    const res = await ports.invoke('auth.requestRecovery', { email: 'noexiste@chactivo.cl' }, { scopeRevision: 's0' });
    expect(res).toEqual({ ok: true, data: { confirmed: true } });
  });

  it('requestRecovery rechaza correo inválido localmente y propaga RATE_LIMITED en 429', async () => {
    const fetchImpl = (async () => json({ error_code: 'over_email_send_rate_limit' }, 429)) as unknown as typeof fetch;
    const session = createSupabaseAuthSession({ env: PROD_ENV, fetchImpl, vault: createMemorySessionVault() });
    const ports = attachAuthSessionPorts(createUnavailablePorts(), session);

    const invalid = await ports.invoke('auth.requestRecovery', { email: 'no-es-correo' }, { scopeRevision: 's0' });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.code).toBe('INVALID_INPUT');

    const limited = await ports.invoke('auth.requestRecovery', { email: 'ok@chactivo.cl' }, { scopeRevision: 's0' });
    expect(limited.ok).toBe(false);
    if (!limited.ok) expect(limited.code).toBe('RATE_LIMITED');
  });

  it('parseRecoveryRedirectParams detecta recovery válido, enlace expirado (otp_expired) y error genérico', () => {
    expect(parseRecoveryRedirectParams('#access_token=abc&refresh_token=def&type=recovery', '')).toEqual({
      isRecovery: true,
      linkError: null,
    });
    expect(parseRecoveryRedirectParams('#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired', '')).toEqual({
      isRecovery: true,
      linkError: 'expired',
    });
    expect(parseRecoveryRedirectParams('', '?recovery_error=invalid')).toEqual({
      isRecovery: true,
      linkError: 'invalid',
    });
  });

  it('completeRecovery exige sesión de recuperación activa, actualiza contraseña por PUT /auth/v1/user y cierra la sesión temporal', async () => {
    const calls: Array<{ url: string; method?: string; auth?: string; body?: unknown }> = [];
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = (init?.headers ?? {}) as Record<string, string>;
      calls.push({
        url,
        method: init?.method,
        auth: headers.authorization,
        body: init?.body ? JSON.parse(String(init.body)) : null,
      });
      if (url.includes('grant_type=password')) return json(sessionBody('user-rec'), 200);
      if (url.endsWith('/auth/v1/user') && init?.method === 'PUT') return json({ id: 'user-rec' }, 200);
      return json({}, 500);
    }) as unknown as typeof fetch;

    const session = createSupabaseAuthSession({ env: PROD_ENV, fetchImpl, vault: createMemorySessionVault() });
    const ports = attachAuthSessionPorts(createUnavailablePorts(), session);

    // Sin sesión activa: rechaza con AUTH_REQUIRED
    const withoutSession = await ports.invoke('auth.completeRecovery', { password: 'NuevaPassword123!' }, { scopeRevision: 's0' });
    expect(withoutSession.ok).toBe(false);
    if (!withoutSession.ok) expect(withoutSession.code).toBe('AUTH_REQUIRED');

    // Con sesión activa (simulando sesión instalada desde el enlace de recuperación)
    const signed = await session.signIn('user@chactivo.cl', 'OldPassword123!');
    expect(signed.ok).toBe(true);

    const shortPwd = await ports.invoke('auth.completeRecovery', { password: '123' }, { scopeRevision: 's0' });
    expect(shortPwd.ok).toBe(false);
    if (!shortPwd.ok) expect(shortPwd.code).toBe('INVALID_INPUT');

    const completed = await ports.invoke('auth.completeRecovery', { password: 'NuevaPassword123!' }, { scopeRevision: 's0' });
    expect(completed).toEqual({ ok: true, data: { confirmed: true } });

    const putCall = calls.find((c) => c.url.endsWith('/auth/v1/user'));
    expect(putCall?.method).toBe('PUT');
    expect(putCall?.auth).toMatch(/^Bearer /);
    expect(putCall?.body).toEqual({ password: 'NuevaPassword123!' });

    // Tras completar, la sesión temporal se cierra para obligar login con la nueva contraseña
    expect(session.getAccessToken()).toBeNull();
  });

  it('completeRecovery rechaza enlace/sesión expirada (401) con AUTH_REQUIRED y limpia la sesión', async () => {
    const fetchImpl = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('grant_type=password')) return json(sessionBody('user-exp'), 200);
      if (url.endsWith('/auth/v1/user') && init?.method === 'PUT') {
        return json({ error_code: 'otp_expired' }, 401);
      }
      return json({}, 500);
    }) as unknown as typeof fetch;

    const session = createSupabaseAuthSession({ env: PROD_ENV, fetchImpl, vault: createMemorySessionVault() });
    await session.signIn('user@chactivo.cl', 'OldPassword123!');
    const res = await session.completeRecovery('NuevaPassword123!');
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe('AUTH_REQUIRED');
    expect(session.getAccessToken()).toBeNull();
  });

  it('capabilities.json mantiene auth.requestRecovery y auth.completeRecovery fail-closed hasta certificar SMTP y allowlist', () => {
    expect(effectiveAvailability('auth.requestRecovery')).toEqual({ allowed: false, reason: 'not_certified' });
    expect(effectiveAvailability('auth.completeRecovery')).toEqual({ allowed: false, reason: 'not_certified' });
  });
});

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>();
  return {
    ...actual,
    Link: ({ children, to, href, ...props }: { children: React.ReactNode; to?: string; href?: string; [key: string]: unknown }) => (
      <a href={to || href || '#'} {...props}>{children}</a>
    ),
    useNavigate: () => vi.fn(),
  };
});

describe('GAP-011 · UI de RecoverForm y ResetForm', () => {
  afterEach(async () => {
    await act(async () => {});
    cleanup();
    window.history.replaceState({}, '', '/');
  });

  it('ResetForm muestra aviso claro y enlace a /recuperar cuando el enlace llegó expirado', async () => {
    window.history.replaceState({}, '', '/restablecer#error=access_denied&error_code=otp_expired');
    const { ResetForm } = await import('@/components/v2/AuthForms');
    const { AppProvider } = await import('@/v2/runtime');
    render(
      <AppProvider>
        <ResetForm />
      </AppProvider>,
    );
    expect(screen.getByText('El enlace de recuperación venció.')).toBeTruthy();
    const link = screen.getByRole('link', { name: 'Solicitar nuevo enlace' });
    expect(link.getAttribute('href')).toBe('/recuperar');
  });

  it('RecoverForm valida correo y muestra texto anti-enumeración', async () => {
    const { RecoverForm } = await import('@/components/v2/AuthForms');
    const { AppProvider } = await import('@/v2/runtime');
    render(
      <AppProvider>
        <RecoverForm />
      </AppProvider>,
    );
    expect(screen.getByRole('heading', { name: 'Recuperar acceso' })).toBeTruthy();
    const input = screen.getByLabelText('Correo');
    fireEvent.change(input, { target: { value: 'invalido' } });
    const form = input.closest('form');
    expect(form).not.toBeNull();
    fireEvent.submit(form!);
    expect(screen.getByText('Escribe un correo válido.')).toBeTruthy();
  });
});
