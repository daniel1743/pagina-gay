# V2 · `AUTH_ENV_QA_OVERRIDE` — implementación R1

**Gate:** `V2_AUTH_ENV_QA_OVERRIDE_IMPLEMENTATION_R1`
**Rol:** AGENTE 2 MORADO — BACKEND / AUTH / ENVIRONMENT / QA
**Modo:** `LOCAL IMPLEMENTATION / QA ENABLEMENT`
**Fecha:** 2026-10-29
**Repo:** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`
**Frontend canónico:** `v2-integration/approved` (no versionado en Git: preservación por copia + manifiesto SHA-256)

> **NO Production mutation. NO Production SQL. NO deploy. NO secrets in browser. NO service_role exposure.**
> **NO crear usuarios QA sin autorización. NO tocar Production. NO remote SQL. NO db push. NO supabase link. NO reset.**

---

## 0 · Lo que este gate entrega, en una frase

El servidor V2 deja de tener un único entorno posible: resuelve `production` **por
ausencia** y acepta el QA temporal **sólo** con dos llaves explícitas y con URL y
clave del mismo proyecto. Está implementado, probado y sellado en build.

Y lo que **no** entrega, dicho antes que nada para que nadie lo lea al revés:
esto **no** hace que una sesión end-to-end funcione hoy. Faltan tres piezas
medidas (§6), ninguna de las cuales este gate está autorizado a producir.

---

## 1 · §A — Auditoría del bloqueo actual

### 1.1 · Dónde se compara un project ref (medido, no asumido)

| # | Sitio | Línea | Qué compara | ¿Lo ejecuta el runtime? |
|---|---|---|---|---|
| 1 | `src/contracts/runtime.ts` | `107` | `EXPECTED_SUPABASE_URL = 'https://uvggszuvxdrdbaaedqyr.supabase.co'` — constante de Production | Se importa, pero nada la usa |
| 2 | `src/contracts/runtime.ts` | `110` | `url !== EXPECTED_SUPABASE_URL` → `INVALID_INPUT` | **No**: sólo lo llama un test |
| 3 | `src/contracts/runtime.ts` | `116` | `payload.ref !== 'uvggszuvxdrdbaaedqyr'` → `INVALID_INPUT` | **No**: ídem |
| 4 | `src/contracts/environment-manifest.json` | `2`, `7` | `projectRef` y URL esperada | **No**: ningún módulo lo importa |
| 5 | `src/server/photo/route.ts` | `73-79` | `isValidServiceRoleKey`: el `ref` del JWT **debe aparecer en la URL** | Sí — pero **no hardcodea Production** |
| 6 | `src/contracts/capabilities.json` | `740` | ref del QA dentro de un texto de evidencia | No es código: viaja al bundle como documentación |

Comprobación de (2) y (3): `validatePublicEnvironment` tiene **dos** referencias en
todo el repo antes de este gate — su definición y `src/test/contracts.test.ts:18`.
Ninguna ruta de runtime, ni el SSR, ni el endpoint de foto, ni el adaptador de
cliente la llaman.

### 1.2 · La premisa del brief, medida

> «El runtime hoy rechaza QA porque compara contra el project ref de Production.»

**Es cierta para el validador; es falsa como causa del `BACKEND_NOT_READY`.**

- La comparación contra Production existe, y es literal: `runtime.ts:107/110/116`.
- Pero **no es alcanzable desde el runtime**: es código de contrato con un único
  consumidor, que es un test.
- El único camino de servidor que sí compara refs (`isValidServiceRoleKey`)
  **deriva** el ref de la clave de servicio y exige coherencia con la URL: QA ya
  era aceptable en el servidor si el host tenía URL y clave del QA.
- Por tanto **ninguna operación `auth.*` cae hoy en `BACKEND_NOT_READY` por un
  desajuste de project ref**. Caen por dos capas distintas, ninguna ambiental
  (§1.3).

Lo que sí era real —y es lo que este gate cierra en el servidor— es el **muro**:
el único validador bendecido del repo acepta Production y sólo Production, así
que en el día en que exista un adaptador de sesión en cliente, QA se rechazaría
por diseño. Ese muro **sigue en pie en el cliente** y se declara como riesgo R1.

### 1.3 · Las dos capas que producen `BACKEND_NOT_READY` (verificadas)

| Capa | Archivo:línea | Por qué deniega | ¿Es ambiental? |
|---|---|---|---|
| Gate global de disponibilidad | `src/v2/availability.ts:96-97` (`gatePorts`) | El manifiesto no certifica la operación: `auth.*` = `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` | **No** |
| Adaptador de producción | `src/contracts/runtime.ts:97-106` (`createUnavailablePorts`) | No existe adaptador de red: `BACKEND_NOT_READY` es literal | **No** |

Composición real: `src/v2/runtime.tsx:21-23` —
`gatePorts(attachPhotoRuntimePorts(createUnavailablePorts(), …))`. Las dos capas
se aplican en ese orden; ninguna consulta un entorno.

### 1.4 · Ramas afectadas

| Rama | Operaciones | Estado medido | Efecto del override |
|---|---|---|---|
| `auth.*` | `getState`, `signIn`, `signUp`, `signOut`, `requestRecovery`, `completeRecovery` | `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false` → `BACKEND_NOT_READY` por §1.3 | **Ninguno.** Sigue fail-closed: falta el adaptador, no el entorno |
| Onboarding | `onboarding.getState`, `acceptPolicyAge`, `complete` | `NOT_IMPLEMENTED_YET` | Ninguno |
| Foto, cliente | `photo.readBlurred`, `photo.readOriginal` (las **2 únicas** `CERTIFIED_AVAILABLE`) | `attachPhotoRuntimePorts` → `AUTH_REQUIRED` porque `photoRuntimeAccessToken()` es `null` (`src/v2/photo-ports.ts:23-31`) y **no tiene productor** | Ninguno en el cliente (R2) |
| Foto, servidor | `GET /api/photo/blur`, `GET /api/photo/original` | Exigía URL+clave; el ref se derivaba de la clave de servicio | **Sí**: acepta QA bajo doble llave (medido, prueba 6a) |
| Elegibilidad | RPC `is_eligible` (`src/server/photo/handler.ts:183-190`), `photo_authorize_original` (`:203-222`) | Se llaman con la clave de servicio contra el proyecto configurado | **Sí**: siguen al entorno resuelto |

---

## 2 · §B — El mecanismo implementado

Dos capas, cada una cierra un riesgo distinto.

### 2.1 · Capa de build (`vite.config.ts:18-38`)

`runtimeEnvironmentGuard()` — plugin `apply: 'build'`:

| Entrada | Resultado |
|---|---|
| `RUNTIME_TARGET` ausente | `ok` · `env=production` |
| `RUNTIME_TARGET=production` | `ok` |
| `RUNTIME_TARGET=qa` en `mode=production` | **build falla** (`qa_in_production_build`) |
| `RUNTIME_TARGET=qa` en modo no productivo | `ok` |
| Cualquier otro valor (`staging`, `QA`, `qa `) | **build falla** (`unknown_target`) |

Medido en este gate: `RUNTIME_TARGET=qa … vite build` → exit **1**, mensaje
`runtime-environment-v1: qa_in_production_build`; `RUNTIME_TARGET=staging` →
exit **1**, `unknown_target`; sin variable → build OK y línea de log
`[runtime] runtime-environment-v1 build env=production mode=production`.

No hay normalización: `QA`, `Qa` y `qa ` **no** son `qa`. Un typo falla en vez de
construir algo que nadie pidió.

### 2.2 · Capa de runtime (`src/shared/runtime-environment.ts`)

`resolveRuntimeEnvironment` (línea `113`) — orden de decisión:

1. **Objetivo.** `undefined` → `production` (`source: 'default'`). Cualquier
   cadena que no sea exactamente `production` o `qa` → `unknown_target`.
2. **Cerradura de QA.** `target === 'qa'` exige `QA_ALLOWED_REF` **igual** al ref
   del manifiesto; si no, `qa_not_authorized`. Una llave sola no enciende nada:
   `RUNTIME_TARGET=qa` sin la segunda llave no es QA, y `QA_ALLOWED_REF` sin
   `RUNTIME_TARGET` deja Production por defecto y choca con la URL
   (`url_mismatch`).
3. **URL exacta.** Comparación de igualdad, no de prefijo ni `includes`. Se
   rechazan `${QA_URL}/`, `${QA_URL}.evil.test` y
   `https://<ref>.supabase.co.evil.test`.
