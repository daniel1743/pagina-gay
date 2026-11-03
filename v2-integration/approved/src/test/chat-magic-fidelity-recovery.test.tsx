import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConversationVM, PrivateRequestVM, RoomVM } from '@/contracts/models';
import { ChatShell } from '@/components/v2/ChatShell';
import { RoomMark } from '@/components/v2/chat-room-mark';
import { ChatRoomInfo, RoomNotice } from '@/components/v2/ChatRoomInfo';

/**
 * V2_CHAT_MAGIC_PATTERNS_FIDELITY_RECOVERY_R1 — lo que se recupera del
 * prototipo es la **forma** (tercera columna, marca por sala, contadores,
 * placeholders ricos, filtros); el contenido sigue saliendo del contrato. Estas
 * pruebas fijan que la riqueza nueva no inventa datos: sin lectura no hay
 * número, sin fecha no hay plazo y sin lectura de participantes no hay personas.
 */

const state = vi.hoisted(() => ({
  byOp: {} as Record<string, unknown>,
  pathname: '/chat/salas',
  caps: {} as Record<string, boolean>,
}));

vi.mock('@/v2/runtime', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/v2/runtime')>();
  return {
    ...actual,
    useOp: ((op: string) => ({ status: 'populated', data: state.byOp[op] ?? null, error: null, scopeRevision: 's1' })) as unknown as typeof actual.useOp,
    useMutation: (() => ({ run: vi.fn(), error: null, pending: false })) as unknown as typeof actual.useMutation,
    useApp: (() => ({ scopeRevision: 's1' })) as unknown as typeof actual.useApp,
  };
});

vi.mock('@/v2/capability', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/v2/capability')>();
  return {
    ...actual,
    useCapability: ((op: string) => ({ allowed: Boolean(state.caps[op]) })) as unknown as typeof actual.useCapability,
  };
});

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useLocation: () => ({ pathname: state.pathname }),
    // `Link` se reduce a un ancla: aquí se prueba la composición visual, no el router.
    Link: ({ to, children, params: _params, ...rest }: { to: string; children?: React.ReactNode; params?: unknown } & Record<string, unknown>) => (
      <a href={to} {...rest}>
        {children}
      </a>
    ),
  };
});

const ROOT = join(process.cwd(), 'src');
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8');

const page = <T,>(items: T[]) => ({ items, nextCursor: null });

const room = (id: string, title: string): RoomVM => ({ id, title, description: `Sobre ${title}`, canRead: true, canSend: true });

const person = (id: string, displayName: string) => ({
  id,
  displayName,
  bio: null,
  city: 'Santiago',
  photo: { kind: 'none' as const, alt: '', photoVersion: null },
  presence: 'unknown' as const,
  canOpenProfile: false,
  canRequestPrivateChat: false,
  canStartPrivateChat: false,
  canBlock: false,
  canReport: false,
});

const conversation = (id: string, name: string, unreadCount: number): ConversationVM => ({
  id,
  counterparty: person(`p-${id}`, name),
  lastMessage: null,
  unreadCount,
  canSend: true,
  canReadArchive: false,
});

const request = (id: string, status: PrivateRequestVM['status'], expiresAt: string | null): PrivateRequestVM => ({
  id,
  direction: 'incoming',
  counterparty: person(`p-${id}`, `Persona ${id}`),
  status,
  reasonCode: null,
  revision: 'v1',
  createdAt: '2026-10-28T12:00:00Z',
  expiresAt,
  conversationId: null,
  canAccept: status === 'pending',
  canReject: status === 'pending',
  canCancel: false,
});

/** Marca renderizada: tesela e icono, medidos como HTML real. */
function mark(title: string, id: string) {
  const { container, unmount } = render(<RoomMark title={title} id={id} />);
  const tile = container.firstElementChild as HTMLElement;
  const svg = tile.querySelector('svg')!;
  const out = { tile: tile.className, icon: svg.outerHTML, hidden: tile.getAttribute('aria-hidden'), text: tile.textContent ?? '' };
  unmount();
  return out;
}

