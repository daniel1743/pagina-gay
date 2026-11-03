# V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_IMPLEMENTATION_QA_R1

**Rol:** AGENTE 2 MORADO — BACKEND / SUPABASE / RUNTIME / SECURITY / QA
**Fecha:** 2026-10-29
**Base:** `V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_INTEGRATION_PREFLIGHT_R1` (veredicto `INTEGRATION_BLOCKED`) + `V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1` (dominio certificado 53/53).
**Decisión del owner aplicada:** `D-PHOTO-SELF-01 = OWNER_APPROVED` — el dueño de una foto abre su propio original **sin reveal**, siempre por endpoint server-side autenticado.
**Entorno medido:** QA `lbabocnkvdxjuddbaarn`. Producción `uvggszuvxdrdbaaedqyr`: **no tocada**.

```
PRODUCTION_CHANGED        = NO
DEPLOY                    = NO
OPIN / ESENCIAS           = NO TOCADOS
```

---

## 0. Veredicto y flags

| Flag | Valor | Evidencia |
|---|---|---|
| `BLUR_RUNTIME_PATH` | **CERTIFIED** | T1 (200 · 512 B), C6 (composición real), 19+10 unitarios |
| `ORIGINAL_RUNTIME_PATH` | **CERTIFIED** | T4 (200 · 2048 B), T3/T5/T6/T7/T8/T12 (denegaciones) |
| `SELF_ORIGINAL_PATH` | **CERTIFIED** (`D-PHOTO-SELF-01`) | T9 (200 · 2048 B · 0 grants · 1 evento de auditoría) |
| `SERVICE_ROLE_BROWSER_EXPOSURE` | **NO** | `bundle_scan`: 0/7 patrones en `.output/public`, build exit 0 |
| `REVOKE_PROPAGATION` | **CERTIFIED** | T5: 200 → revoke → 403 en la petición siguiente |
| `BLOCK_PROPAGATION` | **CERTIFIED** | T6: 200 → `safety_block` → 403; T7: `safety_unblock` → sigue 403 |
| `PHOTO_REPLACEMENT_PROPAGATION` | **CERTIFIED** | T8: concesión viva 200 → reemplazo → 403 + `invalidated:photo_replaced`; versión nueva no hereda |

**Veredicto: `V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_QA_CERTIFIED`**

Certifica **el runtime** (servidor + adaptador cliente) contra QA con el código real que se va a montar. **No** certifica activación de producto: `capabilities.json` sigue marcando las dos operaciones `NOT_IMPLEMENTED_YET`, así que la UI continúa fail-closed (§11).

---

## 1. Alcance y límites

Lo que se hizo:

- Se implementó el endpoint server-side de las dos lecturas de bytes y su adaptador cliente, en el frontend canónico `v2-integration/approved`.
- Se probó contra **QA**, importando el **handler real desde disco** (Node 24 type-stripping), no una copia: `F1_live.mjs` ejecuta `createPhotoEndpoint()` del fichero que va a producción.
- Se probó también la **composición real que monta `src/server.ts`** (`maybeHandlePhotoRequest`), incluida la lectura de secretos del host y la clasificación de la clave (`F3_composition.mjs`).
- Se construyó el bundle y se escaneó el cliente (`F4_scan.mjs`).

Lo que **no** se hizo, por instrucción explícita:

- Ninguna mutación en Producción, ningún deploy, ninguna migración.
- No se tocó OPIN ni Esencias.
- No se activó ninguna capacidad en `capabilities.json` (ver §11).
- No se modificó ningún componente de UI (ver §11, handoff con el diff exacto).

---

## 2. Qué se implementó (ficheros)

### Nuevos

| Fichero | Qué es |
|---|---|
| `src/shared/photo-endpoint-paths.ts` | Las dos rutas (`/api/photo/blur`, `/api/photo/original`) y el matcher. **Fuera de `src/server/`** a propósito: TanStack Start deniega a propósito cualquier import `**/server/**` desde el entorno cliente, y el adaptador necesita estas dos cadenas. No contiene secretos ni lógica. |
| `src/server/photo/handler.ts` | El endpoint. Importa **sólo** el matcher: no conoce el host, no lee entorno, no lanza. Función exportada: `createPhotoEndpoint(deps)`. |
| `src/server/photo/route.ts` | Composición y montaje: lee el entorno del host (`env` de Nitro/Cloudflare) y cae a `process.env`; valida que la clave sea **`service_role` del mismo proyecto**; cualquier fallo devuelve `503` fail-closed. |
| `src/v2/photo-ports.ts` | Adaptador cliente de `photo.readBlurred` / `photo.readOriginal`. Todo lo demás lo delega al adaptador base. |
| `src/test/photo-endpoint.test.ts` | 19 unitarios del endpoint (orden de etapas, no-firma, Range, self, auditoría, composición). |
| `src/test/photo-ports.test.ts` | 10 unitarios del adaptador (sin sesión, bearer, Range sólo en original, mapeo de códigos, cuerpo vacío, red caída, aborto). |

