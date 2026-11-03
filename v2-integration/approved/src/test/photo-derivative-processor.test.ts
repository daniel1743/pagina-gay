/**
 * Procesador de derivado — pruebas locales, sin red.
 *
 * Todo es ficticio: filas, reglas, motor y Storage son objetos en memoria. No se
 * toca QA ni Production, no se ejecuta SQL y no se firma ninguna URL.
 */

import { describe, expect, it } from 'vitest';
import type { PhotoVersionRow } from '@/server/photo/derivative/contract.ts';
import { unavailableEngine, type DerivativeEngine } from '@/server/photo/derivative/engine.ts';
import {
  drainPhotoJobs,
  pollProcessingJobs,
  processPhotoJob,
  type FailureCode,
  type JobStore,
  type ObjectStore,
  type ProcessingOutcome,
  type RejectCode,
  type RetryCode,
  type SetDerivativeResult,
  type SkipReason,
} from '@/server/photo/derivative/processor.ts';

const PROFILE = '11111111-1111-4111-8111-111111111111';
const OTHER_PROFILE = '22222222-2222-4222-8222-222222222222';
const VERSION = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const VERSION_2 = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const FOLDER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const ORIGINAL_PATH = `${PROFILE}/${FOLDER}/original.jpeg`;
const DERIVATIVE_PATH = `${PROFILE}/${FOLDER}/blurred.webp`;
const DECLARED_BYTES = 4096;

const RULES = {
  revision: '2026-10-28',
  recipeVersion: 'blur-v1',
  mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 10485760,
  minWidth: 320,
  minHeight: 320,
  maxPixels: 40000000,
};

function makeRow(overrides: Partial<PhotoVersionRow> = {}): PhotoVersionRow {
  return {
    id: VERSION,
    profile_id: PROFILE,
    state: 'processing',
    version_no: 1,
    original_bucket: 'profile-original',
    original_path: ORIGINAL_PATH,
    original_mime: 'image/jpeg',
    original_bytes: DECLARED_BYTES,
    blurred_path: null,
    created_at: '2026-10-30T10:00:00.000Z',
    ...overrides,
  };
}

type StoreSeed = {
  row?: PhotoVersionRow | null;
  rules?: unknown;
  activation?: SetDerivativeResult;
  failResult?: boolean;
  processing?: readonly string[];
};

function makeStore(seed: StoreSeed = {}) {
  const calls = {
    loadVersion: [] as string[],
    setDerivative: [] as Array<{ versionId: string; path: string; bytes: number }>,
    fail: [] as Array<{ versionId: string; reason: string }>,
  };
  const store: JobStore = {
    async loadVersion(versionId) {
      calls.loadVersion.push(versionId);
      return 'row' in seed ? (seed.row ?? null) : makeRow();
    },
    async loadRules() {
      return 'rules' in seed ? seed.rules : RULES;
    },
    async setDerivative(versionId, path, bytes) {
      calls.setDerivative.push({ versionId, path, bytes });
      return seed.activation ?? { kind: 'ok' };
    },
    async fail(versionId, reason) {
      calls.fail.push({ versionId, reason });
      return seed.failResult ?? true;
    },
    async listProcessing() {
      return seed.processing ?? [];
    },
  };
  return { store, calls };
}

function makeObjects(options: { download?: Uint8Array | null; uploadOk?: boolean } = {}) {
  const calls = {
    download: [] as Array<{ bucket: string; path: string }>,
    upload: [] as Array<{ bucket: string; path: string; bytes: number; contentType: string }>,
  };
  const objects: ObjectStore = {
    async download(bucket, path) {
      calls.download.push({ bucket, path });
      if ('download' in options) return options.download ?? null;
      return new Uint8Array(DECLARED_BYTES);
    },
    async upload(bucket, path, bytes, contentType) {
      calls.upload.push({ bucket, path, bytes: bytes.byteLength, contentType });
      return options.uploadOk ?? true;
    },
  };
  return { objects, calls };
}

function makeEngine(overrides: Partial<DerivativeEngine> = {}): DerivativeEngine {
  return {
    recipeVersion: overrides.recipeVersion ?? 'blur-v1',
    available: overrides.available ?? true,
    inspect:
      overrides.inspect ??
      (async () => ({ ok: true as const, mime: 'image/jpeg', width: 800, height: 900 })),
    blur:
      overrides.blur ??
      (async () => ({ ok: true as const, bytes: new Uint8Array(2048), mime: 'image/webp' })),
  };
}

