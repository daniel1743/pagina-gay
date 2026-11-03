/**
 * CH-01 A5.2 — GENERADOR LOCAL DEL PLAN DE ROLLBACK DELTA-AWARE.
 *
 * Convierte un MANIFIESTO DE ESTADO EXACTO (capturado en read-only antes y
 * después de Step 2) en un SQL de rollback que revierte **sólo el delta**.
 *
 * Reglas invariantes (ver docs/CH01_A5_2_RECONCILIATION_ROLLBACK_PLAN.md):
 *   * Nunca elimina un objeto que existía antes de Step 2.
 *   * Restaura EXACTAMENTE lo reemplazado (definición, owner, security, grants).
 *   * Realtime: retira una tabla de la publicación sólo si
 *     `was_member_before_step2 = false` (es decir `exists = false` en
 *     `pre.realtime`) y Step 2 la añadió.
 *   * Columnas / tabla de receipts: FORWARD-FIX por defecto; el drop exige
 *     evidencia de "sin tráfico nuevo" + flag explícito.
 *   * Fallo cerrado: si el manifiesto está incompleto o no cuadra con el delta,
 *     NO se genera plan (exit 2). Si se piden operaciones destructivas sin
 *     evidencia, NO se genera plan (exit 3).
 *
 * Este script NO se conecta a ninguna base de datos, NO ejecuta SQL y NO
 * escribe nada salvo el archivo de salida indicado por el operador.
 *
 * Uso:
 *   node scripts/ch01-a52-rollback-plan.mjs --pre=pre.json --post=post.json
 *   node scripts/ch01-a52-rollback-plan.mjs --manifest=manifest.json --out=rollback.sql
 *   (flags destructivos, todos OFF por defecto)
 *     --allow-column-drop --allow-table-drop --ack-rls-restore
 *
 * Exit: 0 = plan generado, 2 = manifiesto inválido/incompleto,
 *       3 = operación destructiva rechazada, 4 = uso incorrecto.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  MANIFEST_SECTIONS,
  MANIFEST_SQL_FILE,
  MANIFEST_VERSION,
  MIGRATION_FILE,
  PUBLICATION,
  RECONCILIATION_DELTA,
  deltaFingerprint,
  objectKey,
} from './ch01-a52-reconciliation-delta.mjs';

const MANIFEST_SQL_SOURCE = MANIFEST_SQL_FILE;

const lit = (value) => `'${String(value ?? '').replace(/'/g, "''")}'`;
const normalizeSql = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
/** Normaliza una definición en SQL para comparaciones de drift estables. */
const normalized = (expression) =>
  `btrim(regexp_replace(coalesce(${expression}, ''), '\\s+', ' ', 'g'))`;
const rel = (entry) => lit(`${entry.schema}.${entry.table}`);
const regproc = (entry) => lit(`${entry.schema}.${entry.name}(${entry.identityArguments})`);
const signature = (entry) => `${entry.schema}.${entry.name}(${entry.identityArguments})`;

const PRE_PAYLOAD = {
  tables: ['replicaIdentity'],
  columns: ['definition'],
  constraints: ['definition'],
  indexes: ['definition'],
  functions: ['definition', 'owner', 'securityMode', 'grants'],
  policies: ['command', 'roles', 'permissive', 'using', 'withCheck'],
  rls: ['enabled', 'forced'],
  realtime: [],
  tableGrants: ['grants'],
  triggers: ['definition'],
};

const POST_PAYLOAD = {
  tables: ['replicaIdentity'],
  columns: ['definition'],
  constraints: ['definition'],
  indexes: ['definition'],
  functions: ['definition'],
  policies: ['command', 'roles', 'permissive', 'using', 'withCheck'],
  rls: ['enabled', 'forced'],
  realtime: [],
  tableGrants: ['grants'],
  triggers: ['definition'],
};

const ARRAY_PAYLOAD_FIELDS = new Set(['roles', 'grants']);
const checkPayload = (entry, fields, key, phase, errors) => {
  for (const field of fields) {
    if (entry[field] === undefined) {
      errors.push(`MANIFEST_${phase}_PAYLOAD_MISSING:${key}:${field}`);
      continue;
    }
    if (ARRAY_PAYLOAD_FIELDS.has(field) && !Array.isArray(entry[field])) {
      errors.push(`MANIFEST_${phase}_PAYLOAD_NOT_ARRAY:${key}:${field}`);
    }
  }
};

const indexByKey = (section, entries, errors) => {
  const map = new Map();
  if (entries === undefined || entries === null) {
    errors.push(`MANIFEST_MISSING_SECTION:${section}`);
    return map;
  }
  if (!Array.isArray(entries)) {
    errors.push(`MANIFEST_SECTION_NOT_ARRAY:${section}`);
    return map;
  }
  for (const entry of entries) {
    try {
      map.set(objectKey(section, entry), entry);
    } catch {
      errors.push(`MANIFEST_MALFORMED_ENTRY:${section}`);
    }
  }
  return map;
};

/**
 * Valida estructura + COBERTURA del delta + payloads necesarios.
 * Devuelve una lista de errores; lista vacía = manifiesto utilizable.
 */
