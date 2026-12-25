/**
 * Tema del frame de revisión visual.
 *
 * El harness NO fuerza clases en `<html>`: emula la preferencia del sistema para que
 * `AppProvider` —la misma lógica que corre en la app real— pinte el tema pedido por la
 * URL. Forzar la clase antes del montaje no servía: el efecto de montaje del provider
 * reafirmaba `light` y las capturas «dark» salían idénticas a las claras.
 *
 * Sólo se sirve en el harness de desarrollo (`/__review`, plugin `apply: serve`).
 */

export type ReviewTheme = 'light' | 'dark';

const DARK_QUERY = '(prefers-color-scheme: dark)';

export function reviewThemeFromSearch(search: string): ReviewTheme {
  return new URLSearchParams(search).get('theme') === 'dark' ? 'dark' : 'light';
}

export function emulateColorScheme(theme: ReviewTheme, view: Window = window): void {
  const original = view.matchMedia?.bind(view);
  if (!original) return;
  view.matchMedia = ((query: string) => {
    const list = original(query);
    if (query === DARK_QUERY) Object.defineProperty(list, 'matches', { get: () => theme === 'dark', configurable: true });
    return list;
  }) as Window['matchMedia'];
}
