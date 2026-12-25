# V2_P0_PHOTO_RUNTIME_CLIENT_SERVER_BOUNDARY_FIX_R1

**Rol:** AGENTE 2 MORADO — BACKEND / RUNTIME / SECURITY / INTEGRATION
**Fecha:** 2026-10-29
**Modo:** `BOUNDARY_FIX`. Cero Production, cero deploy, cero SQL, cero cambio de contrato.

---

## 0. Punto de partida real (leer antes que nada)

El bloqueador del enunciado se reprodujo a las **13:18–13:19** (tres veces, una por superficie). A las **13:23** el árbol ya contenía un arreglo parcial de la frontera —`src/shared/photo-endpoint-paths.ts` nuevo, `src/server/photo/path.ts` borrado, `src/v2/photo-ports.ts` reapuntado— que **no escribí yo** y que este gate **no da por bueno sin auditar**.

Lo que hace este gate, por tanto, es en este orden: **auditar el arreglo ajeno**, cerrar lo que faltaba, y **medir** que la propiedad se sostiene. Lo que cambió en este gate está marcado en §2 como `ESTE GATE`; lo que ya estaba, como `PREEXISTENTE`.

---

## 1. ROOT_CAUSE

**Una constante de rutas vivía en el lado del servidor y la consumía código que entra en el bundle del navegador.**

```
src/v2/photo-ports.ts     (cliente: lo compone src/v2/runtime.tsx)
  └─ import { PHOTO_ENDPOINT_PATHS } from '@/server/photo/path'
       └─ TanStack Start: "**/server/**" está denegado en el entorno `client`
```

Cadena exacta del error registrado por Vite:

```
[plugin:vite:import-analysis] [import-protection] Import denied in client environment
  Denied by file pattern: **/server/**
  Importer: src/v2/photo-ports.ts
  Import: "…/src/server/photo/path"
  Resolved: src/server/photo/path.ts
  Trace: src/router.tsx → routeTree.gen.ts → routes/index → runtime.tsx → photo-ports.ts
```

Por qué era grave y silencioso: **no rompía el SSR**. El servidor seguía devolviendo HTML correcto, así que la página «se veía»; lo que no ocurría era la **hidratación**. El único síntoma era un overlay de Vite encima del HTML. Por eso afectaba a `/`, `/entrar` y `/__review` a la vez.

**Por qué no se quita el guard:** `import-protection` es exactamente lo que impide que `service_role` acabe en el navegador. El arreglo correcto es mover la **constante** a territorio compartido, no desactivar la denuncia.

---

## 2. FILES_CHANGED

| Archivo | Origen | Qué |
|---|---|---|
| `src/shared/photo-endpoint-paths.ts` | **PREEXISTENTE** (auditado aquí) | Las dos rutas + `matchPhotoRoute`. Vive fuera de `src/server/` y no contiene secretos. |
| `src/v2/photo-ports.ts` | **PREEXISTENTE** (auditado aquí) | Importa de `@/shared/photo-endpoint-paths`. Ningún otro cambio. |
| `src/server/photo/path.ts` | **PREEXISTENTE** | Eliminado (la constante se mudó). |
| `src/server/photo/handler.ts` · `route.ts` · `src/server.ts` | **PREEXISTENTE** (auditados aquí) | Endpoint y montaje antes del SSR. |
| `src/test/revision6.test.tsx` | **ESTE GATE** | El guard deja de comparar una cadena y pasa a comprobar la **propiedad**: el argumento real de `gatePorts(...)` contiene el adaptador fail-closed y **toda** aplicación de foto, y no queda ninguna por fuera. |
| `src/test/client-server-boundary.test.ts` | **ESTE GATE** (nuevo) | Guard de regresión: ningún módulo del navegador importa `src/server/`, la clave de servicio no se nombra fuera del servidor, el adaptador cliente sólo habla de handle/versión/bytes, y las lecturas de foto nunca devuelven datos sin sesión. |
| `src/test/photo-ports.test.ts` | **ESTE GATE** (2 líneas) | `tsgo` estaba rojo: `const readOriginal = {…} as never` impedía `{ ...readOriginal }` (`TS2698`). Ahora es un objeto real con `range: null`. Sin tocar ninguna aserción. |
| `evidence/photo-runtime-boundary-r1/` | **ESTE GATE** (nuevo) | `surfaces.mjs` + `surfaces.json` + 3 capturas: overlay, hidratación, 5xx y errores de consola por superficie. |

