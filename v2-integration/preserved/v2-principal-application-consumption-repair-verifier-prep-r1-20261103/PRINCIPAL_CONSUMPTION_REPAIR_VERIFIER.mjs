#!/usr/bin/env node
/**
 * CHACTIVO V2 · CIAN / AGENTE 1
 * V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_VERIFIER_PREP_R1
 *
 * READ-ONLY / LOCAL VERIFIER PREPARATION
 *
 * This verifier does not repair anything and does not certify the repair yet.
 * It inspects the current application source read-only, executes the relevant
 * read/write paths against an in-process synthetic Supabase double, and returns
 * PASS/FAIL for the four gaps named by the certification gate:
 *
 *   GAP-01 REACTIONS_FAIL_SOFT
 *   GAP-02 PAGINATION_AVAILABLE
 *   GAP-03 REPLY_WRITE_CONTRACT
 *   GAP-04 REPLY_READ_CONTRACT
 *
 * Hard rules:
 *   - no network call by default (the QA mode is opt-in and GET/HEAD only);
 *   - no source, QA, SQL, schema, frontend or backend file is written;
 *   - Production uvggszuvxdrdbaaedqyr is rejected before any request;
 *   - only the canonical QA ref lbabocnkvdxjuddbaarn is accepted;
 *   - synthetic fixtures never contain real content or PII.
 *
 * The dynamic checks are intentionally implementation-tolerant: they call the
 * exported read/write functions and observe behavior. A repair may use a
 * cursor, a before/after token, or an options object, as long as the returned
 * continuation token can reach the full synthetic corpus.
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_SOURCE_ROOT = path.resolve(HERE, '../../..');

export const GATE = 'V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_VERIFIER_PREP_R1';
export const QA_REF = 'lbabocnkvdxjuddbaarn';
export const PRODUCTION_REF = 'uvggszuvxdrdbaaedqyr';
// The previous gate text carried a 21-char spelling with one extra `a`.
// It is not the canonical QA ref and is rejected like any other ref.
export const REJECTED_EXTRA_A_REF = 'lbabocnkvdxjuddbaaarn';
export const BATCH_ID = 'principal500-qa-retry-r1-20261103-1210';
export const ROOM = 'principal';
export const ROWS_EXPECTED = 500;
export const REPLIES_EXPECTED = 33;
export const PAGE_SIZE = 100;
export const MAX_PAGES = 50;

const PLACEHOLDER_AUTHOR = Object.freeze({
  name: 'Usuario no disponible',
  avatar: null,
  available: false,
});

const MODULE_EXPORT_NAMES = Object.freeze([
  'getRoomMessages',
  'getRoomMessagesPage',
  'listRoomMessages',
  'loadOlderMessages',
  'hydrateMessageReactions',
  'normalizeMessage',
  'normalizeReplyTo',
  'normalizeReactionCounts',
  'validateMessagePayload',
  'sendMessage',
  'subscribeToRoomMessages',
  'resolveReplyTargets',
  'ensureClient',
]);

const SOURCE_FILES = Object.freeze([
  { key: 'chat_service', rel: 'src/services/supabaseChatService.js', required: true },
  { key: 'chat_facade', rel: 'src/services/chatService.js', required: false },
  { key: 'chat_page', rel: 'src/pages/ChatPage.jsx', required: false },
  { key: 'chat_messages', rel: 'src/components/chat/ChatMessages.jsx', required: false },
  { key: 'message_quote', rel: 'src/components/chat/MessageQuote.jsx', required: false },
  { key: 'chat_input', rel: 'src/components/chat/ChatInput.jsx', required: false },
]);

// ── Generic helpers ──────────────────────────────────────────────────────────

export const sha256 = (value) =>
  crypto.createHash('sha256').update(Buffer.isBuffer(value) ? value : String(value)).digest('hex');

const sha256File = (file) => sha256(fs.readFileSync(file));

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const hasOwn = (value, key) =>
  isPlainObject(value) && Object.prototype.hasOwnProperty.call(value, key);

const errorCode = (error) => {
  if (!error) return null;
  return String(error.code || error.name || 'ERROR');
};

const pass = (code, evidence) => ({ status: 'PASS', code, executed: true, evidence });
const fail = (code, evidence) => ({ status: 'FAIL', code, executed: true, evidence });
const notRun = (code, evidence) => ({ status: 'NOT_RUN', code, executed: false, evidence });

export const assertRef = (url) => {
  const match = /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/.exec(String(url || '').trim());
  const ref = match ? match[1] : null;
  if (!ref) throw new Error('TARGET_URL_INVALID');
  if (ref === PRODUCTION_REF) throw new Error('PRODUCTION_TARGET_FORBIDDEN');
  if (ref !== QA_REF) throw new Error(`TARGET_REF_REJECTED:${ref}`);
  return ref;
};

export const loadEnvFile = (file) => {
  const env = {};
  const text = fs.readFileSync(file, 'utf8').replace(/^﻿/, '');
  for (const line of text.split(/\r?\n/)) {
    const clean = line.trim();
    if (!clean || clean.startsWith('#')) continue;
    const index = clean.indexOf('=');
    if (index < 1) continue;
    const key = clean.slice(0, index).trim();
    const value = clean.slice(index + 1).trim().replace(/^['"]|['"]$/g, '');
    env[key] = value;
  }
  return env;
};

// ── Read-only QA transport ───────────────────────────────────────────────────

export class ReadOnlyTransport {
  constructor(baseUrl, apiKey) {
    this.ref = assertRef(baseUrl);
    this.baseUrl = `https://${this.ref}.supabase.co`;
    this.apiKey = apiKey;
    this.methods = { GET: 0, HEAD: 0 };
    this.writesAttempted = 0;
    this.calls = 0;
  }

  async request(pathname, { method = 'GET', headers = {} } = {}) {
    const upper = String(method).toUpperCase();
    if (upper !== 'GET' && upper !== 'HEAD') {
      this.writesAttempted += 1;
      throw new Error(`WRITE_METHOD_FORBIDDEN:${upper}`);
    }
    if (!String(pathname).startsWith('/rest/v1/')) {
      throw new Error(`REST_PATH_FORBIDDEN:${pathname}`);
    }
    if (!this.apiKey) throw new Error('SERVICE_KEY_MISSING');
    const started = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const response = await fetch(`${this.baseUrl}${pathname}`, {
      method: upper,
      redirect: 'error',
      headers: {
        apikey: this.apiKey,
        Authorization: `Bearer ${this.apiKey}`,
        Accept: 'application/json',
        ...headers,
      },
    });
    const elapsedMs = Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - started) * 100) / 100;
    this.methods[upper] += 1;
    this.calls += 1;
    let body = null;
    if (upper === 'GET') {
      try {
        body = await response.json();
      } catch {
        body = null;
      }
    }
    return {
      status: response.status,
      ok: response.ok,
      headers: response.headers,
      contentRange: response.headers.get('content-range'),
      body,
      elapsedMs,
    };
  }

  async getJson(pathname) {
    const result = await this.request(pathname);
    if (!result.ok) throw new Error(`GET_FAILED:${result.status}:${String(pathname).split('?')[0]}`);
    return result;
  }

  async count(pathname) {
    const result = await this.request(pathname, { method: 'HEAD', headers: { Prefer: 'count=exact' } });
    if (!result.ok) throw new Error(`HEAD_FAILED:${result.status}:${String(pathname).split('?')[0]}`);
    const range = String(result.contentRange || '');
    const match = /\/(\d+)$/.exec(range);
    return { count: match ? Number(match[1]) : null, contentRange: range, status: result.status };
  }
}

// ── Source loading (read-only) ───────────────────────────────────────────────

const candidateRoots = (root) => {
  const absolute = path.resolve(root || DEFAULT_SOURCE_ROOT);
  return [absolute, path.join(absolute, 'approved'), path.join(absolute, 'v2-integration')];
};

export const loadSourceBundle = (root = DEFAULT_SOURCE_ROOT) => {
  const roots = candidateRoots(root);
  const files = {};
  const missing = [];
  for (const spec of SOURCE_FILES) {
    let found = null;
    for (const candidate of roots) {
      const file = path.join(candidate, spec.rel);
      try {
        if (fs.existsSync(file) && fs.statSync(file).isFile()) {
          found = file;
          break;
        }
      } catch {
        // keep searching
      }
    }
    if (!found) {
      if (spec.required) missing.push(spec.rel);
      continue;
    }
    const content = fs.readFileSync(found, 'utf8');
    files[spec.key] = {
      key: spec.key,
      rel: spec.rel,
      content,
      sha256: sha256(content),
      bytes: Buffer.byteLength(content, 'utf8'),
    };
  }
  return {
    root: path.resolve(root || DEFAULT_SOURCE_ROOT),
    files,
    missing,
  };
};

export const snapshotHashes = (bundle) => {
  const out = {};
  for (const key of Object.keys(bundle.files || {})) out[key] = bundle.files[key].sha256;
  return out;
};

// ── Source extraction (no file writes, no imports executed) ──────────────────

export const stripModuleSyntax = (source) => {
  let out = String(source || '');
  out = out.replace(/^\s*['"]use strict['"];?\s*$/gm, '');
  out = out.replace(/^[ \t]*import\s+[\s\S]*?from\s+['"][^'"]+['"];?[ \t]*$/gm, '');
  out = out.replace(/^[ \t]*import\s+['"][^'"]+['"];?[ \t]*$/gm, '');
  out = out.replace(/\bexport\s+default\s*\{/g, 'const __defaultExport = {');
  out = out.replace(/\bexport\s+(const|let|var|function|async\s+function|class)\b/g, '$1');
  return out;
};

export const loadChatModule = (source, deps = {}) => {
  const proxy = new Proxy(deps, {
    has: () => true,
    get: (target, prop) => {
      if (prop in target) return target[prop];
      if (prop in globalThis) return globalThis[prop];
      return undefined;
    },
  });
  const returnExpr = `return {${MODULE_EXPORT_NAMES.map(
    (name) => `${name}: typeof ${name} !== 'undefined' ? ${name} : null`
  ).join(', ')}};`;
  const body = `with (deps) {\n${stripModuleSyntax(source)}\n${returnExpr}\n}`;
  const factory = new Function('deps', body);
  return factory(proxy);
};

const tryLoadModule = (source, fake) => {
  try {
    const module = loadChatModule(source, {
      supabase: fake,
      refreshSignedMediaUrl: async () => null,
      getSafeViewerId: async () => null,
      resolveHistoricalAuthor: async () => ({ ...PLACEHOLDER_AUTHOR }),
      resolveHistoricalAuthors: async () => new Map(),
    });
    return { ok: true, module };
  } catch (error) {
    return { ok: false, error: String(error?.message || error) };
  }
};

const escapeRegExp = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const matchBrace = (text, openIndex) => {
  let depth = 0;
  let quote = null;
  let template = false;
  let lineComment = false;
  let blockComment = false;
  for (let i = openIndex; i < text.length; i += 1) {
    const c = text[i];
    const next = text[i + 1];
    if (lineComment) {
      if (c === '\n') lineComment = false;
      continue;
    }
    if (blockComment) {
      if (c === '*' && next === '/') {
        blockComment = false;
        i += 1;
      }
      continue;
    }
    if (quote) {
      if (c === '\\') {
        i += 1;
        continue;
      }
      if (c === quote) quote = null;
      continue;
    }
    if (template) {
      if (c === '\\') {
        i += 1;
        continue;
      }
      if (c === '`') template = false;
      continue;
    }
    if (c === '/' && next === '/') {
      lineComment = true;
      i += 1;
      continue;
    }
    if (c === '/' && next === '*') {
      blockComment = true;
      i += 1;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      continue;
    }
    if (c === '`') {
      template = true;
      continue;
    }
    if (c === '{') depth += 1;
    if (c === '}') {
      depth -= 1;
      if (depth === 0) return text.slice(openIndex, i + 1);
    }
  }
  return '';
};

export const findFunctionBody = (source, name) => {
  const escaped = escapeRegExp(name);
  const patterns = [
    new RegExp(`(?:export\\s+)?(?:const|let|var)\\s+${escaped}\\s*=\\s*(?:async\\s*)?\\([^)]*\\)\\s*=>\\s*\\{`, 'm'),
    new RegExp(`(?:export\\s+)?(?:const|let|var)\\s+${escaped}\\s*=\\s*(?:async\\s*)?[A-Za-z_$][\\w$]*\\s*=>\\s*\\{`, 'm'),
    new RegExp(`(?:export\\s+)?(?:async\\s+)?function\\s+${escaped}\\s*\\([^)]*\\)\\s*\\{`, 'm'),
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(source);
    if (!match) continue;
    const open = source.indexOf('{', match.index + match[0].length - 1);
    if (open < 0) continue;
    const body = matchBrace(source, open);
    if (body) return body;
  }
  return '';
};

export const parameterNames = (source, name) => {
  const escaped = escapeRegExp(name);
  const patterns = [
    new RegExp(`(?:export\\s+)?(?:const|let|var)\\s+${escaped}\\s*=\\s*(?:async\\s*)?\\(([^)]*)\\)`),
    new RegExp(`(?:export\\s+)?(?:async\\s+)?function\\s+${escaped}\\s*\\(([^)]*)\\)`),
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(source);
    if (!match) continue;
    return splitTopLevel(match[1]).map((param) =>
      param.split('=')[0].trim().replace(/^\.\.\./, '')
    );
  }
  return [];
};

// ── Synthetic Supabase double ────────────────────────────────────────────────

const ISO_PREFIX = /^\d{4}-\d{2}-\d{2}T/;

const compareValues = (a, b) => {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  if (typeof a === 'number' || typeof b === 'number') return Number(a) - Number(b);
  if (typeof a === 'boolean' || typeof b === 'boolean') return Number(a) - Number(b);
  if (
    typeof a === 'string' &&
    typeof b === 'string' &&
    ISO_PREFIX.test(a) &&
    ISO_PREFIX.test(b) &&
    Number.isFinite(Date.parse(a)) &&
    Number.isFinite(Date.parse(b))
  ) {
    return Date.parse(a) - Date.parse(b);
  }
  return String(a).localeCompare(String(b));
};

const splitTopLevel = (input) => {
  const text = String(input || '');
  const out = [];
  let depth = 0;
  let quote = null;
  let current = '';
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quote) {
      current += c;
      if (c === quote && text[i - 1] !== '\\') quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') {
      quote = c;
      current += c;
      continue;
    }
    if (c === '(' || c === '[' || c === '{') depth += 1;
    if (c === ')' || c === ']' || c === '}') depth -= 1;
    if (c === ',' && depth === 0) {
      out.push(current.trim());
      current = '';
      continue;
    }
    current += c;
  }
  if (current.trim()) out.push(current.trim());
  return out;
};

const unquote = (value) => {
  const text = String(value == null ? '' : value).trim();
  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith("'") && text.endsWith("'"))
  ) {
    return text.slice(1, -1).replace(/\\(["'\\])/g, '$1');
  }
  return text;
};

const parseTerm = (term) => {
  const text = String(term || '').trim();
  if (text.startsWith('and(') && text.endsWith(')')) {
    return { op: 'and', terms: splitTopLevel(text.slice(4, -1)).map(parseTerm) };
  }
  if (text.startsWith('or(') && text.endsWith(')')) {
    return { op: 'or', terms: splitTopLevel(text.slice(3, -1)).map(parseTerm) };
  }
  const match = /^([A-Za-z0-9_]+)\.(eq|neq|gt|gte|lt|lte|in|is)\.([\s\S]*)$/.exec(text);
  if (!match) return { op: 'invalid', raw: text };
  let value = unquote(match[3]);
  if (match[2] === 'in') {
    value = String(value)
      .replace(/^\(|\)$/g, '')
      .split(',')
      .map(unquote);
  }
  return { op: match[2], column: match[1], value };
};

const evalTerm = (row, term) => {
  if (term.op === 'and') return term.terms.every((child) => evalTerm(row, child));
  if (term.op === 'or') return term.terms.some((child) => evalTerm(row, child));
  if (term.op === 'invalid') return false;
  const value = row == null ? undefined : row[term.column];
  switch (term.op) {
    case 'eq':
      return compareValues(value, term.value) === 0 || String(value) === String(term.value);
    case 'neq':
      return !(compareValues(value, term.value) === 0 || String(value) === String(term.value));
    case 'gt':
      return compareValues(value, term.value) > 0;
    case 'gte':
      return compareValues(value, term.value) >= 0;
    case 'lt':
      return compareValues(value, term.value) < 0;
    case 'lte':
      return compareValues(value, term.value) <= 0;
    case 'in':
      return (Array.isArray(term.value) ? term.value : [term.value]).some(
        (candidate) => compareValues(value, candidate) === 0 || String(value) === String(candidate)
      );
    case 'is':
      return term.value === null || term.value === 'null'
        ? value == null
        : String(value) === String(term.value);
    default:
      return false;
  }
};

class FakeQuery {
  constructor(fake, table) {
    this.fake = fake;
    this.table = table;
    this.filters = [];
    this.orders = [];
    this.limitN = null;
    this.rangeN = null;
    this.selectStr = '*';
    this.head = false;
    this.countMode = null;
    this.mode = 'select';
    this.insertPayload = null;
    this.updatePayload = null;
    this.singleMode = null;
  }

  select(columns = '*', options = {}) {
    this.selectStr = columns;
    if (options && options.head) this.head = true;
    if (options && options.count) this.countMode = options.count;
    return this;
  }

  eq(column, value) {
    this.filters.push({ op: 'eq', column, value });
    return this;
  }

  neq(column, value) {
    this.filters.push({ op: 'neq', column, value });
    return this;
  }

  gt(column, value) {
    this.filters.push({ op: 'gt', column, value });
    return this;
  }

  gte(column, value) {
    this.filters.push({ op: 'gte', column, value });
    return this;
  }

  lt(column, value) {
    this.filters.push({ op: 'lt', column, value });
    return this;
  }

  lte(column, value) {
    this.filters.push({ op: 'lte', column, value });
    return this;
  }

  is(column, value) {
    this.filters.push({ op: 'is', column, value });
    return this;
  }

  in(column, values) {
    this.filters.push({ op: 'in', column, value: values });
    return this;
  }

  not(column, operator, value) {
    this.filters.push({ op: 'not', column, inner: operator, value });
    return this;
  }

  or(expression) {
    this.filters.push({ op: 'or', expression });
    return this;
  }

  order(column, options = {}) {
    this.orders.push({ column, ascending: options.ascending !== false });
    return this;
  }

  limit(value) {
    this.limitN = value;
    return this;
  }

  range(from, to) {
    this.rangeN = [from, to];
    return this;
  }

  insert(payload) {
    this.mode = 'insert';
    this.insertPayload = payload;
    return this;
  }

  update(payload) {
    this.mode = 'update';
    this.updatePayload = payload;
    return this;
  }

  delete() {
    this.mode = 'delete';
    return this;
  }

  upsert(payload) {
    this.mode = 'insert';
    this.insertPayload = payload;
    return this;
  }

  single() {
    this.singleMode = 'single';
    return this;
  }

  maybeSingle() {
    this.singleMode = 'maybe';
    return this;
  }

  then(resolve, reject) {
    return Promise.resolve(this.execute()).then(resolve, reject);
  }

  matches(row) {
    return this.filters.every((filter) => {
      if (filter.op === 'or') {
        const text = String(filter.expression || '').trim();
        const inner = text.startsWith('(') && text.endsWith(')') ? text.slice(1, -1) : text;
        return evalTerm(row, parseTerm(`or(${inner})`));
      }
      if (filter.op === 'not') {
        return !evalTerm(row, { op: filter.inner, column: filter.column, value: filter.value });
      }
      return evalTerm(row, {
        op: filter.op,
        column: filter.column,
        value: filter.value,
      });
    });
  }

  applyEmbeddedSelect(rows) {
    const select = String(this.selectStr || '');
    const patterns = [
      /(\w+):messages!reply_to_id\(([^)]*)\)/,
      /(\w+):messages!messages_reply_to_id_fkey\(([^)]*)\)/,
      /(\w+):messages!reply_to_id_fkey\(([^)]*)\)/,
    ];
    let match = null;
    for (const pattern of patterns) {
      match = pattern.exec(select);
      if (match) break;
    }
    if (!match) return rows;
    const alias = match[1];
    const columns = splitTopLevel(match[2]);
    const sourceRows = this.fake.tables.messages && Array.isArray(this.fake.tables.messages.rows)
      ? this.fake.tables.messages.rows
      : [];
    const byId = new Map(sourceRows.map((row) => [row.id, row]));
    return rows.map((row) => {
      const target = byId.get(row.reply_to_id);
      if (!target) return row;
      const embedded = {};
      if (columns.length === 1 && columns[0] === '*') {
        Object.assign(embedded, target);
      } else {
        for (const column of columns) {
          const key = column.trim();
          if (key) embedded[key] = target[key];
        }
      }
      return { ...row, [alias]: embedded };
    });
  }

  execute() {
    const table = this.fake.tables[this.table] || { rows: [], error: null };
    if (table.error) return { data: null, error: table.error, count: null, status: 404 };
    const rows = Array.isArray(table.rows) ? table.rows.slice() : [];

    if (this.mode === 'insert') {
      const payloads = Array.isArray(this.insertPayload) ? this.insertPayload : [this.insertPayload];
      const inserted = payloads.map((payload) => ({
        created_at: new Date().toISOString(),
        ...(isPlainObject(payload) ? payload : {}),
      }));
      rows.push(...inserted);
      this.fake.inserts.push({ table: this.table, payload: this.insertPayload });
      if (this.singleMode) return { data: inserted[0] || null, error: null, count: 1 };
      return { data: inserted, error: null, count: inserted.length };
    }

    if (this.mode === 'update') {
      this.fake.updates.push({ table: this.table, payload: this.updatePayload });
      return { data: null, error: null, count: 0 };
    }

    if (this.mode === 'delete') {
      this.fake.deletes.push({ table: this.table });
      return { data: null, error: null, count: 0 };
    }

    let out = rows.filter((row) => this.matches(row));
    const total = out.length;

    if (this.orders.length) {
      out = out.slice().sort((a, b) => {
        for (const order of this.orders) {
          const delta = compareValues(a[order.column], b[order.column]);
          if (delta !== 0) return order.ascending ? delta : -delta;
        }
        return 0;
      });
    }

    if (this.rangeN) out = out.slice(this.rangeN[0], this.rangeN[1] + 1);
    else if (this.limitN != null) out = out.slice(0, this.limitN);

    out = this.applyEmbeddedSelect(out);

    if (this.head) return { data: null, error: null, count: total };
    if (this.singleMode === 'single') {
      return {
        data: out[0] || null,
        error: out.length ? null : { code: 'PGRST116', message: 'No rows' },
        count: out.length,
      };
    }
    if (this.singleMode === 'maybe') {
      return { data: out[0] || null, error: null, count: out.length };
    }
    return { data: out, error: null, count: total };
  }
}

export const createFakeSupabase = ({
  messages = [],
  reactions = [],
  reactionsError = null,
  userId = '44444444-4444-4444-8444-444444444444',
} = {}) => {
  const fake = {
    tables: {
      messages: { rows: Array.isArray(messages) ? messages : [], error: null },
      message_reactions: reactionsError
        ? { rows: [], error: reactionsError }
        : { rows: Array.isArray(reactions) ? reactions : [], error: null },
    },
    inserts: [],
    updates: [],
    deletes: [],
    auth: {
      getUser: async () => ({ data: { user: { id: userId } }, error: null }),
      getSession: async () => ({ data: { session: { user: { id: userId } } }, error: null }),
    },
    channel: () => ({
      on() {
        return this;
      },
      subscribe() {
        return this;
      },
    }),
    removeChannel: () => {},
    rpc: async () => ({ data: null, error: null }),
  };
  fake.from = (table) => new FakeQuery(fake, table);
  return fake;
};

// ── Synthetic corpus ─────────────────────────────────────────────────────────

export const uuidForIndex = (index) => {
  const value = Math.max(0, Math.floor(Number(index) || 0));
  const hex = value.toString(16).padStart(12, '0').slice(-12);
  return `00000000-0000-4000-8000-${hex}`;
};

const BASE_TIMESTAMP_MS = Date.parse('2026-10-15T13:14:42.548Z');

const formatIso = (ms) => new Date(ms).toISOString().replace('Z', '+00:00');

export const makeSyntheticCorpus = ({
  count = ROWS_EXPECTED,
  replyCount = REPLIES_EXPECTED,
  missingTargets = false,
} = {}) => {
  const rows = [];
  for (let index = 0; index < count; index += 1) {
    const isReply = index >= count - replyCount;
    let replyToId = null;
    if (isReply) {
      const target = index - (count - replyCount) + 1;
      replyToId = missingTargets && index === count - 1 ? uuidForIndex(999999) : uuidForIndex(target);
    }
    rows.push({
      id: uuidForIndex(index + 1),
      room_id: ROOM,
      author_id: null,
      content: `synthetic-message-${String(index).padStart(3, '0')}`,
      message_type: 'text',
      media_path: null,
      media_bucket: null,
      media_mime: null,
      media_size: null,
      created_at: formatIso(BASE_TIMESTAMP_MS + index * 1000),
      edited_at: null,
      deleted_at: null,
      reply_to_id: replyToId,
      legacy_source: 'firebase',
      legacy_message_id: `legacy-${String(index + 1).padStart(4, '0')}`,
      historical_author: {
        legacy_display_name: 'redacted',
        profile_available: false,
      },
      client_id: null,
      import_batch: BATCH_ID,
      imported_at: formatIso(BASE_TIMESTAMP_MS + count * 1000),
    });
  }
  return rows;
};

// ── Read/Write probes ────────────────────────────────────────────────────────

const normalizeReadResult = (result) => {
  if (Array.isArray(result)) {
    return { items: result, nextCursor: null, hasMore: false, error: null };
  }
  const payload = isPlainObject(result) ? result : {};
  const items = Array.isArray(payload.messages)
    ? payload.messages
    : Array.isArray(payload.items)
      ? payload.items
      : Array.isArray(payload.data)
        ? payload.data
        : [];
  let next = payload.nextCursor ?? payload.next_cursor ?? payload.cursor ?? payload.next ?? payload.olderCursor ?? null;
  if (next && typeof next === 'object') {
    if (next.createdAt != null && next.id != null) next = `${next.createdAt}|${next.id}`;
    else if (next.created_at != null && next.id != null) next = `${next.created_at}|${next.id}`;
    else next = JSON.stringify(next);
  }
  return {
    items,
    nextCursor: next == null ? null : String(next),
    hasMore: payload.hasMore === true,
    error: payload.error ?? null,
  };
};

const deriveCursor = (item) => {
  if (!item) return null;
  const createdAt = item.createdAt || item.created_at || item.timestamp;
  const id = item.id;
  return createdAt && id ? `${createdAt}|${id}` : null;
};

const isDefaultReactions = (value) => {
  // MVP without message_reactions: zero counts, an empty array, or no
  // reaction state at all are all safe. Only non-empty/positive state fails.
  if (value == null) return true;
  if (Array.isArray(value)) return value.length === 0;
  if (!isPlainObject(value)) return false;
  return Object.keys(value).every((key) => Number(value[key] || 0) === 0);
};

const isOptionsName = (name) => /^(options?|opts|params|input|query|page|filters)$/i.test(name || '');
const isCursorName = (name) => /cursor|before|after|older|newer/i.test(name || '');
const isTimestampOnlyName = (name) => /beforeIso|before|olderThan|older|afterIso|after|newer/i.test(name || '');

const callReadPage = (fn, params, roomId, limit, cursor) => {
  const names = (params || []).map((name) => String(name).trim());
  if (names.length === 1 && names[0].startsWith('{')) {
    return fn({ roomId, limit, cursor });
  }
  if (names.length >= 2 && String(names[1]).trim().startsWith('{')) {
    return fn(roomId, { limit, cursor });
  }
  if (names.length >= 2 && isCursorName(names[1]) && !isOptionsName(names[1])) {
    return fn(roomId, cursor, limit);
  }
  if (names.length >= 3) {
    const third = names[2];
    if (isOptionsName(third)) return fn(roomId, limit, { cursor });
    if (isTimestampOnlyName(third)) {
      const time = cursor == null ? null : String(cursor).split('|')[0];
      return fn(roomId, limit, time);
    }
    return fn(roomId, limit, cursor);
  }
  if (names.length === 2 && isOptionsName(names[1])) {
    return fn(roomId, { roomId, limit, cursor });
  }
  if (names.length === 1) {
    return fn({ roomId, limit, cursor });
  }
  return fn(roomId, limit, cursor);
};

export const checkReactionsFailSoft = async (source, options = {}) => {
  const corpus = options.corpus || makeSyntheticCorpus({ count: ROWS_EXPECTED, replyCount: REPLIES_EXPECTED });
  const fake = createFakeSupabase({
    messages: corpus,
    reactionsError: {
      code: 'PGRST205',
      message: "Could not find the table 'public.message_reactions' in the schema cache",
    },
  });
  const loaded = tryLoadModule(source, fake);
  if (!loaded.ok) {
    return fail('SOURCE_EXTRACTION_FAILED', { error: loaded.error, network_calls: 0, fake_client_only: true });
  }
  const module = loaded.module;
  if (typeof module.getRoomMessages !== 'function') {
    return fail('READ_FUNCTION_MISSING', { network_calls: 0, fake_client_only: true });
  }

  let result = null;
  try {
    result = await callReadPage(
      module.getRoomMessages,
      parameterNames(source, 'getRoomMessages'),
      ROOM,
      PAGE_SIZE,
      null
    );
  } catch (error) {
    return fail('READ_THREW_ON_REACTIONS_FAILURE', {
      error: String(error?.message || error),
      network_calls: 0,
      fake_client_only: true,
    });
  }

  const normalized = normalizeReadResult(result);
  const items = normalized.items;
  const reactionsError = result && isPlainObject(result) ? result.error : null;
  const allDefault = items.length > 0 && items.every((message) => isDefaultReactions(message && message.reactions));
  const hydrateBody = findFunctionBody(source, 'hydrateMessageReactions');
  const readBody = findFunctionBody(source, 'getRoomMessages');

  const evidence = {
    delivered_messages: items.length,
    expected_page_size: PAGE_SIZE,
    reactions_error_observed: Boolean(reactionsError),
    error_code: errorCode(reactionsError),
    all_reactions_default: allDefault,
    base_messages_render: items.length > 0,
    hydration_has_try_catch: /\btry\s*\{[\s\S]*\}\s*catch\s*\(/.test(hydrateBody),
    hydration_has_unguarded_throw: /if\s*\(\s*error\s*\)\s*throw\s+error/.test(hydrateBody),
    read_catch_returns_empty: /messages\s*:\s*\[\s*\]/.test(readBody),
    network_calls: 0,
    fake_client_only: true,
  };

  if (items.length === 0) {
    return fail('REACTIONS_FAILURE_DISCARDS_BASE_MESSAGES', evidence);
  }
  if (!allDefault) {
    return fail('REACTIONS_NOT_FAIL_SOFT', evidence);
  }
  return pass('BASE_MESSAGES_RENDER_WITHOUT_REACTIONS_TABLE', evidence);
};

export const checkPaginationAvailable = async (source, options = {}) => {
  const corpus = options.corpus || makeSyntheticCorpus({ count: options.expectedRows || ROWS_EXPECTED, replyCount: REPLIES_EXPECTED });
  const fake = createFakeSupabase({ messages: corpus, reactions: [] });
  const loaded = tryLoadModule(source, fake);
  if (!loaded.ok) {
    return fail('SOURCE_EXTRACTION_FAILED', { error: loaded.error, network_calls: 0, fake_client_only: true });
  }
  const module = loaded.module;
  const candidates = [
    ['getRoomMessages', module.getRoomMessages],
    ['getRoomMessagesPage', module.getRoomMessagesPage],
    ['listRoomMessages', module.listRoomMessages],
    ['loadOlderMessages', module.loadOlderMessages],
  ];
  const chosen = candidates.find(([, fn]) => typeof fn === 'function');
  if (!chosen) {
    return fail('READ_FUNCTION_MISSING', { network_calls: 0, fake_client_only: true });
  }
  const [readFunction, readFn] = chosen;
  const params = parameterNames(source, readFunction);
  const cursorParameterPresent = params.some((name) => isCursorName(name) || isOptionsName(name));

  let cursor = null;
  let pages = 0;
  let duplicates = 0;
  let readError = null;
  let cursorLoop = false;
  let cursorDerived = false;
  const ids = new Set();
  const cursors = new Set();
  const pageSizes = [];

  try {
    for (pages = 1; pages <= MAX_PAGES; pages += 1) {
      const result = await callReadPage(readFn, params, ROOM, PAGE_SIZE, cursor);
      const normalized = normalizeReadResult(result);
      if (normalized.error) readError = normalized.error;
      const items = normalized.items;
      pageSizes.push(items.length);
      if (items.length === 0) break;

      for (const item of items) {
        const id = item && item.id;
        if (!id) continue;
        if (ids.has(id)) duplicates += 1;
        else ids.add(id);
      }

      let next = normalized.nextCursor;
      // A source that exposes hasMore but no cursor parameter cannot be
      // continued by the caller; do not invent a token for it. That case is
      // reported as NO_CONTINUATION_TOKEN, not as a cursor loop.
      if (next == null && normalized.hasMore && cursorParameterPresent) {
        next = deriveCursor(items[items.length - 1]);
        if (next) cursorDerived = true;
      }
      if (next == null) break;
      if (cursor != null && String(next) === String(cursor)) {
        cursorLoop = true;
        break;
      }
      if (cursors.has(String(next))) {
        cursorLoop = true;
        break;
      }
      cursors.add(String(next));
      cursor = next;
    }
  } catch (error) {
    return fail('READ_THREW_DURING_TRAVERSAL', {
      error: String(error?.message || error),
      pages,
      network_calls: 0,
      fake_client_only: true,
    });
  }

  const unique = ids.size;
  const missing = Math.max(0, corpus.length - unique);
  const coverage = corpus.length ? Math.round((unique / corpus.length) * 1000) / 10 : 0;
  const nextTokenInSource = /nextCursor|next_cursor|olderCursor|hasMore/.test(source);
  const hardCap100 = /Math\.min\([\s\S]{0,200}?,\s*100\s*\)/.test(source);

  const evidence = {
    read_function: readFunction,
    parameter_names: params,
    cursor_parameter_present: cursorParameterPresent,
    next_token_in_source: nextTokenInSource,
    hard_cap_100: hardCap100,
    pages,
    page_size_requested: PAGE_SIZE,
    page_sizes: pageSizes,
    expected_rows: corpus.length,
    reachable_rows: unique,
    unique_rows: unique,
    duplicates,
    missing,
    cursor_loop: cursorLoop,
    cursor_derived_from_last_row: cursorDerived,
    coverage_percent: coverage,
    error_code: errorCode(readError),
    network_calls: 0,
    fake_client_only: true,
  };

  if (cursorLoop) return fail('CURSOR_LOOP', evidence);
  if (duplicates > 0) return fail('CURSOR_REPEATS_ROWS', evidence);
  if (unique === 0) {
    return fail(readError ? 'READ_ERROR' : 'READ_RETURNED_ZERO_ROWS', evidence);
  }
  if (readError && unique < corpus.length) return fail('READ_ERROR', evidence);
  if (unique < corpus.length && pages === 1) return fail('NO_CONTINUATION_TOKEN', evidence);
  if (unique < corpus.length) return fail('ROWS_MISSING', evidence);
  if (unique > corpus.length) return fail('ROWS_OUTSIDE_CORPUS', evidence);
  return pass('PAGINATION_REACHES_FULL_CORPUS', evidence);
};

export const checkReplyWriteContract = async (source) => {
  const fake = createFakeSupabase({ messages: [], reactions: [] });
  const loaded = tryLoadModule(source, fake);
  if (!loaded.ok) {
    return fail('SOURCE_EXTRACTION_FAILED', { error: loaded.error, network_calls: 0, fake_client_only: true });
  }
  const module = loaded.module;
  const targetId = uuidForIndex(1);
  const input = {
    content: 'synthetic-write-probe',
    type: 'text',
    clientId: uuidForIndex(9),
    replyTo: {
      messageId: targetId,
      username: 'synthetic',
      content: 'synthetic-target',
    },
  };

  let validatePayload = null;
  let validateError = null;
  try {
    if (typeof module.validateMessagePayload === 'function') {
      validatePayload = module.validateMessagePayload(input);
    }
  } catch (error) {
    validateError = String(error?.message || error);
  }

  let sendResult = null;
  let sendError = null;
  try {
    if (typeof module.sendMessage === 'function') {
      sendResult = await module.sendMessage(ROOM, input);
    }
  } catch (error) {
    sendError = String(error?.message || error);
  }

  const inserts = fake.inserts.filter((entry) => entry.table === 'messages');
  const captured = inserts.length ? inserts[inserts.length - 1].payload : null;
  const insertObject = Array.isArray(captured) ? captured[0] : captured;
  const validateHasReplyToId = hasOwn(validatePayload, 'reply_to_id');
  const validateHasReplyTo = hasOwn(validatePayload, 'reply_to');
  const insertHasReplyToId = hasOwn(insertObject, 'reply_to_id');
  const insertHasReplyTo = hasOwn(insertObject, 'reply_to');
  const idMatches = insertHasReplyToId && String(insertObject.reply_to_id) === targetId;

  const evidence = {
    validate_function_present: typeof module.validateMessagePayload === 'function',
    send_function_present: typeof module.sendMessage === 'function',
    validate_payload_keys: validatePayload ? Object.keys(validatePayload).sort() : [],
    validate_reply_to_id: validateHasReplyToId,
    validate_reply_to: validateHasReplyTo,
    insert_payload_keys: insertObject ? Object.keys(insertObject).sort() : [],
    insert_reply_to_id: insertHasReplyToId,
    insert_reply_to: insertHasReplyTo,
    reply_to_id_matches_target: idMatches,
    validate_error: validateError,
    send_error: sendError || errorCode(sendResult && sendResult.error),
    insert_captured: Boolean(insertObject),
    remote_write: false,
    fake_client_only: true,
    network_calls: 0,
  };

  if (insertHasReplyTo) {
    return fail('WRITE_PAYLOAD_USES_REPLY_TO_COLUMN', evidence);
  }
  if (typeof module.sendMessage !== 'function') {
    return fail('WRITE_FUNCTION_MISSING', evidence);
  }
  if (!insertObject) {
    return fail('WRITE_INSERT_NOT_CAPTURED', evidence);
  }
  if (!insertHasReplyToId) {
    return fail('REPLY_TO_ID_MISSING', evidence);
  }
  if (!idMatches) {
    return fail('REPLY_TO_ID_VALUE_MISMATCH', evidence);
  }
  return pass('WRITE_CONTRACT_USES_REPLY_TO_ID', evidence);
};

export const checkReplyReadContract = async (source, options = {}) => {
  const corpus = options.corpus || makeSyntheticCorpus({ count: 40, replyCount: REPLIES_EXPECTED });
  const fake = createFakeSupabase({ messages: corpus, reactions: [] });
  const loaded = tryLoadModule(source, fake);
  if (!loaded.ok) {
    return fail('SOURCE_EXTRACTION_FAILED', { error: loaded.error, network_calls: 0, fake_client_only: true });
  }
  const module = loaded.module;
  if (typeof module.getRoomMessages !== 'function') {
    return fail('READ_FUNCTION_MISSING', { network_calls: 0, fake_client_only: true });
  }
  const params = parameterNames(source, 'getRoomMessages');

  const items = [];
  const seen = new Set();
  let cursor = null;
  let readError = null;
  try {
    for (let page = 0; page < 3; page += 1) {
      const result = await callReadPage(module.getRoomMessages, params, ROOM, PAGE_SIZE, cursor);
      const normalized = normalizeReadResult(result);
      if (normalized.error) readError = normalized.error;
      for (const item of normalized.items) {
        if (item && item.id && !seen.has(item.id)) {
          seen.add(item.id);
          items.push(item);
        }
      }
      const next = normalized.nextCursor;
      if (!next || normalized.items.length === 0) break;
      if (cursor != null && String(next) === String(cursor)) break;
      cursor = next;
    }
  } catch (error) {
    return fail('READ_THREW_DURING_REPLY_PROBE', {
      error: String(error?.message || error),
      network_calls: 0,
      fake_client_only: true,
    });
  }

  const byId = new Map(items.map((item) => [item.id, item]));
  const corpusById = new Map(corpus.map((row) => [row.id, row]));
  const replyRows = corpus.filter((row) => row.reply_to_id);
  let mapped = 0;
  let resolved = 0;
  let unresolvedContent = 0;
  let wrongId = 0;
  let targetMissing = 0;
  let notRead = 0;

  for (const row of replyRows) {
    const target = corpusById.get(row.reply_to_id);
    if (!target) targetMissing += 1;
    const message = byId.get(row.id);
    if (!message) {
      notRead += 1;
      continue;
    }
    const reply = message.replyTo ?? message.reply_to ?? null;
    if (!reply) continue;
    mapped += 1;
    const replyId = reply.messageId ?? reply.message_id ?? reply.id;
    if (String(replyId) !== String(row.reply_to_id)) {
      wrongId += 1;
      continue;
    }
    const content = typeof reply.content === 'string' ? reply.content : '';
    const targetContent = target && typeof target.content === 'string' ? target.content : '';
    if (targetContent && content && content.startsWith(targetContent.slice(0, Math.min(20, targetContent.length)))) {
      resolved += 1;
    } else {
      unresolvedContent += 1;
    }
  }

  const mapperBody = findFunctionBody(source, 'normalizeMessage');
  const mapperReadsReplyToId = /reply_to_id/.test(mapperBody);
  const uiSource = typeof options.uiSource === 'string' ? options.uiSource : '';
  const uiQuoteRenderer = uiSource
    ? /message\.replyTo/.test(uiSource) && /MessageQuote/.test(uiSource)
    : null;
  const renderable = `${resolved}/${replyRows.length}`;

  const evidence = {
    corpus_rows: corpus.length,
    reply_rows: replyRows.length,
    messages_read: items.length,
    mapped_reply_objects: mapped,
    resolved_targets: resolved,
    unresolved_targets: replyRows.length - resolved,
    unresolved_content: unresolvedContent,
    wrong_ids: wrongId,
    targets_missing: targetMissing,
    reply_rows_not_read: notRead,
    renderable,
    ui_quote_renderer: uiQuoteRenderer,
    mapper_reads_reply_to_id: mapperReadsReplyToId,
    error_code: errorCode(readError),
    network_calls: 0,
    fake_client_only: true,
    pii_in_evidence: false,
  };

  if (targetMissing > 0) return fail('REPLY_TARGET_MISSING', evidence);
  if (notRead > 0) return fail('REPLY_ROWS_NOT_READ', evidence);
  if (mapped === 0) {
    return fail(mapperReadsReplyToId ? 'REPLY_TO_OBJECT_MISSING' : 'MAPPER_IGNORES_REPLY_TO_ID', evidence);
  }
  if (wrongId > 0) return fail('REPLY_OBJECT_ID_MISMATCH', evidence);
  if (resolved < replyRows.length) return fail('REPLY_TARGET_NOT_RESOLVED', evidence);
  if (uiQuoteRenderer === false) return fail('QUOTE_RENDERER_MISSING', evidence);
  return pass('HISTORICAL_REPLIES_RENDERABLE_33_33', evidence);
};

// ── Verifier report ──────────────────────────────────────────────────────────

export const runAllChecks = async (sourceRoot = DEFAULT_SOURCE_ROOT) => {
  const bundle = loadSourceBundle(sourceRoot);
  const primary = bundle.files.chat_service;
  const uiSource = bundle.files.chat_messages ? bundle.files.chat_messages.content : '';
  const checks = {};

  if (!primary || !primary.content) {
    checks.REACTIONS_FAIL_SOFT = { gap: 'GAP-01', ...notRun('SOURCE_SERVICE_NOT_FOUND', {}) };
    checks.PAGINATION_AVAILABLE = { gap: 'GAP-02', ...notRun('SOURCE_SERVICE_NOT_FOUND', {}) };
    checks.REPLY_WRITE_CONTRACT = { gap: 'GAP-03', ...notRun('SOURCE_SERVICE_NOT_FOUND', {}) };
    checks.REPLY_READ_CONTRACT = { gap: 'GAP-04', ...notRun('SOURCE_SERVICE_NOT_FOUND', {}) };
  } else {
    const source = primary.content;
    const execute = async (key, gap, fn) => {
      try {
        const result = await fn();
        checks[key] = { gap, ...result };
      } catch (error) {
        checks[key] = {
          gap,
          ...fail('CHECK_CRASHED', { error: String(error?.message || error) }),
        };
      }
    };
    await execute('REACTIONS_FAIL_SOFT', 'GAP-01', () => checkReactionsFailSoft(source));
    await execute('PAGINATION_AVAILABLE', 'GAP-02', () => checkPaginationAvailable(source));
    await execute('REPLY_WRITE_CONTRACT', 'GAP-03', () => checkReplyWriteContract(source));
    await execute('REPLY_READ_CONTRACT', 'GAP-04', () => checkReplyReadContract(source, { uiSource }));
  }

  const after = loadSourceBundle(sourceRoot);
  const sourceUnchanged = JSON.stringify(snapshotHashes(bundle)) === JSON.stringify(snapshotHashes(after));
  const executed = Object.values(checks).filter((check) => check.executed).length;
  const passed = Object.values(checks).filter((check) => check.status === 'PASS').length;
  let productionRejected = false;
  try {
    assertRef(`https://${PRODUCTION_REF}.supabase.co`);
  } catch {
    productionRejected = true;
  }

  const inventory = {};
  for (const [key, file] of Object.entries(bundle.files)) {
    inventory[key] = { rel: file.rel, sha256: file.sha256, bytes: file.bytes };
  }

  return {
    gate: GATE,
    owner: 'CIAN / AGENTE 1',
    mode: 'READ_ONLY_LOCAL_VERIFIER_PREPARATION',
    generated_at: new Date().toISOString(),
    source_root_label: path.basename(bundle.root) || '.',
    source_inventory: inventory,
    source_missing: bundle.missing,
    checks,
    gaps_covered: `${executed}/4`,
    checks_passed: passed,
    checks_failed: executed - passed,
    verifier_ready: executed === 4,
    final_verdict: executed === 4
      ? 'PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER_READY'
      : 'PARTIAL / NAMED_VERIFIER_GAPS',
    network_calls: 0,
    qa_readonly: {
      implemented: true,
      executed: false,
      network_calls: 0,
      target_ref: QA_REF,
      production_ref: PRODUCTION_REF,
      production_rejected: productionRejected,
      methods_allowed: ['GET', 'HEAD'],
      batch_id: BATCH_ID,
    },
    flags: {
      qa_changed: false,
      production_contacted: false,
      production_changed: false,
      source_changed: !sourceUnchanged,
      source_hashes_stable: sourceUnchanged,
      sql_executed: false,
      deploy: false,
      push: false,
      network_calls_local: 0,
      remote_writes: 0,
      credentials_included: false,
      pii_in_evidence: false,
    },
  };
};

// ── QA read-only mode ────────────────────────────────────────────────────────

const qaPagePath = (offset, pageSize) => {
  const query = new URLSearchParams({
    select: 'id,created_at,reply_to_id,legacy_message_id,room_id,import_batch',
    import_batch: `eq.${BATCH_ID}`,
    deleted_at: 'is.null',
    order: 'created_at.asc,id.asc',
    limit: String(pageSize),
    offset: String(offset),
  });
  return `/rest/v1/messages?${query.toString()}`;
};

export const runQaReadOnly = async ({
  envFile = null,
  execute = false,
  pageSize = PAGE_SIZE,
  expectedRows = ROWS_EXPECTED,
  expectedReplies = REPLIES_EXPECTED,
} = {}) => {
  const safePageSize = Math.max(1, Math.min(Number(pageSize) || PAGE_SIZE, 1000));
  let productionRejected = false;
  try {
    assertRef(`https://${PRODUCTION_REF}.supabase.co`);
  } catch {
    productionRejected = true;
  }

  const plan = {
    gate: GATE,
    mode: execute ? 'QA_READ_ONLY_EXECUTE' : 'QA_READ_ONLY_PLAN',
    executed: false,
    target_ref: QA_REF,
    production_ref: PRODUCTION_REF,
    production_rejected: productionRejected,
    methods_allowed: ['GET', 'HEAD'],
    batch_id: BATCH_ID,
    room: ROOM,
    page_size: safePageSize,
    select_fields: ['id', 'created_at', 'reply_to_id', 'legacy_message_id', 'room_id', 'import_batch'],
    filters: {
      import_batch: `eq.${BATCH_ID}`,
      deleted_at: 'is.null',
      order: 'created_at.asc,id.asc',
    },
    expected: {
      principal500_rows: expectedRows,
      reachable_rows: expectedRows,
      unique_rows: expectedRows,
      duplicates: 0,
      missing: 0,
      cursor_loop: false,
      replies: expectedReplies,
      reply_targets_resolved: expectedReplies,
      reply_targets_outside_batch: 0,
      self_replies: 0,
    },
    certification_assertions: [
      'PRINCIPAL500_ROWS = 500',
      'REACHABLE_ROWS = 500',
      'UNIQUE_ROWS = 500',
      'DUPLICATES = 0',
      'MISSING = 0',
      'CURSOR_LOOP = NO',
      'REPLY_TARGETS_RESOLVED = 33/33',
      'SELF_REPLIES = 0',
      'NO_CONTENT_OR_PII_SELECTED = YES',
      'PRODUCTION_REJECTED = YES',
      'METHODS_GET_HEAD_ONLY = YES',
    ],
    network_calls: 0,
    qa_contacted: false,
    production_contacted: false,
    note: 'No network is performed unless --execute is supplied. The mode rejects Production and any non-QA ref before the first request.',
  };

  if (!execute) return plan;

  const resolvedEnvFile = envFile || path.join(DEFAULT_SOURCE_ROOT, '.env.qa-temp.local');
  if (!fs.existsSync(resolvedEnvFile)) throw new Error('ENV_FILE_NOT_FOUND');
  const env = loadEnvFile(resolvedEnvFile);
  const url = env.VITE_SUPABASE_URL || env.QA_SUPABASE_URL;
  assertRef(url);
  const apiKey = env.SUPABASE_SERVICE_ROLE_KEY || env.QA_SERVICE_ROLE_KEY;
  if (!apiKey) throw new Error('SERVICE_ROLE_KEY_NOT_FOUND');

  const transport = new ReadOnlyTransport(url, apiKey);
  const started = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const batchTotal = (await transport.count(
    `/rest/v1/messages?select=id&import_batch=eq.${BATCH_ID}&limit=1`
  )).count;
  const visibleTotal = (await transport.count(
    `/rest/v1/messages?select=id&import_batch=eq.${BATCH_ID}&deleted_at=is.null&limit=1`
  )).count;

  const ids = new Set();
  const rows = [];
  const pageSignatures = new Set();
  const pageSizes = [];
  let duplicates = 0;
  let cursorLoop = false;
  let offset = 0;
  let pages = 0;
  const maxPages = Math.max(10, Math.ceil(expectedRows / safePageSize) + 10);

  while (pages < maxPages) {
    const result = await transport.getJson(qaPagePath(offset, safePageSize));
    const data = Array.isArray(result.body) ? result.body : [];
    pages += 1;
    pageSizes.push(data.length);
    if (data.length === 0) break;
    const signature = sha256(data.map((row) => String(row.id)).join('|'));
    if (pageSignatures.has(signature)) {
      cursorLoop = true;
      break;
    }
    pageSignatures.add(signature);
    for (const row of data) {
      const id = row && row.id;
      if (!id) continue;
      if (ids.has(id)) duplicates += 1;
      else ids.add(id);
      rows.push({
        id,
        created_at: row.created_at || null,
        reply_to_id: row.reply_to_id || null,
        legacy_message_id: row.legacy_message_id || null,
      });
    }
    offset += data.length;
    if (data.length < safePageSize) break;
    if (rows.length > expectedRows + safePageSize) break;
  }

  const replyRows = rows.filter((row) => row.reply_to_id);
  const replyTargetIds = [...new Set(replyRows.map((row) => row.reply_to_id))];
  const replyTargetsResolved = replyTargetIds.filter((id) => ids.has(id)).length;
  const replyTargetsOutsideBatch = replyTargetIds.length - replyTargetsResolved;
  const selfReplies = replyRows.filter((row) => row.reply_to_id === row.id).length;
  const unique = ids.size;
  const missing = visibleTotal != null
    ? Math.max(0, visibleTotal - unique)
    : Math.max(0, expectedRows - unique);
  const fingerprint = sha256([...ids].sort().join('|'));
  const elapsedMs = Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - started) * 100) / 100;

  const assertions = {
    principal500_rows: batchTotal === expectedRows,
    reachable_rows: unique === expectedRows,
    unique_rows: unique === expectedRows,
    duplicates_zero: duplicates === 0,
    missing_zero: missing === 0,
    cursor_loop_no: cursorLoop === false,
    replies_33: replyRows.length === expectedReplies,
    reply_targets_resolved_33: replyTargetsResolved === expectedReplies,
    reply_targets_outside_batch_zero: replyTargetsOutsideBatch === 0,
    self_replies_zero: selfReplies === 0,
  };
  const certified = Object.values(assertions).every(Boolean);

  return {
    ...plan,
    mode: 'QA_READ_ONLY_EXECUTE',
    executed: true,
    qa_contacted: true,
    principal500_rows: batchTotal,
    visible_batch_rows: visibleTotal,
    reachable_rows: unique,
    unique_rows: unique,
    rows_seen: rows.length,
    duplicates,
    missing,
    cursor_loop: cursorLoop,
    pages,
    page_sizes: pageSizes,
    coverage_percent: expectedRows ? Math.round((unique / expectedRows) * 1000) / 10 : null,
    replies: replyRows.length,
    reply_targets_resolved: replyTargetsResolved,
    reply_targets_outside_batch: replyTargetsOutsideBatch,
    self_replies: selfReplies,
    fingerprint,
    elapsed_ms: elapsedMs,
    assertions,
    certified,
    verdict: certified
      ? 'PRINCIPAL500_APPLICATION_CONSUMPTION_DATA_CERTIFIED'
      : 'PARTIAL / NAMED_READONLY_GAPS',
    network_calls: transport.calls,
    network: {
      get_calls: transport.methods.GET,
      head_calls: transport.methods.HEAD,
      total_calls: transport.calls,
      writes_attempted: transport.writesAttempted,
      writes_performed: 0,
    },
    production_contacted: false,
    production_changed: false,
    qa_changed: false,
    content_selected: false,
    pii_in_evidence: false,
  };
};

// ── CLI ──────────────────────────────────────────────────────────────────────

export const formatSummary = (report) => {
  const line = (key) => {
    const check = report.checks[key];
    if (!check) return 'NOT_RUN';
    return `${check.status} (${check.code})`;
  };
  return [
    `GATE = ${report.gate}`,
    '',
    `GAPS_COVERED = ${report.gaps_covered}`,
    '',
    `REACTIONS_FAIL_SOFT_CHECK = ${line('REACTIONS_FAIL_SOFT')}`,
    `PAGINATION_CHECK = ${line('PAGINATION_AVAILABLE')}`,
    `REPLY_WRITE_CHECK = ${line('REPLY_WRITE_CONTRACT')}`,
    `REPLY_READ_CHECK = ${line('REPLY_READ_CONTRACT')}`,
    '',
    `NETWORK_CALLS_LOCAL = ${report.network_calls}`,
    `QA_CHANGED = ${report.flags.qa_changed ? 'YES' : 'NO'}`,
    `PRODUCTION_CONTACTED = ${report.flags.production_contacted ? 'YES' : 'NO'}`,
    `PRODUCTION_CHANGED = ${report.flags.production_changed ? 'YES' : 'NO'}`,
    `SOURCE_CHANGED = ${report.flags.source_changed ? 'YES' : 'NO'}`,
    '',
    `FINAL_VERDICT = ${report.final_verdict}`,
  ].join('\n');
};

const parseArgs = (argv) => {
  const args = {
    sourceRoot: null,
    out: null,
    summary: false,
    qaReadonly: false,
    execute: false,
    envFile: null,
    pageSize: PAGE_SIZE,
    expectedRows: ROWS_EXPECTED,
    expectedReplies: REPLIES_EXPECTED,
    expectCertified: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === '--source-root' && next) {
      args.sourceRoot = next;
      i += 1;
    } else if (arg.startsWith('--source-root=')) {
      args.sourceRoot = arg.slice('--source-root='.length);
    } else if (arg === '--out' && next) {
      args.out = next;
      i += 1;
    } else if (arg.startsWith('--out=')) {
      args.out = arg.slice('--out='.length);
    } else if (arg === '--summary') {
      args.summary = true;
    } else if (arg === '--qa-readonly') {
      args.qaReadonly = true;
    } else if (arg === '--execute') {
      args.execute = true;
    } else if (arg === '--env-file' && next) {
      args.envFile = next;
      i += 1;
    } else if (arg.startsWith('--env-file=')) {
      args.envFile = arg.slice('--env-file='.length);
    } else if (arg === '--page-size' && next) {
      args.pageSize = Number(next);
      i += 1;
    } else if (arg.startsWith('--page-size=')) {
      args.pageSize = Number(arg.slice('--page-size='.length));
    } else if (arg === '--expected-rows' && next) {
      args.expectedRows = Number(next);
      i += 1;
    } else if (arg.startsWith('--expected-rows=')) {
      args.expectedRows = Number(arg.slice('--expected-rows='.length));
    } else if (arg === '--expected-replies' && next) {
      args.expectedReplies = Number(next);
      i += 1;
    } else if (arg.startsWith('--expected-replies=')) {
      args.expectedReplies = Number(arg.slice('--expected-replies='.length));
    } else if (arg === '--expect-certified') {
      args.expectCertified = true;
    } else if (arg === '--help' || arg === '-h') {
      args.help = true;
    }
  }
  return args;
};

const printHelp = () => {
  console.log([
    'PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs',
    '',
    'Local read-only verifier preparation:',
    '  node PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs [--source-root <dir>] [--summary] [--out <file>]',
    '',
    'QA read-only mode (no network unless --execute):',
    '  node PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs --qa-readonly',
    '  node PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs --qa-readonly --execute --env-file <file> [--expect-certified]',
    '',
    `QA target: ${QA_REF}`,
    `Production (rejected): ${PRODUCTION_REF}`,
    `Batch: ${BATCH_ID}`,
  ].join('\n'));
};

const main = async () => {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }
  if (args.qaReadonly) {
    const qa = await runQaReadOnly({
      envFile: args.envFile,
      execute: args.execute,
      pageSize: args.pageSize,
      expectedRows: args.expectedRows,
      expectedReplies: args.expectedReplies,
    });
    console.log(JSON.stringify(qa, null, 2));
    if (args.expectCertified && qa.executed && !qa.certified) process.exitCode = 1;
    return;
  }
  const report = await runAllChecks(args.sourceRoot || DEFAULT_SOURCE_ROOT);
  if (args.out) fs.writeFileSync(args.out, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  if (args.summary) console.log(formatSummary(report));
  else console.log(JSON.stringify(report, null, 2));
  if (!report.verifier_ready) process.exitCode = 1;
};

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  main().catch((error) => {
    console.error(`VERIFIER_FAILED: ${String(error?.message || error)}`);
    process.exitCode = 1;
  });
}
