# V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_INTEGRATION_PREFLIGHT_R1

**GATE:** `V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_INTEGRATION_PREFLIGHT_R1`
**ROL:** Agente 2 Morado — Backend / Supabase / Integración runtime
**ESTADO ACEPTADO:** `V2_P0_PHOTO_PRIVACY_REVEAL_QA_CERTIFIED` (53/53 PASS)
**QA:** `lbabocnkvdxjuddbaarn` · **PRODUCTION:** `uvggszuvxdrdbaaedqyr` — **sin tocar**
**FECHA:** 2026-10-29 · medición 16:02Z–16:06Z (E1) y 16:07Z (E2)
**FRONTEND CANÓNICO AUDITADO:** `v2-integration/approved` (contrato `2.0.0-design.2`)

---

## 0. Veredicto

```
V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_INTEGRATION_BLOCKED
```

```
BLUR_RUNTIME_PATH                = MISSING
ORIGINAL_RUNTIME_PATH            = MISSING
SERVICE_ROLE_BROWSER_EXPOSURE    = NO
REVOKE_PROPAGATION               = CERTIFIED
BLOCK_PROPAGATION                = CERTIFIED
PHOTO_REPLACEMENT_PROPAGATION    = CERTIFIED
PRODUCTION_CHANGED               = NO
DEPLOY                           = NO
```

El hallazgo del owner queda **confirmado y reconciliado**: el camino real necesita
una capa de servidor, **esa capa no existe**, y por tanto el frontend V2 **no
puede pintar hoy ni una sola foto desenfocada**. Lo que sí queda certificado es
todo lo demás: el algoritmo exacto que esa capa debe ejecutar, medido contra QA
paso por paso con las APIs que ya existen (21 comprobaciones, 21 PASS), y la
propagación de revocación, bloqueo y reemplazo **en el punto donde se decide**
—la autorización—, no en el bucket.

La diferencia entre `MISSING` y `CERTIFIED` aquí no es de confianza en el
dominio: es que **falta código**. Nada más.

---

## 1. Qué existe hoy (auditoría)

### 1.1 Contrato del cliente — completo y correcto

| Pieza | Ubicación | Estado |
|---|---|---|
| `photo.readBlurred` | `src/contracts/ports.ts:84` | declarada: `{presentationHandle, photoVersion} → Blob` |
| `photo.readOriginal` | `src/contracts/ports.ts:90` | declarada: `{…, range: string \| null} → Blob` |
| Composición de producción | `src/v2/runtime.tsx:18` | `gatePorts(createUnavailablePorts())` |
| Adaptador de producción | `src/contracts/runtime.ts:97-106` | siempre `BACKEND_NOT_READY`; «no SDK, no network, no fixtures» |
| Gate de capacidad | `src/v2/availability.ts` | envuelve **cada** operación; fail-closed por operación |
| `capabilities.json` | 102 entradas | las **13** operaciones `photo.*` están `NOT_IMPLEMENTED_YET`, `available:false` |
| Consumo del blur | `PhotoPresentation.tsx:22` | `useOp('photo.readBlurred', …)` |
| Consumo del original | `PhotoPresentation.tsx:59` | `useOp('photo.readOriginal', …)`, sólo dentro del `Modal` |
| Gestión del blob | `PhotoPresentation.tsx:26-35` | `createObjectURL` / `revokeObjectURL` por identidad `${scope}:${photoVersion}:${handle}` |
| Streams | `src/v2/streams.ts:10-18` | `photo.*` **nunca** abre el stream `reveal` |

### 1.2 Lo que no existe

- **Ningún adaptador** que implemente `Ports.invoke` contra un backend real. En
  `src` sólo hay fixtures (`src/qa/fixtures.ts`, `src/review/fixtures.ts`) y el
  overlay de QA visual, y todos son DEV-only.
