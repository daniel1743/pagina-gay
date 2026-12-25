/**
 * CH-01 A5 — Runner de certificación en navegador real (runtime Supabase,
 * Firebase bloqueado por sesión de navegador).
 *
 * Uso:
 *   node tests/e2e/ch01-a5/run-a5.mjs --mode=probe  --dist=<ruta dist> --out=<dir evidencia>
 *   node tests/e2e/ch01-a5/run-a5.mjs --mode=matrix --dist=<ruta dist> --out=<dir evidencia>
 *
 * No modifica el repositorio: el build y la evidencia viven fuera de él.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ensureFixtureCertificate, resolveChromium, resolvePlaywrightCore, FIXTURE_CERT_PASSWORD } from './lib/toolchain.mjs';
import { createFixtureSupabase, SELF_EMAIL, SELF_PASSWORD, SELF_USER_ID, OTHER_USER_ID } from './lib/fixture-supabase.mjs';
import { startStaticServer } from './lib/static-server.mjs';
import { runMatrix, runAnonymousPhase, runLoginAndChatPhase, runOwnProfilePhase, runNotificationsPhase, runEventsPhase, runRewardsPhase, runAnalyticsPhase, runPrivateChatPhase, runPartialAndBlockedPhases, assembleVerdict } from './lib/matrix.mjs';

const FIXTURE_PORT = 54443;
const APP_PORT = 4180;

const parseArgs = () => {
  const args = { mode: 'probe', dist: null, out: null };
  for (const raw of process.argv.slice(2)) {
    const [key, ...rest] = raw.replace(/^--/, '').split('=');
    const value = rest.join('=');
    if (key === 'mode') args.mode = value;
    if (key === 'dist') args.dist = value;
    if (key === 'out') args.out = value;
  }
  return args;
};

/** Patrones Firebase/Google bloqueados SOLO dentro de la sesión del navegador. */
export const FIREBASE_PATTERNS = [
  '*://firestore.googleapis.com/*',
  '*://identitytoolkit.googleapis.com/*',
  '*://securetoken.googleapis.com/*',
  '*://*.firebaseio.com/*',
  '*://*.firebasestorage.googleapis.com/*',
  '*://*.firebaseapp.com/*',
  '*://*.firebaseinstallations.googleapis.com/*',
  '*://*.firebase.googleapis.com/*',
];

const globToRegExp = (glob) => {
  const escaped = glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp(`^${escaped}$`, 'i');
};

const FIREBASE_MATCHERS = FIREBASE_PATTERNS.map((pattern) => ({ pattern, regex: globToRegExp(pattern) }));

export const matchFirebase = (url) => {
  for (const { pattern, regex } of FIREBASE_MATCHERS) {
    if (regex.test(url)) return pattern;
  }
  return null;
};