beforeEach(() => {
  state.byOp = {
    'app.getRules': { revision: 'r1', opinBody: { min: 1, max: 500 }, commentBody: { min: 1, max: 500 }, requestMessageMax: 300, pageLimitMax: 20, reactions: [], reportCategories: [], rates: {} },
    'rooms.list': page([]),
    'privateChat.list': page([]),
    'requests.list': page([]),
  };
  state.pathname = '/chat/salas';
  state.caps = {};
});

describe('1 · la lista deja de ser repetitiva: cada sala tiene su marca', () => {
  it('temas distintos dan iconos distintos y el mismo id da siempre la misma marca', () => {
    const musica = mark('Música', 'r-musica');
    const ciudad = mark('Santiago', 'r-ciudad');
    const deporte = mark('Deporte', 'r-deporte');
    expect(new Set([musica.icon, ciudad.icon, deporte.icon]).size).toBe(3);
    // La tesela lleva color de tema, no el mismo token azul para todas.
    expect(new Set([musica.tile, ciudad.tile, deporte.tile]).size).toBeGreaterThan(1);
    expect(mark('Música', 'r-musica')).toEqual(musica);
    // Decorativa: nunca se anuncia ni sustituye al nombre de la sala.
    expect(musica.hidden).toBe('true');
    expect(musica.text).toBe('');
  });

  it('la lectura de salas se pinta con una marca por fila', () => {
    state.byOp['rooms.list'] = page([room('r0', 'General'), room('r1', 'Música'), room('r2', 'Santiago')]);
    const { container } = render(<ChatShell section="salas" pageTitle="Salas" />);
    const list = screen.getByRole('list', { name: 'Salas' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    const marks = [...list.querySelectorAll('li svg')].map((s) => s.outerHTML);
    expect(marks).toHaveLength(3);
    // Tres marcas distintas, no el mismo icono repetido tres veces.
    expect(new Set(marks).size).toBe(3);
    expect(container.querySelectorAll('ul[aria-label="Salas"] li').length).toBe(3);
  });
});

describe('2 · los contadores de las pestañas salen de lecturas reales', () => {
  it('en MVP V2.0 ChatShell aísla privados y solicitudes y muestra únicamente Salas', () => {
    state.byOp['privateChat.list'] = page([conversation('c1', 'Ana', 3), conversation('c2', 'Bea', 0)]);
    state.byOp['requests.list'] = page([request('s1', 'pending', null), request('s2', 'accepted', null)]);
    render(<ChatShell section="salas" pageTitle="Salas" />);
    expect(screen.getByRole('link', { name: 'Salas' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Privados/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /Solicitudes/ })).toBeNull();
  });

  it('sin lectura no hay número inventado ni pestañas diferidas', () => {
    // Las dos lecturas que alimentan los contadores no están disponibles.
    delete state.byOp['privateChat.list'];
    delete state.byOp['requests.list'];
    render(<ChatShell section="salas" pageTitle="Salas" />);
    expect(screen.getByRole('link', { name: 'Salas' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Privados' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Solicitudes' })).toBeNull();
  });
});

describe('3 · el lienzo vacío deja de ser un panel gris', () => {
  it('salas muestra la marca y el copy de Magic sin la leyenda adicional', () => {
    const { container } = render(<ChatShell section="salas" pageTitle="Salas" />);
    expect(screen.getByRole('heading', { name: 'Elige una sala' })).toBeInTheDocument();
    expect(container.querySelector('img[src="/favicon-chactivo.svg"]')).not.toBeNull();
    const thread = screen.getByRole('region', { name: 'Salas' });
    expect(within(thread).getByText('Salas públicas por tema.')).toBeInTheDocument();
    expect(within(thread).queryByText('Privados')).toBeNull();
  });

  it('solicitudes explica las cuatro garantías del contrato', () => {
    state.pathname = '/chat/solicitudes';
    render(<ChatShell section="solicitudes" pageTitle="Solicitudes" />);
    expect(screen.getByRole('heading', { name: 'Así funcionan las solicitudes' })).toBeInTheDocument();
    for (const title of ['Nada privado sin tu permiso', 'Vencen solas', 'Se puede reintentar', 'Bloquear lo cancela todo']) {
      expect(screen.getByText(title)).toBeInTheDocument();
    }
  });
});

describe('4 · bandeja: filtro de cliente sobre datos reales', () => {
  it('«No leídos» filtra por `unreadCount` y no inventa conversaciones', () => {
    state.pathname = '/chat/privados';
    state.byOp['privateChat.list'] = page([conversation('c1', 'Ana', 2), conversation('c2', 'Bea', 0)]);
    render(<ChatShell section="privados" pageTitle="Privados" />);
    const list = () => screen.getByRole('list', { name: 'Conversaciones privadas' });
    expect(within(list()).getAllByRole('listitem')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: /No leídos/ }));
    expect(within(screen.getByRole('list', { name: 'Conversaciones privadas' })).getAllByRole('listitem')).toHaveLength(1);
    expect(within(list()).getByText('Ana')).toBeInTheDocument();
    expect(within(list()).queryByText('Bea')).toBeNull();
  });
});

