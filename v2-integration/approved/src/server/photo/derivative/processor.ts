/**
 * PROCESADOR DEL DERIVADO — el consumidor que faltaba.
 *
 * `photo_activate` emite `pg_notify('photo_processing', <version_id>)` y, hasta
 * ahora, nadie escuchaba: la fila se quedaba en `processing` para siempre y el
 * onboarding no podía completarse. Este módulo consume ese trabajo.
 *
 * No inventa la puerta de salida: la única forma de llegar a `ready` es
 * `photo_set_derivative(uuid, text, integer)`, security definer, sólo
 * `service_role`, que además retira la versión `ready` anterior y lanza
 * `PHOTO_VERSION_CHANGED` si la fila ya no está en `processing`.
 *
 * Orden de los pasos (cada uno es un corte duro: si falla, no se avanza):
 *   1. identidad del trabajo (uuid del payload)
 *   2. fila real (la fila manda, no el evento)
 *   3. puerta de estado (`processing` y nada más)
 *   4. ruta canónica del derivado, derivada de la ruta REAL del original
 *   5. reglas de la base (`photo_rules`, no constantes locales)
 *   6. mime y tamaño DECLARADOS frente a las reglas
 *   7. bytes reales del original (sólo backend, sólo service role)
 *   8. tamaño real == declarado
 *   9. formato real y dimensiones reales, decodificando
 *  10. derivado (`blur-v1`)
 *  11. tope de bytes del derivado
 *  12. subida al bucket canónico (upsert: misma ruta, no duplica)
 *  13. `photo_set_derivative` — único camino a `ready`
 */

import {
  PHOTO_BLURRED_BUCKET,
  PHOTO_DERIVATIVE_MIME,
  PHOTO_ORIGINAL_BUCKET,
  PHOTO_PROCESSING_CHANNEL,
  PHOTO_SUPPORTED_RECIPES,
  derivativePathFor,
  isVersionIdPayload,
  parsePhotoRules,
  type PhotoRules,
  type PhotoVersionRow,
} from './contract.ts';
import type { DerivativeEngine } from './engine.ts';

/** Vocabulario de fallo de `V2_PHOTO_UPLOAD_PRODUCER_BACKEND_PREFLIGHT_R1.md` §F. */
export type FailureCode =
  | 'size_mismatch'
  | 'unsupported_format'
  | 'dimensions'
  | 'derivative_size'
  | 'processing_error';

/**
 * Cierres del planificador de mantenimiento (`maintenance.ts`). NO son fallos
 * de la foto: la fila se cierra por tiempo, no por lo que contiene. Vocabulario
 * distinto y cerrado, tomado de `P0_PROFILE_PHOTO_SERVER_PIPELINE_DESIGN_R1.md`:
 * `pending_upload` caducada → `upload_expired`; `processing` atascada →
 * `processing_timeout`.
 */
export type MaintenanceCloseReason = 'upload_expired' | 'processing_timeout';

/**
 * Fallos que NO se escriben como `failed`: son de infraestructura o de
 * configuración, no de la foto. La fila se queda en `processing` y el escaneo
 * de huérfanos la verá como `stale_processing`. Es preferible una fila stale
 * visible a marcar como fallida la foto de alguien por un timeout de red.
 *
 * Tensión declarada: sin reintento automático, una fila `retryable` no avanza
 * sola. El escaneo la reporta y el reintento del usuario crea `version_no+1`.
 */
export type RetryCode =
  | 'rules_unavailable'
  | 'recipe_unsupported'
  | 'engine_unavailable'
  | 'original_unavailable'
  | 'rpc_forbidden'
  | 'rpc_transient'
  | 'upload_failed';

export type SkipReason =
  | 'not_found'
  | 'already_ready'
  | 'retired'
  | 'failed_state'
  | 'not_processing'
  | 'duplicate_delivery';

export type RejectCode = 'invalid_job' | 'inconsistent_row' | 'cross_user';

