/**
 * Worker dedicado del derivado de foto V2.
 *
 * Consume filas `processing`, descarga el original privado con service_role,
 * aplica blur-v1 con sharp/libvips y llama a `photo_set_derivative`, la única
 * puerta que puede llevar una versión a `ready`.
 *
 * Modos:
 *   bun worker.ts --once                 # un lote bajo demanda y salir
 *   bun worker.ts --interval-ms 5000     # vigilancia dedicada, no Vercel
 *   bun worker.ts --sweep                # informe de mantenimiento (dry-run)
 *
 * El procesador es secuencial por lote y deduplica UUIDs. La ruta de salida es
 * determinista y la subida usa upsert; repetir una entrega no crea otro objeto.
 */
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { resolveRuntimeEnvironment, decodeJwtPayload } from '../../src/shared/runtime-environment.ts';
import { pollProcessingJobs } from '../../src/server/photo/derivative/processor.ts';
import type { ProcessorDeps } from '../../src/server/photo/derivative/processor.ts';
import { createSharpEngine } from '../../src/server/photo/derivative/engine.ts';
import {
  createSupabaseJobStore,
  createSupabaseObjectStore,
  listObjectRefs,
  loadScanVersions,
} from '../../src/server/photo/derivative/supabase-io.ts';
import type { SupabaseAdminConfig } from '../../src/server/photo/derivative/supabase-io.ts';
import { scanPhotoOrphans } from '../../src/server/photo/derivative/orphan-scan.ts';
import { DEC04_TEMP_FILE_MAX_AGE_MINUTES, planPhotoMaintenance } from '../../src/server/photo/derivative/maintenance.ts';

type Args = Record<string, string | boolean>;

function parseArgs(argv: readonly string[]): Args {
  const out: Args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const raw = argv[i]!;
    if (!raw.startsWith('--')) continue;
    const body = raw.slice(2);
    const eq = body.indexOf('=');
    if (eq !== -1) {
      out[body.slice(0, eq)] = body.slice(eq + 1);
      continue;
    }
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) {
      out[body] = next;
      i += 1;
    } else out[body] = true;
  }
  return out;
}

