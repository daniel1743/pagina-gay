import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { renderSettled } from './render-settled';
import { attachPhotoRuntimePorts } from '@/v2/photo-ports';
import { createUnavailablePorts, failure } from '@/contracts/runtime';
import type { OnboardingState, PhotoOperation, PhotoRules } from '@/contracts/models';
import type { Ports, RequestContext } from '@/contracts/ports';
import { AppProvider, ports } from '@/v2/runtime';
import { PHOTO_PROCESSING_POLL_DELAYS_MS, PhotoPipeline } from '@/components/v2/PhotoPipeline';

const navigateMock = vi.fn();

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, className }: { children: React.ReactNode; to: string; className?: string }) => (
    <a href={to} className={className}>{children}</a>
  ),
  useNavigate: () => navigateMock,
}));

afterEach(async () => {
  await act(async () => {});
  cleanup();
  vi.restoreAllMocks();
  navigateMock.mockReset();
});

const CONTEXT: RequestContext = { scopeRevision: 'scope-0' };
const OWNER = '11111111-1111-4111-8111-111111111111';
const VERSION = '33333333-3333-4333-8333-333333333333';
const FOLDER = '75f3909d-bee7-43f5-a3cc-6cc80470c02c';
const SUPABASE = { url: 'https://qa.supabase.co', anonKey: 'anon-key' } as const;
const ELIGIBLE = { status: 'eligible', ownProfileId: OWNER, scopeRevision: 'scope-1', onboarding: null };

const RULES: PhotoRules = {
  revision: '2026-10-28',
  recipeVersion: 'blur-v1',
  mimeTypes: ['image/jpeg', 'image/webp'],
  maxBytes: 10_485_760,
  minWidth: 320,
  minHeight: 320,
  maxPixels: 40_000_000,
};