export function validateManifest(manifest) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    return ['MANIFEST_NOT_AN_OBJECT'];
  }
  if (manifest.manifestVersion !== MANIFEST_VERSION) {
    errors.push('MANIFEST_VERSION_UNSUPPORTED');
  }
  for (const field of [
    'projectRef',
    'capturedAt',
    'captureSource',
    'migration',
    'pre',
    'postStep2',
  ]) {
    if (!manifest[field]) errors.push(`MANIFEST_MISSING_FIELD:${field}`);
  }
  if (manifest.migration && manifest.migration !== MIGRATION_FILE) {
    errors.push(`MANIFEST_MIGRATION_MISMATCH:${manifest.migration}`);
  }
  if (!manifest.pre || !manifest.postStep2) return errors;
  if (!manifest.pre.traffic || typeof manifest.pre.traffic !== 'object') {
    errors.push('MANIFEST_MISSING_FIELD:pre.traffic');
  }

  for (const section of MANIFEST_SECTIONS) {
    const preMap = indexByKey(section, manifest.pre[section], errors);
    const postMap = indexByKey(section, manifest.postStep2[section], errors);
    for (const declared of RECONCILIATION_DELTA[section] || []) {
      const key = objectKey(section, declared);
      const pre = preMap.get(key);
      const post = postMap.get(key);
      if (!pre) {
        errors.push(`MANIFEST_COVERAGE_PRE:${section}:${key}`);
      } else if (typeof pre.exists !== 'boolean') {
        errors.push(`MANIFEST_PRE_EXISTS_NOT_BOOLEAN:${key}`);
      } else if (pre.exists) {
        checkPayload(pre, PRE_PAYLOAD[section], key, 'PRE', errors);
      }
      if (!post) {
        errors.push(`MANIFEST_COVERAGE_POST:${section}:${key}`);
      } else if (typeof post.exists !== 'boolean') {
        errors.push(`MANIFEST_POST_EXISTS_NOT_BOOLEAN:${key}`);
      } else if (declared.step2Action === 'dropped-by-step2' && post.exists !== false) {
        errors.push(`MANIFEST_POST_EXPECTED_ABSENT:${key}`);
      } else if (declared.step2Action !== 'dropped-by-step2' && post.exists !== true) {
        errors.push(`MANIFEST_POST_EXPECTED_PRESENT:${key}`);
      } else if (post.exists) {
        checkPayload(post, POST_PAYLOAD[section], key, 'POST', errors);
      }
    }
  }
  return errors;
}

const grantTarget = (grantee) => (grantee === 'PUBLIC' ? 'public' : `"${grantee}"`);
const aclKeys = (grants) =>
  (grants || [])
    .map((grant) => `${grant.grantee}:${grant.privilege}:${grant.grantable === true}`)
    .sort()
    .join(',');
const aclRestore = (target, grants) => {
  const lines = [`revoke all on ${target} from public, anon, authenticated;`];
  for (const grant of grants || []) {
    const privilege = String(grant.privilege).toLowerCase();
    lines.push(
      `grant ${privilege} on ${target} to ${grantTarget(grant.grantee)}${
        grant.grantable ? ' with grant option' : ''
      };`,
    );
  }
  return lines;
};
/** Agregado estable de ACL (mismo formato que la captura del manifiesto). */
const aclQuery = (kind, oidExpression) => `select coalesce(string_agg(t.k, ',' order by t.k), '')
      from (
        select case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end
               || ':' || a.privilege_type || ':' ||
               case when a.is_grantable then 'true' else 'false' end as k
        from ${kind === 'r' ? 'pg_class c' : 'pg_proc p'}
        cross join lateral aclexplode(coalesce(
          ${kind === 'r' ? 'c.relacl' : 'p.proacl'},
          acldefault('${kind}', ${kind === 'r' ? 'c.relowner' : 'p.proowner'})
        )) a
        where ${kind === 'r' ? 'c.oid' : 'p.oid'} = ${oidExpression}
      ) t`;
/** Guard de ACL: compara la ACL viva con la capturada tras Step 2. */
const aclGuard = (kind, oidExpression, expectedKeys, label) =>
  `if (${aclQuery(kind, oidExpression)}) is distinct from ${lit(expectedKeys)} then
    raise exception 'A52_ROLLBACK_DRIFT: ACL de ${label} difiere del snapshot post-Step2';
  end if;`;

const policyBody = (entry) => {
  const parts = [`create policy ${entry.name} on ${entry.schema}.${entry.table}`];
  if (String(entry.permissive || 'PERMISSIVE').toUpperCase() === 'RESTRICTIVE') {
    parts.push('as restrictive');
  }
  parts.push(`for ${String(entry.command).toLowerCase()}`);
  const roles = (entry.roles || []).map((role) => (role === 'public' ? 'public' : `"${role}"`));
  if (roles.length) parts.push(`to ${roles.join(', ')}`);
  if (entry.using !== null && entry.using !== undefined) parts.push(`using (${entry.using})`);
  if (entry.withCheck !== null && entry.withCheck !== undefined) {
    parts.push(`with check (${entry.withCheck})`);
  }
  return `${parts.join(' ')};`;
};

