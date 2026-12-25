/**
 * Rutas del runtime de foto/reveal. Constantes compartidas por el matcher del
 * servidor y por el adaptador del cliente: una sola fuente para que el endpoint
 * no pueda existir en dos direcciones distintas.
 *
 * Vive fuera de `src/server/` a propósito: TanStack Start deniega cualquier
 * import de `**\/server/**` desde el entorno cliente, y el adaptador necesita
 * estas dos cadenas. Aquí no hay secretos ni lógica de servidor, sólo rutas.
 */
export const PHOTO_ENDPOINT_PATHS = {
  blur: '/api/photo/blur',
  original: '/api/photo/original',
} as const;

export type PhotoRoute = keyof typeof PHOTO_ENDPOINT_PATHS;

export function matchPhotoRoute(pathname: string): PhotoRoute | null {
  if (pathname === PHOTO_ENDPOINT_PATHS.blur) return 'blur';
  if (pathname === PHOTO_ENDPOINT_PATHS.original) return 'original';
  return null;
}