function deps(
  store: JobStore,
  objects: ObjectStore,
  engine: DerivativeEngine = makeEngine(),
) {
  return { store, objects, engine };
}

function asActivated(result: ProcessingOutcome) {
  expect(result.outcome).toBe('activated');
  if (result.outcome !== 'activated') throw new Error('esperado activated');
  return result;
}
function asSkipped(result: ProcessingOutcome, reason: SkipReason) {
  expect(result.outcome).toBe('skipped');
  if (result.outcome !== 'skipped') throw new Error('esperado skipped');
  expect(result.reason).toBe(reason);
  return result;
}
function asFailed(result: ProcessingOutcome, code: FailureCode) {
  expect(result.outcome).toBe('failed');
  if (result.outcome !== 'failed') throw new Error('esperado failed');
  expect(result.code).toBe(code);
  return result;
}
function asRetryable(result: ProcessingOutcome, code: RetryCode) {
  expect(result.outcome).toBe('retryable');
  if (result.outcome !== 'retryable') throw new Error('esperado retryable');
  expect(result.code).toBe(code);
  return result;
}
function asRejected(result: ProcessingOutcome, code: RejectCode) {
  expect(result.outcome).toBe('rejected');
  if (result.outcome !== 'rejected') throw new Error('esperado rejected');
  expect(result.code).toBe(code);
  return result;
}

