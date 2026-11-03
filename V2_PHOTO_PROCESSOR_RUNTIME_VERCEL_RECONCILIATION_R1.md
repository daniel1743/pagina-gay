# V2 · Runtime del procesador de fotos — reconciliación con Vercel

```
GATE_ID  = V2_MORADO_PREFLIGHT_R3_AND_PHOTO_RUNTIME_VERCEL_RECONCILIATION_R1 · FASE B
FECHA    = 2026-10-30
ROL      = AGENTE 2 MORADO — SUPABASE / BACKEND / PHOTO PIPELINE
MODO     = LOCAL + READ_ONLY DESIGN (nada desplegado, nada instalado)
```

**Esta R1 sustituye la recomendación de la Fase B anterior.** Aquel documento eligió
`CLOUDFLARE_CRON_TRIGGER_POLL` porque el único artefacto de build que existía apuntaba a
Workers. Con `DEC-INFRA-01 = RESOLVED_VERCEL`, ese artefacto es una **divergencia temporal
del build**, no la arquitectura. El diseño se rehace contra Vercel/Node.

```
FINAL_HOST_AUTHORITY             = VERCEL
CLOUDFLARE_RUNTIME_RECOMMENDATION = SUPERSEDED
```

---

## §1 · Recon: qué hay de cierto en el stack, mirando a Vercel

| # | hecho | evidencia |
|---|---|---|
| 1 | Nitro 3.0.260603-beta trae un preset **`vercel` de primera clase**: salida `.vercel/output` (Build Output API), función `__server.func`, despliegue `npx vercel deploy --prebuilt` | `node_modules/nitro/dist/_presets.mjs:1636-1701` |
| 2 | Ese preset **sabe declarar crons**: con `scheduledTasks` + `experimental.tasks`, escribe `crons` en `vercel.json` apuntando a `/_vercel/cron` (ruta configurable con `vercel.cronHandlerRoute`) | `_presets.mjs:1468-1472`; `presets/vercel/runtime/cron-handler.mjs` |
| 3 | El handler de cron exige la cabecera **`x-vercel-cron-schedule`** y devuelve 400 sin ella | `cron-handler.mjs:16-19` |
| 4 | La autenticación del handler es **opcional**: si `CRON_SECRET` no está definido, **no pide credencial** | `cron-handler.mjs:6-15` |
| 5 | `runTask` deduce duplicados **sólo dentro del mismo proceso** (`__runningTasks__`); dos invocaciones en instancias distintas no se ven | `runtime/internal/task.mjs:13-18` |
| 6 | Nitro también soporta **Vercel Queues** con `@vercel/queue` (no instalado) | `_presets.mjs:1666-1688`, `vercel/runtime/queue.dev.mjs` |
| 7 | El build canónico de hoy sale `cloudflare-module` porque el wrapper **mezcla** `defaultPreset: "cloudflare-module"` **debajo** de las opciones del usuario (`...userNitroOpts`), así que un `nitro: { preset: "vercel" }` explícito **gana** fuera del sandbox | `@lovable.dev/vite-tanstack-config/dist/index.cjs:1208-1212`, `:1232-1239` |
| 8 | Dentro del sandbox de Lovable se **borra** `defaultPreset` y se **fuerza** `preset = "cloudflare-module"`; además `NITRO_PRESET`/`SERVER_PRESET` se ignoran | `index.cjs:1213-1232` |
| 9 | El servidor ya tiene el patrón exacto para rutas server-only antes del SSR (`maybeHandleAssistantRequest`, `maybeHandlePhotoRequest`) con `env` y clave de servicio validada | `src/server.ts`; `src/server/photo/route.ts:86-127` |
| 10 | El acceso a Supabase es por HTTP (REST/Storage); no hay driver Postgres en el árbol | `src/server/photo/handler.ts`, `derivative/supabase-io.ts` |
| 11 | El procesador ya expone el sondeo: `listProcessing` (REST `state=eq.processing`) y `pollProcessingJobs(deps, limit)` | `derivative/supabase-io.ts:192`; `derivative/processor.ts` |
| 12 | El diseño original de blur ya asumía **Vercel + Node + sharp** | `NITRO_SHARP_DESIGN.md` (preservado), cabecera |