describe('5 · el plazo de una solicitud es el suyo, no un promedio', () => {
  it('«Vence en N días» sale de `expiresAt` y no aparece sin fecha ni resuelta', () => {
    state.pathname = '/chat/solicitudes';
    const inThreeDays = new Date(Date.now() + 3 * 86_400_000).toISOString();
    state.byOp['requests.list'] = page([request('s1', 'pending', inThreeDays), request('s2', 'accepted', inThreeDays), request('s3', 'pending', null)]);
    render(<ChatShell section="solicitudes" pageTitle="Solicitudes" />);
    expect(screen.getAllByText(/Vence en 3 días/)).toHaveLength(1);
    // Ni la aceptada ni la que no trae fecha muestran plazo.
    for (const name of ['Persona s2', 'Persona s3']) {
      expect(within(screen.getByText(name).closest('li')!).queryByText(/Vence/)).toBeNull();
    }
  });
});

describe('6 · la tercera columna es del prototipo y es honesta', () => {
  it('aparece sólo con hilo abierto y dice qué falta en vez de inventar personas', () => {
    const { rerender } = render(<ChatShell section="salas" activeThreadId="r0" people={<ChatRoomInfo room={room('r0', 'General')} />}>{null}</ChatShell>);
    const pane = screen.getByRole('complementary', { name: 'Personas en la sala' });
    expect(within(pane).getByText(/La lista de personas se activará cuando la presencia esté certificada\./)).toBeInTheDocument();
    expect(within(pane).queryByRole('list')).toBeNull();

    rerender(<ChatShell section="salas" pageTitle="Salas" />);
    expect(screen.queryByRole('complementary', { name: 'Personas en la sala' })).toBeNull();
  });

  it('el layout de tres columnas está en el código, no sólo en la captura', () => {
    const shell = read('components/v2/ChatShell.tsx');
    expect(shell).not.toContain('md:max-w-7xl');
    expect(shell).toContain('lg:w-[380px]');
    expect(shell).toContain('xl:flex');
    expect(shell).toContain('w-[300px]');
    expect(shell).not.toMatch(/\bpresence=\{/);
  });
});

describe('7 · normas accesibles sin convertir borradores en normas vigentes', () => {
  it('expande contenido real, enlaza al documento y permite cerrar el aviso', () => {
    render(<RoomNotice />);
    const toggle = screen.getByRole('button', { name: /Normas de la comunidad/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Ver normas de la comunidad' })).toHaveAttribute('href', '/legal/$slug');
    expect(screen.getByText('La versión definitiva está en preparación.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar aviso de normas' }));
    expect(screen.queryByRole('button', { name: /Normas de la comunidad/ })).toBeNull();
  });
});
