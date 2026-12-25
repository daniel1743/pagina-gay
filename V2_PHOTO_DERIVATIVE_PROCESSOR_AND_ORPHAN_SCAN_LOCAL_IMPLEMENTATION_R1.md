# V2_PHOTO_DERIVATIVE_PROCESSOR_AND_ORPHAN_SCAN_LOCAL_IMPLEMENTATION_R1

**Estado:** `READY` — implementación local, nada desplegado, nada ejecutado en QA ni en Production.
**Fecha:** 2026-10-30
**Rol:** AGENTE 2 MORADO — BACKEND / SUPABASE / PHOTO PIPELINE
**Modo:** `LOCAL_IMPLEMENTATION_ONLY`
**Promoción:** todo lo creado es `LOCAL_IMPLEMENTATION` o `PRODUCTION_CANDIDATE_DESIGN`. Nada es `QA_CERTIFIED` ni `PRODUCTION_CERTIFIED`.

---

## 0. Qué cierra este gate

El hueco demostrado era concreto: `photo_activate` emite
`pg_notify('photo_processing', <version_id>)` y **nadie escucha**. Una foto podía quedarse en
`processing` para siempre, y con ella la elegibilidad y el onboarding. Faltaba también el escaneo
de huérfanos para ver lo que esa ausencia dejaba atrás.

Este gate entrega el consumidor, el motor de derivado como puerto, los adaptadores, el escaneo
`READ_ONLY` y un verificador SQL equivalente que el owner puede ejecutar hoy. No entrega un
despliegue: el consumidor no está corriendo en ninguna parte, y el procesador no está cableado a
ninguna ruta.

**Desviación declarada:** el paquete previo que el gate pide «antes de editar» (§1 y §2) se entrega
en este informe, no antes del primer archivo. El contenido no cambió por escribirlo después —todo
sale de los artefactos citados—, pero el orden pedido no se cumplió y no se disimula.

---

## 1. Paquete previo: ELEMENT | CURRENT_STATUS | FROZEN? | GAP | ACTION

| ELEMENT | CURRENT_STATUS | FROZEN? | GAP | ACTION |
|---|---|---|---|---|
| Productor de la fila (`profile_photo_versions`) | `photo_begin_upload(integer,text)` en `V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql:180-215` | NO | ninguno | reutilizado, no reimplementado |
| Emisor del aviso | `photo_activate` → `perform pg_notify('photo_processing', v_row.id::text)` (`:246`) | NO | nadie lo consume | **consumidor creado** |
| Payload del evento | uuid de la versión como `text` | SÍ (contrato SQL) | ninguno | parseado con regex uuid, minúsculas |
| Estados válidos | `pending_upload, processing, ready, failed, retired` (`001:31-32`) | SÍ | ninguno | puerta de estado explícita, `default` rechaza |
| RPC que registra el derivado | `photo_set_derivative(uuid,text,integer)`, security definer, sólo `service_role` (`:283-308`) | SÍ | ninguno | **única** salida del procesador |
| RPC que activa una versión | la misma `photo_set_derivative`; `photo_activate` es la acción del usuario (`pending_upload→processing`), no la activación del derivado | SÍ | el esqueleto antiguo inventaba un `activate` de 5 argumentos (**D-01**) | corregido a la firma real |
| Buckets esperados | `profile-original` (10 485 760; jpeg/png/webp) y `profile-blurred` (4 194 304; webp/jpeg) (`001:19-21`) | SÍ | ninguno | constantes del contrato |
| Rutas esperadas | original `<uid>/<carpeta-gen_random_uuid>/original.<ext>`; derivado `<uid>/<carpeta>/blurred.webp` (`NITRO_SHARP_DESIGN.md` §5.3) | SÍ | **la carpeta no es el id de la versión** → el esqueleto componía mal (**D-04**) | derivada de `original_path` |
| Semántica de reintento | fila nueva `version_no+1`; `failed` nunca se reutiliza; `PHOTO_VERSION_CHANGED` si la fila dejó `processing` | SÍ | ninguno | respetada al pie de la letra |
| Semántica de reemplazo | `photo_set_derivative` retira la `ready` anterior en la misma transacción; índice único parcial `profile_photo_one_ready` | SÍ | ninguno | no se reimplementa |
| Receta de desenfoque | `blur-v1` en `NITRO_SHARP_DESIGN.md:37-48` (rotulada «propuestos») | NO | **`sharp` no es dependencia** | receta citada, motor fail-closed |
| Service role | `route.ts` valida `role==='service_role'` y `ref` | SÍ | ninguno | adaptadores server-only |
| Escaneo de huérfanos | mencionado en el preflight del productor §F.1, sin implementación | NO | **ausente** | **implementado (TS + SQL READ_ONLY)** |
| Runner / hook de despliegue | no existe | NO | fuera de alcance | no se crea |

