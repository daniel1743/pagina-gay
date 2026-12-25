import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { QueryClient } from '@tanstack/react-query';
import { createRouter } from '@tanstack/react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, screen } from '@testing-library/react';
import { renderSettled } from './render-settled';
import { AppProvider, ports } from '@/v2/runtime';
import type { AuthSession } from '@/contracts/models';
import { routeTree } from '@/routeTree.gen';
import { Route as AppLayoutRoute, allowsInformationalSupport, INFORMATIONAL_SUPPORT_ROUTE_ID } from '@/routes/_app';

/**
 * D-SUP-01 — ayuda informacional antes de completar la incorporación.
 *
 * Lo que este guard impide que vuelva: que una persona atrapada en el onboarding
 * no tenga ninguna pantalla de ayuda, y que el bypass que la desbloquea se
 * convierta en una puerta al árbol protegido. El árbol real (`routeTree`) es la
 * fuente de los route id: si alguien renombra `/soporte`, este test lo dice.
 */
const navigate = vi.fn();
const leaf = vi.hoisted(() => ({ routeId: '/_app/soporte/' }));

vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>();
  return {
    ...actual,
    Outlet: () => <div data-testid="outlet">CONTENIDO_HIJO</div>,
    useMatches: () => [{ routeId: '/__root__' }, { routeId: '/_app' }, { routeId: leaf.routeId }],
    useNavigate: () => navigate,
    // `to` + `params` se resuelven a un href real; el resto de props del router
    // (`search`, `replace`, …) no son atributos HTML y no deben llegar al DOM.
    Link: ({ to, params, children }: { to: string; params?: Record<string, string>; children: React.ReactNode }) => (
      <a href={String(to).replace(/\$(\w+)/g, (_m, key: string) => String(params?.[key] ?? ''))}>{children}</a>
    ),
  };
});

afterEach(async () => { await act(async () => {}); cleanup(); vi.restoreAllMocks(); navigate.mockClear(); });

const ROOT = join(__dirname, '..', '..');
const AppLayout = (AppLayoutRoute as unknown as { options: { component: React.ComponentType } }).options.component;

const onboardingOf = (stage: NonNullable<AuthSession['onboarding']>['stage']): AuthSession['onboarding'] => ({
  stage,
  requirements: [
    { key: 'age', satisfied: stage !== 'age_policy', requiredVersion: 'age-1' },
    { key: 'policy', satisfied: stage !== 'age_policy', requiredVersion: 'policy-1' },
    { key: 'photo', satisfied: false, requiredVersion: null },
  ],
  photoOperationId: null, photoVersion: null, canRetry: true, canComplete: false, error: null,
});

const sessionOf = (status: AuthSession['status'], stage: NonNullable<AuthSession['onboarding']>['stage'] = 'photo'): AuthSession => ({
  status, ownProfileId: status === 'signed_out' ? null : 'test-only', scopeRevision: 'support-r1', onboarding: onboardingOf(stage),
});

/** Route id REAL que el árbol resuelve para una URL. */
function routeIdFor(path: string): string | undefined {
  const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
  return router.matchRoutes(path).at(-1)?.routeId;
}

async function renderApp(status: AuthSession['status'], path: string, stage?: NonNullable<AuthSession['onboarding']>['stage']) {
  leaf.routeId = routeIdFor(path)!;
  vi.spyOn(ports, 'invoke').mockResolvedValue({ ok: true, data: sessionOf(status, stage) });
  return renderSettled(<AppProvider><AppLayout /></AppProvider>);
}

const helpLink = () => screen.getByRole('link', { name: /¿Necesitas ayuda\?/ });
const hasOutlet = (view: Awaited<ReturnType<typeof renderSettled>>) => Boolean(view.queryByTestId('outlet'));

