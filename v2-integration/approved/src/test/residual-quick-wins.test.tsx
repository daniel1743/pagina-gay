import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { renderSettled } from './render-settled';

// `Link` real en semántica: href calculado desde `to` + `params`, para poder
// comprobar destinos sin levantar el router entero.
vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>();
  return {
    ...actual,
    Link: ({ to, params, children, ...rest }: { to: string; params?: Record<string, string>; children: React.ReactNode }) => (
      <a href={String(to).replace(/\$(\w+)/g, (_m, key: string) => String(params?.[key] ?? ''))} {...rest}>{children}</a>
    ),
    useNavigate: () => vi.fn(),
    useLocation: () => ({ pathname: '/perfil' }),
  };
});

import { AppProvider, ports } from '@/v2/runtime';
import { Route as PerfilRoute } from '@/routes/_app/perfil';
import { SettingsNav } from '@/routes/_app/ajustes/$section';
import { Route as PersonasRoute } from '@/routes/_app/personas';
import { EssenceCard } from '@/components/v2/Essences';
import { NotificationSettings } from '@/components/v2/notifications/NotificationOptIn';
import { Textarea } from '@/components/v2/ui/Textarea';
import { createUnavailableEssencesPorts, type EssenceDTO } from '@/proposals/essences';
import type { PersonVM, ProductRules, Result } from '@/contracts/models';
import { failure } from '@/contracts/runtime';

