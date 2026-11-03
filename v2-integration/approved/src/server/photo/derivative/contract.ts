/**
 * CONTRATO DEL DERIVADO DE FOTO — reconstruido del repositorio, no inventado.
 *
 * Procedencia de cada valor (nada aquí es una decisión de este gate):
 *   · Estados, buckets, CHECKs y límites .. V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql
 *                                          + 001_photo_versions_and_storage.sql:27-64
 *   · Reglas de producto (7 claves) ...... V2_P0_ART03_PHOTO_RULES_R1.sql:55-71
 *   · Receta de desenfoque `blur-v1` ..... NITRO_SHARP_DESIGN.md:37-48
 *   · Flujo, validación P0 y motivos ..... V2_PHOTO_UPLOAD_PRODUCER_BACKEND_PREFLIGHT_R1.md §D/§F
 *   · Aviso del trabajo .................. `photo_activate` → pg_notify('photo_processing', id::text)
 *
 * El aviso lleva SÓLO el uuid de la versión. Todo lo demás se lee de la fila,
 * porque un payload de NOTIFY está limitado a 8000 bytes y porque la fila es la
 * autoridad: un evento no puede traer una ruta que la fila no tenga.
 */

/** Bucket privado del original. El CHECK de la tabla lo fija, no es configurable. */
export const PHOTO_ORIGINAL_BUCKET = 'profile-original';
/** Bucket privado del derivado. Sin políticas de cliente: sólo `service_role`. */
export const PHOTO_BLURRED_BUCKET = 'profile-blurred';
/** Canal del aviso que `photo_activate` emite tras pasar a `processing`. */
export const PHOTO_PROCESSING_CHANNEL = 'photo_processing';

/**
 * Única receta implementada. Cambiarla invalida los derivados existentes
 * (`photo_rules.recipeVersion` manda; si la base dice otra, este procesador NO
 * la sustituye por la suya: se detiene).
 */
export const PHOTO_RECIPE_VERSION = 'blur-v1';
export const PHOTO_SUPPORTED_RECIPES = [PHOTO_RECIPE_VERSION] as const;

/** MIME del derivado. `profile-blurred` sólo admite webp/jpeg. */
export const PHOTO_DERIVATIVE_MIME = 'image/webp';

/**
 * Tope del derivado: NO se inventa aquí. Es el `file_size_limit` del bucket
 * `profile-blurred` (4194304, `001_photo_versions_and_storage.sql:21`) y a la vez
 * el CHECK `blurred_bytes between 1 and 4194304` de la tabla (:40). `photo_rules`
 * no declara `blurredMaxBytes`, así que la fuente es el esquema.
 */
export const PHOTO_BLURRED_MAX_BYTES = 4 * 1024 * 1024;

/** Estados que el esquema admite (`001_photo_versions_and_storage.sql:31-32`). */
export const PHOTO_STATES = ['pending_upload', 'processing', 'ready', 'failed', 'retired'] as const;
export type PhotoState = (typeof PHOTO_STATES)[number];

/**
 * Receta `blur-v1`, tal como está escrita en `NITRO_SHARP_DESIGN.md:37-48`.
 *
 * Dos precisiones que el documento no dice y este módulo sí, porque son
 * requisitos del gate y no elecciones de algoritmo:
 *   · `rotate()` sin argumentos aplica la orientación EXIF. Sin ese paso un
 *     vertical sale tumbado, y el derivado quedaría girado respecto del original.
 *   · El desenfoque va DESPUÉS del reencuadre: al revés, el rostro es
 *     reconstruible desde el borde del recorte.
 */
export const BLUR_RECIPE_BLUR_V1 = {
  version: 'blur-v1',
  resize: { width: 720, height: 720, fit: 'cover', position: 'attention' },
  blurSigma: 28,
  output: { format: 'webp', quality: 62 },
} as const;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_SEGMENT_RE = /^[A-Za-z0-9._-]+$/;

