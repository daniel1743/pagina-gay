# V2 · Candidato de runtime del procesador de fotos

```
GATE_ID   = V2_MORADO_PREFLIGHT_R2_AND_PHOTO_RUNTIME_CANDIDATE_R1 · FASE B
FECHA     = 2026-10-30
ROL       = AGENTE 2 MORADO — SUPABASE / BACKEND / PHOTO PIPELINE
MODO      = LOCAL + OFFLINE ONLY (diseño; nada desplegado)
PRECEDE   = V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R2_SEAL.md (sellado antes de empezar)
```

El consumidor de `pg_notify('photo_processing')` ya existe y está probado en local
(`src/server/photo/derivative/`, 42/42). Lo que no existe es **un host donde pueda
correr**. Este documento determina qué hosts existen de verdad en el stack, qué puede
hacer cada uno, y qué falta para que el procesador sea ejecutable.

---

## §1 · Recon: qué hay realmente en el stack

Nada de esto es una preferencia: cada fila tiene archivo.

| # | hecho | evidencia |
|---|---|---|
| 1 | El frontend canónico se construye con **Nitro 3.0.260603-beta** y preset **`cloudflare-module`** | `.output/nitro.json` (`preset`, `serverEntry`, `deployConfig: true`) |
| 2 | El servidor es un **Worker de Cloudflare**: exporta `fetch(request, env, ctx)` y nada más | `src/server.ts` (`export default { async fetch(...) }`) |
| 3 | No hay `scheduled`, ni `queue`, ni `startup`, ni sockets, ni `connect()` en el servidor | `grep` sobre `src/server.ts` y `src/server/**` → 0 coincidencias |
| 4 | El despliegue se hace con **wrangler** sobre un `wrangler.json` **generado en cada build** | `.output/server/wrangler.json`; `.wrangler/deploy/config.json` apunta a él; `nitro.json.commands.deploy = npx wrangler --cwd ./ deploy` |
| 5 | El Worker configurado no declara **ningún** cron, cola ni Durable Object | `.output/server/wrangler.json`: sólo `assets`, `main`, `compatibility_flags: ["nodejs_compat"]`, `no_bundle`, `rules` |
| 6 | Nitro **sí sabe** declarar crons: `scheduledTasks` + `experimental.tasks` → escribe `triggers.crons` | `node_modules/nitro/dist/_presets.mjs:515-521` |
| 7 | El acceso a Supabase es **por HTTP** (REST/Storage), no por driver Postgres | `src/server/photo/handler.ts`: `/rest/v1/…`, `/storage/v1/…` |
| 8 | La clave de servicio entra por **binding `env`** y valida que es `service_role` del proyecto correcto | `src/server/photo/route.ts:100-116` |
| 9 | **Ningún motor de imagen está instalado ni declarado** | `node_modules/sharp`, `@jsquash`, `jimp`, `canvas` → ausentes; `package.json` → 0 menciones |
| 10 | Existe un **Edge Function de Supabase** en el repo (Deno) | `supabase/functions/ai-moderate/` |
| 11 | Existe un **backend Firebase Functions** (Node 20, push) del V1 | `functions/index.js` (120 966 B), `functions/package.json` (`firebase-functions ^5`) |
| 12 | Existe un `vercel.json` de **sitio estático** (`outputDirectory: dist`, `framework: vite`) | raíz, 4 982 B — es el V1 estático, no el V2 |
| 13 | El build del V2 **no genera** `.vercel`; genera `.output` + `.wrangler` | `.output/`, `.wrangler/` |

**Conclusión de recon:** el stack canónico hoy es *Workers + REST de Supabase*. No hay
ningún proceso Node propio, ninguna cola, ningún cron activo y ningún motor de imagen.

---

## §2 · Opciones de runtime encontradas

`PHOTO_RUNTIME_OPTIONS_FOUND = 6`. Las seis se midieron con el mismo criterio; ninguna
se descartó por gusto.

