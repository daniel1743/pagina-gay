/**
 * Caja del **token de refresco** de la sesión de cliente.
 *
 * Qué guarda y qué no:
 *
 *   - Guarda SÓLO el refresh token y el id de usuario. El token de acceso vive
 *     en memoria y nunca se escribe: es el que viaja como bearer y el que más
 *     se expone (DevTools). Así, ningún almacenamiento contiene el access
 *     token.
 *   - No guarda correo, contraseña, nombre ni metadatos: el sujeto de la sesión
 *     es `user.id`, que es también el `profile_id` del runtime.
 *   - Usa `localStorage` sólo para el refresh token, para que una recarga no
 *     cierre la sesión. Si el navegador lo bloquea, cae a `sessionStorage`.
 *
 * Todo falla cerrado: una entrada corrupta, un almacenamiento denegado o un
 * JSON que no tenga la forma exacta se tratan como «no hay sesión guardada», y
 * se borran en vez de intentar repararlos. Nunca se lanza una excepción hacia
 * arriba: una caja rota no puede tumbar el arranque de la aplicación.
 */

export type StoredSession = Readonly<{ v: 1; userId: string; refreshToken: string }>;

export const SESSION_STORAGE_KEY = 'chactivo.auth.session.v1';

export type SessionVault = Readonly<{
  /** `persistent` = sobrevive a recargas; `session` = sólo la pestaña. */
  kind: 'persistent' | 'session' | 'memory';
  read(): StoredSession | null;
  write(next: StoredSession): void;
  clear(): void;
}>;

/** Forma exacta o nada. Un campo de más no se conserva: se reconstruye el objeto. */
export function decodeStoredSession(raw: string | null): StoredSession | null {
  if (typeof raw !== 'string' || raw.length === 0) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;
  const record = parsed as Record<string, unknown>;
  if (record.v !== 1) return null;
  if (typeof record.userId !== 'string' || record.userId.length === 0) return null;
  if (typeof record.refreshToken !== 'string' || record.refreshToken.length === 0) return null;
  return { v: 1, userId: record.userId, refreshToken: record.refreshToken };
}

/** Sin `sessionStorage` (SSR, ventana privada, política de terceros): memoria. */
export function createMemorySessionVault(): SessionVault {
  let held: StoredSession | null = null;
  return {
    kind: 'memory',
    read: () => held,
    write: (next) => {
      held = next;
    },
    clear: () => {
      held = null;
    },
  };
}

export function createStorageVault(storage: Storage, kind: 'persistent' | 'session'): SessionVault {
  return {
    kind,
    read() {
      try {
        const decoded = decodeStoredSession(storage.getItem(SESSION_STORAGE_KEY));
        // Una entrada ilegible se descarta: nunca se intenta «reparar» una sesión.
        if (decoded === null && storage.getItem(SESSION_STORAGE_KEY) !== null) storage.removeItem(SESSION_STORAGE_KEY);
        return decoded;
      } catch {
        return null;
      }
    },
    write(next) {
      try {
        storage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ v: 1, userId: next.userId, refreshToken: next.refreshToken }));
      } catch {
        // Cuota llena o almacenamiento denegado: la sesión sigue viva en memoria.
      }
    },
    clear() {
      try {
        storage.removeItem(SESSION_STORAGE_KEY);
      } catch {
        // Nada que hacer: no hay nada que borrar que podamos alcanzar.
      }
    },
  };
}

export function createSessionStorageVault(storage: Storage): SessionVault {
  return createStorageVault(storage, 'session');
}

/**
 * La caja por defecto. Se resuelve al llamarla, no al importar el módulo: el
 * runtime se importa también en SSR, donde no existe ningún storage.
 */
export function defaultSessionVault(): SessionVault {
  try {
    const storage = (globalThis as { localStorage?: Storage }).localStorage;
    if (storage) {
      // Sonda: en algunos navegadores el objeto existe y lanza al usarlo.
      storage.getItem(SESSION_STORAGE_KEY);
      return createStorageVault(storage, 'persistent');
    }
  } catch {
    // Se intenta sessionStorage antes de caer a memoria.
  }
  try {
    const storage = (globalThis as { sessionStorage?: Storage }).sessionStorage;
    if (storage) {
      storage.getItem(SESSION_STORAGE_KEY);
      return createSessionStorageVault(storage);
    }
  } catch {
    // Denegado por el navegador: se cae a memoria, nunca a un mock con identidad.
  }
  return createMemorySessionVault();
}
