/**
 * CH-01 A5.2 — Contrato estático del ROLLBACK DELTA-AWARE.
 *
 * Demuestra, sin base de datos, que el plan de rollback generado:
 *   * no elimina objetos que existían antes de Step 2;
 *   * restaura exactamente lo reemplazado (policies, funciones, atributos);
 *   * sólo retira membresías realtime que Step 2 añadió;
 *   * aplica FORWARD-FIX por defecto a columnas y a la tabla de receipts;
 *   * falla cerrado si el manifiesto está incompleto o falta evidencia.
 *
 * No ejecuta SQL ni se conecta a nada.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  MANIFEST_SECTIONS,
  MANIFEST_SQL_FILE,
  MIGRATION_FILE,
  RECONCILIATION_DELTA,
  objectKey,
} from '../scripts/ch01-a52-reconciliation-delta.mjs';
import { buildRollbackPlan, mergeCaptures } from '../scripts/ch01-a52-rollback-plan.mjs';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const preDefault = (section) => {
  switch (section) {
    case 'tables':
      return { exists: false, replicaIdentity: null };
    case 'columns':
      return { exists: false, definition: null, notNull: null, default: null };
    case 'constraints':
      return { exists: false, definition: null };
    case 'indexes':
      return { exists: false, definition: null };
    case 'functions':
      return { exists: false, definition: null, owner: null, securityMode: null, grants: [] };
    case 'policies':
      return {
        exists: false,
        command: null,
        roles: [],
        permissive: null,
        using: null,
        withCheck: null,
      };
    case 'rls':
      return { exists: true, enabled: true, forced: false };
    case 'realtime':
      return { exists: false };
    case 'tableGrants':
      return { exists: false, owner: null, grants: [] };
    case 'triggers':
      return { exists: false, definition: null };
    default:
      return {};
  }
};

const postDefault = (section, entry) => {
  switch (section) {
    case 'tables':
      return { exists: true, replicaIdentity: 'f' };
    case 'columns':
      return { exists: true, definition: 'text', notNull: false, default: null };
    case 'constraints':
      return {
        exists: true,
        definition: `FOREIGN KEY (${entry.name.replace(/_fkey$/, '')}) REFERENCES public.profiles(id)`,
      };
    case 'indexes':
      return {
        exists: true,
        definition: `CREATE INDEX ${entry.name} ON public.${entry.table} USING btree (created_at DESC)`,
      };
    case 'functions':
      return entry.step2Action === 'dropped-by-step2'
        ? { exists: false, definition: null, owner: null, securityMode: null, grants: [] }
        : {
            exists: true,
            definition: `CREATE OR REPLACE FUNCTION ${entry.schema}.${entry.name}(${entry.identityArguments}) /* post-step2 */`,
            owner: 'postgres',
            securityMode: 'definer',
            grants: [{ grantee: 'authenticated', privilege: 'EXECUTE', grantable: false }],
          };
    case 'policies':
      return {
        exists: true,
        command: 'SELECT',
        roles: ['authenticated'],
        permissive: 'PERMISSIVE',
        using: '(auth.uid() = user_id)',
        withCheck: null,
      };
    case 'rls':
      return { exists: true, enabled: true, forced: false };
    case 'realtime':
      return { exists: true };
    case 'tableGrants':
      return {
        exists: true,
        owner: 'postgres',
        grants: [{ grantee: 'authenticated', privilege: 'SELECT', grantable: false }],
      };
    case 'triggers':
      return {
        exists: true,
        definition: `CREATE TRIGGER ${entry.name} BEFORE INSERT OR UPDATE ON public.${entry.table} FOR EACH ROW EXECUTE FUNCTION public.protect_profile_system_fields()`,
      };
    default:
      return {};
  }
};

const baseTraffic = {
  cutoverAt: null,
  newBusinessWrites: false,
  receiptsTableBusinessData: false,
  receiptsEvidence: 'audit-log:0-rows-ever',
  evidence: 'pre_traffic',
};

/** Manifiesto sintético completo (cobertura total del delta por construcción). */
const buildManifest = ({ pre = {}, post = {}, traffic = baseTraffic } = {}) => {
  const manifest = {
    manifestVersion: 1,
    projectRef: 'test-ref',
    capturedAt: '2026-10-19T00:00:00.000Z',
    captureSource: 'test',
    migration: MIGRATION_FILE,
    pre: { traffic },
    postStep2: {},
  };
  for (const section of MANIFEST_SECTIONS) {
    manifest.pre[section] = [];
    manifest.postStep2[section] = [];
    for (const declared of RECONCILIATION_DELTA[section]) {
      const key = `${section}:${objectKey(section, declared)}`;
      manifest.pre[section].push({
        ...declared,
        ...preDefault(section, declared),
        ...(pre[key] || {}),
      });
      manifest.postStep2[section].push({
        ...declared,
        ...postDefault(section, declared),
        ...(post[key] || {}),
      });
    }
  }
  return manifest;
};

/** Escenario "remoto de generación previa": buena parte del delta YA existía. */
const legacyManifest = (extra = {}) =>
  buildManifest({
    ...extra,
    pre: {
      'realtime:public.messages': { exists: true },
      'realtime:public.message_reactions': { exists: true },
      'realtime:public.private_messages': { exists: true },
      'realtime:public.room_presence': { exists: true },
      'realtime:public.notifications': { exists: true },
      'indexes:public.messages_room_created_idx': {
        exists: true,
        definition:
          'CREATE INDEX messages_room_created_idx ON public.messages USING btree (room_id, created_at DESC)',
      },
      'constraints:public.messages.messages_author_id_fkey': {
        exists: true,
        definition: 'FOREIGN KEY (author_id) REFERENCES public.profiles(id) ON DELETE CASCADE',
      },
      'functions:public.is_conversation_member(uuid, uuid)': {
        exists: true,
        definition:
          'CREATE OR REPLACE FUNCTION public.is_conversation_member(target_conversation_id uuid, target_user_id uuid) /* pre-step2 */',
        owner: 'postgres',
        securityMode: 'invoker',
        grants: [
          { grantee: 'authenticated', privilege: 'EXECUTE', grantable: false },
          { grantee: 'service_role', privilege: 'EXECUTE', grantable: false },
        ],
      },
      'functions:public.send_private_message(uuid, text, text, text, text, text, text, integer)': {
        exists: true,
        definition:
          'CREATE OR REPLACE FUNCTION public.send_private_message(uuid, text, text, text, text, text, text, integer) /* pre-step2 8-arg */',
        owner: 'postgres',
        securityMode: 'definer',
        grants: [{ grantee: 'authenticated', privilege: 'EXECUTE', grantable: false }],
      },
      'policies:public.messages.messages_select_public': {
        exists: true,
        command: 'SELECT',
        roles: ['anon', 'authenticated'],
        permissive: 'PERMISSIVE',
        using: '(deleted_at IS NULL) AND (room_id IS NOT NULL)',
        withCheck: null,
      },
      ...(extra.pre || {}),
    },
  });

const realtimeDrops = (sql) => {
  const match = sql.match(/foreach v_table in array array\[([^\]]*)\]/);
  if (!match) return [];
  return match[1]
    .split(',')
    .map((value) => value.trim().replace(/^'|'$/g, ''))
    .filter(Boolean);
};

const planOf = (manifest, options) => buildRollbackPlan(manifest, options);
const indexOfSafe = (text, needle) => text.indexOf(needle);
describe('A5.2 rollback delta-aware (static safety)', () => {
  it('realtime: sólo retira tablas que NO eran miembros antes de Step 2', () => {
    const legacy = planOf(legacyManifest());
    expect(legacy.status).toBe('OK');
    expect(realtimeDrops(legacy.sql)).toEqual(['private_message_receipts']);

    const clean = planOf(buildManifest());
    expect(realtimeDrops(clean.sql).sort()).toEqual(
      [
        'message_reactions',
        'messages',
        'notifications',
        'private_message_receipts',
        'private_messages',
        'room_presence',
      ].sort(),
    );
  });

  it('policies: restaura la preexistente con ALTER POLICY y sin drop', () => {
    const { sql } = planOf(legacyManifest());
    expect(sql).toContain('alter policy messages_select_public on public.messages');
    expect(sql).toContain('to "anon", "authenticated"');
    expect(sql).toContain('using ((deleted_at IS NULL) AND (room_id IS NOT NULL))');
    expect(sql).not.toContain('drop policy if exists messages_select_public');
  });

  it('policies: elimina sólo las creadas por Step 2', () => {
    const { sql } = planOf(legacyManifest());
    expect(sql).toContain('drop policy if exists messages_delete_self on public.messages;');
    expect(sql).toContain('drop policy if exists notifications_owner_select on public.notifications;');
  });

  it('funciones: reemplazadas se restauran, creadas se eliminan, retiradas se recrean', () => {
    const { sql, summary } = planOf(legacyManifest());
    expect(sql).toContain('CREATE OR REPLACE FUNCTION public.is_conversation_member');
    expect(sql).not.toContain('drop function if exists public.is_conversation_member');
    expect(sql).toContain(
      'drop function if exists public.send_private_message(uuid, text, text, text, text, text, text, integer, jsonb);',
    );
    expect(sql).toContain('pre-step2 8-arg');
    expect(summary.functionsRestored).toContain(
      'public.send_private_message(uuid, text, text, text, text, text, text, integer)',
    );
  });

  it('funciones: restaura owner y ACL exactos de la versión previa', () => {
    const { sql } = planOf(legacyManifest());
    expect(sql).toContain(
      'revoke all on function public.is_conversation_member(uuid, uuid) from public, anon, authenticated;',
    );
    expect(sql).toContain(
      'grant execute on function public.is_conversation_member(uuid, uuid) to "service_role";',
    );
    expect(sql).toContain('A52_ROLLBACK_DRIFT: ACL de public.is_conversation_member(uuid, uuid)');
  });

  it('índices y constraints preexistentes: nunca se eliminan', () => {
    const { sql } = planOf(legacyManifest());
    expect(sql).not.toContain('drop index if exists public.messages_room_created_idx');
    expect(sql).toContain('preexistente → NO se elimina');
    expect(sql).not.toContain(
      'alter table public.messages drop constraint if exists messages_author_id_fkey',
    );
    expect(sql).toContain(
      'alter table public.private_messages drop constraint if exists private_messages_sender_id_fkey;',
    );
  });

  it('columnas: FORWARD-FIX por defecto, sin ningún drop column', () => {
    const { sql, summary } = planOf(legacyManifest());
    expect(sql).not.toMatch(/drop column/i);
    expect(sql).toContain('FORWARD_FIX_ONLY messages.deleted_at');
    expect(summary.columnsForwardFix.length).toBe(RECONCILIATION_DELTA.columns.length);
  });

  it('columnas: el drop exige evidencia pre-tráfico y flag explícito', () => {
    const manifest = buildManifest({
      traffic: { ...baseTraffic, evidence: 'UNSET', newBusinessWrites: null },
    });
    const refused = planOf(manifest, { allowColumnDrop: true });
    expect(refused.status).toBe('REFUSED');
    expect(refused.sql).toBeNull();
    expect(
      refused.refusals.some((reason) =>
        reason.startsWith('COLUMN_DROP_REQUIRES_PRE_TRAFFIC_EVIDENCE:'),
      ),
    ).toBe(true);

    const withoutFlag = planOf(manifest);
    expect(withoutFlag.status).toBe('OK');
    expect(withoutFlag.sql).not.toMatch(/drop column/i);
  });
  it('columnas preexistentes: restaura default / NOT NULL sin eliminar la columna', () => {
    const manifest = legacyManifest({
      pre: {
        'columns:public.conversations.kind': {
          exists: true,
          definition: 'text',
          notNull: false,
          default: null,
        },
      },
      post: {
        'columns:public.conversations.kind': {
          exists: true,
          definition: 'text',
          notNull: true,
          default: "'direct'::text",
        },
      },
    });
    const { sql } = planOf(manifest);
    expect(sql).toContain('alter table public.conversations alter column kind drop default;');
    expect(sql).toContain('alter table public.conversations alter column kind drop not null;');
    expect(sql).not.toMatch(/drop column if exists kind/i);
  });

  it('tabla receipts: si existía antes de Step 2 NUNCA se elimina', () => {
    const manifest = legacyManifest({
      pre: {
        'tables:public.private_message_receipts': { exists: true, replicaIdentity: 'd' },
      },
      post: {
        'tables:public.private_message_receipts': { exists: true, replicaIdentity: 'f' },
      },
    });
    const { sql } = planOf(manifest, { allowTableDrop: true });
    expect(sql).not.toMatch(/^\s*drop table\b/im);
    expect(sql).toContain('existía antes de Step 2 → NO se elimina nunca');
    expect(sql).toContain(
      'alter table public.private_message_receipts replica identity default;',
    );
  });

  it('tabla receipts: el drop exige evidencia de negocio y de cutover (no un count actual)', () => {
    const noBusinessData = planOf(
      buildManifest({ traffic: { ...baseTraffic, receiptsTableBusinessData: null } }),
      { allowTableDrop: true },
    );
    expect(noBusinessData.status).toBe('REFUSED');
    expect(
      noBusinessData.refusals.some((reason) =>
        reason.startsWith('TABLE_DROP_REQUIRES_NO_BUSINESS_DATA_EVIDENCE:'),
      ),
    ).toBe(true);

    const noCutoverEvidence = planOf(
      buildManifest({ traffic: { ...baseTraffic, receiptsEvidence: null } }),
      { allowTableDrop: true },
    );
    expect(
      noCutoverEvidence.refusals.some((reason) =>
        reason.startsWith('TABLE_DROP_REQUIRES_CUTOVER_EVIDENCE:'),
      ),
    ).toBe(true);

    const withEvidence = planOf(buildManifest(), {
      allowTableDrop: true,
      allowColumnDrop: true,
    });
    expect(withEvidence.status).toBe('OK');
    expect(withEvidence.sql).toContain('drop table if exists public.private_message_receipts;');
  });

  it('RLS: nunca se deshabilita sin ack explícito', () => {
    const manifest = buildManifest({
      pre: { 'rls:public.messages': { exists: true, enabled: false, forced: false } },
    });
    const refused = planOf(manifest);
    expect(refused.status).toBe('REFUSED');
    expect(refused.refusals).toContain('RLS_RESTORE_REQUIRES_ACK:public.messages');

    const acked = planOf(manifest, { ackRlsRestore: true });
    expect(acked.status).toBe('OK');
    expect(acked.sql).toContain('alter table public.messages disable row level security;');
  });

  it('manifiesto incompleto: la cobertura del delta es obligatoria', () => {
    const manifest = buildManifest();
    manifest.pre.policies = manifest.pre.policies.filter(
      (entry) => entry.name !== 'messages_select_public',
    );
    const result = buildRollbackPlan(manifest);
    expect(result.status).toBe('MANIFEST_INVALID');
    expect(result.errors).toContain(
      'MANIFEST_COVERAGE_PRE:policies:public.messages.messages_select_public',
    );
  });

  it('post-Step2 incoherente con el delta: se rechaza el plan', () => {
    const manifest = buildManifest({
      post: { 'policies:public.messages.messages_select_public': { exists: false } },
    });
    const result = buildRollbackPlan(manifest);
    expect(result.status).toBe('MANIFEST_INVALID');
    expect(result.errors).toContain(
      'MANIFEST_POST_EXPECTED_PRESENT:public.messages.messages_select_public',
    );
  });

  it('el plan generado es transaccional y falla cerrado con guardas de drift', () => {
    const { sql } = planOf(legacyManifest());
    expect(sql).toContain('begin;');
    expect(sql.trimEnd().endsWith('commit;')).toBe(true);
    expect((sql.match(/^commit;/gm) || []).length).toBe(1);
    expect(sql).toContain('A52_ROLLBACK_DRIFT');
    expect(sql).not.toMatch(/^rollback;/im);
  });
  it('SQL de captura: 100% lectura y cobertura del delta', () => {
    const sql = read(MANIFEST_SQL_FILE);
    const executable = sql
      .split(/\r?\n/)
      .map((line) => line.replace(/--.*$/, ''))
      .join('\n');
    expect(executable).not.toMatch(
      /\b(insert|update|delete|alter|create|drop|truncate|grant|revoke|call|copy|vacuum|do)\b/i,
    );
    expect(executable).toContain('with params as');
    for (const section of MANIFEST_SECTIONS) {
      for (const entry of RECONCILIATION_DELTA[section]) {
        expect(sql).toContain(entry.name || entry.table);
      }
    }
    expect(sql).toContain('pg_publication_tables');
    expect(sql).toContain('pg_get_functiondef');
    expect(sql).toContain('pg_policies');
    expect(sql).toContain('relforcerowsecurity');
    expect(sql).toContain('aclexplode');
  });

  it('mergeCaptures une pre + post en un manifiesto completo', () => {
    const source = buildManifest();
    const merged = mergeCaptures(
      {
        projectRef: 'test-ref',
        capturedAt: 'pre',
        captureSource: 'test',
        sections: source.pre,
      },
      { projectRef: 'test-ref', capturedAt: 'post', sections: source.postStep2 },
    );
    expect(merged.migration).toBe(MIGRATION_FILE);
    expect(buildRollbackPlan(merged).status).toBe('OK');
    expect(() =>
      mergeCaptures({ capturePhase: 'post_step2', sections: source.pre }, { sections: source.postStep2 }),
    ).toThrow(/CAPTURE_PHASE_MISMATCH:pre/);
  });

  it('rollback: retira la guarda de perfiles en orden trigger → función', () => {
    const { sql, summary } = planOf(legacyManifest());
    expect(summary.triggersDropped).toContain('profiles.profiles_protect_system_fields');
    expect(sql).toContain('drop trigger if exists profiles_protect_system_fields on public.profiles;');
    expect(sql).toContain('drop function if exists public.protect_profile_system_fields();');
    expect(indexOfSafe(sql, 'drop trigger if exists profiles_protect_system_fields')).toBeLessThan(
      indexOfSafe(sql, 'drop function if exists public.protect_profile_system_fields'),
    );
  });

  it('rollback: restaura una guarda preexistente con definición distinta', () => {
    const manifest = legacyManifest({
      pre: {
        'triggers:public.profiles.profiles_protect_system_fields': {
          exists: true,
          definition:
            'CREATE TRIGGER profiles_protect_system_fields BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.old_guard()',
        },
      },
    });
    const { sql, summary } = planOf(manifest);
    expect(summary.triggersRestored).toContain('profiles.profiles_protect_system_fields');
    expect(sql).toContain('EXECUTE FUNCTION public.old_guard()');
  });

  it('documento de rollback: contiene las secciones y la regla delta-aware', () => {
    const doc = read('docs/CH01_A5_2_RECONCILIATION_ROLLBACK_PLAN.md');
    for (const heading of [
      'Exact pre-state manifest design',
      'Delta-aware rollback matrix',
      'Objects created vs replaced vs pre-existing',
      'Realtime restoration semantics',
      'Policy restoration semantics',
      'Function restoration semantics',
      'Post-commit traffic decision gate',
    ]) {
      expect(doc).toContain(heading);
    }
    expect(doc).toContain('FORWARD_FIX');
    expect(doc).toContain('was_member_before_step2');
    expect(doc).toContain('scripts/ch01-a52-rollback-plan.mjs');
  });
});
