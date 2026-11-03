/**
 * ESCANEO DE HUÉRFANOS DE FOTO — `READ_ONLY`, sin borrar y sin reparar.
 *
 * Función pura: recibe filas y objetos, devuelve hallazgos. No habla con Supabase
 * (eso lo hace `supabase-io.ts`), no borra, no repara y no llama a ninguna RPC.
 * La salida es un informe de candidatos; qué se limpia y cuándo es una decisión
 * que este gate no tiene autoridad para tomar.
 *
 * Ocho clases de hallazgo, ninguna inventada a partir de un umbral de producto:
 * el único número que aparece (antigüedad de `processing`) es un parámetro
 * operativo declarado en la salida, y el escaneo no lo usa para cerrar filas.
 */

import {
  PHOTO_BLURRED_BUCKET,
  PHOTO_ORIGINAL_BUCKET,
  derivativePathFor,
  type PhotoVersionRow,
} from './contract.ts';

/** Objeto de Storage tal como lo ve el escaneo. `bytes` desconocido ⇒ `null`. */
export type PhotoObjectRef = Readonly<{
  bucket: string;
  path: string;
  bytes: number | null;
  updatedAt: string | null;
}>;

export type FindingKind =
  | 'db_row_without_object'
  | 'object_without_db_row'
  | 'original_without_derivative'
  | 'derivative_without_live_version'
  | 'stale_processing'
  | 'failed_with_residual_objects'
  | 'retired_with_objects'
  | 'inconsistent_path';

export type Finding = Readonly<{
  kind: FindingKind;
  severity: 'high' | 'medium' | 'low';
  bucket: string | null;
  path: string | null;
  versionId: string | null;
  profileId: string | null;
  detail: string;
  /**
   * `REPORT_ONLY`: el contrato ya dice que esto no debería existir.
   * `UNKNOWN`: no hay regla de producto que decida; NO se propone borrar.
   */
  policy: 'REPORT_ONLY' | 'UNKNOWN';
}>;

export type OrphanScanInput = Readonly<{
  versions: readonly PhotoVersionRow[];
  objects: readonly PhotoObjectRef[];
  scannedAt: string;
  /** Parámetro operativo del escaneo, no límite del producto. */
  staleProcessingMinutes?: number;
  /** `false` si el recorrido del bucket se truncó. */
  objectListingComplete: boolean;
}>;

const DEFAULT_STALE_PROCESSING_MINUTES = 30;

export type OrphanScanReport = Readonly<{
  mode: 'READ_ONLY';
  autoDelete: false;
  autoRepair: false;
  scannedAt: string;
  staleProcessingMinutes: number;
  objectListingComplete: boolean;
  versionsInspected: number;
  objectsInspected: number;
  findings: readonly Finding[];
  candidateCounts: Readonly<Record<FindingKind, number>>;
  /** `false` ⇒ el informe NO puede declarar «no hay huérfanos». */
  complete: boolean;
  limitations: readonly string[];
}>;

function minutesBetween(later: string, earlier: string): number | null {
  const a = Date.parse(later);
  const b = Date.parse(earlier);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return (a - b) / 60000;
}

