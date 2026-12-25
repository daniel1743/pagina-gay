import { afterEach, describe, expect, it, vi } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { QueryClient } from '@tanstack/react-query';
import { createRouter, rootRouteId } from '@tanstack/react-router';

import {
  hreflangCluster,
  publicCanonicalPaths,
  publicLandingHead,
  publicLangForPath,
  publicRoutes,
} from '@/v2/seo';
import { preservedLandings } from '@/v2/preserved-content';
import {
  legacyHostRedirect,
  legacyRules,
  matchLegacyRoute,
  normalizeLegacyPath,
} from '@/v2/legacy-routes';
import { routeTree } from '@/routeTree.gen';

const root = resolve(process.cwd());
const SITEMAP_SCRIPT = join(root, 'scripts/prepare-public-sitemap.mjs');

const route = (path: string) => matchLegacyRoute(path);

/** Destinos a los que el mapa P0 puede apuntar: rutas reales de V2 o preservadas. */
const KNOWN_DESTINATIONS = new Set([
  '/',
  '/entrar',
  '/ahora',
  '/faq',
  '/chat/salas',
  '/mas-30',
  '/santiago',
  '/es',
  '/br',
  '/mx',
  '/ar',
  '/ar/buenos-aires',
  '/br/sao-paulo',
  '/u/:personId',
  // D-02 = A: la antigua URL de normas de V1 redirige a la autoridad única.
  '/legal/normas',
  '/sitemap.xml',
]);

afterEach(() => { vi.unstubAllEnvs(); });

describe('Preservación V1 · cadenas 301 ya consolidadas (§3.1 del mapa)', () => {
  // Siete de los 21 redirects de V1 apuntaban a destinos que V2 no tenía.
  it.each([
    ['/chat/mas-30', '/mas-30'],
    ['/chat/santiago', '/santiago'],
    ['/chat/es-main', '/es'],
    ['/chat/br-main', '/br'],
    ['/chat/mx-main', '/mx'],
    ['/chat/ar-main', '/ar'],
    ['/chat-gay-santiago-centro', '/santiago'],
  ])('%s → %s', (source, destination) => {
    expect(route(source)).toEqual({ status: 301, location: destination });
    // El destino debe estar preservado como estática, no ser un 404.
    expect(publicRoutes.map((r) => r.path)).toContain(destination);
  });
});

describe('Preservación V1 · mapa P0-B y C', () => {
  it.each([
    ['/chat/hablar-primero', '/'],
    ['/chat/principal', '/'],
    ['/foro-gay', '/'],
    ['/anonymous-forum', '/'],
    ['/anonymous-chat', '/entrar'],
    ['/preguntas-frecuentes', '/faq'],
    ['/argentina', '/ar'],
    ['/brasil', '/br'],
    ['/mexico', '/mx'],
    ['/argentina/buenos-aires', '/ar/buenos-aires'],
    ['/brasil/sao-paulo', '/br/sao-paulo'],
    ['/modal-arg', '/ar'],
    ['/modal-br', '/br'],
    ['/modal-mx', '/mx'],
    ['/modal-es', '/es'],
    ['/auth', '/entrar'],
    ['/lobby', '/chat/salas'],
    ['/home', '/ahora'],
    ['/inicio', '/ahora'],
    ['/profile/persona-1', '/u/persona-1'],
    ['/chat-secondary/sala-1', '/chat/salas'],
    ['/chat/otra-sala', '/chat/salas'],
    // El texto «Blindaje de comunidad Chactivo» no está en vigor: manda `/legal/normas`.
    ['/normas', '/legal/normas'],
    ['/normas-comunidad', '/legal/normas'],
    ['/sitemap-index.xml', '/sitemap.xml'],
  ])('%s → %s', (source, destination) => {
    expect(route(source)).toEqual({ status: 301, location: destination });
  });

  it('el 301 de www apunta al apex y no al revés', () => {
    expect(legacyHostRedirect('www.chactivo.com')).toBe('chactivo.com');
    expect(legacyHostRedirect('chactivo.com')).toBeNull();
    expect(legacyHostRedirect('localhost')).toBeNull();
  });

  it('ningún_redirect_apunta_a_la_portada_salvo_los_tres_duplicados_declarados', () => {
    const toRoot = legacyRules
      .filter((rule) => rule.kind === 'redirect' && rule.destination === '/')
      .map((rule) => rule.source);
    expect(toRoot.sort()).toEqual(['/anonymous-forum', '/chat/hablar-primero', '/chat/principal', '/foro-gay', '/gay', '/landing', '/premium']);
  });

  it('todos_los_destinos_del_mapa_son_rutas_conocidas', () => {
    for (const rule of legacyRules) {
      if (rule.kind !== 'redirect' || !rule.destination) continue;
      const target = rule.destination.replace(/:(\w+)/g, ':$1');
      expect(KNOWN_DESTINATIONS.has(target), `destino desconocido: ${rule.source} → ${target}`).toBe(true);
    }
  });
});

