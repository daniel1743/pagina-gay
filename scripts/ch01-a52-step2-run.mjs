import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { RECONCILIATION_DELTA, objectKey } from './ch01-a52-reconciliation-delta.mjs';
import {
  MIGRATION, admin, capture, captureWithPhase, fingerprint, log, must, psql, results, save, sectionsOf,
  setupCluster, sql, sqlFile, stopCluster, work,
} from './ch01-a52-step2-rehearsal.mjs';

const stage = process.argv[2] || 'pre';
const owner = JSON.parse(fs.readFileSync('CH01_A52_PRE_STEP2_MANIFEST.json', 'utf8'));
const SECTION_KEYS = Object.keys(owner.sections);

const compareSections = (left, right) => {
  const A = sectionsOf(left);
  const B = sectionsOf(right);
  const report = {};
  for (const key of SECTION_KEYS) {
    if (key === 'traffic') continue;
    const keyOf = (entry) => {
      const args = entry.identityArguments === undefined ? '' : `(${entry.identityArguments})`;
      return `${entry.schema || 'public'}.${entry.table || ''}.${entry.name || ''}${args}`;
    };
    const canonical = (entry) => JSON.stringify(entry, Object.keys(entry).sort());
    const mapA = new Map((A[key] || []).map((entry) => [keyOf(entry), entry]));
    const mapB = new Map((B[key] || []).map((entry) => [keyOf(entry), entry]));
    const diffs = [];
    for (const [id, a] of mapA) {
      const b = mapB.get(id);
      if (!b) { diffs.push({ object: id, issue: 'MISSING_IN_CLONE' }); continue; }
      if (canonical(a) !== canonical(b)) {
        const fields = {};
        for (const field of new Set([...Object.keys(a), ...Object.keys(b)])) {
          if (JSON.stringify(a[field]) !== JSON.stringify(b[field])) fields[field] = { owner: a[field], clone: b[field] };
        }
        diffs.push({ object: id, issue: 'FIELD_DIFF', fields });
      }
    }
    for (const id of mapB.keys()) if (!mapA.has(id)) diffs.push({ object: id, issue: 'EXTRA_IN_CLONE' });
    report[key] = diffs;
  }
  return report;
};

