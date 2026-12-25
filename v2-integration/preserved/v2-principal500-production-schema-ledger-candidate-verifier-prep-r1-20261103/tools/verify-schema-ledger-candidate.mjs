#!/usr/bin/env node
/**
 * CHACTIVO V2 · CIAN / AGENTE 1
 * Gate: V2_PRINCIPAL500_PRODUCTION_SCHEMA_LEDGER_CANDIDATE_VERIFIER_PREP_R1
 *
 * Independent verifier for the schema + import_ledger candidate that MORADO
 * will deliver. Two OFFLINE modes, no network, no SQL execution:
 *
 *   1. --candidate <file.sql>
 *      Static inspection of the candidate text. It never connects anywhere and
 *      never executes the SQL. It checks required DDL elements, destructive
 *      statements, scope and declaration markers.
 *
 *   2. --catalog <snapshot.json>
 *      Offline validation of a read-only Production catalog snapshot captured
 *      by a separate authorized gate. This tool only reads the JSON.
 *
 *   3. --self-test
 *      Inline synthetic fixtures. They are not migration candidates and are
 *      never written to disk.
 *
 * Exit code: 0 = PASS, 1 = FAIL, 2 = usage/input error.
 *
 * No dependencies. No fetch. No child process. No file writes.
 */

import fs from 'node:fs';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

const TOOL = 'V2_PRINCIPAL500_SCHEMA_LEDGER_CANDIDATE_VERIFIER_R1';
const PROD_REF = 'uvggszuvxdrdbaaedqyr';
const QA_REF = 'lbabocnkvdxjuddbaaarn';

const MESSAGES_TYPES = Object.freeze({
  id: 'uuid',
  room_id: 'text',
  content: 'text',
  message_type: 'text',
  created_at: 'timestamptz',
  author_id: 'uuid',
  historical_author: 'jsonb',
  legacy_source: 'text',
  legacy_message_id: 'text',
  import_batch: 'text',
  imported_at: 'timestamptz',
  reply_to_id: 'uuid',
  client_id: 'text',
  edited_at: 'timestamptz',
});

const ADDED_COLUMNS = Object.freeze({
  historical_author: 'jsonb',
  legacy_source: 'text',
  legacy_message_id: 'text',
  import_batch: 'text',
  imported_at: 'timestamptz',
});

const LEDGER_COLUMNS = Object.freeze({
  id: { type: 'bigint', notNull: true, identity: true },
  source_system: { type: 'text', notNull: true },
  source_project: { type: 'text', notNull: false },
  entity_type: { type: 'text', notNull: true },
  legacy_id: { type: 'text', notNull: true },
  target_table: { type: 'text', notNull: true },
  target_id: { type: 'uuid', notNull: false },
  payload_hash: { type: 'text', notNull: true },
  import_batch: { type: 'text', notNull: true },
  status: { type: 'text', notNull: true, default: "'imported'" },
  imported_at: { type: 'timestamptz', notNull: true, default: 'now()' },
});

const LEDGER_UNIQUE = ['source_system', 'entity_type', 'legacy_id'];
const LEDGER_STATUS_VALUES = ['imported', 'skipped', 'quarantined', 'failed'];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function normalizeType(value) {
  const t = String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (t === 'timestamp with time zone') return 'timestamptz';
  if (t === 'timestamp without time zone') return 'timestamp';
  if (t === 'int8') return 'bigint';
  if (t === 'int4') return 'integer';
  if (t === 'bool') return 'boolean';
  return t;
}

function stripSqlComments(text) {
  return String(text)
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/--[^\n]*/g, ' ');
}

function splitTopLevel(text, separator = ',') {
  const parts = [];
  let depth = 0;
  let quote = false;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === "'") {
      if (quote && text[i + 1] === "'") { i += 1; continue; }
      quote = !quote;
      continue;
    }
    if (quote) continue;
    if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    else if (ch === separator && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

function extractTableBody(sql, table) {
  const re = new RegExp(
    `create\\s+table\\s+(?:if\\s+not\\s+exists\\s+)?(?:public\\.)?"?${table}"?\\b`,
    'i',
  );
  const match = re.exec(sql);
  if (!match) return null;
  const open = sql.indexOf('(', match.index);
  if (open === -1) return null;
  let depth = 0;
  let quote = false;
  for (let i = open; i < sql.length; i += 1) {
    const ch = sql[i];
    if (ch === "'") {
      if (quote && sql[i + 1] === "'") { i += 1; continue; }
      quote = !quote;
      continue;
    }
    if (quote) continue;
    if (ch === '(') depth += 1;
    else if (ch === ')') {
      depth -= 1;
      if (depth === 0) return sql.slice(open + 1, i);
    }
  }
  return null;
}

function parseColumns(body) {
  const cols = {};
  const constraints = [];
  for (const part of splitTopLevel(body)) {
    if (/^(constraint|primary\s+key|unique|check|foreign\s+key)\b/i.test(part)) {
      constraints.push(part);
      continue;
    }
    const match = part.match(/^"?([a-z_][a-z0-9_]*)"?\s+([\s\S]+)$/i);
    if (!match) continue;
    const name = match[1].toLowerCase();
    const rest = match[2].trim();
    const typeMatch = rest.match(
      /^([a-z0-9_]+(?:\s+[a-z0-9_]+)*?)(?=\s+(?:not\s+null|null|default|check|references|primary\s+key|unique|generated|collate)\b|$)/i,
    );
    cols[name] = {
      name,
      type: normalizeType(typeMatch ? typeMatch[1] : rest),
      raw: part,
      rest,
      notNull: /\bnot\s+null\b/i.test(rest),
      default: (rest.match(/\bdefault\s+([^,]+?)(?=\s+(?:not\s+null|check|references|unique|primary)\b|$)/i) || [])[1]?.trim() || null,
    };
  }
  return { cols, constraints };
}

function sameSet(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b)) return false;
  if (a.length !== b.length) return false;
  const left = [...a].map((x) => String(x).trim().toLowerCase()).sort();
  const right = [...b].map((x) => String(x).trim().toLowerCase()).sort();
  return left.every((x, i) => x === right[i]);
}

