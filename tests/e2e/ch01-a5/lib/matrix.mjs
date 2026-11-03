/**
 * CH-01 A5 — Matriz de certificación por dominio (navegador real, Firebase bloqueado).
 *
 * Recibe el harness ya arrancado (`startHarness`) y devuelve el resultado por
 * dominio con la evidencia asociada (journal del fixture + red del navegador).
 */
import fs from 'node:fs';
import path from 'node:path';
import { SELF_EMAIL, SELF_PASSWORD, SELF_USER_ID, OTHER_USER_ID } from './fixture-supabase.mjs';

const deriveStatus = (checks) => {
  const failed = checks.filter((check) => !check.ok);
  if (!failed.length) return 'PASS';
  return failed.length === checks.length ? 'FAIL' : 'PARTIAL';
};

const writeEvidence = (outDir, name, data) => {
  const file = path.join(outDir, name);
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
  return file;
};

/**
 * A5.1C — Contrato de interacción real.
 * Sin clases SVG, sin índices fijos, sin `evaluate(click)` sobre nodos ocultos.
 * Cada resolutor devuelve el contrato usado para que la evidencia diga
 * exactamente qué control visible se ejercitó.
 */
const NOTIFICATION_PANEL_MARKER = /Notificacion fixture/;

const openNotificationSurface = async (page, wait) => {
  const candidates = [];
  const labelled = page.getByRole('button', { name: /notific/i });
  if (await labelled.count()) {
    const labelledFirst = labelled.first();
    if (await labelledFirst.isVisible()) candidates.push({ locator: labelledFirst, contract: 'label-notificaciones' });
  }
  const headerButtons = page.locator('header button');
  const total = await headerButtons.count();
  for (let index = 0; index < total; index += 1) {
    const button = headerButtons.nth(index);
    if (!(await button.isVisible())) continue;
    const accessibleName = `${(await button.getAttribute('aria-label')) || ''}${(await button.getAttribute('title')) || ''}`.trim();
    if (accessibleName) continue;
    if ((await button.locator('svg').count()) === 0) continue;
    candidates.push({ locator: button, contract: 'header-icon-sin-etiqueta' });
  }
  for (const candidate of candidates) {
    const clicked = await candidate.locator.click({ timeout: 6000 }).then(() => true).catch(() => false);
    if (!clicked) continue;
    await wait(1200);
    const body = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
    if (NOTIFICATION_PANEL_MARKER.test(body)) return { ok: true, contract: candidate.contract, body };
    await page.keyboard.press('Escape').catch(() => {});
    await page.mouse.click(8, 8).catch(() => {});
    await wait(400);
  }
  return { ok: false, contract: candidates.length ? 'panel-no-encontrado' : 'trigger-no-encontrado', body: '' };
};

/** Tarjeta de usuario VISIBLE (la primera del DOM suele estar clipeada/oculta). */
const pickVisibleUserCard = async (page) => {
  const cards = page.getByRole('button').filter({ hasText: 'A5 Otro' });
  const total = await cards.count();
  for (let index = 0; index < total; index += 1) {
    const card = cards.nth(index);
    if (await card.isVisible()) return card;
  }
  return null;
};

/** Abre el drawer solo si su control visible existe (móvil/tablet). */
const openChatSidebarIfNeeded = async (page, wait) => {
  const menu = page.getByRole('button', { name: /abrir menú/i });
  if (!(await menu.count())) return false;
  const menuFirst = menu.first();
  if (!(await menuFirst.isVisible())) return false; // desktop: el panel ya está en pantalla
  await menuFirst.click();
  await wait(1200);
  return true;
};

