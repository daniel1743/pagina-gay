import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from '@tanstack/react-router';
import { AppProvider } from '@/v2/runtime';
import { Assistant, ASSISTANT_SOFT_TURN_LIMIT } from '@/components/v2/Assistant';
import type { AssistantPorts } from '@/proposals/assistant';
import { failure } from '@/contracts/runtime';
import { Route as landingRoute } from '@/routes/index';
import { renderSettled } from './render-settled';

afterEach(async () => { await act(async () => {}); cleanup(); });

function mount(node: React.ReactNode, withLanding = false) {
  const rootRoute = createRootRoute({ component: Outlet });
  const index = createRoute({ getParentRoute: () => rootRoute, path: '/', component: withLanding ? landingRoute.options.component : () => <>{node}</> });
  const stub = (p: string) => createRoute({ getParentRoute: () => rootRoute, path: p, component: () => null });
  const router = createRouter({ routeTree: rootRoute.addChildren([index, stub('/entrar'), stub('/crear-cuenta')]), history: createMemoryHistory({ initialEntries: ['/'] }) });
  return renderSettled(<AppProvider><RouterProvider router={router} /></AppProvider>);
}
const answering: AssistantPorts = { ask: async ({ question }) => ({ ok: true, data: { answer: `R: ${question}`, topic: null } }) };
const ask = async (q: string) => {
  fireEvent.change(screen.getByLabelText('Pregúntale a Chactivo'), { target: { value: q } });
  await act(async () => { fireEvent.submit(screen.getByLabelText('Pregúntale a Chactivo').closest('form')!); });
};

const ROOT = join(__dirname, '..', '..');
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
}

/** Quita comentarios: un `gatePorts(` citado en prosa no es una llamada. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

/** Texto entre los paréntesis de la primera llamada `name(...)`, contando anidamiento. */
function callArguments(source: string, name: string): string | null {
  const code = stripComments(source);
  const start = code.indexOf(`${name}(`);
  if (start < 0) return null;
  const open = start + name.length;
  let depth = 0;
  for (let i = open; i < code.length; i++) {
    if (code[i] === '(') depth += 1;
    else if (code[i] === ')') {
      depth -= 1;
      if (depth === 0) return code.slice(open + 1, i);
    }
  }
  return null;
}

function countOccurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