**Consecuencia del punto 7-8:** el preset Vercel **no está al alcance del build actual por
configuración**: hace falta declarar `nitro: { preset: "vercel" }` en `vite.config.ts`
(cambio de código, no hecho) y construir fuera del sandbox. Eso es un requisito del gate de
infraestructura, no de la foto.

---

## §2 · Opciones de runtime para el procesador en Vercel

`VERCEL_RUNTIME_OPTIONS_FOUND = 6`.

### A · Vercel Cron → endpoint propio server-only (`/api/photo/process`)

| columna | valor |
|---|---|
| `LONG_LIVED_PROCESS_REQUIRED` | NO — cada tick procesa lo que cabe en su invocación |
| `SUPPORTED_BY_TARGET` | SÍ |
| `CRON_SUPPORTED` | SÍ (cron de Vercel apuntando a una ruta nuestra) |
| `MAX_EXECUTION_MODEL` | acotado por `maxDuration` de la función; los valores exactos dependen del plan del proyecto y **no se verificaron aquí** |
| `SERVICE_ROLE_SERVER_ONLY` | SÍ — `env` de la función; nunca bundle de cliente |
| `SHARP_COMPATIBILITY` | SÍ (runtime Node; ver §6) |
| `CONCURRENCY_MODEL` | varias invocaciones pueden solaparse; sin exclusión mutua del runtime |
| `RETRY_MODEL` | el reintento es el **siguiente tick**; la idempotencia la da el contrato (`photo_set_derivative`) |
| `IDEMPOTENCY` | por estado de fila + upsert de objeto + RPC serial |
| `FAIL_CLOSED` | SÍ — sin motor o sin clave, no se activa nada |
| `COST_CLASS` | bajo: una invocación por minuto, trabajo acotado por tick |
| `NEW_INFRA_REQUIRED` | proyecto Vercel nuevo + `CRON_SECRET` (ambos ya previstos en DEC-INFRA-01) |
| `DEPLOY_COMPLEXITY` | baja: un `vercel.json` `crons` + una ruta en `src/server.ts` |
| `LOCK_IN` | bajo (Vercel Cron es estándar de la plataforma; la lógica es nuestra) |
| `FIT_WITH_EXISTING_PROCESSOR` | **total** — reutiliza `pollProcessingJobs` sin tocar el procesador |

### B · Vercel Cron → `scheduledTasks` de Nitro (`/_vercel/cron`)

| columna | valor |
|---|---|
| `LONG_LIVED_PROCESS_REQUIRED` | NO |
| `SUPPORTED_BY_TARGET` | SÍ, **condicionado** a dos supuestos no verificables sin desplegar: que Vercel envíe `x-vercel-cron-schedule` y que el wrapper deje pasar `nitro.scheduledTasks` + `experimental.tasks` |
| `CRON_SUPPORTED` | SÍ (Nitro escribe `vercel.json`) |
| `MAX_EXECUTION_MODEL` | el de la función |
| `SERVICE_ROLE_SERVER_ONLY` | SÍ |
| `SHARP_COMPATIBILITY` | SÍ |
| `CONCURRENCY_MODEL` | `Promise.all` de las tareas del cron; dedupe **sólo por proceso** (hecho 5) |
| `RETRY_MODEL` | el de A |
| `IDEMPOTENCY` | igual que A |
| `FAIL_CLOSED` | SÍ, pero la ruta queda **abierta si `CRON_SECRET` no está definido** (hecho 4) |
| `COST_CLASS` | bajo |
| `NEW_INFRA_REQUIRED` | proyecto Vercel + `CRON_SECRET` **obligatorio** |
| `DEPLOY_COMPLEXITY` | media: depende de opciones del wrapper que hoy no se comprueban |
| `LOCK_IN` | medio (convención interna de Nitro + cabecera de Vercel) |
| `FIT_WITH_EXISTING_PROCESSOR` | buena, pero envuelta en la capa de tareas de Nitro |

### C · Ejecución en segundo plano dentro de la invocación (`waitUntil` / Fluid)