### Opción 1 — Worker de Cloudflare, por petición (lo que existe hoy)

| columna | valor |
|---|---|
| `CAN_LISTEN_PG_NOTIFY` | **NO** — un Worker no sobrevive a la petición; no hay proceso que escuche |
| `LONG_LIVED_CONNECTION_SUPPORTED` | **NO** — `waitUntil` alarga la vida de *esa* petición, no mantiene una conexión entre eventos |
| `SERVICE_ROLE_SERVER_ONLY` | **SÍ** — `env.SUPABASE_SERVICE_ROLE_KEY`, ya en uso y probado |
| `SHARP_OR_EQUIVALENT_SUPPORTED` | **NO** — `nodejs_compat` son polyfills, no libvips. Alternativas WASM posibles, ninguna instalada |
| `DEPLOY_MODEL` | `vite build` → `.output` → `wrangler deploy` (el que ya se usa) |
| `RETRY_MODEL` | **ninguno** — sin proceso que reintente |
| `COST/RISK` | CPU por petición muy limitada; el trabajo de imagen no cabe en el camino de una petición de usuario |
| `EXISTING_INFRA_REUSE` | **total** |

### Opción 2 — Worker de Cloudflare + **Cron Trigger** (mismo código, misma cuenta)

| columna | valor |
|---|---|
| `CAN_LISTEN_PG_NOTIFY` | **NO** — no escucha; **sondea** |
| `LONG_LIVED_CONNECTION_SUPPORTED` | **NO**, pero hay invocaciones periódicas (mínimo 1/min) |
| `SERVICE_ROLE_SERVER_ONLY` | **SÍ** — `scheduled(event, env, ctx)` recibe el mismo `env` |
| `SHARP_OR_EQUIVALENT_SUPPORTED` | **NO** (mismo límite que la opción 1) |
| `DEPLOY_MODEL` | idéntico al actual; `triggers.crons` lo escribe Nitro desde `scheduledTasks` |
| `RETRY_MODEL` | **at-least-once por diseño del sondeo**: cada minuto vuelve a leer las filas en `processing`. Un fallo de invocación **no se reintenta**, pero el siguiente tick sí recoge la fila |
| `COST/RISK` | 1 invocación/min = 43 200/mes (dentro del tramo gratuito de 100 000 peticiones); el riesgo real es CPU por invocación con imágenes de 10 MB |
| `EXISTING_INFRA_REUSE` | **total** — cero host nuevo, cero dependencia nueva para el *trigger* |

### Opción 3 — Cloudflare Queue + consumidor

| columna | valor |
|---|---|
| `CAN_LISTEN_PG_NOTIFY` | **NO** |
| `LONG_LIVED_CONNECTION_SUPPORTED` | **NO** (consumidor por lotes) |
| `SERVICE_ROLE_SERVER_ONLY` | **SÍ** |
| `SHARP_OR_EQUIVALENT_SUPPORTED` | **NO** |
| `DEPLOY_MODEL` | nuevo objeto en `wrangler.json` (queue + consumer) |
| `RETRY_MODEL` | bueno: reintentos y DLQ nativos |
| `COST/RISK` | **el productor no existe**: Postgres no puede encolar en Cloudflare Queues. Habría que poner un cron que lea filas y encole — es decir, la opción 2 **más** una cola, para ganar reintentos que el sondeo idempotente ya tolera |
| `EXISTING_INFRA_REUSE` | parcial |

### Opción 4 — Supabase Edge Function (Deno) — **ya existe una en el repo**

