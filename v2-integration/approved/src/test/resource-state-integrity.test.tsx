import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { renderSettled } from './render-settled';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { AppProvider, ports } from '@/v2/runtime';
import { ResourceView } from '@/components/v2/ResourceView';
import { useProposalResource, type ProposalResult } from '@/v2/proposal';
import { failure } from '@/contracts/runtime';
import type { OpinPostVM, ProductRules, ProfileVM } from '@/contracts/models';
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

function page<T>(items: T[] = []): { items: T[]; nextCursor: null } { return { items, nextCursor: null }; }

type Overrides = Record<string, unknown>;

function stubPorts(over: Overrides = {}) {
  return vi.spyOn(ports, 'invoke').mockImplementation((async (op: string) => {
    if (op in over) return over[op];
    if (op === 'app.getRules') return { ok: true, data: RULES };
    if (op === 'auth.getState') return { ok: true, data: ELIGIBLE };
    if (op === 'profile.getOwn') return { ok: true, data: { id: 'me', displayName: 'Daniel', photo: { kind: 'none' } } as unknown as ProfileVM };
    if (op === 'people.list' || op === 'rooms.list') return { ok: true, data: page() };
    if (op === 'requests.list' || op === 'privateChat.list') return { ok: true, data: page() };
    return failure('BACKEND_NOT_READY');
  }) as Ports['invoke']);
}

async function mountAhora(over: Overrides = {}) {
  const invoke = stubPorts(over);
  await renderSettled(<AppProvider><AhoraPage /></AppProvider>);
  await screen.findByRole('heading', { name: 'Salas de chat' });
  return invoke;
}

/** The panel that owns this heading — never the whole page. */
function panel(name: string): HTMLElement {
  const section = screen.getByRole('heading', { name }).closest('section');
  if (!section) throw new Error(`No section owns the heading "${name}"`);
  return section as HTMLElement;
}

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
  it('hides_the_now_rooms_card_when_only_one_room_exists', async () => {
    stubPorts({
      'rooms.list': { ok: true, data: page([{ id: 'principal', title: 'Principal', description: 'Sala abierta' }]) },
    });
    await renderSettled(<AppProvider><AhoraPage /></AppProvider>);

    await screen.findByRole('heading', { name: 'Esencias' });
    expect(screen.queryByRole('heading', { name: 'Salas de chat' })).not.toBeInTheDocument();
  });

  it('rooms_error_stays_inside_the_rooms_panel', async () => {
    const invoke = await mountAhora({
      'rooms.list': failure('RATE_LIMITED', true),
      'people.list': failure('BLOCKED'),
    });

    const rooms = panel('Salas de chat');
    await waitFor(() => expect(within(rooms).getByText('Espera antes de volver a intentarlo.')).toBeInTheDocument());
    expect(within(rooms).getByText('No se pudo cargar')).toBeInTheDocument();
    expect(within(rooms).getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
    expect(within(rooms).queryByText('Acción no disponible')).not.toBeInTheDocument();
    expect(within(rooms).queryByText('No hay salas abiertas')).not.toBeInTheDocument();

    const roomCalls = () => invoke.mock.calls.filter(([op]) => op === 'rooms.list').length;
    const before = roomCalls();
    expect(before).toBeGreaterThan(0);
    fireEvent.click(within(rooms).getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(roomCalls()).toBe(before + 1));
  });

  it('presence_indicators_are_not_rendered_while_presence_is_uncertified', async () => {
    await mountAhora({
      'people.list': { ok: true, data: page([{ id: 'p1', displayName: 'Alguien', presence: 'online', photo: { kind: 'none' }, canOpenProfile: true } as unknown as ProfileVM]) },
    });

    expect(screen.queryByRole('heading', { name: 'Disponibles ahora' })).not.toBeInTheDocument();
    expect(screen.queryByText('En línea')).not.toBeInTheDocument();
    expect(screen.getAllByText('Alguien').length).toBeGreaterThan(0);
  });

  it('presence_controls_say_the_service_is_pending_instead_of_a_control_that_cannot_work', async () => {
    const invoke = vi.spyOn(ports, 'invoke').mockResolvedValue(failure('BACKEND_NOT_READY'));
    await renderSettled(<AppProvider><PresenceControls roomId="test-room" /></AppProvider>);

    expect(await screen.findByText('La presencia en salas se activará cuando el servicio esté certificado.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Activar presencia' })).not.toBeInTheDocument();
    expect(invoke.mock.calls.filter(([op]) => String(op).startsWith('presence.'))).toHaveLength(0);
  });

  it('opin_section_is_not_rendered_while_opin_is_hidden', async () => {
    const invoke = await mountAhora({
      'opin.list': { ok: true, data: page([{ id: 'o1', content: 'test-only' } as unknown as OpinPostVM]) },
    });

    expect(screen.queryByRole('heading', { name: 'Lo último en OPIN' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'OPIN para ti' })).not.toBeInTheDocument();
    expect(screen.queryByText('test-only')).not.toBeInTheDocument();
    expect(within(panel('Salas de chat')).getByText('No hay salas abiertas')).toBeInTheDocument();
    expect(invoke.mock.calls.filter(([op]) => op === 'opin.list')).toHaveLength(0);
  });

  it('non_retryable_rooms_failure_offers_no_retry', async () => {
    await mountAhora({ 'rooms.list': failure('FORBIDDEN') });
    const rooms = panel('Salas de chat');
    await waitFor(() => expect(within(rooms).getByText('Contenido no disponible')).toBeInTheDocument());
    expect(within(rooms).queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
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