afterEach(async () => { await act(async () => {}); cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const RULES: ProductRules = {
  revision: 'r1', opinBody: { min: 1, max: 240 }, commentBody: { min: 1, max: 120 },
  requestMessageMax: 200, pageLimitMax: 20, reactions: [], reportCategories: [], rates: {},
};

// ------------------------------------------------------------------ B4 · B4
describe('Ajustes · acceso a Apariencia', () => {
  it('el_perfil_enlaza_la_seccion_apariencia_desde_ajustes', async () => {
    const Perfil = (PerfilRoute.options as { component: React.FC }).component;
    vi.spyOn(ports, 'invoke').mockImplementation(async () => failure('BACKEND_NOT_READY') as never);
    await renderSettled(<AppProvider><Perfil /></AppProvider>);

    const ajustes = await screen.findByRole('region', { name: 'Ajustes' });
    const link = within(ajustes).getByRole('link', { name: /Apariencia/ });
    expect(link).toHaveAttribute('href', '/ajustes/apariencia');
  });

  it('la_seccion_activa_de_ajustes_se_trae_a_la_vista_en_movil', async () => {
    const calls: Array<ScrollIntoViewOptions | undefined> = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = vi.fn(function (this: Element, options?: ScrollIntoViewOptions) {
      calls.push(options);
      expect(this.getAttribute('aria-current')).toBe('page');
    }) as never;
    try {
      await renderSettled(<SettingsNav section="apariencia" />);
    } finally {
      Element.prototype.scrollIntoView = original;
    }
    expect(calls).toEqual([{ block: 'nearest', inline: 'nearest' }]);
    expect(screen.getByRole('link', { name: 'Apariencia' })).toHaveAttribute('aria-current', 'page');
  });
});

// ---------------------------------------------------------- D3 · contadores
describe('OPIN · contador de caracteres', () => {
  it('el_contador_solo_aparece_con_maxLength_y_showCount', async () => {
    await renderSettled(<Textarea label="Comentario" value="abc" onChange={() => {}} maxLength={120} showCount />);
    expect(screen.getByText('3/120')).toBeInTheDocument();
  });

  it('todo_textarea_de_OPIN_con_limite_muestra_el_contador', () => {
    const read = (file: string) => readFileSync(join(process.cwd(), 'src', file), 'utf8');
    const files = ['routes/_app/opin/new.tsx', 'routes/_app/opin/$opinId.tsx', 'components/v2/OpinActions.tsx'];
    const missing: string[] = [];
    for (const file of files) {
      for (const tag of read(file).match(/<Textarea\b[^>]*>/g) ?? []) {
        if (!/maxLength=/.test(tag)) continue;
        if (!/showCount/.test(tag)) missing.push(`${file}: ${tag}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

// ------------------------------------------------- E2 · menú de opciones
const essence: EssenceDTO = {
  id: 'e1', type: 'essence', content: 'Texto de la esencia', createdAt: '2026-10-20T12:00:00Z',
  author: { id: 'u1', displayName: 'Autora', canOpenProfile: true },
  likeCount: 0, replyCount: 0, repostCount: 0, myLike: false, myRepost: false, mySave: false,
  canReply: false, canLike: false, canRepost: false, canSave: false, canShare: false, canReport: false, canRemove: true,
  repostOf: null,
};

describe('Esencias · menú accesible', () => {
  it('mas_opciones_usa_el_menu_del_sistema_con_aria_expanded', async () => {
    await renderSettled(
      <AppProvider>
        <EssenceCard essence={essence} adapter={createUnavailableEssencesPorts()} />
      </AppProvider>,
    );

    const trigger = screen.getByRole('button', { name: 'Más opciones' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);
    const item = await screen.findByRole('menuitem', { name: 'Eliminar' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(item).toBeInTheDocument();
  });

  // ------------------------------------------------------- E4 · Guardar
  it('guardar_no_usa_role_img_y_anuncia_su_visibilidad', async () => {
    await renderSettled(
      <AppProvider>
        <EssenceCard essence={{ ...essence, canRemove: false, canSave: true }} adapter={createUnavailableEssencesPorts()} />
      </AppProvider>,
    );

    const save = screen.getByRole('button', { name: /Guardar \(sólo visible para ti\)/ });
    expect(save.querySelector('[role="img"]')).toBeNull();
  });
});

// ------------------------------------------- F1 · acciones de Personas
const person: PersonVM = {
  id: 'p1', displayName: 'Ana', bio: null, city: 'Santiago',
  photo: { kind: 'none', alt: '', photoVersion: null }, presence: 'online',
  canOpenProfile: true, canRequestPrivateChat: true, canStartPrivateChat: false,
  canBlock: false, canReport: false,
};

describe('Personas · vista rápida', () => {
  it('en_mvp_solo_ver_perfil_es_visible_y_controles_futuros_quedan_aislados', async () => {
    vi.spyOn(ports, 'invoke').mockImplementation(async (operation: string) => {
      if (operation === 'app.getRules') return { ok: true, data: RULES } as unknown as Result<unknown> as never;
      if (operation === 'people.list') return { ok: true, data: { items: [person], nextCursor: null } } as never;
      return failure('BACKEND_NOT_READY') as never;
    });

    const Personas = (PersonasRoute.options as { component: React.FC }).component;
    await renderSettled(<AppProvider><Personas /></AppProvider>);

    fireEvent.click(await screen.findByRole('button', { name: 'Vista rápida de Ana' }));
    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).getByRole('link', { name: 'Ver perfil' })).toHaveAttribute('href', '/u/p1');
    expect(within(dialog).queryByRole('button', { name: 'Solicitar chat' })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Chat no disponible' })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole('link', { name: 'Abrir chat' })).not.toBeInTheDocument();
  });
});

// ------------------------------------- G1 · sin acciones duplicadas
describe('Ajustes · notificaciones', () => {
  it('hay_una_sola_accion_de_activar_en_la_pantalla', async () => {
    vi.stubGlobal('Notification', { permission: 'default', requestPermission: vi.fn(async () => 'default') });
    render(<AppProvider><NotificationSettings /></AppProvider>);

    const buttons = await screen.findAllByRole('button', { name: 'Activar notificaciones' });
    expect(buttons).toHaveLength(1);
    expect(screen.queryByText('No te pierdas nada en Chactivo')).not.toBeInTheDocument();
  });
});

// ------------------------------------------ Copy · todo en español
describe('Copy', () => {
  it('el_contador_de_no_leidas_se_anuncia_en_español', async () => {
    const { UnreadBadge } = await import('@/components/v2/notifications/NotificationOptIn');
    render(<UnreadBadge unread={3} />);
    await waitFor(() => expect(screen.getByLabelText('3 notificaciones sin leer')).toBeInTheDocument());
  });
});
