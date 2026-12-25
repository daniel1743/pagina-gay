#!/usr/bin/env node
/**
 * V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1 — PRECHECK (READ ONLY)
 *
 * Reads the QA project only. Hard-refuses Production and any non-QA ref.
 * Writes a local JSON capture. No writes to Supabase.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const TARGET_REF = 'lbabocnkvdxjuddbaarn';
const PRODUCTION_REF = 'uvggszuvxdrdbaaedqyr';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..'); // repo root (gay chat)
const ENV_FILE = resolve(ROOT, '.env.qa-temp.local');
const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../PRECHECK_CAPTURE.json');

function parseEnv(path) {
  const out = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_]+)=(.*)$/);
    if (m) out[m[1]] = m[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return out;
}

function jwtPayload(token) {
  try { return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')); }
  catch { return null; }
}

function refOf(url) {
  const m = String(url || '').match(/^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/);
  return m ? m[1] : null;
}

const env = parseEnv(ENV_FILE);
const url = env.VITE_SUPABASE_URL;
const anon = env.VITE_SUPABASE_ANON_KEY;
const service = env.SUPABASE_SERVICE_ROLE_KEY;

const guard = {
  env_file: ENV_FILE,
  url_ref: refOf(url),
  target_ref: TARGET_REF,
  production_ref_present_in_url: String(url).includes(PRODUCTION_REF),
  anon_ref: anon ? jwtPayload(anon)?.ref : null,
  service_ref: service ? jwtPayload(service)?.ref : null,
  service_role: service ? jwtPayload(service)?.role : null,
};
if (guard.url_ref !== TARGET_REF) throw new Error(`REFUSED: url ref ${guard.url_ref} != ${TARGET_REF}`);
if (guard.production_ref_present_in_url) throw new Error('REFUSED: production ref in URL');
if (guard.anon_ref !== TARGET_REF || guard.service_ref !== TARGET_REF) throw new Error('REFUSED: key ref mismatch');
if (guard.service_role !== 'service_role') throw new Error('REFUSED: service key role mismatch');

const base = `https://${TARGET_REF}.supabase.co/rest/v1`;
const headers = { apikey: service, Authorization: `Bearer ${service}` };

async function get(path, extraHeaders = {}) {
  const res = await fetch(`${base}${path}`, { headers: { ...headers, ...extraHeaders } });
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text.slice(0, 200); }
  return { status: res.status, headers: Object.fromEntries(res.headers), body };
}

async function count(table, query = '') {
  const res = await fetch(`${base}/${table}?select=id${query}`, {
    headers: { ...headers, Prefer: 'count=exact', Range: '0-0' },
  });
  const range = res.headers.get('content-range');
  const total = range && range.includes('/') ? Number(range.split('/')[1]) : null;
  return { status: res.status, count: total, content_range: range };
}

const capture = { gate: 'V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1', captured_at: new Date().toISOString(), guard };

// 1. OpenAPI: tables + rpc surface (read-only)
const openapi = await get('/');
capture.openapi_status = openapi.status;
capture.openapi_paths = openapi.body && openapi.body.paths ? Object.keys(openapi.body.paths).sort() : null;
capture.messages_definition = openapi.body?.definitions?.messages || null;

// 2. Counts
capture.counts = {
  messages: await count('messages'),
  profiles: await count('profiles'),
  rooms: await count('rooms'),
};

// 3. Principal room
capture.principal_room = await get('/rooms?select=*&id=eq.principal');

// 4. Historical batch census (read-only; no mutation)
capture.messages_census = await get('/messages?select=id,room_id,author_id,created_at,import_batch,legacy_message_id,legacy_source,reply_to_id,deleted_at&order=created_at.asc&limit=2000');

writeFileSync(OUT, JSON.stringify(capture, null, 2));
console.log(JSON.stringify({
  guard,
  openapi_status: capture.openapi_status,
  openapi_paths: capture.openapi_paths,
  counts: capture.counts,
  principal_room_status: capture.principal_room.status,
  principal_room: capture.principal_room.body,
  messages_census_status: capture.messages_census.status,
  messages_census_rows: Array.isArray(capture.messages_census.body) ? capture.messages_census.body.length : capture.messages_census.body,
  out: OUT,
}, null, 2));
