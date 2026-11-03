import { renderSettled } from './render-settled';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { AppProvider } from '@/v2/runtime';
import { EssenceComposer, EssenceComposerSection, EssenceFeed } from '@/components/v2/Essences';
import { createUnavailableEssencesPorts, type EssenceDTO, type EssencesPorts } from '@/proposals/essences';
import { failure } from '@/contracts/runtime';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
}));

afterEach(async () => { await act(async () => {}); cleanup(); vi.restoreAllMocks(); });

const essence: EssenceDTO = {
  id: 'e1', type: 'essence', content: 'Esencias ya publicadas por la comunidad', createdAt: '2026-10-20T12:00:00Z',
  author: { id: 'u1', displayName: 'Autora Test', canOpenProfile: true },
  likeCount: 3, replyCount: 2, repostCount: 1, myLike: false, myRepost: false, mySave: false,
  canReply: true, canLike: true, canRepost: true, canSave: true, canShare: true, canReport: true, canRemove: false,
  repostOf: null,
};

/** Lecturas con contenido real; las escrituras siguen no disponibles salvo que la prueba diga otra cosa. */
function harness() {
  const createEssence = vi.fn(async () => failure('BACKEND_NOT_READY'));
  const listEssences = vi.fn(async () => ({ ok: true as const, data: { items: [essence], nextCursor: null } }));
  const ports: EssencesPorts = {
    ...createUnavailableEssencesPorts(),
    listEssences,
    createEssence,
  };
  return { ports, createEssence, listEssences };
}

/** Alta confirmada: sólo existe en pruebas con adapter inyectado, nunca en QA. */
function successHarness() {
  const createEssence = vi.fn(async (_input: Parameters<EssencesPorts['createEssence']>[0]) => ({ ok: true as const, data: essence }));
  const listEssences = vi.fn(async () => ({ ok: true as const, data: { items: [essence], nextCursor: null } }));
  const ports: EssencesPorts = { ...createUnavailableEssencesPorts(), listEssences, createEssence };
  return { ports, createEssence, listEssences };
}

// La página tal como la compone la ruta: compositor colapsable + listado, con la
// relectura que dispara un alta confirmada.
function Page({ ports }: { ports: EssencesPorts }) {
  const [revision, setRevision] = useState(0);
  return (
    <>
      <EssenceComposerSection adapter={ports} onPublished={() => setRevision((r) => r + 1)} />
      <EssenceFeed adapter={ports} limit={10} revision={revision} />
    </>
  );
}

async function renderPage(ports: EssencesPorts) {
  return renderSettled(<AppProvider><Page ports={ports} /></AppProvider>);
}

const trigger = () => screen.getByRole('button', { name: 'Crear Esencia' });
const closeX = () => screen.getByRole('button', { name: 'Cerrar compositor de Esencia' });