describe('El route id del árbol real coincide con el que autoriza el bypass', () => {
  it('soporte_es_la_unica_ruta_que_el_bypass_abre', () => {
    expect(INFORMATIONAL_SUPPORT_ROUTE_ID).toBe('/_app/soporte/');
    expect(routeIdFor('/soporte')).toBe(INFORMATIONAL_SUPPORT_ROUTE_ID);
    // Ni siquiera las rutas de ticket entran: el canal no existe y abrirlas a
    // medias haría creer que se puede enviar algo.
    for (const path of ['/soporte/nuevo', '/soporte/t1']) {
      expect(allowsInformationalSupport('bootstrap', routeIdFor(path)), path).toBe(false);
    }
    // El resto del árbol protegido tampoco.
    for (const path of ['/ahora', '/personas', '/personas?x=1', '/chat', '/chat/salas', '/chat/privados/t1', '/chat/solicitudes', '/perfil', '/u/p1', '/notificaciones', '/ajustes/privacidad', '/opin']) {
      const id = routeIdFor(path.split('?')[0]!);
      if (!id?.startsWith('/_app')) continue;
      expect(allowsInformationalSupport('bootstrap', id), path).toBe(false);
    }
  });

  it('sin_sesion_o_sin_incorporacion_pendiente_no_hay_bypass', () => {
    // S-01 (canal para quien no puede iniciar sesión) sigue sin decisión del
    // owner: esta pantalla no inventa un acceso anónimo.
    for (const status of ['signed_out', 'anonymous_denied', 'eligible', 'error', 'loading'] as const) {
      expect(allowsInformationalSupport(status, INFORMATIONAL_SUPPORT_ROUTE_ID), status).toBe(false);
    }
    expect(allowsInformationalSupport(undefined, INFORMATIONAL_SUPPORT_ROUTE_ID)).toBe(false);
  });
});