### Modificados

| Fichero | Cambio |
|---|---|
| `src/server.ts` | Importa `maybeHandlePhotoRequest` y lo ejecuta **después** del asistente y **antes** del SSR, sólo para sus dos rutas exactas (3 líneas). |
| `src/v2/runtime.tsx` | La composición de producción pasa de `gatePorts(createUnavailablePorts())` a `gatePorts(attachPhotoRuntimePorts(createUnavailablePorts(), …))`: el adaptador base sigue siendo el fail-closed y sigue **por debajo** del gate de capacidad. |
| `src/test/revision6.test.tsx` | **Una aserción actualizada** (declarado en §10). El guard exigía literalmente `gatePorts(createUnavailablePorts())`; ahora exige que el adaptador base siga siendo `createUnavailablePorts()` **dentro** de `gatePorts(...)`, y añade prohibición explícita de `createSdkPorts|createFixturePorts|createSupabasePorts`. La intención (nada de SDK ni fixtures en producción) no se relaja. |

### Sin rastro

`src/server/photo/path.ts` existió durante el gate y se **movió** a `src/shared/photo-endpoint-paths.ts` tras el defecto de build de §10. No queda ningún fichero huérfano.

---

## 3. Superficie del endpoint

```
GET|HEAD /api/photo/blur?h=pv:<uuid>&v=<uuid>
GET|HEAD /api/photo/original?h=pv:<uuid>&v=<uuid>
```

| Aspecto | Decisión |
|---|---|
| Identidad | **Sólo** `Authorization: Bearer <token>`, resuelto contra `/auth/v1/user`. Ningún id llega por query ni por body. |
| Handle | `pv:<uuid>` con regex estricta; `v` debe ser **el mismo** uuid o `400`. |
| Filas | Las lee el servidor con `service_role`. El cliente nunca ve bucket, ruta ni `signedURL`. |
| Firma | `/storage/v1/object/sign/...` con **TTL 30 s**, se consume en la misma petición y no se devuelve. |
| Respuesta | Bytes con `content-type` de lista blanca (jpeg/png/webp, si no `application/octet-stream`), `cache-control: private, no-store`, `x-content-type-options: nosniff`, `cross-origin-resource-policy: same-origin`, y `content-range`/`accept-ranges`/`content-length` reenviados. |
| Range | Reenviado al Storage; la respuesta reenvía el `206` y el `content-range`. |
| Errores | `Failure` del contrato: `AUTH_REQUIRED` 401 · `INVALID_INPUT` 400 · `NOT_FOUND` 404 · `FORBIDDEN` 403 · `ONBOARDING_REQUIRED` 403 · `BACKEND_NOT_READY` 503. Cuerpo siempre JSON, `cache-control: no-store`. |
| Métodos | Sólo `GET`/`HEAD`; el resto `405` **sin ejecutar ninguna llamada**. |

### Orden de etapas (medido, no dibujado)

```
método → configuración → bearer → handle+v → fila → {
  blur:     state==='ready' && blurred_path  → is_eligible(actor)  → firmar → bytes
  original: uid === profile_id → state==='ready' → evento auditoría → firmar → bytes
            si no            → photo_authorize_original(version, uid) → firmar → bytes
}
```

Un `photo_authorize_original` desconocido (`P0001` no mapeado) → `503 BACKEND_NOT_READY`, nunca 200 vacío. La auditoría del original propio es **pre-condición de entrega**: si el evento no se escribe, no hay bytes.

---

## 4. Las 13 reglas de seguridad, una por una