4. **Clave.** Debe existir, ser un JWT de tres partes, con `role === 'anon'` y
   `ref === <ref del entorno>`. Una clave con rol privilegiado se rechaza aquí
   igual que en el contrato.

El `ref` **no es un parámetro**: `EnvironmentInput` (`:69-79`) sólo declara
`target`, `qaAllowedRef`, `url` y `anonKey`. No existe una entrada por la que un
cliente pueda proponer proyecto. La prueba 4b lo verifica leyendo el tipo.

### 2.3 · Montaje en el endpoint (`src/server/photo/route.ts`)

`maybeHandlePhotoRequest` (`:86`) ahora:

```
leer anonKey                    → si falta: 503 key_missing
resolver entorno (host)         → si no ok: 503 <reason>
leer service_role               → si falta: 503 service_role_key_missing
isValidServiceRoleKey(k, url)   → si no: 503 service_role_key_rejected
crear handler con la URL RESUELTA
```

El `reason` del cuerpo 503 es **nuevo y aditivo**: son clases de configuración
(`qa_not_authorized`, `url_mismatch`, …), nunca refs, claves ni rutas. Sin él, un
operador no puede cerrar el bucle de habilitación del QA.

No se toca: la ruta, la forma del `Failure`, ni el contrato.

---

## 3 · §C — Manifiesto de entorno

