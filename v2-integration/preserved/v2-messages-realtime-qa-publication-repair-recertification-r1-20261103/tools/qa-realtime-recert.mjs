#!/usr/bin/env node
/**
 * V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1
 *
 * Recertifies Realtime delivery over public.messages in QA
 * (lbabocnkvdxjuddbaarn) using the product's real contract:
 *
 *   INSERT-only channel
 *   UPDATE-only channel
 *   COMBINED INSERT+UPDATE channel (same channel, as supabaseChatService does)
 *   reconnect + event after reconnect
 *
 * Every subscription is validated against the ASYNC `system` error frame, not
 * only against `phx_join ok`, with an explicit settle window.
 *
 * Production (uvggszuvxdrdbaaedqyr) is hard-refused.
 *
 * Writes are fixture-scoped and deleted by exact id:
 *   - 2 synthetic auth users (REALTIME_SENDER_A, REALTIME_LISTENER_B)
 *   - sender eligibility support rows
 *   - max 2 synthetic messages in `principal`
 *   - message UPDATEs only on those 2 synthetic fixtures
 *   - one anon write probe (must create no row)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID, randomBytes } from 'node:crypto';

const GATE = 'V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1';
const TARGET_REF = 'lbabocnkvdxjuddbaarn';
const PRODUCTION_REF = 'uvggszuvxdrdbaaedqyr';
const PRINCIPAL_ROOM = 'principal';
const ASYNC_WINDOW_MS = Number(process.env.ASYNC_WINDOW_MS || 4000);
const DELIVERY_TIMEOUT_MS = Number(process.env.DELIVERY_TIMEOUT_MS || 12000);
// FILTER_MODE=room  -> product contract: postgres_changes filter room_id=eq.principal
// FILTER_MODE=none  -> DIAGNOSTIC ONLY: same events, no filter (isolates publication
//                      repair from the project-wide filter-validation defect)
const FILTER_MODE = process.env.FILTER_MODE === 'none' ? 'none' : 'room';
const CHANNEL_SUFFIX = FILTER_MODE === 'none' ? 'all' : `room_id=eq.${PRINCIPAL_ROOM}`;

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../../..');
const RESULT_FILE = resolve(HERE, `../RECERT_RUN_RESULT${FILTER_MODE === 'none' ? '_UNFILTERED' : ''}.json`);

function parseEnv(path) {
  const out = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_]+)=(.*)$/);
    if (m) out[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return out;
}
const env = parseEnv(resolve(ROOT, '.env.qa-temp.local'));
const qaUrl = String(env.VITE_SUPABASE_URL || '');
const anonKey = env.VITE_SUPABASE_ANON_KEY;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

function jwtClaims(k) { return JSON.parse(Buffer.from(k.split('.')[1], 'base64url').toString('utf8')); }
if (!qaUrl.includes(TARGET_REF)) throw new Error('REFUSED: QA URL missing target ref');
if (qaUrl.includes(PRODUCTION_REF)) throw new Error('REFUSED: production ref present');
if (jwtClaims(anonKey).ref !== TARGET_REF) throw new Error('REFUSED: anon key ref');
if (jwtClaims(serviceKey).ref !== TARGET_REF) throw new Error('REFUSED: service key ref');
if (jwtClaims(serviceKey).role !== 'service_role') throw new Error('REFUSED: service role');

const AUTH = `https://${TARGET_REF}.supabase.co/auth/v1`;
const REST = `https://${TARGET_REF}.supabase.co/rest/v1`;
const WSS = `wss://${TARGET_REF}.supabase.co/realtime/v1/websocket?apikey=${encodeURIComponent(anonKey)}&vsn=1.0.0`;

const runId = `rtrecert-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomBytes(3).toString('hex')}`;
const result = {
  gate: GATE,
  run_id: runId,
  target_ref: TARGET_REF,
  principal_room: PRINCIPAL_ROOM,
  filter_mode: FILTER_MODE,
  channel_suffix: CHANNEL_SUFFIX,
  started_at: new Date().toISOString(),
  async_window_ms: ASYNC_WINDOW_MS,
  delivery_timeout_ms: DELIVERY_TIMEOUT_MS,
  actors: {},
  steps: [],
  fixtures: { messages: [], users: [], profiles: [], photo_versions: [], onboarding_completions: [], receipts: [] },
  assertions: {},
  cleanup: {},
  fatal: null,
};

const step = (name, data = {}) => result.steps.push({ at: new Date().toISOString(), name, ...data });
const assert = (name, pass, detail = {}) => { result.assertions[name] = { pass: Boolean(pass), ...detail }; return Boolean(pass); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchRetry(url, opts, attempts = 4) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try { return await fetch(url, opts); }
    catch (e) { lastErr = e; await sleep(1000 * (i + 1)); }
  }
  throw lastErr;
}
const restHeaders = (token) => ({ apikey: token === serviceKey ? serviceKey : anonKey, Authorization: `Bearer ${token}` });

async function rest(path, { method = 'GET', token = serviceKey, body, prefer } = {}) {
  const headers = restHeaders(token);
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (prefer) headers.Prefer = prefer;
  const res = await fetchRetry(`${REST}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data };
}
async function authAdmin(path, { method = 'GET', body } = {}) {
  const res = await fetchRetry(`${AUTH}${path}`, {
    method,
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data };
}
async function signIn(email, password) {
  const res = await fetchRetry(`${AUTH}/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return { status: res.status, data: await res.json().catch(() => null) };
}

/* ------------------------------------------------------------------ */
/* Realtime listener                                                    */
/* ------------------------------------------------------------------ */
class RealtimeListener {
  constructor(accessToken, tag, events) {
    this.accessToken = accessToken;
    this.tag = tag;
    this.eventsToSubscribe = events;
    this.events = [];
    this.transcript = [];
    this.ref = 0;
    this.joined = false;
    this.systemErrors = [];
    this.t0 = 0;
  }
  async connect(timeoutMs = 15000, acceptWindowMs = ASYNC_WINDOW_MS) {
    this.t0 = Date.now();
    this.ws = new WebSocket(WSS);
    const joinPromise = new Promise((resolveJoin) => {
      const timer = setTimeout(() => resolveJoin({ status: 'TIMEOUT' }), timeoutMs);
      this.ws.onopen = () => {
        this.transcript.push({ t: Date.now() - this.t0, dir: 'open' });
        this.ref += 1;
        this.ws.send(JSON.stringify({
          topic: `realtime:public:messages:${CHANNEL_SUFFIX}`,
          event: 'phx_join',
          payload: {
            config: {
              broadcast: { self: false },
              presence: { key: '' },
              postgres_changes: this.eventsToSubscribe.map((event) => ({
                event,
                schema: 'public',
                table: 'messages',
                ...(FILTER_MODE === 'room' ? { filter: `room_id=eq.${PRINCIPAL_ROOM}` } : {}),
              })),
            },
            ...(this.accessToken ? { access_token: this.accessToken } : {}),
          },
          ref: String(this.ref),
          join_ref: String(this.ref),
        }));
        this.transcript.push({ t: Date.now() - this.t0, dir: 'send', event: 'phx_join', events: this.eventsToSubscribe });
      };
      this.ws.onmessage = (ev) => {
        let msg; try { msg = JSON.parse(ev.data); } catch { return; }
        if (msg.event === 'phx_reply' && msg.payload?.status === 'ok' && !this.joined) {
          this.joined = true;
          clearTimeout(timer);
          this.transcript.push({ t: Date.now() - this.t0, dir: 'join_ok', errors: msg.payload.response?.postgres_changes?.map((x) => x.error) || null });
          resolveJoin({ status: 'JOIN_OK', elapsed_ms: Date.now() - this.t0, response: msg.payload.response });
        } else if (msg.event === 'phx_reply' && msg.payload?.status === 'error') {
          clearTimeout(timer);
          this.transcript.push({ t: Date.now() - this.t0, dir: 'join_error', payload: msg.payload });
          resolveJoin({ status: 'JOIN_ERROR', elapsed_ms: Date.now() - this.t0, payload: msg.payload });
        } else if (msg.event === 'system' && msg.payload?.status === 'error') {
          this.systemErrors.push(msg.payload);
          this.transcript.push({ t: Date.now() - this.t0, dir: 'system_error', payload: msg.payload });
        } else if (msg.event === 'postgres_changes') {
          const rec = msg.payload?.data?.record || msg.payload?.record || null;
          const type = msg.payload?.data?.type || msg.payload?.type || null;
          this.events.push({ at: Date.now(), raw: msg.payload, record: rec, type });
          this.transcript.push({ t: Date.now() - this.t0, dir: 'event', type, id: rec?.id || null });
        }
      };
      this.ws.onerror = (e) => this.transcript.push({ t: Date.now() - this.t0, dir: 'error', message: String(e?.message || e?.type || 'ws_error') });
      this.ws.onclose = (e) => this.transcript.push({ t: Date.now() - this.t0, dir: 'close', code: e.code });
    });

    const join = await joinPromise;
    if (join.status === 'JOIN_OK') {
      // Settle window: the authoritative validation is the async system frame.
      const settleStart = Date.now();
      while (Date.now() - settleStart < acceptWindowMs) {
        if (this.systemErrors.length > 0) break;
        await sleep(100);
      }
      join.async_system_errors = this.systemErrors.length;
      join.accepted = this.systemErrors.length === 0;
    } else {
      join.accepted = false;
      join.async_system_errors = this.systemErrors.length;
    }
    return join;
  }
  waitForEvent(predicate, timeoutMs = DELIVERY_TIMEOUT_MS) {
    const t0 = Date.now();
    return new Promise((resolveWait) => {
      const tick = () => {
        const matches = this.events.filter(predicate);
        if (matches.length > 0) return resolveWait({ received: true, matches: matches.length, latency_ms: matches[0].at - t0, event: matches[0] });
        if (Date.now() - t0 > timeoutMs) return resolveWait({ received: false, matches: 0, timeout_ms: timeoutMs });
        setTimeout(tick, 100);
      };
      tick();
    });
  }
  async close() {
    if (!this.ws) return;
    await new Promise((r) => {
      const done = () => r();
      this.ws.onclose = done;
      try { this.ws.close(); } catch { done(); }
      setTimeout(done, 3000);
    });
  }
}

