/**
 * LOCAL VISUAL QA — capa de presentación que responde LECTURAS ficticias cuando
 * el modo está activo, y delega tal cual en el adaptador real en cualquier otro
 * caso. No hay red, ni SDK, ni almacenamiento: sólo datos en memoria.
 *
 * Reglas invariables:
 *  - Con `localVisualQa.available()` en false (producción y tests normales) se
 *    devuelve el MISMO objeto `base`: cero superficie añadida.
 *  - Sólo se interceptan lecturas de una whitelist; toda mutación, suscripción y
 *    cualquier operación no listada sigue delegando en el adaptador fail-closed.
 */
import type { Operation, Ports, RequestContext, Stream, StreamCallbacks } from '@/contracts/ports';
import type { Result } from '@/contracts/models';
import type { AlbumPorts } from '@/proposals/album';
import type { EssencesPorts } from '@/proposals/essences';
import { localVisualQa } from './session';

type QaFixtures = typeof import('./fixtures');

let loaded: Promise<QaFixtures> | null = null;

/** Dynamic import, reachable only inside dev with the explicit flag and an active mode. */
function fixtures(): Promise<QaFixtures> | null {
  // Static belt: both operands are literals in a production build, so this
  // branch is provably dead there and the fixtures chunk is never requested.
  if (!(import.meta.env.DEV && import.meta.env.VITE_LOCAL_VISUAL_QA === 'true')) return null;
  if (!localVisualQa.available()) return null;
  loaded ??= import('./fixtures');
  return loaded;
}

/**
 * Contract ports with QA read overrides. `subscribe` is deliberately untouched:
 * realtime stays fail-closed, so nothing looks live when it is not.
 */
export function attachLocalVisualQaPorts(base: Ports): Ports {
  if (!localVisualQa.available()) return base;
  return {
    subscribe: (stream: Stream, callbacks: StreamCallbacks, context: RequestContext) =>
      base.subscribe(stream, callbacks, context),
    invoke: (async (operation: Operation, input: never, context: RequestContext) => {
      const pending = localVisualQa.isActive() ? fixtures() : null;
      if (pending) {
        const answer = (await pending).qaRead(operation, input);
        if (answer) return answer as Result<never>;
      }
      return base.invoke(operation, input, context);
    }) as Ports['invoke'],
  } as Ports;
}

type ReadAnswer = (module: QaFixtures, method: string, input: unknown) => unknown;

/** Overrides ONLY the listed READ methods; every other member stays untouched. */
function overlayReads<T extends object>(base: T, methods: ReadonlySet<string>, answer: ReadAnswer): T {
  return new Proxy(base, {
    get(target, prop, receiver) {
      const original = Reflect.get(target, prop, receiver) as unknown;
      if (typeof original !== 'function' || typeof prop !== 'string' || !methods.has(prop)) return original;
      return (...args: unknown[]) => {
        const pending = localVisualQa.isActive() ? fixtures() : null;
        if (!pending) return (original as (...a: unknown[]) => unknown).apply(target, args);
        return pending.then(
          (module) => ({ ok: true, data: answer(module, prop, args[0]) }),
          () => (original as (...a: unknown[]) => unknown).apply(target, args),
        );
      };
    },
  });
}

const ESSENCE_READS: ReadonlySet<string> = new Set(['listEssences', 'getEssence', 'listEssenceReplies']);
const ALBUM_READS: ReadonlySet<string> = new Set(['getOwnAlbum', 'getViewerAlbum', 'getSharingAlbum']);

/** Esencias: lecturas visuales; crear/responder/reaccionar siguen no disponibles. */
export function attachLocalVisualQaEssences(base: EssencesPorts): EssencesPorts {
  if (!localVisualQa.available()) return base;
  return overlayReads(base, ESSENCE_READS, (module, method, input) => module.qaEssenceRead(method, input));
}

/** Álbum: lecturas visuales; `certification` y mutaciones siguen no disponibles. */
export function attachLocalVisualQaAlbum(base: AlbumPorts): AlbumPorts {
  if (!localVisualQa.available()) return base;
  return overlayReads(base, ALBUM_READS, (module, method, input) => module.qaAlbumRead(method, input));
}
