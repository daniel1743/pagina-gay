import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from '@tanstack/react-router';
import { AppProvider } from '@/v2/runtime';
import { Assistant } from '@/components/v2/Assistant';
import { assistantPorts, type AssistantPorts } from '@/proposals/assistant';
import { gateAssistantPorts } from '@/proposals/assistantAvailability';
import {
  ASSISTANT_API_VERSION,
  ASSISTANT_KB_VERSION,
  ASSISTANT_RESET_SCOPE,
  ASSISTANT_RULESET_VERSION,
  PROVISIONAL_HISTORY_LIMITS,
  buildAssistantHistory,
  createAssistantAskInput,
  createAssistantAskRequest,
  createConversationId,
  isAssistantSuccess,
  type AssistantAskError,
  type AssistantAskRequest,
  type AssistantAskResponse,
  type AssistantAskSuccess,
  type AssistantAskUnavailable,
} from '@/proposals/assistantContract';
import { renderSettled } from './render-settled';

afterEach(async () => { await act(async () => {}); cleanup(); });

const ROOT = join(__dirname, '..', '..');

const request = (over: Partial<AssistantAskRequest> = {}): AssistantAskRequest =>
  createAssistantAskRequest({ clientMutationId: 'm-1', conversationId: 'conv-1', question: '¿Qué es Chactivo?', turns: [], ...over });

function mount(node: React.ReactNode) {
  const rootRoute = createRootRoute({ component: Outlet });
  const index = createRoute({ getParentRoute: () => rootRoute, path: '/', component: () => <>{node}</> });
  const stub = (p: string) => createRoute({ getParentRoute: () => rootRoute, path: p, component: () => null });
  const router = createRouter({ routeTree: rootRoute.addChildren([index, stub('/entrar'), stub('/crear-cuenta')]), history: createMemoryHistory({ initialEntries: ['/'] }) });
  return renderSettled(<AppProvider><RouterProvider router={router} /></AppProvider>);
}

const ask = async (q: string) => {
  fireEvent.change(screen.getByLabelText('Pregúntale a Chactivo'), { target: { value: q } });
  await act(async () => { fireEvent.submit(screen.getByLabelText('Pregúntale a Chactivo').closest('form')!); });
};

/** Respuesta exhaustiva: si aparece un `status` nuevo, esto deja de compilar. */
function statusOf(r: AssistantAskResponse): string {
  switch (r.status) {
    case 'success': return `success:${r.safety.status}`;
    case 'unavailable': return `unavailable:${r.reason}`;
    case 'turn_limit': return `turn_limit:${r.limit.remaining}`;
    case 'rate_limited': return `rate_limited:${r.code}`;
    case 'validation_error': return `validation_error:${r.code}`;
    case 'safety_refusal': return `safety_refusal:${r.safety.status}`;
    case 'failure': return `failure:${r.code}`;
  }
}

describe('G2 — request', () => {
  it('request_is_valid_and_carries_only_the_agreed_fields', () => {
    const r = request();
    expect(Object.keys(r).sort()).toEqual([
      'channel', 'clientContractVersion', 'clientMutationId', 'conversationId',
      'expectedKbVersion', 'expectedRulesetVersion', 'history', 'locale', 'question',
    ]);
    expect(r.locale).toBe('es');
    expect(r.channel).toBe('landing');
    expect(r.clientContractVersion).toBe(ASSISTANT_API_VERSION);
    expect(r.expectedKbVersion).toBe(ASSISTANT_KB_VERSION);
    expect(r.expectedRulesetVersion).toBe(ASSISTANT_RULESET_VERSION);
    // Nada de identidad, sesión de auth, PII ni claves: el contrato no las pide.
    expect(JSON.stringify(r)).not.toMatch(/email|user_id|token|secret|apiKey|password/i);
  });

  it('history_is_bounded_by_data_not_by_the_type', () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ role: i % 2 === 0 ? ('user' as const) : ('assistant' as const), text: `t${i}` }));
    const history = buildAssistantHistory(many);
    expect(history.length).toBeLessThanOrEqual(PROVISIONAL_HISTORY_LIMITS.maxTurns);
    expect(history.at(-1)?.text).toBe('t19');

    const big = buildAssistantHistory([{ role: 'user', text: 'x'.repeat(5000) }]);
    expect(big[0]?.text.length).toBe(PROVISIONAL_HISTORY_LIMITS.maxCharsPerTurn);

    // El límite es configuración: se puede endurecer sin cambiar los tipos.
    expect(buildAssistantHistory(many, { maxTurns: 2, maxCharsPerTurn: 10, maxTotalChars: 20 }).length).toBe(2);

    const bound = createAssistantAskInput({ conversationId: 'c', question: 'q', turns: many });
    expect(bound.history.length).toBeLessThanOrEqual(PROVISIONAL_HISTORY_LIMITS.maxTurns);
  });
});

