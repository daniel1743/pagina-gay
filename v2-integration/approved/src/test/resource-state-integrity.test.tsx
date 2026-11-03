import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { renderSettled } from './render-settled';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { AppProvider, ports } from '@/v2/runtime';
import { ResourceView } from '@/components/v2/ResourceView';
import { useProposalResource, type ProposalResult } from '@/v2/proposal';
import { failure } from '@/contracts/runtime';
import type { AhoraSummary, Failure, OpinPostVM, ProductRules, ProfileVM, Resource, Result } from '@/contracts/models';
import type { Ports } from '@/contracts/ports';
import { Route } from '@/routes/_app/ahora';
import { PresenceControls } from '@/components/v2/PresenceControls';

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => options,
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

afterEach(async () => { await act(async () => {}); cleanup(); vi.restoreAllMocks(); });

const AhoraPage = (Route as unknown as { component: React.ComponentType }).component;

const RULES: ProductRules = {
  revision: 'test-rules', opinBody: { min: 1, max: 500 }, commentBody: { min: 1, max: 300 },
  requestMessageMax: 300, pageLimitMax: 10, reactions: ['like'], reportCategories: ['spam'], rates: {},
};
const ELIGIBLE = { status: 'eligible', ownProfileId: 'test-only', scopeRevision: 'server-1', onboarding: null };

function populated<T>(data: T): Resource<T> { return { status: 'populated', data, error: null, scopeRevision: 'test-scope' }; }
/** Nested summary resources arrive already classified by the server. */
function emptied<T>(data: T): Resource<T> { return { status: 'empty', data, error: null, scopeRevision: 'test-scope' }; }
function errored<T>(code: Failure['code'], retryable = false): Resource<T> {
  return { status: 'error', data: null, error: failure(code, retryable), scopeRevision: 'test-scope' };
}
function page<T>(items: T[] = []): { items: T[]; nextCursor: null } { return { items, nextCursor: null }; }
function summary(over: Partial<AhoraSummary> = {}): AhoraSummary {
  return { opin: emptied(page()), rooms: emptied(page()), people: emptied(page()), unreadNotifications: populated(0), ...over };
}

type Overrides = Record<string, unknown>;

function stubPorts(summaryResult: Result<AhoraSummary>, over: Overrides = {}) {
  return vi.spyOn(ports, 'invoke').mockImplementation((async (op: string) => {
    if (op in over) return over[op];
    if (op === 'app.getRules') return { ok: true, data: RULES };
    if (op === 'auth.getState') return { ok: true, data: ELIGIBLE };
    if (op === 'requests.list' || op === 'privateChat.list') return { ok: true, data: page() };
    if (op === 'ahora.getSummary') return summaryResult;
    return failure('BACKEND_NOT_READY');
  }) as Ports['invoke']);
}

async function mountAhora(summaryResult: Result<AhoraSummary>, over: Overrides = {}) {
  const invoke = stubPorts(summaryResult, over);
  await renderSettled(<AppProvider><AhoraPage /></AppProvider>);
  await screen.findByRole('heading', { name: 'Salas con conversación' });
  return invoke;
}

/** The panel that owns this heading — never the whole page. */
function panel(name: string): HTMLElement {
  const section = screen.getByRole('heading', { name }).closest('section');
  if (!section) throw new Error(`No section owns the heading "${name}"`);
  return section as HTMLElement;
}

// `PRESENCE_PANEL_P0 = HIDE_UNTIL_CERTIFIED` y `OPIN = HIDE_UNTIL_READY`: el
// único panel que hoy depende de `ahora.getSummary` es el de salas.
const PANELS = ['Salas con conversación'];

function ProposalProbe({ call }: { call: (signal: AbortSignal) => Promise<ProposalResult<{ items: { id: string }[] }>> }) {
  const resource = useProposalResource(call, []);
  return (
    <>
      <p data-testid="proposal-status">{resource.status}</p>
      <ResourceView resource={resource} empty={{ title: 'Aún no hay Esencias' }}>
        {(d) => <p>{`Esencias cargadas: ${d.items.length}`}</p>}
      </ResourceView>
    </>
  );
}

describe('useProposalResource can represent empty', () => {
  it('proposal_empty_result_is_empty_not_a_populated_empty_list', async () => {
    const call = vi.fn(async () => ({ ok: true as const, data: { items: [] } }));
    await renderSettled(<AppProvider><ProposalProbe call={call} /></AppProvider>);
    expect(await screen.findByText('Aún no hay Esencias')).toBeInTheDocument();
    expect(screen.getByTestId('proposal-status')).toHaveTextContent('empty');
    expect(screen.queryByText(/Esencias cargadas/)).not.toBeInTheDocument();
  });

  it('proposal_failure_is_never_rendered_as_empty', async () => {
    const call = vi.fn(async () => failure('BACKEND_NOT_READY'));
    await renderSettled(<AppProvider><ProposalProbe call={call} /></AppProvider>);
    expect(await screen.findByText('Esto todavía no está listo.')).toBeInTheDocument();
    expect(screen.getByTestId('proposal-status')).toHaveTextContent('error');
    expect(screen.queryByText('Aún no hay Esencias')).not.toBeInTheDocument();
  });

  it('proposal_populated_result_still_renders_its_items', async () => {
    const call = vi.fn(async () => ({ ok: true as const, data: { items: [{ id: 'e1' }] } }));
    await renderSettled(<AppProvider><ProposalProbe call={call} /></AppProvider>);
    expect(await screen.findByText('Esencias cargadas: 1')).toBeInTheDocument();
    expect(screen.getByTestId('proposal-status')).toHaveTextContent('populated');
    expect(screen.queryByText('Aún no hay Esencias')).not.toBeInTheDocument();
  });
});

