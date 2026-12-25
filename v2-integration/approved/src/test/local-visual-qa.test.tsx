import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { renderSettled } from './render-settled';
import { AppProvider, ports, useApp } from '@/v2/runtime';
import { gatePorts } from '@/v2/availability';
import { createUnavailablePorts } from '@/contracts/runtime';
import type { RequestContext } from '@/contracts/ports';
import type { Operation } from '@/contracts/ports';
import type { AuthSession, OwnProfileVM, Page, ProductRules, Resource, Result } from '@/contracts/models';
import { EligibilityGate } from '@/components/v2/EligibilityGate';
import { LoginForm } from '@/components/v2/AuthForms';
import { EssenceFeed } from '@/components/v2/Essences';
import { OwnAlbumPanel } from '@/components/v2/AlbumPanel';
import { localVisualQa, localVisualQaAvailable, localVisualQaEnabled } from '@/qa/session';
import { attachLocalVisualQaAlbum, attachLocalVisualQaEssences, attachLocalVisualQaPorts } from '@/qa/overlay';
import { createUnavailableEssencesPorts } from '@/proposals/essences';
import { createUnavailableAlbumPorts } from '@/proposals/album';

const navigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
  useLocation: () => ({ pathname: '/entrar' }),
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

const CTX: RequestContext = { scopeRevision: 'scope-qa' };

function call(adapter: { invoke: unknown }, operation: Operation, input?: unknown): Promise<Result<unknown>> {
  const invoke = (adapter as { invoke: (op: Operation, i: unknown, c: RequestContext) => Promise<Result<unknown>> }).invoke;
  return invoke(operation, input, CTX);
}

async function read<T>(adapter: { invoke: unknown }, operation: Operation, input?: unknown): Promise<T> {
  const r = await call(adapter, operation, input);
  if (!r.ok) throw new Error(`expected a QA read for ${operation}, got ${r.code}`);
  return r.data as T;
}

beforeEach(() => {
  localVisualQa.reset();
  window.sessionStorage.clear();
  navigate.mockClear();
});

afterEach(async () => {
  await act(async () => {});
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localVisualQa.reset();
  window.sessionStorage.clear();
});

// -------------------------------------------------- 1 · sin DEV no hay bypass

describe('LOCAL VISUAL QA · gate', () => {
  it('sin_dev_no_existe_bypass', () => {
    expect(localVisualQaEnabled({ DEV: false, FLAG: 'true' })).toBe(false);
    expect(localVisualQaEnabled({ DEV: undefined, FLAG: 'true' })).toBe(false);
    // Even with the flag present, a production build never satisfies the gate.
    expect(localVisualQaEnabled({ DEV: false, FLAG: undefined })).toBe(false);
  });

  // ---------------------------------------- 2 · sin señal explícita no hay bypass

  it('sin_flag_explicito_no_existe_bypass', () => {
    expect(localVisualQaEnabled({ DEV: true })).toBe(false);
    expect(localVisualQaEnabled({ DEV: true, FLAG: undefined })).toBe(false);
    expect(localVisualQaEnabled({ DEV: true, FLAG: '' })).toBe(false);
    expect(localVisualQaEnabled({ DEV: true, FLAG: 'false' })).toBe(false);
    expect(localVisualQaEnabled({ DEV: true, FLAG: '1' })).toBe(false);
    expect(localVisualQaEnabled({ DEV: true, FLAG: 'true' })).toBe(true);
  });

  it('activate_se_niega_y_no_envuelve_nada_sin_la_senal', () => {
    expect(localVisualQaAvailable()).toBe(false);
    expect(localVisualQa.activate()).toBe(false);
    expect(localVisualQa.isActive()).toBe(false);

    const base = gatePorts(createUnavailablePorts());
    const essences = createUnavailableEssencesPorts();
    const album = createUnavailableAlbumPorts();
    expect(attachLocalVisualQaPorts(base)).toBe(base);
    expect(attachLocalVisualQaEssences(essences)).toBe(essences);
    expect(attachLocalVisualQaAlbum(album)).toBe(album);
  });

  // ---------------------------------------------- 3 · DEV + flag → hay opción

  it('con_dev_y_flag_aparece_la_opcion_qa_separada_del_login_real', async () => {
    vi.stubEnv('VITE_LOCAL_VISUAL_QA', 'true');
    await renderSettled(<AppProvider><LoginForm /></AppProvider>);

    expect(await screen.findByRole('button', { name: 'Entrar en modo revisión visual' })).toBeInTheDocument();
    expect(screen.getByText('Sólo desarrollo local · no es una sesión real')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Entorno local' })).toBeInTheDocument();
    // The real login is untouched and still present.
    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByLabelText('Correo')).toBeInTheDocument();
  });

  it('sin_la_senal_la_opcion_qa_no_existe', async () => {
    await renderSettled(<AppProvider><LoginForm /></AppProvider>);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument());
    expect(screen.queryByRole('button', { name: 'Entrar en modo revisión visual' })).not.toBeInTheDocument();
    expect(screen.queryByText('Sólo desarrollo local · no es una sesión real')).not.toBeInTheDocument();
  });
});