| columna | valor |
|---|---|
| `LONG_LIVED_PROCESS_REQUIRED` | NO como modelo propio; depende de la vida de la invocación |
| `SUPPORTED_BY_TARGET` | SÍ para trabajo corto tras responder; **NO** como sustituto de un disparador |
| `CRON_SUPPORTED` | NO |
| `MAX_EXECUTION_MODEL` | el mismo de la invocación: al terminar, lo pendiente se pierde |
| `SERVICE_ROLE_SERVER_ONLY` | SÍ |
| `SHARP_COMPATIBILITY` | SÍ |
| `CONCURRENCY_MODEL` | indistinguible del anterior |
| `RETRY_MODEL` | ninguno |
| `IDEMPOTENCY` | la del contrato |
| `FAIL_CLOSED` | SÍ |
| `COST_CLASS` | bajo |
| `NEW_INFRA_REQUIRED` | no |
| `DEPLOY_COMPLEXITY` | baja |
| `LOCK_IN` | bajo |
| `FIT_WITH_EXISTING_PROCESSOR` | parcial: sirve para **acelerar** una tarea ya disparada, no para disparar |

### D · Worker externo (contenedor/VM con proceso persistente)

| columna | valor |
|---|---|
| `LONG_LIVED_PROCESS_REQUIRED` | SÍ |
| `SUPPORTED_BY_TARGET` | NO — no hay producto de proceso persistente dentro de Vercel; sería infraestructura **fuera** de Vercel |
| `CRON_SUPPORTED` | no aplica |
| `MAX_EXECUTION_MODEL` | continuo |
| `SERVICE_ROLE_SERVER_ONLY` | SÍ |
| `SHARP_COMPATIBILITY` | SÍ |
| `CONCURRENCY_MODEL` | propio |
| `RETRY_MODEL` | propio |
| `IDEMPOTENCY` | la del contrato |
| `FAIL_CLOSED` | SÍ |
| `COST_CLASS` | alto: host 24/7 |
| `NEW_INFRA_REQUIRED` | **SÍ**: host, secretos, supervisión, parches |
| `DEPLOY_COMPLEXITY` | alta |
| `LOCK_IN` | alto |
| `FIT_WITH_EXISTING_PROCESSOR` | total, pero es la única opción que contradice DEC-INFRA-01 si se usa para el disparador |

### E · Listener persistente de `pg_notify`

| columna | valor |
|---|---|
| `LONG_LIVED_PROCESS_REQUIRED` | **SÍ** |
| `SUPPORTED_BY_TARGET` | **NO** — las funciones existen por invocación; no hay proceso que mantenga un `LISTEN` entre peticiones |
| `CRON_SUPPORTED` | no aplica |
| `MAX_EXECUTION_MODEL` | — |
| `SERVICE_ROLE_SERVER_ONLY` | SÍ |
| `SHARP_COMPATIBILITY` | SÍ |
| `CONCURRENCY_MODEL` | — |
| `RETRY_MODEL` | — (la conexión muere con la invocación) |
| `IDEMPOTENCY` | — |
| `FAIL_CLOSED` | — |
| `COST_CLASS` | — |
| `NEW_INFRA_REQUIRED` | sería la opción D disfrazada |
| `DEPLOY_COMPLEXITY` | alta |
| `LOCK_IN` | alto |
| `FIT_WITH_EXISTING_PROCESSOR` | ninguno: el procesador no necesita el aviso, necesita las filas |

### F · Vercel Queues (Nitro + `@vercel/queue`) — encontrada en el stack

| columna | valor |
|---|---|
| `LONG_LIVED_PROCESS_REQUIRED` | NO |
| `SUPPORTED_BY_TARGET` | SÍ, pero **exige instalar** `@vercel/queue` (prohibido en este gate) |
| `CRON_SUPPORTED` | no aplica: el productor sería el cron de A, leyendo filas para encolar |
| `MAX_EXECUTION_MODEL` | el de la función consumidora |
| `SERVICE_ROLE_SERVER_ONLY` | SÍ |
| `SHARP_COMPATIBILITY` | SÍ |
| `CONCURRENCY_MODEL` | del broker |
| `RETRY_MODEL` | bueno (reintentos y DLQ) |
| `IDEMPOTENCY` | del contrato |
| `FAIL_CLOSED` | SÍ |
| `COST_CLASS` | medio |
| `NEW_INFRA_REQUIRED` | cola + dependencia |
| `DEPLOY_COMPLEXITY` | media-alta |
| `LOCK_IN` | alto |
| `FIT_WITH_EXISTING_PROCESSOR` | buena, pero añade un componente entre la fila y el procesador |

