/**
 * Ruta de actualización del propio perfil.
 *
 * Igual que el bootstrap: el pathname vive fuera del servidor porque el
 * adaptador de navegador necesita nombrarlo; no contiene secretos.
 */
export const PROFILE_UPDATE_PATH = '/api/profile/update' as const;

export function isProfileUpdatePath(pathname: string): boolean {
  return pathname === PROFILE_UPDATE_PATH;
}