---

## 2. Las diez reconstrucciones, con su fuente

1. **Quién crea `profile_photo_versions`.** `photo_begin_upload(p_bytes integer, p_mime text)`
   (`V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql:180-215`), `security definer`, inserta en
   `pending_upload` con `version_no = max(version_no)+1` del perfil y comprueba el índice único
   parcial `profile_photo_one_inflight` (`:96-98`). El cliente no inserta nunca.
2. **Quién emite `photo_processing`.** `photo_activate(p_operation_id uuid, ...)` (`:246`), en la
   misma transacción que pasa la fila de `pending_upload` a `processing`.
3. **Payload real.** `v_row.id::text` — un uuid, nada más. Todo lo demás se lee de la fila: un
   evento no puede aportar datos que la fila no tenga.
4. **Estados válidos.** Cinco: `pending_upload`, `processing`, `ready`, `failed`, `retired`.
5. **RPC que registra un derivado.** `photo_set_derivative(p_version_id uuid, p_blurred_path text,
   p_blurred_bytes integer)`: valida `service_role`, ruta 1..500, bytes 1..4194304.
6. **RPC que activa una versión.** La misma (`:305`): `state='ready'` sólo desde `processing`, y
   `raise exception 'PHOTO_VERSION_CHANGED'` si la fila ya no está ahí. No hay otra puerta.
7. **Buckets esperados.** `profile-original` y `profile-blurred`, ambos privados y sin política
   SELECT; el cliente sólo puede INSERT/DELETE en su propia carpeta del original.
8. **Rutas esperadas.** Original: `<profile_id>/<uuid-opaco>/original.<ext>`, donde el uuid opaco
   es un `gen_random_uuid()` **distinto** del id de la versión (`:194`). Derivado: la misma carpeta
   con `blurred.webp`.
9. **Semántica de reintento.** Reintentar es una fila nueva (`version_no+1`). `photo_fail` sólo
   actúa desde `pending_upload|processing`, así que una fila `failed` es terminal para ese id.
10. **Semántica de reemplazo.** `photo_set_derivative` retira (`retired`) la `ready` anterior del
    perfil dentro de la misma transacción, y el índice `profile_photo_one_ready` garantiza una sola
    lista. No hay borrado de objetos: Storage no cascadea y no hay job de purga.

**FILES_EXPECTED_TO_CHANGE** (9 archivos, todos nuevos; ni uno de UI):

```
V2_PHOTO_ORPHAN_SCAN_READONLY_R1.sql                                   (raíz, verificador SQL)
v2-integration/approved/src/server/photo/derivative/contract.ts
v2-integration/approved/src/server/photo/derivative/engine.ts
v2-integration/approved/src/server/photo/derivative/processor.ts
v2-integration/approved/src/server/photo/derivative/supabase-io.ts
v2-integration/approved/src/server/photo/derivative/orphan-scan.ts
v2-integration/approved/src/test/photo-derivative-processor.test.ts
v2-integration/approved/src/test/photo-derivative-supabase-io.test.ts
v2-integration/approved/src/test/photo-orphan-scan.test.ts
V2_PHOTO_DERIVATIVE_PROCESSOR_AND_ORPHAN_SCAN_LOCAL_IMPLEMENTATION_R1.md   (este informe)
```