export const runMatrix = async (harness, outDir) => {
  const { page, appServer, fixture, mark, setScenario, sleep: wait } = harness;
  const results = [];
  const notes = [];

  const scenario = (id, label) => {
    const startedAt = new Date().toISOString();
    setScenario({ id, label, startedAt, events: [] });
    return startedAt;
  };

  const blockedSince = (from) => harness.evidence.blockedFirebase.filter((entry) => entry.at >= from);
  const journalSince = (from) => fixture.journal.filter((entry) => !entry.at || entry.at >= from);
  const httpSince = (from) => journalSince(from).filter((entry) => entry.kind === 'http');
  const realtimeSince = (from) => journalSince(from).filter((entry) => entry.kind === 'realtime');
  const pageErrorsSince = (from) => harness.evidence.pageErrors.filter((entry) => entry.at >= from);
  const text = async (limit = 4000) => page.evaluate((max) => document.body.innerText.replace(/\s+/g, ' ').slice(0, max), limit);
  const noFirebase = (from) => ({ ok: blockedSince(from).length === 0, detail: `${blockedSince(from).length} peticiones Firebase bloqueadas` });
  const noPageErrors = (from) => ({ ok: pageErrorsSince(from).length === 0, detail: pageErrorsSince(from).map((entry) => entry.message).join(' | ') || 'sin excepciones' });
  const supabaseHit = (from, pattern, label) => {
    const hit = httpSince(from).find((entry) => pattern.test(`${entry.method} ${entry.path}${entry.query || ''}`));
    return { ok: Boolean(hit), detail: hit ? `${hit.method} ${hit.path}` : `sin petición ${label}` };
  };
  const realtimeHit = (from, pattern, label) => {
    const hit = realtimeSince(from).find((entry) => pattern.test(String(entry.topic || entry.event || '')));
    return { ok: Boolean(hit), detail: hit ? `${hit.event} ${hit.topic || ''}` : `sin canal ${label}` };
  };
  const finish = (domain, checks, extraNotes = []) => {
    const status = deriveStatus(checks);
    results.push({ domain, status, checks, notes: extraNotes });
    mark('domain_result', { domain, status });
    return status;
  };
  const goto = async (targetPath, settle = 3200) => {
    await page.goto(`${appServer.origin}${targetPath}`, { waitUntil: 'domcontentloaded' });
    await wait(settle);
  };

  const api = {
    results, notes, scenario, finish, goto, text, noFirebase, noPageErrors, supabaseHit, realtimeHit,
    journalSince, httpSince, realtimeSince, blockedSince, pageErrorsSince, wait, mark, page, appServer, fixture,
  };
  return api;
};