describe('Preservación V1 · retiradas explícitas (410)', () => {
  it.each([
    '/baul',
    '/thread/hilo-1',
    '/test',
    '/test-modal',
    '/es-test',
    '/gaming',
    '/video-chat-gay',
    '/eventos',
    '/hetero',
    '/hetero/chat',
    '/hetero/amistad',
    '/chat/gaming',
    '/chat/hetero-general',
  ])('%s responde 410', (source) => {
    expect(route(source)).toEqual({ status: 410 });
  });
});

describe('Preservación V1 · las rutas reales de V2 no se capturan', () => {
  it.each([
    '/',
    '/entrar',
    '/crear-cuenta',
    '/recuperar',
    '/restablecer',
    '/faq',
    '/es',
    '/br',
    '/mx',
    '/ar',
    '/global',
    '/santiago',
    '/mas-30',
    '/chat',
    '/chat/salas',
    '/chat/privados',
    '/chat/solicitudes',
    '/chat/salas/sala-1',
    '/mx/cdmx',
    '/ar/buenos-aires',
    '/es/madrid',
    '/br/sao-paulo',
    '/ahora',
    '/opin',
    '/u/persona-1',
    '/legal/normas',
  ])('%s sigue su curso normal', (path) => {
    expect(route(path)).toBeNull();
  });

  it('ningún_destino_del_mapa_cae_en_404_en_el_árbol_real', () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const rule of legacyRules) {
      if (rule.kind !== 'redirect' || !rule.destination) continue;
      const url = rule.destination.replace(/:\w+/, 'persona-1');
      // sitemap.xml es un artefacto estático generado antes del árbol SSR.
      if (url === '/sitemap.xml') continue;
      const leaf = router.matchRoutes(url).at(-1);
      expect(leaf?.routeId, `${rule.source} → ${url}`).not.toBe(rootRouteId);
    }
  });
});

describe('Preservación V1 · normalización de URL', () => {
  it('la_barra_final_y_las_mayúsculas_de_ruta_no_rompen_el_mapa', () => {
    expect(normalizeLegacyPath('/chat/mas-30/')).toBe('/chat/mas-30');
    expect(normalizeLegacyPath('//chat//mas-30//')).toBe('/chat/mas-30');
    expect(route('/chat/mas-30/')).toEqual({ status: 301, location: '/mas-30' });
  });

  it('las_rutas_con_ñ_percent_encoded_resuelven_igual', () => {
    expect(route('/espa%C3%B1a')).toEqual({ status: 301, location: '/es' });
    expect(route('/españa')).toEqual({ status: 301, location: '/es' });
  });
});

describe('SEO · índice de rutas públicas y sitemap', () => {
  it('el_sitemap_declara_las_nueve_urls_de_V1_y_ninguna_privada', () => {
    expect(publicCanonicalPaths).toEqual([
      '/', '/global', '/santiago', '/mas-30', '/es', '/br', '/mx', '/ar', '/faq',
    ]);
    for (const path of publicCanonicalPaths) {
      expect(path).not.toMatch(/^\/(chat|opin|personas|perfil|ajustes|entrar|crear-cuenta|recuperar|restablecer|u|esencias|soporte|notificaciones|legal)/);
    }
  });

  it('cada_superficie_preservada_declara_su_metadato_público', () => {
    for (const path of Object.keys(preservedLandings)) {
      const entry = publicRoutes.find((candidate) => candidate.path === path);
      expect(entry, `falta ${path} en public-routes.json`).toBeDefined();
      expect(entry?.title.length).toBeGreaterThan(0);
      expect(entry?.description.length).toBeGreaterThan(0);
    }
  });

  it('el_clúster_hreflang_conserva_las_seis_entradas_de_V1', () => {
    expect(hreflangCluster.map((entry) => entry.hreflang)).toEqual([
      'es-CL', 'x-default', 'es-MX', 'es-AR', 'es-ES', 'pt-BR',
    ]);
    for (const entry of hreflangCluster) {
      expect(publicRoutes.map((r) => r.path)).toContain(entry.path);
    }
  });
});

