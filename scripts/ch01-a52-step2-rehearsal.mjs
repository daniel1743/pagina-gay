/**
 * CH-01 A5.2 — Rehearsal EXACTO de Step 2 en PostgreSQL descartable.
 *
 * Fuente de verdad: CH01_A52_PRE_STEP2_MANIFEST.json (owner).
 * No toca el remoto. Construye el pre-estado desde el manifiesto, aplica la
 * migración, captura el post, verifica, prueba privilegios, inyecta fallos y
 * ejecuta el rollback generado, comparando el esquema resultante.
 */
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const PG_BIN = process.env.A52_PG_BIN || 'C:\\Users\\Lenovo\\PostgreSQL\\17\\bin';
const PSQL = path.join(PG_BIN, 'psql.exe');
const INITDB = path.join(PG_BIN, 'initdb.exe');
const PG_CTL = path.join(PG_BIN, 'pg_ctl.exe');
const MIGRATION = 'supabase/migrations/202608270040_ch01_legacy_schema_reconciliation.sql';
const CAPTURE_SQL = 'supabase/preflight/ch01_a52_pre_state_manifest.sql';
const OWNER_MANIFEST = 'CH01_A52_PRE_STEP2_MANIFEST.json';

const log = (...args) => console.log(new Date().toISOString(), ...args);
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'a52step2-'));
const dataDir = path.join(work, 'data');
const logFile = path.join(work, 'server.log');
let port = null;
const results = { steps: {}, checks: {}, injection: {}, rollback: {}, diff: {} };
const save = (file, value) => fs.writeFileSync(path.join(work, file), `${JSON.stringify(value, null, 2)}\n`);

const freePort = () =>
  new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port: value } = server.address();
      server.close(() => resolve(value));
    });
  });

const psql = (db, args, opts = {}) =>
  spawnSync(
    PSQL,
    ['-X', '-q', '-h', '127.0.0.1', '-p', String(port), '-U', 'postgres', '-d', db, ...args],
    { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, ...opts },
  );
const sql = (db, text) => psql(db, ['-v', 'ON_ERROR_STOP=1', '-c', text]);
const sqlFile = (db, file) => psql(db, ['-v', 'ON_ERROR_STOP=1', '-f', path.resolve(file)]);

const must = (res, label) => {
  if (res.status !== 0) {
    throw new Error(`${label} failed (${res.status}): ${res.stderr || res.stdout}`);
  }
  return res;
};

const admin = (statement, db = 'postgres') => must(sql(db, statement), statement);

const capture = (db) => {
  const res = must(psql(db, ['-t', '-A', '-f', path.resolve(CAPTURE_SQL)]), `capture ${db}`);
  const parsed = JSON.parse(res.stdout);
  return parsed;
};

/**
 * Captura con fase explícita. El SQL de preflight declara `capture_phase` como
 * literal editable (ver cabecera del script); aquí se sustituye sin alterar el
 * resto de la consulta, igual que haría el owner antes de un post_step2.
 */
const captureWithPhase = (db, phase) => {
  const text = fs
    .readFileSync(CAPTURE_SQL, 'utf8')
    .replace("'pre_step2'::text", `'${phase}'::text`);
  const file = path.join(work, `capture-${phase}.sql`);
  fs.writeFileSync(file, text, 'utf8');
  const res = must(psql(db, ['-t', '-A', '-f', file]), `capture ${phase} ${db}`);
  const parsed = JSON.parse(res.stdout);
  if (phase !== 'pre_step2') parsed.id = 'CH01_A5_2_POST_STEP2_MANIFEST_CAPTURE';
  return parsed;
};

const sectionsOf = (capturePayload) => capturePayload.sections || capturePayload;
const sortedEntry = (entry) => JSON.stringify(entry, Object.keys(entry).sort());
const normalizeSection = (section, entries) =>
  [...(entries || [])]
    .map((entry) => JSON.stringify(entry, Object.keys(entry).sort()))
    .sort();
const fingerprint = (payload) => {
  const sections = sectionsOf(payload);
  const material = {};
  for (const key of Object.keys(sections).sort()) {
    if (key === 'traffic') continue;
    material[key] = normalizeSection(key, sections[key]);
  }
  return crypto.createHash('sha256').update(JSON.stringify(material)).digest('hex').toUpperCase();
};

const setupCluster = async () => {
  port = await freePort();
  const init = spawnSync(
    INITDB,
    ['-D', dataDir, '-U', 'postgres', '-A', 'trust', '-E', 'UTF8', '--locale=C', '--no-sync'],
    { encoding: 'utf8' },
  );
  if (init.status !== 0) throw new Error(`initdb: ${init.stderr || init.stdout}`);
  const start = spawnSync(
    PG_CTL,
    ['-D', dataDir, '-l', logFile, '-o', `-p ${port} -c listen_addresses=127.0.0.1 -c fsync=off -c wal_level=logical`, '-w', '-t', '60', 'start'],
    { stdio: 'ignore' },
  );
  if (start.status !== 0) {
    throw new Error(`pg_ctl start: ${fs.existsSync(logFile) ? fs.readFileSync(logFile, 'utf8') : ''}`);
  }
  log('cluster ready on', port);
};

const stopCluster = () => {
  try {
    spawnSync(PG_CTL, ['-D', dataDir, '-m', 'immediate', '-w', 'stop'], { stdio: 'ignore' });
  } catch {
    /* noop */
  }
  try {
    fs.rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch {
    /* noop */
  }
};

export { work, port, psql, sql, sqlFile, must, admin, capture, captureWithPhase, sectionsOf, fingerprint, setupCluster, stopCluster, results, save, log, MIGRATION, OWNER_MANIFEST };
