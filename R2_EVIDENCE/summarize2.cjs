const fs = require('fs');
const data = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const want = process.argv[3];
const table = (name) => data.tables.find(t => t.name === name);
const eff = (t) => Object.fromEntries(Object.entries(t.effective_privileges).map(([r, p]) => [r, Object.entries(p).filter(([, v]) => v === true).map(([k]) => k).join(',')]));
if (want === 'compact') {
  for (const t of data.tables) {
    console.log('\n===== ' + t.name + ' =====');
    console.log('rows~', t.estimated_rows, 'rls', t.rls_enabled, 'force', t.rls_forced, 'realtime', t.in_realtime_publication);
    console.log('columns:', t.columns.map(c => c.name + ':' + c.udt_name).join(' | '));
    console.log('effective:', JSON.stringify(eff(t)));
    console.log('policies:', JSON.stringify(t.policies));
    console.log('fks_out:', JSON.stringify(t.foreign_keys_out));
    console.log('fks_in:', JSON.stringify((t.foreign_keys_in || []).map(f => f.source_table + '.' + f.name)));
    console.log('constraints:', JSON.stringify((t.constraints || []).map(c => c.name + ' ' + c.definition)));
    console.log('triggers:', JSON.stringify(t.triggers));
  }
  console.log('\n===== FUNCTIONS =====');
  for (const f of data.functions) {
    console.log('\n--- ' + f.name + '(' + f.identity_arguments + ') -> ' + f.result + ' | secdef=' + f.security_definer + ' vol=' + f.volatility + ' config=' + JSON.stringify(f.config) + ' exec=' + JSON.stringify(f.effective_execute) + ' ---');
    console.log(f.definition);
  }
  console.log('\n===== NOTIFICATION WRITERS =====');
  for (const f of (data.notification_writers || [])) {
    console.log('\n--- ' + f.name + '(' + f.identity_arguments + ') secdef=' + f.security_definer + ' ---');
    console.log(f.definition);
  }
  console.log('\n===== HELPER REFERENCERS =====');
  for (const f of (data.functions_referencing_membership_helper || [])) console.log(f.name + '(' + f.identity_arguments + ') secdef=' + f.security_definer);
  console.log('views:', JSON.stringify(data.views_referencing_membership_helper));
  console.log('\n===== GRAPH =====');
  console.log('roles', JSON.stringify(data.roles));
  console.log('publication', JSON.stringify(data.publication));
  console.log('fk_identity', JSON.stringify(data.all_fk_to_identity_tables));
  console.log('rls_context', JSON.stringify(data.public_tables_rls_context));
  console.log('schema_priv', JSON.stringify(data.schema_privileges));
  console.log('default_acl', JSON.stringify(data.default_acl));
}
