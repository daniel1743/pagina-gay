#!/usr/bin/env node
/**
 * Guarda de release: un build que se presenta como PUBLIC_RELEASE no puede
 * quedar `noindex`.
 *
 *   bun run verify:release        # exige VITE_PUBLIC_INDEXABLE=true
 *
 * Comprueba, sobre el artefacto ya construido en `.output`:
 *   1. el flag del pipeline en el momento de verificar;
 *   2. el HTML **servido** por el propio worker: index, follow en las
 *      superficies públicas y noindex en auth/privadas;
 *   3. sitemap.xml con exactamente las URLs públicas declaradas;
 *   4. robots.txt publicado (Allow + bloqueo de privadas).
 *
 * El paso 2 es el que atrapa el error silencioso: si el artefacto se construyó
 * sin el flag y se verifica con el flag puesto (jobs distintos en CI, o un
 * `build` ejecutado a mano tras `rm -rf .output`), el sitio queda `noindex`
 * igualmente. robots.txt y sitemap se regeneran en cada build, así que la
 * prueba que manda es el HTML servido.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(import.meta.dirname ?? process.cwd(), '..');
const output = join(root, '.output');
const fail = (message) => {
  console.error(`\n✗ RELEASE BLOCKED · ${message}\n`);
  process.exit(1);
};

// 1 · flag del pipeline
if (process.env.VITE_PUBLIC_INDEXABLE !== 'true') {
  fail(
    'PUBLIC_RELEASE requires VITE_PUBLIC_INDEXABLE=true. ' +
      'Rebuild with `VITE_PUBLIC_INDEXABLE=true bun run build` and re-run this check.',
  );
}

// 2 · artefacto
const robotsPath = join(output, 'public/robots.txt');
const sitemapPath = join(output, 'public/sitemap.xml');
for (const file of [robotsPath, sitemapPath, join(output, 'server/index.mjs')]) {
  if (!existsSync(file)) fail(`missing build artifact: ${file}. Run \`bun run build\` first.`);
}

// 2 · declaración de superficies públicas (fuente del head y del sitemap)
const expected = JSON.parse(readFileSync(join(root, 'src/v2/public-routes.json'), 'utf8'))
  .publicRoutes.filter((route) => route.sitemap.include)
  .map((route) => route.path);

// 3 · HTML servido por el worker compilado
const mod = await import(pathToFileURL(join(output, 'server/index.mjs')).href);
const handler = mod.default?.fetch ?? mod.fetch;
if (typeof handler !== 'function') fail('.output/server/index.mjs exposes no fetch handler.');

const env = { ASSETS: { fetch: async () => new Response('', { status: 404 }) } };
const ctx = { waitUntil() {}, passThroughOnException() {} };
const robotsMeta = async (path) => {
  const response = await handler(
    new Request(`https://chactivo.com${path}`, { headers: { accept: 'text/html' } }),
    env,
    ctx,
  );
  const body = await response.text();
  return { status: response.status, content: (body.match(/<meta name="robots" content="([^"]*)"/) ?? [])[1] };
};

// `/normas-comunidad` fue la URL de las normas de V1. Ya no es una superficie
// indexable: es un 301 permanente a la autoridad única, y se verifica abajo.
const indexable = [...expected];
const noindex = ['/chat-gay-chile', '/mx/cdmx', '/ar/buenos-aires', '/es/madrid', '/br/sao-paulo', '/entrar', '/crear-cuenta', '/recuperar', '/restablecer'];

for (const path of indexable) {
  const { status, content } = await robotsMeta(path);
  if (status !== 200) fail(`${path} answered ${status} in the release build.`);
  if (content !== 'index, follow') fail(`${path} is \`${content ?? 'missing meta robots'}\` — release build is not indexable.`);
}
for (const path of noindex) {
  const { content } = await robotsMeta(path);
  if (content !== 'noindex, nofollow') fail(`${path} is \`${content ?? 'missing meta robots'}\` — must stay noindex.`);
}

// La URL histórica de las normas tiene que seguir siendo un 301 a la canónica:
// es la única forma de no publicar «Blindaje de comunidad» como texto vigente
// sin romper los enlaces entrantes que ya existen.
const legacyNorms = await handler(
  new Request('https://chactivo.com/normas-comunidad', { headers: { accept: 'text/html' } }),
  env,
  ctx,
);
if (legacyNorms.status !== 301) fail(`/normas-comunidad answered ${legacyNorms.status}, expected 301.`);
const legacyLocation = legacyNorms.headers.get('location');
if (legacyLocation !== '/legal/normas') fail(`/normas-comunidad → ${legacyLocation ?? 'no location'}, expected /legal/normas.`);

// 4 · sitemap
const sitemap = readFileSync(sitemapPath, 'utf8');
const locs = [...sitemap.matchAll(/<loc>https:\/\/chactivo\.com(\/[^<]*)<\/loc>/g)].map((match) => match[1]);
if (JSON.stringify(locs) !== JSON.stringify(expected)) {
  fail(`sitemap URLs do not match public-routes.json.\n  expected: ${expected.join(', ')}\n  found:    ${locs.join(', ')}`);
}

// 5 · robots
const robots = readFileSync(robotsPath, 'utf8');
if (!/^Allow: \/$/m.test(robots)) fail('robots.txt does not allow crawling (missing `Allow: /`).');
if (/^Disallow: \/$/m.test(robots)) fail('robots.txt blocks the whole site (`Disallow: /`).');
for (const privatePath of ['/entrar', '/crear-cuenta', '/recuperar', '/restablecer', '/chat', '/admin', '/api/']) {
  if (!robots.includes(`Disallow: ${privatePath}`)) fail(`robots.txt does not disallow ${privatePath}.`);
}

console.log(`✓ RELEASE OK · ${indexable.length} indexables, ${noindex.length} noindex, sitemap ${locs.length} URLs`);