Ningún archivo se **modificó**: los nueve son creaciones. `approved/` recibe 8 archivos, todos
inequívocamente server/backend/photo o prueba de esos módulos.

---

## 3. Derivas del esqueleto preservado que este gate corrige

El esqueleto `supabase/server/photoDerivation.ts` (preservado en
`v2-integration/preserved/agent1-auth-profile-photo-20261025/`) no se reutiliza tal cual: sus cuatro
derivas habrían producido fotos que la base rechaza o derivados en carpetas inexistentes.

| ID | Deriva | Corrección aplicada |
|---|---|---|
| D-01 | `activate({...})` con 5 argumentos | la puerta real es `photo_set_derivative(uuid,text,integer)` |
| D-02 | `PHOTO_RULES` con límites en duro | las reglas se leen de `photo_get_rules()`; si no parsean, **no se procesa** |
| D-03 | `markProcessing` (no existe en el dominio) | el estado lo pone `photo_activate`; el procesador sólo lee |
| D-04 | ruta `<uid>/<versionId>/blurred.webp` | ruta derivada de la **carpeta real** de `original_path` |
| D-05 | `blurredMaxBytes` inventado dentro de las reglas | viene del CHECK/bucket (4 194 304), declarado como fuente esquema |

---

## 4. El procesador

`processPhotoJob(payload, deps)` — trece cortes duros, en este orden, sin saltos:

1. **identidad del trabajo** — payload uuid; si no, `rejected/invalid_job` sin tocar la base;
2. **fila real** — `loadVersion`; la fila manda, no el evento;
3. **puerta de estado** — sólo `processing` avanza. `ready→already_ready`, `retired→retired`,
   `failed→failed_state` (nunca se resucita), `pending_upload→not_processing` (aviso prematuro),
   cualquier otro valor → `rejected/inconsistent_row`;
