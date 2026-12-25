import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { maybeHandleAssistantRequest } from "./server/assistant/route";
import { maybeHandlePhotoRequest } from "./server/photo/route";
import { maybeHandlePhotoProcessRequest } from "./server/photo/process-route";
import { maybeHandlePeopleListRequest } from "./server/people/route";
import { maybeHandleProfileRequest } from "./server/profile/route";
import { maybeHandleRoomSendRequest } from "./server/rooms/route";
import { maybeHandleOpinCreateRequest } from "./server/opin/route";
import { legacyHostRedirect, matchLegacyRoute } from "./v2/legacy-routes";
import { publicLangForPath } from "./v2/seo";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

/**
 * Sonda de disponibilidad. Responde sólo en su ruta exacta, antes de Supabase y
 * del SSR, sin sesión. El cuerpo es fijo: ni referencias de proyecto, ni claves,
 * ni URLs internas, ni versiones.
 */
function healthResponse(request: Request): Response | null {
  const url = new URL(request.url);
  if (url.pathname !== "/api/health") return null;
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { allow: "GET, HEAD" } });
  }
  const raw = process.env.RUNTIME_TARGET ?? process.env.VITE_RUNTIME_TARGET;
  const runtimeTarget = raw === "qa" ? "qa" : raw === undefined || raw === "production" ? "production" : "unknown";
  const body = JSON.stringify({ ok: true, service: "chactivo-v2", runtimeTarget });
  return new Response(request.method === "HEAD" ? null : body, {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    },
  });
}

/**
 * Preservación de URLs V1: host canónico, 301 del mapa P0 y 410 de las
 * superficies retiradas. Se resuelve antes del SSR porque estas URLs ya no
 * existen en el árbol de rutas de V2 y un 404 destruiría cadenas 301 que llevan
 * meses consolidadas en buscadores.
 */
function legacyResponse(request: Request): Response | null {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const url = new URL(request.url);

  const canonicalHost = legacyHostRedirect(url.hostname);
  if (canonicalHost) {
    const target = new URL(`${url.pathname}${url.search}`, `${url.protocol}//${canonicalHost}`);
    return new Response(null, { status: 301, headers: { location: target.toString() } });
  }

  const legacy = matchLegacyRoute(url.pathname);
  if (!legacy) return null;

  if (legacy.status === 410) {
    return new Response("410 Gone\nhttps://chactivo.com/\n", {
      status: 410,
      headers: { "content-type": "text/plain; charset=utf-8", "x-robots-tag": "noindex" },
    });
  }

  return new Response(null, {
    status: 301,
    headers: { location: `${legacy.location}${url.search}` },
  });
}

/**
 * El `<html lang>` del root es `es`; las rutas públicas preservadas en otro
 * idioma (hoy `/br`, `/br/sao-paulo`) lo corrigen en cliente al hidratar, pero
 * el HTML servido —lo que lee un rastreador sin ejecutar JS— debe salir ya con
 * el idioma correcto para no contradecir el hreflang. Sólo esas rutas pagan el
 * coste de recomponer el cuerpo.
 */
async function localizeDocumentLang(request: Request, response: Response): Promise<Response> {
  if (response.status !== 200) return response;
  if (!(response.headers.get("content-type") ?? "").includes("text/html")) return response;

  const lang = publicLangForPath(new URL(request.url).pathname);
  // Las superficies en español ya coinciden con el `lang` del root.
  if (!lang || lang.startsWith("es")) return response;

  const html = await response.clone().text();
  const localized = html.replace(/<html([^>]*?)\slang="es"/, `<html$1 lang="${lang}"`);
  if (localized === html) return response;

  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("etag");
  return new Response(localized, { status: response.status, statusText: response.statusText, headers });
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      // Sonda de salud: ruta exacta, sin sesión ni dependencias externas.
      const health = healthResponse(request);
      if (health) return health;

      // Preservación V1 (host, 301, 410) antes de cualquier otra capa.
      const legacy = legacyResponse(request);
      if (legacy) return legacy;

      // Endpoint del asistente: se resuelve antes del SSR y sólo para su ruta
      // exacta. Cualquier otra petición sigue el camino de siempre.
      const assistantResponse = await maybeHandleAssistantRequest(request);
      if (assistantResponse) return assistantResponse;

      // Runtime de foto/reveal: mismo patrón, sólo sus dos rutas exactas. La
      // clave de servicio vive en el host y nunca se serializa al cliente.
      const photoResponse = await maybeHandlePhotoRequest(request, env);
      if (photoResponse) return photoResponse;

      // Trigger autenticado del único processor Sharp. El endpoint no expone
      // originales ni rutas de Storage; sólo inicia/repite una operación propia.
      const photoProcessResponse = await maybeHandlePhotoProcessRequest(request, env);
      if (photoProcessResponse) return photoProcessResponse;

      // Perfil: bootstrap idempotente y actualización del propio perfil. La
      // identidad sale del bearer; la escritura se limita a `id = auth.uid()` y
      // a los tres campos del contrato. Sólo sus rutas exactas.
      const profileResponse = await maybeHandleProfileRequest(request, env);
      if (profileResponse) return profileResponse;

      // Listado de Personas: elegibilidad del observador, privacidad, bloqueo
      // bilateral y proyección pública se aplican en servidor. Sólo su ruta.
      const peopleResponse = await maybeHandlePeopleListRequest(request, env);
      if (peopleResponse) return peopleResponse;

      // Escritura de mensajes: identidad, elegibilidad y moderación se ejecutan
      // server-side antes de tocar public.messages.
      const roomSendResponse = await maybeHandleRoomSendRequest(request, env);
      if (roomSendResponse) return roomSendResponse;

      // Creación de publicaciones OPIN: identidad, elegibilidad, moderación y
      // lease atómico se ejecutan server-side antes de tocar public.opin_posts.
      const opinCreateResponse = await maybeHandleOpinCreateRequest(request, env);
      if (opinCreateResponse) return opinCreateResponse;

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      return await localizeDocumentLang(request, normalized);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