`src/shared/runtime-environment.ts`, versión **`runtime-environment-v1`**.
Vive **fuera** de `src/contracts/**`: `AGENTS.md` dice que el contrato
`2.0.0-design.2` es de engineering y no se cambia su semántica.

| Campo | Línea | Valor | Notas |
|---|---|---|---|
| `RUNTIME_ENVIRONMENT_MANIFEST_VERSION` | `28` | `runtime-environment-v1` | Ancla de versión |
| `DEFAULT_RUNTIME_TARGET` | `33` | `production` | Valor **por ausencia**, no fallback silencioso |
| `PRODUCTION_REF` | `35` | `uvggszuvxdrdbaaedqyr` | Público |
| `QA_ALLOWED_REF` | `37` | `lbabocnkvdxjuddbaarn` | Público; además es la segunda llave |
| `RUNTIME_ENVIRONMENTS.production` | `47-51` | URL `https://uvggsz…supabase.co` · `allowedInProductionBuild: true` | Verificado **contra** el contrato (prueba 0b) |
| `RUNTIME_ENVIRONMENTS.qa` | `52-56` | URL `https://lbabo…supabase.co` · `allowedInProductionBuild: false` | El QA no puede sellarse en un build de producción |

Variables de configuración, por nombre y consumidor:

| Variable | Consumidor | Ámbito | Secreto |
|---|---|---|---|
| `RUNTIME_TARGET` | resolver + guard de build | host | No |
| `QA_ALLOWED_REF` | resolver | host | No |
| `VITE_SUPABASE_URL` / `SUPABASE_URL` | resolver | host | No |
| `VITE_SUPABASE_ANON_KEY` / `SUPABASE_ANON_KEY` | resolver (se valida y se descarta) | host → `apikey` del bearer | No (clave anon) |
| `SUPABASE_SERVICE_ROLE_KEY` | `route.ts:110` | **sólo servidor** | **Sí** |

Ningún secreto está en el manifiesto: sólo refs y URLs, que ya viajan en cualquier
petición a Supabase.

---

## 4 · §D — Matriz fail-closed (cada fila es una prueba que corre)