export type ProcessingOutcome =
  | {
      readonly outcome: 'activated';
      readonly versionId: string;
      readonly path: string;
      readonly bytes: number;
    }
  | { readonly outcome: 'skipped'; readonly versionId: string; readonly reason: SkipReason }
  | { readonly outcome: 'rejected'; readonly versionId: string | null; readonly code: RejectCode }
  | {
      readonly outcome: 'failed';
      readonly versionId: string;
      readonly code: FailureCode;
      /** `false` si ni siquiera se pudo persistir el fallo. */
      readonly persisted: boolean;
    }
  | {
      readonly outcome: 'retryable';
      readonly versionId: string;
      readonly code: RetryCode;
      readonly detail?: string;
    };

export type SetDerivativeResult =
  | { readonly kind: 'ok' }
  | { readonly kind: 'version_changed' }
  | { readonly kind: 'forbidden' }
  | { readonly kind: 'transient'; readonly detail: string };

/**
 * Lo que el puerto `fail` escribe en `process_error`.
 *
 * `photo_fail(p_reason text)` guarda texto libre (`left(...,200)`): la base no
 * distingue ambos vocabularios. El puerto tampoco debe fingir que sólo existe
 * uno, pero NO se amplía `FailureCode`: ese union sigue siendo el vocabulario
 * cerrado de fallo de procesamiento. Este alias sólo declara que el mismo
 * puerto de persistencia recibe también los cierres por tiempo.
 */
export type FailReason = FailureCode | MaintenanceCloseReason;

/** Lecturas y escrituras de la base. El procesador no habla PostgREST. */
export type JobStore = Readonly<{
  loadVersion(versionId: string): Promise<PhotoVersionRow | null>;
  /** Valor de `photo_get_rules()` en crudo; el parseo es del procesador. */
  loadRules(): Promise<unknown>;
  setDerivative(versionId: string, path: string, bytes: number): Promise<SetDerivativeResult>;
  fail(versionId: string, reason: FailReason): Promise<boolean>;
  /** Respaldo por sondeo cuando el aviso se pierde (NOTIFY no es duradero). */
  listProcessing(limit: number): Promise<readonly string[]>;
}>;

/** Storage. `download` devuelve `null` si el objeto no existe. */
export type ObjectStore = Readonly<{
  download(bucket: string, path: string): Promise<Uint8Array | null>;
  upload(bucket: string, path: string, bytes: Uint8Array, contentType: string): Promise<boolean>;
  /**
   * Borrado administrativo (`service_role`) para la limpieza controlada de
   * huérfanos. El procesador NO lo usa: sólo `maintenance`/el worker. Opcional
   * para que los dobles de prueba del procesador sigan siendo mínimos.
   */
  remove?(bucket: string, path: string): Promise<boolean>;
}>;

export type ProcessorDeps = Readonly<{
  store: JobStore;
  objects: ObjectStore;
  engine: DerivativeEngine;
  /** Registro estructurado. Nunca recibe la clave, sólo hechos del trabajo. */
  log?: (event: Readonly<Record<string, unknown>>) => void;
}>;

const PROCESSING = 'processing';

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function markFailed(
  deps: ProcessorDeps,
  versionId: string,
  code: FailureCode,
): Promise<ProcessingOutcome> {
  let persisted = false;
  try {
    persisted = await deps.store.fail(versionId, code);
  } catch {
    persisted = false;
  }
  return { outcome: 'failed', versionId, code, persisted };
}

/**
 * Procesa UN trabajo. Nunca lanza: todo se traduce a `ProcessingOutcome`, para
 * que un fallo de un trabajo no tumbe el drenaje de la cola.
 */