---

## §3 · Recomendación

```
RECOMMENDED_PHOTO_RUNTIME = VERCEL_CRON_TO_SERVER_ONLY_POLL_ENDPOINT   (opción A)
```

Motivo, en orden de peso: (1) es la única que no depende de una cabecera ni de una
convención que no se puede comprobar sin desplegar; (2) permite exigir `CRON_SECRET`
**siempre** — la opción B deja la ruta abierta cuando la variable no existe, y una ruta que
procesa fotos con `service_role` no puede depender de que alguien se acuerde de definir una
variable; (3) reutiliza el procesador y el patrón de `src/server.ts` sin capas nuevas;
(4) no añade infraestructura fuera de Vercel.

La opción B queda como **alternativa equivalente** si el gate de despliegue confirma la
cabecera y acepta `CRON_SECRET` como obligatorio. Las opciones C, D, E y F quedan
documentadas, no elegidas.

---

## §4 · Flujo de sondeo (sin reescribir el procesador)

```
Vercel Cron (1/min)
        │  Authorization: Bearer $CRON_SECRET
        ▼
/api/photo/process · server-only, antes del SSR (patrón de src/server.ts)
        │  1. si CRON_SECRET no existe → 503 (fail-closed, nunca abierto)
        │  2. compara bearer en tiempo constante; si no coincide → 401
        │  3. resuelve entorno y valida que la clave es service_role del proyecto correcto
        ▼
pollProcessingJobs(deps, N)      ← ya existe: REST state=eq.processing, orden created_at.asc
        ▼
processPhotoJob(payload, deps)   ← ya existe: 13 pasos, fail-closed
        ▼
photo_set_derivative / photo_fail  ← únicas escrituras; el resto es lectura
        ▼
resumen JSON (ids, estados, códigos) — sin rutas, sin bytes, sin clave
```

`POLLING_MODEL = READY`: el procesador **no se toca**. El endpoint es envoltorio; la lógica,
los códigos de fallo y los límites ya están probados (42/42).

**Presupuesto por tick:** `N` filas acotado (propuesta: 5) y una comprobación de tiempo
restante antes de empezar cada fila, porque `maxDuration` depende del plan. El procesador ya
devuelve `retryable` cuando no puede seguir; una fila no procesada **no** se marca como
fallida.

### Casos que el diseño resuelve conceptualmente

| caso | resolución | garantía real |
|---|---|---|
| `duplicate invocation` | dos ticks procesan la misma fila: `photo_set_derivative` es serial (retira la `ready` anterior y lanza `PHOTO_VERSION_CHANGED`); la segunda cae en `skip` | sí, por el contrato |
| `concurrent cron` | igual que duplicado; no hay exclusión mutua del runtime y **no se finge que la haya** | sí |
| `job already processing` | es el estado normal del sondeo; el gate de estado lo acepta y avanza | sí |
| `version changed` | la fila dejó `processing` entre la lectura y el RPC → `PHOTO_VERSION_CHANGED` → `skip` | sí |
| `failed version` | `failed` no se resucita: el reintento es `version_no+1` | sí |
| `retryable engine error` | no escribe nada; la fila sigue `processing` y el siguiente tick la recoge | **sin techo de intentos**: falta una política (§7) |
| `process timeout` | la invocación muere; la fila queda `processing`; el escaneo de huérfanos la marca `stale_processing` con `created_at` como cota superior | sí, pero sin señal de reintento |
| `partial upload` | el objeto se escribe con *upsert* por ruta; un objeto sin fila lo detecta el escaneo (`derivative_without_live_version`) | sí |
| `crash after upload before RPC` | mismo caso: objeto presente, fila `processing`; el siguiente tick reprocesa y *upserta* | sí |
| `restart` | no hay estado que restaurar; el cron es del scheduler, no nuestro | sí |