| Escenario | Resultado exigido | Prueba | Estado |
|---|---|---|---|
| Production, ref correcto, sin variable | `ok`, `target=production`, `source=default` | 1a | PASS |
| Production explícito | `ok`, `source=explicit` | 1b | PASS |
| QA autorizado (doble llave + URL + clave del QA) | `ok`, `target=qa` | 2a | PASS |
| Ref desconocido / tercer proyecto | `url_mismatch` → 503 | 3c | PASS |
| Objetivo desconocido (`staging`, `QA`, `qa `) | `unknown_target` → 503 / build falla | 3a, 0c, 8c | PASS |
| QA sin segunda llave | `qa_not_authorized` → 503 | 3b, 4c | PASS |
| Entorno ausente | Production por defecto; sin URL/clave → 503 (`key_missing`) | 7b | PASS |
| Ref inyectado desde el cliente | Se ignora: la URL sale del host; 0 parámetros de ref | 4a, 4b | PASS |
| Clave de otro proyecto | `key_ref_mismatch` / `service_role_key_rejected` | 3d, 6c | PASS |
| Clave con rol privilegiado | `key_not_anon` | 3e | PASS |

---

## 5 · §E — Sesión de auth: qué se certifica y qué no

### 5.1 · Lo que se certifica

- **El desajuste de entorno ya no puede producir un `BACKEND_NOT_READY` falso.**
  Con QA autorizado, el endpoint compone y llega a la etapa de identidad: pide
  `${QA_URL}/auth/v1/user` y responde `401 AUTH_REQUIRED` — no `503`. Medido en
  la prueba 6a, con `fetch` instrumentado y sin red.
- **Sin autorización, no hay red.** Con `RUNTIME_TARGET=qa` y sin
  `QA_ALLOWED_REF`, la respuesta es 503 y el `fetch` registra **0** llamadas
  (prueba 6b).
- **Production no se mueve.** Un Production bien configurado compone igual que
  antes (7a); sin configuración sigue en 503 (7b); con la URL del QA sigue
  denegando (7c); y el validador del contrato sigue aceptando sólo Production
  (7d).

### 5.2 · Lo que falta, exactamente — y por qué no se hizo

Una sesión end-to-end real contra el QA necesita, además del entorno, tres
entradas que **no existen en este repo** y que este gate no puede producir:

| # | Qué falta | Evidencia | Quién lo desbloquea |
|---|---|---|---|
| 1 | **Autorización para crear (o confirmar) un usuario en el QA** | `NO crear usuarios QA sin autorización` (brief). **No se creó ninguno.** Sin una identidad no hay sesión que certificar | Owner |
| 2 | **Adaptador de sesión en cliente** | `auth.*` = `AVAILABLE_AFTER_BOUNDED_FIX`, `available:false`; la composición de producción sigue siendo `createUnavailablePorts()` (`src/v2/runtime.tsx:21-23`) | Engineering + gate de auth |

La **clave anon del QA no falta**: existe en `.env.qa-temp.local` (no versionado,
fuera de `approved/`), con `role=anon` y `ref=lbabocnkvdxjuddbaarn`, y está
**verificada hoy** contra el proyecto (§5.3). Lo que el manifiesto del contrato
declara `provided: false` sigue siendo cierto para el repo; lo que no era cierto
es que la clave no existiera.

Y una tercera, estructural: **el contrato congelado acepta sólo Production**
(`runtime.ts:107-119`). Cualquier camino de cliente que valide por ahí rechazará
el QA hasta que engineering revise `design.2`. Este gate **no** lo toca: la
prohibición es explícita y el dueño del contrato no es el agente.

### 5.3 · Lo que sí se midió del QA temporal (sin SQL, sin mutación, sin usuarios)

- `lbabocnkvdxjuddbaarn.supabase.co` → **A** `104.18.38.10`, `172.64.149.246`
  (Cloudflare). **Sin registro AAAA.**
- `GET /auth/v1/health` **sin** `apikey` → **401** «No API key found in request»:
  GoTrue está vivo.
- `GET /auth/v1/settings` **con** el `apikey` del `.env.qa-temp.local` → **200**,
  8 claves de configuración. ⇒ **la clave anon del QA es válida para este
  proyecto**; falta la identidad, no la clave.
