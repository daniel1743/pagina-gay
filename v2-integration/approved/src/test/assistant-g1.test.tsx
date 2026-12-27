import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from '@tanstack/react-router';
import { AppProvider } from '@/v2/runtime';
import { Assistant } from '@/components/v2/Assistant';
import {
  assistantPorts,
  ASSISTANT_IDENTITY_STATEMENT,
  ASSISTANT_TOPICS,
  type AssistantPorts,
} from '@/proposals/assistant';
import {
  ASSISTANT_CAPABILITY,
  assistantAllowed,
  gateAssistantPorts,
} from '@/proposals/assistantAvailability';
import { LandingShell, Route as landingRoute } from '@/routes/index';
import { createAssistantAskRequest } from '@/proposals/assistantContract';
import { renderSettled } from './render-settled';

afterEach(async () => { await act(async () => {}); cleanup(); });

const ROOT = join(__dirname, '..', '..');

const req = (clientMutationId: string) =>
  createAssistantAskRequest({ clientMutationId, conversationId: 'conv-g1', question: 'Hola', turns: [] });

function mount(node: React.ReactNode, withLanding = false) {
  const rootRoute = createRootRoute({ component: Outlet });
  const index = createRoute({ getParentRoute: () => rootRoute, path: '/', component: withLanding ? landingRoute.options.component : () => <>{node}</> });
  const stub = (p: string) => createRoute({ getParentRoute: () => rootRoute, path: p, component: () => null });
  const router = createRouter({ routeTree: rootRoute.addChildren([index, stub('/entrar'), stub('/crear-cuenta')]), history: createMemoryHistory({ initialEntries: ['/'] }) });
  return renderSettled(<AppProvider><RouterProvider router={router} /></AppProvider>);
}

function mountShell(conversation: boolean) {
  const rootRoute = createRootRoute({ component: Outlet });
  const index = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => <LandingShell conversation={conversation}><p>tarjeta del asistente</p></LandingShell>,
  });
  const stub = (path: string) => createRoute({ getParentRoute: () => rootRoute, path, component: () => null });
  const router = createRouter({
    routeTree: rootRoute.addChildren([index, stub('/entrar'), stub('/crear-cuenta'), stub('/legal/$slug')]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });
  return renderSettled(<AppProvider><RouterProvider router={router} /></AppProvider>);
}

const ask = async (q: string) => {
  fireEvent.change(screen.getByLabelText('Pregúntale a Chactivo'), { target: { value: q } });
  await act(async () => { fireEvent.submit(screen.getByLabelText('Pregúntale a Chactivo').closest('form')!); });
};

function recordingAdapter() {
  const calls: string[] = [];
  const adapter: AssistantPorts = {
    ask: async ({ question }) => { calls.push(question); return { ok: true, data: { answer: `R: ${question}`, topic: null } }; },
  };
  return { calls, adapter };
}

describe('G1 — landing no se desmonta', () => {
  it('landing_shell_keeps_hero_h1_shortcuts_notice_and_footer_in_both_modes', async () => {
    for (const conversation of [false, true]) {
      await mountShell(conversation);
      expect(document.querySelector('[data-hero-visual]')).not.toBeNull();
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
      expect(screen.getByLabelText('Funciones de Chactivo')).toBeInTheDocument();
      expect(screen.getByText(/Sólo para mayores de 18 años/)).toBeInTheDocument();
      expect(screen.getByRole('navigation', { name: 'Legal' })).toBeInTheDocument();
      expect(screen.getByText('tarjeta del asistente')).toBeInTheDocument();
      const authLinks = screen.getAllByRole('link', { name: /^(Entrar|Iniciar sesión|Crear cuenta)/ });
      expect(authLinks.length).toBeGreaterThanOrEqual(3);
      expect(authLinks.every((a) => ['/entrar', '/crear-cuenta'].includes(a.getAttribute('href') ?? ''))).toBe(true);
      cleanup();
    }
  });

  it('assistant_error_never_unmounts_the_landing', async () => {
    await mount(null, true);
    await ask('¿Y las salas?');
    await screen.findByText('Esto todavía no está listo.');
    expect(document.querySelector('[data-landing-mode="landing"]')).not.toBeNull();
    expect(document.querySelector('[data-hero-visual]')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByLabelText('Funciones de Chactivo')).toBeInTheDocument();
    expect(screen.getByText(/Sólo para mayores de 18 años/)).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Legal' })).toBeInTheDocument();
  });
});