const replicaIdentitySql = (value) => {
  switch (value) {
    case 'd':
      return 'replica identity default';
    case 'f':
      return 'replica identity full';
    case 'n':
      return 'replica identity nothing';
    default:
      return null;
  }
};

const quoteRole = (role) => `"${String(role).replace(/"/g, '""')}"`;
/** `pg_get_functiondef` devuelve una sentencia completa; se sella con `;`. */
const normalizeSqlDefinition = (definition) => {
  const text = String(definition ?? '').trim();
  return text.endsWith(';') ? text : `${text};`;
};

/**
 * Construye el plan. Función pura: no toca red, disco ni base de datos.
 * @returns {{status:'OK'|'MANIFEST_INVALID'|'REFUSED', sql:string|null, errors:string[], refusals:string[], summary:object}}
 */
export function buildRollbackPlan(manifest, options = {}) {
  const { allowColumnDrop = false, allowTableDrop = false, ackRlsRestore = false } = options;
  const summary = {
    realtimePreserved: [],
    realtimeDropped: [],
    functionsDropped: [],
    functionsRestored: [],
    functionsUnchanged: [],
    triggersDropped: [],
    triggersRestored: [],
    policiesDropped: [],
    policiesRestored: [],
    policiesUnchanged: [],
    indexesDropped: [],
    indexesRestored: [],
    constraintsDropped: [],
    constraintsRestored: [],
    rlsRestored: [],
    columnsDropped: [],
    columnsForwardFix: [],
    columnsAttributesRestored: [],
    tableDropped: null,
    tableForwardFix: null,
    grantsRestored: [],
  };
  const errors = validateManifest(manifest);
  if (errors.length) {
    return { status: 'MANIFEST_INVALID', sql: null, errors, refusals: [], summary };
  }

  const preMaps = {};
  const postMaps = {};
  for (const section of MANIFEST_SECTIONS) {
    preMaps[section] = indexByKey(section, manifest.pre[section], []);
    postMaps[section] = indexByKey(section, manifest.postStep2[section], []);
  }
  const preOf = (section, declared) => preMaps[section].get(objectKey(section, declared));
  const postOf = (section, declared) => postMaps[section].get(objectKey(section, declared));

  const traffic = manifest.pre.traffic || {};
  const preTraffic = traffic.evidence === 'pre_traffic' && traffic.newBusinessWrites === false;

  const guards = [];
  const body = [];
  const refusals = [];
  // Los DROP FUNCTION de firmas creadas por Step 2 se difieren hasta después de
  // retirar las policies que dependen de ellas (p. ej. is_conversation_member).
  const pendingFunctionDrops = [];

  // ───────────────────────────── 1. REALTIME ─────────────────────────────
  body.push('-- 1) REALTIME — sólo se retira lo que Step 2 añadió');
  const preserved = RECONCILIATION_DELTA.realtime.filter(
    (declared) => preOf('realtime', declared).exists === true,
  );
  const removable = RECONCILIATION_DELTA.realtime.filter(
    (declared) => preOf('realtime', declared).exists === false && postOf('realtime', declared).exists,
  );
  body.push(
    `--    preservadas (was_member_before_step2 = true): ${
      preserved.map((entry) => entry.table).join(', ') || '(ninguna)'
    }`,
  );
  body.push(
    `--    retirables (was_member_before_step2 = false): ${
      removable.map((entry) => entry.table).join(', ') || '(ninguna)'
    }`,
  );
  if (removable.length) {
    body.push('do $$');
    body.push('declare');
    body.push('  v_table text;');
    body.push('begin');
    body.push(`  if exists (select 1 from pg_publication where pubname = ${lit(PUBLICATION)}) then`);
    body.push(
      `    foreach v_table in array array[${removable
        .map((entry) => lit(entry.table))
        .join(', ')}] loop`,
    );
    body.push(
      `      if exists (select 1 from pg_publication_tables where pubname = ${lit(
        PUBLICATION,
      )} and schemaname = ${lit('public')} and tablename = v_table) then`,
    );
    body.push(
      `        execute format('alter publication ${PUBLICATION} drop table public.%I', v_table);`,
    );
    body.push('      end if;');
    body.push('    end loop;');
    body.push('  end if;');
    body.push('end $$;');
  }
  summary.realtimePreserved = preserved.map((entry) => entry.table);
  summary.realtimeDropped = removable.map((entry) => entry.table);
  body.push('');
  // ──────────────────────────── 1b. TRIGGERS ─────────────────────────────
  body.push('-- 1b) TRIGGERS — se eliminan antes que sus funciones (dependencia)');
  for (const declared of RECONCILIATION_DELTA.triggers) {
    const pre = preOf('triggers', declared);
    const post = postOf('triggers', declared);
    const label = `${declared.table}.${declared.name}`;
    const driftGuard = `if ${normalized(
      `(select pg_get_triggerdef(t.oid) from pg_trigger t where t.tgrelid = to_regclass(${rel(
        declared,
      )}) and t.tgname = ${lit(declared.name)} and not t.tgisinternal)`,
    )} is distinct from ${lit(normalizeSql(post.definition))} then
    raise exception 'A52_ROLLBACK_DRIFT: trigger ${label} difiere del snapshot post-Step2';
  end if;`;

    if (pre.exists === false) {
      guards.push(driftGuard);
      body.push(
        `drop trigger if exists ${declared.name} on ${declared.schema}.${declared.table};`,
      );
      summary.triggersDropped.push(label);
      continue;
    }
    if (normalizeSql(pre.definition) === normalizeSql(post.definition)) {
      body.push(`-- ${label}: preexistente e idéntico tras Step 2 → sin cambios`);
      continue;
    }
    guards.push(driftGuard);
    body.push(`-- ${label}: preexistente con otra definición → se restaura la previa exacta`);
    body.push(`drop trigger if exists ${declared.name} on ${declared.schema}.${declared.table};`);
    body.push(normalizeSqlDefinition(pre.definition));
    summary.triggersRestored.push(label);
  }
  body.push('');

  // ───────────────────────────── 2. FUNCIONES ────────────────────────────
  body.push('-- 2) FUNCIONES — firmas exactas; se restaura la definición previa exacta');
  for (const declared of RECONCILIATION_DELTA.functions) {
    const pre = preOf('functions', declared);
    const post = postOf('functions', declared);
    const label = signature(declared);
    const driftGuard = `if ${normalized(
      `pg_get_functiondef(to_regprocedure(${regproc(declared)}))`,
    )} is distinct from ${lit(normalizeSql(post.definition))} then
    raise exception 'A52_ROLLBACK_DRIFT: ${label} difiere del snapshot post-Step2';
  end if;`;

    if (declared.step2Action === 'dropped-by-step2') {
      if (pre.exists === false) {
        summary.functionsUnchanged.push(label);
        body.push(`-- ${label}: ausente antes de Step 2 → nada que restaurar`);
        continue;
      }
      guards.push(`if to_regprocedure(${regproc(declared)}) is not null then
    raise exception 'A52_ROLLBACK_DRIFT: ${label} debería estar ausente (Step 2 lo retiró)';
  end if;`);
      body.push(`-- ${label}: RETIRADA por Step 2 → se recrea exacta desde el manifiesto`);
      body.push(normalizeSqlDefinition(pre.definition));
      body.push(`alter function ${label} owner to ${quoteRole(pre.owner)};`);
      body.push(...aclRestore(`function ${label}`, pre.grants));
      summary.functionsRestored.push(label);
      continue;
    }

    if (pre.exists === false) {
      guards.push(driftGuard);
      body.push(`-- ${label}: NO existía antes de Step 2 → se elimina`);
      pendingFunctionDrops.push(`drop function if exists ${label};`);
      summary.functionsDropped.push(label);
      continue;
    }

    const sameDefinition = normalizeSql(pre.definition) === normalizeSql(post.definition);
    const sameOwner = pre.owner === post.owner;
    const sameAcl = aclKeys(pre.grants) === aclKeys(post.grants);
    if (sameDefinition && sameOwner && sameAcl) {
      summary.functionsUnchanged.push(label);
      body.push(`-- ${label}: preexistente e idéntica tras Step 2 → sin cambios`);
      continue;
    }
    guards.push(driftGuard);
    body.push(`-- ${label}: REEMPLAZADA por Step 2 → se restaura la versión previa exacta`);
    if (!sameDefinition) body.push(normalizeSqlDefinition(pre.definition));
    if (!sameOwner) body.push(`alter function ${label} owner to ${quoteRole(pre.owner)};`);
    if (!sameAcl) {
      guards.push(
        aclGuard('f', `to_regprocedure(${regproc(declared)})`, aclKeys(post.grants), label),
      );
      body.push(...aclRestore(`function ${label}`, pre.grants));
    }
    summary.functionsRestored.push(label);
  }
  body.push('');
  // ───────────────────────────── 3. POLICIES ─────────────────────────────
  body.push('-- 3) POLICIES — created → drop; replaced → restauración exacta');
  for (const declared of RECONCILIATION_DELTA.policies) {
    const pre = preOf('policies', declared);
    const post = postOf('policies', declared);
    const label = `${declared.table}.${declared.name}`;
    const driftGuard = `if not exists (
    select 1 from pg_policies
    where schemaname = ${lit(declared.schema)}
      and tablename = ${lit(declared.table)}
      and policyname = ${lit(declared.name)}
      and cmd = ${lit(post.command)}
      and array_to_string(array(select unnest(roles) order by 1), ',') = ${lit([...(post.roles || [])].sort().join(','))}
      and ${normalized('qual')} = ${normalized(lit(post.using ?? ''))}
      and ${normalized('with_check')} = ${normalized(lit(post.withCheck ?? ''))}
  ) then
    raise exception 'A52_ROLLBACK_DRIFT: policy ${label} difiere del snapshot post-Step2';
  end if;`;

    if (pre.exists === false) {
      guards.push(driftGuard);
      body.push(`drop policy if exists ${declared.name} on ${declared.schema}.${declared.table};`);
      summary.policiesDropped.push(label);
      continue;
    }

    const identical =
      pre.command === post.command &&
      (pre.roles || []).join(',') === (post.roles || []).join(',') &&
      (pre.using ?? '') === (post.using ?? '') &&
      (pre.withCheck ?? '') === (post.withCheck ?? '') &&
      (pre.permissive ?? 'PERMISSIVE') === (post.permissive ?? 'PERMISSIVE');
    if (identical) {
      body.push(`-- ${label}: preexistente e idéntica tras Step 2 → sin cambios`);
      summary.policiesUnchanged.push(label);
      continue;
    }

    guards.push(driftGuard);
    const alterable =
      pre.command === post.command &&
      (pre.permissive ?? 'PERMISSIVE') === (post.permissive ?? 'PERMISSIVE') &&
      (pre.using === null) === (post.using === null) &&
      (pre.withCheck === null) === (post.withCheck === null);

    if (alterable) {
      // `alter policy` restaura sin eliminar el objeto preexistente.
      body.push(`-- ${label}: preexistente MODIFICADA por Step 2 → ALTER POLICY (sin drop)`);
      const clauses = [`alter policy ${declared.name} on ${declared.schema}.${declared.table}`];
      if ((pre.roles || []).join(',') !== (post.roles || []).join(',')) {
        const restoredRoles = (pre.roles || []).map((role) =>
          role === 'public' ? 'public' : `"${role}"`,
        );
        clauses.push(`  to ${restoredRoles.join(', ')}`);
      }
      if ((pre.using ?? '') !== (post.using ?? '')) {
        clauses.push(`  using (${pre.using})`);
      }
      if ((pre.withCheck ?? '') !== (post.withCheck ?? '')) {
        clauses.push(`  with check (${pre.withCheck})`);
      }
      body.push(`${clauses.join('\n')};`);
      summary.policiesRestored.push(label);
      continue;
    }

    // Cambia comando / permissive / nulabilidad de USING: ALTER no alcanza.
    body.push(
      `-- ${label}: preexistente REEMPLAZADA (forma no alterable) → drop+create EXACTO en la misma transacción`,
    );
    body.push(`drop policy if exists ${declared.name} on ${declared.schema}.${declared.table};`);
    body.push(policyBody(pre));
    summary.policiesRestored.push(label);
  }
  body.push('');

  if (pendingFunctionDrops.length) {
    body.push('-- 2b) FUNCIONES CREADAS POR STEP 2 — se eliminan tras retirar policies dependientes');
    body.push(...pendingFunctionDrops);
    body.push('');
  }

  // ─────────────────────── 4. GRANTS DE TABLA ────────────────────────────
  body.push('-- 4) ACL DE TABLA — Step 2 revoca insert/update/delete a authenticated');
  for (const declared of RECONCILIATION_DELTA.tableGrants) {
    const pre = preOf('tableGrants', declared);
    const post = postOf('tableGrants', declared);
    const label = `${declared.schema}.${declared.table}`;
    if (pre.exists === false) {
      body.push(`-- ${label}: tabla ausente antes de Step 2 → no hay ACL que restaurar`);
      continue;
    }
    if (aclKeys(pre.grants) === aclKeys(post.grants)) {
      body.push(`-- ${label}: ACL idéntica tras Step 2 → sin cambios`);
      continue;
    }
    guards.push(aclGuard('r', `to_regclass(${rel(declared)})`, aclKeys(post.grants), label));
    body.push(`-- ${label}: se restaura la ACL previa exacta`);
    body.push(...aclRestore(`table ${declared.schema}.${declared.table}`, pre.grants));
    summary.grantsRestored.push(label);
  }
  body.push('');
  // ───────────────────────────── 5. ÍNDICES ──────────────────────────────
  body.push('-- 5) ÍNDICES — sólo se eliminan los creados por Step 2');
  for (const declared of RECONCILIATION_DELTA.indexes) {
    const pre = preOf('indexes', declared);
    const post = postOf('indexes', declared);
    const label = `${declared.schema}.${declared.name}`;
    const driftGuard = `if ${normalized(
      `pg_get_indexdef(to_regclass(${lit(label)}))`,
    )} is distinct from ${lit(normalizeSql(post.definition))} then
    raise exception 'A52_ROLLBACK_DRIFT: índice ${label} difiere del snapshot post-Step2';
  end if;`;

    if (pre.exists === false) {
      guards.push(driftGuard);
      body.push(`drop index if exists ${declared.schema}.${declared.name};`);
      summary.indexesDropped.push(label);
      continue;
    }
    if (normalizeSql(pre.definition) === normalizeSql(post.definition)) {
      body.push(`-- ${label}: preexistente e idéntico tras Step 2 → sin cambios`);
      continue;
    }
    body.push(
      `-- ${label}: preexistente → NO se elimina (Step 2 sólo crea si no existe); ` +
        'la diferencia de definición es ajena al delta A5.2 y queda fuera de este rollback',
    );
    summary.indexesPreserved = summary.indexesPreserved || [];
    summary.indexesPreserved.push(label);
  }
  body.push('');

  // ─────────────────────────── 6. CONSTRAINTS ────────────────────────────
  body.push('-- 6) CONSTRAINTS — sólo se eliminan las creadas por Step 2');
  for (const declared of RECONCILIATION_DELTA.constraints) {
    const pre = preOf('constraints', declared);
    const post = postOf('constraints', declared);
    const label = `${declared.table}.${declared.name}`;
    const driftGuard = `if ${normalized(
      `(select pg_get_constraintdef(c.oid) from pg_constraint c where c.conrelid = to_regclass(${rel(
        declared,
      )}) and c.conname = ${lit(declared.name)})`,
    )} is distinct from ${lit(normalizeSql(post.definition))} then
    raise exception 'A52_ROLLBACK_DRIFT: constraint ${label} difiere del snapshot post-Step2';
  end if;`;

    if (pre.exists === false) {
      guards.push(driftGuard);
      body.push(
        `alter table ${declared.schema}.${declared.table} drop constraint if exists ${declared.name};`,
      );
      summary.constraintsDropped.push(label);
      continue;
    }
    if (normalizeSql(pre.definition) === normalizeSql(post.definition)) {
      body.push(`-- ${label}: preexistente e idéntica tras Step 2 → sin cambios`);
      continue;
    }
    body.push(
      `-- ${label}: preexistente → NO se elimina (Step 2 sólo añade si falta); ` +
        'la diferencia de definición es ajena al delta A5.2 y queda fuera de este rollback',
    );
    summary.constraintsPreserved = summary.constraintsPreserved || [];
    summary.constraintsPreserved.push(label);
  }
  body.push('');

  // ─────────────────────────────── 7. RLS ────────────────────────────────
  body.push('-- 7) RLS — restaura enabled / forced previos (exactitud de estado)');
  for (const declared of RECONCILIATION_DELTA.rls) {
    const pre = preOf('rls', declared);
    const post = postOf('rls', declared);
    const label = `${declared.schema}.${declared.table}`;
    if (pre.exists === false) {
      body.push(`-- ${label}: tabla ausente antes de Step 2 → no hay RLS previo que restaurar`);
      continue;
    }
    if (pre.enabled === post.enabled && pre.forced === post.forced) {
      body.push(`-- ${label}: RLS sin cambios → no se toca`);
      continue;
    }
    if (pre.enabled === false && post.enabled === true && !ackRlsRestore) {
      refusals.push(`RLS_RESTORE_REQUIRES_ACK:${label}`);
      continue;
    }
    guards.push(`if (select relrowsecurity from pg_class where oid = to_regclass(${rel(
      declared,
    )})) is distinct from ${post.enabled}
   or (select relforcerowsecurity from pg_class where oid = to_regclass(${rel(
     declared,
   )})) is distinct from ${post.forced} then
    raise exception 'A52_ROLLBACK_DRIFT: RLS de ${label} difiere del snapshot post-Step2';
  end if;`);
    body.push(`-- ${label}: RLS vuelve a enabled=${pre.enabled}, forced=${pre.forced}`);
    if (pre.enabled !== post.enabled) {
      body.push(
        `alter table ${label} ${pre.enabled ? 'enable' : 'disable'} row level security;`,
      );
    }
    if (pre.forced !== post.forced) {
      body.push(`alter table ${label} ${pre.forced ? 'force' : 'no force'} row level security;`);
    }
    summary.rlsRestored.push(label);
  }
  body.push('');
  // ───────────────────────────── 8. COLUMNAS ─────────────────────────────
  body.push('-- 8) COLUMNAS — FORWARD-FIX por defecto; las preexistentes nunca se eliminan');
  for (const declared of RECONCILIATION_DELTA.columns) {
    const pre = preOf('columns', declared);
    const post = postOf('columns', declared);
    const label = `${declared.table}.${declared.name}`;
    const columnGuard = (expectedDefinition) => `if ${normalized(
      `(select format_type(a.atttypid, a.atttypmod) from pg_attribute a where a.attrelid = to_regclass(${rel(
        declared,
      )}) and a.attname = ${lit(declared.name)} and a.attnum > 0 and not a.attisdropped)`,
    )} is distinct from ${lit(normalizeSql(expectedDefinition))} then
    raise exception 'A52_ROLLBACK_DRIFT: columna ${label} difiere del snapshot post-Step2';
  end if;`;

    if (pre.exists === true) {
      const preDefault = normalizeSql(pre.default ?? '');
      const postDefault = normalizeSql(post.default ?? '');
      const notNullSame = Boolean(pre.notNull) === Boolean(post.notNull);
      const defaultSame = preDefault === postDefault;
      if (notNullSame && defaultSame) {
        body.push(`-- ${label}: preexistente sin cambios de atributos → no se toca`);
        continue;
      }
      guards.push(columnGuard(post.definition));
      body.push(`-- ${label}: preexistente con atributos modificados por Step 2 → se restauran`);
      if (!defaultSame) {
        body.push(
          preDefault === ''
            ? `alter table ${declared.schema}.${declared.table} alter column ${declared.name} drop default;`
            : `alter table ${declared.schema}.${declared.table} alter column ${declared.name} set default ${preDefault};`,
        );
      }
      if (!notNullSame) {
        body.push(
          `alter table ${declared.schema}.${declared.table} alter column ${declared.name} ${
            pre.notNull ? 'set not null' : 'drop not null'
          };`,
        );
      }
      summary.columnsAttributesRestored.push(label);
      continue;
    }

    if (!allowColumnDrop) {
      summary.columnsForwardFix.push(label);
      body.push(`-- FORWARD_FIX_ONLY ${label}: creada por Step 2; no se elimina por defecto`);
      continue;
    }
    if (!preTraffic) {
      refusals.push(`COLUMN_DROP_REQUIRES_PRE_TRAFFIC_EVIDENCE:${label}`);
      continue;
    }
    guards.push(columnGuard(post.definition));
    body.push(`-- ${label}: creada por Step 2 + evidencia pre-tráfico → se elimina`);
    body.push(
      `alter table ${declared.schema}.${declared.table} drop column if exists ${declared.name};`,
    );
    summary.columnsDropped.push(label);
  }
  body.push('');

  // ────────────────────────── 9. TABLAS DEL DELTA ────────────────────────
  body.push('-- 9) TABLAS — sólo se elimina la tabla creada por Step 2 y sólo con evidencia');
  for (const declared of RECONCILIATION_DELTA.tables) {
    const pre = preOf('tables', declared);
    const post = postOf('tables', declared);
    const label = `${declared.schema}.${declared.name}`;
    if (pre.exists === true) {
      body.push(`-- ${label}: existía antes de Step 2 → NO se elimina nunca`);
      const preReplica = replicaIdentitySql(pre.replicaIdentity);
      if (pre.replicaIdentity === post.replicaIdentity) {
        body.push(`-- ${label}: replica identity sin cambios → no se toca`);
        continue;
      }
      if (!preReplica) {
        refusals.push(`REPLICA_IDENTITY_MANUAL_RESTORE_REQUIRED:${label}:${pre.replicaIdentity}`);
        continue;
      }
      guards.push(`if (select relreplident from pg_class where oid = to_regclass(${rel(
        declared,
      )})) is distinct from ${lit(post.replicaIdentity)} then
    raise exception 'A52_ROLLBACK_DRIFT: replica identity de ${label} difiere del snapshot post-Step2';
  end if;`);
      body.push(`alter table ${label} ${preReplica};`);
      continue;
    }

    if (!allowTableDrop) {
      summary.tableForwardFix = label;
      body.push(
        `-- FORWARD_FIX_ONLY ${label}: ausente antes de Step 2, pero el drop exige autorización explícita`,
      );
      continue;
    }
    if (!preTraffic) {
      refusals.push(`TABLE_DROP_REQUIRES_PRE_TRAFFIC_EVIDENCE:${label}`);
      continue;
    }
    if (traffic.receiptsTableBusinessData !== false) {
      refusals.push(`TABLE_DROP_REQUIRES_NO_BUSINESS_DATA_EVIDENCE:${label}`);
      continue;
    }
    if (!traffic.receiptsEvidence) {
      refusals.push(`TABLE_DROP_REQUIRES_CUTOVER_EVIDENCE:${label}`);
      continue;
    }
    guards.push(`if to_regclass(${rel(declared)}) is null then
    raise exception 'A52_ROLLBACK_DRIFT: ${label} no existe (¿rollback ya aplicado?)';
  end if;`);
    body.push(`-- ${label}: creada por Step 2, sin datos de negocio (evidencia: ${traffic.receiptsEvidence})`);
    body.push(`drop table if exists ${label};`);
    summary.tableDropped = label;
  }
  body.push('');

  if (refusals.length) {
    return { status: 'REFUSED', sql: null, errors: [], refusals, summary };
  }
  const indent = (text) =>
    text
      .split('\n')
      .map((line) => `    ${line}`)
      .join('\n');
  const preexisting = ['tables', 'columns', 'constraints', 'indexes', 'functions', 'policies'].reduce(
    (total, section) =>
      total +
      (RECONCILIATION_DELTA[section] || []).filter((declared) => preOf(section, declared).exists)
        .length,
    0,
  );
  const header = [
    '-- ============================================================================',
    '-- CH-01 A5.2 — ROLLBACK DELTA-AWARE (GENERADO DESDE MANIFIESTO; NO EDITAR A MANO)',
    '-- ============================================================================',
    `-- generado:            ${new Date().toISOString()}`,
    `-- migración revertida: ${manifest.migration}`,
    `-- manifiesto (pre):   ${manifest.capturedAt} · ${manifest.captureSource}`,
    `-- project ref:        ${manifest.projectRef}`,
    `-- delta fingerprint:  ${deltaFingerprint()}`,
    `-- opciones:           allowColumnDrop=${allowColumnDrop} allowTableDrop=${allowTableDrop} ackRlsRestore=${ackRlsRestore}`,
    '--',
    '-- Principio: revierte SÓLO el delta de Step 2.',
    `--   objetos preexistentes detectados (no se eliminan): ${preexisting}`,
    `--   realtime preservado:        ${summary.realtimePreserved.join(', ') || '(ninguno)'}`,
    `--   realtime retirado:          ${summary.realtimeDropped.join(', ') || '(ninguno)'}`,
    `--   policies retiradas:         ${summary.policiesDropped.length}`,
    `--   policies restauradas:       ${summary.policiesRestored.length}`,
    `--   funciones retiradas:        ${summary.functionsDropped.length}`,
    `--   funciones restauradas:      ${summary.functionsRestored.length}`,
    `--   columnas a forward-fix:     ${summary.columnsForwardFix.length}`,
    `--   tabla delta:                ${summary.tableDropped || summary.tableForwardFix || '(ninguna)'}`,
    '--',
    '-- Toda la operación va en UNA transacción: cualquier excepción deja el',
    '-- esquema exactamente como estaba antes de ejecutar este archivo.',
    '-- ============================================================================',
  ];
  const sql = [
    ...header,
    'begin;',
    '',
    '-- 0) GUARDAS DE DRIFT — fail-closed: el estado vivo debe ser el post-Step2',
    'do $$',
    'begin',
    guards.length ? indent(guards.join('\n')) : '    -- (sin guardas: no hay objetos que revertir)',
    'end $$;',
    '',
    ...body,
    'commit;',
    '',
  ].join('\n');

  return { status: 'OK', sql, errors: [], refusals: [], summary };
}