**No se tocó:** `vite.config.ts`, el plugin de import-protection, `src/contracts/*`, `src/server/photo/handler.ts`, `runtime.tsx` ni el manifiesto.

---

## 3. CLIENT_SAFE_PATH

Lo que el navegador compila y lo que puede saber:

```
runtime.tsx  ── gatePorts( attachPhotoRuntimePorts( createUnavailablePorts(), { accessToken } ) )
                 ▲                    ▲
                 │ gate de capacidad  │ adaptador de bytes
                 └──── src/v2/availability.ts
src/v2/photo-ports.ts
  · habla con  GET /api/photo/blur?h=<handle>&v=<versión>
               GET /api/photo/original?h=<handle>&v=<versión>   (+ header range)
  · manda      authorization: Bearer <token de sesión>   — nunca apikey, nunca service_role
  · recibe     Blob (bytes) o un Failure { code, message, retryable }
  · conoce     handle opaco `pv:<uuid>`, versión, código de error
  · NO conoce  bucket · ruta de objeto · URL firmada · identidad de terceros · clave
src/shared/photo-endpoint-paths.ts
  · dos cadenas y un matcher. Sin secretos, sin lógica.
```

La composición sigue siendo **fail-closed por defecto**: `createUnavailablePorts()` es la base, el adaptador de foto se aplica **por debajo** de `gatePorts`, y con el manifiesto actual (0/102 disponibles) ninguna de las dos lecturas llega a la red.

Detalle que se documenta porque parece un hueco y no lo es: `setPhotoRuntimeAccessToken` **no tiene llamadores**. Mientras no exista el adaptador de `auth.getState`, el token es `null` y las dos operaciones responden `AUTH_REQUIRED` **antes** de cualquier `fetch`. Es el estado correcto: fail-closed, no una identidad inventada.

---

## 4. SERVER_ONLY_PATH

```
src/server.ts
  └─ maybeHandlePhotoRequest(request, env)        // sólo /api/photo/{blur,original}
       └─ src/server/photo/route.ts               // único punto que lee la clave
            · VITE_SUPABASE_URL / SUPABASE_URL
            · VITE_SUPABASE_ANON_KEY / SUPABASE_ANON_KEY
            · SUPABASE_SERVICE_ROLE_KEY           ← SECRETO DE SERVIDOR
            · isValidServiceRoleKey(): exige role=service_role y ref del mismo proyecto
            · sin clave válida → 503 BACKEND_NOT_READY (no degrada a `anon`)
            └─ createPhotoEndpoint()  = src/server/photo/handler.ts
                 · identidad → handle → fila → [blur: estado+elegibilidad | original: self | authorize]
                 · firma con TTL 30 s, lee bytes, y **nunca** reenvía la URL firmada
```

---

## 5. SECURITY_ASSERTIONS

