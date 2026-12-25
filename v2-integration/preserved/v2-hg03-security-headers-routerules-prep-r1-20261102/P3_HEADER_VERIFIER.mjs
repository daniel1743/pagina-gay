#!/usr/bin/env node
/**
 * P3_HEADER_VERIFIER · HG-03
 * =====================================================================
 * Verifica las 7 familias de cabeceras sobre un deployment de PREVIEW.
 *
 * Modos:
 *   node P3_HEADER_VERIFIER.mjs --base https://chactivo-v2-xxx.vercel.app [--json out.json]
 *   node P3_HEADER_VERIFIER.mjs --fixture ./p3.fixture.json [--json out.json]
 *   node P3_HEADER_VERIFIER.mjs --selftest        # valida el propio verificador, sin red
 *
 * Guardas del instrumento:
 *   - rechaza cualquier host de producción (chactivo.com / www.chactivo.com)
 *   - exige https salvo localhost/127.0.0.1
 *   - no escribe nada salvo el --json que se le pida
 *   - exit 0 = PASS, 1 = FAIL, 2 = uso/guardas
 *
 * Contrato: <raíz>/vercel.json (V1) + HEADER_MATRIX.md (D-01).
 * D-01: `/**` NO declara CORS; `/api/**` sí → C-03 exige ACAO AUSENTE en `/`.
 */

import { readFileSync, writeFileSync } from 'node:fs';

const SECURITY = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'x-xss-protection': '1; mode=block',
  'referrer-policy': 'strict-origin-when-cross-origin',
};
const CORS_SITE = {
  'access-control-allow-origin': 'https://chactivo.com',
  'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'access-control-allow-headers': 'X-Requested-With, Content-Type, Authorization',
};
const IMMUTABLE = 'max-age=31536000, immutable';
const REVALIDATE = 'max-age=3600';
const PRODUCTION_HOSTS = /(^|\.)chactivo\.com$/i;

const args = process.argv.slice(2);
const argOf = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? null : (args[i + 1] ?? null);
};
const has = (name) => args.includes(name);

const results = [];
const record = (id, path, ok, detail) => {
  results.push({ id, path, ok, detail: String(detail ?? '') });
  const tag = ok === true ? 'PASS' : ok === 'warn' ? 'WARN' : 'FAIL';
  console.log(`  ${tag}  ${id.padEnd(8)} ${path.padEnd(26)} ${detail ?? ''}`);
  return ok;
};
const h = (headers, name) => {
  const v = headers?.[name.toLowerCase()];
  return typeof v === 'string' ? v.trim() : undefined;
};

/** Duplicación contradictoria: mismo nombre con dos valores distintos unidos por coma. */
function contradiction(headers, name) {
  const v = h(headers, name);
  if (!v) return null;
  if (name === 'content-type' || name === 'cache-control') return null;
  const parts = v.split(/,\s*/).map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  const unique = [...new Set(parts.map((p) => p.toLowerCase()))];
  return unique.length === 1 ? 'duplicado-identico' : `valores-distintos: ${v}`;
}

const SHORT = {
  'x-content-type-options': 'xcto',
  'x-frame-options': 'xfo',
  'x-xss-protection': 'xxss',
  'referrer-policy': 'rp',
  'access-control-allow-origin': 'acao',
  'access-control-allow-methods': 'acam',
  'access-control-allow-headers': 'acah',
};

function checkSecurity(headers, path, prefix) {
  for (const [name, expected] of Object.entries(SECURITY)) {
    const v = h(headers, name);
    record(`${prefix}.${SHORT[name] ?? name}`, path, v === expected, `${name}=${v ?? 'AUSENTE'} (esperado ${expected})`);
    const c = contradiction(headers, name);
    if (c) record(`${prefix}.dup.${SHORT[name] ?? name}`, path, c === 'duplicado-identico' ? 'warn' : false, c);
  }
}

function checkCorsSite(headers, path, prefix) {
  for (const [name, expected] of Object.entries(CORS_SITE)) {
    const v = h(headers, name);
    record(`${prefix}.${SHORT[name] ?? name}`, path, v === expected, `${name}=${v ?? 'AUSENTE'}`);
  }
}

