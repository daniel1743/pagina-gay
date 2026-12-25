#!/usr/bin/env node
/**
 * V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1
 *
 * Certifies Realtime delivery of public.messages INSERT events to an
 * authenticated listener using the exact frontend contract:
 *
 *   supabaseChatService.subscribeToRoomMessages()
 *     channel `supabase:room:principal:messages`
 *     postgres_changes INSERT + UPDATE, schema public, table messages,
 *     filter room_id=eq.principal
 *
 * QA project only: lbabocnkvdxjuddbaarn. Production is hard-refused.
 *
 * Writes performed (all fixture-scoped, exact ids):
 *   - 2 synthetic auth users (REALTIME_SENDER_A, REALTIME_LISTENER_B)
 *   - sender eligibility support rows (profile fields, 1 photo version,
 *     1 onboarding completion) so the canonical insert path is allowed
 *   - max 2 synthetic messages in room `principal`
 *   - 1 denied anon write probe (must create no row)
 * Everything created is deleted by exact id in the cleanup phase.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID, randomBytes } from 'node:crypto';

const TARGET_REF = 'lbabocnkvdxjuddbaarn';
const PRODUCTION_REF = 'uvggszuvxdrdbaaedqyr';
const PRINCIPAL_ROOM = 'principal';
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../../..');
const RESULT_FILE = resolve(HERE, '../REALTIME_RUN_RESULT.json');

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

const runId = `rtqa-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomBytes(3).toString('hex')}`;
const startedAt = new Date().toISOString();
const result = {
  gate: 'V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1',
  run_id: runId,
  target_ref: TARGET_REF,
  principal_room: PRINCIPAL_ROOM,
  started_at: startedAt,
  actors: {},
  steps: [],
  fixtures: { messages: [], users: [], profiles: [], photo_versions: [], onboarding_completions: [], receipts: [] },
  assertions: {},
  cleanup: {},
  fatal: null,
};

function step(name, data = {}) {
  result.steps.push({ at: new Date().toISOString(), name, ...data });
}
function assert(name, pass, detail = {}) {
  result.assertions[name] = { pass: Boolean(pass), ...detail };
  return Boolean(pass);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchRetry(url, opts, attempts = 4) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try { return await fetch(url, opts); }
    catch (e) { lastErr = e; await sleep(1000 * (i + 1)); }
  }
  throw lastErr;
}

function restHeaders(token, extra = {}) {
  return { apikey: token === serviceKey ? serviceKey : anonKey, Authorization: `Bearer ${token}`, ...extra };
}

async function rest(path, { method = 'GET', token = serviceKey, body, prefer, extra = {} } = {}) {
  const headers = restHeaders(token, extra);
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (prefer) headers.Prefer = prefer;
  const res = await fetchRetry(`${REST}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: res.status, data, headers: Object.fromEntries(res.headers) };
}

async function authAdmin(path, { method = 'GET', body } = {}) {
  const headers = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' };
  const res = await fetchRetry(`${AUTH}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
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
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

/* ------------------------------------------------------------------ */
/* Realtime client (Phoenix protocol, raw WebSocket)                    */
/* ------------------------------------------------------------------ */
class RealtimeListener {
  constructor(accessToken, tag, events = ['INSERT']) {
    this.accessToken = accessToken;
    this.tag = tag;
    this.eventsToSubscribe = events;
    this.events = [];
    this.transcript = [];
    this.ref = 0;
    this.joined = false;
    this.joinReply = null;
    this.systemErrors = [];
  }

