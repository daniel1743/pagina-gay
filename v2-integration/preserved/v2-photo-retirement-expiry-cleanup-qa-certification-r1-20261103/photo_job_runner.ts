/**
 * V2_PHOTO_RETIREMENT_EXPIRY_CLEANUP_QA_CERTIFICATION_R1 — single-job photo runner.
 *
 * Two modes, run with Bun from this directory:
 *   bun photo_job_runner.ts generate <out.jpg>
 *   bun photo_job_runner.ts process <photo_version_id>
 *
 * It runs the REAL production processor for exactly one version row. It does NOT
 * drain the queue: unrelated QA `processing` rows are never touched.
 *
 * Credentials come from the parent process environment and are never printed.
 * QA ref is enforced; Production aborts hard.
 */
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const [mode, arg] = process.argv.slice(2);
const URL_BASE = (process.env['VITE_SUPABASE_URL'] ?? '').replace(/\/+$/, '');
const SRK = process.env['SUPABASE_SERVICE_ROLE_KEY'] ?? '';
const QA_REF = 'lbabocnkvdxjuddbaarn';
const PROD_REF = 'uvggszuvxdrdbaaedqyr';
if (URL_BASE !== `https://${QA_REF}.supabase.co`) {
  console.error(JSON.stringify({ ok: false, error: 'TARGET_NOT_QA' }));
  process.exit(2);
}

const requireFromWorker = createRequire(
  new URL('../../approved/tools/photo-worker/package.json', import.meta.url),
);
const sharp = requireFromWorker('sharp');

function sha256(bytes: Buffer | Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

if (mode === 'generate') {
  const out = arg;
  if (!out) { console.error('usage: generate <out.jpg>'); process.exit(2); }
  const width = 960;
  const height = 720;
  const raw = Buffer.alloc(width * height * 3);
  let s = 0x2f6e2b1;
  for (let i = 0; i < raw.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    raw[i] = (s >>> 16) & 0xff;
  }
  const jpeg = await sharp(raw, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 82 })
    .toBuffer();
  writeFileSync(out, jpeg);
  console.log(JSON.stringify({
    ok: true, mode, out, bytes: jpeg.length, width, height, mime: 'image/jpeg', sha256: sha256(jpeg),
  }));
  process.exit(0);
}

if (mode === 'process') {
  const versionId = arg;
  if (!versionId) { console.error('usage: process <photo_version_id>'); process.exit(2); }
  const { processPhotoJob } = await import('../../approved/src/server/photo/derivative/processor.ts');
  const { createSharpEngine } = await import('../../approved/src/server/photo/derivative/engine.ts');
  const { createSupabaseJobStore, createSupabaseObjectStore } = await import(
    '../../approved/src/server/photo/derivative/supabase-io.ts'
  );
  const config = { url: URL_BASE, serviceRoleKey: SRK };
  const deps = {
    store: createSupabaseJobStore(config),
    objects: createSupabaseObjectStore(config),
    engine: createSharpEngine((bytes: Uint8Array) => sharp(bytes, { failOn: 'error', limitInputPixels: 40_000_000 })),
    log: () => {},
  };
  const outcome = await processPhotoJob(versionId, deps);
  console.log(JSON.stringify({ ok: outcome.outcome === 'activated', mode, versionId, outcome }));
  process.exit(outcome.outcome === 'activated' ? 0 : 1);
}

console.error('usage: photo_job_runner.ts generate <out.jpg> | process <photo_version_id>');
process.exit(2);