- **Ningún endpoint** `/api/photo/*`. El único precedente de endpoint de servidor
  es `src/server/assistant/` montado en `src/server.ts:116` — y no toca ningún
  secreto.
- **Ninguna RPC de firma** en el artefacto SQL (`photo_blurred_url`,
  `photo_presentation_url`, `photo_sign_blurred` → ausentes). La entrega del blur
  **tiene** que pasar por un servidor.
- **Ningún punto** del servidor que lea `process.env` ni el argumento `env` del
  entry: no hay hoy una ruta de secretos en la que meter `service_role`.

Conclusión de la auditoría: **el contrato del cliente es más maduro que el
backend que lo sirve**. El bloqueo es de implementación, no de diseño.

---

## 2. `SERVICE_ROLE_BROWSER_EXPOSURE = NO` (medido, no supuesto)

| Comprobación | Resultado |
|---|---|
| `grep -r "service_role" src/ public/ .output/` | **0** coincidencias |
| Literales JWT (`eyJ…`) en `src/`, `public/`, `.output/` | **0** |
| `SUPABASE_SERVICE_ROLE_KEY` en todo el repo (sin `node_modules`) | **1** coincidencia: `src/contracts/environment-manifest.json:20`, declarada `server-secret-store` + `allowedInClient:false` |
| Ficheros `.env` versionados en `approved/` | **0** (`git ls-files | grep .env` → vacío) |
| `privilegedKeysAllowedInClient` | `false` |
| Validador de entorno | `validatePublicEnvironment` rechaza cualquier JWT cuyo `role !== 'anon'` (`src/contracts/runtime.ts:109-119`) |

El manifiesto de entorno ya declara la intención correcta. Lo que falta es el
consumidor: nadie lee esa clave todavía, y por eso tampoco hay fuga.

**Advertencia de despliegue:** `vite.config.ts` fija Nitro con target por defecto
**Cloudflare**, donde `process.env` no existe. El secreto debe llegar por el
argumento `env` del `fetch(request, env, ctx)` de `src/server.ts` (que hoy se
recibe y se ignora). Si se usa `process.env` a ciegas, el endpoint arrancará sin
clave o —peor— alguien «resolverá» el problema cayendo a `anon`.

---

## 3. El camino real, medido paso por paso

No se inventó ninguna API. El verifier emula **exactamente** el algoritmo que un
servidor tendría que ejecutar con lo que ya existe:
`auth/v1/user` → `profile_photo_versions` (handle) → `photo_authorize_original`
→ `storage sign` → bytes.

**Cero DDL. Cero deletes. Cero objetos nuevos en Storage.** Los bytes medidos son
los objetos reales que creó el gate conductual anterior.

### 3.1 E1 — camino runtime (15/15 PASS)

| # | Comprobación | Resultado literal |
|---|---|---|
| E1 | `presentationHandle` `pv:<uuid>` → fila → `blurred_path` | `pv:e9ba84ab-…` · `state=ready` · ruta = la del objeto real |
| E2 | blur: `sign(30s)` → bytes | **200 / 512 bytes / `image/jpeg`** |
| E3 | el navegador autenticado firma el blur | **400 `Object not found`** |
| E4 | original **sin** concesión | **400 `NOT_AUTHORIZED`** (corta en `authorize`) |
| E5 | original con concesión → coordenadas | **200 · 1 fila · `profile-original`** |
| E6 | original: `sign(30s)` → bytes reales | **200 / 2048 bytes / `image/jpeg`** |
| E7 | `Range: bytes=0-99` sobre la URL firmada | **206 · 100 bytes · `bytes 0-99/2048`** |
| E8 | tras revocar | **400 `NOT_AUTHORIZED`** |
| E9 | `service_role` firma **sin** pasar por `authorize` | **200 / 2048 bytes** ← el riesgo central (§4.1) |
| E10 | bloqueo: corta y deja `invalidated` | pre autoriza · post **400** · `state=invalidated` |
| E11 | desbloquear no resucita | **400 `NOT_AUTHORIZED`** |
| E12 | reemplazo de foto | pre autoriza · vieja **400** · nueva **400** (no hereda) |
| E13 | versión retirada: blur | **409** (stage `state`) |
| E14 | identidad desde el bearer (`/auth/v1/user`) | **200 · id = viewer** |
| E15 | handle malformado | **400**, sin consultar la base |

