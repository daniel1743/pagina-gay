/**
 * COMPOSICIÓN Y MONTAJE DEL ENDPOINT.
 *
 * Punto único que el servidor V2 consulta antes de delegar en el handler de SSR.
 * La composición real es deliberadamente la más cerrada posible:
 *
 *   capability  → `ASSISTANT_CAPABILITY` (NOT_IMPLEMENTED_YET)
 *   proveedor   → `createUnconfiguredProvider()` (PROVIDER_NOT_CONFIGURED)
 *   KB          → `assistant-kb-v1` validada en cada petición
 *
 * No hay bypass cliente → endpoint activo: aunque alguien llamara a la ruta
 * directamente, la capacidad sin certificar devuelve `unavailable`.
 */
import { handleAssistantAsk, type AssistantEndpointDeps } from './handler';
import { ASSISTANT_ENDPOINT_PATH } from './path';
import { createConsoleAssistantLogger } from './observability';

export { ASSISTANT_ENDPOINT_PATH };
export { handleAssistantAsk } from './handler';

let cachedDeps: AssistantEndpointDeps | undefined;

function defaultDeps(): AssistantEndpointDeps {
  cachedDeps ??= {
    logger: createConsoleAssistantLogger(),
    // `capability`, `kb` y `provider` se omiten a propósito: el handler aplica
    // los valores fail-closed por defecto. Pasar un proveedor aquí sería el
    // único sitio donde el asistente podría encenderse por accidente.
  };
  return cachedDeps;
}

/** Sólo para pruebas: fija la composición sin tocar el singleton de producción. */
export function createAssistantRouteMatcher(deps: AssistantEndpointDeps) {
  return (request: Request): Promise<Response> | null => matchAndHandle(request, deps);
}

function matchAndHandle(request: Request, deps: AssistantEndpointDeps): Promise<Response> | null {
  if (!isAssistantRequest(request)) return null;
  return handleAssistantAsk(request, deps);
}

function isAssistantRequest(request: Request): boolean {
  try {
    return new URL(request.url).pathname === ASSISTANT_ENDPOINT_PATH;
  } catch {
    return false;
  }
}

/**
 * Devuelve una `Response` si la petición es del asistente, o `null` para que el
 * servidor siga con el SSR normal. Nunca lanza: un fallo aquí no puede tumbar
 * el resto de la aplicación.
 */
export async function maybeHandleAssistantRequest(request: Request): Promise<Response | null> {
  if (!isAssistantRequest(request)) return null;
  try {
    return await handleAssistantAsk(request, defaultDeps());
  } catch {
    // El handler ya es fail-closed; esto cubre un fallo de programación.
    return new Response(
      JSON.stringify({
        status: 'failure',
        code: 'internal_error',
        message: 'No hemos podido responder a tu pregunta.',
        retryable: false,
        requestId: null,
      }),
      {
        status: 503,
        headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
      },
    );
  }
}