describe('G1 — reset visual', () => {
  it('reset_clears_only_local_ui', async () => {
    const { adapter } = recordingAdapter();
    await mount(<Assistant adapter={adapter} />);
    await ask('P1');
    await screen.findByText('R: P1');
    expect(document.querySelector('[data-assistant-mode="conversation"]')).not.toBeNull();

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Volver al landing' })); });

    expect(screen.queryByText('R: P1')).toBeNull();
    expect(screen.queryByText('P1')).toBeNull();
    expect(document.querySelector('[data-assistant-mode="landing"]')).not.toBeNull();
    expect((screen.getByLabelText('Pregúntale a Chactivo') as HTMLInputElement).value).toBe('');
  });

  it('reset_makes_no_request_and_promises_no_server_reset', async () => {
    const { calls, adapter } = recordingAdapter();
    await mount(<Assistant adapter={adapter} />);
    await ask('P1');
    await screen.findByText('R: P1');

    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Volver al landing' })); });

    // No se llama al adapter: el reset es visual y no reinstaura ningún contador.
    expect(calls).toEqual(['P1']);
    expect(screen.queryByText(/reinici|contador|cuota/i)).toBeNull();
    const src = readFileSync(join(ROOT, 'src/components/v2/Assistant.tsx'), 'utf8');
    expect(src).toMatch(/Reset VISUAL\/LOCAL/);
    expect(src).not.toMatch(/reachable|resetLimit|remaining = 4/);
  });
});

describe('G1 — chips', () => {
  it('chips_send_their_question_through_the_assistant_flow', async () => {
    const { calls, adapter } = recordingAdapter();
    await mount(<Assistant adapter={adapter} />);
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: '¿Es gratis?' })); });
    expect(await screen.findByText('R: ¿Es gratis?')).toBeInTheDocument();
    expect(calls).toEqual(['¿Es gratis?']);
    expect((screen.getByLabelText('Pregúntale a Chactivo') as HTMLInputElement).value).toBe('');
  });

  it('approved_chip_set_matches_the_owner_signoff', () => {
    expect(ASSISTANT_TOPICS.map((t) => t.id)).toEqual([
      'que_es', 'gratis', 'privacidad', 'blur', 'chat', 'opin', 'personas', 'esencias',
    ]);
    expect(ASSISTANT_TOPICS.map((t) => t.label)).toEqual([
      '¿Qué es Chactivo?', '¿Es gratis?', '¿Cómo funciona la privacidad?', '¿Por qué la foto está desenfocada?',
      '¿Cómo funciona el Chat?', '¿Qué es OPIN?', '¿Qué es Personas?', '¿Qué es Esencias?',
    ]);
    expect(ASSISTANT_TOPICS.some((t) => /instalar|notificaciones/i.test(t.question))).toBe(false);
  });
});

describe('G1 — gate de capacidad', () => {
  it('gate_is_closed_by_default', async () => {
    expect(assistantAllowed()).toBe(false);
    expect(assistantAllowed(ASSISTANT_CAPABILITY)).toBe(false);
    expect(ASSISTANT_CAPABILITY.classification).toBe('NOT_IMPLEMENTED_YET');
    const r = await assistantPorts.ask(req('m-1'));
    expect(r.ok).toBe(false);
    if (r.ok) throw new Error('unreachable');
    expect(r.code).toBe('BACKEND_NOT_READY');
  });

  it('an_http_style_adapter_cannot_activate_by_existing', async () => {
    const askSpy = vi.fn(async () => ({ ok: true as const, data: { answer: 'NO DEBE LLEGAR', topic: null } }));
    const inner: AssistantPorts = { ask: askSpy };
    const gated = gateAssistantPorts(inner);
    const blocked = await gated.ask(req('m-2'));
    expect(blocked.ok).toBe(false);
    expect(askSpy).not.toHaveBeenCalled();

    // La activación exige una capacidad certificada con evidencia, no la mera existencia del adapter.
    const certified = gateAssistantPorts(inner, {
      operation: 'assistant.ask',
      classification: 'CERTIFIED_AVAILABLE',
      available: true,
      evidence: 'test-evidence',
    });
    const allowed = await certified.ask(req('m-3'));
    expect(allowed.ok).toBe(true);
    expect(askSpy).toHaveBeenCalledTimes(1);
  });
});

describe('G1 — cero red, copy aprobado', () => {
  it('assistant_surface_makes_no_network_calls', () => {
    const files = [
      'src/components/v2/Assistant.tsx',
      'src/routes/index.tsx',
      'src/proposals/assistant.ts',
      'src/proposals/assistantAvailability.ts',
    ];
    for (const f of files) {
      const src = readFileSync(join(ROOT, f), 'utf8');
      expect(src, f).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|\baxios\b|supabaseClient/i);
      expect(src, f).not.toMatch(/localStorage|sessionStorage/);
      expect(src, f).not.toMatch(/VITE_[A-Z_]*(KEY|SECRET|TOKEN)/);
    }
  });

  it('identity_statement_is_the_approved_literal', () => {
    expect(ASSISTANT_IDENTITY_STATEMENT).toBe(
      'Sí. Soy el asistente automatizado de Chactivo. Te explico cómo funciona la app, pero no soy una persona ni formo parte del equipo de moderación.',
    );
  });
});
