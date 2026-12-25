/**
 * CH-01 A5.2 — Contrato estático de la migración de reconciliación.
 *
 * Verifica que el SQL preparado sea seguro por construcción:
 *  - orden de stages y transacción única;
 *  - sin operaciones destructivas ejecutables (DROP TABLE/COLUMN, TRUNCATE, DELETE);
 *  - columnas/constraints/índices requeridos;
 *  - `client_id` nullable para legacy + unicidad parcial;
 *  - RPC con SECURITY DEFINER, search_path fijo y actor desde auth.uid();
 *  - RLS habilitado (nunca deshabilitado) y realtime idempotente.
 *
 * NO ejecuta SQL: sólo analiza el archivo local.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const file = 'supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql';
const sql = fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const executable = sql
  .split(/\r?\n/)
  .filter((line) => !line.trim().startsWith('--'))
  .join('\n');

const indexOf = (needle) => sql.indexOf(needle);

describe('A5.2 reconciliation migration (static safety)', () => {
  it('es transaccional y respeta el orden A→G', () => {
    expect(sql).toContain('begin;');
    expect(sql.trimEnd().endsWith('commit;')).toBe(true);
    const stages = [
      'STAGE A: PREFLIGHT',
      'STAGE B: ADDITIVE SCHEMA',
      'STAGE B2: KEY PREFLIGHT',
      'STAGE C: DATA BACKFILL',
      'STAGE D: CONSTRAINTS',
      'STAGE E: CANONICAL RPCs',
      'STAGE F: RLS POLICIES',
      'STAGE G: REALTIME PUBLICATION',
    ].map((marker) => indexOf(marker));
    expect(stages.every((value) => value > -1)).toBe(true);
    expect([...stages].sort((a, b) => a - b)).toEqual(stages);
  });

  it('no contiene operaciones destructivas ejecutables', () => {
    expect(executable).not.toMatch(/\bdrop\s+table\b/i);
    expect(executable).not.toMatch(/\bdrop\s+column\b/i);
    expect(executable).not.toMatch(/\btruncate\b/i);
    expect(executable).not.toMatch(/\bdelete\s+from\b/i);
    expect(executable).not.toMatch(/\balter\s+column\s+\w+\s+type\b/i);
  });

  it('añade las columnas requeridas de forma aditiva', () => {
    for (const column of ['deleted_at', 'edited_at', 'media_path', 'media_bucket', 'media_mime', 'media_size']) {
      expect(sql).toContain(`add column if not exists ${column}`);
    }
    expect(sql).toContain('add column if not exists is_premium boolean not null default false');
    expect(sql).toContain('add column if not exists sender_id uuid');
    expect(sql).toContain('add column if not exists reply_to jsonb');
    expect(sql).toContain('add column if not exists last_message_sender_id uuid');
    expect(sql).toContain('add column if not exists left_at timestamptz');
    expect(sql).toContain('create table if not exists public.private_message_receipts');
  });

  it('preserva legacy: client_id nullable y unicidad parcial', () => {
    expect(sql).not.toMatch(/client_id\s+text\s+not null/i);
    expect(sql).toContain('where client_id is not null');
    expect(sql).toContain('where direct_key is not null');
    // el backfill no inventa client_id
    expect(sql).not.toMatch(/set\s+client_id\s*=/i);
  });

  it('valida antes de constraints y no fabrica identidades', () => {
    expect(sql).toContain('A52_ORPHAN_MESSAGE_AUTHORS');
    expect(sql).toContain('A52_DUPLICATE_PRIVATE_CLIENT_KEYS');
    expect(sql).toContain('A52_DUPLICATE_DIRECT_KEY');
    expect(sql).toContain('set sender_id = author_id');
    expect(sql).not.toMatch(/sender_id\s*=\s*'[^']+'/i);
    expect(sql).toContain('alter table public.private_messages alter column sender_id set not null');
  });

  it('instala RPCs con actor canónico y search_path fijo', () => {
    for (const fn of [
      'get_or_create_direct_conversation',
      'send_private_message',
      'mark_private_message_receipts',
      'mark_private_conversation_read',
      'send_private_request',
      'respond_private_request',
    ]) {
      expect(sql).toContain(`function public.${fn}`);
    }
    const definerBlocks = sql.match(/security definer/g) || [];
    expect(definerBlocks.length).toBeGreaterThanOrEqual(6);
    const searchPaths = sql.match(/set search_path = public, auth, pg_temp/g) || [];
    expect(searchPaths.length).toBeGreaterThanOrEqual(6);
    expect(sql).toContain('actor_id uuid := auth.uid()');
    // `send_private_message` no acepta un userId del cliente
    expect(sql).not.toContain('target_user_id uuid,\n  target_client_id');
    // el actor de respond_private_request sale del recipient autenticado
    expect(sql).toContain('where r.id = target_request_id and r.to_user_id = actor_id');
  });

  it('RLS: se habilita y nunca se deshabilita', () => {
    expect(sql).toContain('alter table public.messages enable row level security');
    expect(sql).toContain('alter table public.private_message_receipts enable row level security');
    expect(sql).toContain('drop policy if exists private_messages_member_select');
    expect(sql).toContain('create policy private_messages_member_select');
    expect(sql).toContain('create policy notifications_owner_update');
    expect(sql).not.toMatch(/disable\s+row\s+level\s+security/i);
  });

  it('realtime: añade tablas sólo si no están publicadas', () => {
    expect(sql).toContain("pg_publication where pubname = 'supabase_realtime'");
    expect(sql).toContain("pg_publication_tables");
    expect(sql).toContain("execute format('alter publication supabase_realtime add table public.%I', v_table)");
    expect(sql).toContain("'private_message_receipts'");
    expect(sql).toContain('alter table public.private_message_receipts replica identity full');
  });

  it('repair: los checks de client_id viven en B2 (columna ya creada), no en Stage A', () => {
    const stageA = sql.slice(
      sql.indexOf('STAGE A: PREFLIGHT'),
      sql.indexOf('STAGE B: ADDITIVE SCHEMA'),
    );
    expect(stageA).not.toContain('client_id is not null');
    const stageB2 = sql.slice(
      sql.indexOf('STAGE B2: KEY PREFLIGHT'),
      sql.indexOf('STAGE C: DATA BACKFILL'),
    );
    expect(stageB2).toContain('A52_DUPLICATE_MESSAGE_CLIENT_KEYS');
    expect(stageB2).toContain('A52_DUPLICATE_PRIVATE_CLIENT_KEYS');
    expect(stageB2).toContain('client_id is not null');
    expect(indexOf('A52_DUPLICATE_PRIVATE_CLIENT_KEYS')).toBeLessThan(
      indexOf('messages_room_author_client_uidx'),
    );
  });

  it('repair: contrato de profiles reconciliado al remoto legacy', () => {
    for (const fragment of [
      'add column if not exists verified boolean not null default false',
      "add column if not exists role text not null default 'user'",
      'add column if not exists profile_visible boolean not null default true',
    ]) {
      expect(sql).toContain(fragment);
    }
  });

  it('repair: private_requests usa from_user_id/to_user_id y añade conversation_id', () => {
    expect(sql).toContain('add column if not exists conversation_id uuid');
    expect(sql).toContain('where r.from_user_id = actor_id');
    expect(sql).toContain('and r.to_user_id = target_user_id');
    expect(sql).toContain(
      'insert into public.private_requests (from_user_id, to_user_id, status, message)',
    );
    expect(sql).toContain('and r.to_user_id = actor_id');
    expect(sql).not.toContain('requester_id');
    expect(sql).not.toContain('recipient_id');
  });

  it('repair: notifications escribe el contrato canónico legacy', () => {
    expect(sql).toContain(
      'insert into public.notifications (user_id, actor_id, type, title, message, resource_type, resource_id, is_read)',
    );
    expect(sql).not.toMatch(/insert into public\.notifications \([^)]*\bcontent\b/);
    expect(sql).not.toMatch(/insert into public\.notifications \([^)]*\bentity_type\b/);
    expect(sql).not.toMatch(/insert into public\.notifications \([^)]*\bread_at\b/);
  });

  it('repair: ninguna policy referencia rooms (no existe flag público)', () => {
    expect(sql).not.toContain('r.is_public');
    expect(sql).not.toMatch(/from public\.rooms/);
    expect(sql).toContain('using (deleted_at is null);');
    expect(sql).toContain('with check (author_id = auth.uid());');
    expect(sql).toContain('using (auth.uid() is not null);');
  });

  it('security: guarda de privilegios de perfil (Stage B3)', () => {
    expect(sql).toContain('STAGE B3: PROFILE PRIVILEGE GUARD');
    const guard = sql.slice(
      sql.indexOf('create or replace function public.protect_profile_system_fields'),
      sql.indexOf('-- kind: legacy'),
    );
    expect(guard).toContain('before insert or update on public.profiles');
    expect(guard).toContain("actor_role not in ('anon', 'authenticated', 'authenticator')");
    expect(guard).toContain('new.role is distinct from old.role');
    expect(guard).toContain('new.verified is distinct from old.verified');
    expect(guard).toContain('new.is_premium is distinct from old.is_premium');
    expect(guard).toContain('PROFILE_PRIVILEGED_FIELD_READONLY');
    expect(guard).not.toContain('profile_visible is distinct from');
    expect(indexOf('STAGE B3')).toBeGreaterThan(indexOf('STAGE B: ADDITIVE SCHEMA'));
    expect(indexOf('STAGE B3')).toBeLessThan(indexOf('STAGE C: DATA BACKFILL'));
  });
});
