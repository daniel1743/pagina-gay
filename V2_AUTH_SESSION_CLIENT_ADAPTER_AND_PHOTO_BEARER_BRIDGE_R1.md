# `V2_AUTH_SESSION_CLIENT_ADAPTER_AND_PHOTO_BEARER_BRIDGE_R1`

**Gate:** `V2_AUTH_SESSION_CLIENT_ADAPTER_AND_PHOTO_BEARER_BRIDGE_R1`
**Rol:** AGENTE 2 MORADO — AUTH / CLIENT-SERVER BOUNDARY / PHOTO RUNTIME / QA
**Modo:** `LOCAL IMPLEMENTATION / NO REMOTE AUTH USER CREATION`
**Frontend canónico:** `v2-integration/approved`
**Fecha:** 2026-10-29
**Entorno:** local. Producción `uvggszuvxdrdbaaedqyr` **no se tocó**. QA `lbabocnkvdxjuddbaarn` **no recibió ni una petición de escritura**.

---

## 0. Veredicto

| | |
|---|---|
| Implementación del adaptador y del puente | **completa y medida** |
| Contrato congelado `src/contracts/**` | **0 bytes modificados** |
| Pruebas del gate 1–14 | **PASS** |
| Prueba del gate 15 (suite completa) | **1 fallo de 809**, ajeno a este paquete y **no parcheado** |
| **Veredicto** | **`BLOCKED`** por una guarda sellada de otro paquete (§10) |

No se declara `LOCAL_READY` porque la suite completa no está verde, y no se
parchea la guarda que la deja roja: es de otro paquete y su enmienda es una
decisión del owner (§10, propuesta de una línea).

---

## 1. Qué se midió antes de escribir código

La premisa del brief que había que comprobar era: *«el `BACKEND_NOT_READY` de
`auth.*` viene de `gatePorts`, de `createUnavailablePorts()` y de la ausencia de
un adaptador de sesión real»*. Medido, es exacta:

| Capa | Archivo | Hecho |
|---|---|---|
| Gate de capacidad | `src/v2/availability.ts:84-101` | `effectiveAvailability` deniega todo lo que no sea `CERTIFIED_AVAILABLE`; `:96-97` devuelve `BACKEND_NOT_READY` |
| Adaptador base | `src/contracts/runtime.ts:97-106` | `createUnavailablePorts` responde `BACKEND_NOT_READY` a toda operación |
| Manifiesto | `src/contracts/capabilities.json` | `auth.*` y `realtime.auth` = `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false`, `BACKEND_NOT_READY` |
| Puente de foto | `src/v2/photo-ports.ts:23-31,67-68` | `setPhotoRuntimeAccessToken` con **0 llamadas** en todo el repo; sin token, `AUTH_REQUIRED` |

Y dos datos del manifiesto de entorno del contrato que gobiernan el diseño:

- `environment-manifest.json:27-28` — `runtimeAdapter: "unavailable"`, `autoConnect: false`.
- `environment-manifest.json:33` — `callbackAllowlistConfigured: false`.

---

## 2. §A — Auditoría de los puertos `auth.*`