/** Une dos capturas read-only (`pre_step2` y `post_step2`) en un manifiesto. */
export function mergeCaptures(preCapture, postCapture) {
  if (preCapture.capturePhase && preCapture.capturePhase !== 'pre_step2') {
    throw new Error(`CAPTURE_PHASE_MISMATCH:pre:${preCapture.capturePhase}`);
  }
  if (postCapture.capturePhase && postCapture.capturePhase !== 'post_step2') {
    throw new Error(`CAPTURE_PHASE_MISMATCH:post:${postCapture.capturePhase}`);
  }
  const sectionsOf = (capture) => (capture && capture.sections ? capture.sections : capture);
  return {
    manifestVersion: MANIFEST_VERSION,
    id: 'CH01_A5_2_PRE_STATE_MANIFEST',
    projectRef: preCapture.projectRef || postCapture.projectRef || null,
    capturedAt: preCapture.capturedAt || null,
    postStep2CapturedAt: postCapture.capturedAt || null,
    captureSource: preCapture.captureSource || MANIFEST_SQL_SOURCE,
    migration: MIGRATION_FILE,
    pre: { ...sectionsOf(preCapture) },
    postStep2: { ...sectionsOf(postCapture) },
  };
}
const USAGE = `Uso:
  node scripts/ch01-a52-rollback-plan.mjs --pre=<captura-pre.json> --post=<captura-post.json> [--out=rollback.sql]
  node scripts/ch01-a52-rollback-plan.mjs --manifest=<manifiesto.json> [--out=rollback.sql]

Flags destructivos (OFF por defecto; exigen evidencia pre-tráfico en el manifiesto):
  --allow-column-drop   permite eliminar columnas que Step 2 creó
  --allow-table-drop    permite eliminar private_message_receipts si la creó Step 2
  --ack-rls-restore     acepta restaurar RLS deshabilitado si así estaba antes de Step 2

Otros:
  --json                imprime sólo el resumen JSON
  --help                muestra esta ayuda

Exit: 0 plan generado · 2 manifiesto inválido · 3 operación destructiva rechazada · 4 uso`;