const ensureDir = (dir) => {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const startHarness = async ({ distDir, outDir }) => {
  const pfxPath = ensureFixtureCertificate(spawnSync);
  const fixture = await createFixtureSupabase({ pfxPath, passphrase: FIXTURE_CERT_PASSWORD, port: FIXTURE_PORT, host: 'localhost' });
  const appServer = await startStaticServer({ distDir, port: APP_PORT });

  const { module: pw, version: pwVersion } = resolvePlaywrightCore();
  const chromiumPath = resolveChromium();
  const browser = await pw.chromium.launch({ executablePath: chromiumPath, headless: true, args: ['--no-sandbox'] });
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    serviceWorkers: 'block',
    viewport: { width: 1440, height: 900 },
    locale: 'es-ES',
  });

  const evidence = {
    startedAt: new Date().toISOString(),
    dist: distDir,
    fixtureOrigin: fixture.origin,
    appOrigin: appServer.origin,
    playwright: pwVersion,
    chromium: chromiumPath,
    firebasePatterns: FIREBASE_PATTERNS,
    requests: [],
    blockedFirebase: [],
    console: [],
    pageErrors: [],
    scenarios: [],
  };

  const record = (entry) => evidence.requests.push({ at: new Date().toISOString(), ...entry });

  let currentScenario = null;
  const mark = (event, extra = {}) => {
    if (currentScenario) currentScenario.events.push({ at: new Date().toISOString(), event, ...extra });
  };
  const setScenario = (scenario) => {
    currentScenario = scenario;
    evidence.scenarios.push(scenario);
    return scenario;
  };

  // ── BLOQUEO Firebase (solo esta sesión de navegador) ─────────────────────
  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = request.url();
    const pattern = matchFirebase(url);
    if (pattern) {
      const entry = { url, method: request.method(), pattern, resourceType: request.resourceType() };
      evidence.blockedFirebase.push({ at: new Date().toISOString(), ...entry });
      mark('firebase_blocked', entry);
      record({ ...entry, blocked: true });
      await route.abort('blockedbyclient');
      return;
    }
    record({ url, method: request.method(), resourceType: request.resourceType(), supabase: url.startsWith(fixture.origin) });
    await route.continue();
  });

  const page = await context.newPage();
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      const entry = { at: new Date().toISOString(), type: message.type(), text: message.text().slice(0, 400) };
      evidence.console.push(entry);
      mark('console', entry);
    }
  });
  page.on('pageerror', (error) => {
    const entry = { at: new Date().toISOString(), message: String(error && error.message).slice(0, 400), stack: String(error && error.stack).slice(0, 600) };
    evidence.pageErrors.push(entry);
    mark('pageerror', entry);
  });

  await page.addInitScript(() => {
    window.__A5 = { errors: [], calls: [], sockets: [] };
    window.addEventListener('error', (event) => window.__A5.errors.push({ kind: 'error', message: String(event.message), source: event.filename }));
    window.addEventListener('unhandledrejection', (event) => window.__A5.errors.push({ kind: 'unhandledrejection', message: String((event.reason && event.reason.message) || event.reason) }));
  });

  return { evidence, outDir, page, context, browser, fixture, appServer, record, mark, setScenario, sleep };
};

const writeEvidence = (outDir, name, data) => {
  const file = path.join(outDir, name);
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
  return file;
};

const probeRoutes = [
  { id: 'landing', path: '/', label: 'Landing SEO' },
  { id: 'auth', path: '/auth', label: 'Auth' },
  { id: 'chat-principal', path: '/chat/principal', label: 'Chat publico' },
  { id: 'profile', path: '/profile', label: 'Perfil propio (ruta privada)' },
  { id: 'lobby', path: '/lobby', label: 'Lobby/home' },
  { id: 'thread', path: '/thread/a0000004-0000-4000-8000-000000000001', label: 'Hilo foro' },
];

const runProbe = async () => {
  const args = parseArgs();
  const outDir = ensureDir(args.out || path.join(process.cwd(), 'tests', 'e2e', 'ch01-a5', 'evidence'));
  const distDir = path.resolve(args.dist || '');
  if (!args.dist || !fs.existsSync(distDir)) throw new Error(`CH01_A5_DIST_MISSING: ${args.dist || '(sin --dist)'}`);

  const harness = await startHarness({ distDir, outDir });
  const { page, appServer, fixture, mark, setScenario, sleep: wait } = harness;
  const probe = [];

  const snapshot = async (route) => {
    const startedAt = new Date().toISOString();
    const scenario = setScenario({ id: route.id, label: route.label, url: route.path, startedAt, events: [] });
    await page.goto(`${appServer.origin}${route.path}`, { waitUntil: 'domcontentloaded' });
    await wait(3500);
    const info = await page.evaluate(() => ({
      href: location.href,
      title: document.title,
      textLength: document.body.innerText.length,
      textSample: document.body.innerText.replace(/\s+/g, ' ').slice(0, 700),
      inputs: Array.from(document.querySelectorAll('input')).map((el) => ({ type: el.type, name: el.name, placeholder: el.placeholder, id: el.id })).slice(0, 12),
      buttons: Array.from(document.querySelectorAll('button')).map((el) => (el.textContent || '').trim().slice(0, 40)).filter(Boolean).slice(0, 15),
      localStorageKeys: Object.keys(localStorage),
      inPage: window.__A5,
    }));
    scenario.requests = harness.evidence.requests.filter((entry) => entry.at >= startedAt).map((entry) => `${entry.method} ${entry.url}${entry.blocked ? ' [BLOCKED]' : ''}`);
    probe.push({ route: route.id, textLength: info.textLength, href: info.href, textSample: info.textSample, inputs: info.inputs, buttons: info.buttons, localStorageKeys: info.localStorageKeys, inPageErrors: info.inPage.errors });
    mark('snapshot', { url: info.href, textLength: info.textLength });
  };

  for (const route of probeRoutes) {
    await snapshot(route);
  }

  const report = {
    mode: 'probe',
    appOrigin: appServer.origin,
    fixtureOrigin: fixture.origin,
    firebaseBlockedCount: harness.evidence.blockedFirebase.length,
    firebaseBlockedUrls: Array.from(new Set(harness.evidence.blockedFirebase.map((entry) => entry.url))).slice(0, 40),
    supabaseRequests: harness.evidence.requests.filter((entry) => entry.supabase).map((entry) => `${entry.method} ${entry.url}`),
    console: harness.evidence.console,
    pageErrors: harness.evidence.pageErrors,
    journal: fixture.journal.map((entry) => `${entry.method || ''} ${entry.path || ''}${entry.query || ''} [${entry.table || entry.event || ''}]`),
    writes: fixture.writes().map((entry) => `${entry.method} ${entry.path} [${entry.table}]`),
    probe,
  };

  writeEvidence(outDir, 'probe.json', report);
  console.log(JSON.stringify({ ok: true, out: path.join(outDir, 'probe.json'), firebaseBlocked: report.firebaseBlockedCount, supabaseRequests: report.supabaseRequests.length, pageErrors: report.pageErrors.length, writes: report.writes.length }, null, 2));

  await harness.browser.close();
  await appServer.close();
  await fixture.close();
};