**Lo que el contrato no tiene y este diseño no inventa:** contador de intentos,
`processing_since`, ni un `claim` atómico. Sin ellos, dos ticks simultáneos hacen trabajo
duplicado (inofensivo) y una fila con motor roto se reintenta indefinidamente.

---

## §5 · `pg_notify` contra Vercel

```
PG_NOTIFY_DIRECT_LISTENER = NOT_VIABLE
```

No es una conclusión heredada de Cloudflare: es la misma razón, verificada contra el target
nuevo. Vercel ejecuta funciones por invocación, con una duración máxima acotada y sin
producto de proceso persistente. Un `LISTEN` vive mientras vive la conexión; al terminar la
invocación la conexión muere y los avisos emitidos en ese hueco **se pierden** (NOTIFY no
guarda histórico). Mantener el listener exigiría la opción D —infraestructura fuera de
Vercel—, que contradice DEC-INFRA-01.

`photo_activate` sigue emitiendo `pg_notify('photo_processing', …)`: queda como **pista**
para un futuro consumidor persistente y no se borra. La fuente de verdad es
`profile_photo_versions.state = 'processing'`.

**Latencia visible al usuario: hasta un tick de cron.** Debe aceptarse por escrito, porque
es lo único del diseño que el usuario final nota.

---

## §6 · Motor de blur en Vercel/Node

```
SHARP_SUPPORTED_BY_TARGET = YES
BLUR_RECIPE_CONTRACT      = PROPOSED_ONLY
BLUR_RECIPE_APPROVAL_REQUIRED = YES
DEPENDENCY_INSTALL        = NO
```

En el runtime **Node** de Vercel `sharp` es viable: es un módulo nativo con binario para
`linux-x64`, la plataforma de las funciones. El diseño original ya lo asumía (Vercel + Node +
sharp).

| impacto | valor |
|---|---|
| `SHARP_SUPPORTED_BY_TARGET` | **YES** (runtime Node; no aplica a Edge) |
| `PACKAGE_SIZE_IMPACT` | **UNKNOWN sin instalar** — sharp arrastra libvips y un binario por plataforma; el tamaño real del paquete desplegado hay que medirlo, no estimarlo |
| `NATIVE_BINARY_IMPACT` | SÍ: binario de plataforma. El bundler tiene que **externalizarlo** (no inlinearlo); con el preset `cloudflare` actual sería inviable, lo que refuerza que el preset debe cambiar antes de instalar |
| `BUILD_IMPACT` | el paquete de la función crece y el árbol de dependencias gana un nativo; el build del cliente no cambia |
| `COLD_START_IMPACT` | **UNKNOWN**: un paquete mayor suele enfriar más lento; medirlo con el artefacto real |
| `SERVER_ONLY_PROOF` | ya existe la frontera: `SUPABASE_SERVICE_ROLE_KEY` aparece 0 veces en `.output/public` y sólo en el bundle del servidor; `src/server/**` está bloqueado al cliente. `sharp` entra por el mismo carril y **nunca** debe importarse desde `src/` de cliente ni desde `src/shared/` |

No se instaló nada y `package.json` no se tocó.

---

## §7 · Lo que tiene que decidir el owner (en términos de producto)

La ingeniería elige la implementación; el owner decide **qué ve y qué garantiza** el
producto. Lo que hay que aprobar, sin nombrar librerías:

1. **Aspecto del derivado.** Hoy la propuesta recorta 720×720 con encuadre hacia la persona
   (`attention`) y aplica un desenfoque fuerte, sin metadatos. ¿Es ese el aspecto aceptado?
   ¿O se prefiere un recorte centrado, que puede dejar a la persona descentrada?
2. **Irreversibilidad.** La promesa es que de la foto desenfocada **no se reconstruye** la
   original. ¿Se acepta que el derivado sea el único visible hasta el reveal, y que el
   original nunca se sirva sin autorización explícita?