describe('G2 — response', () => {
  it('success_response_carries_answer_versions_safety_and_limit', () => {
    const ok: AssistantAskSuccess = {
      status: 'success',
      answer: 'Chactivo es una app para conversar.',
      topic: 'que_es',
      kbVersion: ASSISTANT_KB_VERSION,
      rulesetVersion: ASSISTANT_RULESET_VERSION,
      productTruthVersion: 'product-truth-v1',
      knowledgeState: 'SUPPORTED',
      safety: { status: 'ok', risk: 'none', reasonCode: null },
      suggestedAction: { kind: 'create_account' },
      nextAction: { kind: 'CREATE_ACCOUNT' },
      limit: { remaining: 2, limit: 4, resetAt: null },
      requestId: 'req-1',
    };
    expect(isAssistantSuccess(ok)).toBe(true);
    expect(statusOf(ok)).toBe('success:ok');
    expect(ok.limit?.remaining).toBe(2);
  });

  it('errors_are_structured_and_discriminated_by_status', () => {
    const responses: AssistantAskError[] = [
      { status: 'unavailable', reason: 'backend_not_ready', message: 'Pronto.', retryable: false, requestId: null },
      {
        status: 'turn_limit',
        limit: { remaining: 0, limit: 4, resetAt: null },
        suggestedAction: { kind: 'sign_in' },
        nextAction: { kind: 'NONE' },
        message: 'Límite.',
        requestId: 'req-2',
      },
      {
        status: 'rate_limited',
        code: 'too_many_requests',
        retryAfterSeconds: null,
        message: 'Demasiadas peticiones.',
        nextAction: { kind: 'NONE' },
        requestId: null,
      },
      { status: 'validation_error', code: 'too_large', field: 'question', message: 'Demasiado largo.', retryable: false, requestId: null },
      {
        status: 'safety_refusal',
        answer: 'No puedo ayudar con eso.',
        topic: 'fuera_de_tema',
        kbVersion: ASSISTANT_KB_VERSION,
        productTruthVersion: 'product-truth-v1',
        safety: { status: 'refused', risk: 'abuse', reasonCode: 'abuse' },
        nextAction: { kind: 'STOP_CONVERSION' },
        requestId: 'req-3',
      },
      { status: 'failure', code: 'provider_unavailable', message: 'Fallo.', retryable: true, requestId: null },
    ];
    expect(responses.map(statusOf)).toEqual([
      'unavailable:backend_not_ready',
      'turn_limit:0',
      'rate_limited:too_many_requests',
      'validation_error:too_large',
      'safety_refusal:refused',
      'failure:provider_unavailable',
    ]);
    // Un error nunca se disfraza de `success`: `AssistantAskError` lo excluye por tipo.
    const errors: AssistantAskError[] = responses;
    expect(errors).toHaveLength(6);
  });

  it('unavailable_is_fail_closed_in_the_production_composition', async () => {
    const r = await assistantPorts.ask(request({ clientMutationId: 'm-9' }));
    expect(r.ok).toBe(false);
    if (r.ok) throw new Error('unreachable');
    expect(r.code).toBe('BACKEND_NOT_READY');
    const wire: AssistantAskUnavailable = { status: 'unavailable', reason: 'backend_not_ready', message: 'Pronto.', retryable: false, requestId: null };
    expect(statusOf(wire)).toBe('unavailable:backend_not_ready');
  });
});