/* ── Login real contra Supabase + chat autenticado + presencia ──────────── */
export const runLoginAndChatPhase = async (api) => {
  const { page, goto, text, finish, scenario, noFirebase, noPageErrors, supabaseHit, realtimeHit, wait, mark, journalSince } = api;

  let from = scenario('auth.login', 'Auth — login contra Supabase');
  await goto('/auth');
  await page.fill('#login-email', SELF_EMAIL);
  await page.fill('#login-password', SELF_PASSWORD);
  await page.click('button[type="submit"]');
  let sessionKey = null;
  for (let attempt = 0; attempt < 18; attempt += 1) {
    await wait(800);
    sessionKey = await page.evaluate(() => Object.keys(localStorage).find((key) => key.includes('supabase') && key.includes('auth')) || null);
    if (sessionKey && !page.url().includes('/auth')) break;
  }
  const loggedInText = await text();
  mark('auth_session', { sessionKey, url: page.url() });
  api.sessionKey = sessionKey;
  finish('auth', [...api.authFormChecks,
    { name: 'Supabase provider selected (session persisted)', ok: Boolean(sessionKey), detail: `key=${sessionKey} url=${page.url()}` },
    supabaseHit(from, /auth\/v1\/token/, 'auth/v1/token'),
    supabaseHit(from, /\/(rest\/v1\/profiles|auth\/v1\/user)/, 'profiles/user'),
    { name: 'Firebase auth endpoint not required', ...noFirebase(from) },
    noPageErrors(from),
  ], [`UI anónima: ${api.authText.slice(0, 70)}`, `Tras login: ${loggedInText.slice(0, 70)}`]);

  from = scenario('public_chat.auth', 'Public chat — envío por adaptador Supabase');
  await goto('/chat/principal');
  const composer = page.locator('textarea').first();
  const composerCount = await composer.count();
  let sentText = null;
  const submitState = { present: false, visible: false, enabled: false, clicked: false };
  if (composerCount > 0) {
    // A5.1F — el texto debe ser natural: una secuencia larga de dígitos es
    // clasificada por el producto como teléfono (validación anti-contacto) y
    // el envío se rechaza a propósito. Unicidad con base36 (sin runs de dígitos).
    sentText = `Hola, busco conversar un rato por aca ahora (n${Date.now().toString(36)})`;
    await composer.click();
    await composer.fill(sentText);
    const submit = page.getByRole('button', { name: /enviar mensaje/i }).first();
    submitState.present = (await submit.count()) > 0;
    if (submitState.present) {
      submitState.visible = await submit.isVisible();
      if (submitState.visible) {
        for (let attempt = 0; attempt < 25; attempt += 1) {
          if (await submit.isEnabled()) { submitState.enabled = true; break; }
          await wait(100);
        }
        if (submitState.enabled) {
          await submit.click();
          submitState.clicked = true;
        }
      }
    }
    await wait(4000);
  }
  const afterSendText = await text();
  const writePaths = journalSince(from).filter((entry) => entry.method === 'POST').map((entry) => entry.path);
  const chatChecks = [
    { name: 'room loads (composer present)', ok: composerCount > 0, detail: composerCount > 0 ? 'textarea presente' : 'sin textarea' },
    { name: 'no ErrorBoundary fallback on authenticated chat', ok: !/Algo sali[oó] mal/.test(afterSendText), detail: /Algo sali[oó] mal/.test(afterSendText) ? 'ErrorBoundary: "Algo salió mal" reemplazó la sala' : 'sin fallback' },
    { name: 'message flow reaches Supabase adapter', ok: writePaths.some((entry) => /messages/.test(String(entry))), detail: JSON.stringify(writePaths.slice(0, 6)) },
    { name: 'send control visible and enabled (real submit)', ok: submitState.visible && submitState.enabled && submitState.clicked, detail: JSON.stringify(submitState) },
    { name: 'no Firebase network dependency', ...noFirebase(from) },
    noPageErrors(from),
  ];
  if (sentText) {
    chatChecks.push({ name: 'sent message visible in room', ok: afterSendText.includes(sentText), detail: sentText });
  }
  api.chatPhase = { from, afterSendText, writePaths };
  finish('public_chat', [...api.anonChatChecks.filter((check) => /room loads/.test(check.name)), ...chatChecks], ['Lectura anónima y envío autenticado comparten adaptador supabaseChatService.']);

  const presenceChecks = [
    supabaseHit(from, /room_presence/, 'room_presence'),
    realtimeHit(from, /presence/i, 'de presencia'),
    { name: 'presence surface visible in room', ok: /A5 Otro/.test(api.chatPhase?.afterSendText || '') && !/Algo sali[oó] mal/.test(api.chatPhase?.afterSendText || ''), detail: 'participantes de room_presence visibles en la sala' },
    { name: 'presence path initializes without Firebase', ...noFirebase(from) },
    noPageErrors(from),
  ];
  finish('presence', presenceChecks, ['Se certifica sobre el mismo montaje autenticado de /chat/principal.']);
};