### 3.2 E2 — elegibilidad en el camino del blur (6/6 PASS)

| # | Comprobación | Resultado literal |
|---|---|---|
| E1 | elegible antes | `true` |
| E2 | fixture marcado `access_restricted` | `true` |
| E3 | `is_eligible` | **`false`** |
| E4 | firmar el blur **no** comprueba elegibilidad | **200 / 512 bytes** ← el endpoint es el único que puede negarlo |
| E5 | pedir reveal no elegible | **400 `ONBOARDING_REQUIRED`** |
| E6 | restaurado y elegible | `false` → **`true`** |

### 3.3 Lo que significan los tres `CERTIFIED` de propagación

`REVOKE`, `BLOCK` y `PHOTO_REPLACEMENT` **no** invalidan el bucket: invalidan la
autorización. El bucket jamás pierde la capacidad de leer (E9). Por eso la
propagación sólo es real si el servidor pregunta **en cada petición**:

```
autorizado en t0 ──revocar/bloquear/reemplazar── autorizado en t1 = NO (medido E8/E10/E12)
```

Con esa condición cumplida, la propagación es inmediata y no requiere invalidar
cachés ni tokens: no hay token. Si la capa de servidor firmara sin llamar a
`photo_authorize_original`, revocar no surtiría **ningún** efecto. Esa es la
razón por la que el contrato de §5 la obliga explícitamente.

---

## 4. Hallazgos

### 4.1 `service_role` firma sin gate — el endpoint es la única cerradura

`photo_authorize_original` **no emite un permiso**: devuelve coordenadas y
escribe un evento de auditoría. Los bytes los sirve Storage a quien tenga
`service_role`, con grant o sin él (E9). Un endpoint que firmara «porque el
usuario está autenticado» sería un bypass completo y silencioso.

**Consecuencia dura:** la autorización debe ejecutarse **en la misma petición**
que la firma. No hay caché válida, no hay URL de larga vida, no hay «ya lo
autorizamos al abrir la ficha».

### 4.2 `p_viewer_profile_id` debe salir del token, nunca de la petición

La RPC acepta el viewer como **parámetro**. Llamada por `service_role`, no sabe
quién pregunta. Si el endpoint reenviara un `viewerId` del cliente, cualquiera
con el id de un tercero que tenga concesión vería **su** foto original (y el
evento `read_original` quedaría firmado por la víctima). Con dos fixtures no se
puede medir el abuso —no hay tercero—, así que se declara como **requisito
obligatorio no verificado por diseño**, no como hecho certificado.

### 4.3 La foto propia no se puede abrir (defecto de la integración, no del dominio)

El dominio emite para el dueño `canOpenOriginal=true` con `revealState='none'`
(`photo_operation_vm`). La UI exige **las dos** cosas:

- `PhotoPresentation.tsx:40` → `canOpen = useCapability(…, photo.kind === 'blurred' && photo.canOpenOriginal && photo.revealState === 'granted')`
- `PhotoPresentation.tsx:52` → el botón sólo existe si `photo.revealState === 'granted'`

Con `revealState='none'`, **el dueño nunca puede ver su propio original**. Además,
si alguna vez se validara esa presentación con `isPhotoPresentation`
(`src/contracts/runtime.ts:69`, que exige `canOpenOriginal===false || revealState==='granted'`),
la VM del dueño sería rechazada como `NOT_CONFIRMED`. Hoy el guard no se aplica a
`photo.*` (no hay decodificadores), así que es una **trampa armada** para el
adaptador que se escriba: quien conecte `photo.getOperation` y valide con el
guard romperá el onboarding.