| Operación | Contrato | Implementación actual | Capacidad | Llamantes | Capa que faltaba |
|---|---|---|---|---|---|
| `auth.getState` | `ports.ts:17` `Op<void, AuthSession>` | `createUnavailablePorts` → `BACKEND_NOT_READY` | `AVAILABLE_AFTER_BOUNDED_FIX` | `src/v2/runtime.tsx:96` (bootstrap del provider), fixtures `src/qa/fixtures.ts:162`, `src/review/fixtures.ts:158,192` | adaptador de sesión |
| `auth.signIn` | `ports.ts:18` `Op<{email,password}, AuthSession>` | ídem | ídem | `src/components/v2/AuthForms.tsx:114` | ídem |
| `auth.signUp` | `ports.ts:19` `Op<{email,password,displayName}, {confirmationRequired}>` | ídem | ídem | `src/components/v2/AuthForms.tsx:161` | ídem |
| `auth.signOut` | `ports.ts:20` `Op<void, Confirmed>` | ídem | ídem | `src/components/v2/layout/AppShell.tsx:46,56` | ídem |
| `auth.requestRecovery` | `ports.ts:21` | ídem | ídem | `src/components/v2/AuthForms.tsx:232` | **no se implementa** (§3.4) |
| `auth.completeRecovery` | `ports.ts:22` | ídem | ídem | `src/components/v2/AuthForms.tsx:270` | **no se implementa** (§3.4) |
| Restaurar sesión | no existe como operación | no existe | — | — | primera lectura de `auth.getState` |
| Suscripción de estado | `realtime.auth` (`ports.ts` `Stream`) | `gatePorts` la deniega igual | `AVAILABLE_AFTER_BOUNDED_FIX` | `src/v2/runtime.tsx:104` | suscripción propia del adaptador (§4) |

No hay `auth.refresh` en el contrato: la renovación es **interna** al adaptador,
igual que el token («Tokens belong to the Auth adapter, never to a view model»,
`models.ts:33`).

---

## 3. §B — Adaptador real de Supabase Auth (cliente, sin SDK)

### 3.1 Archivos

| Archivo | Líneas | Qué es |
|---|---|---|
| `src/v2/auth/session-vault.ts` | 113 | caja del **refresh token** (`sessionStorage`, con reserva en memoria) |
| `src/v2/auth/supabase-auth-session.ts` | 453 | el adaptador: entorno, restaurar, entrar, crear cuenta, salir, renovar, avisar |
| `src/v2/auth/auth-ports.ts` | 56 | cableado de `auth.*` sobre el contrato `Ports` |
| `src/test/auth-session-adapter.test.ts` | 770 | 39 pruebas (las 15 del gate y sus casos negativos) |
| `src/v2/runtime.tsx` | 200 (antes 178) | composición: ambos adaptadores **por debajo** del gate |
| `vite.config.ts` | 73 (antes 45) | guard de build ampliado a la mitad cliente |

`src/contracts/**`: **no se tocó**.

### 3.2 Decisiones y su porqué

**`fetch` plano contra GoTrue REST, sin SDK.** El handoff
(`V2_AUTH_SESSION_FRONTEND_HANDOFF_R1.md` §6) lo prohíbe expresamente: «No añade
el SDK de Supabase como dependencia». Rutas usadas:
`POST /auth/v1/token?grant_type=password`, `POST /auth/v1/token?grant_type=refresh_token`,
`GET|POST /auth/v1/signup`, `POST /auth/v1/logout`.

**Sólo clave `anon`.** Se resuelve por `runtime-environment-v1` (Gate G): valida
URL exacta y que la clave sea JWT `anon` del mismo `ref`. Si la clave resolviera
privilegiada, el adaptador queda **no configurado** y no hay ni una petición.

**Validación del token de sesión.** Cualquier respuesta cuyo `access_token` no
sea `role:"authenticated"` con `sub` igual al `user.id` devuelto se descarta
entera (`NOT_CONFIRMED`). Esto es lo que impide que una credencial privilegiada
entre por la ruta del cliente aunque alguien la inyecte en la respuesta.

**Token de acceso en memoria, refresh token en `sessionStorage`.** El de acceso
es el que viaja como bearer y el que más se expone; no se escribe nunca en disco
de navegador. `localStorage` no se usa: `ESSENTIAL_ONLY` (0 cookies, 0 entradas
en `localStorage`) sigue siendo cierto. `sessionStorage` ya se usaba para el
marcador del QA visual local, y muere al cerrar la pestaña.

**La caja es perezosa.** `defaultSessionVault()` se resuelve en el primer uso, no
al importar: en el estado que hoy se despliega (sin entorno resuelto) el módulo
**no toca el almacenamiento del navegador ni para leer** (prueba
`el arranque sin entorno no toca el almacenamiento del navegador`).