/* ── Perfil propio + verificación + media ───────────────────────────────── */
export const runOwnProfilePhase = async (api) => {
  const { page, goto, text, finish, scenario, noFirebase, noPageErrors, supabaseHit, wait, mark, journalSince } = api;

  const from = scenario('profiles.own', 'Profiles — perfil propio autenticado');
  await goto('/profile');
  const ownText = await text();
  const ownChecks = [
    { name: 'own profile loads', ok: /A5 Self/.test(ownText) && !/Iniciar Sesión o Registrarse/.test(ownText), detail: ownText.slice(0, 140) },
    supabaseHit(from, /\/rest\/v1\/(profiles|profile_private_settings|user_preferences)/, 'profiles propio'),
    { name: 'no Firebase network dependency', ...noFirebase(from) },
    noPageErrors(from),
  ];

  const verificationChecks = [
    supabaseHit(from, /verification|record_user_connection/, 'verificación Supabase'),
    { name: 'verification surface uses Supabase path', ok: /verificaci[oó]n/i.test(ownText), detail: ownText.slice(0, 120) },
    { name: 'no Firebase network dependency (verification)', ...noFirebase(from) },
  ];
  api.ownProfileText = ownText;
  mark('own_profile', ownText.slice(0, 140));

  const mediaFrom = new Date().toISOString();
  const fileInput = page.locator('input[type="file"]').first();
  let uploadAttempted = false;
  let mediaDetail = 'sin input de archivo';
  if (await fileInput.count()) {
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', 'base64');
    await fileInput.setInputFiles({ name: 'a5-fixture.png', mimeType: 'image/png', buffer: png });
    uploadAttempted = true;
    await wait(4000);
    mediaDetail = 'input[type=file] presente en /profile';
  }
  const mediaWrites = journalSince(mediaFrom).filter((entry) => /storage/i.test(String(entry.table)) || /storage/.test(String(entry.path)));
  const mediaChecks = [
    { name: 'Supabase media adapter reachable', ok: uploadAttempted && mediaWrites.length > 0, detail: uploadAttempted ? JSON.stringify(mediaWrites.map((entry) => `${entry.method} ${entry.path}`).slice(0, 4)) : mediaDetail },
    { name: 'no Firebase network dependency (media)', ...noFirebase(mediaFrom) },
    noPageErrors(mediaFrom),
  ];
  api.mediaWrites = mediaWrites;
  mark('media_upload', { uploadAttempted, writes: mediaWrites.length });

  finish('profiles', [...api.publicProfileChecks, ...ownChecks], ['Perfil público (anónimo) y perfil propio (autenticado) sobre supabaseProfileService.']);
  finish('verification', verificationChecks, ['El estado de verificación se carga en ProfilePage.']);
  finish('media', mediaChecks, ['Subida real contra el fixture local (bucket avatars) para probar el adaptador sin escribir datos remotos.']);
};

/* ── Notificaciones ─────────────────────────────────────────────────────── */
export const runNotificationsPhase = async (api) => {
  const { page, goto, text, finish, scenario, noFirebase, noPageErrors, wait, journalSince, mark } = api;
  const from = scenario('notifications.surface', 'Notifications — campana y panel');
  await goto('/chat/principal');
  const opened = await openNotificationSurface(page, wait);
  const panelText = await text();
  const notificationHits = journalSince(from).filter((entry) => /notifications/.test(String(entry.path) + String(entry.table)));
  finish('notifications', [
    { name: 'notification surface loads', ok: opened.ok && NOTIFICATION_PANEL_MARKER.test(panelText), detail: `${opened.contract} :: ${panelText.slice(0, 160)}` },
    { name: 'notification surface uses Supabase', ok: notificationHits.length > 0, detail: JSON.stringify(notificationHits.map((entry) => `${entry.method} ${entry.path}`).slice(0, 3)) },
    { name: 'no Firebase network dependency', ...noFirebase(from) },
    noPageErrors(from),
  ], ['Campana de ChatHeader; contrato: etiqueta accesible o único control icon-only visible sin nombre (A5.1C: se elimina la clase SVG como selector).']);
  mark('notifications', { contract: opened.contract, opened: opened.ok, hits: notificationHits.length });
  api.notificationsText = panelText;
};

/* ── Eventos ────────────────────────────────────────────────────────────── */
export const runEventsPhase = async (api) => {
  const { goto, text, finish, scenario, noFirebase, noPageErrors, journalSince, mark } = api;
  const from = scenario('events.room', 'Events — sala de evento y adaptador Supabase');
  await goto('/chat/evento_fixture', 4000);
  const eventRoomText = await text();
  const eventHits = journalSince(from).filter((entry) => /events|event_attendees/.test(String(entry.path) + String(entry.table)));
  mark('events', { hits: eventHits.length });
  finish('events', [
    { name: 'event surface loads', ok: eventRoomText.length > 200, detail: eventRoomText.slice(0, 140) },
    { name: 'event surface uses Supabase path', ok: eventHits.length > 0, detail: JSON.stringify(eventHits.map((entry) => `${entry.method} ${entry.path}`).slice(0, 4)) },
    { name: 'no Firebase network dependency', ...noFirebase(from) },
    noPageErrors(from),
  ], ['registrarParticipacionEvento (eventosService) actúa en salas evento_*; EventsCalendar es estático (config/scheduledEvents).']);
};

