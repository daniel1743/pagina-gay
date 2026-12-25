/**
 * CONTRATO CANÓNICO DEL PROVEEDOR DE IDENTIDAD — CHACTIVO (CH-01 A4)
 * -------------------------------------------------------------------
 * Documento fuente: docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md
 *
 * Este módulo es PURO a propósito: no toca DOM, ni red, ni SDKs, ni
 * `import.meta.env` directamente. Recibe el valor crudo y decide.
 * Así puede importarse desde tests sin arrastrar el cliente de Supabase.
 *
 * Reglas del contrato:
 *   · Valores válidos: 'firebase' | 'supabase' (case-insensitive, con trim).
 *   · Sin declarar  → default 'firebase' (comportamiento histórico; NO se
 *     cambia el default productivo desde código).
 *   · Valor inválido → se reporta como inválido y se usa el default,
 *     SIEMPRE de forma visible (nunca silenciosa).
 *
 * El único selector de backend es VITE_AUTH_PROVIDER. VITE_ENABLE_SUPABASE
 * sólo habilita la creación del cliente; no elige identidad.
 */

export const AUTH_PROVIDER_VALUES = Object.freeze(['firebase', 'supabase']);

export const DEFAULT_AUTH_PROVIDER = 'firebase';

export const AUTH_PROVIDER_OK = 'OK';
export const AUTH_PROVIDER_INVALID = 'INVALID_AUTH_PROVIDER';
export const AUTH_PROVIDER_UNSET = 'UNSET_USING_DEFAULT';

/** Devuelve el valor normalizado si es válido; `null` si no lo es o si falta. */
export const normalizeAuthProvider = (raw) => {
  const value = String(raw ?? '').trim().toLowerCase();
  return AUTH_PROVIDER_VALUES.includes(value) ? value : null;
};

/**
 * Describe el estado del selector sin lanzar excepciones (un `throw` en el
 * arranque dejaría la app en blanco por un typo en una variable de entorno).
 */
export const describeAuthProvider = (raw) => {
  const declared = String(raw ?? '').trim().length > 0;
  const normalized = normalizeAuthProvider(raw);
  const invalid = declared && normalized === null;

  return {
    declared,
    raw: declared ? String(raw).trim() : null,
    provider: normalized || DEFAULT_AUTH_PROVIDER,
    invalid,
    reason: invalid ? AUTH_PROVIDER_INVALID : (declared ? AUTH_PROVIDER_OK : AUTH_PROVIDER_UNSET),
  };
};

/** Helper para el mensaje de diagnóstico cuando el valor no es válido. */
export const buildAuthProviderWarning = (diagnostics) => (
  `VITE_AUTH_PROVIDER="${diagnostics?.raw ?? ''}" no es un valor válido. ` +
  `Valores permitidos: ${AUTH_PROVIDER_VALUES.join(', ')}. ` +
  `Se usará "${DEFAULT_AUTH_PROVIDER}". Revisa docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md.`
);
