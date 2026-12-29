import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { renderSettled } from './render-settled';
import { AppProvider, ports } from '@/v2/runtime';
import { matchLegacyRoute } from '@/v2/legacy-routes';
import { preservedLandings } from '@/v2/preserved-content';
import { v1Norms20260412 } from '@/forensics/v1-norms-2026-04-12';
import { Route as LegalRoute } from '@/routes/legal/$slug';
import { Route as LegacyNormsRoute } from '@/routes/normas-comunidad';
import { LegacyLegalRecovery } from '@/routes/incorporacion/index';
import type { OnboardingState } from '@/contracts/models';

/**
 * Autoridad única de las rutas legales (D-02 = A) y honestidad del onboarding.
 *
 * Lo que este guard impide que vuelva: que una URL legada presente el texto V1
 * como vigente, que `/legal/*` publique un borrador, que una pantalla invente
 * datos del responsable, y que el registro simule una aceptación que ningún
 * backend registró.
 */
const ROOT = join(__dirname, '..', '..');
const CANONICAL = { terms: '/legal/terminos', privacy: '/legal/privacidad', norms: '/legal/normas' } as const;

const slugState = vi.hoisted(() => ({ slug: 'normas' }));
// Sólo se sustituye lo que necesita un router montado: `redirect` y la forma de
// `Response` son los reales, porque el 301 es justamente lo que se comprueba.
vi.mock('@tanstack/react-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-router')>();
  return {
    ...actual,
    createFileRoute: () => (options: Record<string, unknown>) => ({
      ...options,
      // Se expone también como `.options` para poder invocar `beforeLoad` igual
      // que lo haría el router.
      options,
      useParams: () => ({ slug: slugState.slug }),
    }),
    Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
    notFound: () => { throw new Error('notFound'); },
    useParams: () => ({ slug: slugState.slug }),
  };
});

afterEach(async () => { await act(async () => {}); cleanup(); vi.restoreAllMocks(); });

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const sources = walk(join(ROOT, 'src')).filter((f) => /\.(ts|tsx)$/.test(f));
const read = (absolute: string) => readFileSync(absolute, 'utf8');
/** Todo lo que puede acabar pintado o compilado en el navegador. */
const renderable = sources.filter((f) => !f.includes(join('src', 'test')) && !f.includes(join('src', 'review')));

const LegalPage = (LegalRoute as unknown as { component: React.ComponentType }).component;

async function mountLegal(slug: string) {
  slugState.slug = slug;
  const view = await renderSettled(<LegalPage />);
  return view;
}

describe('D-02 = A · una sola autoridad de rutas', () => {
  it('la_url_legada_hace_301_a_la_canonica_en_servidor_y_en_cliente', () => {
    // 1. El entry SSR resuelve el 301 antes de renderizar: cubre enlaces externos
    //    y rastreadores que no ejecutan JS.
    expect(matchLegacyRoute('/normas-comunidad')).toEqual({ status: 301, location: CANONICAL.norms });
    // Con barra final, igual: el matcher normaliza la ruta.
    expect(matchLegacyRoute('/normas-comunidad/')).toEqual({ status: 301, location: CANONICAL.norms });

    // 2. La navegación de cliente nunca pasa por el servidor: el `beforeLoad` de
    //    la ruta lanza el mismo 301.
    const beforeLoad = (LegacyNormsRoute as unknown as { options: { beforeLoad: () => never } }).options.beforeLoad;
    let thrown: unknown;
    try { beforeLoad(); } catch (error) { thrown = error; }
    expect(thrown).toBeInstanceOf(Response);
    const redirect = thrown as Response & { options: { to: string; params: { slug: string } } };
    expect(redirect.status).toBe(301);
    expect(redirect.options.to).toBe('/legal/$slug');
    expect(redirect.options.params.slug).toBe('normas');
  });

  it('ningun_enlace_visible_apunta_a_la_url_legada', () => {
    // Sólo la propia ruta (para declararse) y el archivo forense pueden nombrarla.
    const allowed = ['normas-comunidad.tsx', 'v1-norms-2026-04-12.ts', 'legacy-routes.json', 'routeTree.gen.ts'];
    const offenders = renderable
      .filter((f) => !allowed.some((name) => f.endsWith(name)))
      .filter((f) => /\/normas-comunidad/.test(read(f)))
      .map((f) => f.replace(ROOT, ''));
    expect(offenders, `enlaces a la URL legada: ${offenders.join(', ')}`).toEqual([]);
  });

  it('todo_enlace_legal_usa_uno_de_los_cuatro_slugs_canonicos', () => {
    const canonicalSlugs = new Set(['terminos', 'privacidad', 'normas', 'seguridad']);
    const used = renderable.flatMap((f) => [...read(f).matchAll(/slug:\s*'([a-z-]+)'/g)].map((m) => m[1]!));
    expect(used.length).toBeGreaterThan(0);
    for (const slug of used) expect(canonicalSlugs.has(slug), `slug legal desconocido: ${slug}`).toBe(true);
  });
});

