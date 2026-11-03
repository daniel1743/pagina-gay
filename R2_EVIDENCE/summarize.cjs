const fs = require('fs');
const data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const what = process.argv[3];
const table = (name) => data.tables.find(t => t.name === name);

function pols(t) {
  return {
    name: t.name,
    rls: t.rls_enabled,
    force_rls: t.rls_forced,
    columns: t.columns.map(c => `${c.name}:${c.udt_name}${c.nullable === 'NO' ? '!' : ''}${c.default ? '=' + c.default : ''}`),
    policies: t.policies,
    grants: t.grants,
    effective: t.effective_privileges,
    fks_out: t.foreign_keys_out,
    constraints: (t.constraints || []).map(c => `${c.name} [${c.type}] ${c.definition}`),
    triggers: t.triggers,
    realtime: t.in_realtime_publication,
    rows: t.estimated_rows
  };
}

if (what === 'tables') {
  for (const n of ['notifications','notification_preferences','profiles','conversations','conversation_members','private_requests','private_messages','private_message_receipts','room_presence','blocks','users']) {
    const t = table(n);
    console.log('\n===== ' + n + ' =====');
    if (!t) { console.log('MISSING'); continue; }
    console.log(JSON.stringify(pols(t), null, 2));
  }
} else if (what === 'functions') {
  for (const f of data.functions) {
    console.log('\n===== ' + f.name + '(' + f.identity_arguments + ') =====');
    console.log(JSON.stringify({ owner: f.owner, secdef: f.security_definer, volatility: f.volatility, config: f.config, acl: f.acl, grants: f.grants, execute: f.effective_execute, result: f.result }, null, 2));
    console.log(f.definition);
  }
  console.log('\n===== FUNCTIONS REFERENCING HELPER =====');
  for (const f of (data.functions_referencing_membership_helper || [])) {
    console.log(`- ${f.name}(${f.identity_arguments}) secdef=${f.security_definer}`);
  }
  console.log('\n===== VIEWS REFERENCING HELPER =====');
  console.log(JSON.stringify(data.views_referencing_membership_helper, null, 2));
  console.log('\n===== NOTIFICATION WRITERS =====');
  for (const f of (data.notification_writers || [])) {
    console.log('\n--- ' + f.name + '(' + f.identity_arguments + ') ---');
    console.log(f.definition);
  }
  console.log('\n===== NOTIFICATION TRIGGERS =====');
  console.log(JSON.stringify(data.notification_triggers, null, 2));
} else if (what === 'graph') {
  console.log(JSON.stringify({
    metadata: { database: data.database, user: data.current_user, version: data.server_version, read_only: data.transaction_read_only },
    roles: data.roles,
    publication: data.publication,
    fks_identity: data.all_fk_to_identity_tables,
    rls_context: data.public_tables_rls_context,
    default_acl: data.default_acl,
    schema_privileges: data.schema_privileges
  }, null, 2));
} else if (table(what)) {
  console.log(JSON.stringify(pols(table(what)), null, 2));
} else {
  console.log(Object.keys(data));
}