const parseArgs = (argv) => {
  const args = { flags: new Set() };
  for (const arg of argv) {
    if (!arg.startsWith('--')) continue;
    const [name, ...rest] = arg.slice(2).split('=');
    const value = rest.join('=');
    if (value) args[name] = value;
    else args.flags.add(name);
  }
  return args;
};

const readJson = (file) => JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));

const main = async () => {
  const args = parseArgs(process.argv.slice(2));
  if (args.flags.has('help')) {
    console.log(USAGE);
    return 0;
  }

  let manifest;
  try {
    if (args.manifest) {
      manifest = readJson(args.manifest);
    } else if (args.pre && args.post) {
      manifest = mergeCaptures(readJson(args.pre), readJson(args.post));
    } else {
      console.error(USAGE);
      return 4;
    }
  } catch (error) {
    console.error(
      JSON.stringify(
        { ok: false, status: 'MANIFEST_UNREADABLE', error: error.message },
        null,
        2,
      ),
    );
    return 2;
  }

  const plan = buildRollbackPlan(manifest, {
    allowColumnDrop: args.flags.has('allow-column-drop'),
    allowTableDrop: args.flags.has('allow-table-drop'),
    ackRlsRestore: args.flags.has('ack-rls-restore'),
  });

  if (plan.status !== 'OK') {
    console.error(
      JSON.stringify(
        {
          ok: false,
          status: plan.status,
          errors: plan.errors,
          refusals: plan.refusals,
          summary: plan.summary,
        },
        null,
        2,
      ),
    );
    return plan.status === 'REFUSED' ? 3 : 2;
  }

  if (args.out) fs.writeFileSync(path.resolve(args.out), plan.sql, 'utf8');
  if (args.out || args.flags.has('json')) {
    console.log(
      JSON.stringify(
        {
          ok: true,
          status: 'ROLLBACK_PLAN_GENERATED',
          out: args.out ? path.resolve(args.out) : null,
          summary: plan.summary,
        },
        null,
        2,
      ),
    );
  } else {
    console.log(plan.sql);
  }
  return 0;
};

const invokedDirectly =
  process.argv[1] && path.basename(process.argv[1]) === 'ch01-a52-rollback-plan.mjs';

if (invokedDirectly) {
  main()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 2;
    });
}