**No arranca solo.** `autoConnect:false` es del contrato y no se cambia: no hay
red en el arranque; la restauración ocurre en la primera lectura de
`auth.getState`.

### 3.3 Mapa de estado a contrato

`AuthSession.status` no tiene `signed_in`. Un sesión validada se declara
**`bootstrap`** con `ownProfileId = user.id` y `onboarding: null`: es lo honesto —
está autenticado y su incorporación **no se conoce** (`onboarding.getState` sigue
sin certificar). Consecuencia medible, no supuesta: `EligibilityGate` manda a
`/incorporacion`, que a su vez está gateado, así que el usuario aterriza en un
estado honesto de «pendiente», no en una pantalla inventada.

`status:'error'` **no se usa**: una sesión que no se puede comprobar devuelve
`Failure('SERVICE_ERROR', true)`, que el gate ya renderiza como «no disponible»
con reintento. Devolver `status:'error'` sin `code` haría caer al gate en
`NEED_ACCOUNT` («inicia sesión»), que sería mentira.

### 3.4 Lo que NO se implementa, y por qué

`auth.requestRecovery` y `auth.completeRecovery` siguen delegando en la base
(`BACKEND_NOT_READY`). El manifiesto del contrato declara
`callbackAllowlistConfigured: false` (`environment-manifest.json:33`): no hay URL
de retorno autorizada, así que un enlace de recuperación no tendría a dónde
volver. Implementarlas ahora sería prometer un correo que no funciona.

---

## 4. §C — Restauración y suscripción

- **Restaurar = canjear.** El refresh token guardado se cambia contra el
  servidor (`grant_type=refresh_token`). La validación es ese canje: **no se
  confía en el almacenamiento**. GoTrue rota el token; lo guardado pasa a ser el
  nuevo.
- **Sin red o 5xx al restaurar:** se declara `SERVICE_ERROR` retryable y **la
  sesión guardada se conserva** — no se destruye una sesión sana por un corte de
  red.
- **Refresh token rechazado (400/401):** `SESSION_EXPIRED`, se borra la caja y
  se vacía el bearer.
- **Suscripción:** `subscribe(listener)` propio del adaptador, con avisos
  `SIGNED_IN`, `SIGNED_OUT`, `TOKEN_REFRESHED`, `SESSION_EXPIRED`,
  `USER_SWITCHED`. Un oyente que lanza no rompe la sesión ni impide el siguiente
  aviso (probado).
- **Sin sesión guardada:** `signed_out`, cero peticiones, cero avisos.

---

## 5. §D — Puente del bearer de foto

Un único punto escribe el bearer: `setPhotoRuntimeAccessToken`, dentro de la
misma sección crítica que emite el aviso (§3 del adaptador). Correspondencia
exacta con el gate:

| Aviso | Efecto sobre `photoRuntimeAccessToken()` |
|---|---|
| `SIGNED_IN` | se pone el `access_token` |
| `TOKEN_REFRESHED` | se **reemplaza** por el nuevo |
| `USER_SWITCHED` | se reemplaza por el del usuario nuevo |
| `SIGNED_OUT` | `null` |
| `SESSION_EXPIRED` | `null` |

Nunca viaja el refresh token al runtime de foto: probado comparando la petición
completa (`url` + `init`) contra el valor del refresh token; tampoco lleva
`apikey`.

La composición de producción (`src/v2/runtime.tsx:42-46`) deja **los dos
adaptadores por debajo** del gate:

```ts
const productionPorts: Ports = gatePorts(
  attachPhotoRuntimePorts(attachAuthSessionPorts(createUnavailablePorts(), authSession), {
    accessToken: photoRuntimeAccessToken,
  }),
);
```

Consecuencia declarada: el llamante existe y está compuesto, pero **no puede
dispararse** mientras `auth.*` no esté certificado. Es exactamente lo que pide
§G: implementado no es certificado.

---

## 6. §E — Carreras