describe('La versión legal 1.0 publicada no mezcla el material forense V1', () => {
  it('se_conserva_como_material_forense_y_no_tiene_superficie', () => {
    expect(v1Norms20260412.status).toBe('NOT_IN_FORCE');
    expect(v1Norms20260412.legacyPath).toBe('/normas-comunidad');
    expect(v1Norms20260412.canonicalPath).toBe(CANONICAL.norms);
    // El texto sigue íntegro para poder citarlo: no se borró, se retiró.
    expect(v1Norms20260412.sections.length).toBeGreaterThan(0);

    // Ya no es una superficie preservada y ningún módulo renderizable lo importa.
    expect((preservedLandings as Record<string, unknown>)['/normas-comunidad']).toBeUndefined();
    const importers = renderable.filter((f) => /from\s+['"][^'"]*forensics\//.test(read(f)));
    expect(importers.map((f) => f.replace(ROOT, ''))).toEqual([]);
  });

  it('la_pagina_de_normas_publica_la_version_1_0_sin_el_texto_forense_V1', async () => {
    const view = await mountLegal('normas');
    const text = view.container.textContent ?? '';

    expect(text).toContain('Normas de la comunidad');
    expect(text).toContain('Vigente · Versión 1.0');
    expect(text).toContain('Estas normas son la versión 1.0 vigente');

    // Ni el V1 («Blindaje de comunidad») ni los banners históricos se filtran.
    for (const leaked of ['Blindaje', 'Cero tolerancia', 'Resumen operativo', '2026-04-12', 'Al continuar en Chactivo']) {
      expect(text, `contenido no vigente publicado: ${leaked}`).not.toContain(leaked);
    }
  });

  it('la_ruta_no_importa_ningun_borrador', () => {
    const route = read(join(ROOT, 'src/routes/legal/$slug.tsx'));
    // Ni importa un `.md` ni carga el archivo forense: el copy es propio y corto.
    expect(route).not.toMatch(/import[^;]*from\s+['"][^'"]*\.md['"]/);
    expect(route).not.toMatch(/forensics/);
  });
});

describe('Términos y privacidad sólo muestran datos autorizados', () => {
  it.each([['terminos'], ['privacidad'], ['seguridad']] as const)('%s declara la versión 1.0', async (slug) => {
    const view = await mountLegal(slug);
    const text = view.container.textContent ?? '';
    expect(text).toMatch(/versión 1\.0 vigente|guía 1\.0 vigente/i);
    expect(text).not.toMatch(/borrador no vigente|en preparación/i);
  });

  it.each([['terminos'], ['privacidad']] as const)('%s muestra identidad y contacto autorizados sin inventar datos fiscales', async (slug) => {
    const view = await mountLegal(slug);
    const text = view.container.textContent ?? '';
    expect(text).toContain('Daniel Falcón');
    expect(text).toContain('persona natural');
    expect(text).toContain('Santiago, Región Metropolitana, Chile');
    expect(text).toContain('chactivo@outlook.com');
    expect(text).not.toMatch(/\b(RUT|NIF|CIF|razón social)\b/i);
    expect(text).not.toMatch(/\b\d{1,2}\.\d{3}\.\d{3}-[\dkK]\b/);
  });
});

describe('Registro · aceptación legal server-side y recuperación de cuentas antiguas', () => {
  const onboarding = () => read(join(ROOT, 'src/routes/incorporacion/index.tsx'));

  it('el_onboarding_solo_ofrece_recuperacion_a_cuentas_antiguas', () => {
    const source = onboarding();
    expect(source).toContain("useOp('legal.getAcceptanceState'");
    expect(source).toContain("useMutation('onboarding.acceptPolicyAge'");
    expect(source).toContain("useMutation('legal.acceptDocument'");
    expect(source).toContain('Tu cuenta es anterior al registro legal actual');
    expect(source).not.toContain('localStorage');
  });

  it('el_registro_concentra_las_aceptaciones_y_usa_fuente_registration', () => {
    const source = read(join(ROOT, 'src/components/v2/AuthForms.tsx'));
    expect(source).toContain('registrationLegal: { adult: true, documents: [\'terms\', \'privacy\', \'community_policy\'] }');
    expect(source).toContain('Tengo 18 años o más.');
  });

  it('ni_el_registro_ni_la_incorporacion_guardan_una_aceptacion_en_el_navegador', () => {
    for (const file of ['src/routes/incorporacion/index.tsx', 'src/components/v2/AuthForms.tsx']) {
      const source = read(join(ROOT, file));
      expect(source, `${file} guarda una aceptación local`).not.toMatch(/localStorage|sessionStorage|indexedDB/i);
    }
  });

  it('el_registro_envia_una_intencion_pendiente_y_no_recibos_ni_versiones', () => {
    const source = read(join(ROOT, 'src/components/v2/AuthForms.tsx'));
    const payload = source.match(/invoke\('auth\.signUp',\s*(\{[^}]*\})/);
    expect(payload, 'auth.signUp no encontrado').not.toBeNull();
    expect(payload![1]).toMatch(/registrationLegal/);
    expect(payload![1]).toMatch(/adult: true/);
    expect(payload![1]).toMatch(/terms.*privacy.*community_policy/);
    expect(payload![1]).not.toMatch(/clientMutationId|policyVersion|ageRuleVersion|acceptanceId/i);
  });

  it('las_operaciones_de_aceptacion_fallan_cerradas_en_la_composicion_de_produccion', async () => {
    const context = { scopeRevision: 'legal-routes-r1' };
    for (const operation of ['onboarding.acceptPolicyAge', 'onboarding.complete'] as const) {
      const result = await ports.invoke(operation, {} as never, context);
      expect(result.ok, `${operation} aceptó sin backend certificado`).toBe(false);
    }
  });

  it('recupera una cuenta antigua con recibos server_side sin cerrar sesión', async () => {
    const onboarding: OnboardingState = {
      stage: 'age_policy',
      requirements: [
        { key: 'age', satisfied: false, requiredVersion: 'age-1' },
        { key: 'policy', satisfied: false, requiredVersion: 'policy-1' },
      ],
      photoOperationId: null, photoVersion: null, canRetry: true, canComplete: false, error: null,
    };
    const calls: string[] = [];
    vi.spyOn(ports, 'invoke').mockImplementation(async (operation) => {
      calls.push(operation);
      if (operation === 'auth.getState') return { ok: false, code: 'AUTH_REQUIRED', message: '', retryable: false } as never;
      if (operation === 'legal.getAcceptanceState') return { ok: true, data: {
        complete: false,
        documents: [
          { documentType: 'terms', required: true, currentVersion: '1.0', declared: false, accepted: false },
          { documentType: 'privacy', required: true, currentVersion: '1.0', declared: false, accepted: false },
          { documentType: 'community_policy', required: true, currentVersion: '1.0', declared: false, accepted: false },
        ],
      } } as never;
      if (operation === 'onboarding.acceptPolicyAge') return { ok: true, data: onboarding } as never;
      if (operation === 'legal.acceptDocument') return { ok: true, data: {
        acceptanceId: 'receipt-1', documentType: 'terms', documentVersion: '1.0', acceptedAt: '2026-12-28T00:00:00Z',
      } } as never;
      return { ok: false, code: 'NOT_CONFIRMED', message: '', retryable: false } as never;
    });
    const refresh = vi.fn();
    await renderSettled(<AppProvider><LegacyLegalRecovery state={onboarding} refresh={refresh} /></AppProvider>);
    expect(await screen.findByText('Completa las aceptaciones pendientes')).toBeInTheDocument();
    for (const checkbox of screen.getAllByRole('checkbox')) fireEvent.click(checkbox);
    fireEvent.click(screen.getByRole('button', { name: 'Aceptar y continuar' }));
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(calls).toEqual(expect.arrayContaining(['legal.getAcceptanceState', 'onboarding.acceptPolicyAge', 'legal.acceptDocument']));
    expect(calls.filter((operation) => operation === 'legal.acceptDocument')).toHaveLength(3);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
});
