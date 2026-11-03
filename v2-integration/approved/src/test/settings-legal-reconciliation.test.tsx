import { useState } from 'react';
import { renderSettled } from './render-settled';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { AppProvider, ports } from '@/v2/runtime';
import { failure } from '@/contracts/runtime';
import type { Ports } from '@/contracts/ports';
import { Route as SectionRoute } from '@/routes/_app/ajustes/$section';
import { Route as LegalRoute } from '@/routes/legal/$slug';
import { ProfileSettings, ProfileTabs } from '@/routes/_app/perfil';
import { NotificationSettings } from '@/components/v2/notifications/NotificationOptIn';

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({
    ...options,
    useParams: () => ({ section: 'privacidad', slug: 'normas' }),
  }),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
  useNavigate: () => vi.fn(),
  useParams: () => ({ section: 'privacidad', slug: 'normas' }),
}));

afterEach(async () => { await act(async () => {}); cleanup(); vi.restoreAllMocks(); });

const SectionPage = (SectionRoute as unknown as { component: React.ComponentType }).component;
const LegalPage = (LegalRoute as unknown as { component: React.ComponentType }).component;

const ELIGIBLE = { status: 'eligible', ownProfileId: 'test-only', scopeRevision: 'server-1', onboarding: null };
const PREFS = { theme: 'light', language: 'es', hiddenFromDiscovery: true, showOnlineStatus: false, allowPrivateRequests: true };

function stubPorts(over: Record<string, unknown> = {}) {
  return vi.spyOn(ports, 'invoke').mockImplementation((async (op: string) => {
    if (op in over) return over[op];
    if (op === 'auth.getState') return { ok: true, data: ELIGIBLE };
    if (op === 'preferences.get') return { ok: true, data: PREFS };
    return failure('BACKEND_NOT_READY');
  }) as Ports['invoke']);
}

async function mountPrivacy() {
  const invoke = stubPorts();
  await renderSettled(<AppProvider><SectionPage /></AppProvider>);
  await screen.findByRole('heading', { name: 'Ajustes' });
  return invoke;
}

describe('Ajustes · privacidad sin escritura certificada', () => {
  it('dice_por_que_no_se_puede_cambiar_y_lo_anuncia_con_cada_interruptor', async () => {
    await mountPrivacy();

    const note = await screen.findByText('Todavía no puedes cambiar estas preferencias');
    expect(note).toBeInTheDocument();
    expect(screen.getByText(/El servicio de privacidad aún no está certificado/)).toBeInTheDocument();

    // Los tres interruptores muestran el estado real, pero ninguno se ofrece como operable.
    const switches = screen.getAllByRole('switch');
    expect(switches).toHaveLength(3);
    const noteId = note.closest('[id]')?.id;
    expect(noteId).toBeTruthy();
    for (const s of switches) {
      expect(s).toBeDisabled();
      expect(s).toHaveAttribute('aria-describedby', noteId);
    }
  });

  it('no_invoca_ninguna_escritura_de_preferencias', async () => {
    const invoke = await mountPrivacy();

    for (const s of screen.getAllByRole('switch')) fireEvent.click(s);
    await act(async () => {});

    expect(invoke.mock.calls.filter(([op]) => op === 'preferences.updatePrivacy')).toHaveLength(0);
  });
});

describe('Perfil · filas de ajustes sin superficie', () => {
  it('eliminar_cuenta_no_finge_un_control_y_explica_que_no_esta', async () => {
    await renderSettled(<AppProvider><ProfileSettings /></AppProvider>);

    const row = (await screen.findByText('Eliminar cuenta')).closest('li');
    expect(row).not.toBeNull();
    const scope = row as HTMLElement;

    // Ningún botón ni enlace: no hay ruta ni operación que abrir.
    expect(scope.querySelector('a, button')).toBeNull();
    // `aria-disabled` no existe para un `li`: el estado lo dice el texto.
    expect(scope.querySelector('[aria-disabled]')).toBeNull();
    expect(scope).toHaveTextContent('Pendiente');
    // Ni plazo ni gracia: son política de retención, y no hay ninguna decidida.
    expect(scope).not.toHaveTextContent(/gracia|\b\d+\s*(d[ií]as|meses|horas)\b/i);
  });

  it('las_filas_con_seccion_siguen_siendo_enlaces', async () => {
    await renderSettled(<AppProvider><ProfileSettings /></AppProvider>);
    for (const label of ['Privacidad', 'Notificaciones', 'Apariencia', 'Personas bloqueadas']) {
      expect((await screen.findByText(label)).closest('li')?.querySelector('a')).not.toBeNull();
    }
  });
});