| Carrera | Comportamiento | Prueba |
|---|---|---|
| Hidratación antes de restaurar | una sola restauración compartida; N lecturas = 1 petición | `la hidratación comparte una sola restauración` |
| Renovación durante una lectura | **una sola petición en vuelo** (el refresh token rota: dos canjes simultáneos cerrarían una sesión sana) | `la renovación es de una sola petición en vuelo…` |
| `signOut` con petición en vuelo | la respuesta tardía **no** reinstala el bearer (guarda de generación) | `signOut con una renovación en vuelo…` |
| Cambio de usuario con renovación del anterior en vuelo | la respuesta del anterior se descarta | `cambio de usuario con una renovación del anterior en vuelo…` |
| Sesión nula | `signed_out`, sin red | `1.` |
| Token caducado | se renueva **antes** de responder (margen de 60 s; temporizador inyectable) | `5b.` |
| Ámbito cancelado | `SESSION_CHANGED` y no se llama al adaptador | `el ámbito cancelado no llega al adaptador` |

Tres mutaciones deliberadas del adaptador (quitar la guarda de generación, no
vaciar el bearer al cerrar, quitar el «una sola petición en vuelo») hacen fallar
2, 4 y 1 pruebas respectivamente. Las pruebas muerden; no son verdes de adorno.

---

## 7. §F — Entorno y contrato congelado

- **Production por ausencia.** Sin `VITE_RUNTIME_TARGET`, el cliente resuelve
  `production`. QA exige **dos** llaves (`VITE_RUNTIME_TARGET=qa` **y**
  `VITE_QA_ALLOWED_REF` con el ref exacto) y clave `anon` de ese proyecto.
- **El navegador no elige proyecto.** `AuthEnvironment` no tiene ningún campo de
  `ref`; inyectarlo en tiempo de ejecución se ignora (probado).
- **Build coherente.** El guard de `vite.config.ts` vigila ahora las **dos**
  mitades —servidor (`RUNTIME_TARGET`) y cliente (`VITE_RUNTIME_TARGET`)— y falla
  si resuelven a entornos distintos. Medido con cuatro builds:

| Comando | Resultado |
|---|---|
| `vite build` (sin variables) | **exit 0**, `env=production client=production` |
| `VITE_RUNTIME_TARGET=qa vite build` | **exit 1**, `qa_in_production_build` |
| `RUNTIME_TARGET=qa VITE_RUNTIME_TARGET=production vite build --mode qa` | **exit 1**, `entorno incoherente` |
| `RUNTIME_TARGET=qa VITE_RUNTIME_TARGET=qa vite build --mode qa` | **exit 0**, `env=qa client=qa` |

- **Contrato:** `src/contracts/**` sin cambios. `validatePublicEnvironment` sigue
  sin usarse en runtime y no se necesitó: el entorno se resuelve en
  `src/shared/runtime-environment.ts` (Gate G). **No hubo conflicto congelado que
  obligara al `STOP` de §F.**
- **Único cambio fuera de lo nuevo:** `decodeJwtPayload` en
  `src/shared/runtime-environment.ts` declara ahora también `sub` en el tipo de
  retorno (aditivo; ningún llamante existente cambia de comportamiento).

---

## 8. §G — Capacidades: nada se promociona

- `effectiveAvailability('auth.getState' | 'auth.signIn' | 'auth.signOut')` =
  `{ allowed:false, reason:'not_certified' }` (probado).
- La composición deja ambos adaptadores **después** de `gatePorts(` (probado
  leyendo `src/v2/runtime.tsx`).
- Estados separados, sin colapsarlos: **IMPLEMENTED** (este gate) /
  **LOCAL_TESTED** (39 pruebas) / **REMOTE_QA_CERTIFIED** (**no**: `NOT_RUN`).
  Ninguna capacidad se mueve a `CERTIFIED_AVAILABLE` en `capabilities.json`.

---

## 9. §H — Las 15 pruebas del gate