| columna | valor |
|---|---|
| `CAN_LISTEN_PG_NOTIFY` | **NO** — invocación por petición, sin proceso persistente |
| `LONG_LIVED_CONNECTION_SUPPORTED` | **NO** — reloj de pared corto y no ampliable a un bucle |
| `SERVICE_ROLE_SERVER_ONLY` | **SÍ** (secretos de la función) |
| `SHARP_OR_EQUIVALENT_SUPPORTED` | **NO** — libvips nativo no corre en ese runtime |
| `DEPLOY_MODEL` | `supabase functions deploy` — **canal de despliegue nuevo**, distinto de wrangler |
| `RETRY_MODEL` | ninguno nativo; requiere invocador |
| `COST/RISK` | tercer canal de despliegue que mantener; sin ventaja sobre la opción 2 (misma incapacidad de escuchar) |
| `EXISTING_INFRA_REUSE` | parcial (existe la carpeta y el CLI) |

### Opción 5 — Firebase Cloud Functions (Node 20) — **ya existe un backend en el repo**

| columna | valor |
|---|---|
| `CAN_LISTEN_PG_NOTIFY` | **SÍ** — Node con `pg` puede `LISTEN` y quedarse escuchando |
| `LONG_LIVED_CONNECTION_SUPPORTED` | **SÍ, con instancias mínimas** (si no, el arranque en frío mata el listener y hay que reconectar) |
| `SERVICE_ROLE_SERVER_ONLY` | **SÍ** (secretos de la función) |
| `SHARP_OR_EQUIVALENT_SUPPORTED` | **SÍ** — `sharp` nativo en Node; hay que empaquetar el binario correcto |
| `DEPLOY_MODEL` | `firebase deploy --only functions` — **el proveedor del que se está migrando** |
| `RETRY_MODEL` | reintentos configurables por función |
| `COST/RISK` | **regresión arquitectónica**: el switch a Supabase quedaría dependiendo del backend Firebase que el switch quiere retirar; además exige `pg` directo contra Supabase (conexión saliente + credencial Postgres, secreto nuevo) |
| `EXISTING_INFRA_REUSE` | parcial-legado |

### Opción 6 — Proceso Node propio (VM / contenedor / Render / Fly)

| columna | valor |
|---|---|
| `CAN_LISTEN_PG_NOTIFY` | **SÍ** |
| `LONG_LIVED_CONNECTION_SUPPORTED` | **SÍ**, nativo |
| `SERVICE_ROLE_SERVER_ONLY` | **SÍ** |
| `SHARP_OR_EQUIVALENT_SUPPORTED` | **SÍ** |
| `DEPLOY_MODEL` | **canal nuevo**: no hay Dockerfile, ni compose, ni configuración de VM/host en el repo |
| `RETRY_MODEL` | propio (supervisor / política de reinicio) |
| `COST/RISK` | superficie operativa nueva: host, secretos, supervisión, parches; es el único sitio donde hay que vigilar un proceso 24/7 |
| `EXISTING_INFRA_REUSE` | **ninguna** |

---

## §3 · ¿Es viable `pg_notify` en el runtime canónico?

```
PG_NOTIFY_RUNTIME_VIABLE = NO
```

Sólo las opciones 5 y 6 pueden escuchar. La opción 5 es el proveedor que se está
retirando; la 6 no existe. En el Worker —canónico, ya desplegable— `pg_notify` **no
tiene escucha**. No se finge que la tiene.

**El aviso no se borra ni se ignora:** `photo_activate` seguirá emitiendo
`pg_notify('photo_processing', …)`. Lo que cambia es quién es la fuente de verdad.

### Alternativa contractual mínima (cambio de arquitectura explícito)

```
outbox/poll:  photo_processing pasa de "señal" a "pista"
              la fuente de verdad es  profile_photo_versions.state = 'processing'
              el disparador es        un Cron Trigger de 1 minuto
```

- **Latencia de la foto: hasta 60 s.** Hoy el contrato no promete latencia; el cliente
  ya lee `state` y reintenta. Aun así es un cambio perceptible y el owner debe aceptarlo
  por escrito, porque es lo único del diseño que el usuario final nota.
- **Sin SQL nuevo.** `listProcessing` ya existe en el procesador como sondeo REST
  (`/rest/v1/profile_photo_versions?state=eq.processing&order=created_at.asc&limit=N`,
  `supabase-io.ts:192`), y `pollProcessingJobs` ya lo consume. La opción 2 **reutiliza el
  código probado tal cual**; lo único nuevo es el disparador.
