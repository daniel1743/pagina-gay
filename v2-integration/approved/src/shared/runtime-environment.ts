/**
 * MANIFIESTO DE ENTORNO DEL RUNTIME — `runtime-environment-v1`.
 *
 * Vive fuera de `src/contracts/**` a propósito. El contrato `design.2` fija
 * Production (`EXPECTED_SUPABASE_URL`, `validatePublicEnvironment`) y
 * `AGENTS.md` prohíbe cambiar su semántica: engineering es su dueño. Esta capa
 * no lo toca ni lo duplica en significado; añade la resolución **explícita** de
 * entorno que el servidor necesita para poder hablar con el QA temporal sin
 * debilitar Production.
 *
 * Reglas, todas fail-closed:
 *
 *   1. AUSENCIA = PRODUCTION. Sin `RUNTIME_TARGET`, el objetivo es `production`.
 *      Un valor desconocido NO cae a Production: se deniega (`unknown_target`),
 *      porque un typo (`Qa`, `qa `) construiría algo que nadie pidió.
 *   2. QA NO SE INFIERE. Nunca de un hostname, ni de una URL, ni del referer, ni
 *      de una cabecera. Exige DOS llaves a la vez: `RUNTIME_TARGET=qa` y
 *      `QA_ALLOWED_REF` con exactamente el ref del manifiesto.
 *   3. EL REF NO VIENE DE LA PETICIÓN. `resolveRuntimeEnvironment` no acepta
 *      ningún parámetro con el ref: la URL debe ser EXACTAMENTE la del entorno
 *      resuelto y la clave debe ser un JWT `anon` de ese mismo `ref`. Un cliente
 *      no puede elegir proyecto porque no hay ninguna entrada para elegirlo.
 *   4. NINGÚN SECRETO AQUÍ. Sólo refs y URLs públicas (el ref viaja en la URL de
 *      cualquier petición a Supabase). La clave se valida, nunca se guarda ni se
 *      registra.
 */

export const RUNTIME_ENVIRONMENT_MANIFEST_VERSION = 'runtime-environment-v1';

export type RuntimeTarget = 'production' | 'qa';

/** Production es el valor por ausencia; no es un `fallback` silencioso. */
export const DEFAULT_RUNTIME_TARGET: RuntimeTarget = 'production';

export const PRODUCTION_REF = 'lbabocnkvdxjuddbaarn';
/** Ref de QA separado de producción. Público por naturaleza: viaja en su URL. */
/** QA queda sin asignar hasta que Daniel autorice otro proyecto separado. */
export const QA_ALLOWED_REF = '';

export type RuntimeEnvironmentEntry = Readonly<{
  projectRef: string;
  supabaseUrl: string;
  /** `false` = este entorno no puede sellarse dentro de un build de producción. */
  allowedInProductionBuild: boolean;
}>;

export const RUNTIME_ENVIRONMENTS: Readonly<Record<RuntimeTarget, RuntimeEnvironmentEntry>> = Object.freeze({
  production: Object.freeze({
    projectRef: PRODUCTION_REF,
    supabaseUrl: `https://${PRODUCTION_REF}.supabase.co`,
    allowedInProductionBuild: true,
  }),
  qa: Object.freeze({
    projectRef: QA_ALLOWED_REF,
    supabaseUrl: `https://${QA_ALLOWED_REF}.supabase.co`,
    allowedInProductionBuild: false,
  }),
});

export type EnvironmentDenial =
  | 'unknown_target'
  | 'qa_not_authorized'
  | 'url_missing'
  | 'url_mismatch'
  | 'key_missing'
  | 'key_malformed'
  | 'key_not_anon'
  | 'key_ref_mismatch';

export type EnvironmentInput = Readonly<{
  /** `RUNTIME_TARGET`. Ausente = Production. */
  target?: string | undefined;
  /** `QA_ALLOWED_REF`. Segunda llave; sólo se mira cuando `target === 'qa'`. */
  qaAllowedRef?: string | undefined;
  /** URL de proyecto del host (`SUPABASE_URL` / `VITE_SUPABASE_URL`). */
  url?: string | undefined;
  /** Clave anon del host. Se valida y se descarta. */
  anonKey?: string | undefined;
}>;