function vm(overrides: Record<string, unknown> = {}) {
  return {
    operationId: VERSION,
    photoVersion: VERSION,
    state: 'processing',
    presentation: { kind: 'none', alt: '', photoVersion: null },
    error: null,
    uploadBucket: 'profile-original',
    uploadPath: `${OWNER}/${FOLDER}/original.jpg`,
    uploadToken: null,
    ...overrides,
  };
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe('GAP-006 photo-ports: /api/photo/process propagation & explicit retry', () => {
  it('propagates 503 BACKEND_NOT_READY from /api/photo/process instead of swallowing it', async () => {
    const calls: string[] = [];
    const queue = [
      json(vm({ state: 'processing' })),
      json({ ok: false, code: 'BACKEND_NOT_READY', retryable: false }, 503),
    ];
    const p = attachPhotoRuntimePorts(createUnavailablePorts(), {
      accessToken: () => 'user-token',
      baseUrl: 'http://127.0.0.1:4197',
      supabase: SUPABASE,
      fetchImpl: (async (input: RequestInfo | URL) => {
        calls.push(String(input));
        return queue.shift()!;
      }) as typeof fetch,
    });

    const result = await p.invoke('photo.activate', { operationId: VERSION, expectedPhotoVersion: null } as never, CONTEXT);
    expect(result).toMatchObject({ ok: false, code: 'BACKEND_NOT_READY', retryable: false });
    expect(calls).toEqual([
      'https://qa.supabase.co/rest/v1/rpc/photo_activate',
      'http://127.0.0.1:4197/api/photo/process',
    ]);
  });

  it('refreshes photo_get_operation immediately after /api/photo/process succeeds', async () => {
    const calls: string[] = [];
    const queue = [
      json(vm({ state: 'processing' })),
      json({ ok: true, outcome: 'completed' }, 200),
      json(vm({
        state: 'ready',
        presentation: { kind: 'blurred', presentationHandle: 'h-1', photoVersion: VERSION, revealState: 'none', alt: 'Foto' },
      })),
    ];
    const p = attachPhotoRuntimePorts(createUnavailablePorts(), {
      accessToken: () => 'user-token',
      baseUrl: 'http://127.0.0.1:4197',
      supabase: SUPABASE,
      fetchImpl: (async (input: RequestInfo | URL) => {
        calls.push(String(input));
        return queue.shift()!;
      }) as typeof fetch,
    });

    const result = await p.invoke('photo.activate', { operationId: VERSION, expectedPhotoVersion: null } as never, CONTEXT);
    expect(result.ok && result.data).toMatchObject({ state: 'ready', operationId: VERSION });
    expect(calls).toEqual([
      'https://qa.supabase.co/rest/v1/rpc/photo_activate',
      'http://127.0.0.1:4197/api/photo/process',
      'https://qa.supabase.co/rest/v1/rpc/photo_get_operation',
    ]);
  });

  it('re-triggers /api/photo/process on explicit photo.getOperation retryProcess=true', async () => {
    const calls: string[] = [];
    const queue = [
      json(vm({ state: 'processing' })),
      json({ ok: true, outcome: 'completed' }, 200),
      json(vm({ state: 'ready' })),
    ];
    const p = attachPhotoRuntimePorts(createUnavailablePorts(), {
      accessToken: () => 'user-token',
      baseUrl: 'http://127.0.0.1:4197',
      supabase: SUPABASE,
      fetchImpl: (async (input: RequestInfo | URL) => {
        calls.push(String(input));
        return queue.shift()!;
      }) as typeof fetch,
    });

    const result = await p.invoke('photo.getOperation', { operationId: VERSION, retryProcess: true } as never, CONTEXT);
    expect(result.ok && result.data).toMatchObject({ state: 'ready' });
    expect(calls).toEqual([
      'https://qa.supabase.co/rest/v1/rpc/photo_get_operation',
      'http://127.0.0.1:4197/api/photo/process',
      'https://qa.supabase.co/rest/v1/rpc/photo_get_operation',
    ]);
  });
});

describe('GAP-006 PhotoPipeline: bounded polling, explicit retry, non-blocking change', () => {
  it('caps polling total timeout within 20-25 seconds', () => {
    const totalMs = PHOTO_PROCESSING_POLL_DELAYS_MS.reduce((sum, ms) => sum + ms, 0);
    expect(totalMs).toBeGreaterThanOrEqual(20_000);
    expect(totalMs).toBeLessThanOrEqual(25_000);
  });

  it('surfaces real retry error on Verificar estado and recovers on explicit Reintentar procesamiento', async () => {
    const changingState: OnboardingState = {
      stage: 'complete',
      canParticipate: true,
      canRetry: true,
      photoVersion: '44444444-4444-4444-8444-444444444444',
      photoOperationId: VERSION,
    } as unknown as OnboardingState;

    const processingOp: PhotoOperation = {
      operationId: VERSION,
      photoVersion: VERSION,
      state: 'processing',
      presentation: { kind: 'none', alt: '', photoVersion: null },
      error: null,
    };

    const readyOp: PhotoOperation = {
      operationId: VERSION,
      photoVersion: VERSION,
      state: 'ready',
      presentation: { kind: 'none', alt: '', photoVersion: null },
      error: null,
    };

    let explicitRetryCount = 0;
    const invoke = vi.spyOn(ports, 'invoke').mockImplementation((async (op: string, input?: unknown) => {
      if (op === 'auth.getState') return { ok: true, data: ELIGIBLE };
      if (op === 'photo.getRules') return { ok: true, data: RULES };
      if (op === 'onboarding.getState') return { ok: true, data: changingState };
      if (op === 'photo.getOperation') {
        const retry = Boolean((input as { retryProcess?: unknown } | undefined)?.retryProcess);
        if (!retry) return { ok: true, data: processingOp };
        explicitRetryCount += 1;
        if (explicitRetryCount === 1) return failure('SERVICE_ERROR', true);
        return { ok: true, data: readyOp };
      }
      return failure('BACKEND_NOT_READY');
    }) as Ports['invoke']);

    await renderSettled(<AppProvider><PhotoPipeline /></AppProvider>);

    // User already has active photo -> non-blocking CTA is visible immediately while processing
    expect(await screen.findByRole('button', { name: /Seguir en Chactivo/i })).toBeInTheDocument();
    expect(screen.getByText(/Tu foto anterior sigue visible mientras preparamos la nueva/i)).toBeInTheDocument();

    // Click "Verificar estado" -> triggers retryProcess: true, surfaces error immediately (no infinite spinner)
    fireEvent.click(screen.getByRole('button', { name: /Verificar estado/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Reintentar procesamiento/i })).toBeInTheDocument());
    expect(screen.getByRole('button', { name: /Seguir en Chactivo/i })).toBeInTheDocument();

    // Explicit retry recovers and reaches ready confirmation
    fireEvent.click(screen.getByRole('button', { name: /Reintentar procesamiento/i }));
    await waitFor(() => expect(screen.getByText('¡Tu nueva fotografía quedó guardada!')).toBeInTheDocument());

    const getOpCalls = invoke.mock.calls.filter(([op]) => op === 'photo.getOperation');
    expect(getOpCalls.some(([, arg]) => (arg as { retryProcess?: boolean })?.retryProcess === true)).toBe(true);
  });

  it('allows user to continue navigating to /perfil without waiting when changing an active photo', async () => {
    const changingState: OnboardingState = {
      stage: 'complete',
      canParticipate: true,
      canRetry: true,
      photoVersion: '44444444-4444-4444-8444-444444444444',
      photoOperationId: VERSION,
    } as unknown as OnboardingState;

    const processingOp: PhotoOperation = {
      operationId: VERSION,
      photoVersion: VERSION,
      state: 'processing',
      presentation: { kind: 'none', alt: '', photoVersion: null },
      error: null,
    };

    vi.spyOn(ports, 'invoke').mockImplementation((async (op: string) => {
      if (op === 'auth.getState') return { ok: true, data: ELIGIBLE };
      if (op === 'photo.getRules') return { ok: true, data: RULES };
      if (op === 'onboarding.getState') return { ok: true, data: changingState };
      if (op === 'photo.getOperation') return { ok: true, data: processingOp };
      return failure('BACKEND_NOT_READY');
    }) as Ports['invoke']);

    await renderSettled(<AppProvider><PhotoPipeline /></AppProvider>);
    const continueBtn = await screen.findByRole('button', { name: /Seguir en Chactivo/i });
    fireEvent.click(continueBtn);
    expect(navigateMock).toHaveBeenCalledWith({ to: '/perfil' });
  });
});