4. **bucket del original** — distinto de `profile-original` ⇒ `failed/processing_error`;
5. **ruta canónica** — tres segmentos, sin `..`/`.`, sin `\`, sin NUL, primer segmento = uuid del
   perfil, ≤ 500 caracteres. Prefijo de otro perfil ⇒ `rejected/cross_user`;
6. **reglas de la base** — `photo_get_rules()`, parseo estricto de las 7 claves; si falta una o no
   parsea ⇒ `retryable/rules_unavailable` (no se completa con constantes locales);
7. **receta soportada** — si `photo_rules.recipeVersion` no es `blur-v1`, o el motor declara otra,
   ⇒ `retryable/recipe_unsupported` / `engine_unavailable`;
8. **declarado frente a reglas** — mime ∈ `mimeTypes`, `original_bytes` ∈ (0, `maxBytes`];
9. **bytes reales** — descarga con service role desde `profile-original`; ausente ⇒
   `retryable/original_unavailable` (no se marca `failed` por una subida en curso);
10. **tamaño real == declarado** — si no, `failed/size_mismatch`;
11. **formato y dimensiones reales** — decodificando, no creyendo al cliente: mime distinto ⇒
    `unsupported_format`; `width<minWidth` o `height<minHeight` o `w*h>maxPixels` ⇒ `dimensions`;
12. **derivado** — `engine.blur`; fallo ⇒ `processing_error`; bytes fuera de (0, 4 MiB] ⇒
    `derivative_size`;
13. **subida + activación** — objeto a `profile-blurred` en la ruta canónica con `x-upsert` (misma
    ruta ⇒ sobrescribe, no duplica) y después `photo_set_derivative`, la única puerta a `ready`.
    `version_changed` ⇒ `skipped/retired`; `forbidden` ⇒ `retryable/rpc_forbidden`.

**Trabajo y sondeo.** `drainPhotoJobs(payloads, deps)` deduplica por uuid dentro del lote y respeta
el orden. `pollProcessingJobs` cubre el caso real de `pg_notify`: no es duradero, si el proceso está
caído cuando se emite, el aviso se pierde para siempre.

**Registro.** Sólo hechos del trabajo (`versionId`, `profileId`, `code`, `bytes`). Jamás la clave:
los adaptadores la sustituyen por `[redacted]` en cualquier cuerpo de error antes de propagarlo, y
hay prueba de ello.

---

## 5. La receta de desenfoque: por qué `blur-v1` y no otra

El gate prohíbe decidir un algoritmo nuevo si ya existe uno. Existe uno, y sólo uno:
`NITRO_SHARP_DESIGN.md` §3, rotulado **«propuestos»**:

```
resize(720, 720, { fit: 'cover', position: 'attention' })
blur(28)
webp({ quality: 62 })       // sin metadata
recipeVersion: 'blur-v1'
```

Se toma tal cual, citando la fuente. Dos decisiones que el documento no escribe y que son
requisitos del gate, no elecciones de algoritmo:

- **`rotate()` antes del `resize`**: aplica la orientación EXIF. Sin eso, un vertical sale tumbado y
  el derivado no corresponde al original.
- **desenfoque después del reencuadre**: al revés, el borde del recorte conserva detalle nítido.

**Riesgo declarado:** el documento dice «propuestos», no «aprobados». Si producto cambia los
parámetros, `recipeVersion` cambia y los derivados existentes quedan invalidados por diseño. No se
inventó ningún parámetro nuevo.

**`sharp` no está instalado.** Por eso el motor es un puerto y el enlace por defecto es
`unavailableEngine`: `available:false`, todo falla, ninguna foto pasa a `ready`. Se falla cerrado en
vez de degradar. El hook de despliegue hará `createSharpEngine((bytes) => sharp(bytes))`; ese
`import` no vive en estos módulos.

---

## 6. Seguridad: las seis validaciones del gate

| Validación exigida | Resultado | Cómo se garantiza |
|---|---|---|
| `PATH_TRAVERSAL = impossible` | PASS | `derivativePathFor` exige 3 segmentos, rechaza `.`/`..`/`\`/NUL y caracteres fuera de `[A-Za-z0-9._-]`; el adaptador además codifica segmento a segmento. Prueba: `PATH_TRAVERSAL`. |
| `ARBITRARY_BUCKET_WRITE = impossible` | PASS | el procesador sólo escribe en la constante `profile-blurred` y sólo en la ruta calculada; el original nunca se copia a un bucket público. |
| `CROSS_USER_PROCESSING = rejected` | PASS | el primer segmento de `original_path` debe ser el `profile_id` de la fila ⇒ `rejected/cross_user`. Prueba: `CROSS_USER_ATTEMPT`. |
| `INVALID_VERSION = rejected` | PASS | payload no-uuid ⇒ `invalid_job`; fila inexistente ⇒ `skipped/not_found`; estado desconocido ⇒ `inconsistent_row`. |
| `RETIRED_VERSION = rejected` | PASS | `retired` no se procesa (ni se descarga, ni se sube, ni se activa). Prueba: `RETIRED_VERSION`. |
| `DUPLICATE_JOB = idempotent` | PASS | dedupe por uuid en el lote + puerta de estado (`already_ready`) + upsert sobre la misma ruta. Pruebas: `DUPLICATE_DELIVERY` ×2. |

`SERVICE_ROLE_BROWSER_EXPOSURE = NO`: la clave entra por configuración inyectada, nunca por
`import.meta.env`/`VITE_*`; el directorio vive bajo `src/server/`, que el build bloquea al cliente.
Comprobado en el build: `.output/public/**` tiene **0** apariciones de `serviceRoleKey`, `blurSigma`
o `blur-v1`.

---

## 7. Escaneo de huérfanos

`scanPhotoOrphans(input)` es una función **pura** sobre filas y objetos: no habla con Supabase, no
borra, no repara, no llama RPC. Ocho clases:

| Clase | Severidad | Política |
|---|---|---|
| `db_row_without_object` | high (`pending_upload` viejo: low) | `REPORT_ONLY` |
| `object_without_db_row` | high (original) / medium (derivado) | `REPORT_ONLY` |
| `original_without_derivative` | high | `REPORT_ONLY` |
| `derivative_without_live_version` | medium | `UNKNOWN` |
| `stale_processing` | medium | `REPORT_ONLY` |
| `failed_with_residual_objects` | medium | `UNKNOWN` |
| `retired_with_objects` | low | `UNKNOWN` |
| `inconsistent_path` | medium/high | `REPORT_ONLY` |

Lo que el escaneo **no** puede afirmar, y por eso lo declara en cada informe:

- **no existe `processing_since`**: «antiguo en `processing`» se mide con `created_at`, que es una
  **cota superior**, no el instante de entrada. Un umbral de 30 min configurable, declarado en la
  salida.
- si el recorrido del bucket se trunca (tope de objetos o de profundidad), el informe sale con
  `complete: false` y **no puede** declarar «no hay huérfanos».
- sólo se inspeccionan `profile-original` y `profile-blurred`, y no se abren los bytes.

`AUTODELETE = NO` es estructural: el módulo exporta exactamente una función (`scanPhotoOrphans`),
y hay una prueba que lo verifica sobre el namespace del módulo.

---

## 8. Verificador SQL equivalente, validado en local

`V2_PHOTO_ORPHAN_SCAN_READONLY_R1.sql` (raíz, 322 líneas, 15 784 B,
`SHA-256 7c82624ee24fbc94…`). Existe porque hoy el escaneo en TS no tiene runner con `service_role`,
mientras que en SQL `storage.objects` es una tabla más: **es lo único ejecutable hoy por el owner.**
Mide las mismas nueve clases (bloques 0..9) con `set transaction read only` como primera sentencia y
cierre en `rollback`. Cero `DELETE`, cero `public.*(...)`, cero `pg_notify`.

Validación en clúster desechable (**PostgreSQL 17.11**, esquema simulado, ya eliminado):

| Prueba | Resultado |
|---|---|
| Positivo: 9 filas y 9 objetos ficticios | los 9 bloques devuelven lo esperado; termina en `ROLLBACK` |
| Negativo: candado de sólo lectura | `ERROR: cannot execute DELETE in a read-only transaction` |
| Negativo: base sin dominio de foto | `SCAN_TARGET_NOT_READY: faltan invariantes del dominio de foto: public.profile_photo_versions` + hint, aborta antes de medir |

**Hallazgo colateral (no aplicado): `PREFLIGHT_GUARD_DEFECT_R1`.** La prueba negativa descubrió que
`faltantes := faltantes || 'texto'` sobre un `text[]` inicializado con `array[]::text[]` **no
concatena: lanza `malformed array literal`** en PG 17.11. El preflight de identidad sellado
(`V2_PRODUCTION_IDENTITY_READONLY_PREFLIGHT_R1.sql:117-141`) usa exactamente ese patrón. En un
target **correcto** el defecto está dormido (nunca appendea), así que la garantía de seguridad se
mantiene: aborta igual. Pero en un target **equivocado** sustituye el mensaje
`TARGET_PROOF_FAILED: … Faltan invariantes: …` por un error de literal de array, y el operador que
lea la salida perderá la causa. Corrección (`array_append` o `'{}'::text[]`) **no aplicada**: el
archivo está sellado por hash y este gate no tiene autorización para re-sellarlo.

---

## 9. Pruebas locales — los 14 escenarios exigidos

`LOCAL_TESTS = 42/42` en tres suites. No hay red, ni QA, ni Production, ni SQL remoto.

| Escenario exigido | Prueba | Resultado |
|---|---|---|
| `HAPPY_PATH` | activa, ruta canónica, `photo_set_derivative` con el path y los bytes | PASS |
| `INVALID_JOB` | payload no-uuid / nulo / con `/../` ⇒ `invalid_job`, sin tocar la base | PASS |
| `MISSING_ORIGINAL` | objeto ausente ⇒ `retryable`, **no** `failed` | PASS |
| `INVALID_MIME` | mime real ≠ declarado, y declarado fuera de reglas | PASS ×2 |
| `OVERSIZE` | bytes reales ≠ declarados ⇒ `size_mismatch` | PASS |
| `DERIVATIVE_FAILURE` | motor falla ⇒ `processing_error` persistido, sin subida | PASS |
| `RPC_FAILURE` | transitorio ⇒ `retryable`; `FORBIDDEN` ⇒ `rpc_forbidden` | PASS ×2 |
| `RETRY_AFTER_FAILURE` | fila `failed` no se resucita; la v2 nueva sí se activa | PASS |
| `DUPLICATE_DELIVERY` | doble entrega en lote ⇒ 1 activación; reenvío tras `ready` ⇒ `already_ready` | PASS ×2 |
| `VERSION_REPLACED_MID_PROCESS` | `PHOTO_VERSION_CHANGED` ⇒ `skipped/retired` | PASS |
| `RETIRED_VERSION` | no descarga, no sube, no activa | PASS |
| `CROSS_USER_ATTEMPT` | prefijo de otro perfil ⇒ `rejected/cross_user` | PASS |
| `ORPHAN_DETECTION` | las 8 clases, incluida ruta con drift y universal truncado | PASS (14 pruebas) |
| `NO_AUTODELETE` | `READ_ONLY`, `autoDelete=false`, `autoRepair=false`, namespace de 1 función | PASS |

Extras: `PATH_TRAVERSAL`, `DIMENSIONS`, `DERIVATIVE_TOO_BIG`, `NOT_PROCESSING`, `POLL_FALLBACK`,
`FAIL_CLOSED` ×3 (reglas ausentes, receta ajena, motor por defecto), redacción de la clave en
errores HTTP, y truncación del listado de Storage.

---

## 10. Cifras verificadas

| Comprobación | Resultado |
|---|---|
| `npm run typecheck` (`tsgo --noEmit`) | **PASS**, 0 errores |
| Pruebas nuevas | **42/42** en 3 archivos |
| Suite completa (`vitest run`) | **941/944** |
| 3 fallos restantes | `resource-state-integrity.test.tsx` ×2 y `revision6.test.tsx` ×1, todos en `/ahora` y aislamiento del harness de revisión — archivos que este gate no toca ni ha tocado; son del frente de UI en curso |
| `npm run build` | **no ejecutable tal cual**: el script empieza por `bun`, y `bun` no está en PATH |
| `vite build` con el binario del proyecto | **PASS**, 18,71 s; nitró generó `.output/` y `.wrangler/deploy/config.json` (artefactos locales, no fuente) |
| Fuga al cliente | `.output/public/**`: 0 apariciones de `serviceRoleKey`, `blurSigma`, `blur-v1`, `blurred.webp` |

---

## 11. Elementos congelados

`FROZEN_ELEMENTS_PRESERVED = 16/16`, `FROZEN_REGRESSIONS = 0`.

1. Supabase como proveedor del target V2 · 2. foto obligatoria en onboarding · 3. privacidad
blur/original · 4. runtime de reveal ya certificado en QA (no se reabre) · 5. `service_role` nunca
en browser · 6. A6/A7 de Production condicionados a `R-02` · 7. O-01 `PRESERVE_UNTOUCHED` · y los
nueve frentes de UI: 8. componentes visuales · 9. rutas UI · 10. estilos · 11. Magic · 12. layout ·
13. Personas · 14. Ahora · 15. Chat UI · 16. Notification UI.

`AUTH_USERS_TOUCHED = 0`. `PRODUCTION_CHANGED = NO`. `QA_EXECUTED = NO`. `DEPLOY = NO`.

---

## 12. Lo que sigue sin existir (y no se finge)

- **No hay runner.** Nada escucha `photo_processing` en ningún entorno: el consumidor está
  implementado y probado, no desplegado (`PHOTO_PROCESSING_CONSUMER_RUNTIME = NOT_DEPLOYED`).
- **No hay dependencia real de `sharp`.** Sin el hook, el procesador se queda en
  `retryable/engine_unavailable` — cerrado, no roto.
- **No hay hook de despliegue ni variable de entorno nueva.** Eso es un gate aparte.
- **No hay nada certificado.** Ni `QA_CERTIFIED` ni `PRODUCTION_CERTIFIED`: el dominio de foto en QA
  no se ha tocado.

---

## 13. OUTPUT

```
GATE_ID                        = V2_PHOTO_DERIVATIVE_PROCESSOR_AND_ORPHAN_SCAN_LOCAL_IMPLEMENTATION_R1
PHOTO_PROCESSOR_IMPLEMENTED     = YES
PHOTO_PROCESSING_CONSUMER       = YES
PHOTO_PROCESSING_CONSUMER_RUNTIME = NOT_DEPLOYED
BLUR_DERIVATIVE_PATH            = READY
BLUR_RECIPE                     = blur-v1 (NITRO_SHARP_DESIGN.md §3, citada; rotulada "propuestos")
BLUR_ALGORITHM_INVENTED         = NO
REAL_ENGINE_EXECUTED            = NO (sharp no instalado; no se instaló nada)
PROCESSOR_IDEMPOTENT            = PASS
SERVICE_ROLE_BROWSER_EXPOSURE   = NO
CROSS_USER_GUARD                = PASS
RETRY_SEMANTICS                 = PASS
FAIL_CLOSED                     = PASS
ORPHAN_SCAN_IMPLEMENTED         = YES
ORPHAN_SCAN_MODE                = READ_ONLY
ORPHAN_SCAN_CLASSES             = 8
AUTODELETE                      = NO
SQL_VERIFIER                    = V2_PHOTO_ORPHAN_SCAN_READONLY_R1.sql
SQL_VERIFIER_VALIDATED_LOCALLY  = PASS (PG 17.11 desechable; positivo + 2 negativos)
LOCAL_TESTS                     = 42/42
MANDATED_SCENARIOS              = 14/14
FULL_SUITE                      = 941/944 (3 fallos preexistentes ajenos, en /ahora y revision6)
TYPECHECK                       = PASS
BUILD                           = PASS (vite build directo; el script npm exige bun, ausente)
QA_EXECUTED                     = NO
PRODUCTION_EXECUTED             = NO
SQL_REMOTE_EXECUTED             = NO
AUTH_USERS_TOUCHED              = 0
APPROVED_FRONTEND_CHANGED       = NO
APPROVED_FILES_CREATED          = 8 (5 server/photo/derivative + 3 src/test/photo-*)
APPROVED_FILES_MODIFIED         = 0
PRODUCTION_CHANGED              = NO
DEPLOY                          = NO
FROZEN_ELEMENTS_PRESERVED       = 16/16
FROZEN_REGRESSIONS              = 0
UNRELATED_FILES_CHANGED         = 0
PROMOTION                       = LOCAL_IMPLEMENTATION + PRODUCTION_CANDIDATE_DESIGN (nada certificado)
COLLATERAL_FINDING              = PREFLIGHT_GUARD_DEFECT_R1 (reportado, NO aplicado: archivo sellado)
NEXT_STEP                       = OWNER_REVIEW_OF_LOCAL_IMPLEMENTATION
VEREDICTO                       = V2_PHOTO_DERIVATIVE_PROCESSOR_AND_ORPHAN_SCAN_LOCAL_IMPLEMENTATION_READY
STOP
```

`READY` aquí significa: el procesador, el motor como puerto, los adaptadores y el escaneo existen,
compilan y pasan sus pruebas **en local**. No significa que una foto pueda procesarse hoy en ningún
entorno: para eso falta instalar un motor, crear el hook de despliegue y ejecutar el escaneo contra
el proyecto real. Ese paso no está autorizado por este gate.
