/** Remapeos SOLO del harness: los componentes reales importan los módulos de siempre. */
export const REVIEW_IMPORT_MAP = {
  imports: {
    '/src/v2/auth/auth-ports.ts': '/src/review/shims/auth-ports.ts',
    // Los adaptadores reales por dominio (onboarding, perfil/personas, salas y
    // foto) se instalaron DESPUÉS del harness y exigen bearer: envolvían los
    // fixtures y devolvían AUTH_REQUIRED, dejando la revisión en "Necesitas una
    // cuenta". En modo revisión se sustituyen por passthrough para que el
    // producto real se renderice con datos visuales, sin tocar la composición
    // de producción ni las reglas de elegibilidad.
    '/src/v2/onboarding-ports.ts': '/src/review/shims/onboarding-ports.ts',
    '/src/v2/profile-people-safety-ports.ts': '/src/review/shims/profile-people-safety-ports.ts',
    '/src/v2/rooms-ports.ts': '/src/review/shims/rooms-ports.ts',
    '/src/v2/photo-ports.ts': '/src/review/shims/photo-ports.ts',
    '/src/contracts/runtime.ts': '/src/review/shims/contracts-runtime.ts',
    // Vite emits the JSON import with and without the `?import` suffix
    // depending on whether the module was pre-transformed. Map both forms so
    // the visual harness can certify the same in-memory fixture consistently.
    '/src/contracts/capabilities.json': '/src/review/shims/capabilities.ts',
    '/src/contracts/capabilities.json?import': '/src/review/shims/capabilities.ts',
    '/src/proposals/assistant.ts': '/src/review/shims/assistant.ts',
    '/src/proposals/album.ts': '/src/review/shims/album.ts',
    '/src/proposals/essences.ts': '/src/review/shims/essences.ts',
    '/src/proposals/support.ts': '/src/review/shims/support.ts',
  },
};
