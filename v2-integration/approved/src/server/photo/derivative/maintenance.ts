/**
 * PLANIFICADOR DE LIMPIEZA — decisión pura, sin I/O.
 *
 * `orphan-scan.ts` sólo informa. Este módulo convierte hallazgos en acciones
 * EJECUTABLES con tres límites deliberados:
 *
 *   1. **Nunca toca datos ajenos.** Toda acción debe pertenecer al perfil
 *      explícito (`profileId`). Un objeto cuya ruta no empieza por ese uuid no
 *      se borra, aunque el escaneo lo declare huérfano.
 *   2. **Nunca borra nada vivo.** Antes de borrar una ruta se comprueba que
 *      ninguna versión en `pending_upload`/`processing`/`ready` la reclame.
 *   3. **Umbral explícito.** Nada se toca si no ha superado la antigüedad
 *      pedida; `0` sólo se usa en QA con fixtures sintéticos.
 *
 * `retired` no se purga por defecto: no hay regla de producto que lo autorice.
 */

import {
  PHOTO_BLURRED_BUCKET,
  PHOTO_ORIGINAL_BUCKET,
  derivativePathFor,
  type PhotoVersionRow,
} from './contract.ts';
import type { Finding, OrphanScanReport, PhotoObjectRef } from './orphan-scan.ts';

/** Plazo máximo propuesto por DEC-04 para archivos temporales (24 horas). */
export const DEC04_TEMP_FILE_MAX_AGE_MINUTES = 24 * 60;

export type MaintenanceAction =
  | {
      readonly kind: 'mark_failed';
      readonly versionId: string;
      readonly profileId: string;
      readonly reason: 'upload_expired' | 'processing_timeout';
      readonly detail: string;
    }
  | {
      readonly kind: 'delete_object';
      readonly bucket: string;
      readonly path: string;
      readonly profileId: string;
      readonly detail: string;
    };

export type MaintenancePlan = Readonly<{
  mode: 'PLAN';
  profileId: string;
  olderThanMinutes: number;
  actions: readonly MaintenanceAction[];
  skipped: readonly { readonly what: string; readonly why: string }[];
}>;

export type PlanOptions = Readonly<{
  /** UUID del perfil cuyos objetos se pueden tocar. Obligatorio. */
  profileId: string;
  /** Antigüedad mínima en minutos. `0` sólo autorizado en QA. */
  olderThanMinutes: number;
  /** Instante de referencia (ISO). */
  now: string;
  /** Purgar objetos de versiones `retired`. Por defecto NO. */
  purgeRetired?: boolean;
}>;

function ageMinutes(now: string, then: string | null): number | null {
  if (then === null) return null;
  const a = Date.parse(now);
  const b = Date.parse(then);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return (a - b) / 60000;
}

function belongsTo(path: string | null, profileId: string): boolean {
  return path !== null && path.startsWith(`${profileId}/`);
}

