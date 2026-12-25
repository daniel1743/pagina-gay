import { QueryClient } from '@tanstack/react-query';
import { createRouter, isRedirect, rootRouteId } from '@tanstack/react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, screen } from '@testing-library/react';

import { routeTree } from '@/routeTree.gen';
import { renderSettled } from './render-settled';
import { AppProvider } from '@/v2/runtime';
import { EligibilityGate } from '@/components/v2/EligibilityGate';

// Routing real: sólo se sustituye `useNavigate` para poder montar el guard sin
// un RouterProvider. `createRouter`, `redirect` e `isRedirect` siguen siendo los reales.
vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>();
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  };
});

afterEach(async () => { await act(async () => {}); cleanup(); });

function makeRouter() {
  return createRouter({ routeTree, context: { queryClient: new QueryClient() } });
}

/** Route id final que resuelve el router para una URL; `rootRouteId` significa 404. */
function resolve(path: string) {
  const matches = makeRouter().matchRoutes(path);
  const leaf = matches.at(-1);
  return { ids: matches.map((m) => m.routeId), id: leaf?.routeId, params: leaf?.params ?? {} };
}

/**
 * Las 49 rutas del árbol: el root, el layout `_app`, las 29 rutas de negocio y
 * las 18 rutas públicas preservadas de V1 (landings regionales, FAQ y normas).
 * Una fila por URL real; los dinámicos usan valores de ejemplo realistas.
 */
const ROUTES: { path: string; id: string }[] = [
  { path: '/', id: '/' },
  { path: '/crear-cuenta', id: '/crear-cuenta' },
  { path: '/entrar', id: '/entrar' },
  { path: '/recuperar', id: '/recuperar' },
  { path: '/restablecer', id: '/restablecer' },
  { path: '/auth/callback', id: '/auth/callback' },
  { path: '/incorporacion', id: '/incorporacion/' },
  { path: '/incorporacion/foto', id: '/incorporacion/foto' },
  { path: '/legal/privacidad', id: '/legal/$slug' },
  { path: '/ahora', id: '/_app/ahora' },
  { path: '/opin', id: '/_app/opin/' },
  { path: '/opin/new', id: '/_app/opin/new' },
  { path: '/opin/opin-1', id: '/_app/opin/$opinId' },
  { path: '/esencias', id: '/_app/esencias/' },
  { path: '/esencias/esencia-1', id: '/_app/esencias/$essenceId' },
  { path: '/chat', id: '/_app/chat/' },
  { path: '/chat/salas', id: '/_app/chat/salas/' },
  { path: '/chat/salas/sala-1', id: '/_app/chat/salas/$threadId' },
  { path: '/chat/privados', id: '/_app/chat/privados/' },
  { path: '/chat/privados/hilo-1', id: '/_app/chat/privados/$threadId' },
  { path: '/chat/solicitudes', id: '/_app/chat/solicitudes' },
  { path: '/personas', id: '/_app/personas' },
  { path: '/u/persona-1', id: '/_app/u/$personId' },
  { path: '/perfil', id: '/_app/perfil' },
  { path: '/notificaciones', id: '/_app/notificaciones' },
  { path: '/ajustes/apariencia', id: '/_app/ajustes/$section' },
  { path: '/ajustes/privacidad', id: '/_app/ajustes/$section' },
  { path: '/soporte', id: '/_app/soporte/' },
  { path: '/soporte/nuevo', id: '/_app/soporte/nuevo' },
  { path: '/soporte/ticket-1', id: '/_app/soporte/$ticketId' },
  // Preservación SEO de V1: landings estáticas con path propio (sin `_app`).
  { path: '/global', id: '/global' },
  { path: '/santiago', id: '/santiago' },
  { path: '/mas-30', id: '/mas-30' },
  { path: '/faq', id: '/faq' },
  { path: '/normas-comunidad', id: '/normas-comunidad' },
  { path: '/chat-gay-chile', id: '/chat-gay-chile' },
  { path: '/es', id: '/es/' },
  { path: '/es/madrid', id: '/es/madrid' },
  { path: '/mx', id: '/mx/' },
  { path: '/mx/cdmx', id: '/mx/cdmx' },
  { path: '/ar', id: '/ar/' },
  { path: '/ar/buenos-aires', id: '/ar/buenos-aires' },
  { path: '/br', id: '/br/' },
  { path: '/br/sao-paulo', id: '/br/sao-paulo' },
  // Editorial institucional y confianza V2 (CHACTIVO_V2_EDITORIAL_TRUST_R1).
  { path: '/sobre-chactivo', id: '/sobre-chactivo' },
  { path: '/como-funciona', id: '/como-funciona' },
  { path: '/contacto', id: '/contacto' },
];