describe('La persona en incorporación puede abrir la ayuda informacional', () => {
  it('en_bootstrap_soporte_renderiza_el_marco_informativo_y_su_contenido', async () => {
    const view = await renderApp('bootstrap', '/soporte');
    expect(hasOutlet(view)).toBe(true);
    expect(view.container.textContent).toContain('Ayuda informativa');
    // Marco público: nada de la nav protegida ni del menú de cuenta.
    const hrefs = [...view.container.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    for (const forbidden of ['/ahora', '/chat', '/chat/salas', '/personas', '/perfil', '/u/me']) expect(hrefs).not.toContain(forbidden);
    expect(hrefs).toContain('/incorporacion');
    expect(hrefs).toContain('/faq');
    // Sigue sin haber nada enviable.
    expect(view.container.querySelector('form')).toBeNull();
    expect(view.container.querySelector('textarea')).toBeNull();
    expect(view.container.querySelector('input')).toBeNull();
  });

  it('puede_volver_a_su_incorporacion_y_a_las_preguntas_frecuentes', async () => {
    const view = await renderApp('bootstrap', '/soporte');
    const labels = [...view.container.querySelectorAll('a')].map((a) => a.textContent?.trim());
    expect(labels).toContain('Volver a mi incorporación');
    expect(labels).toContain('Preguntas frecuentes');
  });
});

describe('El estado bloqueante siempre ofrece una salida de ayuda', () => {
  it.each([
    ['edad y normas', '/ahora', 'age_policy', 'Completa tu incorporación'],
    ['foto obligatoria', '/personas', 'photo', 'Te falta la foto.'],
    ['chat', '/chat', 'photo', 'Te falta la foto.'],
    ['soporte/nuevo', '/soporte/nuevo', 'photo', 'Te falta la foto.'],
    ['soporte/ticket', '/soporte/t1', 'photo', 'Te falta la foto.'],
  ] as const)('%s no muestra contenido y sí la salida a /faq', async (_name, path, stage, title) => {
    const view = await renderApp('bootstrap', path, stage);
    expect(hasOutlet(view)).toBe(false);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(title);
    expect(helpLink()).toHaveAttribute('href', '/faq');
  });

  it('sin_sesion_el_gate_explica_y_ofrece_ayuda_sin_prometer_ticket', async () => {
    const view = await renderApp('signed_out', '/soporte');
    expect(hasOutlet(view)).toBe(false);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Necesitas una cuenta para entrar.');
    expect(helpLink()).toHaveAttribute('href', '/faq');
    expect(view.container.textContent).not.toMatch(/enviar (un )?ticket|enviar mensaje/i);
  });

  it('/faq_es_publica_y_el_gate_no_la_bloquea', () => {
    // /faq no cuelga de `_app`: no pasa por el gate, así que una persona en
    // incorporación la abre con normalidad.
    expect(routeIdFor('/faq')).toBe('/faq');
    expect(routeIdFor('/faq')?.startsWith('/_app')).toBe(false);
  });

  /**
   * El gate redirige a `/incorporacion` a quien está en `bootstrap`, así que la
   * pantalla que de verdad ve esa persona es la incorporación, no el panel del
   * gate. La salida de ayuda tiene que estar también ahí.
   */
  it('el_paso_de_foto_de_la_incorporacion_muestra_la_salida', async () => {
    const { Route: PhotoRoute } = await import('@/routes/incorporacion/foto');
    const PhotoStep = (PhotoRoute as unknown as { options: { component: React.ComponentType } }).options.component;
    vi.spyOn(ports, 'invoke').mockImplementation((async (operation: string) => {
      if (operation === 'auth.getState') return { ok: true, data: sessionOf('bootstrap', 'photo') };
      if (operation === 'onboarding.getState') return { ok: true, data: onboardingOf('photo') };
      return { ok: false, error: { code: 'BACKEND_NOT_READY', message: 'Función pendiente de habilitación.', retryable: false } };
    }) as unknown as typeof ports.invoke);

    const view = await renderSettled(<AppProvider><PhotoStep /></AppProvider>);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Tu foto de perfil');
    expect(helpLink()).toHaveAttribute('href', '/faq');
    expect(view.container.querySelector('form')).toBeNull();
  });

  it('el_paso_de_edad_y_normas_tambien_la_muestra', async () => {
    // La pantalla lee sus search params con `Route.useSearch()`, que necesita un
    // router montado; el guard comprueba que la salida está en la pantalla.
    const source = readFileSync(join(ROOT, 'src/routes/incorporacion/index.tsx'), 'utf8');
    expect(source).toMatch(/import \{ HelpExit \} from '@\/components\/v2\/HelpExit'/);
    expect(source).toMatch(/<HelpExit \/>/);
  });
});

describe('Las rutas de ticket siguen fail-closed', () => {
  it('no_existe_ninguna_operacion_de_ticket_en_el_contrato', () => {
    const manifest = JSON.parse(readFileSync(join(ROOT, 'src/contracts/capabilities.json'), 'utf8')) as {
      operations?: Record<string, unknown>; capabilities?: Record<string, unknown>;
    };
    const names = Object.keys(manifest.operations ?? manifest.capabilities ?? {});
    expect(names.filter((name) => /support|ticket/i.test(name))).toEqual([]);
  });

  it('una_llamada_a_soporte_falla_cerrada', async () => {
    for (const operation of ['support.createTicket', 'support.list', 'support.reply'] as const) {
      const result = await ports.invoke(operation as never, {} as never, { scopeRevision: 'support-r1' });
      expect(result.ok, `${operation} respondió como si existiera`).toBe(false);
    }
  });
});

describe('No se inventa canal de contacto ni se suplanta OI-03', () => {
  const email = /[\w.+-]+@[\w-]+\.[\w.]+/;
  const impersonation = /canal legal|ejercer tus derechos|responsable del tratamiento|soporte@/i;

  it('la_pantalla_de_ayuda_no_inventa_correo_ni_buzon', async () => {
    const view = await renderApp('bootstrap', '/soporte');
    expect(view.container.textContent ?? '').not.toMatch(email);
    expect(view.container.textContent ?? '').not.toMatch(impersonation);
    // El hueco se declara en palabras, no se rellena con un canal falso.
    expect(view.container.textContent).toContain('no hay un canal de contacto alternativo');
  });

  it('ni_el_gate_ni_la_superficie_de_soporte_nombran_un_buzon', () => {
    const files = ['src/components/v2/EligibilityGate.tsx', 'src/components/v2/SupportUnavailable.tsx', 'src/components/v2/layout/InformationalSupportLayout.tsx', 'src/routes/_app/soporte/index.tsx'];
    for (const file of files) {
      const source = readFileSync(join(ROOT, file), 'utf8');
      expect(source, `${file} menciona un correo`).not.toMatch(/soporte@|@chatactivo/i);
    }
  });
});

describe('El árbol protegido no gana ninguna ruta nueva', () => {
  it('soporte_sigue_siendo_el_unico_indice_informativo', () => {
    const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? walk(p) : [p];
    });
    const routeFiles = walk(join(ROOT, 'src/routes')).map((f) => f.replace(`${ROOT}/src/routes/`, '').replace(/\\/g, '/'));
    expect(routeFiles).not.toContain('soporte.tsx');
  });
});
