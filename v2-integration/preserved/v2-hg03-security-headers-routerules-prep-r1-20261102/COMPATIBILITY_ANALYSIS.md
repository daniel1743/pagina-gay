# COMPATIBILITY_ANALYSIS

¿Rompe algo poner estas cabeceras? Clasificado por superficie, con la evidencia que lo sostiene.

```
SAFE                     = no puede romper, por construcción
REQUIRES_PREVIEW_PROOF   = plausiblemente seguro, pero exige medición en preview antes de Production
BLOCKED                  = no se puede cerrar con lo que hay hoy; depende de algo nombrado
```

---

## §1 · Resumen

| superficie | clasificación | por qué |
|---|---|---|
| Supabase Auth (browser → `auth/v1`) | **SAFE** | ninguna de las 9 cabeceras del candidato interviene en peticiones ni en redirecciones. No hay CSP activa |
| Supabase Storage — imágenes borrosas | **SAFE** | se sirven por `/api/photo/blur` (mismo origen). `ACAO: *` en `/assets/**` no afecta a una respuesta de la función |
| Subida de foto | **SAFE** | el PUT va a Supabase Storage desde el navegador; `X-Frame-Options`/`nosniff`/`Referrer-Policy` no lo tocan |
| Principal (`/ahora`, `/chat/*`) | **SAFE** | misma regla `/**` que el resto del HTML: 4 cabeceras que un navegador aplica al documento, no al JS |
| API SSR (`/api/*`) | **REQUIRES_PREVIEW_PROOF** | U-01: si las rutas de sólo cabeceras cortan la cadena, `/api/*` no llegaría a la función. Se mide con C-05 |
| Funciones Vercel (todo el SSR) | **REQUIRES_PREVIEW_PROOF** | idem U-01 + U-02 (precedencia). C-01 y C-04 lo resuelven |
| realtime / websocket | **N/A hoy** | no hay `WebSocket` ni `EventSource` en el producto; el modelo es fail-closed. No entra en las 7 familias |
| CSP | **BLOCKED** | depende de nonce en TanStack Start (ver §6) |

## §2 · Supabase Auth — SAFE

- El navegador habla con `${supabaseUrl}/auth/v1/*` por `fetch` (`src/v2/supabase-rest.ts:117` usa
  `resolution.supabaseUrl`). Ni `ACAO`, ni `X-Frame-Options`, ni `Referrer-Policy` condicionan eso:
  la petición es del propio origen al proyecto Supabase y no es un iframe.
- **`Referrer-Policy: strict-origin-when-cross-origin`**: reduce el referer a origen en peticiones
  cruzadas. Supabase Auth no depende del `Referer`. V1 ya lo aplicaba.
- **`X-Frame-Options: DENY`**: afecta a que **nuestro** documento sea embebido; no impide que
  embebamos nada. El callback OAuth vuelve en la misma pestaña.
- Riesgo residual: ninguno identificado. Se verifica igual en V-05/V-06 del verificador de G1.

## §3 · Storage y foto — SAFE (flujo) / REQUIRES_PREVIEW_PROOF (cabeceras de la respuesta)

- `/api/photo/blur` devuelve bytes desde la función. Sus cabeceras las pone la app + `/**`.
  `Cache-Control` no se declara en `/**` ni en `/api/**`, así que no se sobrescribe nada.
- El PUT de subida va del navegador a Supabase Storage, no a nuestro origen: la capa de cabeceras no
  participa. `photo-ports.ts:261` construye esa URL.
- Lo único que P-3 exige demostrar aquí es que `/api/health` conserva `no-store` y `x-robots-tag`
  (C-05x / C-05y): son cabeceras de la app y **no** deben ser pisadas por la regla del CDN.

## §4 · Principal y HTML autenticado — SAFE

`/ahora`, `/perfil`, `/personas`, `/chat/*`, `/u/:id` se sirven por el mismo function y la misma regla
`/**`. Ninguna de las 4 cabeceras cambia el comportamiento de React, del router ni de las peticiones
que hace el cliente. `X-Frame-Options: DENY` no rompe nada porque no hay `<iframe>` en el producto
(medido). Si algún día se embebe una superficie, habrá que abrir una regla específica y bajar a
`SAMEORIGIN` **sólo** para esa ruta.

## §5 · API SSR y plataforma — REQUIRES_PREVIEW_PROOF (las dos incógnitas del gate)

| incógnita | qué la resuelve | qué significa un fallo |
|---|---|---|
| **U-01** rutas de sólo cabeceras sin `continue: true` | C-01 (¿`/` es 200?) y C-05 (¿`/api/health` es 200?) | la cadena de rutas se corta: **toda** respuesta fallaría. Rollback inmediato |
| **U-02** precedencia entre reglas | C-03 (ACAO ausente en `/`) y C-04b (ACAO `*` en el asset) | irrelevante con D-01, que elimina las colisiones por diseño |

Ninguna de las dos se puede cerrar sin un deployment. Por eso el gate no las declara cerradas: las
declara **medidas por P-3** y con plan B escrito (`HEADER_MATRIX.md` §6).

## §6 · CSP — BLOCKED, con dependencia nombrada

`Content-Security-Policy` no forma parte de las 7 familias y **no** se activa. Dependencia concreta:

```
BLOQUEADOR CSP-01 = TanStack Start emite scripts inline en el HTML SSR
                    (bloque de streaming `data-tsr-stream-part` + `document.currentScript.remove()`)
                    sin nonce ni hash.
RESUME_WHEN       = exista (a) soporte de nonce en el head del framework, o
                    (b) decisión explícita del owner de aceptar `'unsafe-inline'` en script-src.
```

Mientras tanto: la política queda escrita y desactivada en `NITRO_CONFIG_CANDIDATE.ts`, y cualquier
intento de activarla sin probar en preview debe rechazarse. Una CSP mal puesta no da un error claro:
da una página que se ve y no funciona.

## §7 · Lo que este análisis **no** afirma

- No afirma que las cabeceras lleguen: eso lo dice P-3, y sólo sobre un deployment.
- No afirma que el sitio sea seguro por llevarlas: sin CSP, `X-Frame-Options` y `nosniff` cubren
  clickjacking y sniffing de MIME, nada más.
- No evalúa `X-XSS-Protection`: está obsoleto y se conserva **sólo** por paridad con V1. Retirarlo es
  una decisión de producto, no un efecto colateral de este gate.

```
SUPABASE_COMPATIBILITY  = SAFE
PHOTO_COMPATIBILITY     = SAFE (flujo) / REQUIRES_PREVIEW_PROOF (cabeceras de respuesta)
PRINCIPAL_COMPATIBILITY = SAFE
VERCEL_COMPATIBILITY    = REQUIRES_PREVIEW_PROOF (U-01, U-02)
CSP_STATUS              = BLOCKED (CSP-01: nonce en TanStack Start)
```