Decisión requerida antes de implementar: o el dominio emite `revealState='granted'`
para la foto propia, o el cliente trata `'none' + canOpenOriginal` como apertura
legítima, o el contrato 2.0.0-design.2 se revisa. **No la resuelve el backend.**

### 4.4 `presentationHandle` no es opaco en la práctica

Se emite como `'pv:' || pv.id` (SQL, `photo_operation_vm`). El cliente no ve la
ruta del objeto —eso es lo importante y se cumple—, pero la promesa de «handle
opaco» es más débil de lo que dice el nombre: expone el id de la versión y es la
**única** llave de resolución. El servidor debe validar el formato (E15) y
comprobar que `photoVersion` coincide con el id del handle, para que dos fotos no
se crucen.

### 4.5 `revealState` tiene 4 valores; el dominio tiene 6

`PhotoPresentation` admite `none|pending|granted|rejected`; el dominio produce
además `revoked`, `invalidated` (con `invalidated_reason`: `blocked` o
`photo_replaced`) y `expired`. `RevealRequestVM.state` cubre 5 de 6 (`models.ts:171`,
sin `expired`) y **no transporta el motivo de invalidación**.

Dos consecuencias:

1. Un `switch`/etiqueta que sólo espere `revoked` deja colgadas las peticiones
   `invalidated`. `PhotoControls` (`PhotoPresentation.tsx:47`) no tiene etiqueta
   para `invalidated`: el mapeo correcto es
   `granted → granted`, `pending → pending`, `rejected → rejected`,
   `revoked|invalidated|expired → rejected` **sólo si el producto acepta perder la
   distinción** «te bloqueé» vs «caducó».
2. `expired` no tiene productor (`CHECK` lo admite, nadie lo escribe): la
   caducidad se manifiesta como `granted` + `NOT_AUTHORIZED` al abrir. No es un
   defecto, es un hueco de contrato que conviene documentar antes de que alguien
   «arregle» la caducidad escribiendo un estado que ninguna UI espera.

### 4.6 Riesgo residual (acotado): un original ya entregado no se puede recoger

Si el usuario tiene el original abierto, revocar no puede borrar los bytes que ya
están en su proceso. La UI cierra el modal al recibir el evento del stream
`reveal` (`PhotoPresentation.tsx:45`)… pero **los streams están en estado
`BACKEND_NOT_READY`**: hoy nadie emite ese evento. Con la capa nueva, la
invalidación *server-side* es inmediata (E8/E10/E12) y la *client-side* llega al
cerrar o recargar. Cualquier modelo con entrega de bytes tiene esta propiedad; el
diseño correcto es lo que ya hace el contrato: apertura explícita, TTL corto y
una sola foto por gesto.

### 4.7 Un `authorize` con éxito = un evento `read_original`

Correcto para auditoría, pero obliga a una decisión de implementación: **una
autorización por apertura**, no por trozo. Si el cliente pidiera el original por
rangos y el servidor autorizara en cada `Range`, 20 trozos = 20 eventos. El
contrato pide el original completo (`range: null` en `PhotoPresentation.tsx:59`);
la recomposición en trozos es del servidor, no del cliente.

---

## 5. Contrato mínimo exacto (lo que hay que construir)

Ninguna pieza nueva en la base de datos. Ninguna RPC nueva. Dos rutas HTTP y un
adaptador.

### 5.1 Rutas

```
GET /api/photo/blur?h=<presentationHandle>&v=<photoVersion>          [Range opcional]
GET /api/photo/original?h=<presentationHandle>&v=<photoVersion>      [Range opcional]
```

### 5.2 Orden obligatorio de etapas