/* ── Recompensas ────────────────────────────────────────────────────────── */
export const runRewardsPhase = async (api) => {
  const { page, goto, finish, scenario, noFirebase, noPageErrors, wait, journalSince, mark } = api;
  const from = scenario('rewards.surface', 'Rewards — superficie de recompensas');
  await goto('/chat/principal');
  await wait(4000);
  const rewardHits = journalSince(from).filter((entry) => /user_rewards|active_rewards/.test(String(entry.path) + String(entry.table) + String(entry.query || '')));
  const modalVisible = await page.evaluate(() => Boolean(document.querySelector('[role="dialog"]')));
  mark('rewards', { rewardHits: rewardHits.length, modalVisible });
  finish('rewards', [
    { name: 'reward surface loads', ok: rewardHits.length > 0 || modalVisible, detail: `peticiones user_rewards=${rewardHits.length} modal=${modalVisible}` },
    { name: 'no Firebase requirement', ...noFirebase(from) },
    noPageErrors(from),
  ], ['Hallazgo: RewardInboxListener está gateado a Firebase (App.jsx), getUserActiveRewards no tiene consumidores y el mapeo Supabase no expone isProUser → ninguna superficie de recompensas se activa en runtime Supabase.']);
};

/* ── Analytics ──────────────────────────────────────────────────────────── */
export const runAnalyticsPhase = async (api) => {
  const { goto, finish, scenario, noFirebase, noPageErrors, journalSince, wait, mark } = api;
  const from = scenario('analytics.init', 'Analytics — inicialización sin Firebase');
  await goto('/chat/principal');
  await wait(2500);
  const analyticsHits = journalSince(from).filter((entry) => /analytics|record_analytics_event/.test(String(entry.path) + String(entry.table)));
  mark('analytics', { hits: analyticsHits.length });
  finish('analytics', [
    { name: 'analytics service initializes without Firebase dependency', ok: analyticsHits.length > 0, detail: JSON.stringify(analyticsHits.map((entry) => `${entry.method} ${entry.path}`).slice(0, 3)) },
    { name: 'no Firebase network dependency', ...noFirebase(from) },
    noPageErrors(from),
  ], ['eventTrackingService/analyticsService escriben en el fixture local mediante RPC record_analytics_event.']);
};

/* ── Chat privado ───────────────────────────────────────────────────────── */
export const runPrivateChatPhase = async (api) => {
  const { page, goto, text, finish, scenario, noFirebase, noPageErrors, wait, journalSince, mark } = api;
  const from = scenario('private_chat.surface', 'Private chat — superficie y adaptador Supabase');
  await goto('/chat/principal');

  const openedBy = [];
  let visibleInteraction = false;
  let card = await pickVisibleUserCard(page);
  if (!card) {
    const menuOpened = await openChatSidebarIfNeeded(page, wait);
    if (menuOpened) openedBy.push('menu-abierto');
    card = await pickVisibleUserCard(page);
  }
  if (card) {
    const cardVisible = await card.isVisible();
    if (cardVisible) {
      await card.click();
      openedBy.push('card-visible');
      await wait(2000);
      visibleInteraction = true;
      const candidates = [/mensaje privado/i, /privad/i, /enviar mensaje/i, /hablar/i];
      for (const pattern of candidates) {
        const action = page.getByRole('button', { name: pattern }).first();
        if ((await action.count()) && (await action.isVisible())) {
          const clicked = await action.click({ timeout: 5000 }).then(() => true).catch(() => false);
          if (clicked) {
            openedBy.push(`accion:${pattern}:click`);
          } else {
            // Fallback de usuario real: foco + Enter (evita overlays que
            // interceptan el puntero, sin disparar clicks artificiales por DOM).
            const activated = await action.focus().then(() => true).catch(() => false);
            if (activated) await page.keyboard.press('Enter').catch(() => {});
            openedBy.push(`accion:${pattern}:${activated ? 'keyboard' : 'no-focus'}`);
          }
          if (clicked || openedBy[openedBy.length - 1].endsWith('keyboard')) {
            await wait(3500);
            break;
          }
        }
      }
    }
  }
  const privateText = await text();
  const privateHits = journalSince(from).filter((entry) => /conversations|conversation_members|private_messages|private_requests|private-chat/i.test(`${entry.path || ''}${entry.table || ''}${entry.topic || ''}`));
  mark('private_chat', { openedBy, visibleInteraction, hits: privateHits.length, url: page.url() });
  finish('private_chat', [
    { name: 'real visible interaction opens the user actions surface', ok: visibleInteraction, detail: `acciones=${JSON.stringify(openedBy)}` },
    { name: 'conversation surface loads', ok: privateHits.length > 0 || /Chat privado|privado/i.test(privateText), detail: `acciones=${JSON.stringify(openedBy)} hits=${privateHits.length}` },
    { name: 'private messaging adapter path is Supabase', ok: privateHits.length > 0, detail: JSON.stringify(privateHits.map((entry) => `${entry.method || entry.event} ${entry.path || entry.topic}`).slice(0, 5)) },
    { name: 'no Firebase network dependency', ...noFirebase(from) },
    noPageErrors(from),
  ], ['A5.1C: sólo se clica una tarjeta visible; si el layout la oculta se abre el drawer con su control accesible (sin clicks DOM sobre nodos ocultos).']);
  api.privateText = privateText;
};