| # | Regla | Cómo se cumple | Prueba |
|---|---|---|---|
| 1 | identidad siempre del bearer | `actorFromBearer`; `p_viewer_profile_id` sale de ahí | T10; unitario «autoriza con el uid del token» |
| 2 | nunca aceptar `viewer_profile_id` del browser | el handler no lee query para autorizar | T10 con `viewer=`, `viewer_profile_id=`, `profile_id=`, `uid=` → 403 |
| 3 | cada original ajeno ejecuta `photo_authorize_original` | única rama posible para `uid !== profile_id` | T3/T4/T5/T6/T7/T8 |
| 4 | self-photo: `bearer.uid == owner` → permitido sin reveal | rama 4, antes de cualquier RPC de reveal | T9 (0 grants en la versión) |
| 5 | blur requiere elegibilidad antes de firmar | `is_eligible(actor)` antes de `serve()` | T2 (403 `ONBOARDING_REQUIRED`, sin firma) |
| 6 | versión `ready` obligatoria | `state !== 'ready'` → 404 | T12 |
| 7 | versión retirada no se sirve | igual, para blur, self y ajeno | T12 (404 · 404) |
| 8 | sin `signedURL` al browser | la URL firmada se consume en servidor | T1/T4/T9 `leak=false`; C8 |
| 9 | sin bucket/path al browser | igual | `leak=false` en todas las respuestas 2xx |
| 10 | `service_role` sólo server-side | `route.ts` único lector; manifiesto `allowedInClient:false` | bundle scan §9 |
| 11 | TTL corto | `expiresIn: 30` | unitario (`{expiresIn:30}`) + TTL exportado |
| 12 | Range soportado | reenvío de cabecera + 206 | T13 (206 · 100 B) |
| 13 | errores fail-closed | sin clave/clave ajena/clave anon → 503; excepción → 503 | C5; unitario de composición |

### Contrato de self (D-PHOTO-SELF-01), literal

> `SELF_ORIGINAL_ACCESS`: si `bearer.uid == photo.profile_id` **y** `photo.state == 'ready'` → se sirve el original server-side **sin** solicitud ni concesión de reveal.

Cumple las cinco condiciones del owner:

- **auditado** — se inserta un `photo_reveal_events(actor_profile_id, action='read_original', request_id=NULL)` antes de entregar (T9 lo verifica: `audit=1`). Si la inserción falla, no hay bytes.
- **sin URL firmada expuesta** — T9 `leak=false`.
- **sin bucket/path expuesto** — T9 `leak=false`.
- **sin bypass por uid del cliente** — T10: un tercero con `viewer=<id del dueño>` en la query sigue recibiendo 403.
- **sin reveal** — T9 mide `grants=0` sobre esa versión en ese instante.

---

## 5. Los 15 tests obligatorios (QA real)

Ejecutados por `F1_live.mjs` — endpoint real, tokens reales, objetos reales en el bucket privado, **15/15 PASS**. Última ejecución sobre el código final.

| # | Test | Esperado | Observado | |
|---|---|---|---|---|
| 1 | blur elegible → 200 bytes | 200 · 512 B | 200 · 512 B · `leak=false` | PASS |
| 2 | blur NO elegible → denegado | 403 `ONBOARDING_REQUIRED` | 403 `ONBOARDING_REQUIRED` | PASS |
| 3 | original sin concesión → denegado | 403 `FORBIDDEN` | 403 `FORBIDDEN` | PASS |
| 4 | original con concesión → 200 | 200 · 2048 B | 200 · 2048 B · `leak=false` | PASS |
| 5 | revoke → siguiente petición denegada | 200 → 403 | 200 → 403 | PASS |
| 6 | block → denegado | 200 → 403 | 200 → 403 | PASS |
| 7 | unblock no resucita | 403 | 403 | PASS |
| 8 | replacement: vieja corta · nueva no hereda | 200 → 403 · 403 · `photo_replaced` | 200 → 403 · 403 · `invalidated:photo_replaced` | PASS |
| 9 | self original → 200 sin reveal | 200 · 2048 B · 0 grants | 200 · 2048 B · grants=0 · audit=1 | PASS |
| 10 | otro usuario con uid manipulado → denegado | 403 | 403 | PASS |
| 11 | handle malformado → denegado | 400 | 400 `INVALID_INPUT` (+ versión incoherente → 400) | PASS |
| 12 | versión retirada → denegada | 404 | 404 (blur) · 404 (self) · `state=retired` | PASS |
| 13 | Range | 206 · 100 B | 206 · 100 B · `content-range` | PASS |
| 14 | `service_role` ausente del bundle | 0 coincidencias | 0/7 patrones (§9) | PASS |
| 15 | regresión requests/chat/notifications | conteos = línea base | 36/6/11/23/36 idénticos (§9) | PASS |