- **Idempotencia ya resuelta.** Dos ejecuciones simultáneas (cron + manual) procesan la
  misma fila: `photo_set_derivative` es serial, la segunda recibe `PHOTO_VERSION_CHANGED`
  y se mapea a `skip`. La subida es *upsert* por ruta.
- **Reintentos sin columna nueva.** No hay contador de intentos ni `processing_since`.
  El sondeo re-pickea cada minuto, y el escaneo de huérfanos marca `stale_processing` con
  `created_at` como **cota superior**. Un motor roto dejaría la fila reintentándose cada
  minuto indefinidamente: hace falta una **política de intentos**, y eso sí es una
  decisión de esquema que este gate **no** crea.

`RECOMMENDED_RUNTIME = CLOUDFLARE_CRON_TRIGGER_POLL (opción 2)` — es la única que corre
sobre la tubería de despliegue que ya existe, con el código ya probado y sin host nuevo.
No se elige por gusto: las otras cinco exigen un host, un canal de despliegue o un
proveedor en retirada.

---

## §4 · Motor de blur: ¿qué autoridad tiene `blur-v1`?

```
REAL_BLUR_ENGINE_CONTRACT = PROPOSED_ONLY
```

La única especificación del repo es
`v2-integration/preserved/agent1-auth-profile-photo-20261025/docs/NITRO_SHARP_DESIGN.md`,
y lo dice de sí misma: *«Estado: **diseño**»* (§ cabecera) y *«Parámetros **propuestos**
de `sharp`»* (§3). No hay certificación, ni prueba contra imágenes reales, ni decisión de
owner posterior.

**Y hay un conflicto que el diseño no previó:** ese documento fija como hosting
**Vercel + Node**, y el stack canónico construye **Cloudflare Workers**. El documento
también llama `photo_mark_processing` a un RPC que no existe (ya corregido en el
procesador: la fila ya nace `processing`).

### `EXACT_ENGINE_BINDING`

Ya está tendido y no hay que tocar el procesador: `src/server/photo/derivative/engine.ts`
exporta `createSharpEngine(factory)` contra un tipo **estructural** `SharpLike`. Cualquier
implementación futura se inyecta por ahí:

```
blur-v1 (sharp/libvips)                 blur-wasm-v1 (propuesta, NO aprobada)
  resize 720×720 fit:cover position:attention   resize 720×720 cover + recorte por región
  blur 28  (sigma gaussiano libvips)            blur 28 (gaussiano propio, misma sigma)
  webp quality 62, sin metadatos                webp quality 62, sin metadatos
```

**Lo que no es portable es `position: 'attention'`.** El recorte con atención es
*análisis de saliencia* de libvips: no existe en WASM ni en Cloudflare Images. Como el
propósito de la receta es que el rostro no sea reconstruible, ese paso no es cosmético.
Cambiarlo cambia la receta, y una receta distinta **no puede** publicarse con el mismo
`recipeVersion`.

### Dependencias

```
DEPENDENCY_INSTALL_REQUIRED = YES           (cualquier motor real)
INSTALLED_IN_THIS_GATE      = NO            (regla: PROPOSED_ONLY no se instala)
```

| ruta | dependencia | `PACKAGE_IMPACT` | `BUNDLE_IMPACT` |
|---|---|---|---|
| Node (opciones 5/6) | `sharp` | binario nativo por plataforma (~decenas de MB en `node_modules`), **nunca** en el cliente | no aplica al Worker; aplica al paquete de la función |
| Workers (opción 2) | codecs WASM (`@jsquash/jpeg`, `@jsquash/png`, `@jsquash/webp`, `@jsquash/resize`) + gaussiano propio | 4 dependencias nuevas, todas server-only | **medida UNKNOWN sin instalar**: el límite de Worker es de pocos MB comprimidos y los codecs WASM se acercan; hay que medirlo antes de comprometerse |
| Cloudflare Images (opción 2 + producto de pago) | binding `Images` | 0 dependencias | 0 — pero saca las fotos al producto de imágenes de Cloudflare y **no** soporta atención: misma ruptura de receta |