describe('G2 — límite y reset', () => {
  it('turn_limit_is_representable_and_reaches_the_ui', async () => {
    const capped: AssistantPorts = {
      ask: async () => ({ ok: true, data: { answer: 'R: respuesta', topic: 'gratis', limit: { remaining: 0, limit: 4, resetAt: null } } }),
    };
    await mount(<Assistant adapter={capped} />);
    await ask('¿Es gratis?');
    await screen.findByText('R: respuesta');
    expect(screen.getByLabelText('Pregúntale a Chactivo')).toBeDisabled();
    const createLinks = screen.getAllByRole('link', { name: 'Crear cuenta' });
    expect(createLinks.length).toBeGreaterThanOrEqual(1);
    expect(createLinks.every((a) => a.getAttribute('href') === '/crear-cuenta')).toBe(true);
  });

  it('client_reset_is_not_a_server_reset', async () => {
    expect(ASSISTANT_RESET_SCOPE).toBe('visual_only');
    // El contrato no expone ninguna señal de reset: no hay campo que lo pida.
    expect(Object.keys(createAssistantAskInput({ conversationId: 'c', question: 'q', turns: [] }))).not.toContain('reset');
    expect(createConversationId()).not.toBe(createConversationId());

    const calls: string[] = [];
    const capped: AssistantPorts = {
      ask: async ({ question }) => { calls.push(question); return { ok: true, data: { answer: 'R: respuesta', topic: null, limit: { remaining: 0, limit: 1, resetAt: null } } }; },
    };
    await mount(<Assistant adapter={capped} />);
    await ask('P1');
    await screen.findByText('R: respuesta');

    // Reset visual: desaparece el hilo, pero el límite del servidor sigue vigente.
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Volver al landing' })); });
    expect(calls).toEqual(['P1']);
    expect(screen.queryByText('R: respuesta')).toBeNull();
    expect(screen.getByLabelText('Pregúntale a Chactivo')).toBeDisabled();
    expect(screen.getByText(/Por aquí ya te conté lo esencial/)).toBeInTheDocument();
  });
});

describe('G2 — capability gate', () => {
  it('typed_adapter_does_not_bypass_the_capability_gate', async () => {
    const spy = vi.fn(async () => ({ ok: true as const, data: { answer: 'NO DEBE LLEGAR', topic: null } }));
    // Cumple el contrato al 100% y aun así no se activa: el gate exige certificación.
    const conforming: AssistantPorts = { ask: spy };
    const gated = gateAssistantPorts(conforming);
    expect((await gated.ask(request({ clientMutationId: 'm-4' }))).ok).toBe(false);
    expect(spy).not.toHaveBeenCalled();

    // La composición de producción también está gateada.
    const src = readFileSync(join(ROOT, 'src/proposals/assistant.ts'), 'utf8');
    expect(src).toMatch(/gateAssistantPorts\(createUnavailableAssistantPorts\(\)\)/);
  });
});

describe('G2 — superficie y copy', () => {
  it('assistant_contract_surface_makes_no_network_calls_and_duplicates_no_canonical_copy', () => {
    for (const f of ['src/proposals/assistantContract.ts', 'src/proposals/assistant.ts', 'src/proposals/assistantAvailability.ts', 'src/components/v2/Assistant.tsx']) {
      const src = readFileSync(join(ROOT, f), 'utf8');
      expect(src, f).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|\baxios\b|supabaseClient/i);
      expect(src, f).not.toMatch(/localStorage|sessionStorage/);
      expect(src, f).not.toMatch(/api[_-]?key|VITE_[A-Z_]*(KEY|SECRET|TOKEN)/i);
      expect(src, f).not.toMatch(/https?:\/\//);
    }
    // Las respuestas canónicas aprobadas viven en el rulebook, no en los tipos.
    const contract = readFileSync(join(ROOT, 'src/proposals/assistantContract.ts'), 'utf8');
    expect(contract).not.toMatch(/Crear una cuenta es gratis|Esencias es una sección|asistente automatizado de Chactivo/);
    expect(contract).not.toMatch(/from '@\/contracts/);
  });
});
