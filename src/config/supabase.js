/**
 * 🔵 CONFIGURACIÓN DE SUPABASE
 *
 * Configuración centralizada para Supabase
 * Equivalente a src/config/firebase.js pero para Supabase
 */

import { createClient } from '@supabase/supabase-js';
import { buildAuthProviderWarning, describeAuthProvider } from '@/config/authProvider';

// ⚠️ Validar variables de entorno (OPCIONAL - no rompe la app si faltan)
const requiredEnvVars = {
  VITE_ENABLE_SUPABASE: import.meta.env.VITE_ENABLE_SUPABASE,
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
};

const missingVars = Object.entries(requiredEnvVars)
  .filter(([key, value]) => key !== 'VITE_ENABLE_SUPABASE' && !value)
  .map(([key]) => key);

const supabaseEnabledByFlag = String(requiredEnvVars.VITE_ENABLE_SUPABASE || '').toLowerCase() === 'true';

// ── Selector canónico de identidad (CH-01 A4) ───────────────────────────────
// Fuente de verdad: src/config/authProvider.js
// Documento: docs/CHACTIVO_BACKEND_CONFIGURATION_CONTRACT.md
// Default intacto: 'firebase'. Este módulo NO cambia el default productivo.
// Un valor inválido se reporta de forma visible y cae al default (nunca en silencio).
const authProviderDiagnostics = describeAuthProvider(import.meta.env.VITE_AUTH_PROVIDER);
const authProvider = authProviderDiagnostics.provider;
const supabaseAuthEnabledByProvider = authProvider === 'supabase';

if (authProviderDiagnostics.invalid) {
  console.error(`❌ [SUPABASE] ${buildAuthProviderWarning(authProviderDiagnostics)}`);
}

/** Estado del selector de identidad (para diagnósticos y tests de contrato). */
export const getAuthProviderDiagnostics = () => ({ ...authProviderDiagnostics });

if (missingVars.length > 0) {
  const errorMessage = `⚠️ [SUPABASE] Variables faltantes: ${missingVars.join(', ')}`;
  console.warn(errorMessage);
  console.warn('⚠️ [SUPABASE] La app funcionará sin Supabase (solo Firebase)');

  // ⚠️ NO ROMPER LA APP - Solo advertir en consola
  // La funcionalidad de Supabase estará deshabilitada pero Firebase funcionará
}

// Configuración de Supabase desde variables de entorno
const supabaseConfig = {
  url: requiredEnvVars.VITE_SUPABASE_URL,
  anonKey: requiredEnvVars.VITE_SUPABASE_ANON_KEY,
};

// ✅ Inicializar cliente de Supabase SOLO si las variables existen
let supabase = null;

if (!supabaseEnabledByFlag) {
  console.warn('⚠️ [SUPABASE] Deshabilitado por flag (VITE_ENABLE_SUPABASE!=true). Firebase sigue activo.');
} else if (supabaseConfig.url && supabaseConfig.anonKey) {
  supabase = createClient(
    supabaseConfig.url,
    supabaseConfig.anonKey,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: window?.localStorage,
        storageKey: 'supabase.auth.token',
      },
      global: {
        headers: {
          'x-client-info': 'chactivo-web',
        },
      },
    }
  );
} else {
  console.warn('⚠️ [SUPABASE] Cliente no inicializado - Variables faltantes');
}

export { supabase };

// Verificar conexión en desarrollo (solo si Supabase está configurado)
if (import.meta.env.DEV && supabase) {
  console.log('✅ [SUPABASE] ========================================');
  console.log('✅ [SUPABASE] Cliente inicializado');
  console.log('✅ [SUPABASE] URL:', supabaseConfig.url);
  console.log('✅ [SUPABASE] Auth persistente: localStorage');
  console.log('✅ [SUPABASE] ========================================');

  // Verificar conexión
  supabase
    .from('_health')
    .select('*')
    .limit(1)
    .then(() => {
      console.log('✅ [SUPABASE] Conexión verificada');
    })
    .catch((error) => {
      console.warn('⚠️ [SUPABASE] No se pudo verificar conexión (puede ser normal):', error.message);
    });
}

// Exportar servicios individuales para compatibilidad con código existente
// ⚠️ Pueden ser null si Supabase no está configurado
export const auth = supabase?.auth || null;
export const db = supabase || null;
export const storage = supabase?.storage || null;

// Helper para verificar si Supabase está configurado
export const isSupabaseConfigured = () => {
  return !!supabase && !!supabaseConfig.url && !!supabaseConfig.anonKey && supabaseEnabledByFlag;
};

export const isSupabaseEnabled = () => supabaseEnabledByFlag;

// Acceso acotado para llamadas a Edge Functions propias (ai-moderate).
// Expone únicamente la URL pública y la anon key (ya públicas por diseño) y el
// token de la sesión activa. Nunca claves privadas de proveedor.
export const getSupabaseUrl = () => supabaseConfig.url;
export const getSupabaseAnonKey = () => supabaseConfig.anonKey;

export const getSupabaseAccessToken = async () => {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) return null;
    return data?.session?.access_token ?? null;
  } catch {
    return null;
  }
};

// Auth cambia a Supabase solo cuando el entorno lo declara explícitamente.
// Esto evita un corte accidental mientras se completan tablas, RLS y migración de usuarios.
export const isSupabaseAuthEnabled = () => supabaseAuthEnabledByProvider && isSupabaseConfigured();
export const getAuthProvider = () => (isSupabaseAuthEnabled() ? 'supabase' : 'firebase');

// ── Gating por dominio ──────────────────────────────────────────────────────
// OPIN está anclado a Firebase de forma deliberada:
//   · su corpus histórico vive en Firestore (chat-gay-3016f/opin_posts, ~261 docs)
//   · su rama de escritura usa Firebase Auth (auth.currentUser.uid) + reglas de Firestore
//   · una sesión de Supabase no emite token válido para esas reglas
// Por eso OPIN NO se enruta a Supabase aunque VITE_USE_SUPABASE_OPIN=true.
// Migrar OPIN a Supabase exige resolver antes la identidad (bridge) y migrar el corpus.
export const isSupabaseOpinEnabled = () => false;

// Helper para obtener el usuario actual
export const getCurrentUser = async () => {
  if (!supabase) {
    console.warn('⚠️ [SUPABASE] Cliente no disponible');
    return null;
  }
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error) {
    console.error('Error obteniendo usuario:', error);
    return null;
  }
  return user;
};

// Helper para verificar autenticación
export const isAuthenticated = async () => {
  if (!supabase) return false;
  const user = await getCurrentUser();
  return !!user;
};

export default supabase;