`SERVER_ONLY_PROOF` (verificado hoy): `SUPABASE_SERVICE_ROLE_KEY` aparece **0 veces** en
`.output/public` (cliente) y **3 veces** en `.output/server/_ssr/ssr.mjs` (servidor). La
frontera existe; el motor nuevo tiene que respetarla igual.

---

## §5 · Ciclo de vida del candidato (opción 2 + motor por decidir)

Estado actual del procesador: `processPhotoJob` ya implementa estos pasos; aquí se
declara **dónde corre cada uno** cuando el disparador es un cron.

| fase | qué ocurre | quién lo hace |
|---|---|---|
| `STARTUP` | no hay arranque: el Worker no tiene estado. Cada invocación construye sus dependencias desde `env` | `scheduled` de Nitro |
| `JOB_RECEIVE` | `pollProcessingJobs(deps, N)` lee hasta N filas `processing`, orden `created_at.asc` | `supabase-io.ts:192` |
| `LOAD_VERSION` | `loadVersion(id)` por REST, columnas explícitas | `JobStore` |
| `VALIDATE` | estado debe ser `processing`; ruta por 3 segmentos, sin `..`, sin NUL; límites desde `photo_get_rules()` (nunca constantes locales) | `processor.ts` pasos 1-4 |
| `DOWNLOAD_ORIGINAL` | Storage con service_role, bucket privado `profile-original` | `ObjectStore` |
| `INSPECT` | formato **decodificado**, dimensiones reales (con corrección de orientación EXIF) | `engine.inspect` |
| `BLUR` | receta vigente; si el motor no está disponible → `retryable(engine_unavailable)` | `engine.blur` |
| `UPLOAD_DERIVATIVE` | *upsert* a `profile-blurred` en `<uid>/<carpeta>/blurred.webp` | `ObjectStore` |
| `SET_DERIVATIVE` | **única** puerta a `ready`; retira la `ready` anterior; puede lanzar `PHOTO_VERSION_CHANGED` | RPC `photo_set_derivative` |
| `FAIL` | sólo desde `pending_upload|processing`; motivo saneado (≤ 200) | RPC `photo_fail` |
| `RETRY` | **no** escribe nada: deja la fila en `processing` para el siguiente tick; el techo de intentos es una decisión pendiente (§3) | — |
| `SHUTDOWN` | no hay cierre ordenado; el objeto ya subido sin fila lo recoge el escaneo de huérfanos | — |

### Casos límite obligatorios

| caso | comportamiento |
|---|---|
| `DUPLICATE_DELIVERY` | cron y ejecución manual pueden solaparse. `photo_set_derivative` serializa: la segunda recibe `PHOTO_VERSION_CHANGED` → `skip`. La subida es *upsert* por ruta, no duplica objetos |
| `PROCESS_CRASH` | la invocación muere a mitad: la fila sigue `processing` y puede quedar un objeto en `profile-blurred` sin fila → clase `derivative_without_live_version` del escaneo. Sin pérdida de datos; el siguiente tick reprocesa |
| `RESTART` | nada que restaurar (sin estado). El cron continúa del lado de Cloudflare |
| `VERSION_CHANGED` | el usuario activa otra versión mientras la vieja se procesa: la vieja sale de `processing` → `skip`; si llega al RPC, `PHOTO_VERSION_CHANGED` → `skip` |
| `RETIRED_VERSION` | fila `retired` antes de tener derivado: el gate de estado la rechaza; no se genera derivado para una versión retirada |
| `INVALID_JOB` | payload sin uuid válido, id inexistente o fila incoherente (p. ej. `original_path` fuera del usuario): `rejected`, **sin escribir** — no se inventa un `photo_fail` para una fila que no existe |