**Preparación del objeto real.** Para que los tests 4, 9 y 13 midieran **bytes** y no sólo autorización, cada ejecución crea una versión **por el ciclo de vida real** (`photo_begin_upload` → `PUT` de 2048 B al bucket privado → `photo_activate` → `photo_set_derivative`). El blur servido es el objeto real ya existente en QA, reutilizado como derivado. Esto es necesario porque la ruta del original de v1 no se puede reutilizar (índice único incondicional sobre `(original_bucket, original_path)`) y porque la versión v1 está retirada.

---

## 6. Composición y montaje real (`F3_composition.mjs`) — 8/8 PASS

Mide `maybeHandlePhotoRequest`, que es exactamente lo que llama `src/server.ts`.

| # | Test | Observado |
|---|---|---|
| C1 | la clave `service_role` real del proyecto QA pasa la clasificación | `true` |
| C2 | la clave **anon** no se acepta como `service_role` | `false` |
| C3 | una `service_role` de **otro** proyecto no se acepta | `false` |
| C4 | ruta ajena (`/salas`) → `null` (sigue al SSR) | `null` |
| C5 | sin clave / con anon → fail-closed | `503 · 503` |
| C6 | composición completa sirve el blur | `200 · 512 B` |
| C7 | sin bearer en la composición real | `401` |
| C8 | la respuesta no contiene la clave ni rutas ni `signed` | OK (285 B de cabeceras) |

---

## 7. Regresión (test 15)

`F2_counts.mjs`, conteos exactos con `count=exact`:

| Tabla | Línea base | Ahora | |
|---|---|---|---|
| `private_requests` | 36 | 36 | = |
| `conversations` | 6 | 6 | = |
| `private_messages` | 11 | 11 | = |
| `notifications` | 23 | 23 | = |
| `profiles` | 36 | 36 | = |

Estado del fixture tras 3 ejecuciones: `ready=1`, `retired=31`, `failed=3`, y **un solo `ready`** (el índice parcial `photo_photo_one_ready` sigue siendo el invariante del dominio).

---

## 8. Pruebas automáticas del repositorio

```
vitest run           → 52 ficheros · 614 tests PASS
photo-endpoint.test  → 19/19
photo-ports.test     → 10/10
tsgo --noEmit        → limpio
vite build           → BUILD_EXIT=0 (cliente 11.19 s · servidor 7.21 s · nitro 5.31 s)
```

---

## 9. Bundle: `SERVICE_ROLE_BROWSER_EXPOSURE = NO`

Escaneo de `.output/public` (todo lo que se sirve al navegador) tras un build **limpio con el código final**:

| Patrón | `.output/public` | `.output/server` |
|---|---|---|
| `service_role` | **0** | 1 (legítimo) |
| `SUPABASE_SERVICE_ROLE_KEY` | **0** | 1 |
| `serviceRoleKey` | **0** | 1 |
| `profile-original` | **0** | — |
| `profile-blurred` | **0** | — |
| `signedURL` | **0** | — |
| literales JWT (`eyJhbGciOi…`) | **0** | — |
| `/api/photo/` | 1 (esperado: el adaptador conoce sus dos rutas) | — |

Barrido estático de `src`: la cadena `service_role` sólo aparece en `src/server/photo/*`, en el manifiesto (que la declara `server-secret-store` / `allowedInClient:false`) y en un test. El único import de código de servidor desde el cliente es `src/shared/photo-endpoint-paths.ts` (constantes puras), y `src/server.ts` que nunca se compila al cliente.

---

## 10. Defecto encontrado y corregido (build)

El primer build **falló**, y es el hallazgo más importante de este gate:

```
[import-protection] Import denied in client environment
  Denied by file pattern: **/server/**
  Importer: src/v2/photo-ports.ts
  Import: "src/server/photo/path"
```

El adaptador cliente importaba las rutas desde `src/server/photo/path.ts`. TanStack Start deniega en el entorno cliente **cualquier** import bajo `**/server/**`, así que la composición tal como estaba **no habría construido**: el deploy habría fallado, no en runtime, en build.

**Corrección:** las constantes se movieron a `src/shared/photo-endpoint-paths.ts`; el handler las importa de forma relativa (`../../shared/photo-endpoint-paths.ts`) para seguir siendo cargable por Node sin resolver alias, y el adaptador por alias `@/shared/...`. Reconstruido: **exit 0**.