describe('Revisión 6 — asistente del landing', () => {
  it('assistant_uses_official_BrandFire_not_Lucide_identity', async () => {
    await mount(<Assistant adapter={answering} />);
    expect(document.querySelector('img[src="/favicon-chactivo.svg"]')).not.toBeNull();
    expect(document.querySelector('.lucide-sparkles, .lucide-bot')).toBeNull();
    expect(readFileSync(join(ROOT, 'src/components/v2/Assistant.tsx'), 'utf8')).not.toMatch(/Sparkles|BotIcon/);
  });
  it('landing_reuses_existing_assistant_logic and keyboard submit is preserved', async () => {
    await mount(null, true);
    const input = screen.getByLabelText('Pregúntale a Chactivo');
    fireEvent.change(input, { target: { value: '¿Qué es OPIN?' } });
    await act(async () => { fireEvent.submit(input.closest('form')!); });
    // production adapter fails closed; draft preserved
    await screen.findByText('Esto todavía no está listo.');
    expect((screen.getByLabelText('Pregúntale a Chactivo') as HTMLInputElement).value).toBe('¿Qué es OPIN?');
  });
  it('first_question_keeps the landing mounted instead of hiding hero, shortcuts or footer', async () => {
    await mount(null, true);
    expect(document.querySelector('[data-landing-mode="landing"]')).not.toBeNull();
    await ask('Hola');
    // production adapter fails closed; a failure must never unmount the landing
    await screen.findByText('Esto todavía no está listo.');
    expect(document.querySelector('[data-landing-mode="landing"]')).not.toBeNull();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByLabelText('Funciones de Chactivo')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Legal' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
    const createLinks = screen.getAllByRole('link', { name: 'Crear cuenta' });
    expect(createLinks.length).toBeGreaterThan(0);
    expect(createLinks.every((a) => a.getAttribute('href') === '/crear-cuenta')).toBe(true);
  });
  it('typing_indicator_has_three_dots', async () => {
    const slow: AssistantPorts = { ask: () => new Promise(() => {}) };
    await mount(<Assistant adapter={slow} />);
    await ask('Hola');
    const status = screen.getByRole('status', { name: 'Chactivo está escribiendo' });
    expect(status.querySelectorAll('[data-dot]')).toHaveLength(3);
  });
  it('public_conversation_has_soft_limit of 4 and offers create account and login', async () => {
    expect(ASSISTANT_SOFT_TURN_LIMIT).toBe(4);
    await mount(<Assistant adapter={answering} />);
    for (let i = 1; i <= 4; i++) await ask(`P${i}`);
    expect(screen.getByLabelText('Pregúntale a Chactivo')).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Crear cuenta' })).toHaveAttribute('href', '/crear-cuenta');
    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute('href', '/entrar');
  });
  it('soft limit is configurable', async () => {
    await mount(<Assistant adapter={answering} softTurnLimit={2} />);
    await ask('P1'); expect(screen.getByLabelText('Pregúntale a Chactivo')).not.toBeDisabled();
    await ask('P2'); expect(screen.getByLabelText('Pregúntale a Chactivo')).toBeDisabled();
  });
  it('assistant_does_not_bypass_auth: CTAs only link to real auth routes', () => {
    const src = readFileSync(join(ROOT, 'src/components/v2/Assistant.tsx'), 'utf8');
    const targets = [...src.matchAll(/to="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(targets)).toEqual(new Set(['/crear-cuenta', '/entrar', '/']));
    expect(src).not.toMatch(/localStorage|sessionStorage|auth\.signIn/);
  });
  it('reduced_motion_is_respected', () => {
    const src = readFileSync(join(ROOT, 'src/components/v2/Assistant.tsx'), 'utf8');
    expect(src).toMatch(/useReducedMotion\(\)/);
    expect(src).toMatch(/reduce \? undefined/);
  });
  it('error state keeps draft and offers retry', async () => {
    const failing: AssistantPorts = { ask: async () => failure('SERVICE_ERROR', true) };
    await mount(<Assistant adapter={failing} />);
    await ask('¿Y las salas?');
    expect(screen.getByRole('button', { name: /Reintentar/ })).toBeInTheDocument();
    expect((screen.getByLabelText('Pregúntale a Chactivo') as HTMLInputElement).value).toBe('¿Y las salas?');
  });
});

describe('Revisión 6 — aislamiento del Visual Review Harness', () => {
  const productionFiles = walk(join(ROOT, 'src')).filter((f) => /\.(tsx?|css)$/.test(f) && !f.includes(`${join('src', 'review')}`) && !f.includes(join('src', 'test')));
  it('review_entry_not_reachable_from_production_router', () => {
    const tree = readFileSync(join(ROOT, 'src/routeTree.gen.ts'), 'utf8');
    expect(tree).not.toMatch(/review/i);
    expect(walk(join(ROOT, 'src/routes')).some((f) => /review/i.test(f))).toBe(false);
  });
  it('review_fixtures_not_imported_by_production_entry', () => {
    for (const f of productionFiles) expect(readFileSync(f, 'utf8'), f).not.toMatch(/['"](@\/review|\.\.?\/(\.\.\/)*review)\b/);
  });
  it('harness is served only by the dev server (apply: serve)', () => {
    const plugin = readFileSync(join(ROOT, 'scripts/review-harness-plugin.ts'), 'utf8');
    expect(plugin).toMatch(/apply: "serve"/);
  });
  it('review_harness_makes_zero_remote_calls', () => {
    for (const f of walk(join(ROOT, 'src/review')).filter((p) => /\.tsx?$/.test(p))) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/\bfetch\(|XMLHttpRequest|WebSocket|EventSource|supabase|firebase|localStorage/i);
    }
  });
  it('production composition keeps createUnavailablePorts', () => {
    const source = readFileSync(join(ROOT, 'src/v2/runtime.tsx'), 'utf8');
    // La propiedad que este guard protege no es una cadena: es que el adaptador
    // base siga siendo el fail-closed y que TODO lo demás —hoy los dos bytes de
    // foto que sirve `/api/photo/*`— quede POR DEBAJO del gate de capacidad.
    // Se mira el argumento real de `gatePorts(...)`, no el archivo entero: así un
    // cambio que adjunte un adaptador por fuera del gate rompe el test aunque las
    // palabras «createUnavailablePorts» sigan apareciendo en otra línea.
    const gated = callArguments(source, 'gatePorts');
    expect(gated, 'runtime.tsx no compone nada con gatePorts(...)').not.toBeNull();
    expect(gated).toContain('createUnavailablePorts()');
    expect(gated).toContain('attachPhotoRuntimePorts(');
    // Nada de foto puede aplicarse fuera del gate: el conteo global tiene que
    // coincidir con el que hay dentro de `gatePorts(...)`.
    expect(countOccurrences(source, 'attachPhotoRuntimePorts(')).toBe(
      countOccurrences(gated ?? '', 'attachPhotoRuntimePorts('),
    );
    expect(source).not.toMatch(/createSdkPorts|createFixturePorts|createSupabasePorts/);
  });
});
