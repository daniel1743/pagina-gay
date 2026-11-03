/** Remapeos SOLO del harness: los componentes reales importan los módulos de siempre. */
export const REVIEW_IMPORT_MAP = {
  imports: {
    '/src/v2/auth/auth-ports.ts': '/src/review/shims/auth-ports.ts',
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