describe('V2 · cobertura de rutas', () => {
  // ------------------------------------------------------------- H4 · routeId
  it('cada_url_real_resuelve_a_su_routeId', () => {
    for (const { path, id } of ROUTES) {
      expect({ path, id: resolve(path).id }).toEqual({ path, id });
    }
  });

  it('el_arbol_tiene_exactamente_52_rutas_y_ninguna_queda_sin_cubrir', () => {
    const router = makeRouter();
    const treeIds = Object.keys((router as unknown as { routesById: Record<string, unknown> }).routesById);

    // Toda ruta del árbol aparece en alguna cadena de coincidencia de la tabla.
    const covered = new Set<string>([rootRouteId]);
    for (const { path } of ROUTES) for (const id of resolve(path).ids) covered.add(id);

    expect(new Set(treeIds)).toEqual(covered);
    expect(treeIds.length).toBe(52);
  });

  it('cada_ruta_privada_cuelga_del_layout_app', () => {
    for (const { path, id } of ROUTES) {
      if (!id.startsWith('/_app/')) continue;
      expect({ path, chain: resolve(path).ids }).toEqual({ path, chain: [rootRouteId, '/_app', id] });
    }
  });

  // ------------------------------------------------------------ dinámicos
  it('las_rutas_dinamicas_exponen_sus_parametros', () => {
    expect(resolve('/u/persona-1').params).toMatchObject({ personId: 'persona-1' });
    expect(resolve('/opin/opin-1').params).toMatchObject({ opinId: 'opin-1' });
    expect(resolve('/esencias/esencia-1').params).toMatchObject({ essenceId: 'esencia-1' });
    expect(resolve('/chat/salas/sala-1').params).toMatchObject({ threadId: 'sala-1' });
    expect(resolve('/chat/privados/hilo-1').params).toMatchObject({ threadId: 'hilo-1' });
    expect(resolve('/ajustes/apariencia').params).toMatchObject({ section: 'apariencia' });
    expect(resolve('/soporte/ticket-1').params).toMatchObject({ ticketId: 'ticket-1' });
    expect(resolve('/legal/privacidad').params).toMatchObject({ slug: 'privacidad' });
  });

  // ------------------------------------------------------- /chat → /chat/salas
  it('/chat_redirige_a_chat_salas', () => {
    const router = makeRouter();
    const chat = (router as unknown as {
      routesById: Record<string, { options: { beforeLoad?: () => unknown } }>;
    }).routesById['/_app/chat/'];

    expect(chat).toBeDefined();
    let thrown: unknown;
    try { chat?.options.beforeLoad?.(); } catch (error) { thrown = error; }

    expect(isRedirect(thrown)).toBe(true);
    expect((thrown as Response & { options: { to: string } }).options).toMatchObject({ to: '/chat/salas' });
    // Y `/chat/` con barra final resuelve a la misma ruta que redirige.
    expect(resolve('/chat/').id).toBe('/_app/chat/');
  });

  // --------------------------------------------------------------- 404 real
  it('una_url_inexistente_no_resuelve_ningun_pagina', () => {
    for (const path of ['/no-existe', '/nada/profundo/x', '/ajustes', '/u']) {
      expect({ path, ids: resolve(path).ids }).toEqual({ path, ids: [rootRouteId] });
    }
  });

  // ----------------------------------------- _app sin sesión sigue fail-closed
  it('las_rutas_privadas_no_montan_el_shell_sin_sesion', async () => {
    await renderSettled(
      <AppProvider>
        <EligibilityGate><p>APP_CONTENT</p></EligibilityGate>
      </AppProvider>,
    );

    // Ninguna superficie privada se dibuja: el shell (su navegación) no existe.
    expect(screen.queryByText('APP_CONTENT')).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Principal' })).not.toBeInTheDocument();
  });
});