/* ------------------------------------------------------------------ */
/* Actor helpers                                                        */
/* ------------------------------------------------------------------ */
async function createActor(label, usernameHint) {
  const email = `${runId}-${label.toLowerCase()}@chactivo-qa.invalid`;
  const password = `Rq!${randomBytes(12).toString('base64url')}`;
  const created = await authAdmin('/admin/users', {
    method: 'POST',
    body: { email, password, email_confirm: true, user_metadata: { username: usernameHint, display_name: `QA Recert ${label}` } },
  });
  if (created.status >= 300 || !created.data?.id) return { label, created_status: created.status, error: created.data, email, password };
  const id = created.data.id;
  result.fixtures.users.push(id);
  result.actors[label] = { user_id: id, email, created_status: created.status };
  const sign = await signIn(email, password);
  if (!sign.data?.access_token) {
    result.actors[label].signin_status = sign.status;
    result.actors[label].signin_error = sign.data?.error_description || sign.data?.msg || sign.data;
    return result.actors[label];
  }
  result.actors[label].access_token = sign.data.access_token; // memory only
  result.actors[label].signin_status = sign.status;
  return result.actors[label];
}

async function makeSenderEligible(actor) {
  const policy = (await rest('/rpc/current_policy_version')).data;
  const ageRule = (await rest('/rpc/current_age_rule_version')).data;
  const id = actor.user_id;
  const profileFields = {
    username: `qa_rc_${runId.replace(/[^a-z0-9]/gi, '').slice(-10)}`,
    display_name: 'QA Recert Sender',
    age: 30,
    is_guest: false,
    access_restricted: false,
    profile_visible: false,
    community_policy_accepted_at: new Date().toISOString(),
    community_policy_version: policy,
    age_rule_version: ageRule,
  };
  const existing = await rest(`/profiles?select=id&id=eq.${id}`);
  let patch;
  if (Array.isArray(existing.data) && existing.data.length > 0) {
    patch = await rest(`/profiles?id=eq.${id}`, { method: 'PATCH', body: profileFields, prefer: 'return=representation' });
  } else {
    patch = await rest('/profiles', { method: 'POST', body: { id, email: actor.email, ...profileFields }, prefer: 'return=representation' });
    if (patch.status < 300) result.fixtures.profiles.push(id);
  }
  const photos = await rest(`/profile_photo_versions?select=id,state&profile_id=eq.${id}`);
  let photoId = Array.isArray(photos.data) && photos.data.find((p) => p.state === 'ready')?.id;
  if (!photoId) {
    const photo = await rest('/profile_photo_versions', {
      method: 'POST',
      body: {
        profile_id: id, version_no: 1, state: 'ready',
        original_bucket: 'profile-original', original_path: `realtime-recert/${id}/${runId}.png`,
        original_mime: 'image/png', original_bytes: 1,
        blurred_bucket: 'profile-blurred', blurred_path: `realtime-recert/${id}/${runId}-blurred.jpg`,
        blurred_bytes: 1, ready_at: new Date().toISOString(),
      },
      prefer: 'return=representation',
    });
    if (photo.status >= 300) result.actors.A.photo_insert_error = { status: photo.status, data: photo.data };
    else { photoId = photo.data?.[0]?.id; if (photoId) result.fixtures.photo_versions.push(photoId); }
  }
  const onboard = await rest('/onboarding_completions', {
    method: 'POST',
    body: { user_id: id, policy_version: policy, photo_version_id: photoId, photo_version_no: 1 },
    prefer: 'return=representation,resolution=merge-duplicates',
  });
  if (onboard.status >= 300) result.actors.A.onboarding_insert_error = { status: onboard.status, data: onboard.data };
  else result.fixtures.onboarding_completions.push(id);
  const receipt = await rest('/onboarding_policy_receipts', {
    method: 'POST',
    body: { user_id: id, policy_version: policy, age_rule_version: ageRule, age_attestation: true, client_mutation_id: `qa-recert-${runId}-a` },
    prefer: 'return=representation,resolution=merge-duplicates',
  });
  if (receipt.status >= 300) result.actors.A.receipt_insert_error = { status: receipt.status, data: receipt.data };
  else result.fixtures.receipts.push(id);
  const eligible = await rest(`/rpc/is_eligible?p_uid=${encodeURIComponent(id)}`);
  result.actors.A.eligibility = { policy, age_rule: ageRule, is_eligible: eligible.data, profile_patch_status: patch.status, photo_id: photoId, onboarding_status: onboard.status };
  return eligible.data === true;
}