export async function processPhotoJob(
  payload: unknown,
  deps: ProcessorDeps,
): Promise<ProcessingOutcome> {
  const log = (event: Record<string, unknown>): void => {
    deps.log?.({ channel: PHOTO_PROCESSING_CHANNEL, ...event });
  };

  // 1. Identidad del trabajo: el payload documentado es el uuid de la versión.
  if (!isVersionIdPayload(payload)) {
    log({ event: 'photo.job.rejected', code: 'invalid_job' });
    return { outcome: 'rejected', versionId: null, code: 'invalid_job' };
  }
  const versionId = payload.toLowerCase();

  // 2. La fila manda. Un evento no puede aportar datos que la fila no tenga.
  let row: PhotoVersionRow | null;
  try {
    row = await deps.store.loadVersion(versionId);
  } catch (error) {
    log({ event: 'photo.job.retryable', versionId, code: 'rpc_transient', detail: describe(error) });
    return { outcome: 'retryable', versionId, code: 'rpc_transient', detail: describe(error) };
  }
  if (row === null) {
    log({ event: 'photo.job.skipped', versionId, reason: 'not_found' });
    return { outcome: 'skipped', versionId, reason: 'not_found' };
  }

  // 3. Puerta de estado. Reenviar un aviso es normal; resucitar una versión
  //    cerrada no. `failed` NO se reintenta sobre la misma fila: el reintento
  //    del producto es `version_no + 1`.
  switch (row.state) {
    case PROCESSING:
      break;
    case 'ready':
      log({ event: 'photo.job.skipped', versionId, reason: 'already_ready' });
      return { outcome: 'skipped', versionId, reason: 'already_ready' };
    case 'retired':
      log({ event: 'photo.job.skipped', versionId, reason: 'retired' });
      return { outcome: 'skipped', versionId, reason: 'retired' };
    case 'failed':
      log({ event: 'photo.job.skipped', versionId, reason: 'failed_state' });
      return { outcome: 'skipped', versionId, reason: 'failed_state' };
    case 'pending_upload':
      // El aviso sólo se emite al pasar a `processing`. Si llegó antes, el
      // trabajo es prematuro: se descarta, `photo_activate` volverá a avisar.
      log({ event: 'photo.job.skipped', versionId, reason: 'not_processing' });
      return { outcome: 'skipped', versionId, reason: 'not_processing' };
    default:
      log({ event: 'photo.job.rejected', versionId, code: 'inconsistent_row', state: row.state });
      return { outcome: 'rejected', versionId, code: 'inconsistent_row' };
  }

  // 3b. Bucket del original: el CHECK lo fija a uno. Si no coincide, la fila
  //     está fuera del contrato y no se toca Storage.
  if (row.original_bucket !== PHOTO_ORIGINAL_BUCKET) {
    return markFailed(deps, versionId, 'processing_error');
  }

  // 4. Ruta del derivado. De aquí salen a la vez PATH_TRAVERSAL y
  //    CROSS_USER_PROCESSING: la carpeta tiene que ser la del propio perfil.
  const pathDecision = derivativePathFor(row);
  if (!pathDecision.ok) {
    if (pathDecision.reason === 'profile_mismatch') {
      log({ event: 'photo.job.rejected', versionId, code: 'cross_user', profileId: row.profile_id });
      return { outcome: 'rejected', versionId, code: 'cross_user' };
    }
    // Ruta imposible de reparar: no hay derivado que subir y no se adivina una.
    return markFailed(deps, versionId, 'processing_error');
  }
  const derivativePath = pathDecision.path;

  // 5. Reglas de la base. Si no se pueden leer o no parsean, NO se completan
  //    con constantes locales (drift D-02): no se activa nada.
  let rules: PhotoRules | null;
  try {
    rules = parsePhotoRules(await deps.store.loadRules());
  } catch (error) {
    return { outcome: 'retryable', versionId, code: 'rules_unavailable', detail: describe(error) };
  }
  if (rules === null) {
    log({ event: 'photo.job.retryable', versionId, code: 'rules_unavailable' });
    return { outcome: 'retryable', versionId, code: 'rules_unavailable' };
  }
  if (!(PHOTO_SUPPORTED_RECIPES as readonly string[]).includes(rules.recipeVersion)) {
    log({ event: 'photo.job.retryable', versionId, code: 'recipe_unsupported', recipe: rules.recipeVersion });
    return { outcome: 'retryable', versionId, code: 'recipe_unsupported' };
  }
  if (!deps.engine.available || deps.engine.recipeVersion !== rules.recipeVersion) {
    log({ event: 'photo.job.retryable', versionId, code: 'engine_unavailable' });
    return { outcome: 'retryable', versionId, code: 'engine_unavailable' };
  }

  // 6. Lo declarado frente a las reglas vigentes.
  if (!rules.mimeTypes.includes(row.original_mime)) {
    return markFailed(deps, versionId, 'unsupported_format');
  }
  if (!Number.isSafeInteger(row.original_bytes) || row.original_bytes < 1 || row.original_bytes > rules.maxBytes) {
    return markFailed(deps, versionId, 'size_mismatch');
  }

  // 7. Original: sólo desde el backend, sólo con service role.
  let original: Uint8Array | null;
  try {
    original = await deps.objects.download(PHOTO_ORIGINAL_BUCKET, row.original_path);
  } catch (error) {
    return { outcome: 'retryable', versionId, code: 'original_unavailable', detail: describe(error) };
  }
  if (original === null) {
    // Puede ser que el cliente todavía esté subiendo, o que nunca subió. No se
    // marca `failed` por esto: el escaneo lo reporta como huérfano.
    log({ event: 'photo.job.retryable', versionId, code: 'original_unavailable' });
    return { outcome: 'retryable', versionId, code: 'original_unavailable' };
  }

  // 8. Tamaño real == declarado. La fila dice cuánto pesa; si no coincide, el
  //    objeto no es el que se validó.
  if (original.byteLength !== row.original_bytes) {
    return markFailed(deps, versionId, 'size_mismatch');
  }

  // 9. Formato y dimensiones REALES, decodificando; no se cree al cliente.
  const inspection = await deps.engine.inspect(original);
  if (!inspection.ok) {
    return markFailed(
      deps,
      versionId,
      inspection.reason === 'unsupported_format' ? 'unsupported_format' : 'processing_error',
    );
  }
  if (inspection.mime !== row.original_mime) {
    return markFailed(deps, versionId, 'unsupported_format');
  }
  if (
    inspection.width < rules.minWidth ||
    inspection.height < rules.minHeight ||
    inspection.width * inspection.height > rules.maxPixels
  ) {
    return markFailed(deps, versionId, 'dimensions');
  }

  // 10. Derivado.
  const blurred = await deps.engine.blur(original);
  if (!blurred.ok) {
    log({ event: 'photo.job.failed_blur', versionId, detail: blurred.reason });
    return markFailed(deps, versionId, 'processing_error');
  }

  // 11. Tope del derivado (bucket + CHECK de la tabla).
  if (blurred.bytes.byteLength < 1 || blurred.bytes.byteLength > rules.blurredMaxBytes) {
    return markFailed(deps, versionId, 'derivative_size');
  }

  // 12. Subida. Upsert sobre la MISMA ruta: reenviar el trabajo sobrescribe el
  //     objeto en vez de crear un duplicado con otro nombre.
  let uploaded: boolean;
  try {
    uploaded = await deps.objects.upload(
      PHOTO_BLURRED_BUCKET,
      derivativePath,
      blurred.bytes,
      PHOTO_DERIVATIVE_MIME,
    );
  } catch (error) {
    return { outcome: 'retryable', versionId, code: 'upload_failed', detail: describe(error) };
  }
  if (!uploaded) {
    log({ event: 'photo.job.retryable', versionId, code: 'upload_failed' });
    return { outcome: 'retryable', versionId, code: 'upload_failed' };
  }

  // 13. Única puerta a `ready`.
  let activation: SetDerivativeResult;
  try {
    activation = await deps.store.setDerivative(versionId, derivativePath, blurred.bytes.byteLength);
  } catch (error) {
    return { outcome: 'retryable', versionId, code: 'rpc_transient', detail: describe(error) };
  }

  switch (activation.kind) {
    case 'ok':
      log({
        event: 'photo.job.activated',
        versionId,
        profileId: row.profile_id,
        bytes: blurred.bytes.byteLength,
      });
      return {
        outcome: 'activated',
        versionId,
        path: derivativePath,
        bytes: blurred.bytes.byteLength,
      };
    case 'version_changed':
      // La fila dejó de estar en `processing` mientras se procesaba. No se
      // resucita y no se borra lo subido: sin contrato de purga, el objeto
      // queda y el escaneo lo reporta.
      log({ event: 'photo.job.skipped', versionId, reason: 'retired', code: 'PHOTO_VERSION_CHANGED' });
      return { outcome: 'skipped', versionId, reason: 'retired' };
    case 'forbidden':
      // Sin `service_role` real no hay puerta. Nunca se simula el éxito.
      log({ event: 'photo.job.retryable', versionId, code: 'rpc_forbidden' });
      return { outcome: 'retryable', versionId, code: 'rpc_forbidden' };
    case 'transient':
      return { outcome: 'retryable', versionId, code: 'rpc_transient', detail: activation.detail };
  }
}