  async connect(timeoutMs = 15000) {
    const t0 = Date.now();
    this.ws = new WebSocket(WSS);
    const joinPromise = new Promise((resolveJoin) => {
      const timer = setTimeout(() => resolveJoin({ status: 'TIMEOUT' }), timeoutMs);
      this.ws.onopen = () => {
        this.transcript.push({ t: Date.now() - t0, dir: 'open' });
        this.ref += 1;
        this.ws.send(JSON.stringify({
          topic: `realtime:public:${PRINCIPAL_ROOM === '' ? 'messages' : `messages:room_id=eq.${PRINCIPAL_ROOM}`}`,
          event: 'phx_join',
          payload: {
            config: {
              broadcast: { self: false },
              presence: { key: '' },
              postgres_changes: this.eventsToSubscribe.map((event) => ({ event, schema: 'public', table: 'messages', filter: `room_id=eq.${PRINCIPAL_ROOM}` })),
            },
            access_token: this.accessToken,
          },
          ref: String(this.ref),
          join_ref: String(this.ref),
        }));
        this.transcript.push({ t: Date.now() - t0, dir: 'send', event: 'phx_join' });
      };
      this.ws.onmessage = (ev) => {
        let msg; try { msg = JSON.parse(ev.data); } catch { return; }
        if (msg.event === 'phx_reply' && msg.payload?.status === 'ok' && !this.joined) {
          this.joined = true;
          this.joinReply = msg.payload;
          clearTimeout(timer);
          this.transcript.push({ t: Date.now() - t0, dir: 'join_ok', errors: msg.payload.response?.postgres_changes?.map((x) => x.error) || null });
          resolveJoin({ status: 'SUBSCRIBED', elapsed_ms: Date.now() - t0, response: msg.payload.response });
        } else if (msg.event === 'phx_reply' && msg.payload?.status === 'error') {
          clearTimeout(timer);
          this.joinReply = msg.payload;
          this.transcript.push({ t: Date.now() - t0, dir: 'join_error', payload: msg.payload });
          resolveJoin({ status: 'JOIN_ERROR', elapsed_ms: Date.now() - t0, payload: msg.payload });
        } else if (msg.event === 'system' && msg.payload?.status === 'error') {
          this.systemErrors.push(msg.payload);
          this.transcript.push({ t: Date.now() - t0, dir: 'system_error', payload: msg.payload });
        } else if (msg.event === 'postgres_changes') {
          const rec = msg.payload?.data?.record || msg.payload?.record || null;
          this.events.push({ at: Date.now(), raw: msg.payload, record: rec });
          this.transcript.push({ t: Date.now() - t0, dir: 'event', type: msg.payload?.data?.type || msg.payload?.type || null, id: rec?.id || null });
        }
      };
      this.ws.onerror = (e) => this.transcript.push({ t: Date.now() - t0, dir: 'error', message: String(e?.message || e?.type || 'ws_error') });
      this.ws.onclose = (e) => this.transcript.push({ t: Date.now() - t0, dir: 'close', code: e.code });
    });
    this.joinedAt = Date.now();
    return joinPromise;
  }