/* ------------------------------------------------------------------ */
/* Main                                                                 */
/* ------------------------------------------------------------------ */
let listener = null;

try {
  step('guard', { url_ref: TARGET_REF, production_ref_present: false, anon_role: jwtClaims(anonKey).role, service_role: jwtClaims(serviceKey).role });

  // -------- Actors ---------------------------------------------------------
  // Created BEFORE the preflight on purpose: the product subscribes with an
  // authenticated user's JWT. An anonymous filtered subscription is rejected
  // in this QA base (`anon` has no SELECT grants), while the same filtered
  // subscription with an authenticated JWT is accepted. The preflight must
  // therefore use a real user token, or it would produce a false negative.
  const listenerActor = await createActor('B', `qa_rc_b_${runId.slice(-6)}`);
  if (!listenerActor?.user_id) {
    result.fatal = 'ACTOR_CREATION_FAILED';
    throw new Error('listener actor creation failed');
  }

  // -------- Preflight (read-only): is messages a member now? --------------
  const probe = new RealtimeListener(listenerActor.access_token, 'PROBE', ['INSERT']);
  const probeJoin = await probe.connect(15000);
  await probe.close();
  step('PREFLIGHT_PUBLICATION_MEMBERSHIP', {
    join_status: probeJoin.status,
    accepted: probeJoin.accepted,
    async_system_errors: probeJoin.async_system_errors,
    system_errors: probe.systemErrors.map((e) => e.message),
  });
  assert('PREFLIGHT_MESSAGES_PUBLICATION_PRESENT', probeJoin.accepted, {
    accepted: probeJoin.accepted,
    async_system_errors: probeJoin.async_system_errors,
    filter_mode: FILTER_MODE,
  });
  if (!probeJoin.accepted) {
    const errText = probe.systemErrors.map((e) => String(e.message || '')).join(' | ');
    result.fatal = /invalid column for filter/i.test(errText)
      ? 'FILTERED_SUBSCRIPTION_REJECTED_INVALID_COLUMN_FOR_FILTER'
      : 'MESSAGES_NOT_MEMBER_OR_NOT_SUBSCRIBABLE';
    throw new Error(`preflight (${FILTER_MODE} filter): ${errText || 'subscription rejected'}`);
  }

  const senderActor = await createActor('A', `qa_rc_a_${runId.slice(-6)}`);
  if (!senderActor?.user_id) {
    result.fatal = 'ACTOR_CREATION_FAILED';
    throw new Error('sender actor creation failed');
  }
  const eligible = await makeSenderEligible(senderActor);
  assert('SENDER_ELIGIBLE', eligible, { is_eligible: senderActor.eligibility?.is_eligible });
  if (!eligible) { result.fatal = 'SENDER_NOT_ELIGIBLE'; throw new Error('sender not eligible'); }

  /* ================= E.1 INSERT-only ================= */
  listener = new RealtimeListener(listenerActor.access_token, 'INSERT_ONLY', ['INSERT']);
  const joinInsert = await listener.connect(15000);
  step('E1_INSERT_SUBSCRIPTION', {
    join_status: joinInsert.status,
    elapsed_ms: joinInsert.elapsed_ms,
    async_system_errors: joinInsert.async_system_errors,
    accepted: joinInsert.accepted,
    system_errors: listener.systemErrors.map((e) => e.message),
  });
  assert('INSERT_SUBSCRIPTION_ACCEPTED', joinInsert.accepted, { join_status: joinInsert.status, async_system_errors: joinInsert.async_system_errors });
  if (!joinInsert.accepted) { result.fatal = 'INSERT_SUBSCRIPTION_REJECTED'; throw new Error('INSERT subscription rejected'); }

  const content1 = `QA realtime recert fixture ${runId} msg1`;
  const send1 = await rest('/messages', {
    method: 'POST',
    token: senderActor.access_token,
    body: { room_id: PRINCIPAL_ROOM, author_id: senderActor.user_id, client_id: randomUUID(), content: content1, message_type: 'text' },
    prefer: 'return=representation',
  });
  step('E1_SEND_MSG1', { status: send1.status, id: send1.data?.[0]?.id || null, error: send1.status >= 300 ? send1.data : null });
  if (send1.status >= 300 || !send1.data?.[0]?.id) { result.fatal = 'CANONICAL_SEND_FAILED'; throw new Error('canonical send failed'); }
  const msg1 = send1.data[0];
  result.fixtures.messages.push(msg1.id);

  const d1 = await listener.waitForEvent((e) => e.record?.id === msg1.id && e.type === 'INSERT');
  const ev1 = d1.event?.record;
  step('E1_INSERT_EVENT', { received: d1.received, matches: d1.matches, latency_ms: d1.latency_ms || null, type: d1.event?.type || null });
  assert('INSERT_EVENT_RECEIVED', d1.received, { latency_ms: d1.latency_ms || null });
  assert('INSERT_EVENT_TYPE', d1.event?.type === 'INSERT');
  assert('INSERT_EVENT_TABLE', (d1.event?.raw?.data?.table || d1.event?.raw?.table) === 'messages');
  assert('INSERT_EVENT_MATCHING_ID', ev1?.id === msg1.id);
  assert('INSERT_EVENT_ROOM_MATCH', ev1?.room_id === PRINCIPAL_ROOM);
  assert('INSERT_EVENT_AUTHOR_MATCH', ev1?.author_id === senderActor.user_id);
  assert('INSERT_EVENT_CONTENT_MATCH', ev1?.content === content1);
  assert('INSERT_DUPLICATES_0', d1.matches === 1, { matches: d1.matches });
  assert('INSERT_ASYNC_SYSTEM_ERRORS_0', listener.systemErrors.length === 0, { count: listener.systemErrors.length });
  await listener.close();
  listener = null;

  /* ================= E.2 UPDATE-only ================= */
  // There is no UPDATE policy for messages on this QA base; the UPDATE contract
  // is a delivery/event contract. The fixture update is applied with the service
  // role and ONLY to our synthetic message id. No historical row is touched.
  listener = new RealtimeListener(listenerActor.access_token, 'UPDATE_ONLY', ['UPDATE']);
  const joinUpdate = await listener.connect(15000);
  step('E2_UPDATE_SUBSCRIPTION', {
    join_status: joinUpdate.status,
    elapsed_ms: joinUpdate.elapsed_ms,
    async_system_errors: joinUpdate.async_system_errors,
    accepted: joinUpdate.accepted,
    system_errors: listener.systemErrors.map((e) => e.message),
  });
  assert('UPDATE_SUBSCRIPTION_ACCEPTED', joinUpdate.accepted, { join_status: joinUpdate.status, async_system_errors: joinUpdate.async_system_errors });
  if (!joinUpdate.accepted) { result.fatal = 'UPDATE_SUBSCRIPTION_REJECTED'; throw new Error('UPDATE subscription rejected'); }

  const content1b = `${content1} edited-1`;
  const upd1 = await rest(`/messages?id=eq.${msg1.id}`, {
    method: 'PATCH',
    body: { content: content1b },
    prefer: 'return=representation',
  });
  step('E2_UPDATE_MSG1', { status: upd1.status, id: upd1.data?.[0]?.id || null, error: upd1.status >= 300 ? upd1.data : null });
  assert('UPDATE_WRITE_APPLIED', upd1.status < 300, { status: upd1.status });

  const d2 = await listener.waitForEvent((e) => e.record?.id === msg1.id && e.type === 'UPDATE');
  const ev2 = d2.event?.record;
  step('E2_UPDATE_EVENT', { received: d2.received, matches: d2.matches, latency_ms: d2.latency_ms || null, type: d2.event?.type || null });
  assert('UPDATE_EVENT_RECEIVED', d2.received, { latency_ms: d2.latency_ms || null });
  assert('UPDATE_EVENT_TYPE', d2.event?.type === 'UPDATE');
  assert('UPDATE_EVENT_MATCHING_ID', ev2?.id === msg1.id);
  assert('UPDATE_EVENT_CONTENT_MATCH', ev2?.content === content1b);
  assert('UPDATE_DUPLICATES_0', d2.matches === 1, { matches: d2.matches });
  assert('UPDATE_ASYNC_SYSTEM_ERRORS_0', listener.systemErrors.length === 0, { count: listener.systemErrors.length });
  await listener.close();
  listener = null;

  /* ================= E.3 COMBINED INSERT + UPDATE ================= */
  listener = new RealtimeListener(listenerActor.access_token, 'COMBINED', ['INSERT', 'UPDATE']);
  const joinCombined = await listener.connect(15000);
  step('E3_COMBINED_SUBSCRIPTION', {
    join_status: joinCombined.status,
    elapsed_ms: joinCombined.elapsed_ms,
    async_system_errors: joinCombined.async_system_errors,
    accepted: joinCombined.accepted,
    subscribed_events: joinCombined.response?.postgres_changes?.map((x) => x.event) || null,
    system_errors: listener.systemErrors.map((e) => e.message),
  });
  assert('COMBINED_JOIN_PASS', joinCombined.status === 'JOIN_OK');
  assert('COMBINED_NO_ASYNC_SYSTEM_REJECTION', joinCombined.async_system_errors === 0, { async_system_errors: joinCombined.async_system_errors });
  if (!joinCombined.accepted) { result.fatal = 'COMBINED_SUBSCRIPTION_REJECTED'; throw new Error('combined subscription rejected'); }

  const content1c = `${content1} edited-2`;
  const upd2 = await rest(`/messages?id=eq.${msg1.id}`, { method: 'PATCH', body: { content: content1c }, prefer: 'return=representation' });
  const content2 = `QA realtime recert fixture ${runId} msg2`;
  // msg2 is inserted AFTER the UPDATE so both events are attributable.
  // NOTE: msg2 is consumed here (combined INSERT event) and is the same fixture
  // used after reconnect, because the certified-run cap is 2 synthetic messages.
  const send2 = await rest('/messages', {
    method: 'POST',
    token: senderActor.access_token,
    body: { room_id: PRINCIPAL_ROOM, author_id: senderActor.user_id, client_id: randomUUID(), content: content2, message_type: 'text' },
    prefer: 'return=representation',
  });
  step('E3_COMBINED_WRITES', {
    update_status: upd2.status,
    insert_status: send2.status,
    msg2_id: send2.data?.[0]?.id || null,
  });
  if (send2.status >= 300 || !send2.data?.[0]?.id) { result.fatal = 'SECOND_SEND_FAILED'; throw new Error('second send failed'); }
  const msg2 = send2.data[0];
  result.fixtures.messages.push(msg2.id);

  const dCombUpd = await listener.waitForEvent((e) => e.record?.id === msg1.id && e.type === 'UPDATE');
  const dCombIns = await listener.waitForEvent((e) => e.record?.id === msg2.id && e.type === 'INSERT');
  step('E3_COMBINED_EVENTS', {
    update_received: dCombUpd.received,
    update_latency_ms: dCombUpd.latency_ms || null,
    insert_received: dCombIns.received,
    insert_latency_ms: dCombIns.latency_ms || null,
  });
  assert('COMBINED_UPDATE_EVENT', dCombUpd.received, { latency_ms: dCombUpd.latency_ms || null });
  assert('COMBINED_INSERT_EVENT', dCombIns.received, { latency_ms: dCombIns.latency_ms || null });
  assert('COMBINED_UPDATE_CONTENT_MATCH', dCombUpd.event?.record?.content === content1c);
  assert('COMBINED_INSERT_CONTENT_MATCH', dCombIns.event?.record?.content === content2);
  assert('COMBINED_ASYNC_SYSTEM_ERRORS_0', listener.systemErrors.length === 0, { count: listener.systemErrors.length });

  /* ================= F. RECONNECT ================= */
  await listener.close();
  step('F_CLOSE', { closed: true });
  listener = new RealtimeListener(listenerActor.access_token, 'COMBINED_RECONNECTED', ['INSERT', 'UPDATE']);
  const joinReconnect = await listener.connect(15000);
  step('F_RECONNECT', {
    join_status: joinReconnect.status,
    elapsed_ms: joinReconnect.elapsed_ms,
    async_system_errors: joinReconnect.async_system_errors,
    accepted: joinReconnect.accepted,
  });
  assert('RECONNECT', joinReconnect.accepted, { join_status: joinReconnect.status, async_system_errors: joinReconnect.async_system_errors });
  if (!joinReconnect.accepted) { result.fatal = 'RECONNECT_REJECTED'; throw new Error('reconnect rejected'); }

  // Event after reconnect on msg2. Because the certified-run cap is two
  // synthetic messages, this is an UPDATE of the second fixture (msg2), not a
  // third INSERT. The event is delivered on the reopened combined channel.
  const content2b = `${content2} edited-after-reconnect`;
  const upd3 = await rest(`/messages?id=eq.${msg2.id}`, { method: 'PATCH', body: { content: content2b }, prefer: 'return=representation' });
  const dReconnect = await listener.waitForEvent((e) => e.record?.id === msg2.id && e.type === 'UPDATE');
  step('F_EVENT_AFTER_RECONNECT', {
    update_status: upd3.status,
    received: dReconnect.received,
    matches: dReconnect.matches,
    latency_ms: dReconnect.latency_ms || null,
    type: dReconnect.event?.type || null,
  });
  assert('EVENT_AFTER_RECONNECT', dReconnect.received, { latency_ms: dReconnect.latency_ms || null, kind: 'UPDATE_ON_MSG2' });
  assert('EVENT_AFTER_RECONNECT_CONTENT_MATCH', dReconnect.event?.record?.content === content2b);
  assert('RECONNECT_DUPLICATES_0', dReconnect.matches === 1, { matches: dReconnect.matches });
  assert('DUPLICATE_SUBSCRIPTION_NO', listener.transcript.filter((t) => t.dir === 'join_ok').length === 1, { joins_on_connection: listener.transcript.filter((t) => t.dir === 'join_ok').length });
  assert('RECONNECT_ASYNC_SYSTEM_ERRORS_0', listener.systemErrors.length === 0, { count: listener.systemErrors.length });
  assert('FIXTURE_MESSAGES_MAX_2', result.fixtures.messages.length <= 2, { count: result.fixtures.messages.length });

  /* ================= Anon write denial ================= */
  const anonSend = await fetchRetry(`${REST}/messages`, {
    method: 'POST',
    headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ room_id: PRINCIPAL_ROOM, author_id: randomUUID(), client_id: randomUUID(), content: `QA anon denial recert ${runId}`, message_type: 'text' }),
  });
  step('ANON_WRITE', { status: anonSend.status, denied: anonSend.status >= 400 });
  assert('ANON_WRITE_DENIED', anonSend.status >= 400, { status: anonSend.status });
  if (anonSend.status < 300) {
    result.fatal = 'ANON_WRITE_ACCEPTED';
    try {
      const parsed = JSON.parse(await anonSend.text());
      if (Array.isArray(parsed) && parsed[0]?.id) result.fixtures.messages.push(parsed[0].id);
    } catch {}
  }

  result.verdict_eligible = Object.values(result.assertions).every((a) => a.pass);
} catch (error) {
  result.fatal = result.fatal || String(error?.message || error);
  step('fatal', { message: String(error?.message || error) });
} finally {
  try {
    if (listener) await listener.close();
    if (result.fixtures.messages.length > 0) {
      const del = await rest(`/messages?id=in.(${result.fixtures.messages.map(encodeURIComponent).join(',')})`, {
        method: 'DELETE', prefer: 'return=representation',
      });
      result.cleanup.messages_delete = { status: del.status, deleted: Array.isArray(del.data) ? del.data.length : null };
    }
    if (result.fixtures.onboarding_completions.length > 0) {
      await rest(`/onboarding_completions?user_id=in.(${result.fixtures.onboarding_completions.join(',')})`, { method: 'DELETE' });
    }
    for (const id of result.fixtures.photo_versions) await rest(`/profile_photo_versions?id=eq.${id}`, { method: 'DELETE' });
    for (const id of result.fixtures.receipts) await rest(`/onboarding_policy_receipts?user_id=eq.${id}`, { method: 'DELETE' });
    for (const id of result.fixtures.profiles) await rest(`/profiles?id=eq.${id}`, { method: 'DELETE' });
    for (const id of result.fixtures.users) {
      const delUser = await authAdmin(`/admin/users/${id}`, { method: 'DELETE' });
      result.cleanup[`user_${id}`] = delUser.status;
    }
    if (result.fixtures.messages.length > 0) {
      const left = await rest(`/messages?select=id&id=in.(${result.fixtures.messages.map(encodeURIComponent).join(',')})`);
      result.cleanup.messages_remaining = Array.isArray(left.data) ? left.data.length : null;
    }
    if (result.fixtures.users.length > 0) {
      const leftProfiles = await rest(`/profiles?select=id&id=in.(${result.fixtures.users.join(',')})`);
      result.cleanup.profiles_remaining = Array.isArray(leftProfiles.data) ? leftProfiles.data.length : null;
      const leftOnboarding = await rest(`/onboarding_completions?select=user_id&user_id=in.(${result.fixtures.users.join(',')})`);
      result.cleanup.onboarding_remaining = Array.isArray(leftOnboarding.data) ? leftOnboarding.data.length : null;
    }
    result.cleanup.completed_at = new Date().toISOString();
  } catch (cleanupError) {
    result.cleanup.error = String(cleanupError?.message || cleanupError);
  }
  result.finished_at = new Date().toISOString();
  for (const actor of Object.values(result.actors)) delete actor.access_token;
  writeFileSync(RESULT_FILE, JSON.stringify(result, null, 2));
  console.log(JSON.stringify({
    run_id: runId,
    fatal: result.fatal,
    assertions: result.assertions,
    fixtures: result.fixtures,
    cleanup: result.cleanup,
    out: RESULT_FILE,
  }, null, 2));
  process.exit(result.fatal ? 1 : 0);
}