export type DrainReport = Readonly<{
  channel: string;
  received: number;
  activated: number;
  failed: number;
  retryable: number;
  skipped: number;
  rejected: number;
  outcomes: readonly ProcessingOutcome[];
}>;

/**
 * Drena un lote de avisos.
 *
 * El mismo uuid entregado dos veces se procesa UNA vez y la segunda entrega se
 * reporta como `duplicate_delivery`. Aunque el deduplicado no existiera, el paso
 * 3 detendría la segunda pasada (`ready` ⇒ `already_ready`); esto sólo lo hace
 * explícito y ahorra trabajo.
 *
 * El orden del lote se respeta: dos versiones del mismo perfil en el mismo lote
 * se procesan en secuencia, así la última en activarse es la última del lote y
 * `photo_set_derivative` retira la anterior de forma determinista.
 */
export async function drainPhotoJobs(
  payloads: readonly unknown[],
  deps: ProcessorDeps,
): Promise<DrainReport> {
  const outcomes: ProcessingOutcome[] = [];
  const seen = new Set<string>();

  for (const payload of payloads) {
    if (!isVersionIdPayload(payload)) {
      outcomes.push(await processPhotoJob(payload, deps));
      continue;
    }
    const key = payload.toLowerCase();
    if (seen.has(key)) {
      deps.log?.({ channel: PHOTO_PROCESSING_CHANNEL, event: 'photo.job.skipped', versionId: key, reason: 'duplicate_delivery' });
      outcomes.push({ outcome: 'skipped', versionId: key, reason: 'duplicate_delivery' });
      continue;
    }
    seen.add(key);
    outcomes.push(await processPhotoJob(key, deps));
  }

  return {
    channel: PHOTO_PROCESSING_CHANNEL,
    received: payloads.length,
    activated: outcomes.filter((o) => o.outcome === 'activated').length,
    failed: outcomes.filter((o) => o.outcome === 'failed').length,
    retryable: outcomes.filter((o) => o.outcome === 'retryable').length,
    skipped: outcomes.filter((o) => o.outcome === 'skipped').length,
    rejected: outcomes.filter((o) => o.outcome === 'rejected').length,
    outcomes,
  };
}

/**
 * Respaldo por sondeo. `pg_notify` no es duradero: si el proceso está caído
 * cuando se emite, el aviso se pierde para siempre. Esta función recupera esas
 * filas. No sustituye al aviso, lo cubre.
 */
export async function pollProcessingJobs(
  deps: ProcessorDeps,
  limit = 50,
): Promise<DrainReport> {
  let ids: readonly string[];
  try {
    ids = await deps.store.listProcessing(limit);
  } catch (error) {
    deps.log?.({ channel: PHOTO_PROCESSING_CHANNEL, event: 'photo.poll.failed', detail: describe(error) });
    ids = [];
  }
  return drainPhotoJobs(ids, deps);
}
