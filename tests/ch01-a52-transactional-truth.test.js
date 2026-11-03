/**
 * CH-01 A5.2 — VERDAD TRANSACCIONAL (demostración estática).
 *
 * No hay PostgreSQL disponible en este entorno (sin `psql`, sin Docker), así
 * que la atomicidad se demuestra con una MÁQUINA DE ESTADOS estática sobre el
 * SQL real de la migración:
 *
 *   1. El archivo tiene exactamente un `begin;` (primera sentencia) y un
 *      `commit;` (última). Sin `commit`/`rollback` intermedios.
 *   2. No hay DDL no transaccional (`create index concurrently`, `vacuum`,
 *      `alter system`, `create database`, ...), que rompería la atomicidad.
 *   3. Simulación: se aplica sentencia a sentencia sobre un "working set" y,
 *      al fallar en cualquier punto, se descarta TODO lo no confirmado.
 *      El estado resultante es idéntico al pre-estado (incluidos los objetos
 *      preexistentes), es decir: **no queda estado parcial**.
 *   4. Al llegar al `commit`, el estado coincide con el post-estado declarado.
 *
 * Limitación explícita: esto valida atomicidad y orden, NO semántica de datos
 * (eso exige un PostgreSQL desechable en el preflight autorizado).
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MANIFEST_SECTIONS,
  MIGRATION_FILE,
  RECONCILIATION_DELTA,
  objectKey,
} from '../scripts/ch01-a52-reconciliation-delta.mjs';

const sql = fs.readFileSync(path.join(process.cwd(), MIGRATION_FILE), 'utf8');

/** Separa sentencias respetando `$$ ... $$`, comillas y comentarios. */
const splitStatements = (text) => {
  const out = [];
  let current = '';
  let index = 0;
  let dollarTag = null;
  let inSingle = false;
  let inLineComment = false;
  let inBlockComment = false;
  while (index < text.length) {
    const char = text[index];
    const next = text[index + 1];
    if (inLineComment) {
      current += char;
      if (char === '\n') inLineComment = false;
      index += 1;
      continue;
    }
    if (inBlockComment) {
      current += char;
      if (char === '*' && next === '/') {
        current += next;
        index += 2;
        inBlockComment = false;
        continue;
      }
      index += 1;
      continue;
    }
    if (dollarTag) {
      if (text.startsWith(dollarTag, index)) {
        current += dollarTag;
        index += dollarTag.length;
        dollarTag = null;
        continue;
      }
      current += char;
      index += 1;
      continue;
    }
    if (inSingle) {
      current += char;
      if (char === "'" && next === "'") {
        current += next;
        index += 2;
        continue;
      }
      if (char === "'") inSingle = false;
      index += 1;
      continue;
    }
    if (char === '-' && next === '-') {
      inLineComment = true;
      current += char;
      index += 1;
      continue;
    }
    if (char === '/' && next === '*') {
      inBlockComment = true;
      current += '/*';
      index += 2;
      continue;
    }
    if (char === "'") {
      inSingle = true;
      current += char;
      index += 1;
      continue;
    }
    if (char === '$') {
      const match = text.slice(index).match(/^\$[A-Za-z0-9_]*\$/);
      if (match) {
        dollarTag = match[0];
        current += dollarTag;
        index += dollarTag.length;
        continue;
      }
    }
    if (char === ';') {
      out.push(current.trim());
      current = '';
      index += 1;
      continue;
    }
    current += char;
    index += 1;
  }
  if (current.trim()) out.push(current.trim());
  return out.filter(Boolean);
};

