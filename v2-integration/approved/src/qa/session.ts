/**
 * LOCAL VISUAL QA — sesión ficticia para recorrer el frontend V2 en localhost.
 *
 * NO es autenticación: no hay red, ni token, ni credenciales, ni usuario real,
 * ni Supabase, ni backend. Sólo levanta el estado local mínimo que los guards de
 * PRESENTACIÓN necesitan para dejar ver las pantallas.
 *
 * Fail closed: se activa únicamente cuando se cumplen LAS DOS condiciones
 *   1. `import.meta.env.DEV === true` — un build de producción nunca lo es.
 *   2. `VITE_LOCAL_VISUAL_QA === 'true'` — señal explícita del entorno local.
 * Si falta cualquiera, `activate()` devuelve `false` y el login real no cambia.
 */

export type QaEnv = { DEV?: boolean | undefined; FLAG?: string | undefined };

/** Pure gate: both conditions are required, and the flag must be the exact string. */
export function localVisualQaEnabled(env: QaEnv): boolean {
  return env.DEV === true && env.FLAG === 'true';
}

function currentEnv(): QaEnv {
  const env = import.meta.env as unknown as { DEV?: boolean; VITE_LOCAL_VISUAL_QA?: string };
  return { DEV: env.DEV, FLAG: env.VITE_LOCAL_VISUAL_QA };
}

export function localVisualQaAvailable(): boolean {
  return localVisualQaEnabled(currentEnv());
}

/** Fictional identity used by the visual QA fixtures. Never a real account. */
export const QA_PROFILE = Object.freeze({ displayName: 'Usuario QA', username: 'qa-visual', age: 30 });

export const QA_LABEL = 'QA VISUAL LOCAL';
export const QA_ENTRY_LABEL = 'Entrar en modo revisión visual';
export const QA_ENTRY_TITLE = 'Entorno local';
export const QA_NOTICE = 'Sólo desarrollo local · no es una sesión real';

/** Per-tab marker only: no credentials, no tokens, no personal data. */
const STORAGE_KEY = 'chactivo.local-visual-qa';
const STORAGE_VALUE = 'active';

function readStored(): boolean {
  try {
    return typeof window !== 'undefined' && window.sessionStorage.getItem(STORAGE_KEY) === STORAGE_VALUE;
  } catch {
    return false;
  }
}

function writeStored(on: boolean) {
  try {
    if (typeof window === 'undefined') return;
    if (on) window.sessionStorage.setItem(STORAGE_KEY, STORAGE_VALUE);
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage can be blocked or full: the in-memory flag still governs this tab */
  }
}

const listeners = new Set<() => void>();
let active = localVisualQaAvailable() && readStored();

function emit() {
  for (const listener of listeners) listener();
}

export const localVisualQa = {
  /** Whether this build/environment may offer the mode at all. */
  available: localVisualQaAvailable,
  /** Whether the mode is on right now (never true without the env gate). */
  isActive: (): boolean => active && localVisualQaAvailable(),
  /** Fail closed: refuses unless DEV + explicit flag; never calls anything external. */
  activate(): boolean {
    if (!localVisualQaAvailable()) return false;
    if (!active) {
      active = true;
      writeStored(true);
      emit();
    }
    return true;
  },
  /** Leaves the mode and returns the app to its normal fail-closed state. */
  reset(): void {
    if (!active) return;
    active = false;
    writeStored(false);
    emit();
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  snapshot: (): boolean => active,
};