describe('ESENCIAS · compositor colapsable', () => {
  // ------------------------------------------------- 1 · cerrado por defecto
  it('el_compositor_empieza_cerrado', async () => {
    await renderPage(harness().ports);
    expect(screen.queryByLabelText('Comparte una Esencia')).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Tipo de publicación' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Publicar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Crear Esencia' })).not.toBeInTheDocument();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
  });

  // ---------------------------------------------- 2 · el disparador es visible
  it('el_boton_crear_esencia_es_visible', async () => {
    await renderPage(harness().ports);
    expect(trigger()).toBeVisible();
    expect(trigger().className).toContain('bg-brand');
  });

  // ---------------------------------------------------- 3 · pulsar lo abre
  it('pulsar_crear_esencia_despliega_el_compositor_existente', async () => {
    await renderPage(harness().ports);
    fireEvent.click(trigger());

    const panel = await screen.findByRole('region', { name: 'Crear Esencia' });
    expect(panel).toContainElement(screen.getByLabelText('Comparte una Esencia'));
    // El formulario es el de siempre: tipo, campo y publicación, sin rediseño.
    expect(screen.getByRole('group', { name: 'Tipo de publicación' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeInTheDocument();
    expect(closeX()).toBeInTheDocument();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(trigger().getAttribute('aria-controls')).toBe(panel.id);

    // Un segundo pulso lo vuelve a plegar: aria-expanded no miente.
    fireEvent.click(trigger());
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Crear Esencia' })).not.toBeInTheDocument());
  });

  // -------------------------------------------------- 4 · cancelar lo cierra
  it('cancelar_vuelve_al_estado_compacto_sin_publicar', async () => {
    const { ports, createEssence } = harness();
    await renderPage(ports);
    fireEvent.click(trigger());
    fireEvent.change(await screen.findByLabelText('Comparte una Esencia'), { target: { value: 'Borrador que se descarta' } });

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(screen.queryByLabelText('Comparte una Esencia')).not.toBeInTheDocument());
    expect(screen.queryByRole('region', { name: 'Crear Esencia' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Publicar' })).not.toBeInTheDocument();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).not.toHaveAttribute('aria-controls');
    expect(createEssence).not.toHaveBeenCalled();

    // Reabrir no reenvía nada y parte de un borrador limpio.
    fireEvent.click(trigger());
    expect(await screen.findByLabelText('Comparte una Esencia')).toHaveValue('');
    expect(createEssence).not.toHaveBeenCalled();
  });

  // ------------------------------------------------- 5 · el foco se devuelve
  it('el_foco_entra_al_compositor_y_vuelve_al_boton', async () => {
    await renderPage(harness().ports);
    fireEvent.click(trigger());

    const field = await screen.findByLabelText('Comparte una Esencia');
    await waitFor(() => expect(document.activeElement).toBe(field));

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
  });

  // ------------------------------------ 6 · el contenido existente no cambia
  it('el_listado_de_esencias_sigue_visible', async () => {
    await renderPage(harness().ports);
    expect(await screen.findByText('Esencias ya publicadas por la comunidad')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Filtro de Esencias' })).toBeInTheDocument();

    fireEvent.click(trigger());
    await screen.findByRole('region', { name: 'Crear Esencia' });
    expect(screen.getByText('Esencias ya publicadas por la comunidad')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.getByText('Esencias ya publicadas por la comunidad')).toBeInTheDocument());
  });

  // ------------------- 7 · el compositor suelto sigue intacto (otros consumidores)
  it('el_compositor_sin_despliegue_no_gana_control_de_cierre', async () => {
    await renderSettled(<AppProvider><EssenceComposer /></AppProvider>);
    expect(screen.getByLabelText('Comparte una Esencia')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancelar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cerrar compositor de Esencia' })).not.toBeInTheDocument();
  });
});

describe('ESENCIAS · X y Cancelar cierran sin publicar', () => {
  // --------------------------------------------------- 8 · la X pliega
  it('la_x_cierra_el_compositor_sin_publicar', async () => {
    const { ports, createEssence } = harness();
    await renderPage(ports);
    fireEvent.click(trigger());
    fireEvent.change(await screen.findByLabelText('Comparte una Esencia'), { target: { value: 'Borrador que se descarta' } });

    fireEvent.click(closeX());

    await waitFor(() => expect(screen.queryByRole('region', { name: 'Crear Esencia' })).not.toBeInTheDocument());
    expect(createEssence).not.toHaveBeenCalled();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(trigger()).not.toHaveAttribute('aria-controls');

    // Reabrir: nada se reenvía y el borrador no revive.
    fireEvent.click(trigger());
    expect(await screen.findByLabelText('Comparte una Esencia')).toHaveValue('');
    expect(createEssence).not.toHaveBeenCalled();
  });

  // ------------------------------------------------ 9 · la X devuelve el foco
  it('la_x_devuelve_el_foco_al_trigger', async () => {
    await renderPage(harness().ports);
    fireEvent.click(trigger());
    await screen.findByLabelText('Comparte una Esencia');

    fireEvent.click(closeX());
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
  });

  // -------------------------------------- 10 · Cancelar devuelve el foco igual
  it('cancelar_devuelve_el_foco_al_trigger_igual_que_la_x', async () => {
    await renderPage(harness().ports);
    fireEvent.click(trigger());
    await screen.findByLabelText('Comparte una Esencia');

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
  });
});

describe('ESENCIAS · publicación', () => {
  // ------------------------------------------- 11 · éxito cierra, limpia y relee
  it('el_exito_cierra_limpia_el_formulario_y_vuelve_a_leer_el_listado', async () => {
    const { ports, createEssence, listEssences } = successHarness();
    await renderPage(ports);
    await screen.findByText('Esencias ya publicadas por la comunidad');
    expect(listEssences).toHaveBeenCalledTimes(1);

    fireEvent.click(trigger());
    fireEvent.click(await screen.findByRole('button', { name: 'Tema Esencia' }));
    fireEvent.change(screen.getByLabelText('Abre un tema para la comunidad'), { target: { value: 'Tema nuevo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }));

    await waitFor(() => expect(screen.queryByRole('region', { name: 'Crear Esencia' })).not.toBeInTheDocument());
    expect(createEssence).toHaveBeenCalledTimes(1);
    expect(createEssence.mock.calls[0]?.[0]).toMatchObject({ type: 'topic', content: 'Tema nuevo' });
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
    await waitFor(() => expect(listEssences.mock.calls.length).toBeGreaterThanOrEqual(2));

    // El formulario no recuerda el alta anterior.
    fireEvent.click(trigger());
    expect(await screen.findByLabelText('Comparte una Esencia')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'Esencia' })).toHaveAttribute('aria-pressed', 'true');
  });

  // ----------------------------- 12 · fallo: abierto, borrador y tipo intactos
  it('el_fallo_mantiene_abierto_y_conserva_borrador_y_tipo', async () => {
    const { ports, createEssence, listEssences } = harness();
    await renderPage(ports);
    fireEvent.click(trigger());
    fireEvent.click(await screen.findByRole('button', { name: 'Tema Esencia' }));
    fireEvent.change(screen.getByLabelText('Abre un tema para la comunidad'), { target: { value: 'Borrador que sobrevive' } });
    fireEvent.click(screen.getByRole('button', { name: 'Publicar' }));

    await waitFor(() => expect(createEssence).toHaveBeenCalledTimes(1));
    await screen.findByText('No se pudo publicar');
    expect(screen.getByRole('region', { name: 'Crear Esencia' })).toBeInTheDocument();
    expect(screen.getByLabelText('Abre un tema para la comunidad')).toHaveValue('Borrador que sobrevive');
    expect(screen.getByRole('button', { name: 'Tema Esencia' })).toHaveAttribute('aria-pressed', 'true');
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    // Un fallo no relee el listado ni se disfraza de éxito.
    expect(listEssences).toHaveBeenCalledTimes(1);

    // Se puede reintentar o cerrar sin publicar.
    expect(screen.getByRole('button', { name: 'Publicar' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Crear Esencia' })).not.toBeInTheDocument());
    expect(createEssence).toHaveBeenCalledTimes(1);
  });
});
