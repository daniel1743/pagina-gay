/**
 * Ruta del bootstrap de perfil del runtime V2.
 *
 * Vive fuera de `src/server/**` porque el adaptador de sesión (código de
 * navegador) necesita nombrar la ruta. No lleva secretos: sólo el pathname.
 * El handler de servidor es el único que conoce la clave de servicio.
 */
export const PROFILE_BOOTSTRAP_PATH = '/api/profile/bootstrap' as const;

export function isProfileBootstrapPath(pathname: string): boolean {
  return pathname === PROFILE_BOOTSTRAP_PATH;
}