export function planPhotoMaintenance(
  report: OrphanScanReport,
  versions: readonly PhotoVersionRow[],
  objects: readonly PhotoObjectRef[],
  options: PlanOptions,
): MaintenancePlan {
  const { profileId, olderThanMinutes, now } = options;
  const actions: MaintenanceAction[] = [];
  const skipped: { what: string; why: string }[] = [];

  const livePaths = new Set<string>();
  const isClaimedByOtherLiveVersion = (path: string, excludeVersionId: string): boolean =>
    versions.some(
      (candidate) =>
        candidate.id !== excludeVersionId &&
        (candidate.state === 'pending_upload' || candidate.state === 'processing' || candidate.state === 'ready') &&
        (candidate.original_path === path || candidate.blurred_path === path),
    );
  for (const row of versions) {
    if (row.state !== 'pending_upload' && row.state !== 'processing' && row.state !== 'ready') continue;
    livePaths.add(row.original_path);
    if (row.blurred_path !== null) livePaths.add(row.blurred_path);
  }

  const seenDelete = new Set<string>();
  const seenFail = new Set<string>();
  const byPath = new Map(objects.map((o) => [`${o.bucket}/${o.path}`, o]));

  const planDelete = (bucket: string | null, path: string | null, detail: string): void => {
    if (bucket !== PHOTO_ORIGINAL_BUCKET && bucket !== PHOTO_BLURRED_BUCKET) {
      skipped.push({ what: `${bucket}/${path}`, why: 'bucket fuera del contrato' });
      return;
    }
    if (path === null || !belongsTo(path, profileId)) {
      skipped.push({ what: `${bucket}/${path}`, why: 'no pertenece al perfil autorizado' });
      return;
    }
    if (livePaths.has(path)) {
      skipped.push({ what: `${bucket}/${path}`, why: 'ruta reclamada por una versión viva' });
      return;
    }
    const key = `${bucket}/${path}`;
    if (seenDelete.has(key)) return;
    const object = byPath.get(key);
    if (object === undefined) return;
    const age = ageMinutes(now, object.updatedAt);
    if (age === null || age < olderThanMinutes) {
      skipped.push({ what: key, why: `antigüedad ${age === null ? 'UNKNOWN' : `${Math.round(age)} min`} < ${olderThanMinutes}` });
      return;
    }
    seenDelete.add(key);
    actions.push({ kind: 'delete_object', bucket, path, profileId, detail });
  };

  const planFail = (versionId: string, reason: 'upload_expired' | 'processing_timeout', detail: string): void => {
    if (seenFail.has(versionId)) return;
    seenFail.add(versionId);
    actions.push({ kind: 'mark_failed', versionId, profileId, reason, detail });
  };

  // 1. Versiones en vuelo del perfil autorizado que ya caducaron. Esto cubre
  //    `pending_upload` con o sin objeto (el escaneo no marca el segundo caso).
  for (const row of versions) {
    if (row.profile_id !== profileId) continue;
    if (row.state !== 'pending_upload' && row.state !== 'processing') continue;
    const age = ageMinutes(now, row.created_at);
    if (age === null || age < olderThanMinutes) continue;
    if (row.state === 'pending_upload') {
      planFail(row.id, 'upload_expired', `pending_upload de ${Math.round(age)} min`);
      // La fila deja de estar viva al marcarse `failed`; sólo se libera la ruta
      // si ninguna otra versión viva la referencia (DEC-04: verificar referencias
      // antes de purgar y excluir originales activos).
      if (!isClaimedByOtherLiveVersion(row.original_path, row.id)) {
        livePaths.delete(row.original_path);
      }
      planDelete(PHOTO_ORIGINAL_BUCKET, row.original_path, 'original de una subida caducada');
    } else {
      planFail(row.id, 'processing_timeout', `processing de ${Math.round(age)} min`);
    }
  }

  // 2. Hallazgos del escaneo, filtrados por perfil y antigüedad.
  for (const finding of report.findings) {
    const owner = finding.profileId ?? pathOwner(finding.path);
    if (owner !== profileId) {
      if (finding.path !== null) skipped.push({ what: `${finding.bucket}/${finding.path}`, why: 'hallazgo de otro perfil' });
      continue;
    }
    switch (finding.kind) {
      case 'object_without_db_row':
        planDelete(finding.bucket, finding.path, 'objeto sin fila que lo reclame');
        break;
      case 'failed_with_residual_objects': {
        const row = versions.find((v) => v.id === finding.versionId);
        if (row === undefined) break;
        planDelete(PHOTO_ORIGINAL_BUCKET, row.original_path, 'residuo de versión failed');
        const derived = derivativePathFor(row);
        if (derived.ok) {
          planDelete(PHOTO_BLURRED_BUCKET, derived.path, 'derivado residual de versión failed');
        }
        break;
      }
      case 'retired_with_objects':
        if (options.purgeRetired === true) {
          const row = versions.find((v) => v.id === finding.versionId);
          if (row !== undefined) {
            planDelete(PHOTO_ORIGINAL_BUCKET, row.original_path, 'original de versión retired sustituida (DEC-04)');
            if (row.blurred_path !== null) {
              planDelete(PHOTO_BLURRED_BUCKET, row.blurred_path, 'derivado de versión retired sustituida (DEC-04)');
            }
            const derived = derivativePathFor(row);
            if (derived.ok && derived.path !== row.blurred_path) {
              planDelete(PHOTO_BLURRED_BUCKET, derived.path, 'derivado canónico de versión retired sustituida (DEC-04)');
            }
          }
        } else {
          skipped.push({ what: `version ${finding.versionId}`, why: 'retired sin regla de purga' });
        }
        break;
      case 'stale_processing': {
        if (finding.versionId !== null) {
          planFail(finding.versionId, 'processing_timeout', finding.detail);
        }
        break;
      }
      case 'db_row_without_object': {
        // Una fila `pending_upload` sin objeto ya la cubre el paso 1. `ready`
        // sin original es un incidente de integridad: se reporta, no se repara.
        break;
      }
      default:
        break;
    }
  }

  return {
    mode: 'PLAN',
    profileId,
    olderThanMinutes,
    actions,
    skipped,
  };
}

function pathOwner(path: string | null): string | null {
  if (path === null) return null;
  const first = path.split('/')[0];
  return first !== undefined && /^[0-9a-f-]{36}$/i.test(first) ? first : null;
}