3. **Calidad mínima.** ¿Se exige un mínimo de resolución (p. ej. 320×320) por debajo del cual
   la foto se rechaza, y un máximo por encima del cual se rechaza por coste?
4. **Comportamiento ante fallo.** Si el motor no puede procesar, ¿la foto se queda
   «procesando» (reintentos silenciosos) o se marca «fallida» y se le pide al usuario otra?
   Sin techo de intentos, «procesando» puede ser eterno.
5. **Tiempo de espera perceptible.** ¿Es aceptable que la foto tarde hasta un minuto en
   quedar lista?

Además, dos decisiones de esquema que **no** son de ingeniería: política de intentos
(columna nueva o ventana por `created_at`) y si un derivado antiguo se purga al cambiar de
receta.

---

## §8 · Qué falta para que esto funcione (nada de esto se hizo)

| # | falta | tipo |
|---|---|---|
| 1 | `nitro: { preset: "vercel" }` en `vite.config.ts` y build fuera del sandbox | cambio de build |
| 2 | Endpoint `/api/photo/process` en `src/server.ts` + `CRON_SECRET` obligatorio | código |
| 3 | `vercel.json` con `crons` apuntando al endpoint | configuración |
| 4 | Proyecto Vercel nuevo, root `v2-integration/approved` | infraestructura |
| 5 | Instalar el motor y medir paquete, binario y cold start | dependencia |
| 6 | Aprobar la receta en términos de producto (§7) | owner |
| 7 | Política de intentos | contrato/esquema |
| 8 | Desplegar y procesar una foto real de punta a punta | **gate aparte** |

---

## §9 · Límites honestos

1. **Nada de esto está probado en el target.** No hay build Vercel, ni función, ni cron, ni
   una sola foto procesada en Vercel. Todo es diseño verificable contra el código instalado.
2. **Los límites de ejecución de Vercel no se verificaron**: `maxDuration`, frecuencia de
   cron y cupo dependen del plan del proyecto y no se comprobaron aquí. Cualquier cifra
   concreta sería inventada.
3. **La cabecera `x-vercel-cron-schedule` no se puede comprobar offline.** Si el gate de
   despliegue confirma que Vercel la envía, la opción B pasa a ser equivalente a la A; si no,
   B simplemente devuelve 400 y no procesa nada. Por eso se recomienda A.
4. **El preset Vercel no está al alcance del build actual** sin cambiar `vite.config.ts`.
   Mientras no se cambie, cualquier build sigue saliendo para Workers.
5. **Sin motor no hay derivado.** Aun con endpoint y cron, cada fila acabaría en
   `retryable(engine_unavailable)`: el procesador se niega a activar nada sin blur. El
   trabajo pendiente es el motor, no el disparador.

---

## OUTPUT

```
FINAL_HOST_AUTHORITY              = VERCEL
CLOUDFLARE_RUNTIME_RECOMMENDATION = SUPERSEDED
VERCEL_RUNTIME_OPTIONS_FOUND      = 6
RECOMMENDED_PHOTO_RUNTIME         = VERCEL_CRON_TO_SERVER_ONLY_POLL_ENDPOINT
PG_NOTIFY_DIRECT_LISTENER         = NOT_VIABLE
POLLING_MODEL                     = READY
SHARP_SUPPORTED_BY_TARGET         = YES
BLUR_RECIPE_CONTRACT              = PROPOSED_ONLY
BLUR_RECIPE_APPROVAL_REQUIRED     = YES
DEPENDENCY_INSTALL                = NO
PHOTO_PROCESSOR_RUNTIME_CANDIDATE = PARTIAL
PHOTO_PROCESSING_CONSUMER_RUNTIME = NOT_DEPLOYED
QA_EXECUTED                       = NO
PRODUCTION_EXECUTED               = NO
SQL_REMOTE_EXECUTED               = NO
PRODUCTION_CHANGED                = NO
VERCEL_CHANGED                    = NO
DEPLOY                            = NO
VERDICT = V2_MORADO_PREFLIGHT_R3_AND_PHOTO_RUNTIME_VERCEL_RECONCILIATION_PARTIAL
```