function runChecks(site) {
  const get = (p) => site.responses[p] ?? null;

  // C-01 · disponibilidad (detector de U-01: si las rutas de sólo cabeceras
  // cortaran la cadena, `/` no sería 200 y saltaría aquí, no en producción)
  const root = get('/');
  if (!root) { record('C-01', '/', false, 'sin respuesta registrada'); return summarise(); }
  record('C-01', '/', root.status === 200, `status=${root.status} (esperado 200)`);
  record('C-01b', '/', /text\/html/.test(h(root.headers, 'content-type') ?? ''), `content-type=${h(root.headers, 'content-type') ?? 'AUSENTE'}`);

  // C-02 · G1 en HTML
  checkSecurity(root.headers, '/', 'C-02');

  // C-03 · D-01: el HTML NO declara CORS
  const rootAcao = h(root.headers, 'access-control-allow-origin');
  record('C-03', '/', rootAcao === undefined, `ACAO en HTML=${rootAcao ?? 'AUSENTE (correcto)'}`);
  if (rootAcao !== undefined) console.log('        → si es intencionado se aplicó VARIANT_PARITY_EXACT: entonces manda C-04b.');

  // C-04 · asset con hash: ACAO `*` + caché inmutable
  const asset = (root.body ?? '').match(/\/assets\/[A-Za-z0-9._-]+\.(?:js|css)/)?.[0];
  if (asset) {
    const res = get(asset);
    if (!res) record('C-04', asset, false, 'asset referenciado en el HTML sin respuesta registrada');
    else {
      record('C-04', asset, res.status === 200, `status=${res.status}`);
      record('C-04b', asset, h(res.headers, 'access-control-allow-origin') === '*', `ACAO=${h(res.headers, 'access-control-allow-origin') ?? 'AUSENTE'} (esperado *)`);
      record('C-04c', asset, (h(res.headers, 'cache-control') ?? '').includes(IMMUTABLE), `cache-control=${h(res.headers, 'cache-control') ?? 'AUSENTE'}`);
    }
  } else record('C-04', '/', 'warn', 'no se pudo descubrir un asset en el HTML');

  // C-05 · API: seguridad + CORS del sitio + no-store del health
  const api = get('/api/health');
  if (api) {
    record('C-05', '/api/health', api.status === 200, `status=${api.status}`);
    checkSecurity(api.headers, '/api/health', 'C-05s');
    checkCorsSite(api.headers, '/api/health', 'C-05c');
    record('C-05x', '/api/health', h(api.headers, 'x-robots-tag') === 'noindex', `x-robots-tag=${h(api.headers, 'x-robots-tag') ?? 'AUSENTE'}`);
    record('C-05y', '/api/health', (h(api.headers, 'cache-control') ?? '').includes('no-store'), `cache-control=${h(api.headers, 'cache-control') ?? 'AUSENTE'}`);
  } else record('C-05', '/api/health', 'warn', 'sin respuesta registrada');

  // C-06 · robots.txt
  const robots = get('/robots.txt');
  if (robots) {
    record('C-06', '/robots.txt', robots.status === 200, `status=${robots.status}`);
    record('C-06b', '/robots.txt', /text\/plain/.test(h(robots.headers, 'content-type') ?? ''), `content-type=${h(robots.headers, 'content-type') ?? 'AUSENTE'}`);
    record('C-06c', '/robots.txt', (h(robots.headers, 'cache-control') ?? '').includes(REVALIDATE), `cache-control=${h(robots.headers, 'cache-control') ?? 'AUSENTE'}`);
    record('C-06d', '/robots.txt', /^Disallow:\s*\/\s*$/m.test(robots.body ?? ''), 'cuerpo con Disallow: /');
  } else record('C-06', '/robots.txt', 'warn', 'sin respuesta registrada');

  // C-07 · sitemap.xml
  const sitemap = get('/sitemap.xml');
  if (sitemap) {
    record('C-07', '/sitemap.xml', sitemap.status === 200, `status=${sitemap.status}`);
    record('C-07b', '/sitemap.xml', /xml/.test(h(sitemap.headers, 'content-type') ?? ''), `content-type=${h(sitemap.headers, 'content-type') ?? 'AUSENTE'}`);
    record('C-07c', '/sitemap.xml', (h(sitemap.headers, 'cache-control') ?? '').includes(REVALIDATE), `cache-control=${h(sitemap.headers, 'cache-control') ?? 'AUSENTE'}`);
  } else record('C-07', '/sitemap.xml', 'warn', 'sin respuesta registrada');

  // C-08 · grupo formal /anonymous-chat (las dos variantes)
  for (const p of ['/anonymous-chat', '/anonymous-chat/']) {
    const res = get(p);
    if (!res) { record('C-08', p, 'warn', 'sin respuesta registrada'); continue; }
    record('C-08', p, h(res.headers, 'x-robots-tag') === 'noindex, follow', `status=${res.status} x-robots-tag=${h(res.headers, 'x-robots-tag') ?? 'AUSENTE'}`);
  }

  // C-09 · /static/** (grupo formal: V2 no publica ese prefijo)
  const stat = get('/static/p3-probe.css');
  if (stat) {
    record('C-09', '/static/p3-probe.css', true, `status=${stat.status} (cualquiera sirve; grupo formal)`);
    record('C-09b', '/static/p3-probe.css', h(stat.headers, 'access-control-allow-origin') === '*', `ACAO=${h(stat.headers, 'access-control-allow-origin') ?? 'AUSENTE'}`);
  } else record('C-09', '/static/p3-probe.css', 'warn', 'sin respuesta registrada');

  return summarise();
}