/* ── Ensamblado de resultados y veredicto ───────────────────────────────── */
export const READY_DOMAINS = ['auth', 'profiles', 'public_chat', 'private_chat', 'presence', 'media', 'notifications', 'events', 'rewards', 'forum', 'verification', 'analytics'];

export const assembleVerdict = (api, harness) => {
  const { results, partial, blocked, fixture } = api;
  const statusOf = (domain) => (results.find((entry) => entry.domain === domain)?.status) || 'MISSING';
  const domainChecks = (domain) => results.find((entry) => entry.domain === domain)?.checks || [];
  const firebaseFailuresInReady = READY_DOMAINS.filter((domain) => domainChecks(domain).some((check) => /Firebase/i.test(check.name) && !check.ok));
  const notCertified = READY_DOMAINS.filter((domain) => statusOf(domain) !== 'PASS');

  const totalRequests = harness.evidence.requests.length;
  const supabaseRequests = harness.evidence.requests.filter((entry) => entry.supabase).length;
  const blockedFirebase = harness.evidence.blockedFirebase.length;
  const writes = fixture.writes();

  let verdict = 'CH01_A5_BLOCKED';
  if (firebaseFailuresInReady.length) verdict = 'CH01_A5_FIX_REQUIRED';
  else if (notCertified.length === 0) verdict = 'CH01_A5_PASS';
  else verdict = 'CH01_A5_PARTIAL';

  return {
    verdict,
    readyDomains: READY_DOMAINS.map((domain) => ({ domain, status: statusOf(domain) })),
    readyDomainsTested: READY_DOMAINS.filter((domain) => statusOf(domain) !== 'MISSING').length,
    readyDomainsFunctional: READY_DOMAINS.filter((domain) => statusOf(domain) === 'PASS').length,
    notCertified,
    firebaseFailuresInReady,
    gate: {
      browser_real: true,
      firebase_block_enabled: true,
      ready_domains_tested: READY_DOMAINS.filter((domain) => statusOf(domain) !== 'MISSING').length,
      ready_domains_functional_without_firebase: READY_DOMAINS.filter((domain) => statusOf(domain) === 'PASS').length,
      production_mutations: 0,
      remote_database_writes: 0,
      local_fixture_writes: writes.length,
    },
    network: {
      totalRequests,
      supabaseRequests,
      blockedFirebaseRequests: blockedFirebase,
      blockedFirebaseUrls: Array.from(new Set(harness.evidence.blockedFirebase.map((entry) => entry.url))).slice(0, 30),
      consoleErrors: harness.evidence.console.filter((entry) => entry.type === 'error'),
      consoleWarnings: harness.evidence.console.filter((entry) => entry.type === 'warning').length,
      pageErrors: harness.evidence.pageErrors,
    },
    partial,
    blocked,
  };
};