// ------------------------------------ 4 · pulsar no hace ninguna llamada de red

describe('LOCAL VISUAL QA · activación', () => {
  it('pulsar_la_opcion_no_hace_ninguna_llamada_de_red_ni_de_autenticacion', async () => {
    vi.stubEnv('VITE_LOCAL_VISUAL_QA', 'true');
    const fetchSpy = vi.fn(() => { throw new Error('network is forbidden in LOCAL VISUAL QA'); });
    vi.stubGlobal('fetch', fetchSpy);
    const invoke = vi.spyOn(ports, 'invoke');

    await renderSettled(<AppProvider><LoginForm /></AppProvider>);
    fireEvent.click(await screen.findByRole('button', { name: 'Entrar en modo revisión visual' }));

    await waitFor(() => expect(localVisualQa.isActive()).toBe(true));
    expect(navigate).toHaveBeenCalledWith({ to: '/ahora', replace: true });

    const operations = invoke.mock.calls.map(([operation]) => operation);
    expect(operations).not.toContain('auth.signIn');
    expect(operations).not.toContain('auth.signUp');
    expect(operations).not.toContain('auth.requestRecovery');
    expect(operations).not.toContain('auth.completeRecovery');
    expect(fetchSpy).not.toHaveBeenCalled();

    // Only the local per-tab marker: no credentials, no tokens, no profile data.
    expect(Object.keys(window.sessionStorage)).toEqual(['chactivo.local-visual-qa']);
    expect(window.sessionStorage.getItem('chactivo.local-visual-qa')).toBe('active');
  });

  // ------------------------------------------- 5 · permite llegar a las rutas

  it('permite_llegar_a_las_rutas_visuales_con_datos_ficticios', async () => {
    vi.stubEnv('VITE_LOCAL_VISUAL_QA', 'true');
    const adapter = attachLocalVisualQaPorts(gatePorts(createUnavailablePorts()));
    expect(localVisualQa.activate()).toBe(true);

    const session = await read<AuthSession>(adapter, 'auth.getState');
    expect(session.status).toBe('eligible');
    expect(session.ownProfileId).toBe('qa-visual');

    const own = await read<OwnProfileVM>(adapter, 'profile.getOwn');
    expect(own.displayName).toBe('Usuario QA');
    expect(own.id).toBe('qa-visual');
    expect(own.photo.kind).toBe('blurred');
    expect(own.onboarding.stage).toBe('complete');

    const summary = await read<{
      opin: Resource<Page<unknown>>; rooms: Resource<Page<unknown>>;
      people: Resource<Page<unknown>>; unreadNotifications: Resource<number>;
    }>(adapter, 'ahora.getSummary');
    expect(summary.opin.status).toBe('populated');
    expect(summary.opin.data?.items.length).toBe(3);
    expect(summary.rooms.data?.items.length).toBe(3);
    expect(summary.people.data?.items.length).toBe(4);

    // One read per required surface.
    expect((await read<Page<unknown>>(adapter, 'opin.list', { mode: 'all', cursor: null, limit: 20 })).items.length).toBe(4);
    expect((await read<Page<unknown>>(adapter, 'rooms.list', { cursor: null, limit: 20 })).items.length).toBe(4);
    expect((await read<Page<unknown>>(adapter, 'privateChat.list', { cursor: null, limit: 20 })).items.length).toBe(3);
    expect((await read<Page<unknown>>(adapter, 'requests.list', { direction: 'incoming', cursor: null, limit: 20 })).items.length).toBe(2);
    expect((await read<Page<unknown>>(adapter, 'people.list', { cursor: null, limit: 20 })).items.length).toBe(6);
    expect((await read<Page<unknown>>(adapter, 'notifications.list', { cursor: null, limit: 20 })).items.length).toBe(3);
    expect((await read<ProductRules>(adapter, 'app.getRules')).pageLimitMax).toBe(20);
    expect((await read<{ language: string }>(adapter, 'preferences.get')).language).toBe('es');
    expect((await read<{ stage: string }>(adapter, 'onboarding.getState')).stage).toBe('complete');
    expect(await read<Blob>(adapter, 'photo.readBlurred', { presentationHandle: 'qa-handle-p1', photoVersion: 'qa-p1' })).toBeInstanceOf(Blob);
  });

  it('las_mutaciones_y_lo_no_listado_siguen_fail_closed', async () => {
    vi.stubEnv('VITE_LOCAL_VISUAL_QA', 'true');
    const adapter = attachLocalVisualQaPorts(gatePorts(createUnavailablePorts()));
    localVisualQa.activate();

    for (const operation of ['auth.signIn', 'auth.signOut', 'opin.create', 'privateChat.send', 'photo.beginUpload', 'preferences.updatePrivacy'] as const) {
      const r = await call(adapter, operation, {});
      expect(r.ok).toBe(false);
      expect(!r.ok && r.code).toBe('BACKEND_NOT_READY');
    }
    // Originals are never exposed by the visual mode.
    const original = await call(adapter, 'photo.readOriginal', { presentationHandle: 'qa-handle-p1', photoVersion: 'qa-p1' });
    expect(original.ok).toBe(false);
  });

  it('el_guard_de_presentacion_deja_pasar_solo_con_el_modo_activo', async () => {
    vi.stubEnv('VITE_LOCAL_VISUAL_QA', 'true');
    const overlay = attachLocalVisualQaPorts(gatePorts(createUnavailablePorts()));
    vi.spyOn(ports, 'invoke').mockImplementation(overlay.invoke);

    function Harness() {
      const { bumpScope } = useApp();
      return (
        <>
          <button type="button" onClick={bumpScope}>refresh</button>
          <EligibilityGate><p>QA_AREA</p></EligibilityGate>
        </>
      );
    }

    await renderSettled(<AppProvider><Harness /></AppProvider>);
    await waitFor(() => expect(screen.queryByText('Cargando')).not.toBeInTheDocument());
    expect(screen.queryByText('QA_AREA')).not.toBeInTheDocument();

    localVisualQa.activate();
    fireEvent.click(screen.getByText('refresh'));
    expect(await screen.findByText('QA_AREA')).toBeInTheDocument();

    localVisualQa.reset();
    fireEvent.click(screen.getByText('refresh'));
    await waitFor(() => expect(screen.queryByText('QA_AREA')).not.toBeInTheDocument());
  });

  it('la_pantalla_fail_closed_del_gate_es_el_encabezado_de_nivel_1', async () => {
    // Sin sesión y sin backend el gate sustituye la página entera: su título debe ser el h1
    // (AuthLayout no aporta otro), no un h3 huérfano dentro de <main>.
    await renderSettled(<AppProvider><EligibilityGate><p>QA_AREA</p></EligibilityGate></AppProvider>);
    const heading = await screen.findByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent('Necesitas una cuenta para entrar.');
    expect(screen.queryByText('QA_AREA')).not.toBeInTheDocument();
  });

  // ------------------------------------------------------ 6 · salir / reset

  it('salir_del_modo_devuelve_el_estado_normal', async () => {
    vi.stubEnv('VITE_LOCAL_VISUAL_QA', 'true');
    const adapter = attachLocalVisualQaPorts(gatePorts(createUnavailablePorts()));
    localVisualQa.activate();
    expect(localVisualQa.isActive()).toBe(true);
    expect(window.sessionStorage.getItem('chactivo.local-visual-qa')).toBe('active');
    expect((await call(adapter, 'auth.getState')).ok).toBe(true);

    localVisualQa.reset();

    expect(localVisualQa.isActive()).toBe(false);
    expect(localVisualQa.snapshot()).toBe(false);
    expect(window.sessionStorage.getItem('chactivo.local-visual-qa')).toBeNull();
    const after = await call(adapter, 'auth.getState');
    expect(after.ok).toBe(false);
    expect(!after.ok && after.code).toBe('BACKEND_NOT_READY');
  });

  it('las_lecturas_visuales_de_esencias_y_album_llegan_a_sus_componentes', async () => {
    vi.stubEnv('VITE_LOCAL_VISUAL_QA', 'true');
    localVisualQa.activate();
    const essences = attachLocalVisualQaEssences(createUnavailableEssencesPorts());
    const album = attachLocalVisualQaAlbum(createUnavailableAlbumPorts());

    await renderSettled(
      <AppProvider>
        <EssenceFeed adapter={essences} limit={20} />
        <OwnAlbumPanel adapter={album} />
      </AppProvider>,
    );

    expect(await screen.findByText('La mejor conversación empieza con una pregunta honesta.')).toBeInTheDocument();
    expect(await screen.findByLabelText('Fotos de tu álbum')).toBeInTheDocument();

    // Even with the mode on, writing stays fail-closed and actions stay unavailable.
    const created = await essences.createEssence({ clientMutationId: 'qa', type: 'essence', content: 'texto' });
    expect(created.ok).toBe(false);
    expect(album.certification('grantPhoto').available).toBe(false);
  });

  // ------------------------------- 7 · producción sigue fail-closed por diseño

  it('la_composicion_de_produccion_se_queda_sin_overlay', async () => {
    const base = gatePorts(createUnavailablePorts());
    // Without the flag every attach returns the very same adapter.
    expect(attachLocalVisualQaPorts(base)).toBe(base);
    const r = await call(base, 'auth.getState');
    expect(r.ok).toBe(false);
    expect(!r.ok && r.code).toBe('BACKEND_NOT_READY');
  });

  it('el_overlay_solo_se_compone_tras_dev_y_la_senal_explicita', () => {
    const src = (file: string) => readFileSync(join(process.cwd(), 'src', file), 'utf8');
    const runtime = src('v2/runtime.tsx');
    expect(runtime).toContain("import.meta.env.DEV && import.meta.env.VITE_LOCAL_VISUAL_QA === 'true'");
    expect(runtime).toMatch(/\? attachLocalVisualQaPorts\(productionPorts\)\s*:\s*productionPorts/);

    // Fixtures are reachable only through the guarded dynamic import in the overlay.
    const overlay = src('qa/overlay.ts');
    expect(overlay).toMatch(/import\(['"]\.\/fixtures['"]\)/);

    const files: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) walk(full);
        else if (/\.(ts|tsx)$/.test(entry)) files.push(full);
      }
    };
    walk(join(process.cwd(), 'src'));

    const staticFixtures = files.filter((file) => {
      if (file.endsWith(join('qa', 'fixtures.ts'))) return false;
      return /from ['"](@\/qa\/fixtures|\.\/fixtures)['"]/.test(readFileSync(file, 'utf8'));
    });
    expect(staticFixtures).toEqual([]);

    const contractsTouchingQa = files
      .filter((file) => file.includes(join('src', 'contracts')))
      .filter((file) => /@\/qa\//.test(readFileSync(file, 'utf8')));
    expect(contractsTouchingQa).toEqual([]);
  });
});
