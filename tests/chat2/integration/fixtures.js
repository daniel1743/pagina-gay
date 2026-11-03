import { createChat2HostBindings } from '../../../src/integration/chat2/index.js';
import { USER as BASE_USER, AVATAR, ESENCIA, FILE } from '../contracts/fixtures.js';
export { AVATAR, ESENCIA, FILE };
export const USER = { ...BASE_USER, _authProvider: 'supabase' };
export const deferred = () => { let resolve; const promise = new Promise((done) => { resolve = done; }); return { promise, resolve }; };
export async function fixture({ modules: overrides = {}, auth: authOverrides = {}, theme = { theme: 'light' }, pwa, runtime = true } = {}) {
  const calls = [];
  let context, currentTheme = theme, currentPwa = pwa, enabled = runtime;
  const record = (name, value) => async (...args) => { calls.push([name, ...args]); return value; };
  context = { user: { ...USER, _authProvider: 'supabase' }, authReady: true, loading: false,
    login: record('login', true), register: record('register', true), logout: async () => { calls.push(['logout']); context = { ...context, user: null }; return true; },
    updateProfile: record('updateProfile', true), ...authOverrides };
  const modules = {
    esencias: { createEsencia: record('createEsencia', ESENCIA) },
    baul: { obtenerTarjetasRecientes: record('obtenerTarjetasRecientes', [{ id: 'peer-1', nombre: 'Persona', edad: 30 }]), darLike: record('darLike', { success: true, liked: true, isMatch: true, matchKey: 'server-match-key' }) },
    favorites: { getFavorites: record('getFavorites', [{ profile_id: 'peer-1' }]), addToFavorites: record('addToFavorites', { success: true }), removeFromFavorites: record('removeFromFavorites', { success: true }) },
    blocks: { blockUser: record('blockUser', true), unblockUser: record('unblockUser', true) },
    reports: { createReport: record('createReport', 'real-report-id'), getUserReports: record('getUserReports', [{ id: 'real-report-id', status: 'open', reporter_id: 'hidden' }]) },
    verification: { getUserVerificationStatus: record('getUserVerificationStatus', { verified: true, consecutiveDays: 30 }) },
    media: { validateSupabaseImage: record('validateSupabaseImage', { valid: true }), uploadProfilePhotoToSupabase: record('uploadProfilePhotoToSupabase', AVATAR) },
    ...overrides,
  };
  let loads = 0;
  const host = await createChat2HostBindings({
    readAuth: () => context, readTheme: theme === undefined ? undefined : () => currentTheme,
    readPwa: pwa === undefined ? undefined : () => currentPwa,
    loadServices: async () => { loads++; return { isAvailable: () => enabled, modules }; },
  });
  return { host, calls, modules, get loads() { return loads; }, get context() { return context; },
    setAuth(value) { context = value; }, setTheme(value) { currentTheme = value; }, setPwa(value) { currentPwa = value; }, setEnabled(value) { enabled = value; } };
}