/** `true` sólo para el payload real del aviso: el uuid de la versión. */
export function isVersionIdPayload(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

/** Fila mínima que el procesador y el escaneo necesitan. Ni una columna más. */
export type PhotoVersionRow = Readonly<{
  id: string;
  profile_id: string;
  state: string;
  version_no: number;
  original_bucket: string;
  original_path: string;
  original_mime: string;
  original_bytes: number;
  blurred_path: string | null;
  /** No existe `processing_since`: el escaneo usa `created_at` como cota. */
  created_at: string;
}>;

/** Reglas efectivas. Todos los campos vienen de `photo_rules`, salvo el último. */
export type PhotoRules = Readonly<{
  revision: string;
  recipeVersion: string;
  mimeTypes: readonly string[];
  maxBytes: number;
  minWidth: number;
  minHeight: number;
  maxPixels: number;
  /** Del esquema/bucket, no de `photo_rules` (que no lo declara). */
  blurredMaxBytes: number;
}>;

function isPositiveInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

/**
 * Parseo fail-closed de `photo_rules`. Devuelve `null` si falta una clave o si
 * un valor no es del tipo esperado: el procesador se detiene, no completa con
 * constantes propias. Es exactamente la corrección del drift D-02 (el motor
 * tenía su copia de los límites y podía divergir de la base).
 */
export function parsePhotoRules(value: unknown): PhotoRules | null {
  if (typeof value !== 'object' || value === null) return null;
  const source = value as Record<string, unknown>;

  const revision = source['revision'];
  const recipeVersion = source['recipeVersion'];
  const mimeTypes = source['mimeTypes'];
  const maxBytes = source['maxBytes'];
  const minWidth = source['minWidth'];
  const minHeight = source['minHeight'];
  const maxPixels = source['maxPixels'];

  if (typeof revision !== 'string' || revision.length === 0) return null;
  if (typeof recipeVersion !== 'string' || recipeVersion.length === 0) return null;
  if (!Array.isArray(mimeTypes) || mimeTypes.length === 0) return null;
  if (!mimeTypes.every((mime): mime is string => typeof mime === 'string' && mime.length > 0)) return null;
  if (!isPositiveInt(maxBytes)) return null;
  if (!isPositiveInt(minWidth)) return null;
  if (!isPositiveInt(minHeight)) return null;
  if (!isPositiveInt(maxPixels)) return null;

  return {
    revision,
    recipeVersion,
    mimeTypes,
    maxBytes,
    minWidth,
    minHeight,
    maxPixels,
    blurredMaxBytes: PHOTO_BLURRED_MAX_BYTES,
  };
}

export type DerivativePathDecision =
  | { readonly ok: true; readonly path: string; readonly folder: string }
  | {
      readonly ok: false;
      readonly reason: 'path_shape' | 'path_traversal' | 'profile_mismatch' | 'path_too_long';
    };

/**
 * Ruta canónica del derivado, derivada de la ruta REAL del original.
 *
 * Por qué no se compone como `<profile>/<version>/blurred.webp`: `photo_begin_upload`
 * genera la carpeta con un `gen_random_uuid()` **distinto** del id de la versión
 * (V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql:194 frente al `default gen_random_uuid()`
 * del id). Componer con el id de la versión metería el derivado en una carpeta que
 * no existe en el bucket del original. Se usa la carpeta opaca que ya fijó el
 * dominio, y así la ruta es determinista: mismo original → misma ruta → subir dos
 * veces sobrescribe el mismo objeto en vez de duplicarlo.
 *
 * Validación (PATH_TRAVERSAL imposible): exactamente tres segmentos, sin `..`,
 * sin `.`, sin barras invertidas, sin vacíos, y el primero tiene que ser el uuid
 * del perfil de la fila. Una fila cuyo prefijo no sea su propio perfil se rechaza.
 */
export function derivativePathFor(row: PhotoVersionRow): DerivativePathDecision {
  const originalPath = row.original_path;
  if (typeof originalPath !== 'string' || originalPath.length === 0) {
    return { ok: false, reason: 'path_shape' };
  }
  if (originalPath.includes('\\') || originalPath.includes('\u0000')) {
    return { ok: false, reason: 'path_traversal' };
  }

  const segments = originalPath.split('/');
  if (segments.length !== 3) return { ok: false, reason: 'path_shape' };
  const [owner, folder, file] = segments;
  if (owner === undefined || folder === undefined || file === undefined) {
    return { ok: false, reason: 'path_shape' };
  }

  for (const segment of [owner, folder, file]) {
    if (!SAFE_SEGMENT_RE.test(segment)) return { ok: false, reason: 'path_traversal' };
    if (segment === '.' || segment === '..') return { ok: false, reason: 'path_traversal' };
  }

  if (!UUID_RE.test(owner) || owner.toLowerCase() !== row.profile_id.toLowerCase()) {
    return { ok: false, reason: 'profile_mismatch' };
  }

  const path = `${owner}/${folder}/blurred.webp`;
  // `photo_set_derivative` rechaza rutas de más de 500 caracteres; se comprueba
  // antes de subir bytes a un sitio que la base no aceptaría.
  if (path.length > 500) return { ok: false, reason: 'path_too_long' };

  return { ok: true, path, folder: `${owner}/${folder}` };
}
