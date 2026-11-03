/** Explicit existing modules; importing this file performs no client initialization. */
export const REAL_SERVICE_LOADERS = Object.freeze({
  configuration: () => import('../../config/supabase.js'),
  esencias: () => import('../../services/esenciasService.js'),
  baul: () => import('../../services/supabaseBaulService.js'),
  favorites: () => import('../../services/supabasePrivateChatService.js'),
  blocks: () => import('../../services/blockService.js'),
  reports: () => import('../../services/reportService.js'),
  verification: () => import('../../services/verificationService.js'),
  media: () => import('../../services/supabaseMediaService.js'),
});

export const REAL_SERVICE_METHODS = Object.freeze({
  esencias: Object.freeze(['createEsencia']),
  baul: Object.freeze(['obtenerTarjetasRecientes', 'darLike']),
  favorites: Object.freeze(['getFavorites', 'addToFavorites', 'removeFromFavorites']),
  blocks: Object.freeze(['blockUser', 'unblockUser']),
  reports: Object.freeze(['createReport', 'getUserReports']),
  verification: Object.freeze(['getUserVerificationStatus']),
  media: Object.freeze(['validateSupabaseImage', 'uploadProfilePhotoToSupabase']),
});

/** Reuses the existing configured identity. This guard never chooses a fallback backend. */
export async function loadChat2RealServices(loaders = REAL_SERVICE_LOADERS) {
  let configuration;
  try { configuration = await loaders.configuration(); } catch { return { isAvailable: () => false, modules: {} }; }
  const isAvailable = () => {
    try { return configuration.isSupabaseAuthEnabled() === true && Boolean(configuration.supabase); }
    catch { return false; }
  };
  if (!isAvailable()) return { isAvailable, modules: {} };
  const keys = Object.keys(REAL_SERVICE_METHODS);
  const settled = await Promise.allSettled(keys.map((key) => Promise.resolve().then(() => loaders[key]())));
  return { isAvailable, modules: Object.fromEntries(keys.flatMap((key, index) =>
    settled[index].status === 'fulfilled' ? [[key, settled[index].value]] : [])) };
}