| # | Etapa | Regla | Evidencia |
|---|---|---|---|
| 1 | Identidad | `Authorization: Bearer <jwt de usuario>` → `GET /auth/v1/user` con `apikey: anon`. Sin token o token inválido ⇒ `401 AUTH_REQUIRED`. **El uid sale de aquí y de ningún otro sitio.** | E14 |
| 2 | Handle | regex `^pv:<uuid>$`; `v` debe coincidir con el uuid del handle; si no, `400 INVALID_INPUT` sin consultar la base | E1, E15 |
| 3 | Fila | `service_role`: `profile_photo_versions` por id → `state, profile_id, blurred_path, original_bucket, original_path` | E1 |
| 4a | Estado (blur) | `state='ready'` y `blurred_path` no nulo; si no, `404` | E13 |
| 4b | Elegibilidad (blur) | `is_eligible(uid)`; `false` ⇒ `403 ONBOARDING_REQUIRED`. **Storage no lo comprueba** | E2/E4 |
| 5b | Autorización (original) | `photo_authorize_original(p_photo_version_id, p_viewer_profile_id = uid)`. `P0001 NOT_AUTHORIZED` ⇒ `403`; `ONBOARDING_REQUIRED` ⇒ `403`; cualquier otro `P0001` ⇒ `BACKEND_NOT_READY`, nunca éxito | E4, E5, E8, E10, E12 |
| 6 | Firma | `POST /storage/v1/object/sign/{bucket}/{path}` con `service_role`, `expiresIn = 30` | E2, E6 |
| 7 | Entrega | el servidor descarga y **reenvía bytes**. `content-type` de lista blanca (`image/jpeg|png|webp`), `cache-control: private, no-store`, `x-content-type-options: nosniff`, `Range` reenviado tal cual | E2, E6, E7 |
| 8 | No fuga | la URL firmada, el bucket y la ruta **no** salen al cliente | E3, por construcción |

### 5.3 Correspondencia con el contrato del cliente

| Operación | Ruta | Adaptador |
|---|---|---|
| `photo.readBlurred` | `GET /api/photo/blur` | `invoke` → `fetch` con `credentials:'same-origin'` + bearer de la sesión → `await response.blob()` |
| `photo.readOriginal` | `GET /api/photo/original` | ídem, con `Range: range` cuando no sea `null` |

El adaptador **no** decodifica éxito: si la respuesta no es `2xx`, la convierte en
`Failure` con el `code` del cuerpo. `decodeResult` sigue siendo el único camino a
un resultado confirmado (`src/contracts/runtime.ts:22-33`).

### 5.4 Referencia de implementación

`v2-integration/preserved/p0-photo-runtime-preflight-r1-20261029/photo-runtime-endpoint.reference.ts`
— el endpoint completo en ~180 líneas, con las ocho reglas en el orden medido.
**No está importado desde `src/`, no se monta y no se despliega.**

---

## 6. Qué desbloquea la integración (checklist)

1. Montar las dos rutas en `src/server.ts` junto al endpoint del asistente
   (mismo patrón: `const r = await maybeHandlePhotoRequest(request, env); if (r) return r;`).
2. Leer `SUPABASE_SERVICE_ROLE_KEY` y `VITE_SUPABASE_ANON_KEY` del **secret store
   del host**; el endpoint no arranca sin la primera (`throw`, no fallback a anon).
3. Implementar el adaptador de `Ports.invoke` para `photo.readBlurred` /
   `photo.readOriginal` y componerlo en `src/v2/runtime.tsx:18` **sólo** cuando
   ambas operaciones estén `CERTIFIED_AVAILABLE` en `capabilities.json`.
4. Resolver §4.3 (foto propia) antes de conectar `photo.getOperation`.
5. Fijar la política de §4.5 (mapeo `revoked|invalidated|expired`).
6. Certificar la ruta HTTP real: token → endpoint → bytes, para blur y original,
   en QA, con una conmutación de `revoke/block/replace` **entre dos peticiones**
   al mismo endpoint. Ese es el gate de aceptación que cierra esto, y hoy no
   existe porque el endpoint no existe.

---

