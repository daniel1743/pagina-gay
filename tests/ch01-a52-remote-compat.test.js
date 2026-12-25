/**
 * CH-01 A5.2 — COMPATIBILIDAD ESTÁTICA CON EL ESQUEMA REMOTO REAL.
 *
 * Demuestra, sin base de datos, que cada tabla/columna referenciada por la
 * migración de reconciliación (y por sus RPC) existe en el remoto auditado
 * (`uvggszuvxdrdbaaedqyr`) o es creada ANTES en la misma migración.
 *
 * Fuente del remoto: `tests/fixtures/ch01-a52-remote-schema.json`
 * (captura read-only de `GET /rest/v1/` — PostgREST OpenAPI).
 *
 * Cobertura: listas de INSERT (+ ON CONFLICT), SET de UPDATE, ALTER COLUMN,
 * índices, políticas (USING/WITH CHECK) y referencias cualificadas por alias.
 * Incluye controles negativos para demostrar que el escáner no es vacuo.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { MIGRATION_FILE } from '../scripts/ch01-a52-reconciliation-delta.mjs';

const root = process.cwd();
const sql = fs.readFileSync(path.join(root, MIGRATION_FILE), 'utf8');
const fixture = JSON.parse(
  fs.readFileSync(path.join(root, 'tests/fixtures/ch01-a52-remote-schema.json'), 'utf8'),
);
const REMOTE = fixture.tables;

const KEYWORDS = new Set([
  'and', 'or', 'not', 'is', 'null', 'true', 'false', 'exists', 'select', 'from',
  'where', 'in', 'any', 'all', 'case', 'when', 'then', 'else', 'end', 'as', 'on',
  'join', 'left', 'right', 'inner', 'outer', 'limit', 'order', 'by', 'group',
  'having', 'distinct', 'asc', 'desc', 'using', 'with', 'check', 'for', 'to',
  'coalesce', 'nullif', 'btrim', 'lower', 'upper', 'split_part', 'jsonb_typeof',
  'jsonb_build_object', 'now', 'count', 'auth', 'uid', 'public', 'anon',
  'authenticated', 'service_role', 'new', 'old', 'excluded', 'interval', 'text',
  'uuid', 'boolean', 'integer', 'timestamptz', 'jsonb', 'array', 'primary', 'key',
  'references', 'constraint', 'foreign', 'unique', 'default', 'cascade', 'set',
  'values', 'into', 'returns', 'language', 'stable', 'volatile', 'security',
  'definer', 'invoker', 'search_path', 'pg_temp', 'do', 'declare', 'begin',
  'raise', 'exception', 'return', 'query', 'if', 'elsif', 'loop', 'foreach',
  'execute', 'format', 'row', 'record', 'type', 'table', 'alter', 'add',
  'column', 'drop', 'create', 'policy', 'index', 'function', 'replace', 'grant',
  'revoke', 'trigger', 'before', 'after', 'each', 'call', 'conflict', 'nothing',
  'update', 'delete', 'insert', 'restrict', 'deferrable', 'initially',
  'deferred', 'immediate', 'of', 'perform', 'nulls', 'first', 'last',
]);

/** Divide en sentencias respetando `$$ … $$` y comillas. */
const splitStatements = (text) => {
  const out = [];
  let current = '';
  let index = 0;
  let dollar = null;
  let single = false;
  let lineComment = false;
  while (index < text.length) {
    const char = text[index];
    const next = text[index + 1];
    if (lineComment) {
      current += char;
      if (char === '\n') lineComment = false;
      index += 1;
      continue;
    }
    if (dollar) {
      if (text.startsWith(dollar, index)) {
        current += dollar;
        index += dollar.length;
        dollar = null;
        continue;
      }
      current += char;
      index += 1;
      continue;
    }
    if (single) {
      current += char;
      if (char === "'" && next === "'") {
        current += next;
        index += 2;
        continue;
      }
      if (char === "'") single = false;
      index += 1;
      continue;
    }
    if (char === '-' && next === '-') {
      lineComment = true;
      current += char;
      index += 1;
      continue;
    }
    if (char === "'") {
      single = true;
      current += char;
      index += 1;
      continue;
    }
    if (char === '$') {
      const match = text.slice(index).match(/^\$[A-Za-z0-9_]*\$/);
      if (match) {
        dollar = match[0];
        current += dollar;
        index += dollar.length;
        continue;
      }
    }
    if (char === ';') {
      out.push({ text: current, offset: index - current.length });
      current = '';
      index += 1;
      continue;
    }
    current += char;
    index += 1;
  }
  if (current.trim()) out.push({ text: current, offset: text.length - current.length });
  return out;
};