describe('procesador de derivado de foto', () => {
  it('HAPPY_PATH: escribe el derivado en la ruta canonica y activa por la unica puerta', async () => {
    const { store, calls: storeCalls } = makeStore();
    const { objects, calls: objectCalls } = makeObjects();

    const result = await processPhotoJob(VERSION, deps(store, objects));

    const activated = asActivated(result);
    expect(activated.path).toBe(DERIVATIVE_PATH);
    expect(activated.bytes).toBe(2048);

    expect(objectCalls.download).toEqual([{ bucket: 'profile-original', path: ORIGINAL_PATH }]);
    expect(objectCalls.upload).toEqual([
      { bucket: 'profile-blurred', path: DERIVATIVE_PATH, bytes: 2048, contentType: 'image/webp' },
    ]);
    expect(storeCalls.setDerivative).toEqual([
      { versionId: VERSION, path: DERIVATIVE_PATH, bytes: 2048 },
    ]);
    expect(storeCalls.fail).toEqual([]);
  });

  it('INVALID_JOB: un payload que no es uuid no toca la base', async () => {
    const { store, calls } = makeStore();
    const { objects } = makeObjects();

    asRejected(await processPhotoJob('no-soy-un-uuid', deps(store, objects)), 'invalid_job');
    asRejected(await processPhotoJob(null, deps(store, objects)), 'invalid_job');
    asRejected(await processPhotoJob(`${VERSION}/../x`, deps(store, objects)), 'invalid_job');

    expect(calls.loadVersion).toEqual([]);
  });

  it('MISSING_ORIGINAL: no se marca failed, se deja reintentable', async () => {
    const { store, calls } = makeStore();
    const { objects } = makeObjects({ download: null });

    asRetryable(await processPhotoJob(VERSION, deps(store, objects)), 'original_unavailable');
    expect(calls.fail).toEqual([]);
    expect(calls.setDerivative).toEqual([]);
  });

  it('INVALID_MIME: el formato real manda sobre el declarado', async () => {
    const { store, calls } = makeStore();
    const { objects } = makeObjects();
    const engine = makeEngine({
      inspect: async () => ({ ok: true, mime: 'image/gif', width: 800, height: 900 }),
    });

    const result = await processPhotoJob(VERSION, deps(store, objects, engine));
    asFailed(result, 'unsupported_format');
    expect(calls.fail).toEqual([{ versionId: VERSION, reason: 'unsupported_format' }]);
  });

  it('INVALID_MIME: un mime declarado fuera de las reglas vigentes no se procesa', async () => {
    const { store, calls } = makeStore({
      rules: { ...RULES, mimeTypes: ['image/png'] },
    });
    const { objects } = makeObjects();

    asFailed(await processPhotoJob(VERSION, deps(store, objects)), 'unsupported_format');
    expect(calls.fail).toEqual([{ versionId: VERSION, reason: 'unsupported_format' }]);
  });

  it('OVERSIZE: si el objeto real no pesa lo declarado, falla', async () => {
    const { store, calls } = makeStore();
    const { objects } = makeObjects({ download: new Uint8Array(DECLARED_BYTES + 1) });

    asFailed(await processPhotoJob(VERSION, deps(store, objects)), 'size_mismatch');
    expect(calls.fail).toEqual([{ versionId: VERSION, reason: 'size_mismatch' }]);
  });

  it('DIMENSIONS: por debajo del minimo de las reglas', async () => {
    const { store } = makeStore();
    const { objects } = makeObjects();
    const engine = makeEngine({
      inspect: async () => ({ ok: true, mime: 'image/jpeg', width: 200, height: 900 }),
    });

    asFailed(await processPhotoJob(VERSION, deps(store, objects, engine)), 'dimensions');
  });

  it('DERIVATIVE_FAILURE: el motor falla y la version queda failed con motivo', async () => {
    const { store, calls } = makeStore();
    const { objects, calls: objectCalls } = makeObjects();
    const engine = makeEngine({ blur: async () => ({ ok: false, reason: 'decoder_error' }) });

    asFailed(await processPhotoJob(VERSION, deps(store, objects, engine)), 'processing_error');
    expect(calls.fail).toEqual([{ versionId: VERSION, reason: 'processing_error' }]);
    expect(objectCalls.upload).toEqual([]);
  });

  it('DERIVATIVE_TOO_BIG: se aplica el tope del bucket, no una constante inventada', async () => {
    const { store } = makeStore();
    const { objects, calls: objectCalls } = makeObjects();
    const engine = makeEngine({
      blur: async () => ({ ok: true, bytes: new Uint8Array(4 * 1024 * 1024 + 1), mime: 'image/webp' }),
    });

    asFailed(await processPhotoJob(VERSION, deps(store, objects, engine)), 'derivative_size');
    expect(objectCalls.upload).toEqual([]);
  });

  it('RPC_FAILURE: un error transitorio de la RPC no activa y deja reintento', async () => {
    const { store, calls } = makeStore({
      activation: { kind: 'transient', detail: 'HTTP 503' },
    });
    const { objects } = makeObjects();

    asRetryable(await processPhotoJob(VERSION, deps(store, objects)), 'rpc_transient');
    expect(calls.fail).toEqual([]);
  });

  it('RPC_FAILURE: sin service_role la RPC responde FORBIDDEN y no se finge exito', async () => {
    const { store } = makeStore({ activation: { kind: 'forbidden' } });
    const { objects } = makeObjects();

    asRetryable(await processPhotoJob(VERSION, deps(store, objects)), 'rpc_forbidden');
  });

  it('RETRY_AFTER_FAILURE: una fila failed no se resucita; el reintento es version_no+1', async () => {
    const first = makeStore({ row: makeRow({ state: 'failed' }) });
    const firstObjects = makeObjects();

    asSkipped(
      await processPhotoJob(VERSION, deps(first.store, firstObjects.objects)),
      'failed_state',
    );
    expect(first.calls.loadVersion).toEqual([VERSION]);
    expect(first.calls.fail).toEqual([]);
    expect(first.calls.setDerivative).toEqual([]);
    expect(firstObjects.calls.download).toEqual([]);

    const second = makeStore({
      row: makeRow({ id: VERSION_2, version_no: 2 }),
      processing: [VERSION_2],
    });
    const secondObjects = makeObjects();

    asActivated(
      await processPhotoJob(VERSION_2, deps(second.store, secondObjects.objects)),
    );
    expect(second.calls.setDerivative).toEqual([
      { versionId: VERSION_2, path: DERIVATIVE_PATH, bytes: 2048 },
    ]);
  });

  it('DUPLICATE_DELIVERY: el mismo aviso dos veces procesa una sola vez', async () => {
    const { store, calls } = makeStore();
    const { objects, calls: objectCalls } = makeObjects();

    const report = await drainPhotoJobs([VERSION, VERSION], deps(store, objects));

    expect(report.received).toBe(2);
    expect(report.activated).toBe(1);
    expect(report.skipped).toBe(1);
    expect(report.outcomes[1]).toEqual({
      outcome: 'skipped',
      versionId: VERSION,
      reason: 'duplicate_delivery',
    });
    expect(calls.setDerivative).toHaveLength(1);
    expect(objectCalls.upload).toHaveLength(1);
  });

  it('DUPLICATE_DELIVERY: un reenvio tras activar lo detiene la puerta de estado', async () => {
    const { store, calls } = makeStore({ row: makeRow({ state: 'ready' }) });
    const { objects } = makeObjects();

    asSkipped(await processPhotoJob(VERSION, deps(store, objects)), 'already_ready');
    expect(calls.setDerivative).toEqual([]);
  });

  it('VERSION_REPLACED_MID_PROCESS: PHOTO_VERSION_CHANGED no resucita la version', async () => {
    const { store } = makeStore({ activation: { kind: 'version_changed' } });
    const { objects } = makeObjects();

    asSkipped(await processPhotoJob(VERSION, deps(store, objects)), 'retired');
  });

  it('RETIRED_VERSION/TARGET: una version retirada no se procesa ni se toca', async () => {
    const { store, calls } = makeStore({ row: makeRow({ state: 'retired' }) });
    const { objects, calls: objectCalls } = makeObjects();

    asSkipped(await processPhotoJob(VERSION, deps(store, objects)), 'retired');
    expect(objectCalls.download).toEqual([]);
    expect(calls.setDerivative).toEqual([]);
  });

  it('NOT_PROCESSING: un aviso prematuro (pending_upload) se descarta', async () => {
    const { store } = makeStore({ row: makeRow({ state: 'pending_upload' }) });
    const { objects } = makeObjects();

    asSkipped(await processPhotoJob(VERSION, deps(store, objects)), 'not_processing');
  });

  it('CROSS_USER_ATTEMPT: la carpeta del original no es la del perfil de la fila', async () => {
    const { store, calls } = makeStore({
      row: makeRow({ profile_id: OTHER_PROFILE }),
    });
    const { objects, calls: objectCalls } = makeObjects();

    asRejected(await processPhotoJob(VERSION, deps(store, objects)), 'cross_user');
    expect(objectCalls.download).toEqual([]);
    expect(objectCalls.upload).toEqual([]);
    expect(calls.setDerivative).toEqual([]);
  });

  it('PATH_TRAVERSAL: una ruta fuera de la forma canonica no llega a Storage', async () => {
    const { store } = makeStore({
      row: makeRow({ original_path: `${PROFILE}/../../etc/original.jpeg` }),
    });
    const { objects, calls } = makeObjects();

    asFailed(await processPhotoJob(VERSION, deps(store, objects)), 'processing_error');
    expect(calls.download).toEqual([]);
    expect(calls.upload).toEqual([]);
  });

  it('FAIL_CLOSED: sin reglas de la base no se completa con constantes locales', async () => {
    const missing = makeStore({ rules: null });
    asRetryable(
      await processPhotoJob(VERSION, deps(missing.store, makeObjects().objects)),
      'rules_unavailable',
    );

    const incomplete = makeStore({ rules: { ...RULES, minWidth: undefined } });
    asRetryable(
      await processPhotoJob(VERSION, deps(incomplete.store, makeObjects().objects)),
      'rules_unavailable',
    );
  });

  it('FAIL_CLOSED: una receta que el motor no sabe producir no activa nada', async () => {
    const { store } = makeStore({ rules: { ...RULES, recipeVersion: 'blur-v2' } });
    const { objects, calls } = makeObjects();

    asRetryable(await processPhotoJob(VERSION, deps(store, objects)), 'recipe_unsupported');
    expect(calls.upload).toEqual([]);
  });

  it('FAIL_CLOSED: el motor por defecto (sharp no instalado) no activa nada', async () => {
    const { store, calls } = makeStore();
    const { objects, calls: objectCalls } = makeObjects();

    asRetryable(
      await processPhotoJob(VERSION, deps(store, objects, unavailableEngine)),
      'engine_unavailable',
    );
    expect(objectCalls.download).toEqual([]);
    expect(calls.setDerivative).toEqual([]);
  });

  it('POLL_FALLBACK: recupera las filas processing cuando el aviso se perdio', async () => {
    const { store, calls } = makeStore({ processing: [VERSION] });
    const { objects } = makeObjects();

    const report = await pollProcessingJobs(deps(store, objects));

    expect(report.received).toBe(1);
    expect(report.activated).toBe(1);
    expect(calls.setDerivative).toHaveLength(1);
  });
});