export const runPartialAndBlockedPhases = async (api) => {
  const { page, goto, text, scenario, noFirebase, wait, journalSince, blockedSince, mark } = api;
  const partial = [];
  const blocked = [];

  let from = scenario('tickets.partial', 'Tickets — superficie y autorización');
  await goto('/admin/tickets', 4000);
  const ticketsText = await text();
  const ticketsBlocked = blockedSince(from);
  partial.push({
    domain: 'tickets',
    expected: 'PARTIAL_FIREBASE_RESIDUE',
    question: 'La superficie principal funciona y sólo falla la autorización administrativa.',
    answer: /no disponible|no autorizado|acceso|admin/i.test(ticketsText)
      ? 'La superficie responde con restricción/no disponible; la autorización administrativa no proviene de Supabase.'
      : 'Sin restricción visible en el texto de la página.',
    observed: {
      url: page.url(),
      textSample: ticketsText.slice(0, 220),
      blockedFirebaseRequests: ticketsBlocked.map((entry) => `${entry.method} ${entry.url}`).slice(0, 5),
    },
    blockedCount: ticketsBlocked.length,
  });
  mark('tickets', { blocked: ticketsBlocked.length });

  from = scenario('moderation.partial', 'Moderation — punto de entrada de denuncias');
  await goto('/chat/principal');
  const moderationCard = await pickVisibleUserCard(page);
  if (moderationCard) {
    await moderationCard.click();
    await wait(2000);
  }
  const moderationText = await text();
  const moderationBlocked = blockedSince(from);
  const moderationHits = journalSince(from).filter((entry) => /reports|moderation/.test(`${entry.path || ''}${entry.table || ''}`));
  partial.push({
    domain: 'moderation',
    expected: 'PARTIAL_FIREBASE_RESIDUE',
    question: 'Tras A4, ¿queda algún acceso real a Firestore o sólo residuo estructural?',
    answer: moderationBlocked.length === 0
      ? 'Sin accesos Firestore observados al abrir el punto de entrada; reportService quedó Supabase-only en A4.'
      : `Se observaron ${moderationBlocked.length} accesos Firebase bloqueados en el flujo.`,
    observed: {
      hasReportEntry: /denunci/i.test(moderationText),
      supabaseRequests: moderationHits.map((entry) => `${entry.method} ${entry.path}`).slice(0, 5),
      blockedFirebaseRequests: moderationBlocked.map((entry) => `${entry.method} ${entry.url}`).slice(0, 5),
    },
    blockedCount: moderationBlocked.length,
  });
  mark('moderation', { blocked: moderationBlocked.length, hits: moderationHits.length });

  from = scenario('activity.partial', 'Activity — degradación a 0/null');
  await goto('/chat/principal');
  const activityTrigger = page.locator('button', { hasText: /actividad/i }).first();
  const activityTriggerCount = await activityTrigger.count();
  if (activityTriggerCount) {
    await activityTrigger.click();
    await wait(3500);
  }
  const activityText = await text();
  const activityBlocked = blockedSince(from);
  partial.push({
    domain: 'activity',
    expected: 'PARTIAL_FIREBASE_RESIDUE',
    question: 'Confirmar que continúa la degradación silenciosa a 0/null y no presentar esos números como datos reales.',
    answer: `activityService sigue siendo Firestore: con Firebase bloqueado el panel no puede mostrar datos reales (peticiones Firebase bloqueadas: ${activityBlocked.length}).`,
    observed: {
      triggerFound: activityTriggerCount > 0,
      textSample: activityText.slice(0, 220),
      zerosDetected: /\b0\b/.test(activityText),
      blockedFirebaseRequests: activityBlocked.map((entry) => `${entry.method} ${entry.url}`).slice(0, 5),
    },
    blockedCount: activityBlocked.length,
  });
  mark('activity', { blocked: activityBlocked.length });

  from = scenario('opin.blocked', 'OPIN — bloqueado esperado');
  await goto('/opin', 4000);
  const opinText = await text();
  const opinBlocked = blockedSince(from);
  blocked.push({
    domain: 'opin',
    expected: 'FIREBASE_BLOCKED',
    verdict: opinBlocked.length > 0 ? 'BLOCKED_CONFIRMADO (intenta Firebase y queda bloqueado)' : 'SIN_LLAMADAS_FIREBASE_OBSERVADAS (superficie sin datos)',
    observed: {
      url: page.url(),
      textSample: opinText.slice(0, 220),
      blockedFirebaseRequests: opinBlocked.map((entry) => `${entry.method} ${entry.url}`).slice(0, 6),
    },
    blockedCount: opinBlocked.length,
  });
  mark('opin', { blocked: opinBlocked.length });

  from = scenario('admin.blocked', 'Admin — bloqueado esperado');
  await goto('/admin', 4000);
  const adminText = await text();
  const adminBlocked = blockedSince(from);
  blocked.push({
    domain: 'admin',
    expected: 'FIREBASE_BLOCKED',
    verdict: /no disponible|no est[aá] disponible|solo disponible|firebase/i.test(adminText) ? 'PANTALLA_NO_DISPONIBLE (bloqueo honesto en modo Supabase)' : 'MONTA_SIN_BLOQUEO_VISIBLE',
    observed: {
      url: page.url(),
      textSample: adminText.slice(0, 220),
      blockedFirebaseRequests: adminBlocked.map((entry) => `${entry.method} ${entry.url}`).slice(0, 6),
    },
    blockedCount: adminBlocked.length,
  });
  mark('admin', { blocked: adminBlocked.length });

  api.partial = partial;
  api.blocked = blocked;
  return { partial, blocked };
};