function summarise() {
  return {
    failed: results.filter((r) => r.ok === false).length,
    warned: results.filter((r) => r.ok === 'warn').length,
  };
}

// ─────────────────────────── captura ───────────────────────────

async function captureReal(base) {
  const paths = ['/', '/api/health', '/robots.txt', '/sitemap.xml', '/anonymous-chat', '/anonymous-chat/', '/static/p3-probe.css'];
  const responses = {};
  const take = async (p) => {
    const res = await fetch(new URL(p, base), {
      redirect: 'manual',
      headers: { accept: 'text/html,application/json,*/*' },
    });
    const body = await res.text();
    const headers = {};
    res.headers.forEach((v, k) => { headers[k] = v; });
    return { status: res.status, headers, body };
  };
  for (const p of paths) responses[p] = await take(p);
  const asset = responses['/'].body.match(/\/assets\/[A-Za-z0-9._-]+\.(?:js|css)/)?.[0];
  if (asset) responses[asset] = await take(asset);
  return { mode: 'live', base, responses };
}

/** Fixture BUENA: replica el estado esperado tras aplicar HG-03 con preset vercel. */
function fixtureGood() {
  const sec = { ...SECURITY };
  return {
    mode: 'fixture',
    base: 'https://fixture.local',
    responses: {
      '/': { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', ...sec }, body: '<html><script src="/assets/index-Ab12Cd.js"></script></html>' },
      '/assets/index-Ab12Cd.js': { status: 200, headers: { 'content-type': 'javascript', 'access-control-allow-origin': '*', 'cache-control': `public, ${IMMUTABLE}` }, body: 'x' },
      '/api/health': { status: 200, headers: { 'content-type': 'application/json; charset=utf-8', ...sec, ...CORS_SITE, 'x-robots-tag': 'noindex', 'cache-control': 'no-store' }, body: '{"ok":true}' },
      '/robots.txt': { status: 200, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': `public, ${REVALIDATE}` }, body: 'User-agent: *\nDisallow: /\n' },
      '/sitemap.xml': { status: 200, headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': `public, ${REVALIDATE}` }, body: '<?xml version="1.0"?><urlset></urlset>' },
      '/anonymous-chat': { status: 301, headers: { location: '/entrar', 'x-robots-tag': 'noindex, follow' }, body: '' },
      '/anonymous-chat/': { status: 301, headers: { location: '/entrar', 'x-robots-tag': 'noindex, follow' }, body: '' },
      '/static/p3-probe.css': { status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' },
    },
  };
}

/** Fixture ROTA: U-01 (404 en `/`), valor erróneo, D-01 violado y caché mal puesta. */
function fixtureBad() {
  const bad = fixtureGood();
  bad.responses['/'].status = 404;
  bad.responses['/'].headers['x-frame-options'] = 'SAMEORIGIN';
  bad.responses['/'].headers['access-control-allow-origin'] = 'https://chactivo.com';
  bad.responses['/assets/index-Ab12Cd.js'].headers['access-control-allow-origin'] = 'https://chactivo.com';
  bad.responses['/robots.txt'].headers['cache-control'] = 'public, max-age=31536000, immutable';
  return bad;
}

// ─────────────────────────── main ───────────────────────────

const jsonOut = argOf('--json');

if (has('--selftest')) {
  console.log('P3_HEADER_VERIFIER · selftest (sin red)\n');
  console.log('· fixture BUENA (esperado: 0 FAIL)');
  let r = runChecks(fixtureGood());
  const okGood = r.failed === 0;
  console.log(`  → failed=${r.failed} warned=${r.warned} ${okGood ? 'OK' : 'INESPERADO'}\n`);

  results.length = 0;
  console.log('· fixture ROTA (esperado: >0 FAIL)');
  r = runChecks(fixtureBad());
  const okBad = r.failed > 0;
  console.log(`  → failed=${r.failed} warned=${r.warned} ${okBad ? 'OK' : 'INESPERADO'}\n`);

  const passed = okGood && okBad;
  console.log(passed ? 'SELFTEST = PASS (detecta lo bueno y lo malo)' : 'SELFTEST = FAIL');
  process.exit(passed ? 0 : 1);
}

let site;
try {
  if (has('--fixture')) {
    site = JSON.parse(readFileSync(argOf('--fixture'), 'utf8'));
    site.mode = 'fixture';
  } else {
    const base = argOf('--base');
    if (!base) {
      console.error('uso: --base <url> | --fixture <file> | --selftest');
      process.exit(2);
    }
    const url = new URL(base);
    if (PRODUCTION_HOSTS.test(url.hostname)) {
      console.error(`\n✗ GUARDA: ${url.hostname} es PRODUCCIÓN. Este verificador no se ejecuta contra Production.\n`);
      process.exit(2);
    }
    if (url.protocol !== 'https:' && !/^(localhost|127\.0\.0\.1)$/.test(url.hostname)) {
      console.error(`\n✗ GUARDA: ${url.protocol}// no es https y ${url.hostname} no es local.\n`);
      process.exit(2);
    }
    console.log(`P3_HEADER_VERIFIER · ${base} mode=live\n`);
    site = await captureReal(base);
  }
} catch (error) {
  console.error(`\n✗ ERROR al capturar: ${error?.message ?? error}\n`);
  process.exit(2);
}

if (site.mode === 'fixture') console.log('P3_HEADER_VERIFIER · fixture mode\n');

const outcome = runChecks(site);
const verdict = outcome.failed === 0 ? 'PASS' : 'FAIL';
console.log(`\nP3 = ${verdict}  (fail=${outcome.failed} warn=${outcome.warned})`);

if (jsonOut) {
  writeFileSync(jsonOut, JSON.stringify({
    gate: 'V2_HG03_SECURITY_HEADERS_ROUTERULES_PREP_R1',
    verifier: 'P3_HEADER_VERIFIER',
    mode: site.mode,
    base: site.base ?? null,
    verdict,
    failed: outcome.failed,
    warned: outcome.warned,
    results,
    not_covered: [
      'CSP (desactivada por diseño; ver HEADER_MATRIX §5)',
      'funcionalidad de ninguna superficie',
      'cabeceras emitidas por la propia app (Content-Type SSR, no-store de /api/health)',
    ],
  }, null, 2), 'utf8');
  console.log(`evidencia → ${jsonOut}`);
}

process.exit(verdict === 'PASS' ? 0 : 1);


