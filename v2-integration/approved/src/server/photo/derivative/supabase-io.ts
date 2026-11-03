/**
 * ADAPTADORES SUPABASE — PostgREST + Storage con `service_role`.
 *
 * Sólo servidor. La clave entra por configuración inyectada, nunca por
 * `import.meta.env`, nunca `VITE_*`, así que no puede acabar en el bundle del
 * cliente: este directorio vive bajo `src/server/`, que el build bloquea al
 * cliente (`AI_BUILD_IMPORT_PROTECTION_SERVER`). Tampoco se registra ni se
 * incluye en mensajes de error: `safeDetail` recorta y elimina la clave por si
 * apareciera en un cuerpo de error.
 *
 * No lee variables de entorno: el hook de despliegue construye esto con lo que
 * ya validó `readEnv` + `isValidServiceRoleKey` en `route.ts`.
 */

import {
  PHOTO_BLURRED_BUCKET,
  PHOTO_ORIGINAL_BUCKET,
  type PhotoVersionRow,
} from './contract.ts';
import type { JobStore, ObjectStore, SetDerivativeResult } from './processor.ts';
import type { PhotoObjectRef } from './orphan-scan.ts';

export type SupabaseAdminConfig = Readonly<{
  url: string;
  serviceRoleKey: string;
  fetchImpl?: typeof fetch;
}>;

const SELECT_COLUMNS = [
  'id',
  'profile_id',
  'state',
  'version_no',
  'original_bucket',
  'original_path',
  'original_mime',
  'original_bytes',
  'blurred_path',
  'created_at',
].join(',');

function resolveFetch(config: SupabaseAdminConfig): typeof fetch {
  const impl = config.fetchImpl ?? globalThis.fetch;
  if (typeof impl !== 'function') throw new Error('PHOTO_IO: fetch no disponible');
  if (config.url.length === 0 || config.serviceRoleKey.length === 0) {
    throw new Error('PHOTO_IO: configuracion incompleta');
  }
  return impl;
}

function baseUrl(config: SupabaseAdminConfig): string {
  return config.url.replace(/\/+$/, '');
}

/** Cuerpo de error sin secretos y sin ruido. */
function safeDetail(config: SupabaseAdminConfig, status: number, body: string): string {
  const trimmed = body.replaceAll(config.serviceRoleKey, '[redacted]').slice(0, 200);
  return `HTTP ${status}: ${trimmed}`;
}

/**
 * Copia a un `Uint8Array<ArrayBuffer>` propio. El tipo genérico de los arrays
 * tipados admite `SharedArrayBuffer` como respaldo, y `BodyInit` no; copiar deja
 * el cuerpo en un `ArrayBuffer` normal sin `as`.
 */
function copyBytes(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(new ArrayBuffer(bytes.byteLength));
  copy.set(bytes);
  return copy;
}

function adminHeaders(config: SupabaseAdminConfig): Record<string, string> {
  return {
    apikey: config.serviceRoleKey,
    authorization: `Bearer ${config.serviceRoleKey}`,
    accept: 'application/json',
  };
}