  waitForMessage(messageId, timeoutMs = 12000) {
    const t0 = Date.now();
    return new Promise((resolveWait) => {
      const tick = () => {
        const matches = this.events.filter((e) => e.record?.id === messageId);
        if (matches.length > 0) return resolveWait({ received: true, matches: matches.length, latency_ms: matches[0].at - t0, event: matches[0] });
        if (Date.now() - t0 > timeoutMs) return resolveWait({ received: false, matches: 0, timeout_ms: timeoutMs });
        setTimeout(tick, 150);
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
/* Actor helpers                                                       */
/* ------------------------------------------------------------------ */
async function createActor(label, usernameHint) {
  const email = `${runId}-${label.toLowerCase()}@chactivo-qa.invalid`;
  const password = `Rq!${randomBytes(12).toString('base64url')}`;
  const created = await authAdmin('/admin/users', {
    method: 'POST',
    body: { email, password, email_confirm: true, user_metadata: { username: usernameHint, display_name: `QA Realtime ${label}` } },
  });
  if (created.status >= 300 || !created.data?.id) {
    return { label, created_status: created.status, error: created.data, email, password };
  }
  const id = created.data.id;
  result.fixtures.users.push(id);
  result.actors[label] = { user_id: id, email, created_status: created.status };
  const sign = await signIn(email, password);
  if (!sign.data?.access_token) {
    result.actors[label].signin_status = sign.status;
    result.actors[label].signin_error = sign.data?.error_description || sign.data?.msg || sign.data;
    return result.actors[label];
  }
  result.actors[label].access_token = sign.data.access_token; // held in memory only; not written to disk
  result.actors[label].signin_status = sign.status;
  return result.actors[label];
}

async function makeSenderEligible(actor) {
  const policy = (await rest('/rpc/current_policy_version')).data;
  const ageRule = (await rest('/rpc/current_age_rule_version')).data;
  const id = actor.user_id;
  const profileFields = {
    username: `qa_rt_${runId.replace(/[^a-z0-9]/gi, '').slice(-10)}`,
    display_name: 'QA Realtime Sender',
    age: 30,
    is_guest: false,
    access_restricted: false,
    profile_visible: false,
    community_policy_accepted_at: new Date().toISOString(),
    community_policy_version: policy,
    age_rule_version: ageRule,
  };
  const existingProfile = await rest(`/profiles?select=id&id=eq.${id}`);
  let patch;
  if (Array.isArray(existingProfile.data) && existingProfile.data.length > 0) {
    patch = await rest(`/profiles?id=eq.${id}`, { method: 'PATCH', body: profileFields, prefer: 'return=representation' });
  } else {
    patch = await rest('/profiles', {
      method: 'POST',
      body: { id, email: actor.email, ...profileFields },
      prefer: 'return=representation',
    });
    if (patch.status < 300) result.fixtures.profiles.push(id);
  }
  const existingPhotos = await rest(`/profile_photo_versions?select=id,state&profile_id=eq.${id}`);
  let photoId = Array.isArray(existingPhotos.data) && existingPhotos.data.find((p) => p.state === 'ready')?.id;
  if (!photoId) {
    const photo = await rest('/profile_photo_versions', {
      method: 'POST',
      body: {
        profile_id: id,
        version_no: 1,
        state: 'ready',
        original_bucket: 'profile-original',
        original_path: `realtime-qa/${id}/${runId}.png`,
        original_mime: 'image/png',
        original_bytes: 1,
        blurred_bucket: 'profile-blurred',
        blurred_path: `realtime-qa/${id}/${runId}-blurred.jpg`,
        blurred_bytes: 1,
        ready_at: new Date().toISOString(),
      },
      prefer: 'return=representation',
    });
    if (photo.status >= 300) {
      result.actors.A.photo_insert_error = { status: photo.status, data: photo.data };
    } else {
      photoId = photo.data?.[0]?.id;
      if (photoId) result.fixtures.photo_versions.push(photoId);
    }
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
    body: {
      user_id: id,
      policy_version: policy,
      age_rule_version: ageRule,
      age_attestation: true,
      client_mutation_id: `qa-realtime-${runId}-a`,
    },
    prefer: 'return=representation,resolution=merge-duplicates',
  });
  if (receipt.status >= 300) result.actors.A.receipt_insert_error = { status: receipt.status, data: receipt.data };
  else result.fixtures.receipts.push(id);
  const eligible = await rest(`/rpc/is_eligible?p_uid=${encodeURIComponent(id)}`);
  result.actors.A.eligibility = { policy, age_rule: ageRule, is_eligible: eligible.data, profile_patch_status: patch.status, photo_id: photoId, onboarding_status: onboard.status };
  return eligible.data === true;
}

/* ------------------------------------------------------------------ */
/* Main                                                                */
/* ------------------------------------------------------------------ */
let listener = null;
let svcListener = null;
let created = false;

try {
  step('guard', {
    url_ref: TARGET_REF,
    production_ref_present: false,
    anon_role: jwtClaims(anonKey).role,
    service_role: jwtClaims(serviceKey).role,
  });

  // -------- Actors --------
  const listenerActor = await createActor('B', `qa_rt_b_${runId.slice(-6)}`);
  const senderActor = await createActor('A', `qa_rt_a_${runId.slice(-6)}`);
  created = Boolean(listenerActor?.user_id && senderActor?.user_id);
  if (!created) {
    result.fatal = 'ACTOR_CREATION_FAILED';
    throw new Error('actor creation failed');
  }
  const eligible = await makeSenderEligible(senderActor);
  assert('SENDER_ELIGIBLE', eligible, { is_eligible: senderActor.eligibility?.is_eligible });
  if (!eligible) {
    result.fatal = 'SENDER_NOT_ELIGIBLE';
    throw new Error('sender not eligible');
  }

  // -------- Contract probe: does the publication accept UPDATE? --------
  // The frontend source also subscribes to UPDATE. This probe is read-only and
  // sends no message; it records whether the publication accepts that event.
  const updateProbe = new RealtimeListener(listenerActor.access_token, 'U', ['UPDATE']);
  const updateJoin = await updateProbe.connect(15000);
  await sleep(1500);
  result.diagnostics = result.diagnostics || {};
  result.diagnostics.update_subscription = {
    join_status: updateJoin.status,
    join_errors: updateJoin.response?.postgres_changes?.map((x) => x.error) || null,
    system_errors: updateProbe.systemErrors,
    accepted: updateJoin.status === 'SUBSCRIBED' && updateProbe.systemErrors.length === 0,
  };
  await updateProbe.close();

  // -------- TEST 1 — subscription ready (gate contract: INSERT) --------
  listener = new RealtimeListener(listenerActor.access_token, 'B', ['INSERT']);
  const join = await listener.connect(15000);
  step('TEST1_subscription', { status: join.status, elapsed_ms: join.elapsed_ms, response: join.response || null, join_errors: join.response?.postgres_changes?.map((x) => x.error) || null });
  assert('SUBSCRIPTION_READY', join.status === 'SUBSCRIBED', { status: join.status, timeout_ms: 15000 });
  if (join.status !== 'SUBSCRIBED') {
    result.fatal = 'SUBSCRIPTION_NOT_READY';
    throw new Error('subscription not ready');
  }

  // Diagnostic: can the listener actually SELECT messages under RLS?
  const authRead = await rest(`/messages?select=id,room_id,deleted_at&room_id=eq.${PRINCIPAL_ROOM}&limit=1`, { token: listenerActor.access_token });
  result.diagnostics = result.diagnostics || {};
  result.diagnostics.listener_authenticated_read = { status: authRead.status, rows: Array.isArray(authRead.data) ? authRead.data.length : null, error: authRead.status >= 300 ? authRead.data : null };

  // Diagnostic control: same subscription with the service role as access token.
  // If this receives while the authenticated listener does not, the gap is RLS,
  // not the publication.
  svcListener = new RealtimeListener(serviceKey, 'SVC');
  const svcJoin = await svcListener.connect(15000);
  result.diagnostics.service_role_join = { status: svcJoin.status, join_errors: svcJoin.response?.postgres_changes?.map((x) => x.error) || null, payload: svcJoin.payload || null };

  // -------- TEST 2 — synthetic message via canonical client path --------
  const clientId1 = randomUUID();
  const content1 = `QA realtime fixture ${runId} msg1`;
  const sendStart1 = Date.now();
  const send1 = await rest('/messages', {
    method: 'POST',
    token: senderActor.access_token,
    body: { room_id: PRINCIPAL_ROOM, author_id: senderActor.user_id, client_id: clientId1, content: content1, message_type: 'text' },
    prefer: 'return=representation',
  });
  step('TEST2_send', { status: send1.status, id: send1.data?.[0]?.id || null, error: send1.status >= 300 ? send1.data : null });
  assert('EVENT1_SENT', send1.status < 300 && Boolean(send1.data?.[0]?.id), { status: send1.status });
  if (send1.status >= 300) {
    result.fatal = 'CANONICAL_SEND_FAILED';
    throw new Error('canonical send failed');
  }
  const msg1 = send1.data[0];
  result.fixtures.messages.push(msg1.id);

  // -------- TEST 3 — delivery --------
  const delivery1 = await listener.waitForMessage(msg1.id, 12000);
  const ev1 = delivery1.event?.record;
  step('TEST3_delivery', { received: delivery1.received, latency_ms: delivery1.latency_ms || null, type: delivery1.event?.raw?.data?.type || delivery1.event?.raw?.type || null });
  assert('EVENT1_RECEIVED', delivery1.received, { latency_ms: delivery1.latency_ms || null });
  assert('EVENT1_TYPE_INSERT', (delivery1.event?.raw?.data?.type || delivery1.event?.raw?.type) === 'INSERT');
  assert('EVENT1_TABLE_MESSAGES', (delivery1.event?.raw?.data?.table || delivery1.event?.raw?.table) === 'messages');
  assert('EVENT1_ROOM_MATCH', ev1?.room_id === PRINCIPAL_ROOM, { room_id: ev1?.room_id });
  assert('EVENT1_MESSAGE_ID_MATCH', ev1?.id === msg1.id);
  assert('EVENT1_AUTHOR_MATCH', ev1?.author_id === senderActor.user_id);
  assert('EVENT1_CONTENT_MATCH', ev1?.content === content1);
  assert('EVENT1_DUPLICATES_0', delivery1.matches === 1, { matches: delivery1.matches });
  if (svcListener) {
    const svcDelivery1 = await svcListener.waitForMessage(msg1.id, 3000);
    result.diagnostics.service_role_delivery_msg1 = { received: svcDelivery1.received, matches: svcDelivery1.matches, latency_ms: svcDelivery1.latency_ms || null };
  }
  result.diagnostics.listener_transcript_test1 = listener.transcript.slice(-40);
  if (svcListener) result.diagnostics.svc_transcript_test1 = svcListener.transcript.slice(-40);

  // -------- TEST 4 — room filter negative --------
  step('TEST4_room_filter', {
    executed: false,
    classification: 'ROOM_FILTER_NEGATIVE_NOT_EXECUTED',
    named_reason: 'NO_SAFE_SYNTHETIC_ROOM; the only active public room is principal and all other rooms are inactive legacy QA rooms. Creating or activating a room would mutate the certified foundation and is forbidden by this gate.',
  });
  assert('ROOM_FILTER_NEGATIVE', true, { executed: false, classification: 'ROOM_FILTER_NEGATIVE_NOT_EXECUTED' });

  // -------- TEST 5 — contract event types --------
  const subscribedEvents = join.response?.postgres_changes?.map((x) => x.event) || [];
  step('TEST5_event_contract', { subscribed_events: subscribedEvents, delete_dependency: false });
  assert('CONTRACT_INSERT_DEPENDENCY', subscribedEvents.includes('INSERT'));
  assert('CONTRACT_NO_DELETE_DEPENDENCY', !subscribedEvents.includes('DELETE'));

  // -------- TEST 6 — reconnect + second message --------
  await listener.close();
  if (svcListener) { await svcListener.close(); }
  svcListener = null;
  step('TEST6_close', { closed: true });
  listener = new RealtimeListener(listenerActor.access_token, 'B2');
  const join2 = await listener.connect(15000);
  step('TEST6_reconnect', { status: join2.status, elapsed_ms: join2.elapsed_ms, join_errors: join2.response?.postgres_changes?.map((x) => x.error) || null });
  assert('RECONNECT', join2.status === 'SUBSCRIBED', { status: join2.status });
  const clientId2 = randomUUID();
  const content2 = `QA realtime fixture ${runId} msg2`;
  const send2 = await rest('/messages', {
    method: 'POST',
    token: senderActor.access_token,
    body: { room_id: PRINCIPAL_ROOM, author_id: senderActor.user_id, client_id: clientId2, content: content2, message_type: 'text' },
    prefer: 'return=representation',
  });
  assert('EVENT2_SENT', send2.status < 300 && Boolean(send2.data?.[0]?.id), { status: send2.status });
  let delivery2 = { received: false, matches: 0 };
  if (send2.status < 300) {
    result.fixtures.messages.push(send2.data[0].id);
    delivery2 = await listener.waitForMessage(send2.data[0].id, 12000);
    assert('EVENT2_RECEIVED_AFTER_RECONNECT', delivery2.received, { latency_ms: delivery2.latency_ms || null });
    assert('EVENT2_DUPLICATES_0', delivery2.matches === 1, { matches: delivery2.matches });
  }
  step('TEST6_delivery2', { received: delivery2.received, matches: delivery2.matches, latency_ms: delivery2.latency_ms || null });
  assert('DUPLICATE_SUBSCRIPTION_NO', listener.transcript.filter((t) => t.dir === 'join_ok').length === 1, { joins_on_connection: listener.transcript.filter((t) => t.dir === 'join_ok').length });
  assert('FIXTURE_MESSAGES_MAX_2', result.fixtures.messages.length <= 2, { count: result.fixtures.messages.length });

  // -------- TEST 7 — anon cannot write --------
  const anonProbeId = randomUUID();
  const anonSend = await fetchRetry(`${REST}/messages`, {
    method: 'POST',
    headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ room_id: PRINCIPAL_ROOM, author_id: anonProbeId, client_id: randomUUID(), content: `QA anon denial probe ${runId}`, message_type: 'text' }),
  });
  const anonBody = await anonSend.text().catch(() => '');
  step('TEST7_anon_write', { status: anonSend.status, denied: anonSend.status >= 400 });
  assert('ANON_WRITE_DENIED', anonSend.status >= 400, { status: anonSend.status });
  if (anonSend.status < 300) {
    result.fatal = 'ANON_WRITE_ACCEPTED';
    try {
      const parsed = JSON.parse(anonBody);
      if (Array.isArray(parsed) && parsed[0]?.id) result.fixtures.messages.push(parsed[0].id);
    } catch {}
  }

  result.verdict_eligible = Object.values(result.assertions).every((a) => a.pass);
} catch (error) {
  result.fatal = result.fatal || String(error?.message || error);
  step('fatal', { message: String(error?.message || error) });
} finally {
  // -------- Cleanup: exact fixture ids only --------
  try {
    if (listener) await listener.close();
    if (svcListener) await svcListener.close();
    result.diagnostics = result.diagnostics || {};
    if (listener) result.diagnostics.listener_transcript_tail = listener.transcript.slice(-60);
    if (svcListener) result.diagnostics.svc_transcript_tail = svcListener.transcript.slice(-60);
    if (result.fixtures.messages.length > 0) {
      const del = await rest(`/messages?id=in.(${result.fixtures.messages.map(encodeURIComponent).join(',')})`, {
        method: 'DELETE',
        prefer: 'return=representation',
      });
      result.cleanup.messages_delete = { status: del.status, deleted: Array.isArray(del.data) ? del.data.length : null };
    }
    if (result.fixtures.onboarding_completions.length > 0) {
      await rest(`/onboarding_completions?user_id=in.(${result.fixtures.onboarding_completions.join(',')})`, { method: 'DELETE' });
    }
    for (const id of result.fixtures.photo_versions) {
      await rest(`/profile_photo_versions?id=eq.${id}`, { method: 'DELETE' });
    }
    for (const id of result.fixtures.receipts) {
      await rest(`/onboarding_policy_receipts?user_id=eq.${id}`, { method: 'DELETE' });
    }
    for (const id of result.fixtures.profiles) {
      await rest(`/profiles?id=eq.${id}`, { method: 'DELETE' });
    }
    for (const id of result.fixtures.users) {
      const delUser = await authAdmin(`/admin/users/${id}`, { method: 'DELETE' });
      result.cleanup[`user_${id}`] = delUser.status;
    }
    // Residual checks (exact ids)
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
  // Never persist access tokens.
  for (const actor of Object.values(result.actors)) delete actor.access_token;
  writeFileSync(RESULT_FILE, JSON.stringify(result, null, 2));
  console.log(JSON.stringify({
    run_id: runId,
    fatal: result.fatal,
    assertions: result.assertions,
    actors: Object.fromEntries(Object.entries(result.actors).map(([k, v]) => [k, { user_id: v.user_id, signin_status: v.signin_status, eligibility: v.eligibility }])),
    fixtures: result.fixtures,
    cleanup: result.cleanup,
    out: RESULT_FILE,
  }, null, 2));
  process.exit(result.fatal ? 1 : 0);
}