function TabsHarness({ includePending }: { includePending?: boolean } = {}) {
  const [tab, setTab] = useState<'fotos' | 'comentarios' | 'opin' | 'reacciones'>('fotos');
  return <ProfileTabs tab={tab} setTab={setTab} includePending={includePending} />;
}

describe('Perfil · pestañas', () => {
  it('en_mvp_las_pestanas_futuras_quedan_ocultas', async () => {
    await renderSettled(<TabsHarness />);
    expect(screen.getByRole('button', { name: 'Fotos' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Comentarios' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Mis OPIN' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reacciones' })).toBeNull();
    expect(screen.queryByText(/se habilitarán cuando el servicio esté disponible/)).toBeNull();
  });

  it('el_motivo_de_una_pestana_apagada_se_dice_y_se_enlaza_cuando_se_habilitan', async () => {
    await renderSettled(<TabsHarness includePending />);

    // Un botón apagado no recibe foco: sin texto visible, el motivo no existe.
    const note = screen.getByText(/se habilitarán cuando el servicio esté disponible/);
    expect(note).toHaveTextContent('Comentarios, Mis OPIN y Reacciones');

    const fotos = screen.getByRole('button', { name: 'Fotos' });
    expect(fotos).not.toBeDisabled();
    expect(fotos).not.toHaveAttribute('aria-describedby');

    for (const label of ['Comentarios', 'Mis OPIN', 'Reacciones']) {
      const b = screen.getByRole('button', { name: label });
      expect(b).toBeDisabled();
      expect(b).toHaveAttribute('aria-describedby', note.id);
    }
  });
});

describe('Ajustes · notificaciones', () => {  it('las_categorias_son_texto_preparado_no_controles_apagados', async () => {
    // El panel deriva su estado no operativo de la disponibilidad certificada,
    // que vive en el scope de la app: necesita el provider.
    await renderSettled(<AppProvider><NotificationSettings /></AppProvider>);

    expect(screen.getByText('Las preferencias por categoría se podrán ajustar cuando el servicio de notificaciones esté certificado.')).toBeInTheDocument();
    const item = screen.getByText('Mensajes privados').closest('li') as HTMLElement;
    expect(item).not.toBeNull();
    expect(item).not.toHaveAttribute('aria-disabled');
    expect(screen.getByText('Mensajes privados').closest('ul')?.querySelector('[aria-disabled]')).toBeNull();
  });
});

describe('Legal · documentos en preparación', () => {
  it('el_documento_de_normas_no_se_presenta_como_vigente_y_no_deja_sin_salida', async () => {
    await renderSettled(<LegalPage />);

    expect(await screen.findByRole('heading', { name: 'Normas de la comunidad' })).toBeInTheDocument();
    expect(screen.getByText('La versión definitiva está en preparación')).toBeInTheDocument();
    expect(screen.getByText(/Antes de participar tendrás acceso a las normas vigentes y deberás aceptarlas/)).toBeInTheDocument();
    // Un documento que no está publicado no puede anunciarse como «vigente», ni
    // siquiera en la fórmula «vigente en preparación» de la versión anterior.
    expect(screen.queryByText(/vigente en preparación/i)).toBeNull();

    // Navegación entre los cuatro documentos y salida al inicio.
    const nav = screen.getByRole('navigation', { name: 'Documentos legales' });
    for (const label of ['Términos de uso', 'Política de privacidad', 'Normas de la comunidad', 'Centro de seguridad']) {
      expect(nav).toHaveTextContent(label);
    }
    expect(screen.getByText('Inicio')).toBeInTheDocument();
  });
});
