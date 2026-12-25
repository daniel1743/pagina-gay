const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const here = __dirname;
const repoRoot = path.resolve(here, '..');
const read = (n) => JSON.parse(fs.readFileSync(path.join(here, n), 'utf8'));
const catalog = read('10_catalog.out.json');
const supplement = read('12_supplement.out.json');
const counts = read('14_counts.out.json');
const hashes = read('15_function_hashes.out.json');
const storage = read('16_storage_policies.out.json');

const sha256 = (f) => crypto.createHash('sha256').update(fs.readFileSync(path.join(here, f))).digest('hex');
const files = [
  '10_catalog.sql', '10_catalog.out.json',
  '11_notification_preferences.sql', '11_notification_preferences.out.json',
  '12_supplement.sql', '12_supplement.out.json',
  '14_counts.sql', '14_counts.out.json',
  '15_function_hashes.sql', '15_function_hashes.out.json',
  '16_storage_policies.sql', '16_storage_policies.out.json',
  '17_function_probe.sql', '17_function_probe.out.json',
  '18_private_surface.sql', '18_private_surface.out.json',
  'run_readonly.sh'
];
const evidence = Object.fromEntries(files.map(f => [f, sha256(f)]));

const rolesFromPolicy = (roles) => {
  const set = new Set();
  for (const r of roles || []) {
    if (r === 'public') { set.add('anon'); set.add('authenticated'); }
    else set.add(r);
  }
  return [...set];
};

const edges = [];
for (const t of catalog.tables) {
  for (const p of t.policies || []) {
    for (const actor of rolesFromPolicy(p.roles)) {
      edges.push({
        id: `policy:${t.name}.${p.name}:${actor}`,
        kind: 'RLS_POLICY',
        from: `actor:${actor}`,
        to: `table:${t.name}`,
        command: p.cmd,
        effect: 'ALLOW_ON_MATCH',
        source: `policy:${t.name}.${p.name}`,
        permissive: p.permissive,
        condition: { using: p.qual, with_check: p.with_check }
      });
    }
  }
  for (const [actor, privs] of Object.entries(t.effective_privileges || {})) {
    for (const [priv, granted] of Object.entries(privs)) {
      if (granted === true) {
        edges.push({
          id: `grant:${t.name}.${actor}.${priv}`,
          kind: 'TABLE_PRIVILEGE',
          from: `actor:${actor}`,
          to: `table:${t.name}`,
          command: priv,
          effect: 'GRANTED',
          source: `acl:${t.name}`
        });
      }
    }
  }
  if (t.in_realtime_publication) {
    edges.push({
      id: `realtime:${t.name}`,
      kind: 'REALTIME_PUBLICATION',
      from: `table:${t.name}`,
      to: 'channel:supabase_realtime',
      command: 'PUBLISH',
      effect: 'ENABLED',
      source: 'publication:supabase_realtime'
    });
  }
  for (const fk of t.foreign_keys_out || []) {
    edges.push({
      id: `fk:${t.name}.${fk.name}`,
      kind: 'FOREIGN_KEY',
      from: `table:${t.name}`,
      to: `table:${fk.referenced_schema}.${fk.referenced_table}`,
      command: 'REFERENCES',
      effect: 'ENFORCED',
      source: `constraint:${fk.name}`,
      definition: fk.definition
    });
  }
}
for (const f of catalog.functions) {
  for (const [actor, granted] of Object.entries(f.effective_execute || {})) {
    edges.push({
      id: `execute:${f.name}(${f.identity_arguments}):${actor}`,
      kind: 'FUNCTION_EXECUTE',
      from: `actor:${actor}`,
      to: `function:${f.name}(${f.identity_arguments})`,
      command: 'EXECUTE',
      effect: granted ? 'GRANTED' : 'DENIED',
      source: 'acl:function'
    });
  }
}
for (const w of catalog.notification_writers || []) {
  edges.push({
    id: `write:${w.name}:notifications`,
    kind: 'TRUSTED_WRITE',
    from: `function:${w.name}(${w.identity_arguments})`,
    to: 'table:notifications',
    command: 'INSERT/UPDATE',
    effect: 'BYPASSES_RLS_BY_SECURITY_DEFINER',
    source: 'function:body'
  });
}
for (const f of catalog.functions_referencing_membership_helper || []) {
  edges.push({
    id: `consume:${f.name}(${f.identity_arguments}):is_conversation_member`,
    kind: 'MEMBERSHIP_HELPER_CONSUMER',
    from: `function:${f.name}(${f.identity_arguments})`,
    to: 'function:is_conversation_member',
    command: 'CALL',
    effect: 'DEPENDS_ON',
    source: 'function:body'
  });
}

