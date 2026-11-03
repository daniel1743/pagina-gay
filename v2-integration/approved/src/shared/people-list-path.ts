/**
 * Ruta del listado de Personas del runtime V2.
 *
 * Vive fuera de `src/server/**` porque el adaptador de navegador necesita
 * nombrar la ruta. No lleva secretos: sólo el pathname. El handler de servidor
 * es el único que conoce la credencial privilegiada.
 */
export const PEOPLE_LIST_PATH = '/api/people/list' as const;

export function isPeopleListPath(pathname: string): boolean {
  return pathname === PEOPLE_LIST_PATH;
}