describe('Ahora panels own their resource state', () => {
  it('rooms_error_stays_inside_the_rooms_panel', async () => {
    await mountAhora({ ok: true, data: summary({ rooms: errored('RATE_LIMITED', true), people: errored('BLOCKED') }) });

    const rooms = panel('Salas con conversación');
    await waitFor(() => expect(within(rooms).getByText('Espera antes de volver a intentarlo.')).toBeInTheDocument());
    expect(within(rooms).getByText('No se pudo cargar')).toBeInTheDocument();
    expect(within(rooms).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(within(rooms).queryByText('Acción no disponible')).not.toBeInTheDocument();
    expect(within(rooms).queryByText('No hay salas abiertas')).not.toBeInTheDocument();
  });

  it('presence_panel_is_not_rendered_while_presence_is_uncertified', async () => {
    await mountAhora({ ok: true, data: summary({ people: populated(page([{ id: 'p1', displayName: 'Alguien', presence: 'online' } as unknown as ProfileVM])) }) });

    // Con `presence.*` sin certificar no se anuncia «Disponibles ahora»: un
    // «en línea» inventado es justo la promesa que este lanzamiento retira.
    expect(screen.queryByRole('heading', { name: 'Disponibles ahora' })).not.toBeInTheDocument();
    expect(screen.queryByText('Nadie disponible ahora')).not.toBeInTheDocument();
    expect(screen.queryByText('Alguien')).not.toBeInTheDocument();
  });

  it('presence_controls_say_the_service_is_pending_instead_of_a_control_that_cannot_work', async () => {
    // Sin `presence.*` certificada no se ofrece «Activar presencia»: el control
    // no haría nada. La sala lo dice y no invoca ninguna operación de presencia.
    const invoke = vi.spyOn(ports, 'invoke').mockResolvedValue(failure('BACKEND_NOT_READY'));
    await renderSettled(<AppProvider><PresenceControls roomId="test-room" /></AppProvider>);

    expect(await screen.findByText('La presencia en salas se activará cuando el servicio esté certificado.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Activar presencia' })).not.toBeInTheDocument();
    expect(invoke.mock.calls.filter(([op]) => String(op).startsWith('presence.'))).toHaveLength(0);
  });

  it('opin_section_is_not_rendered_while_opin_is_hidden', async () => {
    await mountAhora({ ok: true, data: summary({ opin: populated(page([{ id: 'o1', content: 'test-only' } as unknown as OpinPostVM])) }) });

    expect(screen.queryByRole('heading', { name: 'OPIN para ti' })).not.toBeInTheDocument();
    expect(screen.queryByText('test-only')).not.toBeInTheDocument();
    expect(within(panel('Salas con conversación')).getByText('No hay salas abiertas')).toBeInTheDocument();
  });

  it('summary_failure_is_not_reused_as_each_panel_error_or_emptiness', async () => {
    const invoke = await mountAhora(failure('SERVICE_ERROR', true));
    await waitFor(() => expect(screen.getAllByText('Aún no disponible')).toHaveLength(PANELS.length));

    for (const name of PANELS) {
      const p = panel(name);
      expect(within(p).getByText('Aún no disponible')).toBeInTheDocument();
      expect(within(p).queryByText('No se pudo cargar')).not.toBeInTheDocument();
      expect(within(p).queryByText('No se pudo completar la operación.')).not.toBeInTheDocument();
    }
    expect(screen.queryByText('Nadie disponible ahora')).not.toBeInTheDocument();
    expect(screen.queryByText('Aún no hay OPIN')).not.toBeInTheDocument();
    expect(screen.queryByText('No hay salas abiertas')).not.toBeInTheDocument();

    // The retry offered by a panel is real: it re-invokes the summary read.
    const summaryCalls = () => invoke.mock.calls.filter(([op]) => op === 'ahora.getSummary').length;
    const before = summaryCalls();
    expect(before).toBeGreaterThan(0);
    fireEvent.click(within(panel('Salas con conversación')).getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(summaryCalls()).toBe(before + 1));
  });

  it('non_retryable_summary_failure_offers_no_retry', async () => {
    await mountAhora(failure('FORBIDDEN'));
    await waitFor(() => expect(screen.getAllByText('Aún no disponible')).toHaveLength(PANELS.length));
    for (const name of PANELS) expect(within(panel(name)).queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
  });
});

describe('No silent retry no-ops', () => {
  const ROOT = join(__dirname, '..', '..');
  function walk(dir: string): string[] {
    return readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  }
  const NOOP = [/retry\s*:\s*\(\s*\)\s*=>\s*\{\s*\}/, /retry\s*\?\?\s*\(\s*\)\s*=>\s*\{\s*\}/];

  it('no source file assigns an empty retry function', () => {
    const testDir = join(ROOT, 'src', 'test');
    const sources = walk(join(ROOT, 'src')).filter((f) => /\.tsx?$/.test(f) && !f.startsWith(testDir));
    expect(sources.length).toBeGreaterThan(50);
    const offenders = sources.filter((f) => { const text = readFileSync(f, 'utf8'); return NOOP.some((re) => re.test(text)); });
    expect(offenders).toEqual([]);
  });

  it('Ahora never passes the summary resource itself to a panel', () => {
    const ahora = readFileSync(join(ROOT, 'src/routes/_app/ahora.tsx'), 'utf8');
    expect(ahora).not.toMatch(/\.\.\.summary\s*,\s*data:\s*null/);
    expect(ahora).not.toMatch(/resource=\{summary\}/);
    expect(ahora).not.toMatch(/retry:\s*\(\)\s*=>\s*\{\s*\}/);
  });
});
