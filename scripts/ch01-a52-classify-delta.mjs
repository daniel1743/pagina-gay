/**
 * CH-01 A5.2 — Clasificación EXACTA del delta (93/93) desde el manifiesto
 * entregado por el owner. Sin base de datos, sin inferencias.
 */
import fs from 'node:fs';
import {
  MANIFEST_SECTIONS,
  RECONCILIATION_DELTA,
  objectKey,
} from './ch01-a52-reconciliation-delta.mjs';

const manifest = JSON.parse(fs.readFileSync('CH01_A52_PRE_STEP2_MANIFEST.json', 'utf8'));
const rows = [];
const count = { CREATED: 0, REPLACED: 0, PRE_EXISTING_NOOP: 0, DROPPED_BY_STEP2: 0 };

for (const section of MANIFEST_SECTIONS) {
  const map = new Map((manifest.sections[section] || []).map((entry) => [objectKey(section, entry), entry]));
  for (const declared of RECONCILIATION_DELTA[section] || []) {
    const key = objectKey(section, declared);
    const entry = map.get(key);
    let klass;
    if (section === 'functions' && declared.step2Action === 'dropped-by-step2') {
      klass = entry.exists ? 'DROPPED_BY_STEP2' : 'PRE_EXISTING_NOOP';
    } else if (!entry.exists) {
      klass = 'CREATED';
    } else if (section === 'tableGrants' && declared.step2Action === 'preserved') {
      klass = 'PRE_EXISTING_NOOP';
    } else if (['columns', 'tables', 'indexes', 'constraints', 'realtime'].includes(section)) {
      klass = 'PRE_EXISTING_NOOP';
    } else if (section === 'rls') {
      klass = entry.enabled ? 'PRE_EXISTING_NOOP' : 'REPLACED';
    } else {
      klass = 'REPLACED';
    }
    count[klass] += 1;
    rows.push({ section, key, preExists: entry.exists, klass });
  }
}

const md = [
  '# CH-01 A5.2 — CLASIFICACIÓN EXACTA DEL DELTA (93/93)',
  '',
  '```',
  'source:    CH01_A52_PRE_STEP2_MANIFEST.json (owner-provided)',
  'manifest:  id CH01_A5_2_PRE_STATE_MANIFEST_CAPTURE · pre_step2 · uvggszuvxdrdbaaedqyr',
  `objects:   ${rows.length}`,
  'unresolved: 0',
  '```',
  '',
  '| # | Sección | Objeto | pre.exists | Clase |',
  '|---|---|---|---|---|',
  ...rows.map(
    (row, index) =>
      `| ${index + 1} | ${row.section} | \`${row.key}\` | ${row.preExists} | **${row.klass}** |`,
  ),
  '',
  '## Recuento',
  '',
  ...Object.entries(count).map(([klass, value]) => `- ${klass}: **${value}**`),
  '',
  '> Derivada exclusivamente del manifiesto exacto y del delta declarativo.',
  '',
];
fs.writeFileSync('CH01_A52_STEP2_DELTA_CLASSIFICATION.md', md.join('\n'), 'utf8');
console.log(JSON.stringify({ total: rows.length, count }, null, 2));