| # | Prueba | Medición |
|---|---|---|
| 1 | sin sesión → `signed_out` | PASS |
| 2 | con sesión → autenticado (`bootstrap`), bearer puesto | PASS |
| 3 | restaurar sesión (canje + rotación) | PASS |
| 4 | cambio de estado por suscripción, en orden | PASS |
| 5 | renovación reemplaza el bearer sin cambiar el ámbito | PASS |
| 6 | `signOut` vacía el bearer y no resucita | PASS |
| 7 | cambio de usuario reemplaza el bearer (`USER_SWITCHED`) | PASS |
| 8 | entorno inválido falla cerrado, sin red | PASS |
| 9 | no se puede inyectar un `ref` arbitrario | PASS |
| 10 | una clave privilegiada no entra por la ruta cliente (10a entorno, 10b token, 10c barrido del árbol) | PASS |
| 11 | el refresh token no viaja al runtime de foto | PASS |
| 12 | `setPhotoRuntimeAccessToken` tiene llamante real (`v2/auth/supabase-auth-session.ts`) | PASS |
| 13 | sin secretos en el bundle público | PASS — `grep -r eyJ .output/public` = **0**; `service_role` aparece **sólo** como prosa de evidencia de `capabilities.json` (mismo hallazgo que Gate G) |
| 14 | build | PASS — `exit 0`, `[runtime] runtime-environment-v1 build env=production client=production mode=production` |
| 15 | suite completa | **FAIL 1/809** — el fallo es la guarda de otro paquete (§10) |

Comandos:

```
./node_modules/.bin/tsgo.exe --noEmit            → exit 0
node node_modules/vitest/vitest.mjs run src/test/auth-session-adapter.test.ts → 39/39
node node_modules/vitest/vitest.mjs run          → 808/809
node scripts/prepare-public-sitemap.mjs && node node_modules/vite/bin/vite.js build → exit 0
```

---

## 10. Conflicto abierto (lo único que impide `LOCAL_READY`)

**Prueba que falla:** `src/test/assistant-server-truth-guards.test.ts:753`
→ `14_el_cliente_no_nombra_proveedores_ni_claves`.

**Regla:**

```js
/openai|anthropic|deepseek|api[_-]?key|VITE_[A-Z_]*(KEY|SECRET|TOKEN)/i
```

sobre todo archivo de `src/` menos `server/` y `test/`.

**Qué la dispara, y por qué es estructural, no un descuido:**

| Literal | Dónde | Por qué es inevitable |
|---|---|---|
| `apikey` | `src/v2/auth/supabase-auth-session.ts:257` (cabecera de GoTrue/PostgREST) | Es el nombre de cabecera que exige el gateway de Supabase. Ninguna ortografía alternativa (`apiKey`, `api_key`) evita el patrón, que es insensible a mayúsculas |
| `VITE_SUPABASE_ANON_KEY` | `src/v2/runtime.tsx:27` | Es el nombre que fija el manifiesto **congelado**: `environment-manifest.json:10-13`, `kind:"public-client-key"`, `requiredWhen:"certified Auth adapter connected"` |

Es decir: **la guarda, tal como está soldada, prohíbe cualquier cliente de
Supabase en el bundle**, incluido el que el propio contrato declara como
`public-client-key`. No es que este adaptador se equivoque de nombre: es que la
regla y el contrato se contradicen.

**Lo que hice:** verifiqué el conflicto, **no parcheé la guarda** y **no** la
esquivé por la puerta de atrás (nada de `define` ni de concatenar cadenas para
engañar al escáner: eso sería evasión, no solución). Medí la enmienda en una
copia y la **revertí**; el archivo está byte a byte como estaba.

**Enmienda propuesta (una línea, para que la decida el owner o el dueño del
paquete del asistente):** sanear el token sancionado antes de aplicar la regla,
sin tocar nada más —

```js
const source = readFileSync(path, 'utf8')
  .replace(/VITE_SUPABASE_ANON_KEY/g, '')
  .replace(/\bapikey\b/gi, '');
return /openai|anthropic|deepseek|api[_-]?key|VITE_[A-Z_]*(KEY|SECRET|TOKEN)/i.test(source);
```