const runMatrixMode = async () => {
  const args = parseArgs();
  const outDir = ensureDir(args.out || path.join(process.cwd(), 'tests', 'e2e', 'ch01-a5', 'evidence'));
  const distDir = path.resolve(args.dist || '');
  if (!args.dist || !fs.existsSync(distDir)) throw new Error(`CH01_A5_DIST_MISSING: ${args.dist || '(sin --dist)'}`);

  const harness = await startHarness({ distDir, outDir });
  const api = await runMatrix(harness, outDir);

  await runAnonymousPhase(api);
  await runLoginAndChatPhase(api);
  await runOwnProfilePhase(api);
  await runNotificationsPhase(api);
  await runEventsPhase(api);
  await runRewardsPhase(api);
  await runAnalyticsPhase(api);
  await runPrivateChatPhase(api);
  await runPartialAndBlockedPhases(api);

  const summary = assembleVerdict(api, harness);
  const payload = {
    mode: 'matrix',
    generatedAt: new Date().toISOString(),
    appOrigin: harness.appServer.origin,
    fixtureOrigin: harness.fixture.origin,
    dist: distDir,
    playwright: harness.evidence.playwright,
    chromium: harness.evidence.chromium,
    firebasePatterns: harness.evidence.firebasePatterns,
    summary,
    domains: api.results,
    notes: api.notes,
    fixtureJournal: harness.fixture.journal.map((entry) => ({
      kind: entry.kind, method: entry.method, path: entry.path, query: entry.query, table: entry.table, event: entry.event, topic: entry.topic, write: entry.write,
    })),
    browserRequests: harness.evidence.requests.map((entry) => ({ url: entry.url, method: entry.method, blocked: Boolean(entry.blocked), supabase: Boolean(entry.supabase) })),
  };

  writeEvidence(outDir, 'matrix.json', payload);
  console.log(JSON.stringify({ ok: true, verdict: summary.verdict, readyDomains: summary.readyDomains, gate: summary.gate, notCertified: summary.notCertified, blockedFirebaseRequests: summary.network.blockedFirebaseRequests, out: path.join(outDir, 'matrix.json') }, null, 2));

  await harness.browser.close();
  await harness.appServer.close();
  await harness.fixture.close();
};

const main = async () => {
  const args = parseArgs();
  if (args.mode === 'probe') {
    await runProbe();
    return;
  }
  if (args.mode === 'matrix') {
    await runMatrixMode();
    return;
  }
  throw new Error(`CH01_A5_MODE_UNKNOWN: ${args.mode}`);
};

main().catch((error) => {
  console.log(`A5_RUN_FAIL: ${error && error.message}`);
  process.exitCode = 1;
});
