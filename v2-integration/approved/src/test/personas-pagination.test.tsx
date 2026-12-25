import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { renderSettled } from './render-settled';

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>();
  return {
    ...actual,
    Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
    useNavigate: () => vi.fn(),
  };
});

import { AppProvider, ports } from '@/v2/runtime';
import { Route as PersonasRoute } from '@/routes/_app/personas';
import type { Page, PersonVM, ProductRules, Result } from '@/contracts/models';
import { failure } from '@/contracts/runtime';

afterEach(async () => { await act(async () => {}); cleanup(); vi.restoreAllMocks(); });

const RULES: ProductRules = {
  revision: 'r1', opinBody: { min: 1, max: 240 }, commentBody: { min: 1, max: 120 },
  requestMessageMax: 200, pageLimitMax: 2, reactions: [], reportCategories: [], rates: {},
};

function person(id: string, displayName = id): PersonVM {
  return {
    id, displayName, bio: null, city: null,
    photo: { kind: 'none', alt: '', photoVersion: null }, presence: 'offline',
    canOpenProfile: false, canRequestPrivateChat: false, canStartPrivateChat: false,
    canBlock: false, canReport: false,
  };
}

/**
 * Ports falsos mínimos: sólo existe `people.list` paginado por cursor y
 * `app.getRules`. Nada más responde, así que cualquier llamada extra se ve.
 */
function pagedPorts(pages: Record<string, Page<PersonVM>>, overrides: Partial<Record<string, () => Promise<Result<unknown>>>> = {}) {
  const calls: Array<{ operation: string; input: unknown }> = [];
  vi.spyOn(ports, 'invoke').mockImplementation((async (operation: string, input: { cursor: string | null }) => {
    calls.push({ operation, input });
    if (overrides[operation]) return overrides[operation]!();
    if (operation === 'app.getRules') return { ok: true, data: RULES };
    if (operation === 'people.list') {
      const key = input?.cursor ?? 'first';
      const page = pages[key];
      if (!page) return failure('NOT_FOUND');
      return { ok: true, data: page };
    }
    return failure('BACKEND_NOT_READY');
  }) as never);
  return { calls, listCalls: () => calls.filter((c) => c.operation === 'people.list') };
}

const Personas = (PersonasRoute.options as { component: React.FC }).component;

async function renderPersonas() {
  return renderSettled(<AppProvider><Personas /></AppProvider>);
}

describe('Personas · paginación por cursor', () => {
  it('carga_la_segunda_pagina_y_no_duplica_ids', async () => {
    const { listCalls } = pagedPorts({
      first: { items: [person('p1', 'Ana'), person('p2', 'Beto')], nextCursor: 'c2' },
      // La segunda página repite p2 a propósito: el cliente debe deduplicar.
      c2: { items: [person('p2', 'Beto'), person('p3', 'Carla')], nextCursor: null },
    });
    await renderPersonas();

    expect(await screen.findByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('Beto')).toBeInTheDocument();
    expect(screen.queryByText('Carla')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cargar más' }));
    expect(await screen.findByText('Carla')).toBeInTheDocument();

    // Sin duplicados: Beto aparece una sola vez.
    expect(screen.getAllByText('Beto')).toHaveLength(1);
    expect(listCalls().map((c) => (c.input as { cursor: string | null }).cursor)).toEqual([null, 'c2']);
  });

  it('termina_con_un_estado_explicito_cuando_no_hay_mas', async () => {
    pagedPorts({
      first: { items: [person('p1', 'Ana'), person('p2', 'Beto')], nextCursor: 'c2' },
      c2: { items: [person('p3', 'Carla')], nextCursor: null },
    });
    await renderPersonas();

    fireEvent.click(await screen.findByRole('button', { name: 'Cargar más' }));
    await screen.findByText('Carla');

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Cargar más' })).not.toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent('Has visto a todas las personas disponibles.');
  });

  it('un_fallo_al_cargar_mas_no_destruye_la_primera_pagina', async () => {
    pagedPorts({ first: { items: [person('p1', 'Ana'), person('p2', 'Beto')], nextCursor: 'c2' } });
    await renderPersonas();
    await screen.findByText('Ana');

    // La página siguiente falla (el cursor c2 no existe en el mapa).
    fireEvent.click(screen.getByRole('button', { name: 'Cargar más' }));

    expect(await screen.findByText('Contenido no disponible')).toBeInTheDocument();
    // La página anterior sigue intacta y el botón permite reintentar.
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('Beto')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });

  it('la_busqueda_y_los_filtros_siguen_aplicandose_sobre_lo_acumulado', async () => {
    pagedPorts({
      first: { items: [person('p1', 'Ana'), person('p2', 'Beto')], nextCursor: 'c2' },
      c2: { items: [person('p3', 'Ana María')], nextCursor: null },
    });
    await renderPersonas();

    fireEvent.click(await screen.findByRole('button', { name: 'Cargar más' }));
    await screen.findByText('Ana María');

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar personas' }), { target: { value: 'ana' } });
    expect(screen.getByText('Ana')).toBeInTheDocument();
    expect(screen.getByText('Ana María')).toBeInTheDocument();
    expect(screen.queryByText('Beto')).not.toBeInTheDocument();

    // El filtro no vacía lo cargado ni vuelve a pedir páginas.
    expect(screen.queryByRole('button', { name: 'Cargar más' })).not.toBeInTheDocument();
  });
});