const stripComments = (text) =>
  text.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');

/** Contenido interno de un paréntesis balanceado que abre en `openIndex`. */
const balancedContent = (text, openIndex) => {
  let depth = 0;
  for (let index = openIndex; index < text.length; index += 1) {
    if (text[index] === '(') depth += 1;
    if (text[index] === ')') {
      depth -= 1;
      if (depth === 0) return { content: text.slice(openIndex + 1, index), end: index };
    }
  }
  return { content: text.slice(openIndex + 1), end: text.length };
};

/** Divide por comas de primer nivel (respeta paréntesis). */
const splitTopLevel = (text) => {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const char of text) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  parts.push(current);
  return parts.map((part) => part.trim()).filter(Boolean);
};
/**
 * Analiza un SQL y devuelve referencias no resueltas y usos antes de creación.
 * @param {string} source
 */
const analyze = (source) => {
  const createdTables = new Set();
  const createdColumns = new Map();
  const addCreated = (table, column, offset) => {
    if (!createdColumns.has(table)) createdColumns.set(table, new Map());
    const columns = createdColumns.get(table);
    if (!columns.has(column)) columns.set(column, offset);
  };

  const functionNames = new Set(
    [...source.matchAll(/create or replace function public\.(\w+)/gi)].map((match) =>
      match[1].toLowerCase(),
    ),
  );

  const statements = splitStatements(source);

  for (const statement of statements) {
    const text = stripComments(statement.text);
    const createTable = text.match(/create table if not exists public\.(\w+)/i);
    if (createTable) {
      const table = createTable[1];
      createdTables.add(table);
      const open = text.indexOf('(', createTable.index);
      const { content } = balancedContent(text, open);
      for (const line of content.split(/\r?\n/)) {
        const column = line.trim().match(/^([a-z_][a-z0-9_]*)\s+/i);
        if (!column) continue;
        if (
          ['primary', 'check', 'constraint', 'unique', 'foreign'].includes(
            column[1].toLowerCase(),
          )
        ) {
          continue;
        }
        addCreated(table, column[1], statement.offset);
      }
      const pk = content.match(/primary key \(([^)]*)\)/i);
      if (pk) {
        pk[1].split(',').forEach((name) => addCreated(table, name.trim(), statement.offset));
      }
    }
    const alter = text.match(/alter table public\.(\w+)([\s\S]*)/i);
    if (alter && /add column if not exists/i.test(alter[2])) {
      const regex = /add column if not exists (\w+)/gi;
      let match;
      while ((match = regex.exec(alter[0]))) {
        addCreated(alter[1], match[1], statement.offset);
      }
    }
  }

  const resolve = (table, column) =>
    Boolean(REMOTE[table]?.includes(column)) || Boolean(createdColumns.get(table)?.has(column));

  const tableRefs = [];
  const columnRefs = [];
  const pushColumn = (table, column, offset, sourceKind) => {
    columnRefs.push({ table, column, offset, sourceKind });
  };
  for (const statement of statements) {
    const text = stripComments(statement.text);
    const base = statement.offset;
    let match;

    for (const tableMatch of text.matchAll(/public\.(\w+)/gi)) {
      const name = tableMatch[1];
      if (functionNames.has(name.toLowerCase())) continue;
      tableRefs.push({ table: name, offset: base + tableMatch.index });
    }

    let insertTable = null;
    const insertRe = /insert into public\.(\w+)\s*\(([^)]*)\)/gi;
    while ((match = insertRe.exec(text))) {
      insertTable = match[1];
      for (const column of match[2].split(',')) {
        pushColumn(insertTable, column.trim(), base + match.index, 'insert');
      }
    }
    const conflictRe = /on conflict\s*\(([^)]*)\)/gi;
    while ((match = conflictRe.exec(text))) {
      const beforeConflict = text.slice(0, match.index);
      const insertsBefore = [...beforeConflict.matchAll(/insert into public\.(\w+)\s*\(/gi)];
      const conflictTable = insertsBefore.length
        ? insertsBefore[insertsBefore.length - 1][1]
        : null;
      if (!conflictTable) continue;
      for (const column of match[1].split(',')) {
        pushColumn(conflictTable, column.trim(), base + match.index, 'conflict');
      }
    }

    const updateRe = /update public\.(\w+)\s+set\s+([\s\S]*?)(?=\bwhere\b|\bfrom\b|;|$)/gi;
    while ((match = updateRe.exec(text))) {
      for (const assignment of splitTopLevel(match[2])) {
        const name = assignment.match(/^([a-z_][a-z0-9_]*)\s*=/i);
        if (name) pushColumn(match[1], name[1], base + match.index, 'update');
      }
    }

    const alterColumnRe = /alter table public\.(\w+)\s+alter column (\w+)/gi;
    while ((match = alterColumnRe.exec(text))) {
      pushColumn(match[1], match[2], base + match.index, 'alter');
    }
    const fkRe = /alter table public\.(\w+)[\s\S]*?add constraint \w+ foreign key \((\w+)\)/gi;
    while ((match = fkRe.exec(text))) {
      pushColumn(match[1], match[2], base + match.index, 'fk');
    }

    const indexRe = /create (?:unique )?index if not exists \w+ on public\.(\w+)\s*\(([^)]*)\)/gi;
    while ((match = indexRe.exec(text))) {
      for (const part of splitTopLevel(match[2])) {
        const column = part.match(/^([a-z_][a-z0-9_]*)/i);
        if (column && !part.includes('(')) {
          pushColumn(match[1], column[1], base + match.index, 'index');
        }
      }
    }

    const aliases = new Map();
    const aliasRe = /(?:from|join|update|insert into)\s+public\.(\w+)\s+(?:as\s+)?([a-z_][a-z0-9_]*)/gi;
    while ((match = aliasRe.exec(text))) {
      const candidate = match[2].toLowerCase();
      if (KEYWORDS.has(candidate)) continue;
      aliases.set(candidate, match[1]);
    }
    for (const qualified of text.matchAll(/\b([a-z_][a-z0-9_]*)\.([a-z_][a-z0-9_]*)\b/gi)) {
      const alias = qualified[1].toLowerCase();
      if (aliases.has(alias)) {
        pushColumn(aliases.get(alias), qualified[2], base + qualified.index, 'qualified');
      }
    }

    const policyRe = /create policy \w+ on public\.(\w+)([\s\S]*)/gi;
    while ((match = policyRe.exec(text))) {
      const table = match[1];
      const body = match[2];
      for (const keyword of ['using', 'with check']) {
        const keywordIndex = body.toLowerCase().indexOf(`${keyword} (`);
        if (keywordIndex === -1) continue;
        const open = body.indexOf('(', keywordIndex);
        const { content } = balancedContent(body, open);
        const exprAliases = new Set();
        for (const aliasMatch of content.matchAll(
          /from\s+public\.(\w+)\s+(?:as\s+)?([a-z_][a-z0-9_]*)/gi,
        )) {
          const candidate = aliasMatch[2].toLowerCase();
          if (!KEYWORDS.has(candidate)) exprAliases.add(candidate);
        }
        for (const token of content.matchAll(
          /\b([a-z_][a-z0-9_]*)\b(\s*\.\s*([a-z_][a-z0-9_]*))?/gi,
        )) {
          const first = token[1].toLowerCase();
          if (token[3]) continue;
          if (KEYWORDS.has(first) || functionNames.has(first)) continue;
          if (exprAliases.has(first) || aliases.has(first)) continue;
          if (Object.prototype.hasOwnProperty.call(REMOTE, first)) continue;
          pushColumn(table, first, base + match.index, 'policy');
        }
      }
    }
  }

  const unresolvedTables = [
    ...new Set(
      tableRefs
        .filter((ref) => !(ref.table in REMOTE) && !createdTables.has(ref.table))
        .map((ref) => ref.table),
    ),
  ];
  const unresolvedColumns = columnRefs.filter((ref) => !resolve(ref.table, ref.column));
  const useBeforeCreate = columnRefs.filter((ref) => {
    if (REMOTE[ref.table]?.includes(ref.column)) return false;
    const created = createdColumns.get(ref.table);
    if (!created?.has(ref.column)) return false;
    return ref.offset < created.get(ref.column);
  });

  return { unresolvedTables, unresolvedColumns, useBeforeCreate, createdColumns };
};
describe('A5.2 remote compatibility (static)', () => {
  const result = analyze(sql);

  it('fixture = verdad legacy verificada (control de realidad)', () => {
    expect(fixture.projectRef).toBe('uvggszuvxdrdbaaedqyr');
    expect(REMOTE.messages).toContain('client_id');
    expect(REMOTE.private_messages).not.toContain('client_id');
    expect(REMOTE.private_messages).not.toContain('sender_id');
    expect(REMOTE.rooms).not.toContain('is_public');
    expect(REMOTE.notifications).toEqual(
      expect.arrayContaining(['message', 'resource_type', 'resource_id', 'is_read', 'type']),
    );
    expect(REMOTE.notifications).not.toContain('content');
    expect(REMOTE.notifications).not.toContain('entity_type');
    expect(REMOTE.notifications).not.toContain('read_at');
    expect(REMOTE.private_requests).toEqual(
      expect.arrayContaining(['from_user_id', 'to_user_id', 'source_type', 'source_id']),
    );
    expect(REMOTE.private_requests).not.toContain('requester_id');
    expect(REMOTE.private_requests).not.toContain('recipient_id');
    expect(REMOTE.private_requests).not.toContain('conversation_id');
    expect(REMOTE.profiles).not.toContain('verified');
    expect(REMOTE.profiles).toContain('verified_state');
    expect(REMOTE.profiles).not.toContain('profile_visible');
  });

  it('inventario: la migración declara las columnas reconciliadas', () => {
    const created = result.createdColumns;
    expect([...created.get('profiles').keys()]).toEqual(
      expect.arrayContaining(['is_premium', 'verified', 'role', 'profile_visible']),
    );
    expect([...created.get('private_requests').keys()]).toEqual(
      expect.arrayContaining(['conversation_id']),
    );
    expect([...created.get('private_messages').keys()]).toEqual(
      expect.arrayContaining(['sender_id', 'client_id']),
    );
    expect([...created.get('messages').keys()]).toEqual(expect.arrayContaining(['client_id']));
  });

  it('unresolved_table_refs = 0', () => {
    expect(result.unresolvedTables).toEqual([]);
  });

  it('unresolved_column_refs = 0', () => {
    expect(result.unresolvedColumns).toEqual([]);
  });

  it('use_before_create_refs = 0', () => {
    expect(result.useBeforeCreate).toEqual([]);
  });

  it('controles negativos: el escáner no es vacuo', () => {
    const policyInjection = `${sql}
create policy a52_negative on public.messages
for select to anon
using (exists (select 1 from public.rooms r where r.is_public = true));
`;
    const policy = analyze(policyInjection);
    expect(
      policy.unresolvedColumns.some(
        (ref) => ref.table === 'rooms' && ref.column === 'is_public',
      ),
    ).toBe(true);

    const insertInjection = `${sql}
insert into public.notifications (user_id, content) values (null, 'x');
`;
    const insert = analyze(insertInjection);
    expect(
      insert.unresolvedColumns.some(
        (ref) => ref.table === 'notifications' && ref.column === 'content',
      ),
    ).toBe(true);

    const earlyUse = sql.replace(
      'begin;',
      "begin;\ninsert into public.private_messages (client_id) values (null);\n",
    );
    const early = analyze(earlyUse);
    expect(
      early.useBeforeCreate.some(
        (ref) => ref.table === 'private_messages' && ref.column === 'client_id',
      ),
    ).toBe(true);
  });
});