**Lección para el manifiesto de arquitectura:** ningún módulo bajo `src/v2/` puede importar de `src/server/`, ni siquiera constantes. Lo compartido va a `src/shared/`.

---

## 11. Handoffs pendientes (NO ejecutados, por disciplina de ownership)

### 11.1 Activación de las dos operaciones — `capabilities.json` (ingeniería)

Las dos operaciones siguen `NOT_IMPLEMENTED_YET` / `available:false`. Consecuencia buscada: la UI no llama al endpoint todavía (`gatePorts` corta antes). Para activarlas hace falta que ingeniería mueva:

- `photo.readBlurred` → evidencia = §5 T1/T2 + §6 C6 + §9
- `photo.readOriginal` → evidencia = §5 T3–T13 + §6 C6

No se tocó el manifiesto: `AGENTS.md` lo declara propiedad de ingeniería.

### 11.2 Original propio en la UI — `src/components/v2/PhotoPresentation.tsx` (frontend)

El dominio presenta la foto del dueño como `canOpenOriginal:true, revealState:'none'`, pero `PhotoControls` exige `revealState === 'granted'` en tres sitios (líneas 40, 52 y 55). Resultado: el servidor ya sirve el original propio (T9), pero **el dueño no puede abrirlo desde la UI**. Diff mínimo propuesto, en una sola línea y sin tocar el resto:

```diff
-  const canOpen = useCapability('photo.readOriginal', photo.kind === 'blurred' && photo.canOpenOriginal && photo.revealState === 'granted').allowed;
+  const selfOwned = photo.revealState === 'none';
+  const canOpen = useCapability('photo.readOriginal', photo.kind === 'blurred' && photo.canOpenOriginal && (photo.revealState === 'granted' || selfOwned)).allowed;
```

…más las dos condiciones de render (52 y 55 pass de `photo.revealState === 'granted'` a `(photo.revealState === 'granted' || selfOwned)`). No se aplicó: es superficie de frontend y tiene su propio gate.

### 11.3 Secreto en el host

El endpoint responde `503` si el host no expone `SUPABASE_SERVICE_ROLE_KEY` (verificado, C5). Configurarlo es parte del deploy, que este gate no hace.

### 11.4 Generación del derivado

`photo_set_derivative` lo invoca hoy el arnés como `service_role`. El worker real de procesado (quien produce el blur) **no existe** y queda fuera de este gate.

---

## 12. Limitaciones honestas

1. **Todo es QA.** Producción no tiene el dominio de foto/reveal (`photo_reveal_requests`/`photo_reveal_events` ausentes) ni la clave configurada: allí el endpoint devolvería 503 y nada más.
2. **Los bytes entregados no se recuperan.** Un original abierto antes de un revoke/block permanece en la caché del cliente. La propagación corta la *siguiente* petición; no reescribe el pasado. Es una propiedad del medio, no un defecto del código, y sigue igual que en el gate E.
3. **TTL 30 s, sin CDN.** El endpoint no usa caché compartida (`private, no-store`); el coste por lectura es firma + proxy.
4. **La auditoría del self escribe un evento con `request_id = NULL`.** El esquema lo permite (`request_id` nullable) y es la única forma de auditar una apertura sin reveal. Si el fetch de bytes fallara *después* de escribir el evento, habría un evento sin entrega: se sobra-registra, nunca se infra-registra.
5. **`expired` no tiene productor.** El estado existe en el CHECK pero ninguna función lo emite; no se inventó.
6. **El blur se firma sin comprobar que el objeto sea el derivado de *esa* versión** más allá de la columna `blurred_path` de la fila, que es autoridad del dominio. Un `blurred_path` corrupto en la fila serviría otro objeto; el dominio no lo permite hoy (`photo_set_derivative` es la única puerta y sólo service_role la abre).

---

## 13. Inventario de fixtures QA creados (y no borrados)

Proyecto `lbabocnkvdxjuddbaarn`, identidades de prueba `qabx-owner-20261029@example.invalid` (`f4375d1c…`) y `qabx-viewer-20261029@example.invalid` (`26f2d6c2…`).