- `GET /auth/v1/user` **sin** token de usuario → **401**
  `{"code":401,"error_code":"no_authorization"}` ⇒ el endpoint de identidad responde
  como debe; un bearer inválido es `AUTH_REQUIRED`, exactamente lo que mide la
  prueba 6a.
- `db.lbabocnkvdxjuddbaarn.supabase.co` → **sólo AAAA**
  (`2600:1f18:16e0:2800::6dca`), **sin registro A** ⇒ el canal SQL directo sigue
  siendo el bloqueo ya registrado; se pega a mano.

Es decir: la premisa antigua «el QA sólo publica IPv6» era **correcta para la
base de datos y falsa para la API**. La primera se mantiene; la segunda se
corrige aquí. Ninguna clave se copió a ningún sitio: se leyó del fichero local y
sólo se usó como cabecera.

Nota: ninguna de estas llamadas es SQL y ninguna muta estado; son `GET`.

---

## 6 · §F — Puente bearer de foto

| Pieza | Archivo:línea | Antes | Después |
|---|---|---|---|
| Endpoint que valida el bearer | `src/server/photo/handler.ts:224-233` | Usa `deps.supabaseUrl` + `anonKey` | Igual, pero con la URL **resuelta** (QA funciona bajo doble llave) |
| Composición del servidor | `src/server/photo/route.ts:86-127` | URL/clave del host sin allowlist | Resolver con allowlist cerrada |
| Puente de token en cliente | `src/v2/photo-ports.ts:23-31` | `photoRuntimeAccessToken()` siempre `null` | **Igual**: el override del entorno no escribe tokens |
| Productor del token | — | **No existe**: `setPhotoRuntimeAccessToken` tiene **0 llamadas** en todo el repo | Igual |

Conclusión: `PHOTO_BEARER_QA_PATH = GAP` **en el cliente**, y no por el entorno.
El servidor está listo; el eslabón que falta es el que escribe el token, que es
el adaptador de `auth.getState` (pieza §5.2.2). No se cambió nada del contrato de
foto: no hay necesidad probada.

---

## 7 · §G — Las nueve pruebas

| # | Prueba exigida | Cómo se midió | Resultado |
|---|---|---|---|
| 1 | Production aceptado | unitario: 1a/1b/1c | PASS |
| 2 | QA autorizado aceptado | unitario: 2a/2b (URL comparada entera) | PASS |
| 3 | Ref desconocido rechazado | unitario: 3a-3e, 0c, 8c | PASS |
| 4 | El cliente no elige proyecto arbitrario | 4a (la petición no mueve la URL), 4b (el tipo de entrada no declara `ref`; la ruta no lee `searchParams` ni cabeceras) | PASS |
| 5 | Sin `service_role` en el navegador | 5a-5d + barrido del artefacto (§7.1) | PASS (con R3) |
| 6 | Operación de auth sin `BACKEND_NOT_READY` falso bajo QA | 6a/6b/6c, con `fetch` instrumentado | PASS |
| 7 | Production sin cambios | 7a-7d + suite completa | PASS |
| 8 | Build | `vite build` OK; guard falla con `qa` y con valor desconocido | PASS |
| 9 | Suite completa | 60 archivos · **770/770** | PASS |

Typecheck: `tsgo --noEmit` → **0 errores**.

### 7.1 · Barrido del artefacto (build de este gate)

| Cadena | `.output/public` | `.output/server` |
|---|---|---|
| `RUNTIME_TARGET` | **0** | presente (servidor) |
| `QA_ALLOWED_REF` | **0** | presente (servidor) |
| `uvggszuvxdrdbaaedqyr` | **0** | presente |
| `lbabocnkvdxjuddbaarn` | 1 archivo: `assets/runtime-*.js` — **texto de evidencia de `capabilities.json:740`, preexistente** | presente |
| `service_role` | 1 archivo, mismo origen (`physicalSubstrate`, `capabilities.json:807`) | presente |