export type EnvironmentResolution = Readonly<
  | { ok: true; target: RuntimeTarget; projectRef: string; supabaseUrl: string; source: 'default' | 'explicit' }
  | { ok: false; reason: EnvironmentDenial }
>;

/**
 * `undefined` = ausencia = Production. Cualquier otra cadena que no sea
 * exactamente `production` o `qa` es desconocida (no se recorta ni se
 * normaliza: `QA` y `qa ` no son `qa`).
 */
export function resolveRuntimeTarget(value: string | undefined): RuntimeTarget | null {
  if (value === undefined) return DEFAULT_RUNTIME_TARGET;
  if (value === 'production' || value === 'PRODUCTION') return 'production';
  if (value === 'qa') return value;
  return null;
}

/**
 * Payload de un JWT sin verificar la firma: sólo se clasifican `role`, `ref` y,
 * para las claves de sesión, `sub`. No valida nada por sí solo; cada llamante
 * compara contra lo que espera.
 */
export function decodeJwtPayload(token: string): { role?: unknown; ref?: unknown; sub?: unknown } | null {
  const parts = token.split('.');
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    const json = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
    const parsed: unknown = JSON.parse(json);
    return parsed && typeof parsed === 'object' ? (parsed as { role?: unknown; ref?: unknown; sub?: unknown }) : null;
  } catch {
    return null;
  }
}

/**
 * Resuelve el entorno y valida que URL y clave pertenezcan EXACTAMENTE a ese
 * proyecto. Orden: objetivo → cerradura de QA → URL → clave.
 */
export function resolveRuntimeEnvironment(input: EnvironmentInput): EnvironmentResolution {
  const target = resolveRuntimeTarget(input.target);
  if (target === null) return { ok: false, reason: 'unknown_target' };

  // Regla 2: `qa` sin la segunda llave no es `qa`. No hay default silencioso.
  if (target === 'qa' && (!QA_ALLOWED_REF || input.qaAllowedRef !== QA_ALLOWED_REF)) {
    return { ok: false, reason: 'qa_not_authorized' };
  }

  const entry = RUNTIME_ENVIRONMENTS[target];

  // Regla 3: comparación exacta. Ni prefijo, ni sufijo, ni `includes`.
  if (typeof input.url !== 'string' || input.url.length === 0) return { ok: false, reason: 'url_missing' };
  if (input.url !== entry.supabaseUrl) return { ok: false, reason: 'url_mismatch' };

  if (typeof input.anonKey !== 'string' || input.anonKey.length === 0) return { ok: false, reason: 'key_missing' };
  const payload = decodeJwtPayload(input.anonKey);
  if (!payload) return { ok: false, reason: 'key_malformed' };
  // Cualquier clave con rol privilegiado en el cliente es una fuga: se rechaza.
  if (payload.role !== 'anon') return { ok: false, reason: 'key_not_anon' };
  if (payload.ref !== entry.projectRef) return { ok: false, reason: 'key_ref_mismatch' };

  return {
    ok: true,
    target,
    projectRef: entry.projectRef,
    supabaseUrl: entry.supabaseUrl,
    source: input.target === undefined ? 'default' : 'explicit',
  };
}

export type BuildEnvironmentDecision = Readonly<
  { ok: true; target: RuntimeTarget } | { ok: false; reason: 'unknown_target' | 'qa_in_production_build' }
>;

/**
 * Regla de build (capa 1 del diseño): un build de modo `production` no puede
 * nacer con `RUNTIME_TARGET=qa`. No emite artefacto en vez de emitir uno que
 * apunta al proyecto equivocado.
 */
export function environmentBuildDecision(input: { mode: string; target?: string | undefined }): BuildEnvironmentDecision {
  const target = resolveRuntimeTarget(input.target);
  if (target === null) return { ok: false, reason: 'unknown_target' };
  if (target === 'qa' && input.mode === 'production') return { ok: false, reason: 'qa_in_production_build' };
  return { ok: true, target };
}