const tables = catalog.tables.map(t => ({
  object: `table:${t.name}`,
  owner: t.owner,
  rls_enabled: t.rls_enabled,
  force_rls: t.rls_forced,
  estimated_rows: t.estimated_rows,
  exact_rows: t.name === 'users'
    ? (counts.public_users ?? null)
    : (Object.prototype.hasOwnProperty.call(counts, t.name) ? counts[t.name] : null),
  realtime: t.in_realtime_publication,
  columns: (t.columns || []).map(c => ({
    name: c.name, type: c.udt_name, nullable: c.nullable, default: c.default,
    sensitive: (t.name === 'users' && c.name === 'email') || (t.name === 'profiles' && ['last_seen_at'].includes(c.name))
  })),
  policy_count: (t.policies || []).length,
  policies: (t.policies || []).map(p => ({ name: p.name, cmd: p.cmd, roles: p.roles, permissive: p.permissive, using: p.qual, with_check: p.with_check })),
  effective_privileges: t.effective_privileges,
  foreign_keys_out: (t.foreign_keys_out || []).map(f => ({ name: f.name, definition: f.definition }))
}));

const functions = (catalog.functions || []).map(f => {
  const h = hashes.find(x => x.name === f.name && x.identity_arguments === f.identity_arguments);
  return {
    object: `function:${f.name}(${f.identity_arguments})`,
    owner: f.owner,
    security_definer: f.security_definer,
    volatility: f.volatility,
    search_path: f.config,
    effective_execute: f.effective_execute,
    md5_definition: h ? h.md5_definition : null
  };
});

const graph = {
  schema_version: 'r2-security-graph-1',
  generated_at_utc: new Date().toISOString(),
  audit_id: 'CHACTIVO_V2_R2_SHARED_PRIVACY_INTEGRITY_AUDIT',
  project_ref: 'uvggszuvxdrdbaaedqyr',
  capture: {
    channel: 'official Supabase read-only query endpoint (psql over session pooler)',
    captured_at: catalog.captured_at,
    database: catalog.database,
    server_version: catalog.server_version,
    session_user: catalog.session_user,
    current_user: catalog.current_user,
    transaction_read_only: catalog.transaction_read_only,
    read_only_enforcement: 'explicit BEGIN READ ONLY + in-transaction guard; capture reports transaction_read_only=on',
    no_mutation_performed: true,
    evidence_sha256: evidence
  },
  actors: (catalog.roles || []).map(r => ({
    object: `actor:${r.name}`, super: r.super, bypass_rls: r.bypass_rls, can_login: r.can_login
  })),
  tables,
  functions,
  helper_functions: {
    'function:is_conversation_member(uuid)': {
      md5_definition: '1254cabcb5a718a598b7a5e843d90572',
      checks_left_at: false,
      note: 'legacy one-UUID overload; consumes auth.uid(); no left_at predicate'
    },
    'function:is_conversation_member(uuid,uuid)': {
      md5_definition: 'ca446fb529e6221b8ab4aff3abecf1a7',
      checks_left_at: true,
      note: 'B01-certified overload; outside R2 change scope'
    }
  },
  data_state: counts,
  notification_surface: {
    writers: (catalog.notification_writers || []).map(w => w.name),
    platform_function_create_system_notification: null,
    note: 'create_system_notification does not exist live (17_function_probe), although systemNotificationsService.js calls it'
  },
  rpc_surface: {
    security_definer_functions: read('18_private_surface.out.json').security_definer_functions
  },
  storage_state: {
    buckets: storage.storage_buckets,
    objects_rls: storage.storage_objects.rls,
    objects_force_rls: storage.storage_objects.force_rls,
    objects_policy_count: (storage.storage_objects.policies || []).length,
    membership_policy_count: (storage.storage_policy_membership_calls || []).length,
    note: 'live bucket list does not include chat-private'
  },
  edges,
  risk_overlay: {
    R2_1: { severity: 'CRITICAL', objects: ['table:notifications', 'table:users'] },
    R2_2: { severity: 'HIGH', objects: ['function:is_conversation_member(uuid)', 'table:conversations', 'table:conversation_members', 'table:private_messages'] },
    R2_3: { severity: 'HIGH', objects: ['table:notifications', 'table:users', 'table:profiles'] },
    R2_4: { severity: 'HIGH', objects: ['table:private_messages', 'table:private_requests', 'function:get_or_create_direct_conversation(uuid)', 'function:send_private_request(uuid,text)', 'function:send_private_message(uuid,text,text,text,text,text,text,integer,jsonb)'] },
    R2_5: { severity: 'HIGH', objects: ['table:profiles', 'table:room_presence', 'table:blocks', 'table:users'] }
  }
};

fs.writeFileSync(path.join(repoRoot, 'R2_CURRENT_SECURITY_GRAPH.json'), JSON.stringify(graph, null, 2) + '\n');
console.log('wrote R2_CURRENT_SECURITY_GRAPH.json bytes=' + fs.statSync(path.join(repoRoot, 'R2_CURRENT_SECURITY_GRAPH.json')).size);
console.log('edges=' + edges.length + ' tables=' + tables.length + ' functions=' + functions.length);