function tableName(value) {
  const cleaned = String(value || '').replace(/["']/g, '').toLowerCase();
  const parts = cleaned.split('.');
  return parts[parts.length - 1];
}

function collector() {
  const checks = [];
  return {
    add(id, ok, detail) {
      checks.push({ id, status: ok ? 'PASS' : 'FAIL', detail });
    },
    result(mode) {
      const failed = checks.filter((c) => c.status === 'FAIL');
      return {
        tool: TOOL,
        mode,
        verdict: failed.length === 0 ? 'PASS' : 'FAIL',
        hard_stop: failed.length > 0,
        checks_total: checks.length,
        checks_failed: failed.length,
        failed_ids: failed.map((c) => c.id),
        checks,
      };
    },
  };
}

// ---------------------------------------------------------------------------
// Mode 1: static candidate inspection
// ---------------------------------------------------------------------------

export function inspectCandidate(raw) {
  const sql = stripSqlComments(raw);
  const r = collector();
  const markers = new Set(
    [...String(raw).matchAll(/CATALOG_CONFIRMED\s*:\s*([a-z0-9_]+)/gi)].map((m) => m[1].toLowerCase()),
  );

  // Target declaration / no QA ref.
  const hasProd = String(raw).includes(PROD_REF);
  const hasQa = String(raw).includes(QA_REF);
  r.add(
    'TARGET-01',
    hasProd && !hasQa,
    hasQa ? 'QA project ref present in candidate' : hasProd ? 'production ref declared' : 'production ref not declared in candidate header',
  );

  // Five new message columns.
  const added = {};
  const addRe = /\badd\s+column\s+(?:if\s+not\s+exists\s+)?"?([a-z_][a-z0-9_]*)"?\s+([a-z0-9_]+(?:\s+[a-z0-9_]+)*?)(?=\s+(?:not\s+null|null|default|check|references|primary|unique|generated|collate)\b|[,;)]|$)/gi;
  for (const m of sql.matchAll(addRe)) {
    added[m[1].toLowerCase()] = normalizeType(m[2]);
  }
  let ord = 0;
  for (const [name, expected] of Object.entries(ADDED_COLUMNS)) {
    ord += 1;
    const type = added[name];
    r.add(
      `MSG-0${ord}`,
      type === expected,
      type ? `messages.${name} type=${type}` : `messages.${name} not added`,
    );
  }

  // author_id nullability.
  const authorDrop = /\balter\s+column\s+author_id\s+drop\s+not\s+null\b/i.test(sql);
  const authorSet = /\balter\s+column\s+author_id\s+set\s+not\s+null\b/i.test(sql);
  r.add(
    'MSG-06',
    (authorDrop || markers.has('author_id_nullable')) && !authorSet,
    authorSet ? 'author_id is forced NOT NULL' : authorDrop ? 'author_id drop not null present' : markers.has('author_id_nullable') ? 'author_id nullable declared CATALOG_CONFIRMED' : 'author_id nullability not addressed',
  );

  // username compatibility / M02 trigger.
  const usernameDrop = /\balter\s+column\s+username\s+drop\s+not\s+null\b/i.test(sql);
  const usernameDefault = /\balter\s+column\s+username\s+set\s+default\s+[^;]+/i.test(sql);
  const m02Raise = /M02_USERNAME_UNAVAILABLE/i.test(sql);
  const m02Trigger = /create\s+trigger\s+(?:if\s+not\s+exists\s+)?m02_messages_fill_username\b/i.test(sql);
  r.add(
    'MSG-07',
    (usernameDrop || usernameDefault || markers.has('username_compatible')) && !m02Raise && !m02Trigger,
    m02Raise
      ? 'M02_USERNAME_UNAVAILABLE present in executable DDL'
      : m02Trigger
        ? 'M02 username trigger is created'
        : usernameDrop || usernameDefault
          ? 'username made historical-compatible'
          : markers.has('username_compatible')
            ? 'username compatibility declared CATALOG_CONFIRMED'
            : 'username compatibility not addressed',
  );

  // Legacy identity unique index.
  const legacyIndexes = [];
  for (const m of sql.matchAll(
    /create\s+unique\s+index\s+(?:if\s+not\s+exists\s+)?"?([a-z0-9_]+)"?\s+on\s+(?:public\.)?messages\s*\(([^)]*)\)([^;]*)/gi,
  )) {
    legacyIndexes.push({
      name: m[1],
      columns: m[2].split(',').map((s) => s.trim().toLowerCase()),
      tail: m[3],
    });
  }
  const legacyIndex = legacyIndexes.find((i) => sameSet(i.columns, ['legacy_source', 'legacy_message_id']));
  const legacyPredicate = legacyIndex
    && /legacy_source\s+is\s+not\s+null/i.test(legacyIndex.tail)
    && /legacy_message_id\s+is\s+not\s+null/i.test(legacyIndex.tail);
  r.add(
    'MSG-08',
    Boolean(legacyIndex && legacyPredicate) || markers.has('legacy_identity_index'),
    legacyIndex
      ? legacyPredicate
        ? `${legacyIndex.name} unique (legacy_source, legacy_message_id) with partial predicate`
        : `${legacyIndex.name} missing the partial NOT NULL predicate`
      : markers.has('legacy_identity_index')
        ? 'legacy identity index declared CATALOG_CONFIRMED'
        : 'legacy identity unique index not created',
  );

  // reply_to_id FK.
  const replyFk = /foreign\s+key\s*\(\s*reply_to_id\s*\)\s*references\s+(?:public\.)?messages\s*\(\s*id\s*\)/i.test(sql)
    || /\breply_to_id\b[^;]*\breferences\s+(?:public\.)?messages\s*\(\s*id\s*\)/i.test(sql);
  r.add(
    'MSG-09',
    replyFk || markers.has('reply_to_id_fk'),
    replyFk ? 'reply_to_id FK declared' : markers.has('reply_to_id_fk') ? 'reply_to_id FK declared CATALOG_CONFIRMED' : 'reply_to_id FK not addressed',
  );

  // same-room reply trigger.
  const triggerNames = [
    ...sql.matchAll(/create\s+trigger\s+(?:if\s+not\s+exists\s+)?"?([a-z0-9_]+)"?[\s\S]*?\bon\s+(?:public\.)?messages\b/gi),
  ].map((m) => m[1].toLowerCase());
  const roomTrigger = triggerNames.some((name) => /reply|room/.test(name));
  r.add(
    'MSG-10',
    roomTrigger || markers.has('same_room_reply_trigger'),
    roomTrigger ? 'same-room reply trigger created' : markers.has('same_room_reply_trigger') ? 'same-room reply trigger declared CATALOG_CONFIRMED' : 'same-room reply trigger not addressed',
  );

  // Forbidden is_historical.
  const forbiddenHistorical = /\badd\s+column\s+(?:if\s+not\s+exists\s+)?"?is_historical"?/i.test(sql);
  r.add('MSG-11', !forbiddenHistorical, forbiddenHistorical ? 'is_historical is added to messages' : 'is_historical not added');

  // Destructive statements.
  const destructive = [];
  if (/\bdrop\s+table\b/i.test(sql)) destructive.push('drop table');
  if (/\bdrop\s+column\b/i.test(sql)) destructive.push('drop column');
  if (/\btruncate\b/i.test(sql)) destructive.push('truncate');
  if (/\bdelete\s+from\b/i.test(sql)) destructive.push('delete');
  if (/\bdrop\s+schema\b/i.test(sql)) destructive.push('drop schema');
  if (/\bset\s+not\s+null\b/i.test(sql)) destructive.push('set not null');
  if (/\bdrop\s+constraint\b/i.test(sql)) destructive.push('drop constraint');
  if (/\bdrop\s+policy\b/i.test(sql)) destructive.push('drop policy');
  if (/\bdrop\s+role\b/i.test(sql)) destructive.push('drop role');
  if (/\balter\s+table\s+\S+\s+rename\b/i.test(sql)) destructive.push('rename');
  for (const m of sql.matchAll(/\bdrop\s+index\s+(?:if\s+exists\s+)?([a-z0-9_."]+)/gi)) {
    if (!/messages_legacy_identity_uidx/i.test(m[1])) destructive.push(`drop index ${m[1]}`);
  }
  for (const m of sql.matchAll(/\bdrop\s+trigger\s+(?:if\s+exists\s+)?([a-z0-9_."]+)/gi)) {
    if (!/m02_messages_fill_username/i.test(m[1])) destructive.push(`drop trigger ${m[1]}`);
  }
  for (const m of sql.matchAll(/\bdrop\s+function\s+(?:if\s+exists\s+)?([a-z0-9_."]+)/gi)) {
    if (!/m02/i.test(m[1])) destructive.push(`drop function ${m[1]}`);
  }
  r.add('MSG-12', destructive.length === 0, destructive.length ? destructive.join('; ') : 'no destructive messages statement');

  // Table scope.
  const targets = new Set();
  const addTarget = (value) => {
    const name = tableName(value);
    if (name) targets.add(name);
  };
  for (const m of sql.matchAll(/\balter\s+table\s+(?:if\s+exists\s+)?([a-z0-9_."]+)/gi)) addTarget(m[1]);
  for (const m of sql.matchAll(/\bcreate\s+table\s+(?:if\s+not\s+exists\s+)?([a-z0-9_."]+)/gi)) addTarget(m[1]);
  for (const m of sql.matchAll(/\bcreate\s+(?:unique\s+)?index\s+(?:if\s+not\s+exists\s+)?[a-z0-9_."]+\s+on\s+([a-z0-9_."]+)/gi)) addTarget(m[1]);
  for (const m of sql.matchAll(/\b(?:grant|revoke)\b[^;]*?\bon\s+(?:table\s+)?([a-z0-9_."]+)/gi)) {
    if (!/^(function|schema|sequence)$/i.test(tableName(m[1]))) addTarget(m[1]);
  }
  for (const m of sql.matchAll(/\bcreate\s+trigger\s+(?:if\s+not\s+exists\s+)?[a-z0-9_."]+[\s\S]*?\bon\s+([a-z0-9_."]+)/gi)) addTarget(m[1]);
  for (const m of sql.matchAll(/\bcreate\s+policy\s+[a-z0-9_."]+\s+on\s+([a-z0-9_."]+)/gi)) addTarget(m[1]);
  for (const m of sql.matchAll(/\binsert\s+into\s+([a-z0-9_."]+)/gi)) addTarget(m[1]);
  for (const m of sql.matchAll(/\bupdate\s+([a-z0-9_."]+)\s+set\b/gi)) addTarget(m[1]);
  for (const m of sql.matchAll(/\bdelete\s+from\s+([a-z0-9_."]+)/gi)) addTarget(m[1]);
  for (const m of sql.matchAll(/\bdrop\s+table\s+(?:if\s+exists\s+)?([a-z0-9_."]+)/gi)) addTarget(m[1]);

  const allowedTargets = new Set(['messages', 'import_ledger']);
  const outOfScope = [...targets].filter((t) => !allowedTargets.has(t));
  r.add('SCOPE-01', outOfScope.length === 0, outOfScope.length ? `out-of-scope tables: ${outOfScope.join(', ')}` : [...targets].join(', ') || 'no table DDL');

  // Forbidden domains / dependencies.
  const forbiddenDomains = [];
  if (/\bopin_posts\b|\bopin_comments\b/i.test(sql)) forbiddenDomains.push('OPIN');
  if (/\bauth\.users\b|\bprofiles\b/i.test(sql)) forbiddenDomains.push('profiles/auth');
  if (/\bmessage_reactions\b|\bprivate_messages\b|\bconversations\b/i.test(sql)) forbiddenDomains.push('other chat domain');
  if (/\b(?:insert\s+into|update|delete\s+from|alter\s+table)\s+(?:public\.)?rooms\b/i.test(sql)) forbiddenDomains.push('rooms mutation');
  r.add('SCOPE-02', forbiddenDomains.length === 0, forbiddenDomains.length ? forbiddenDomains.join('; ') : 'no OPIN/auth/rooms/reactions dependency');

  // No DML at all in the candidate (DDL only).
  const dml = [];
  for (const m of sql.matchAll(/\binsert\s+into\s+([a-z0-9_."]+)/gi)) dml.push(`insert ${m[1]}`);
  for (const m of sql.matchAll(/\bupdate\s+([a-z0-9_."]+)\s+set\b/gi)) dml.push(`update ${m[1]}`);
  for (const m of sql.matchAll(/\bdelete\s+from\s+([a-z0-9_."]+)/gi)) dml.push(`delete ${m[1]}`);
  r.add('SCOPE-03', dml.length === 0, dml.length ? dml.join('; ') : 'no DML');

  // Only reply/room helper functions.
  const functions = [
    ...sql.matchAll(/create\s+(?:or\s+replace\s+)?function\s+([a-z0-9_."]+)/gi),
  ].map((m) => tableName(m[1]));
  const badFunctions = functions.filter((name) => !/reply|room|m02/.test(name));
  r.add('SCOPE-04', badFunctions.length === 0, badFunctions.length ? `unexpected functions: ${badFunctions.join(', ')}` : functions.length ? functions.join(', ') : 'no function creation');

  // import_ledger.
  const body = extractTableBody(sql, 'import_ledger');
  r.add('LED-01', Boolean(body), body ? 'create table import_ledger present' : 'import_ledger not created');
  if (body) {
    const { cols, constraints } = parseColumns(body);
    const missing = Object.keys(LEDGER_COLUMNS).filter((name) => !cols[name]);
    const extra = Object.keys(cols).filter((name) => !LEDGER_COLUMNS[name]);
    r.add('LED-02', missing.length === 0 && extra.length === 0, missing.length ? `missing: ${missing.join(', ')}` : extra.length ? `invented: ${extra.join(', ')}` : '11-column contract');

    const typeErrors = [];
    for (const [name, spec] of Object.entries(LEDGER_COLUMNS)) {
      const col = cols[name];
      if (col && col.type !== spec.type) typeErrors.push(`${name}:${col.type}!=${spec.type}`);
      if (col && spec.notNull && !col.notNull && !/primary\s+key/i.test(col.raw)) typeErrors.push(`${name}:nullable`);
    }
    r.add('LED-03', typeErrors.length === 0, typeErrors.length ? typeErrors.join('; ') : 'types/nullability match');

    const idRaw = cols.id?.raw || '';
    const idIdentity = /generated\s+(?:always|by\s+default)\s+as\s+identity/i.test(idRaw);
    const idPk = /primary\s+key/i.test(idRaw) || /primary\s+key\s*\(\s*id\s*\)/i.test(body);
    r.add('LED-04', idIdentity && idPk, `identity=${idIdentity} primary_key=${idPk}`);

    const uniqueSets = [...body.matchAll(/unique\s*\(([^)]*)\)/gi)].map((m) =>
      m[1].split(',').map((s) => s.trim().toLowerCase()),
    );
    r.add('LED-05', uniqueSets.some((s) => sameSet(s, LEDGER_UNIQUE)), uniqueSets.length ? uniqueSets.map((s) => `(${s.join(',')})`).join(' ') : 'no unique');

    const hashCheck = /check\s*\([^)]*payload_hash[^)]*\[0-9a-f\]\{64\}[^)]*\)/is.test(body);
    const statusCheck = new RegExp(
      `check\\s*\\([^)]*status[^)]*${LEDGER_STATUS_VALUES.map((v) => `'${v}'`).join('[^)]*')}[^)]*\\)`,
      'is',
    ).test(body);
    r.add('LED-06', hashCheck, hashCheck ? 'payload_hash 64-hex check present' : 'payload_hash check missing');
    r.add('LED-07', statusCheck, statusCheck ? 'status value check present' : 'status value check missing');

    const statusDefault = cols.status && /'imported'/.test(cols.status.raw);
    const importedDefault = cols.imported_at && /default\s+now\s*\(\s*\)/i.test(cols.imported_at.raw);
    r.add('LED-08', Boolean(statusDefault && importedDefault), `status_default=${Boolean(statusDefault)} imported_at_default=${Boolean(importedDefault)}`);
  } else {
    for (const id of ['LED-02', 'LED-03', 'LED-04', 'LED-05', 'LED-06', 'LED-07', 'LED-08']) {
      r.add(id, false, 'skipped: import_ledger missing');
    }
  }

  const ledgerRls = /alter\s+table\s+(?:public\.)?import_ledger\s+enable\s+row\s+level\s+security/i.test(sql);
  r.add('LED-09', ledgerRls, ledgerRls ? 'RLS enabled' : 'RLS not enabled');

  const revokeLines = [...sql.matchAll(/revoke\b[^;]*?\bon\s+(?:table\s+)?(?:public\.)?import_ledger\s+from\s+([^;]+)/gi)].map((m) => m[1].toLowerCase());
  const revokeOk = revokeLines.some((line) => /public/.test(line) && /anon/.test(line) && /authenticated/.test(line));
  r.add('LED-10', revokeOk, revokeOk ? 'revoked from public/anon/authenticated' : 'revoke incomplete');

  const grantLines = [...sql.matchAll(/grant\b[^;]*?\bon\s+(?:table\s+)?(?:public\.)?import_ledger\s+to\s+([^;]+)/gi)].map((m) => m[1].toLowerCase());
  const grantOk = grantLines.some((line) => /service_role/.test(line));
  r.add('LED-11', grantOk, grantOk ? 'granted to service_role' : 'service_role grant missing');

  const notifyOk = /notify\s+pgrst\s*,\s*'reload\s+schema'/i.test(sql);
  r.add('LED-12', notifyOk, notifyOk ? 'PostgREST schema reload declared' : 'notify pgrst missing');

  return r.result('static');
}

// ---------------------------------------------------------------------------
// Mode 2: offline catalog snapshot
// ---------------------------------------------------------------------------

function entries(object) {
  return Object.entries(object || {}).map(([name, value]) => ({
    name: name.toLowerCase(),
    type: normalizeType(value?.type),
    nullable: value?.nullable !== false,
    default: value?.default ?? null,
    identity: value?.identity === true,
  }));
}

function constraintText(list) {
  return (list || [])
    .map((c) => `${c.type || ''} ${c.definition || ''} ${(c.columns || []).join(',')}`)
    .join(' | ');
}

export function inspectCatalog(snapshot) {
  const r = collector();
  const messages = snapshot?.messages || {};
  const ledger = snapshot?.ledger || {};

  r.add('CAT-01', snapshot?.target_ref === PROD_REF, snapshot?.target_ref === PROD_REF ? 'production ref' : `bad target ${snapshot?.target_ref}`);
  const capturedOk = snapshot?.capture_mode === 'READ_ONLY' && Number.isFinite(Date.parse(snapshot?.captured_at));
  r.add('CAT-02', capturedOk, capturedOk ? 'read-only capture with timestamp' : 'capture_mode/captured_at invalid');

  const msgCols = entries(messages.columns);
  const msgByName = Object.fromEntries(msgCols.map((c) => [c.name, c]));
  const missing = Object.keys(MESSAGES_TYPES).filter((name) => !msgByName[name]);
  const typeErrors = Object.entries(MESSAGES_TYPES)
    .filter(([name, type]) => msgByName[name] && msgByName[name].type !== type)
    .map(([name, type]) => `${name}:${msgByName[name].type}!=${type}`);
  r.add('CAT-03', missing.length === 0, missing.length ? `missing: ${missing.join(', ')}` : '14 required columns present');
  r.add('CAT-04', typeErrors.length === 0, typeErrors.length ? typeErrors.join('; ') : 'column types match');

  const author = msgByName.author_id;
  r.add('CAT-05', Boolean(author && author.nullable === true), author ? `author_id nullable=${author.nullable}` : 'author_id absent');
  const username = msgByName.username;
  const usernameOk = !username || username.nullable === true || Boolean(username.default);
  r.add('CAT-06', usernameOk, !username ? 'username absent (no legacy requirement)' : usernameOk ? 'username historical-compatible' : 'username NOT NULL without default');
  r.add('CAT-07', !msgByName.is_historical, msgByName.is_historical ? 'is_historical present' : 'is_historical absent');

  const legacyIdx = (messages.indexes || []).find(
    (i) => i.unique === true && sameSet(i.columns, ['legacy_source', 'legacy_message_id']),
  );
  const legacyPred = legacyIdx && typeof legacyIdx.predicate === 'string'
    && /legacy_source/i.test(legacyIdx.predicate) && /legacy_message_id/i.test(legacyIdx.predicate)
    && /is\s+not\s+null/i.test(legacyIdx.predicate);
  r.add('CAT-08', Boolean(legacyIdx && legacyPred), legacyIdx ? (legacyPred ? legacyIdx.name || 'legacy unique index' : 'missing predicate') : 'legacy unique index absent');

  const replyFk = (messages.constraints || []).find(
    (c) => (c.columns || []).map((x) => String(x).toLowerCase()).includes('reply_to_id')
      && /foreign/i.test(String(c.type || ''))
      && c.references
      && tableName(c.references.table) === 'messages'
      && (c.references.columns || []).map((x) => String(x).toLowerCase()).includes('id'),
  );
  r.add('CAT-09', Boolean(replyFk), replyFk ? replyFk.name || 'reply FK' : 'reply_to_id FK absent');

  const roomTrigger = (messages.triggers || []).find(
    (t) => /reply|room/i.test(String(t.name || '')) || /reply_to_id/i.test(String(t.definition || '')),
  );
  r.add('CAT-10', Boolean(roomTrigger), roomTrigger ? roomTrigger.name || 'same-room trigger' : 'same-room trigger absent');

  r.add('CAT-11', ledger.exists === true, ledger.exists === true ? 'import_ledger exists' : 'import_ledger missing');

  const ledCols = entries(ledger.columns);
  const ledByName = Object.fromEntries(ledCols.map((c) => [c.name, c]));
  const ledMissing = Object.keys(LEDGER_COLUMNS).filter((name) => !ledByName[name]);
  const ledExtra = Object.keys(ledByName).filter((name) => !LEDGER_COLUMNS[name]);
  r.add('CAT-12', ledMissing.length === 0 && ledExtra.length === 0, ledMissing.length ? `missing: ${ledMissing.join(', ')}` : ledExtra.length ? `invented: ${ledExtra.join(', ')}` : '11-column contract');

  const ledTypeErrors = [];
  for (const [name, spec] of Object.entries(LEDGER_COLUMNS)) {
    const col = ledByName[name];
    if (!col) continue;
    if (col.type !== spec.type) ledTypeErrors.push(`${name}:${col.type}!=${spec.type}`);
    if (spec.notNull && col.nullable === true) ledTypeErrors.push(`${name}:nullable`);
    if (spec.default && !String(col.default || '').toLowerCase().includes(spec.default.toLowerCase().replace(/[()]/g, ''))) {
      ledTypeErrors.push(`${name}:default`);
    }
  }
  r.add('CAT-13', ledTypeErrors.length === 0, ledTypeErrors.length ? ledTypeErrors.join('; ') : 'ledger types/nullability/defaults match');

  const ledConstraints = ledger.constraints || [];
  const pk = ledConstraints.find((c) => /primary/i.test(String(c.type || '')) && sameSet(c.columns, ['id']));
  r.add('CAT-14', Boolean(pk && ledByName.id?.identity === true), pk ? `identity=${ledByName.id?.identity === true}` : 'primary key (id) absent');

  const ledUnique = ledConstraints.find((c) => /unique/i.test(String(c.type || '')) && sameSet(c.columns, LEDGER_UNIQUE));
  r.add('CAT-15', Boolean(ledUnique), ledUnique ? ledUnique.name || 'idempotency unique' : 'unique (source_system, entity_type, legacy_id) absent');

  const checks = constraintText(ledConstraints);
  const hashOk = /payload_hash/.test(checks) && /\[0-9a-f\]\{64\}/.test(checks);
  const statusOk = /status/.test(checks) && LEDGER_STATUS_VALUES.every((v) => checks.includes(v));
  r.add('CAT-16', hashOk && statusOk, `hash_check=${hashOk} status_check=${statusOk}`);

  r.add('CAT-17', ledger.rls_enabled === true, ledger.rls_enabled === true ? 'RLS enabled' : 'RLS not enabled');
  const grants = ledger.grants || {};
  const service = (grants.service_role || []).map((x) => String(x).toUpperCase());
  const anon = (grants.anon || []).map((x) => String(x).toUpperCase());
  const auth = (grants.authenticated || []).map((x) => String(x).toUpperCase());
  const grantsOk = ['SELECT', 'INSERT', 'UPDATE'].every((p) => service.includes(p)) && anon.length === 0 && auth.length === 0;
  r.add('CAT-18', grantsOk, `service_role=${service.join('/')} anon=${anon.length} authenticated=${auth.length}`);

  const exposed = ledger.postgrest_exposed === true && ledger.schema_cache_reloaded === true;
  r.add('CAT-19', exposed, `exposed=${ledger.postgrest_exposed} cache_reloaded=${ledger.schema_cache_reloaded}`);

  r.add('CAT-20', Boolean(ledUnique && exposed), uniqueAndExposed(ledUnique, exposed));

  return r.result('catalog');
}

function uniqueAndExposed(ledUnique, exposed) {
  if (ledUnique && exposed) return 'on_conflict target exists and is exposed';
  if (!ledUnique) return 'on_conflict target missing';
  return 'table not exposed / cache not reloaded';
}

// ---------------------------------------------------------------------------
// Self-test (inline, synthetic, never written to disk)
// ---------------------------------------------------------------------------

const VALID_CANDIDATE = `
-- target_ref: uvggszuvxdrdbaaedqyr
-- verifier self-test fixture; NOT a migration candidate
begin;

alter table public.messages add column if not exists historical_author jsonb;
alter table public.messages add column if not exists legacy_source text;
alter table public.messages add column if not exists legacy_message_id text;
alter table public.messages add column if not exists import_batch text;
alter table public.messages add column if not exists imported_at timestamptz;

alter table public.messages alter column author_id drop not null;
alter table public.messages alter column username drop not null;
drop trigger if exists m02_messages_fill_username on public.messages;

create unique index if not exists messages_legacy_identity_uidx
  on public.messages (legacy_source, legacy_message_id)
  where legacy_source is not null and legacy_message_id is not null;

alter table public.messages
  add constraint messages_reply_to_id_fkey
  foreign key (reply_to_id) references public.messages(id);

create or replace function public.r1_messages_reply_same_room()
returns trigger language plpgsql as $$
declare v_room text;
begin
  if new.reply_to_id is not null then
    select room_id into v_room from public.messages where id = new.reply_to_id;
    if v_room is distinct from new.room_id then
      raise exception 'REPLY_ROOM_MISMATCH';
    end if;
  end if;
  return new;
end;
$$;

create trigger r1_messages_reply_same_room
before insert or update of reply_to_id on public.messages
for each row execute function public.r1_messages_reply_same_room();

create table if not exists public.import_ledger (
  id             bigint generated always as identity primary key,
  source_system  text not null,
  source_project text,
  entity_type    text not null,
  legacy_id      text not null,
  target_table   text not null,
  target_id      uuid,
  payload_hash   text not null,
  import_batch   text not null,
  status         text not null default 'imported',
  imported_at    timestamptz not null default now(),
  constraint import_ledger_identity_uk unique (source_system, entity_type, legacy_id),
  constraint import_ledger_status_ck check (status in ('imported','skipped','quarantined','failed')),
  constraint import_ledger_hash_ck check (payload_hash ~ '^[0-9a-f]{64}$')
);

alter table public.import_ledger enable row level security;
revoke all on public.import_ledger from public, anon, authenticated;
grant all on public.import_ledger to service_role;

notify pgrst, 'reload schema';
commit;
`;

const INVALID_CANDIDATE = `
-- target_ref: lbabocnkvdxjuddbaaarn
alter table public.messages add column if not exists is_historical boolean;
create trigger bad_trigger before insert on public.profiles for each row execute function public.x();
insert into public.profiles (id) values ('00000000-0000-0000-0000-000000000000');
`;

const VALID_CATALOG = {
  target_ref: PROD_REF,
  capture_mode: 'READ_ONLY',
  captured_at: '2026-11-03T00:00:00Z',
  messages: {
    columns: {
      id: { type: 'uuid', nullable: false },
      room_id: { type: 'text', nullable: false },
      content: { type: 'text', nullable: false },
      message_type: { type: 'text', nullable: false },
      created_at: { type: 'timestamptz', nullable: false },
      author_id: { type: 'uuid', nullable: true },
      historical_author: { type: 'jsonb', nullable: true },
      legacy_source: { type: 'text', nullable: true },
      legacy_message_id: { type: 'text', nullable: true },
      import_batch: { type: 'text', nullable: true },
      imported_at: { type: 'timestamptz', nullable: true },
      reply_to_id: { type: 'uuid', nullable: true },
      client_id: { type: 'text', nullable: true },
      edited_at: { type: 'timestamptz', nullable: true },
      username: { type: 'text', nullable: true },
    },
    indexes: [{
      name: 'messages_legacy_identity_uidx',
      unique: true,
      columns: ['legacy_source', 'legacy_message_id'],
      predicate: 'legacy_source IS NOT NULL AND legacy_message_id IS NOT NULL',
    }],
    constraints: [{
      name: 'messages_reply_to_id_fkey',
      type: 'FOREIGN KEY',
      columns: ['reply_to_id'],
      references: { table: 'messages', columns: ['id'] },
    }],
    triggers: [{
      name: 'r1_messages_reply_same_room',
      table: 'messages',
      definition: 'reply_to_id must point to the same room_id',
    }],
  },
  ledger: {
    exists: true,
    columns: {
      id: { type: 'bigint', nullable: false, identity: true },
      source_system: { type: 'text', nullable: false },
      source_project: { type: 'text', nullable: true },
      entity_type: { type: 'text', nullable: false },
      legacy_id: { type: 'text', nullable: false },
      target_table: { type: 'text', nullable: false },
      target_id: { type: 'uuid', nullable: true },
      payload_hash: { type: 'text', nullable: false },
      import_batch: { type: 'text', nullable: false },
      status: { type: 'text', nullable: false, default: "'imported'" },
      imported_at: { type: 'timestamptz', nullable: false, default: 'now()' },
    },
    constraints: [
      { name: 'import_ledger_pkey', type: 'PRIMARY KEY', columns: ['id'] },
      { name: 'import_ledger_identity_uk', type: 'UNIQUE', columns: ['source_system', 'entity_type', 'legacy_id'] },
      { name: 'import_ledger_hash_ck', type: 'CHECK', definition: "payload_hash ~ '^[0-9a-f]{64}$'" },
      { name: 'import_ledger_status_ck', type: 'CHECK', definition: "status in ('imported','skipped','quarantined','failed')" },
    ],
    rls_enabled: true,
    grants: {
      service_role: ['SELECT', 'INSERT', 'UPDATE'],
      anon: [],
      authenticated: [],
    },
    postgrest_exposed: true,
    schema_cache_reloaded: true,
  },
};

function selfTest() {
  const results = [];
  const valid = inspectCandidate(VALID_CANDIDATE);
  results.push({ name: 'static-valid', verdict: valid.verdict, failed: valid.failed_ids });
  const invalid = inspectCandidate(INVALID_CANDIDATE);
  results.push({ name: 'static-invalid', verdict: invalid.verdict, failed: invalid.failed_ids });
  const catValid = inspectCatalog(VALID_CATALOG);
  results.push({ name: 'catalog-valid', verdict: catValid.verdict, failed: catValid.failed_ids });
  const catInvalid = inspectCatalog({
    ...VALID_CATALOG,
    messages: {
      ...VALID_CATALOG.messages,
      columns: { ...VALID_CATALOG.messages.columns, author_id: { type: 'uuid', nullable: false } },
    },
    ledger: {
      ...VALID_CATALOG.ledger,
      constraints: VALID_CATALOG.ledger.constraints.filter((c) => c.type !== 'UNIQUE'),
    },
  });
  results.push({ name: 'catalog-invalid', verdict: catInvalid.verdict, failed: catInvalid.failed_ids });

  const ok = valid.verdict === 'PASS'
    && invalid.verdict === 'FAIL'
    && catValid.verdict === 'PASS'
    && catInvalid.verdict === 'FAIL';

  console.log(JSON.stringify({ self_test: ok ? 'PASS' : 'FAIL', results }, null, 2));
  return ok ? 0 : 1;
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function usage() {
  console.error('usage: node verify-schema-ledger-candidate.mjs --candidate <file> | --catalog <json> | --self-test');
  return 2;
}

function main(argv) {
  const args = argv.slice(2);
  if (args.includes('--self-test')) return selfTest();
  const candidateAt = args.indexOf('--candidate');
  const catalogAt = args.indexOf('--catalog');
  if (candidateAt !== -1) {
    const path = args[candidateAt + 1];
    if (!path) return usage();
    let text;
    try {
      text = fs.readFileSync(path, 'utf8');
    } catch (error) {
      console.log(JSON.stringify({ tool: TOOL, mode: 'static', verdict: 'FAIL', hard_stop: true, failed_ids: ['INPUT-01'], detail: String(error.message) }, null, 2));
      return 2;
    }
    const result = inspectCandidate(text);
    console.log(JSON.stringify(result, null, 2));
    return result.verdict === 'PASS' ? 0 : 1;
  }
  if (catalogAt !== -1) {
    const path = args[catalogAt + 1];
    if (!path) return usage();
    let snapshot;
    try {
      snapshot = JSON.parse(fs.readFileSync(path, 'utf8'));
    } catch (error) {
      console.log(JSON.stringify({ tool: TOOL, mode: 'catalog', verdict: 'FAIL', hard_stop: true, failed_ids: ['INPUT-01'], detail: String(error.message) }, null, 2));
      return 2;
    }
    const result = inspectCatalog(snapshot);
    console.log(JSON.stringify(result, null, 2));
    return result.verdict === 'PASS' ? 0 : 1;
  }
  return usage();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv);
}