El módulo nuevo **no entra en el bundle del cliente**: lo importa sólo el
servidor. Los dos literales que sí aparecen son anteriores a este gate y no son
claves.

---

## 8 · Cambios por archivo

| Archivo | Clase | Qué |
|---|---|---|
| `src/shared/runtime-environment.ts` | **nuevo** (158 líneas) | Manifiesto `runtime-environment-v1`, resolver fail-closed, regla de build |
| `src/server/photo/route.ts` | editado (127 líneas) | Resolver el entorno; `reason` aditivo en el 503; `deps` inyectable |
| `vite.config.ts` | editado | Guard de build (sólo `apply: 'build'`) |
| `src/test/runtime-environment.test.ts` | **nuevo** (377 líneas) | 32 pruebas: las 9 del gate y sus casos negativos |

`src/contracts/**`: **0 bytes modificados**. `src/v2/**`: **0 bytes
modificados**. Backend remoto, Supabase, Production, QA: **0 cambios**.

---

## 9 · Riesgos residuales

- **R1 · El cliente sigue siendo Production-only.** `validatePublicEnvironment`
  rechaza QA por diseño. Mientras engineering no revise `design.2`, ninguna
  sesión de navegador puede validar un entorno QA. Es deliberado y está
  declarado.
- **R2 · El puente del bearer no tiene productor.** `setPhotoRuntimeAccessToken`
  tiene 0 llamadas. El override no lo arregla: falta el adaptador de sesión.
- **R3 · La cerradura por literal no es viable.** `service_role` y el ref del QA
  ya viajan al bundle dentro de `capabilities.json` (texto de evidencia, previo).
  Por eso lo que se prueba es «sin material de clave» (`5a2`), no «sin la
  palabra». La prueba 5a cubre sólo módulos `.ts/.tsx`.
- **R4 · Endurecimiento de Production en el camino de mala configuración.** Antes,
  una URL con barra final o una clave anon no-JWT componían y fallaban después
  (401/404); ahora se deniega en composición (503 con `reason`). Ningún
  despliegue correcto cambia; los mal configurados cambian el **código** de
  error, no el resultado. Se declara como tightening intencional.
- **R5 · `sb_publishable_*` sigue rechazado.** El manifiesto ya lo dice: exige
  revisión explícita del validador. No se hizo.
- **R6 · El guard de build protege el futuro, no el presente.** Hoy el cliente no
  lee `RUNTIME_TARGET`; el guard existe para el día en que exista un adaptador.
- **R7 · Certificación end-to-end no ejecutada.** Sin autorización para tener una
  identidad de QA y sin adaptador de sesión en cliente, no hay sesión real que
  certificar. No se intentó. La única credencial usada fue la anon, en `GET`.

---

## 10 · Salida

```
AUTH_ENV_QA_OVERRIDE                  = PASS
QA_PROJECT_REF_ACCEPTED               = YES
QA_PROJECT_REF_ACCEPTED_SCOPE         = SERVER_RUNTIME_ONLY
PRODUCTION_DEFAULT_PRESERVED          = YES
ARBITRARY_REF_REJECTED                = YES
SERVICE_ROLE_BROWSER_EXPOSURE         = NO
AUTH_BACKEND_NOT_READY_FALSE_POSITIVE = FIXED
PHOTO_BEARER_QA_PATH                  = GAP
REAL_QA_AUTH_USERS_REQUIRED           = YES
REMOTE_SQL_EXECUTED                   = NO
PRODUCTION_CHANGED                    = NO
DEPLOY                                = NO
```

**VEREDICTO: `V2_AUTH_ENV_QA_OVERRIDE_READY`**

READY está acotado al **override**: existe, es fail-closed, está probado y
sellado en build. No significa que una sesión QA funcione hoy:
`AUTH_BACKEND_NOT_READY_FALSE_POSITIVE = FIXED` quiere decir que la clase «se
rechaza QA porque el entorno sólo conoce Production» ya no puede producirse en el
servidor; el `BACKEND_NOT_READY` que sigue saliendo de `auth.*` es **verdadero**
(no hay adaptador y la capacidad no está certificada).

**STOP.**