/** Codifica segmento a segmento: una barra del path no puede escapar del bucket. */
export function encodeObjectPath(path: string): string {
  return path
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function asRow(value: unknown): PhotoVersionRow | null {
  if (typeof value !== 'object' || value === null) return null;
  const row = value as Record<string, unknown>;
  const id = row['id'];
  const profileId = row['profile_id'];
  const state = row['state'];
  const versionNo = row['version_no'];
  const originalBucket = row['original_bucket'];
  const originalPath = row['original_path'];
  const originalMime = row['original_mime'];
  const originalBytes = row['original_bytes'];
  const blurredPath = row['blurred_path'];
  const createdAt = row['created_at'];

  if (typeof id !== 'string' || typeof profileId !== 'string' || typeof state !== 'string') return null;
  if (typeof versionNo !== 'number') return null;
  if (typeof originalBucket !== 'string' || typeof originalPath !== 'string') return null;
  if (typeof originalMime !== 'string' || typeof originalBytes !== 'number') return null;
  if (typeof createdAt !== 'string') return null;

  return {
    id,
    profile_id: profileId,
    state,
    version_no: versionNo,
    original_bucket: originalBucket,
    original_path: originalPath,
    original_mime: originalMime,
    original_bytes: originalBytes,
    blurred_path: typeof blurredPath === 'string' ? blurredPath : null,
    created_at: createdAt,
  };
}

export function createSupabaseJobStore(config: SupabaseAdminConfig): JobStore {
  const doFetch = resolveFetch(config);
  const root = baseUrl(config);

  async function rpc(name: string, body: unknown): Promise<Response> {
    return doFetch(`${root}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { ...adminHeaders(config), 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  }

  return {
    async loadVersion(versionId) {
      const response = await doFetch(
        `${root}/rest/v1/profile_photo_versions?id=eq.${encodeURIComponent(versionId)}&select=${SELECT_COLUMNS}`,
        { method: 'GET', headers: adminHeaders(config) },
      );
      if (!response.ok) {
        throw new Error(safeDetail(config, response.status, await response.text()));
      }
      const parsed: unknown = await response.json();
      if (!Array.isArray(parsed) || parsed.length === 0) return null;
      const first: unknown = parsed[0];
      return asRow(first);
    },

    async loadRules() {
      const response = await rpc('photo_get_rules', {});
      if (!response.ok) {
        throw new Error(safeDetail(config, response.status, await response.text()));
      }
      return (await response.json()) as unknown;
    },

    async setDerivative(versionId, path, bytes): Promise<SetDerivativeResult> {
      let response: Response;
      try {
        response = await rpc('photo_set_derivative', {
          p_version_id: versionId,
          p_blurred_path: path,
          p_blurred_bytes: bytes,
        });
      } catch (error) {
        return { kind: 'transient', detail: error instanceof Error ? error.message : 'network_error' };
      }
      if (response.ok) return { kind: 'ok' };

      const body = await response.text();
      // La RPC lanza `PHOTO_VERSION_CHANGED` o `FORBIDDEN` con SQLSTATE P0001;
      // PostgREST los devuelve en `message`. Se busca la marca, no el estado.
      if (body.includes('PHOTO_VERSION_CHANGED')) return { kind: 'version_changed' };
      if (body.includes('FORBIDDEN')) return { kind: 'forbidden' };
      // 4xx que no son de dominio (401/403/404): configuración, no datos.
      if (response.status === 401 || response.status === 403) return { kind: 'forbidden' };
      return { kind: 'transient', detail: safeDetail(config, response.status, body) };
    },

    async fail(versionId, reason) {
      try {
        const response = await rpc('photo_fail', { p_version_id: versionId, p_reason: reason });
        return response.ok;
      } catch {
        return false;
      }
    },

    async listProcessing(limit) {
      const bounded = Math.max(1, Math.min(limit, 200));
      const response = await doFetch(
        `${root}/rest/v1/profile_photo_versions?state=eq.processing&select=id&order=created_at.asc&limit=${bounded}`,
        { method: 'GET', headers: adminHeaders(config) },
      );
      if (!response.ok) {
        throw new Error(safeDetail(config, response.status, await response.text()));
      }
      const parsed: unknown = await response.json();
      if (!Array.isArray(parsed)) return [];
      const ids: string[] = [];
      for (const entry of parsed) {
        if (typeof entry === 'object' && entry !== null) {
          const id = (entry as Record<string, unknown>)['id'];
          if (typeof id === 'string') ids.push(id);
        }
      }
      return ids;
    },
  };
}

export function createSupabaseObjectStore(config: SupabaseAdminConfig): ObjectStore {
  const doFetch = resolveFetch(config);
  const root = baseUrl(config);

  return {
    async download(bucket, path) {
      const response = await doFetch(
        `${root}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeObjectPath(path)}`,
        { method: 'GET', headers: adminHeaders(config) },
      );
      if (response.status === 400 || response.status === 404) return null;
      if (!response.ok) {
        throw new Error(safeDetail(config, response.status, await response.text()));
      }
      return new Uint8Array(await response.arrayBuffer());
    },

    async upload(bucket, path, bytes, contentType) {
      // `x-upsert: true` sólo es seguro porque la ruta es determinista
      // (`<perfil>/<carpeta-opaca>/blurred.webp`): la repetición sobrescribe el
      // MISMO objeto. Nunca se sube el original a este bucket.
      // `Blob` sobre una copia con `ArrayBuffer` propio: es un `BodyInit`
      // válido sin conversiones de tipo, y fija el content-type del objeto.
      const response = await doFetch(
        `${root}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeObjectPath(path)}`,
        {
          method: 'POST',
          headers: {
            ...adminHeaders(config),
            'content-type': contentType,
            'cache-control': 'max-age=0',
            'x-upsert': 'true',
          },
          body: new Blob([copyBytes(bytes)], { type: contentType }),
        },
      );
      return response.ok;
    },

    async remove(bucket, path) {
      // Sólo `service_role`. El worker comprueba antes que la ruta pertenece al
      // perfil autorizado y que ninguna versión viva la reclama.
      const response = await doFetch(
        `${root}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeObjectPath(path)}`,
        { method: 'DELETE', headers: adminHeaders(config) },
      );
      return response.ok;
    },
  };
}

export type ListOptions = Readonly<{
  maxObjects?: number;
  maxDepth?: number;
  pageSize?: number;
}>;

/**
 * Recorrido recursivo del bucket para el escaneo. `complete: false` si se tocó
 * cualquier tope: un informe truncado no puede declarar «no hay huérfanos».
 */
export async function listObjectRefs(
  config: SupabaseAdminConfig,
  bucket: string,
  options: ListOptions = {},
): Promise<{ objects: readonly PhotoObjectRef[]; complete: boolean }> {
  const doFetch = resolveFetch(config);
  const root = baseUrl(config);
  const maxObjects = options.maxObjects ?? 5000;
  const maxDepth = options.maxDepth ?? 6;
  const pageSize = Math.min(options.pageSize ?? 100, 1000);

  const objects: PhotoObjectRef[] = [];
  let complete = true;

  async function listPage(prefix: string, offset: number): Promise<readonly Record<string, unknown>[]> {
    const response = await doFetch(`${root}/storage/v1/object/list/${encodeURIComponent(bucket)}`, {
      method: 'POST',
      headers: { ...adminHeaders(config), 'content-type': 'application/json' },
      body: JSON.stringify({ prefix, limit: pageSize, offset, sortBy: { column: 'name', order: 'asc' } }),
    });
    if (!response.ok) {
      throw new Error(safeDetail(config, response.status, await response.text()));
    }
    const parsed: unknown = await response.json();
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null,
    );
  }

  async function walk(prefix: string, depth: number): Promise<void> {
    if (!complete) return;
    let offset = 0;
    for (;;) {
      const page = await listPage(prefix, offset);
      if (page.length === 0) return;

      for (const entry of page) {
        if (!complete) return;
        const name = entry['name'];
        if (typeof name !== 'string' || name.length === 0) {
          complete = false;
          return;
        }
        const id = entry['id'];
        const isFolder = id === null || id === undefined;
        if (isFolder) {
          if (depth >= maxDepth) {
            complete = false;
            return;
          }
          await walk(`${prefix}${name}/`, depth + 1);
          continue;
        }
        if (objects.length >= maxObjects) {
          complete = false;
          return;
        }
        const metadata = entry['metadata'];
        const meta = typeof metadata === 'object' && metadata !== null ? (metadata as Record<string, unknown>) : {};
        const size = meta['size'];
        const updatedAt = entry['updated_at'];
        objects.push({
          bucket,
          path: `${prefix}${name}`,
          bytes: typeof size === 'number' ? size : null,
          updatedAt: typeof updatedAt === 'string' ? updatedAt : null,
        });
      }

      if (page.length < pageSize) return;
      offset += page.length;
    }
  }

  await walk('', 0);
  return { objects, complete };
}

/** Los dos buckets del contrato de foto. No se listan otros. */
export const PHOTO_BUCKETS = [PHOTO_ORIGINAL_BUCKET, PHOTO_BLURRED_BUCKET] as const;

/**
 * Lectura paginada de todas las versiones, para el escaneo. Sólo GET: el escaneo
 * no escribe por aquí.
 */
export async function loadScanVersions(
  config: SupabaseAdminConfig,
  options: { pageSize?: number; maxRows?: number } = {},
): Promise<{ versions: readonly PhotoVersionRow[]; complete: boolean }> {
  const doFetch = resolveFetch(config);
  const root = baseUrl(config);
  const pageSize = Math.min(options.pageSize ?? 500, 1000);
  const maxRows = options.maxRows ?? 20000;

  const versions: PhotoVersionRow[] = [];
  let offset = 0;
  let complete = true;

  for (;;) {
    const response = await doFetch(
      `${root}/rest/v1/profile_photo_versions?select=${SELECT_COLUMNS}&order=created_at.asc&limit=${pageSize}&offset=${offset}`,
      { method: 'GET', headers: adminHeaders(config) },
    );
    if (!response.ok) {
      throw new Error(safeDetail(config, response.status, await response.text()));
    }
    const parsed: unknown = await response.json();
    if (!Array.isArray(parsed)) break;
    for (const entry of parsed) {
      const row = asRow(entry);
      if (row !== null) versions.push(row);
    }
    if (parsed.length < pageSize) break;
    offset += parsed.length;
    if (versions.length >= maxRows) {
      complete = false;
      break;
    }
  }

  return { versions, complete };
}