## 7. Fixtures (QA) — inventario exacto de este gate

No se ha borrado nada. Todo lo creado es del mismo par de identidades del gate
conductual; **no hay identidades ni objetos nuevos**.

| Objeto | Antes | Después | Delta |
|---|---|---|---|
| `profile_photo_versions` (total) | 45 | **58** | +13 (7 filas de E1 ×2 ejecuciones parciales, 6 de E2) |
| `photo_reveal_requests` (par O↔V) | 13 | **20** | +7 (`granted`/`revoked`/`invalidated`) |
| `photo_reveal_events` | 57 | **87** | +30 (`request`, `grant`, `revoke`, `invalidate`) |
| `blocked_between(O,V)` | `false` | **`false`** | bloqueo creado y retirado en el mismo run |
| `profiles` | 36 | **36** | **0** |
| `private_requests` / `conversations` / `private_messages` / `notifications` | 36 / 6 / 11 / 23 | **36 / 6 / 11 / 23** | **0** |

Las 13 versiones nuevas son **filas**, no objetos: reutilizan la ruta de blur del
objeto real de v1 (`blurred_path` no tiene índice único) y usan rutas de original
sintéticas que no existen en Storage. Por eso E2/E6 midieron bytes reales y
E4/E5/E8/E10/E12 midieron autorización —que es lo que se estaba certificando—
sin escribir un solo byte en Storage.

Ambos fixtures quedan `is_eligible = true`. `access_restricted` restaurado a
`false` y verificado (E2/E6).

---

## 8. Campos obligatorios

| Campo | Valor |
|---|---|
| `BLUR_RUNTIME_PATH` | **MISSING** (contrato medido; implementación ausente) |
| `ORIGINAL_RUNTIME_PATH` | **MISSING** (ídem) |
| `SERVICE_ROLE_BROWSER_EXPOSURE` | **NO** (grep + manifiesto + validador) |
| `REVOKE_PROPAGATION` | **CERTIFIED** (E8) |
| `BLOCK_PROPAGATION` | **CERTIFIED** (E10) |
| `PHOTO_REPLACEMENT_PROPAGATION` | **CERTIFIED** (E12) |
| `RUNTIME_ALGORITHM_PROVEN` | **YES** (21/21: 15 E1 + 6 E2) |
| `NEW_BACKEND_OBJECTS_DISPOSABLE` | **0 objetos** (13 filas) |
| `SERVICE_ROLE_PINNED_TO_TOKEN_UID` | **REQUISITO NO VERIFICABLE CON 2 FIXTURES** (§4.2) |
| `OWN_PHOTO_ORIGINAL_OPENABLE` | **NO** (§4.3, requiere decisión) |
| `DEPLOY` | **NO** |
| `PRODUCTION_CHANGED` | **NO** |

---

## 9. Firma

- QA: 13 filas de versión, 7 peticiones de reveal y 1 par bloqueo/desbloqueo
  creados y retirados en el mismo gate. **0 objetos nuevos, 0 deletes.**
- Production `uvggszuvxdrdbaaedqyr`: no se abrió una sola conexión.
- OPIN, Esencias, billing, deploy, SQL del dominio (`16ec0c3c…`): **intactos**.
- Evidencia cruda: `runtime_latest.json` (15/15) y
  `runtime_eligibility_latest.json` (6/6), con cada petición y respuesta; URLs
  firmadas redactadas antes de guardar.

`v2-integration/preserved/p0-photo-runtime-preflight-r1-20261029/`
· `runtime_latest.json` · `runtime_eligibility_latest.json` ·
`E1_runtime.mjs` · `E2_eligibility.mjs` · `photo-runtime-endpoint.reference.ts`

**Veredicto: `V2_P0_PHOTO_PRIVACY_REVEAL_RUNTIME_INTEGRATION_BLOCKED`** — por
código ausente, con el camino medido y el contrato cerrado.

**STOP. NO Production. NO deploy.**