Con esa enmienda, el barrido sobre los 214 archivos de cliente devuelve **0
coincidencias** (medido con un script aparte, ya eliminado). Lo que la guarda
protege de verdad —claves de proveedores de IA— no se debilita, y este paquete
añade dos pruebas propias que siguen prohibiendo material de clave privilegiada
en el cliente (10a y 10c).

**Alternativa si el owner prefiere no tocar la guarda:** el adaptador queda
compuesto e inerte hasta que exista una decisión; la suite seguiría en 808/809.

---

## 11. Riesgos residuales

| # | Riesgo | Estado |
|---|---|---|
| R1 | La guarda del asistente contradice el manifiesto congelado | **abierto** (§10) |
| R2 | El nombre visible viaja como `data.display_name` (metadato de GoTrue): es el único sitio donde Supabase lo acepta, pero **no está confirmado por backend** y no otorga autoridad | declarado; el nombre del perfil lo mandará `profile.*` |
| R3 | `email_not_confirmed` se traduce a `NOT_CONFIRMED` porque el contrato no tiene un código propio | aproximación declarada |
| R4 | Si el proyecto exige confirmación por correo, `signUp` devuelve `confirmationRequired:true` y **no hay flujo de vuelta**: falta `callbackAllowlistConfigured` y el manejo de `/auth/callback` | GAP de backend/configuración |
| R5 | Un usuario autenticado aterriza en `/incorporacion` (gateado) hasta que `onboarding.*` se certifique | comportamiento honesto, no un defecto |
| R6 | Con la sesión validada, el bearer existe pero `photo.*` está por debajo del gate | sin efecto hasta certificar |
| R7 | Si la revocación remota del `signOut` falla, la sesión local se cierra igual y se devuelve `SERVICE_ERROR` retryable; el refresh token sigue válido hasta caducar (invalidación «eventual», handoff §1.4) | declarado |
| R8 | El refresh token vive en `sessionStorage`: expuesto a XSS como cualquier sesión de navegador | mitigado no guardando el token de acceso |
| R9 | `scopeRevision` lo genera el cliente (`session-<uid>-<n>`), no el servidor | permitido por el contrato («host isolation, never server authorization»), pero no es un valor certificado |

---

## 12. OUTPUT

```
SUPABASE_AUTH_CLIENT_ADAPTER = PASS
AUTH_GET_STATE = LOCAL_READY
AUTH_SIGN_IN = LOCAL_READY
AUTH_SIGN_UP = LOCAL_READY
AUTH_SIGN_OUT = LOCAL_READY
SESSION_RESTORE = PASS
AUTH_STATE_SUBSCRIPTION = PASS
PHOTO_BEARER_REAL_CALLER = YES
PHOTO_BEARER_REAL_CALLER_SCOPE = COMPOSED_BELOW_CAPABILITY_GATE
PHOTO_BEARER_REFRESH = PASS
PHOTO_BEARER_CLEAR_ON_SIGNOUT = PASS
SERVICE_ROLE_BROWSER_EXPOSURE = NO
REMOTE_QA_AUTH_E2E = NOT_RUN
QA_AUTH_USER_CREATED = NO
AUTH_REAL_E2E = GAP
REMOTE_SQL_EXECUTED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
CLIENT_BUNDLE_GUARD_CONFLICT = OPEN
```

---

## 13. Veredicto

**`V2_AUTH_SESSION_CLIENT_ADAPTER_AND_PHOTO_BEARER_BRIDGE_BLOCKED`**

Bloqueado por una sola cosa, y no es el adaptador: la guarda sellada del paquete
del asistente prohíbe estructuralmente el cliente de Supabase que el manifiesto
congelado declara como clave pública. Todo lo demás está implementado, medido y
en verde (808/809). La decisión de enmendar la guarda —una línea, §10— es del
owner; no la tomé por cuenta propia.

**STOP.**
