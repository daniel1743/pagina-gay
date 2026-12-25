/**
 * HG-03 · CABECERAS DE SEGURIDAD DE V2
 * =====================================================================
 * CANDIDATO — este archivo NO está aplicado. Destino futuro:
 *   v2-integration/approved/nitro.config.ts
 *
 * Qué hace: traduce las 7 familias de cabeceras de V1
 * (`<raíz>/vercel.json`, líneas 126-230) a `routeRules` de nitro.
 *
 * Qué NO hace, a propósito:
 *   - no declara `preset` ni `defaultPreset` ni `cloudflare` ni `output`.
 *     El destino de build es responsabilidad de G1 (`NITRO_PRESET=vercel`).
 *     Mezclar ambas cosas haría que un problema de cabeceras y un problema
 *     de plataforma fueran indistinguibles durante la ventana de release.
 *   - no añade CSP activa: ver el bloque comentado al final.
 *
 * Mecanismo verificado en las dependencias instaladas (nitro 3.0.260603-beta):
 *   _chunks/nitro.mjs:312-353   normalizeRouteRules conserva `headers`
 *   _chunks/nitro.mjs:527-548   carga este archivo desde rootDir vía c12
 *   _presets.mjs:1423-1445      preset vercel → .vercel/output/config.json
 *                               `routes[].headers`, orden por especificidad DESC
 *   vite.mjs:110-117            añade cache-control a /assets/** sólo si falta
 *
 * DECISIÓN D-01 — por qué `/**` no declara CORS:
 *   nitro emite `/(.*)` al FINAL (orden invertido respecto a V1, que lo pone
 *   primero). Si la plataforma dejara ganar a la última regla que coincide, un
 *   asset saldría con ACAO `https://chactivo.com` en vez de `*`. Se elimina la
 *   colisión: `/**` sólo lleva seguridad; `/api/**` lleva las CORS.
 *   Resultado: ningún nombre de cabecera se declara en dos reglas que puedan
 *   coincidir sobre la misma ruta.
 *
 * Rollback: borrar el archivo. Sin efecto en runtime ni en `dev`.
 */
import { defineConfig } from 'nitro/config';

/** Bundles con hash en el nombre: cache inmutable de un año (igual que V1). */
const IMMUTABLE = 'public, max-age=31536000, immutable';

/** Documentos de rastreo: refresco corto, no inmutable (igual que V1). */
const REVALIDATE = 'public, max-age=3600';

export default defineConfig({
  routeRules: {
    // ── G1 · seguridad global (HTML público, HTML autenticado, API y legacy) ──
    '/**': {
      headers: {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'X-XSS-Protection': '1; mode=block',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
    },

    // ── G1b · CORS de la superficie de API (partición de G1, ver D-01) ──
    // Mismos valores que V1. El cliente llama a /api/* desde el mismo origen,
    // así que esto no altera ninguna llamada del producto.
    '/api/**': {
      headers: {
        'Access-Control-Allow-Origin': 'https://chactivo.com',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'X-Requested-With, Content-Type, Authorization',
      },
    },

    // ── G2 / G3 · superficies retiradas: V2 responde 301 → /entrar ──
    // Paridad formal con V1; la cabecera viaja sobre el 301.
    '/anonymous-chat': { headers: { 'X-Robots-Tag': 'noindex, follow' } },
    '/anonymous-chat/': { headers: { 'X-Robots-Tag': 'noindex, follow' } },

    // ── G4 · /static/** ──
    // En V2 no existe este prefijo (los estáticos viven en /assets y en la
    // raíz de public/). La regla nunca coincide; se conserva por paridad.
    '/static/**': {
      headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': IMMUTABLE },
    },

    // ── G5 · /assets/** · bundles con hash ──
    '/assets/**': {
      headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': IMMUTABLE },
    },

    // ── G6 · sitemap.xml ──
    '/sitemap.xml': {
      headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': REVALIDATE },
    },

    // ── G7 · robots.txt ──
    '/robots.txt': {
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': REVALIDATE },
    },
  },

  /*
   * ── CSP · PREPARADA, DESACTIVADA (REQUIRES_PREVIEW_PROOF) ──────────────
   * No es una de las 7 familias de V1. No se activa aquí porque:
   *   1) TanStack Start emite scripts inline en el HTML servido
   *      (`data-tsr-stream-part`, `document.currentScript.remove()`), y sin
   *      nonce un `script-src 'self'` rompe la hidratación;
   *   2) el origen de Supabase cambia por entorno y debe derivarse en build;
   *   3) no hay WebSocket/EventSource hoy (realtime fail-closed), pero el día
   *      que se active, `connect-src` tendrá que incluirlo.
   *
   * Borrador para el gate HG-04 — NO pegar sin probar en preview:
   *
   *   const supabaseOrigin = (() => {
   *     const raw = process.env.VITE_SUPABASE_URL ?? process.env.SUPABASE_URL;
   *     if (!raw) return null;
   *     try { return new URL(raw).origin; } catch { return null; }
   *   })();
   *
   *   const csp = supabaseOrigin
   *     ? [
   *         "default-src 'self'",
   *         "base-uri 'self'",
   *         "object-src 'none'",
   *         "frame-ancestors 'none'",
   *         "form-action 'self'",
   *         "script-src 'self' 'unsafe-inline'",
   *         "style-src 'self' 'unsafe-inline'",
   *         "font-src 'self'",
   *         `img-src 'self' data: blob: ${supabaseOrigin}`,
   *         `connect-src 'self' ${supabaseOrigin}`,
   *       ].join('; ')
   *     : null;
   *
   *   // dentro de routeRules['/**'].headers:
   *   // ...(csp ? { 'Content-Security-Policy': csp } : {})
   *
   * Si el origen no se puede derivar, NO se emite CSP: mejor sin cabecera que
   * con una que rompa Auth.
   */
});