export function scanPhotoOrphans(input: OrphanScanInput): OrphanScanReport {
  const staleMinutes = input.staleProcessingMinutes ?? DEFAULT_STALE_PROCESSING_MINUTES;
  const findings: Finding[] = [];
  const limitations: string[] = [];

  const originalObjects = new Map<string, PhotoObjectRef>();
  const blurredObjects = new Map<string, PhotoObjectRef>();
  for (const object of input.objects) {
    if (object.bucket === PHOTO_ORIGINAL_BUCKET) originalObjects.set(object.path, object);
    else if (object.bucket === PHOTO_BLURRED_BUCKET) blurredObjects.set(object.path, object);
  }

  const referencedOriginals = new Set<string>();
  const referencedDerivatives = new Set<string>();
  /** Derivada esperada → versiones que la reclaman. */
  const derivativeClaims = new Map<string, string[]>();
  const originalClaims = new Map<string, string[]>();

  for (const row of input.versions) {
    const versionId = row.id;

    // Ruta canónica: aquí caen path traversal, prefijo de otro perfil y rutas
    // con forma distinta a `<perfil>/<carpeta>/<fichero>`.
    const decision = derivativePathFor(row);
    if (!decision.ok) {
      findings.push({
        kind: 'inconsistent_path',
        severity: 'high',
        bucket: PHOTO_ORIGINAL_BUCKET,
        path: row.original_path,
        versionId,
        profileId: row.profile_id,
        detail: `original_path no cumple el contrato (${decision.reason})`,
        policy: 'REPORT_ONLY',
      });
    } else {
      const expected = decision.path;
      const claimers = derivativeClaims.get(expected);
      if (claimers === undefined) derivativeClaims.set(expected, [versionId]);
      else claimers.push(versionId);

      // `blurred_path` registrado que no es la ruta canónica: dato de otra
      // generación (p. ej. la carpeta del esqueleto antiguo, que usaba el id de
      // la versión como carpeta). No se corrige.
      if (row.blurred_path !== null && row.blurred_path !== expected) {
        findings.push({
          kind: 'inconsistent_path',
          severity: 'medium',
          bucket: PHOTO_BLURRED_BUCKET,
          path: row.blurred_path,
          versionId,
          profileId: row.profile_id,
          detail: `blurred_path registrado no es la ruta canónica (${expected})`,
          policy: 'REPORT_ONLY',
        });
      }
    }

    if (row.original_bucket !== PHOTO_ORIGINAL_BUCKET) {
      findings.push({
        kind: 'inconsistent_path',
        severity: 'high',
        bucket: row.original_bucket,
        path: row.original_path,
        versionId,
        profileId: row.profile_id,
        detail: 'original_bucket fuera del contrato',
        policy: 'REPORT_ONLY',
      });
      continue;
    }

    const originalKey = row.original_path;
    referencedOriginals.add(originalKey);
    const originalClaimsForPath = originalClaims.get(originalKey);
    if (originalClaimsForPath === undefined) originalClaims.set(originalKey, [versionId]);
    else originalClaimsForPath.push(versionId);

    const originalPresent = originalObjects.has(originalKey);
    const expectedDerivative = decision.ok ? decision.path : null;
    const derivativePresent =
      expectedDerivative !== null && blurredObjects.has(expectedDerivative);

    if (expectedDerivative !== null) referencedDerivatives.add(expectedDerivative);

    // 1. Fila sin el objeto que declara.
    if (!originalPresent) {
      if (row.state === 'processing' || row.state === 'ready') {
        findings.push({
          kind: 'db_row_without_object',
          severity: 'high',
          bucket: PHOTO_ORIGINAL_BUCKET,
          path: originalKey,
          versionId,
          profileId: row.profile_id,
          detail: `estado ${row.state} sin original en Storage`,
          policy: 'REPORT_ONLY',
        });
      } else if (row.state === 'pending_upload') {
        const age = minutesBetween(input.scannedAt, row.created_at);
        if (age !== null && age > staleMinutes) {
          findings.push({
            kind: 'db_row_without_object',
            severity: 'low',
            bucket: PHOTO_ORIGINAL_BUCKET,
            path: originalKey,
            versionId,
            profileId: row.profile_id,
            detail: `pending_upload de ${Math.round(age)} min sin objeto (el cliente nunca subió)`,
            policy: 'REPORT_ONLY',
          });
        }
      }
    }

    // 2. Original sin derivado cuando el derivado debería existir.
    if (originalPresent && expectedDerivative !== null && !derivativePresent) {
      if (row.state === 'ready') {
        findings.push({
          kind: 'original_without_derivative',
          severity: 'high',
          bucket: PHOTO_BLURRED_BUCKET,
          path: expectedDerivative,
          versionId,
          profileId: row.profile_id,
          detail: 'estado ready sin objeto derivado (el CHECK de derivado es de columnas, no de Storage)',
          policy: 'REPORT_ONLY',
        });
      } else if (row.state === 'processing') {
        const age = minutesBetween(input.scannedAt, row.created_at);
        if (age !== null && age > staleMinutes) {
          findings.push({
            kind: 'original_without_derivative',
            severity: 'high',
            bucket: PHOTO_BLURRED_BUCKET,
            path: expectedDerivative,
            versionId,
            profileId: row.profile_id,
            detail: `processing de ${Math.round(age)} min sin derivado`,
            policy: 'REPORT_ONLY',
          });
        }
      }
    }

    // 3. `processing` que no avanza. OJO: no existe `processing_since`; se usa
    //    `created_at`, que es una cota superior, no el instante de entrada.
    if (row.state === 'processing') {
      const age = minutesBetween(input.scannedAt, row.created_at);
      if (age === null) {
        limitations.push(`version ${versionId}: created_at ilegible, antiguedad UNKNOWN`);
      } else if (age > staleMinutes) {
        findings.push({
          kind: 'stale_processing',
          severity: 'medium',
          bucket: null,
          path: row.original_path,
          versionId,
          profileId: row.profile_id,
          detail: `processing desde hace ${Math.round(age)} min (umbral ${staleMinutes}); cota superior, no instante de entrada`,
          policy: 'REPORT_ONLY',
        });
      }
    }

    // 4. `failed` que dejó objetos.
    if (row.state === 'failed') {
      const residual: string[] = [];
      if (originalPresent) residual.push(PHOTO_ORIGINAL_BUCKET);
      if (derivativePresent) residual.push(PHOTO_BLURRED_BUCKET);
      if (residual.length > 0) {
        findings.push({
          kind: 'failed_with_residual_objects',
          severity: 'medium',
          bucket: PHOTO_ORIGINAL_BUCKET,
          path: originalKey,
          versionId,
          profileId: row.profile_id,
          detail: `estado failed con objetos en ${residual.join(', ')}`,
          policy: 'UNKNOWN',
        });
      }
    }

    // 5. `retired` que dejó objetos. No hay regla de producto que diga si deben
    //    purgarse: se reporta con política UNKNOWN y NO se propone borrar.
    if (row.state === 'retired') {
      const remains: string[] = [];
      if (originalPresent) remains.push(PHOTO_ORIGINAL_BUCKET);
      if (derivativePresent) remains.push(PHOTO_BLURRED_BUCKET);
      if (remains.length > 0) {
        findings.push({
          kind: 'retired_with_objects',
          severity: 'low',
          bucket: PHOTO_ORIGINAL_BUCKET,
          path: originalKey,
          versionId,
          profileId: row.profile_id,
          detail: `estado retired con objetos en ${remains.join(', ')}; sin regla de purga`,
          policy: 'UNKNOWN',
        });
      }
    }
  }

  // 6. Objeto sin fila que lo reclame.
  for (const [path, object] of originalObjects) {
    if (referencedOriginals.has(path)) continue;
    findings.push({
      kind: 'object_without_db_row',
      severity: 'high',
      bucket: object.bucket,
      path,
      versionId: null,
      profileId: null,
      detail: 'objeto en profile-original sin fila que lo declare',
      policy: 'REPORT_ONLY',
    });
  }
  for (const [path, object] of blurredObjects) {
    if (referencedDerivatives.has(path)) continue;
    findings.push({
      kind: 'object_without_db_row',
      severity: 'medium',
      bucket: object.bucket,
      path,
      versionId: null,
      profileId: null,
      detail: 'objeto en profile-blurred sin ruta canónica que lo reclame',
      policy: 'REPORT_ONLY',
    });
  }

  // 7. Derivado sin versión viva: ruta canónica reclamada por filas que ya no
  //    están ni en `processing` ni en `ready`, y sin ninguna otra que sí.
  for (const [path, claimers] of derivativeClaims) {
    const live = claimers.some((versionId) => {
      const row = input.versions.find((candidate) => candidate.id === versionId);
      return row !== undefined && (row.state === 'processing' || row.state === 'ready');
    });
    if (!live && blurredObjects.has(path)) {
      findings.push({
        kind: 'derivative_without_live_version',
        severity: 'medium',
        bucket: PHOTO_BLURRED_BUCKET,
        path,
        versionId: claimers[0] ?? null,
        profileId: null,
        detail: `derivado con ${claimers.length} version(es), ninguna viva`,
        policy: 'UNKNOWN',
      });
    }
  }

  // 8. Dos versiones que reclaman la misma ruta derivada: una pisaría a la otra.
  for (const [path, claimers] of derivativeClaims) {
    if (claimers.length > 1) {
      findings.push({
        kind: 'inconsistent_path',
        severity: 'high',
        bucket: PHOTO_BLURRED_BUCKET,
        path,
        versionId: claimers[0] ?? null,
        profileId: null,
        detail: `${claimers.length} versiones comparten la misma ruta derivada`,
        policy: 'REPORT_ONLY',
      });
    }
  }

  const candidateCounts: Record<FindingKind, number> = {
    db_row_without_object: 0,
    object_without_db_row: 0,
    original_without_derivative: 0,
    derivative_without_live_version: 0,
    stale_processing: 0,
    failed_with_residual_objects: 0,
    retired_with_objects: 0,
    inconsistent_path: 0,
  };
  for (const finding of findings) candidateCounts[finding.kind] += 1;

  if (!input.objectListingComplete) {
    limitations.push('recorrido de Storage truncado: la ausencia de objeto NO es concluyente');
  }
  limitations.push('solo se inspeccionan profile-original y profile-blurred');
  limitations.push('el contenido de los objetos no se abre: el escaneo mide existencia y ruta');

  return {
    mode: 'READ_ONLY',
    autoDelete: false,
    autoRepair: false,
    scannedAt: input.scannedAt,
    staleProcessingMinutes: staleMinutes,
    objectListingComplete: input.objectListingComplete,
    versionsInspected: input.versions.length,
    objectsInspected: input.objects.length,
    findings,
    candidateCounts,
    complete: input.objectListingComplete,
    limitations,
  };
}
