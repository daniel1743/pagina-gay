import rulesData from './legacy-routes.json';

/**
 * Preservación de URLs V1 en el switch a V2.
 *
 * El mapa vive en `legacy-routes.json` para que sea revisable y testeable. Se
 * resuelve en el entry SSR (`src/server.ts`) y no en un CDN porque dos casos no
 * son expresables como reglas de borde: el 410 (que los redirects de CDN no
 * emiten) y `/chat/:roomId`, que debe excluir las rutas V2 reales (`/chat/salas`,
 * `/chat/privados`, `/chat/solicitudes`) so pena de redirigir una URL a sí misma.
 */
export type LegacyRule = {
  kind: 'redirect' | 'gone';
  source: string;
  destination?: string;
  exclude?: string[];
};

export const legacyRules: readonly LegacyRule[] = rulesData.rules as LegacyRule[];

export type LegacyMatch = { status: 301; location: string } | { status: 410; location?: undefined };

const decodeSegment = (value: string) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

/** `/Chat/Mas-30//` y `/mas-30/` deben resolver igual que su forma canónica. */
export function normalizeLegacyPath(pathname: string): string {
  const decoded = decodeSegment(pathname);
  const collapsed = decoded.replace(/\/{2,}/g, '/');
  if (collapsed.length <= 1) return '/';
  return collapsed.replace(/\/+$/, '') || '/';
}

function segments(path: string): string[] {
  return path === '/' ? [] : path.slice(1).split('/');
}

function matchSource(source: string, actual: string[]): Record<string, string> | null {
  const expected = segments(source);
  if (expected.length !== actual.length) return null;
  const params: Record<string, string> = {};
  for (let index = 0; index < expected.length; index += 1) {
    const expectedSegment = expected[index]!;
    const actualSegment = actual[index]!;
    if (expectedSegment.startsWith(':')) params[expectedSegment.slice(1)] = actualSegment;
    else if (expectedSegment !== actualSegment) return null;
  }
  return params;
}

function applyParams(destination: string, params: Record<string, string>): string {
  return Object.entries(params).reduce(
    (path, [key, value]) => path.replaceAll(`:${key}`, value),
    destination,
  );
}

export function matchLegacyRoute(rawPathname: string): LegacyMatch | null {
  const path = normalizeLegacyPath(rawPathname);
  const actual = segments(path);
  for (const rule of legacyRules) {
    const params = matchSource(rule.source, actual);
    if (!params) continue;
    if (rule.kind === 'gone') return { status: 410 };
    const excluded = rule.exclude ?? [];
    if (Object.values(params).some((value) => excluded.includes(value))) continue;
    return { status: 301, location: applyParams(rule.destination ?? '/', params) };
  }
  return null;
}

export const APEX_HOST = 'chactivo.com';
export const WWW_HOST = `www.${APEX_HOST}`;

/** `www.chactivo.com` → apex, como el 301 permanente de V1. */
export function legacyHostRedirect(hostname: string): string | null {
  return hostname === WWW_HOST ? APEX_HOST : null;
}
