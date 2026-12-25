/**
 * CH-01 A5.2 — PRIVILEGE WRITE PROTECTION (prueba REAL en PostgreSQL 17 local).
 *
 * Levanta un clúster DESCARTABLE (initdb + pg_ctl en un directorio temporal),
 * emula el contrato de Supabase (`auth.uid()`, roles anon/authenticated/
 * service_role, RLS con una policy de owner-update PERMISIVA) y ejecuta los
 * casos negativos/positivos contra la guarda **extraída del SQL real** de la
 * migración (Stage B3), no contra una copia.
 *
 * No toca el remoto. El clúster se destruye al terminar.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MIGRATION_FILE } from '../scripts/ch01-a52-reconciliation-delta.mjs';

const PG_BIN = process.env.A52_PG_BIN || 'C:\\Users\\Lenovo\\PostgreSQL\\17\\bin';
const PSQL = path.join(PG_BIN, 'psql.exe');
const INITDB = path.join(PG_BIN, 'initdb.exe');
const PG_CTL = path.join(PG_BIN, 'pg_ctl.exe');

const ALICE = '11111111-1111-4111-8111-111111111111';
const BOB = '22222222-2222-4222-8222-222222222222';
const CAROL = '33333333-3333-4333-8333-333333333333';
const DAVE = '44444444-4444-4444-8444-444444444444';

const migrationSql = fs.readFileSync(path.join(process.cwd(), MIGRATION_FILE), 'utf8');
const guardStart = migrationSql.indexOf(
  'create or replace function public.protect_profile_system_fields',
);
const guardEnd = migrationSql.indexOf('-- kind: legacy');
const GUARD_SQL = migrationSql.slice(guardStart, guardEnd).trim();

let workDir = null;
let dataDir = null;
let port = null;
const psql = (args) =>
  spawnSync(PSQL, args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });

const freePort = () =>
  new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port: value } = server.address();
      server.close(() => resolve(value));
    });
  });

const caseBlock = (name, sql) => `
do $$
begin
  begin
    ${sql}
    raise notice 'A52_CASE ${name} ALLOWED';
  exception when others then
    raise notice 'A52_CASE ${name} DENIED %', sqlerrm;
  end;
end $$;
`;

const rowsBlock = (name, sql) => `
do $$
declare
  v_rows integer := 0;
begin
  begin
    ${sql}
    get diagnostics v_rows = row_count;
    raise notice 'A52_CASE ${name} ROWS=%', v_rows;
  exception when others then
    raise notice 'A52_CASE ${name} DENIED %', sqlerrm;
  end;
end $$;
`;

const stateSql = (label) => `
select 'A52_STATE ${label} ' || username || '|' || role || '|' || verified || '|' ||
       is_premium || '|' || profile_visible || '|' || coalesce(display_name, '')
from public.profiles
order by username;
`;

const buildProofSql = () => `
\\set ON_ERROR_STOP on
set client_min_messages = notice;

create schema if not exists auth;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin;
  end if;
  -- Supabase: service_role tiene BYPASSRLS (ruta servidor autorizada)
  alter role service_role bypassrls;
end $$;

grant usage on schema auth to anon, authenticated, service_role;

create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

drop table if exists public.profiles cascade;
create table public.profiles (
  id uuid primary key,
  username text not null,
  display_name text,
  bio text,
  avatar_url text,
  comuna text,
  profile_role text,
  is_guest boolean not null default false,
  is_premium boolean not null default false,
  verified boolean not null default false,
  role text not null default 'user' check (role in ('user', 'moderator', 'admin')),
  profile_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update on public.profiles to authenticated;
grant select on public.profiles to anon;
grant select, insert, update, delete on public.profiles to service_role;

alter table public.profiles enable row level security;

create policy profiles_select_visible on public.profiles
  for select to anon, authenticated
  using (profile_visible = true or id = auth.uid());

create policy profiles_insert_self on public.profiles
  for insert to authenticated
  with check (id = auth.uid() and is_guest = false);

-- PEOR CASO: el remoto podría tener una policy de owner-update sin protección
-- de columnas. La guarda debe impedir la escalada igualmente.
create policy profiles_owner_update on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Guarda real, extraída de la migración (Stage B3)
${GUARD_SQL}

insert into public.profiles (id, username, display_name) values
  ('${ALICE}', 'alice', 'Alice'),
  ('${BOB}', 'bob', 'Bob');
`;
const casesSql = () => `
-- ── actor: alice (authenticated) ────────────────────────────────────────────
set request.jwt.claim.sub = '${ALICE}';
set request.jwt.claim.role = 'authenticated';
set role authenticated;

${caseBlock('role_admin', `update public.profiles set role = 'admin' where id = '${ALICE}';`)}
${caseBlock('role_moderator', `update public.profiles set role = 'moderator' where id = '${ALICE}';`)}
${caseBlock('premium_true', `update public.profiles set is_premium = true where id = '${ALICE}';`)}
${caseBlock('verified_true', `update public.profiles set verified = true where id = '${ALICE}';`)}
${caseBlock('combined_escalation', `update public.profiles set display_name = 'x', role = 'admin' where id = '${ALICE}';`)}
${caseBlock('display_name_edit', `update public.profiles set display_name = 'Alice Editada' where id = '${ALICE}';`)}
${caseBlock('profile_visible_edit', `update public.profiles set profile_visible = false where id = '${ALICE}';`)}
${rowsBlock('update_other_user', `update public.profiles set display_name = 'Hackeado' where id = '${BOB}';`)}

reset role;
${stateSql('AFTER_CLIENT')}

-- ── actor: anon ─────────────────────────────────────────────────────────────
reset role;
set request.jwt.claim.sub = '';
set request.jwt.claim.role = 'anon';
set role anon;
${caseBlock('anon_update', `update public.profiles set display_name = 'Anon' where id = '${ALICE}';`)}

-- ── authenticated intenta INSERT con rol elevado ────────────────────────────
reset role;
set request.jwt.claim.sub = '${DAVE}';
set request.jwt.claim.role = 'authenticated';
set role authenticated;
${caseBlock('insert_admin', `insert into public.profiles (id, username, role) values ('${DAVE}', 'dave', 'admin');`)}

reset role;
set request.jwt.claim.sub = '${CAROL}';
set role authenticated;
${caseBlock('insert_normal', `insert into public.profiles (id, username, is_guest) values ('${CAROL}', 'carol', false);`)}

-- ── rutas legítimas de servidor ─────────────────────────────────────────────
reset role;
set request.jwt.claim.sub = '';
set request.jwt.claim.role = 'service_role';
set role service_role;
${caseBlock('service_role_role_change', `update public.profiles set role = 'admin' where id = '${ALICE}';`)}

reset role;
${caseBlock('owner_verified_change', `update public.profiles set verified = true where id = '${ALICE}';`)}

${stateSql('AFTER_SERVER')}
`;

const buildFullProofSql = () => `${buildProofSql()}\n${casesSql()}`;

const setupCluster = async () => {
  workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'a52pg-'));
  dataDir = path.join(workDir, 'data');
  port = await freePort();
  const init = spawnSync(
    INITDB,
    ['-D', dataDir, '-U', 'postgres', '-A', 'trust', '-E', 'UTF8', '--locale=C', '--no-sync'],
    { encoding: 'utf8' },
  );
  if (init.status !== 0) {
    throw new Error(`A52_PG_INITDB_FAILED: ${init.stderr || init.stdout}`);
  }
  const logFile = path.join(workDir, 'server.log');
  // `pg_ctl start` deja un daemon: si hereda el pipe de stdio, spawnSync espera
  // EOF indefinidamente. Se usa stdio 'ignore' y el log lo escribe `-l`.
  const start = spawnSync(
    PG_CTL,
    [
      '-D',
      dataDir,
      '-l',
      logFile,
      '-o',
      `-p ${port} -c listen_addresses=127.0.0.1 -c fsync=off`,
      '-w',
      '-t',
      '60',
      'start',
    ],
    { stdio: 'ignore' },
  );
  if (start.status !== 0) {
    const log = fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8') : '';
    throw new Error(`A52_PG_START_FAILED: status=${start.status}\n${log}`);
  }
  const created = psql([
    '-X', '-q', '-h', '127.0.0.1', '-p', String(port), '-U', 'postgres',
    '-d', 'postgres', '-c', 'create database a52_priv',
  ]);
  if (created.status !== 0) {
    throw new Error(`A52_PG_CREATEDB_FAILED: ${created.stderr}`);
  }
};

const runProof = () => {
  const sqlPath = path.join(workDir, 'proof.sql');
  fs.writeFileSync(sqlPath, buildFullProofSql(), 'utf8');
  return psql([
    '-X', '-q', '-h', '127.0.0.1', '-p', String(port), '-U', 'postgres',
    '-d', 'a52_priv', '-f', sqlPath,
  ]);
};

const parseOutcomes = (text) => {
  const outcomes = new Map();
  for (const match of text.matchAll(/A52_CASE (\w+) (ALLOWED|DENIED|ROWS=)([^\r\n]*)/g)) {
    outcomes.set(match[1], {
      verdict: match[2],
      detail: String(match[3] || '').trim(),
    });
  }
  return outcomes;
};

const parseStates = (text) => {
  const states = [];
  for (const match of text.matchAll(/A52_STATE (\w+) ([^\r\n]+)/g)) {
    const [user, role, verified, premium, visible, displayName] = match[2].trim().split('|');
    states.push({ label: match[1], user, role, verified, premium, visible, displayName });
  }
  return states;
};

let proof = null;
let proofText = '';

beforeAll(async () => {
  await setupCluster();
  proof = runProof();
  proofText = `${proof.stdout || ''}\n${proof.stderr || ''}`;
}, 180000);

afterAll(() => {
  try {
    if (dataDir) {
      spawnSync(PG_CTL, ['-D', dataDir, '-m', 'immediate', '-w', 'stop'], {
        stdio: 'ignore',
      });
    }
  } catch {
    /* best-effort */
  }
  try {
    if (workDir) {
      fs.rmSync(workDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
  } catch {
    /* best-effort */
  }
});
describe('A5.2 profile privilege write protection (disposable PostgreSQL)', () => {
  const outcomes = () => parseOutcomes(proofText);
  const states = () => parseStates(proofText);

  it('el proof se ejecutó sin errores de setup', () => {
    expect(proof, 'cluster/proof no ejecutado').not.toBeNull();
    expect(proof.status, proofText.slice(-3000)).toBe(0);
  });

  it('la guarda probada es la del SQL de la migración y protege 3 campos', () => {
    expect(GUARD_SQL).toContain('create or replace function public.protect_profile_system_fields');
    expect(GUARD_SQL).toContain('before insert or update on public.profiles');
    expect(GUARD_SQL).toContain('new.role is distinct from old.role');
    expect(GUARD_SQL).toContain('new.verified is distinct from old.verified');
    expect(GUARD_SQL).toContain('new.is_premium is distinct from old.is_premium');
    expect(GUARD_SQL).not.toContain('profile_visible is distinct from');
  });

  for (const name of [
    'role_admin',
    'role_moderator',
    'premium_true',
    'verified_true',
    'combined_escalation',
    'insert_admin',
  ]) {
    it(`DENIED server-side: ${name}`, () => {
      const outcome = outcomes().get(name);
      expect(outcome, `${name} no reportado\n${proofText.slice(-2000)}`).toBeDefined();
      expect(outcome.verdict, `${name} => ${JSON.stringify(outcome)}`).toBe('DENIED');
      expect(outcome.detail).toContain('PROFILE_PRIVILEGED_FIELD_READONLY');
    });
  }

  it('DENIED: anon no puede actualizar perfiles', () => {
    const outcome = outcomes().get('anon_update');
    expect(outcome?.verdict).toBe('DENIED');
    expect(outcome.detail.toLowerCase()).toContain('permission denied');
  });

  it('DENIED sin efecto: un usuario no puede tocar la fila de otro (RLS)', () => {
    const outcome = outcomes().get('update_other_user');
    expect(outcome?.verdict).toBe('ROWS=');
    expect(outcome.detail).toBe('0');
    const bob = states().find((state) => state.label === 'AFTER_SERVER' && state.user === 'bob');
    expect(bob?.displayName).toBe('Bob');
  });

  it('ALLOWED: edición normal del perfil (display_name)', () => {
    const outcome = outcomes().get('display_name_edit');
    expect(outcome?.verdict).toBe('ALLOWED');
    const alice = states().find((state) => state.label === 'AFTER_SERVER' && state.user === 'alice');
    expect(alice?.displayName).toBe('Alice Editada');
  });

  it('ALLOWED: el dueño puede cambiar profile_visible', () => {
    const outcome = outcomes().get('profile_visible_edit');
    expect(outcome?.verdict).toBe('ALLOWED');
    const alice = states().find((state) => state.label === 'AFTER_CLIENT' && state.user === 'alice');
    expect(alice?.visible).toBe('false');
  });

  it('ALLOWED: INSERT normal (rol por defecto user)', () => {
    expect(outcomes().get('insert_normal')?.verdict).toBe('ALLOWED');
    const carol = states().find((state) => state.label === 'AFTER_SERVER' && state.user === 'carol');
    expect(carol?.role).toBe('user');
  });

  it('rutas legítimas de servidor: service_role y owner sí pueden', () => {
    expect(outcomes().get('service_role_role_change')?.verdict).toBe('ALLOWED');
    expect(outcomes().get('owner_verified_change')?.verdict).toBe('ALLOWED');
    const alice = states().find((state) => state.label === 'AFTER_SERVER' && state.user === 'alice');
    expect(alice?.role).toBe('admin');
    expect(alice?.verified).toBe('true');
    expect(alice?.premium).toBe('false');
  });

  it('estado tras intentos de escalada (antes de rutas servidor)', () => {
    const alice = states().find((state) => state.label === 'AFTER_CLIENT' && state.user === 'alice');
    expect(alice).toMatchObject({
      role: 'user',
      verified: 'false',
      premium: 'false',
    });
    expect(states().some((state) => state.user === 'dave')).toBe(false);
  });
});