---

## §6 · Seguridad

- `service_role` **sólo** en el host: binding `env` del Worker (secret de Cloudflare), o
  secreto de la función. **Nunca** prefijo `VITE_`, nunca en el bundle del cliente, nunca
  en un log.
- Prueba de hoy: 0 apariciones en `.output/public`, 3 en `.output/server/_ssr/ssr.mjs`.
- El procesador ya redacta la clave en los detalles de error (`safeDetail` → `[redacted]`,
  recorta a 200 caracteres). Un motor nuevo no debe añadir trazas con buffers ni rutas
  absolutas.
- El endpoint de foto nunca devuelve la ruta del original ni la del derivado al cliente:
  sólo `{ state, photoVersion, canRetry }`.
- Si el motor es Cloudflare Images, las fotos salen del bucket privado hacia un tercero:
  **decisión de privacidad del owner**, no de ingeniería.

---

## §7 · Qué falta y quién decide

| # | falta | dueño |
|---|---|---|
| 1 | Aceptar latencia de hasta 60 s (o mover a host Node) | owner |
| 2 | Decidir receta: `blur-v1` en Node, o `blur-wasm-v1` nueva en Workers | owner + producto |
| 3 | Política de intentos para `retryable` (columna nueva o ventana por `created_at`) | contrato/esquema |
| 4 | Instalar el motor y medir el tamaño del bundle | ingeniería, tras 2 |
| 5 | Verificar que el wrapper `@lovable.dev/vite-tanstack-config` reenvía `nitro.scheduledTasks` | ingeniería |
| 6 | Añadir el cron y desplegarlo | **gate aparte**, con autorización |

Nada de esto se ejecutó aquí.

---

## §8 · Límites honestos

1. **Este diseño no certifica nada.** No hay runtime desplegado, ni cron activo, ni motor
   instalado, ni una sola foto procesada de punta a punta.
2. **La opción recomendada sigue fallando cerrado.** Aun añadiendo el cron hoy, cada fila
   acabaría en `retryable(engine_unavailable)` hasta que exista motor: el procesador se
   niega a activar nada sin blur. Eso es correcto, y significa que el trabajo pendiente es
   el motor, no el disparador.
3. **No se probó el comportamiento de CPU de un Worker con imágenes reales.** Cualquier
   cifra de coste por foto sería inventada.
4. **`pg_notify` queda sin escucha**, y así se declara. No hay listener falso.

---

## OUTPUT

```
R1_PREFLIGHT_STATUS               = SUPERSEDED_DO_NOT_EXECUTE
R2_PREFLIGHT_SHA256               = 8dc74085392b31ca762b7c6617bfe14d88bc6e50caae3a025bcbc80b829c7513
R2_GUARD_TESTS                    = 6/6 PASS
R2_MUTATING_STATEMENTS            = 0
PHOTO_RUNTIME_OPTIONS_FOUND       = 6
RECOMMENDED_RUNTIME               = CLOUDFLARE_CRON_TRIGGER_POLL (opción 2; motor por decidir)
PG_NOTIFY_RUNTIME_VIABLE          = NO
REAL_BLUR_ENGINE_CONTRACT         = PROPOSED_ONLY
DEPENDENCY_INSTALL_REQUIRED       = YES
DEPENDENCY_INSTALLED              = NO
PHOTO_PROCESSOR_RUNTIME_CANDIDATE = PARTIAL
PHOTO_PROCESSING_CONSUMER_RUNTIME = NOT_DEPLOYED
QA_EXECUTED                       = NO
PRODUCTION_EXECUTED               = NO
SQL_REMOTE_EXECUTED               = NO
PRODUCTION_CHANGED                = NO
DEPLOY                            = NO
VERDICT                           = V2_MORADO_PREFLIGHT_R2_AND_PHOTO_RUNTIME_CANDIDATE_PARTIAL
```