| Regla | Dónde se cumple | Estado |
|---|---|---|
| actor derivado del bearer | `handler.ts:91` + `actorFromBearer` `:224-233` (`/auth/v1/user`) | **PASS** |
| `viewer_profile_id` nunca confiado desde el cliente | `handler.ts:123-125,209` — se pasa el `uid` del token; el cliente sólo envía `h` y `v` | **PASS** |
| blur exige elegibilidad | `handler.ts:108` → `is_eligible` con el `uid` del token; sin respuesta, `false` | **PASS** |
| original ajeno exige autorización por request | `handler.ts:123` → `photo_authorize_original(v, uid)` en **cada** lectura | **PASS** |
| self original permitido sin reveal (`D-PHOTO-SELF-01`) | `handler.ts:113` | **PASS** |
| revoke / block / replacement invalidan | `mapDomainError` `:241-249`: todo `NOT_AUTHORIZED` colapsa a `FORBIDDEN` 403, sin distinguir el motivo | **PASS** |
| versión `retired` no sirve | `handler.ts:106` (blur) y `:114` (self) exigen `state === 'ready'` | **PASS** |
| `service_role` sólo server-side | `route.ts:79-82`; 0 menciones fuera de `src/server/`; **0 apariciones en el bundle cliente construido** (§6) | **PASS** |
| la URL firmada no sale del servidor | `handler.ts:136-171`: se firma y se consume arriba; al cliente sólo llega el `Blob` | **PASS** |
| errores sin fuga de motivo | un objeto ausente y un bucket mal configurado responden igual (`NOT_FOUND`) | **PASS** |

---

## 6. TEST_RESULTS

| Comprobación | Resultado |
|---|---|
| `tsgo --noEmit` | **limpio** (exit 0) — antes del fix de 2 líneas había **2 errores** `TS2698` en `photo-ports.test.ts` |
| `revision6` + `photo-endpoint` + `photo-ports` + `client-server-boundary` | **PASS** |
| **Suite completa** | **53 archivos · 620 tests · 0 FAIL** (requisito: ≥604/604) |
| `vite build` | **éxito** en 8,55 s (guardas de release intactas) |
| Cliente construido: `SERVICE_ROLE` / `service_role` | **0 archivos** |
| Cliente construido: `photo_authorize_original` · `profile_photo_versions` · `photo_reveal_events` · `is_eligible` · `storage/v1/object/sign` · `signedURL` | **0 archivos** cada uno |
| Cliente construido: rutas conocidas | sólo `/api/photo/blur` y `/api/photo/original` |
| Salida completa: `fonts.googleapis` / `fonts.gstatic` | **0 archivos** |

> El build se ejecutó **en local** para escanear el bundle; no se desplegó nada.

---

## 7. DEV_SERVER_RESULT

Chrome headless por CDP contra el dev server real en `127.0.0.1:4390`, 390×844, esperando hidratación:

| Superficie | overlay | hidratado | texto | respuestas 5xx | errores de consola |
|---|---|---|---|---|---|
| `/` | **NO** | **sí** | 807 | ninguna | ninguno |
| `/entrar` | **NO** | **sí** | 250 | ninguna | ninguno |
| `/__review?embed=1&path=/perfil` | **NO** | **sí** | 1480 | ninguna | un aviso de hidratación por `<a>` anidado (ver §8) |

Evidencia: `evidence/photo-runtime-boundary-r1/surfaces.mjs`, `surfaces.json`, `s-portada.png`, `s-entrar.png`, `s-harness.png`.

---

## 8. Observación fuera de alcance (no se toca)

`/__review` emite un aviso de React: *«`<a>` cannot be a descendant of `<a>`»* al pintar `/perfil`. Es marcado anidado en la superficie de perfil, **no** tiene relación con la frontera cliente/servidor ni con el runtime de foto, y no se corrige aquí: cambiar jerarquías de enlace en `/perfil` es trabajo de la superficie, no de este gate. Queda anotado para que no se pierda.

---

## 9. VEREDICTO

```
VITE_IMPORT_PROTECTION_ERROR      = 0
DEV_SERVER_HYDRATES               = YES
SERVICE_ROLE_BROWSER_EXPOSURE     = NO
PHOTO_PORTS_CLIENT_SERVER_BOUNDARY= PASS
REVISION6_GUARD                   = PASS
SUITE_FULL                        = 620/620 · 0 FAIL
```

**`V2_P0_PHOTO_RUNTIME_CLIENT_SERVER_BOUNDARY_FIXED`**

**STOP.** No Production. No deploy. Sin SQL.