describe('SEO · head servido por ruta', () => {
  const meta = (head: { meta: { name?: string; content?: string }[] }, name: string) =>
    head.meta.find((entry) => entry.name === name);

  it('sin_el_flag_todas_las_superficies_preservadas_son_noindex', () => {
    for (const route of publicRoutes) {
      expect(meta(publicLandingHead(route.path), 'robots')?.content).toBe('noindex, nofollow');
    }
  });

  it('con_flag_y_producción_sólo_indexan_las_declaradas_indexables', () => {
    vi.stubEnv('VITE_PUBLIC_INDEXABLE', 'true');
    vi.stubEnv('PROD', true);

    for (const path of ['/', '/global', '/santiago', '/mas-30', '/es', '/br', '/mx', '/ar', '/faq']) {
      expect(meta(publicLandingHead(path), 'robots')?.content, path).toBe('index, follow');
    }
    // Paridad con lo que V1 servía: estas cinco rutas emitían noindex aunque
    // robots.txt las permitiese.
    for (const path of ['/chat-gay-chile', '/mx/cdmx', '/ar/buenos-aires', '/es/madrid', '/br/sao-paulo']) {
      expect(meta(publicLandingHead(path), 'robots')?.content, path).toBe('noindex, nofollow');
    }
  });

  it('el_clúster_hreflang_sólo_se_emite_en_las_cinco_páginas_que_V1_lo_declaraba', () => {
    vi.stubEnv('VITE_PUBLIC_INDEXABLE', 'true');
    vi.stubEnv('PROD', true);

    for (const path of ['/', '/mx', '/ar', '/es', '/br']) {
      const alternates = publicLandingHead(path).links.filter((link) => link.rel === 'alternate');
      expect(alternates, path).toHaveLength(6);
    }
    for (const path of ['/global', '/santiago', '/mas-30', '/faq', '/chat-gay-chile', '/mx/cdmx']) {
      expect(publicLandingHead(path).links.filter((link) => link.rel === 'alternate'), path).toHaveLength(0);
    }
  });

  it('el_idioma_del_documento_coincide_con_el_hreflang_de_su_página', () => {
    // `/br` se declara pt-BR en el clúster y en el sitemap: el HTML servido no
    // puede seguir diciendo lang="es" hasta que hidrate el cliente.
    expect(publicLangForPath('/br')).toBe('pt-BR');
    expect(publicLangForPath('/br/')).toBe('pt-BR');
    expect(publicLangForPath('/br/sao-paulo')).toBe('pt-BR');
    // Las rutas españolas conservan el `lang` base del root.
    expect(publicLangForPath('/')?.startsWith('es')).toBe(true);
    expect(publicLangForPath('/mx/cdmx')?.startsWith('es')).toBe(true);
    expect(publicLangForPath('/chat/salas')).toBeNull();
  });

  it('cada_página_preservada_declara_su_canonical_propio', () => {    for (const route of publicRoutes) {
      const canonical = publicLandingHead(route.path).links.find((link) => link.rel === 'canonical');
      expect(canonical?.href, route.path).toBe(`https://chactivo.com${route.path}`);
    }
  });
});

describe('SEO · sitemap y robots generados en build', () => {
  const build = (indexable: 'true' | 'false') => {
    const dir = mkdtempSync(join(tmpdir(), 'chactivo-seo-'));
    mkdirSync(join(dir, 'public'));
    execFileSync(process.execPath, [SITEMAP_SCRIPT], {
      cwd: dir,
      env: { ...process.env, VITE_PUBLIC_INDEXABLE: indexable },
      stdio: 'pipe',
    });
    return {
      sitemap: readFileSync(join(dir, 'public/sitemap.xml'), 'utf8'),
      robots: readFileSync(join(dir, 'public/robots.txt'), 'utf8'),
    };
  };

  it('sin_flag_el_build_no_publica_ninguna_url_y_bloquea_el_rastreo', () => {
    const { sitemap, robots } = build('false');
    expect(sitemap).not.toContain('<loc>');
    expect(robots).toMatch(/^User-agent: \*$/m);
    expect(robots).toMatch(/^Disallow: \/$/m);
  });

  it('con_flag_el_sitemap_tiene_las_nueve_urls_con_metadatos', () => {
    const { sitemap } = build('true');
    const locs = [...sitemap.matchAll(/<loc>https:\/\/chactivo\.com(\/[^<]*)<\/loc>/g)].map((match) => match[1]);
    expect(locs).toEqual([...publicCanonicalPaths]);
    expect(sitemap).toContain('<lastmod>2026-12-24</lastmod>');
    expect(sitemap).toContain('<priority>1.0</priority>');
    expect(sitemap).not.toMatch(/<loc>[^<]*\/(entrar|crear-cuenta|recuperar|legal|chat|opin|u\/)/);
  });

  it('con_flag_el_robots_reproduce_la_lista_privada_de_V1', () => {
    const { robots } = build('true');
    expect(robots).toContain('Allow: /');
    for (const path of ['/auth', '/lobby', '/profile', '/admin', '/api/', '/thread/', '/user/', '/private/']) {
      expect(robots, path).toContain(`Disallow: ${path}`);
    }
    for (const path of ['/entrar', '/crear-cuenta', '/recuperar', '/restablecer', '/chat']) {
      expect(robots, path).toContain(`Disallow: ${path}`);
    }
    expect(robots).toMatch(/\*\.json\$/);
    expect(robots).toContain('Sitemap: https://chactivo.com/sitemap.xml');
  });
});