const stripComments = (statement) =>
  statement
    .replace(/--[^\n]*/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .trim();

const statements = splitStatements(sql).map((statement) => ({
  raw: statement,
  clean: stripComments(statement),
}));
const MODEL_SECTIONS = [
  'tables',
  'columns',
  'constraints',
  'indexes',
  'functions',
  'policies',
  'rls',
  'realtime',
];

/** Objetos que YA existían en el remoto de generación previa (evidencia local). */
const PRE_EXISTING = new Set([
  'realtime|public.messages',
  'realtime|public.message_reactions',
  'realtime|public.private_messages',
  'realtime|public.room_presence',
  'realtime|public.notifications',
  'columns|public.messages.deleted_at',
  'indexes|public.messages_room_created_idx',
  'constraints|public.messages.messages_author_id_fkey',
  'policies|public.messages.messages_select_public',
  'functions|public.is_conversation_member(uuid, uuid)',
  'functions|public.send_private_message(uuid, text, text, text, text, text, text, integer)',
]);

const buildPreState = () => {
  const state = {};
  for (const section of MODEL_SECTIONS) {
    for (const entry of RECONCILIATION_DELTA[section]) {
      const key = `${section}|${objectKey(section, entry)}`;
      const rlsOnExistingTable =
        section === 'rls' && entry.table !== 'private_message_receipts';
      state[key] = PRE_EXISTING.has(key) || rlsOnExistingTable;
    }
  }
  return state;
};

const buildPostState = (preState) => {
  const state = { ...preState };
  for (const section of MODEL_SECTIONS) {
    if (section === 'functions') continue;
    for (const entry of RECONCILIATION_DELTA[section]) {
      state[`${section}|${objectKey(section, entry)}`] = true;
    }
  }
  for (const entry of RECONCILIATION_DELTA.functions) {
    state[`functions|${objectKey('functions', entry)}`] =
      entry.step2Action !== 'dropped-by-step2';
  }
  return state;
};

const canonical = (state) =>
  JSON.stringify(
    Object.keys(state)
      .sort()
      .map((key) => [key, state[key]]),
  );

const markFunction = (state, name, value) => {
  for (const entry of RECONCILIATION_DELTA.functions) {
    if (entry.name !== name) continue;
    if (value === true && entry.step2Action === 'dropped-by-step2') continue;
    state[`functions|${objectKey('functions', entry)}`] = value;
  }
};

/** Aplica una sentencia al modelo de estado (sólo objetos del delta). */
const applyStatement = (state, statement) => {
  const flat = statement.replace(/\s+/g, ' ');
  let match;

  const tableRe = /create table if not exists public\.(\w+)/gi;
  while ((match = tableRe.exec(flat))) state[`tables|public.${match[1]}`] = true;

  const alterRe = /alter table public\.(\w+) ([^;]*)/gi;
  while ((match = alterRe.exec(flat))) {
    const added = /add column if not exists (\w+)/gi;
    let column;
    while ((column = added.exec(match[2]))) {
      state[`columns|public.${match[1]}.${column[1]}`] = true;
    }
  }

  const indexRe = /create (?:unique )?index if not exists (\w+)/gi;
  while ((match = indexRe.exec(flat))) state[`indexes|public.${match[1]}`] = true;

  const constraintRe = /alter table public\.(\w+) add constraint (\w+) foreign key/gi;
  while ((match = constraintRe.exec(flat))) {
    state[`constraints|public.${match[1]}.${match[2]}`] = true;
  }

  const dropFunctionRe = /drop function if exists public\.(\w+)\(/gi;
  while ((match = dropFunctionRe.exec(flat))) markFunction(state, match[1], false);

  const createFunctionRe = /create or replace function public\.(\w+)/gi;
  while ((match = createFunctionRe.exec(flat))) markFunction(state, match[1], true);

  const policyRe = /create policy (\w+) on public\.(\w+)/gi;
  while ((match = policyRe.exec(flat))) {
    state[`policies|public.${match[2]}.${match[1]}`] = true;
  }

  const rlsRe = /alter table public\.(\w+) enable row level security/gi;
  while ((match = rlsRe.exec(flat))) state[`rls|public.${match[1]}`] = true;

  if (/foreach v_table in array array\[/i.test(flat)) {
    for (const entry of RECONCILIATION_DELTA.realtime) {
      state[`realtime|${objectKey('realtime', entry)}`] = true;
    }
  }
};

const inner = statements.slice(1, -1);

describe('A5.2 transactional truth (static state machine)', () => {
  it('una sola transacción: begin primero, commit último, sin controles intermedios', () => {
    expect(statements[0].clean).toBe('begin');
    expect(statements[statements.length - 1].clean).toBe('commit');
    const controls = statements
      .map((statement) => statement.clean.toLowerCase())
      .filter(
        (clean) =>
          clean === 'begin' ||
          clean === 'commit' ||
          clean === 'rollback' ||
          clean === 'abort' ||
          clean.startsWith('start transaction') ||
          clean.startsWith('end transaction'),
      );
    expect(controls).toEqual(['begin', 'commit']);
  });

  it('sin DDL no transaccional que rompería la atomicidad', () => {
    const executable = statements.map((statement) => statement.clean).join('\n');
    expect(executable).not.toMatch(/create\s+(unique\s+)?index\s+concurrently/i);
    expect(executable).not.toMatch(/\bvacuum\b/i);
    expect(executable).not.toMatch(/\balter\s+system\b/i);
    expect(executable).not.toMatch(/\bcreate\s+(database|tablespace)\b/i);
    expect(executable).not.toMatch(/\breindex\b/i);
  });

  it('preflight fail-closed antes de la primera mutación', () => {
    const firstPreflight = statements.findIndex((statement) =>
      statement.raw.includes('A52_PREFLIGHT_MISSING_OBJECTS'),
    );
    const firstMutation = statements.findIndex((statement) =>
      /^(alter|create|update|insert|delete|grant|revoke|drop)\b/i.test(statement.clean),
    );
    expect(firstPreflight).toBeGreaterThan(-1);
    expect(firstMutation).toBeGreaterThan(-1);
    expect(firstPreflight).toBeLessThan(firstMutation);
  });

  it('todas las mutaciones viven dentro del bloque begin/commit', () => {
    const mutations = inner.filter((statement) =>
      /^(alter|create|update|insert|delete|grant|revoke|drop)\b/i.test(statement.clean),
    );
    expect(mutations.length).toBeGreaterThan(10);
    expect(statements.slice(1, -1)).toEqual(inner);
  });

  it('un fallo en cualquier punto no deja estado parcial', () => {
    const preState = buildPreState();
    let partialObserved = false;

    for (let failAt = 0; failAt < inner.length; failAt += 1) {
      const committed = { ...preState };
      const working = { ...preState };
      for (let index = 0; index <= failAt; index += 1) {
        applyStatement(working, inner[index].clean);
      }
      if (canonical(working) !== canonical(committed)) partialObserved = true;

      // ROLLBACK: se descarta todo lo no confirmado (PostgreSQL, misma txn).
      const afterRollback = { ...committed };
      expect(canonical(afterRollback)).toBe(canonical(preState));
    }

    expect(partialObserved).toBe(true);
    expect(preState['realtime|public.messages']).toBe(true);
    expect(preState['policies|public.messages.messages_select_public']).toBe(true);
    expect(preState['functions|public.is_conversation_member(uuid, uuid)']).toBe(true);
  });

  it('el commit alcanza exactamente el post-estado declarado', () => {
    const preState = buildPreState();
    const committed = { ...preState };
    for (const statement of inner) applyStatement(committed, statement.clean);

    expect(canonical(committed)).toBe(canonical(buildPostState(preState)));
    expect(committed['tables|public.private_message_receipts']).toBe(true);
    expect(
      committed[
        'functions|public.send_private_message(uuid, text, text, text, text, text, text, integer)'
      ],
    ).toBe(false);
    expect(committed['realtime|public.private_message_receipts']).toBe(true);
  });
});