await setupCluster();
try {
  if (stage === 'pre') {
    must(sql('postgres', 'create database a52_pre'), 'createdb a52_pre');
    must(sqlFile('a52_pre', 'supabase/preflight/ch01_a52_pre_state_clone.sql'), 'pre clone ddl');
    const preClone = capture('a52_pre');
    const diff = compareSections(owner, preClone);
    const total = Object.values(diff).reduce((sum, list) => sum + list.length, 0);
    save('pre-clone.json', preClone);
    save('pre-fidelity.json', diff);
    log('PRE FIDELITY diffs:', total);
    for (const [section, list] of Object.entries(diff)) {
      if (!list.length) continue;
      log(` ${section}: ${list.length}`);
      for (const item of list.slice(0, 6)) log('  ', JSON.stringify(item).slice(0, 500));
    }
    results.steps.preClone = { diffs: total };
  }
  if (stage === 'diag') {
    must(sql('postgres', 'create database a52_pre'), 'createdb a52_pre');
    must(sqlFile('a52_pre', 'supabase/preflight/ch01_a52_pre_state_clone.sql'), 'pre clone ddl');
    admin('create database a52_migrated template a52_pre');
    must(sqlFile('a52_migrated', MIGRATION), 'migration');
    const post = captureWithPhase('a52_migrated', 'post_step2');
    const live = JSON.parse(
      must(
        psql('a52_migrated', [
          '-t', '-A', '-c',
          `select coalesce(json_agg(json_build_object(
             'name', policyname, 'cmd', cmd,
             'roles', array_to_string(array(select unnest(roles) order by 1), ','),
             'qual', qual, 'wc', with_check)), '[]'::json)
           from pg_policies where schemaname='public';`,
        ]),
        'live policies',
      ).stdout,
    );
    const liveByName = new Map(live.map((entry) => [entry.name, entry]));
    const mismatches = [];
    for (const declared of post.sections.policies || []) {
      if (!declared.exists) continue;
      const actual = liveByName.get(declared.name);
      if (!actual) { mismatches.push({ name: declared.name, issue: 'NOT_LIVE' }); continue; }
      const expectedRoles = [...(declared.roles || [])].sort().join(',');
      const fields = {};
      if (actual.cmd !== declared.command) fields.cmd = { live: actual.cmd, expected: declared.command };
      if (actual.roles !== expectedRoles) fields.roles = { live: actual.roles, expected: expectedRoles };
      if ((actual.qual ?? '') !== (declared.using ?? '')) fields.qual = { live: actual.qual, expected: declared.using };
      if ((actual.wc ?? '') !== (declared.withCheck ?? '')) fields.wc = { live: actual.wc, expected: declared.withCheck };
      if (Object.keys(fields).length) mismatches.push({ name: declared.name, fields });
    }
    log('POLICY DIAG mismatches:', mismatches.length);
    for (const item of mismatches) log(JSON.stringify(item).slice(0, 1200));
  }

  if (stage === 'main') {
    must(sql('postgres', 'create database a52_pre'), 'createdb a52_pre');
    must(sqlFile('a52_pre', 'supabase/preflight/ch01_a52_pre_state_clone.sql'), 'pre clone ddl');
    const preClone = capture('a52_pre');
    const preDiff = compareSections(owner, preClone);
    const preTotal = Object.values(preDiff).reduce((sum, list) => sum + list.length, 0);
    results.steps.preFidelity = { diffs: preTotal };
    log('PRE FIDELITY diffs:', preTotal);
    if (preTotal !== 0) throw new Error(`PRE_FIDELITY_FAILED:${preTotal}`);

    admin('create database a52_pre_template template a52_pre');
    admin('create database a52_migrated template a52_pre');

    const migration = sqlFile('a52_migrated', MIGRATION);
    results.steps.migration = {
      status: migration.status,
      stderr: (migration.stderr || '').slice(-4000),
      stdout: (migration.stdout || '').slice(-2000),
    };
    log('MIGRATION exit:', migration.status, (migration.stderr || '').slice(-800));
    if (migration.status !== 0) throw new Error('MIGRATION_FAILED');

    const post = captureWithPhase('a52_migrated', 'post_step2');
    fs.writeFileSync('CH01_A52_POST_STEP2_MANIFEST.json', `${JSON.stringify(post, null, 2)}\n`, 'utf8');
    const postSections = sectionsOf(post);

    const checks = [];
    const check = (name, ok, detail) => checks.push({ name, ok, detail: detail === undefined ? null : detail });
    const keyOf = (entry) => {
      const args = entry.identityArguments === undefined ? '' : `(${entry.identityArguments})`;
      return `${entry.schema || 'public'}.${entry.table || ''}.${entry.name || ''}${args}`;
    };
    const findPost = (section, entry) =>
      (postSections[section] || []).find((candidate) => keyOf(candidate) === keyOf(entry));

    let presenceOk = 0;
    let presenceBad = 0;
    const deltaAction = new Map();
    for (const [section, entries] of Object.entries(RECONCILIATION_DELTA)) {
      for (const declared of entries) deltaAction.set(`${section}:${keyOf(declared)}`, declared.step2Action);
    }
    for (const [section, entries] of Object.entries(owner.sections)) {
      if (section === 'traffic') continue;
      for (const declared of entries) {
        const expected =
          deltaAction.get(`${section}:${keyOf(declared)}`) === 'dropped-by-step2' ? false : true;
        const actual = findPost(section, declared);
        const ok = Boolean(actual) && actual.exists === expected;
        if (ok) presenceOk += 1;
        else {
          presenceBad += 1;
          check(`presence:${section}:${keyOf(declared)}`, false, {
            expected,
            actual: actual ? actual.exists : 'ROW_MISSING',
          });
        }
      }
    }
    check('presence:93/93', presenceBad === 0, { ok: presenceOk, bad: presenceBad });

    const receipts = findPost('tables', { name: 'private_message_receipts', schema: 'public' });
    check('receipts:replicaIdentity=FULL', receipts && receipts.exists && receipts.replicaIdentity === 'f', receipts);
    const receiptsRls = findPost('rls', { table: 'private_message_receipts', schema: 'public' });
    check('receipts:rls-enabled', receiptsRls && receiptsRls.exists && receiptsRls.enabled === true, receiptsRls);

    const realtimeTables = (postSections.realtime || []).filter((entry) => entry.exists).map((entry) => entry.table).sort();
    check('realtime:6-tables', realtimeTables.length === 6, realtimeTables);

    const trigger = findPost('triggers', { name: 'profiles_protect_system_fields', table: 'profiles' });
    check('trigger:profile-guard', trigger && trigger.exists && /protect_profile_system_fields/.test(trigger.definition || ''), trigger);

    const guardFn = findPost('functions', { name: 'protect_profile_system_fields', identityArguments: '' });
    check(
      'function:profile-guard',
      guardFn &&
        guardFn.exists &&
        String(guardFn.securityMode).toLowerCase() === 'invoker' &&
        /PROFILE_PRIVILEGED_FIELD_READONLY/.test(guardFn.definition || ''),
      guardFn && { mode: guardFn.securityMode, hasGuard: /PROFILE_PRIVILEGED_FIELD_READONLY/.test(guardFn.definition || '') },
    );

    const aclBad = [];
    for (const table of ['conversations', 'conversation_members', 'private_message_receipts']) {
      const entry = findPost('tableGrants', { table, schema: 'public' });
      const writeGrants = (entry.grants || []).filter(
        (grant) => grant.grantee === 'authenticated' && ['INSERT', 'UPDATE', 'DELETE'].includes(grant.privilege),
      );
      if (writeGrants.length) aclBad.push({ table, writeGrants });
    }
    // `messages` debe conservar INSERT/UPDATE: el cliente escribe directo.
    const messagesAcl = findPost('tableGrants', { table: 'messages', schema: 'public' });
    const messagesKeep = (messagesAcl.grants || []).filter(
      (grant) => grant.grantee === 'authenticated' && ['INSERT', 'UPDATE'].includes(grant.privilege),
    );
    check('acl:authenticated-write-revoked', aclBad.length === 0, aclBad);
    check('acl:messages-client-writes-preserved', messagesKeep.length === 2, messagesKeep);

    const preExistingOk = [];
    for (const [section, entries] of Object.entries(owner.sections)) {
      if (section === 'traffic') continue;
      for (const declared of entries) {
        if (!declared.exists) continue;
        if (!['columns', 'indexes', 'tables', 'constraints', 'realtime'].includes(section)) continue;
        const actual = findPost(section, declared);
        const ok = Boolean(actual) && JSON.stringify(actual, Object.keys(actual).sort()) === JSON.stringify(declared, Object.keys(declared).sort());
        preExistingOk.push({ section, key: keyOf(declared), ok });
      }
    }
    check('pre-existing:unchanged', preExistingOk.every((item) => item.ok), preExistingOk.filter((item) => !item.ok));

    // ── CERTIFICACIÓN D1: firma canónica sin DEFAULT + legado intacto ──
    const d1Row = JSON.parse(
      must(
        psql('a52_migrated', [
          '-t', '-A', '-c',
          `select json_build_object(
             'arguments', pg_get_function_arguments(to_regprocedure('public.is_conversation_member(uuid,uuid)')),
             'canonical', to_regprocedure('public.is_conversation_member(uuid,uuid)') is not null,
             'legacy', to_regprocedure('public.is_conversation_member(uuid)') is not null);`,
        ]),
        'D1 catalog',
      ).stdout,
    );
    const migrationSource = fs.readFileSync(MIGRATION, 'utf8');
    const codeSource = migrationSource
      .split(/\r?\n/)
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n');
    const oneArgCalls = [...codeSource.matchAll(/is_conversation_member\(([^)]*)\)/g)]
      .filter((match) => !match[1].includes(',')).length;
    const twoArgCalls = [...codeSource.matchAll(/is_conversation_member\(([^)]*)\)/g)]
      .filter((match) => match[1].includes(',')).length;
    const hasDefaultActor = /is_conversation_member\([^)]*default\s+auth\.uid\(\)/i.test(codeSource);
    const walk = (dir) =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return walk(full);
        return /\.(js|jsx|ts|tsx)$/.test(entry.name) ? [full] : [];
      });
    const clientCalls = walk('src').filter((file) =>
      fs.readFileSync(file, 'utf8').includes('is_conversation_member'),
    ).length;

    check('D1:canonical-exists', d1Row.canonical === true, d1Row);
    check('D1:no-default-actor', !/default/i.test(d1Row.arguments || '') && !hasDefaultActor, d1Row.arguments);
    check('D1:legacy-1arg-untouched', d1Row.legacy === true, d1Row.legacy);
    check('D1:zero-1arg-calls-in-migration', oneArgCalls === 0, { oneArgCalls, twoArgCalls });
    check('D1:zero-client-dependencies', clientCalls === 0, { clientCalls });

    // ── CERTIFICACIÓN D2: messages conserva escritura; private_messages sin mutar ──
    const aclOf = (db, table) =>
      JSON.parse(
        must(
          psql(db, [
            '-t', '-A', '-c',
            `select coalesce(json_agg(grantee || ':' || privilege_type order by grantee, privilege_type), '[]'::json)
               from information_schema.role_table_grants
              where table_schema = 'public' and table_name = '${table}'
                and grantee in ('anon','authenticated','service_role');`,
          ]),
          `ACL ${table} ${db}`,
        ).stdout,
      );
    const messagesPriv = JSON.parse(
      must(
        psql('a52_migrated', [
          '-t', '-A', '-c',
          `select json_build_object(
             'insert', has_table_privilege('authenticated','public.messages','INSERT'),
             'update', has_table_privilege('authenticated','public.messages','UPDATE'),
             'delete_at', exists (select 1 from information_schema.columns where table_schema='public' and table_name='messages' and column_name='deleted_at'),
             'client_id', exists (select 1 from information_schema.columns where table_schema='public' and table_name='messages' and column_name='client_id'));`,
        ]),
        'D2 messages privileges',
      ).stdout,
    );
    const prePrivateAcl = aclOf('a52_pre', 'private_messages');
    const postPrivateAcl = aclOf('a52_migrated', 'private_messages');

    check('D2:messages-insert-preserved', messagesPriv.insert === true, messagesPriv);
    check('D2:messages-update-preserved', messagesPriv.update === true, messagesPriv);
    check('D2:messages-contract-columns', messagesPriv.delete_at && messagesPriv.client_id, messagesPriv);
    check(
      'D2:private_messages-acl-untouched',
      JSON.stringify(prePrivateAcl) === JSON.stringify(postPrivateAcl),
      { pre: prePrivateAcl, post: postPrivateAcl },
    );

    results.certification = {
      d1: {
        canonical: d1Row.canonical,
        arguments: d1Row.arguments,
        defaultActor: hasDefaultActor,
        legacyOneArgPresent: d1Row.legacy,
        migrationOneArgCalls: oneArgCalls,
        migrationTwoArgCalls: twoArgCalls,
        clientCalls,
      },
      d2: {
        messages: messagesPriv,
        privateMessagesAclUnchanged: JSON.stringify(prePrivateAcl) === JSON.stringify(postPrivateAcl),
      },
    };


    results.checks = {
      total: checks.length,
      passed: checks.filter((item) => item.ok).length,
      failed: checks.filter((item) => !item.ok),
    };
    save('post-verify.json', checks);
    log('POST-VERIFY', JSON.stringify(results.checks));
    for (const item of checks.filter((entry) => !entry.ok)) log(' FAIL', JSON.stringify(item).slice(0, 600));

    admin('create database a52_migrated_template template a52_migrated');

    // ── PRIVILEGIOS: overlay de peor caso (policies de owner-update/insert) ──
    const ALICE = '11111111-1111-1111-1111-111111111111';
    const BOB = '22222222-2222-2222-2222-222222222222';
    must(
      sql(
        'a52_migrated',
        `grant select, insert, update on public.profiles to authenticated;
         grant select, update on public.profiles to anon;
         grant select, update on public.profiles to service_role;
         alter table public.profiles enable row level security;
         drop policy if exists a52_priv_profiles_update on public.profiles;
         create policy a52_priv_profiles_update on public.profiles as permissive for update to authenticated
           using (auth.uid() = id) with check (auth.uid() = id);
         drop policy if exists a52_priv_profiles_insert on public.profiles;
         create policy a52_priv_profiles_insert on public.profiles as permissive for insert to authenticated
           with check (auth.uid() = id);
         drop policy if exists a52_priv_profiles_select on public.profiles;
         create policy a52_priv_profiles_select on public.profiles as permissive for select to authenticated
           using (true);`,
      ),
      'privilege overlay',
    );

    const privRun = (role, uid, statement) =>
      psql('a52_migrated', [
        '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1', '-c',
        `select set_config('request.jwt.claim.sub', '${uid}', false); set role ${role}; ${statement}`,
      ]);

    const privilegeCases = [];
    const expectError = (label, role, uid, statement, token) => {
      const res = privRun(role, uid, statement);
      const text = `${res.stderr || ''}${res.stdout || ''}`;
      privilegeCases.push({ label, ok: res.status !== 0 && text.includes(token), detail: text.trim().slice(0, 240) });
    };
    const expectRows = (label, role, uid, statement, rows) => {
      const res = privRun(role, uid, statement);
      const match = (res.stdout || '').trim().match(/(\d+)$/);
      const actual = match ? Number(match[1]) : null;
      privilegeCases.push({ label, ok: res.status === 0 && actual === rows, detail: { actual, rows, err: (res.stderr || '').slice(0, 160) } });
    };

    const probe = privRun('authenticated', ALICE, `select coalesce(auth.uid()::text,'NULL');`);
    privilegeCases.push({
      label: 'auth_uid_probe',
      ok: (probe.stdout || '').trim().split(/\r?\n/).pop() === ALICE,
      detail: (probe.stdout || '').trim().split(/\r?\n/).pop(),
    });
    expectError('role_admin_denied', 'authenticated', ALICE,
      `update public.profiles set role='admin' where id='${ALICE}';`, 'PROFILE_PRIVILEGED_FIELD_READONLY');
    expectRows('role_same_allowed', 'authenticated', ALICE,
      `with u as (update public.profiles set role='user' where id='${ALICE}' returning 1) select count(*)::int from u;`, 1);
    expectError('verified_denied', 'authenticated', ALICE,
      `update public.profiles set verified=true where id='${ALICE}';`, 'PROFILE_PRIVILEGED_FIELD_READONLY');
    expectError('premium_denied', 'authenticated', ALICE,
      `update public.profiles set is_premium=true where id='${ALICE}';`, 'PROFILE_PRIVILEGED_FIELD_READONLY');
    expectRows('display_name_allowed', 'authenticated', ALICE,
      `with u as (update public.profiles set display_name='Alice2' where id='${ALICE}' returning 1) select count(*)::int from u;`, 1);
    expectRows('profile_visible_allowed', 'authenticated', ALICE,
      `with u as (update public.profiles set profile_visible=false where id='${ALICE}' returning 1) select count(*)::int from u;`, 1);
    expectRows('other_user_blocked', 'authenticated', ALICE,
      `with u as (update public.profiles set display_name='hacked' where id='${BOB}' returning 1) select count(*)::int from u;`, 0);
    expectRows('anon_update_blocked', 'anon', '',
      `with u as (update public.profiles set display_name='anon' where id='${ALICE}' returning 1) select count(*)::int from u;`, 0);
    expectError('insert_admin_denied', 'authenticated', BOB,
      `insert into public.profiles (id, username, role) values ('33333333-3333-3333-3333-333333333333','eve','admin');`,
      'PROFILE_PRIVILEGED_FIELD_READONLY');
    expectRows('service_role_allowed', 'service_role', ALICE,
      `with u as (update public.profiles set role='moderator' where id='${ALICE}' returning 1) select count(*)::int from u;`, 1);

    results.privilege = {
      total: privilegeCases.length,
      passed: privilegeCases.filter((item) => item.ok).length,
      failed: privilegeCases.filter((item) => !item.ok),
    };
    save('privilege.json', privilegeCases);
    log('PRIVILEGE', JSON.stringify({ total: results.privilege.total, passed: results.privilege.passed }));
    for (const item of results.privilege.failed) log(' PRIV FAIL', JSON.stringify(item).slice(0, 400));

    // ── INYECCIÓN DE FALLOS (7 escenarios, DB descartable por escenario) ──
    const migrationText = fs.readFileSync(MIGRATION, 'utf8');
    const variants = [
      ['early_after_begin', 'begin;', 'after'],
      ['mid_ddl_before_stage_b', '-- ──────────────────────── STAGE B: ADDITIVE SCHEMA', 'before'],
      ['after_backfill_before_d', '-- ─────────────────────── STAGE D: CONSTRAINTS / UNIQUES', 'before'],
      ['after_constraints_before_e', '-- ───────────────────────── STAGE E: CANONICAL RPCs', 'before'],
      ['after_rpcs_before_f', '-- ───────────────────────── STAGE F: RLS POLICIES', 'before'],
      ['after_policies_before_g', '-- ─────────────────────── STAGE G: REALTIME PUBLICATION', 'before'],
      ['before_commit', 'commit;', 'before'],
    ];
    const preFp = fingerprint(preClone);
    const injectionResults = [];
    for (const [index, [label, marker, where]] of variants.entries()) {
      const found = migrationText.indexOf(marker);
      if (found < 0) {
        injectionResults.push({ label, ok: false, reason: 'MARKER_NOT_FOUND' });
        continue;
      }
      const position = where === 'after' ? found + marker.length : found;
      const injected =
        migrationText.slice(0, position) +
        `do $$ begin raise exception 'A52_INJECTED_${label}'; end $$;\n` +
        migrationText.slice(position);
      const file = path.join(work, `injection-${index}.sql`);
      fs.writeFileSync(file, injected, 'utf8');
      const db = `a52_inj_${index}`;
      const created = sql('postgres', `create database ${db} template a52_pre_template`);
      if (created.status !== 0) {
        injectionResults.push({ label, ok: false, reason: 'CREATE_DB_FAILED', detail: created.stderr });
        continue;
      }
      const run = psql(db, ['-v', 'ON_ERROR_STOP=1', '-f', file]);
      const failedClosed = run.status !== 0 && `${run.stderr}${run.stdout}`.includes(`A52_INJECTED_${label}`);
      const state = capture(db);
      const restored = fingerprint(state) === preFp;
      injectionResults.push({ label, ok: failedClosed && restored, failedClosed, restored, exit: run.status });
    }
    results.injection = {
      total: injectionResults.length,
      passed: injectionResults.filter((item) => item.ok).length,
      failed: injectionResults.filter((item) => !item.ok),
    };
    save('injection.json', injectionResults);
    log('INJECTION', JSON.stringify(results.injection));
    for (const item of results.injection.failed) log(' INJ FAIL', JSON.stringify(item).slice(0, 400));

    // ── ROLLBACK EXACTO SOBRE COPIA DEL MIGRADO ──
    const plan = spawnSync(
      process.execPath,
      [
        'scripts/ch01-a52-rollback-plan.mjs',
        '--pre=CH01_A52_PRE_STEP2_MANIFEST.json',
        '--post=CH01_A52_POST_STEP2_MANIFEST.json',
        '--out=CH01_A52_ROLLBACK_PREVIEW.sql',
      ],
      { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
    );
    results.rollback.plan = {
      status: plan.status,
      stderr: (plan.stderr || '').slice(-3000),
      stdout: (plan.stdout || '').slice(-2000),
    };
    log('ROLLBACK PLAN exit:', plan.status, (plan.stderr || '').slice(-600));

    if (plan.status === 0) {
      admin('create database a52_rb template a52_migrated_template');
      const applied = sqlFile('a52_rb', 'CH01_A52_ROLLBACK_PREVIEW.sql');
      results.rollback.apply = { status: applied.status, stderr: (applied.stderr || '').slice(-3000) };
      log('ROLLBACK APPLY exit:', applied.status, (applied.stderr || '').slice(-600));
      if (applied.status === 0) {
        const rb = capture('a52_rb');
        const rbDiff = compareSections(owner, rb);
        const allowed = [];
        const unexpected = [];
        for (const [section, list] of Object.entries(rbDiff)) {
          for (const item of list) {
            const forwardFix =
              (item.issue === 'FIELD_DIFF' &&
                item.object.includes('private_message_receipts') &&
                ['tables', 'rls', 'tableGrants'].includes(section)) ||
              (section === 'columns' && item.issue === 'FIELD_DIFF') ||
              (section === 'tables' && item.issue === 'FIELD_DIFF');
            if (forwardFix) allowed.push({ section, ...item });
            else unexpected.push({ section, ...item });
          }
        }
        results.diff = {
          total: allowed.length + unexpected.length,
          forwardFixAllowed: allowed.length,
          unexpected: unexpected.length,
          unexpectedDetail: unexpected.slice(0, 20),
          detail: rbDiff,
        };
        save('schema-diff.json', rbDiff);
        log('SCHEMA DIFF', JSON.stringify({ total: results.diff.total, allowed: results.diff.forwardFixAllowed, unexpected: results.diff.unexpected }));
        for (const item of unexpected.slice(0, 10)) log(' DIFF FAIL', JSON.stringify(item).slice(0, 500));
      }
    }

    results.fingerprints = { pre: preFp, post: fingerprint(post) };
    results.finishedAt = new Date().toISOString();
    fs.writeFileSync('CH01_A52_STEP2_PREFLIGHT_RESULTS.json', `${JSON.stringify(results, null, 2)}\n`, 'utf8');
    log('RESULTS WRITTEN');


  }

} finally {
  stopCluster();
}

