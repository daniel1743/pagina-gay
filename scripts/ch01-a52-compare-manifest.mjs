/**
 * Compara dos capturas/manifiestos del delta CH-01 A5.2.
 * Sólo secciones delta (excluye `traffic`). Salida JSON + exit 0 si 0 diffs.
 *
 * Uso: node scripts/ch01-a52-compare-manifest.mjs --expected=<a.json> --actual=<b.json>
 */
import fs from 'node:fs';

const SECTION_KEYS = [
  'tables', 'columns', 'constraints', 'indexes', 'functions', 'policies',
  'rls', 'realtime', 'tableGrants', 'triggers',
];

const keyOf = (entry) => {
  const args = entry.identityArguments === undefined ? '' : `(${entry.identityArguments})`;
  return `${entry.schema || 'public'}.${entry.table || ''}.${entry.name || ''}${args}`;
};
const canonical = (entry) => JSON.stringify(entry, Object.keys(entry).sort());
const sectionsOf = (payload) => payload.sections || payload;

export function compareManifests(expected, actual) {
  const A = sectionsOf(expected);
  const B = sectionsOf(actual);
  const report = {};
  for (const section of SECTION_KEYS) {
    if (!A[section]) continue;
    const mapA = new Map((A[section] || []).map((entry) => [keyOf(entry), entry]));
    const mapB = new Map((B[section] || []).map((entry) => [keyOf(entry), entry]));
    const diffs = [];
    for (const [id, a] of mapA) {
      const b = mapB.get(id);
      if (!b) { diffs.push({ object: id, issue: 'MISSING_IN_ACTUAL' }); continue; }
      if (canonical(a) !== canonical(b)) {
        const fields = {};
        for (const field of new Set([...Object.keys(a), ...Object.keys(b)])) {
          if (JSON.stringify(a[field]) !== JSON.stringify(b[field])) {
            fields[field] = { expected: a[field], actual: b[field] };
          }
        }
        diffs.push({ object: id, issue: 'FIELD_DIFF', fields });
      }
    }
    for (const id of mapB.keys()) if (!mapA.has(id)) diffs.push({ object: id, issue: 'EXTRA_IN_ACTUAL' });
    report[section] = diffs;
  }
  const total = Object.values(report).reduce((sum, list) => sum + list.length, 0);
  return { total, bySection: Object.fromEntries(Object.entries(report).map(([k, v]) => [k, v.length])), report };
}

const invokedDirectly = process.argv[1] && process.argv[1].endsWith('ch01-a52-compare-manifest.mjs');
if (invokedDirectly) {
  const args = Object.fromEntries(
    process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => a.slice(2).split('=')),
  );
  if (!args.expected || !args.actual) {
    console.error('Uso: --expected=<json> --actual=<json>');
    process.exit(4);
  }
  const result = compareManifests(
    JSON.parse(fs.readFileSync(args.expected, 'utf8')),
    JSON.parse(fs.readFileSync(args.actual, 'utf8')),
  );
  console.log(JSON.stringify({ ok: result.total === 0, total: result.total, bySection: result.bySection }, null, 2));
  if (result.total) console.error(JSON.stringify(result.report, null, 2).slice(0, 8000));
  process.exit(result.total === 0 ? 0 : 5);
}