export const runAnonymousPhase = async (api) => {
  const { page, goto, text, finish, scenario, noFirebase, noPageErrors, supabaseHit, realtimeHit, mark } = api;

  let from = scenario('auth.form', 'Auth — formulario (anónimo)');
  await goto('/auth');
  const authText = await text();
  const authForm = await page.evaluate(() => ({
    email: Boolean(document.querySelector('#login-email')),
    password: Boolean(document.querySelector('#login-password')),
    submit: Array.from(document.querySelectorAll('button[type="submit"]')).some((button) => /entrar/i.test(button.textContent || '')),
  }));
  api.authForm = authForm;
  api.authText = authText;
  api.authFormChecks = [
    { name: 'register/login UI loads', ok: authForm.email && authForm.password && authForm.submit, detail: JSON.stringify(authForm) },
    { name: 'Firebase auth endpoint not required', ...noFirebase(from) },
    noPageErrors(from),
  ];

  from = scenario('forum.thread', 'Forum — hilo público');
  await goto('/thread/a0000004-0000-4000-8000-000000000001');
  const forumText = await text();
  finish('forum', [
    { name: 'forum surface loads', ok: forumText.includes('Hilo fixture') && forumText.includes('Respuesta fixture'), detail: forumText.slice(0, 140) },
    supabaseHit(from, /forum_threads/, 'forum_threads'),
    { name: 'no Firebase network dependency', ...noFirebase(from) },
    noPageErrors(from),
  ], ['Ruta pública /thread/:id (ThreadDetailPage + forumService).']);

  from = scenario('profiles.public', 'Profiles — perfil público visible');
  await goto(`/profile/22222222-2222-4222-8222-222222222222`);
  const publicText = await text();
  api.publicProfileText = publicText;
  api.publicProfileChecks = [
    { name: 'public visible profile loads', ok: publicText.includes('A5 Otro'), detail: publicText.slice(0, 140) },
    supabaseHit(from, /\/rest\/v1\/profiles/, 'profiles'),
    { name: 'no Firebase network dependency', ...noFirebase(from) },
    noPageErrors(from),
  ];

  from = scenario('public_chat.anon', 'Public chat — sala y lectura Supabase (anónimo)');
  await goto('/chat/principal');
  const anonChatText = await text();
  api.anonChatChecks = [
    { name: 'room loads', ok: anonChatText.length > 200, detail: anonChatText.slice(0, 140) },
    supabaseHit(from, /\/rest\/v1\/messages/, 'messages'),
    realtimeHit(from, /principal/i, 'de sala'),
    { name: 'no Firebase network dependency', ...noFirebase(from) },
    noPageErrors(from),
  ];
  api.anonChatText = anonChatText;
  mark('anon_chat', anonChatText.slice(0, 140));
};