function loadEnvFile(path: string | undefined): void {
  if (path === undefined) return;
  const text = readFileSync(path, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const match = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line.trim());
    if (match === null) continue;
    const key = match[1]!;
    if (process.env[key] === undefined) process.env[key] = match[2]!.replace(/^["']|["']$/g, '');
  }
}

function log(event: Record<string, unknown>): void {
  process.stdout.write(`${JSON.stringify({ at: new Date().toISOString(), service: 'photo-worker', ...event })}\n`);
}

function resolveConfig(): SupabaseAdminConfig {
  const url = process.env['VITE_SUPABASE_URL'] ?? process.env['SUPABASE_URL'];
  const anonKey = process.env['VITE_SUPABASE_ANON_KEY'] ?? process.env['SUPABASE_ANON_KEY'];
  const serviceRoleKey = process.env['SUPABASE_SERVICE_ROLE_KEY'];
  const resolution = resolveRuntimeEnvironment({
    target: process.env['RUNTIME_TARGET'],
    qaAllowedRef: process.env['QA_ALLOWED_REF'],
    url,
    anonKey,
  });
  if (!resolution.ok) {
    log({ event: 'worker.refused', reason: resolution.reason });
    throw new Error(`runtime environment denied: ${resolution.reason}`);
  }
  if (!serviceRoleKey) throw new Error('service role key missing');

  const payload = decodeJwtPayload(serviceRoleKey);
  if (!payload || payload.role !== 'service_role') throw new Error('service role key rejected: not a service_role JWT');
  if (payload.ref !== resolution.projectRef) throw new Error('service role key rejected: ref/runtime mismatch');
  if (resolution.supabaseUrl !== `https://${payload.ref}.supabase.co`) throw new Error('service role key rejected: url/ref mismatch');

  log({ event: 'worker.ready', projectRef: resolution.projectRef });
  return { url: resolution.supabaseUrl, serviceRoleKey };
}

function deps(config: SupabaseAdminConfig): ProcessorDeps {
  return {
    store: createSupabaseJobStore(config),
    objects: createSupabaseObjectStore(config),
    engine: createSharpEngine((bytes) => sharp(bytes, { failOn: 'error', limitInputPixels: 40_000_000 })),
    log,
  };
}

async function sweep(config: SupabaseAdminConfig, args: Args): Promise<void> {
  const apply = args['apply'] === true;
  const profileId = typeof args['profile'] === 'string' ? args['profile'] : null;
  const olderThan = Number(
    typeof args['older-than-minutes'] === 'string'
      ? args['older-than-minutes']
      : String(DEC04_TEMP_FILE_MAX_AGE_MINUTES),
  );
  const purgeRetired = args['purge-retired'] === true;
  const now = new Date().toISOString();
  if (apply && (profileId === null || !/^[0-9a-f-]{36}$/i.test(profileId))) {
    throw new Error('--apply requires --profile <uuid>; global purge is forbidden');
  }
  if (!Number.isFinite(olderThan) || olderThan < 0) throw new Error('invalid --older-than-minutes');

  const versions = await loadScanVersions(config, { pageSize: 500 });
  if (!versions.complete) throw new Error('version listing truncated; refusing to sweep');
  const objects = [];
  let listingComplete = true;
  for (const bucket of ['profile-original', 'profile-blurred'] as const) {
    const list = await listObjectRefs(config, bucket, { maxObjects: 20000, maxDepth: 6 });
    objects.push(...list.objects);
    if (!list.complete) listingComplete = false;
  }
  const report = scanPhotoOrphans({
    versions: versions.versions,
    objects,
    scannedAt: now,
    staleProcessingMinutes: Math.max(1, olderThan),
    objectListingComplete: listingComplete,
  });
  const plan = profileId === null ? null : planPhotoMaintenance(report, versions.versions, objects, {
    profileId,
    olderThanMinutes: olderThan,
    now,
    purgeRetired,
  });
  log({
    event: 'sweep.report',
    versions: report.versionsInspected,
    objects: report.objectsInspected,
    complete: report.complete,
    candidateCounts: report.candidateCounts,
    findings: report.findings.length,
    plan: plan === null ? null : { actions: plan.actions.length, skipped: plan.skipped.length, actionsDetail: plan.actions },
  });
  if (!apply || plan === null) return;
  const store = createSupabaseJobStore(config);
  const objectStore = createSupabaseObjectStore(config);
  const results = [];
  for (const action of plan.actions) {
    if (action.kind === 'mark_failed') results.push({ action, ok: await store.fail(action.versionId, action.reason) });
    else {
      if (objectStore.remove === undefined) throw new Error('object store has no remove()');
      results.push({ action, ok: await objectStore.remove(action.bucket, action.path) });
    }
  }
  log({ event: 'sweep.applied', results });
}

async function watch(config: SupabaseAdminConfig, args: Args): Promise<void> {
  const interval = Number(typeof args['interval-ms'] === 'string' ? args['interval-ms'] : '5000');
  const limit = Number(typeof args['limit'] === 'string' ? args['limit'] : '20');
  const maxRetries = Number(typeof args['max-retries'] === 'string' ? args['max-retries'] : '3');
  const once = args['once'] === true;
  if (!Number.isFinite(interval) || interval < 250) throw new Error('invalid --interval-ms; minimum is 250');
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new Error('invalid --limit; expected 1..100');
  if (!Number.isSafeInteger(maxRetries) || maxRetries < 1 || maxRetries > 10) throw new Error('invalid --max-retries; expected 1..10');
  const baseProcessor = deps(config);
  const retryAttempts = new Map<string, number>();
  const exhausted = new Set<string>();
  const processor: ProcessorDeps = {
    ...baseProcessor,
    store: {
      ...baseProcessor.store,
      listProcessing: async (requestedLimit) => {
        const ids = await baseProcessor.store.listProcessing(requestedLimit);
        return ids.filter((id) => !exhausted.has(id));
      },
    },
  };
  for (;;) {
    const report = await pollProcessingJobs(processor, limit);
    if (report.received > 0) {
      log({ event: 'worker.drain', received: report.received, activated: report.activated, failed: report.failed, retryable: report.retryable, skipped: report.skipped, rejected: report.rejected });
    }
    for (const outcome of report.outcomes) {
      if (outcome.outcome !== 'retryable') continue;
      const attempts = (retryAttempts.get(outcome.versionId) ?? 0) + 1;
      retryAttempts.set(outcome.versionId, attempts);
      if (attempts >= maxRetries) {
        exhausted.add(outcome.versionId);
        log({ event: 'worker.retry_budget_exhausted', versionId: outcome.versionId, attempts, maxRetries });
      }
    }
    if (once) return;
    await new Promise((resolve) => setTimeout(resolve, interval));
  }
}

const args = parseArgs(process.argv.slice(2));
loadEnvFile(typeof args['env'] === 'string' ? args['env'] : undefined);
try {
  const config = resolveConfig();
  if (args['sweep'] === true) await sweep(config, args);
  else await watch(config, args);
} catch (error) {
  log({ event: 'worker.fatal', detail: error instanceof Error ? error.message : String(error) });
  process.exit(1);
}