| Qué | Cuánto |
|---|---|
| Objetos en `profile-original` bajo el owner | 9 en total: 1 preexistente (`0aa23c32…`) + **8 creados por este gate**, 2048 B cada uno (16.384 B) |
| Versiones del owner | 35 (`ready=1`, `retired=31`, `failed=3`) |
| `profile_photo_versions` (tabla) | 66 filas |
| `photo_reveal_requests` | 28 filas (concesiones, rechazos, revokes, invalidaciones de las mediciones) |
| `photo_reveal_events` | 125 filas |
| Mutaciones reversibles | `onboarding_completions` del viewer: quitada y **repuesta** (T2); tras restaurar, `is_eligible = true` |
| Borrados | **ninguno** |

Las identidades ya existían de gates anteriores (marcadas `qa_fixture: true` en `user_metadata`); este gate no creó usuarios.

---

## 14. Evidencia preservada

`v2-integration/preserved/p0-photo-runtime-implementation-qa-r1-20261029/`

| Fichero | Contenido |
|---|---|
| `F1_live.mjs` / `endpoint_live_latest.json` | Los 15 tests contra el handler real (incluye el `raw` de cada RPC y cada respuesta) |
| `F2_counts.mjs` / `regression_latest.json` | Conteos de regresión |
| `F3_composition.mjs` / `composition_latest.json` | La composición de `src/server.ts` |
| `F4_scan.mjs` / `bundle_scan_latest.json` | Escaneo del bundle |
| `F5_redact_check.mjs` | Verificación de que la evidencia no contiene clave, token ni URL firmada |
| `F6_fixtures_inventory.mjs` / `fixtures_inventory_latest.json` | Inventario de fixtures |
| `build_f1c.log` | Build limpio con el código final |

Verificación de redacción: `REDACTED OK` (0 clave de servicio, 0 URL firmada, 0 JWT en los cuatro artefactos de evidencia).

### SHA-256

```
5dad14a2038f1042a6a408d4d9d6a54909e79abe096ec46fd918b90b600ab4d7  F1_live.mjs
bdafad0b6ba67065236a45f53ffcd1baddd49bcad185e4d75ea5e8d72e084397  endpoint_live_latest.json
c3a9b219d1668c7ceb3e5d4956396b696b0019cdc71b22220636caffe11a78c7  F2_counts.mjs
3e46966ab6ec1fcdfb7c3e3170d84f1701431e5fa8b62f8d8bb0a2649a765199  regression_latest.json
92ebcb879f9842974117eaac793abd2cae3585542bc5845ff401fec2e725ef59  F3_composition.mjs
0d2d933ee41907340df06f9f4a009c497aec399594bb1dcba82b580c69a81c54  composition_latest.json
7f030e412a68eea4f1a48a74806b82417d587152934c0e5142d6984d4b3336e1  F4_scan.mjs
8eccfb8a526e485e242084166355347eae8400ab7f750f9a33eb04dce17ffeb3  bundle_scan_latest.json
41fac2f2fde9782096c6ba00a3dd9e33013492f017d79c07db569cbaa6eee6a2  F5_redact_check.mjs
00ac0a5c0285a62d18faee6d4c831512a451b240d769c6f577a8f7329f5d734c  F6_fixtures_inventory.mjs
9d3120b863049a8a27ac23db130e2a167da09e53b345827cd6bb7f13d6d726ff  fixtures_inventory_latest.json
824a973bc29d1ee51266d9cec7346cfb438344826015348c9af308e923ec816d  build_f1c.log
```

---

## 15. Firma

```
Gate:                     V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_IMPLEMENTATION_QA_R1
Entorno:                  QA lbabocnkvdxjuddbaarn
Handler medido:           v2-integration/approved/src/server/photo/handler.ts (real, importado de disco)
BLUR_RUNTIME_PATH:                    CERTIFIED
ORIGINAL_RUNTIME_PATH:                CERTIFIED
SELF_ORIGINAL_PATH:                   CERTIFIED   (D-PHOTO-SELF-01)
SERVICE_ROLE_BROWSER_EXPOSURE:        NO
REVOKE_PROPAGATION:                   CERTIFIED
BLOCK_PROPAGATION:                    CERTIFIED
PHOTO_REPLACEMENT_PROPAGATION:        CERTIFIED
Tests obligatorios:       15/15 PASS
Composición y montaje:     8/8 PASS
Suite del repositorio:    614/614 PASS
Build:                    exit 0
PRODUCTION_CHANGED:       NO
DEPLOY:                   NO
Veredicto:                V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_QA_CERTIFIED
```
