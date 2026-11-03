# V2 · Productor real de foto P0 — preflight de backend

**Archivo:** `V2_PHOTO_UPLOAD_PRODUCER_BACKEND_PREFLIGHT_R1.md`
**Gate:** `V2_PHOTO_UPLOAD_PRODUCER_BACKEND_PREFLIGHT_R1`
**Rol:** AGENTE 2 MORADO — BACKEND / SUPABASE / STORAGE / SECURITY / QA
**Modo:** `READ_ONLY / LOCAL / PRE_IMPLEMENTATION`
**Fecha:** 2026-10-29
**QA:** `lbabocnkvdxjuddbaaarn` · **Production:** `uvggszuvxdrdbaaedqyr`

> **NO remote SQL. NO Production. NO deploy. NO Production Storage mutation.**
> Todo lo clasificado aquí se leyó de artefactos del repositorio y de los
> catálogos capturados en gates anteriores. No se ha abierto conexión a ningún
> proyecto.

---

## §0 · El hallazgo que reencuadra el gate

El gate anterior concluyó `ONBOARDING_GATE = GAP` porque
`photo.beginUpload / photo.upload / photo.activate` están `NOT_IMPLEMENTED_YET`
en `capabilities.json`. La conclusión era correcta. La premisa implícita
—«el backend no tiene productor»— **es falsa**.

Medido:

| Capa | Estado real |
|---|---|
| **Base de datos en QA** | El ciclo de vida **existe y está aplicado**: `photo_begin_upload`, `photo_activate`, `photo_set_derivative`, `photo_fail`, `photo_cancel`, `photo_get_operation`, `photo_rules()` |
| **Storage en QA** | Buckets privados y la política de escritura **existen** |
| **Declaración al cliente** | `capabilities.json` dice `NOT_IMPLEMENTED_YET` |
| **Adaptador cliente** | Sólo dos operaciones de lectura |
| **Servidor** | Sólo los dos endpoints de lectura |
| **Pipeline de derivado** | **No existe el consumidor**: `pg_notify('photo_processing')` se emite y nadie escucha |

Es decir: el estado `NOT_IMPLEMENTED_YET` es **honesto**, pero se refiere a la
pieza que falta —el productor de bytes y de derivado— no a todo el dominio. Un
`capabilities.json` que dijera `NOT_IMPLEMENTED_YET` sobre «el dominio de foto»
estaría describiendo mal el sistema: el dominio está, el puente no.

Los tres huecos reales, en orden de dureza:

1. **El derivado no tiene productor.** `photo_activate` pone `processing` y
   emite `pg_notify`. `photo_set_derivative` es la única puerta a `ready` y
   exige `service_role`. Entre esos dos puntos **no hay nadie**. Una foto que se
   sube hoy se queda en `processing` para siempre, y `onboarding` se queda en
   `photo` para siempre con ella.
2. **No hay endpoint de escritura.** Existen `/api/photo/blur` y
   `/api/photo/original`. No existe nada que emita una URL de subida ni que
   dispare el derivado.
3. **No hay adaptador cliente** para las seis operaciones de escritura.

---

## §A · Sustrato real, pieza por pieza

Clasificación pedida: `PRESENT` · `DRIFTED` · `MISSING` · `UNVERIFIED`.

### A.1 · Dominio de datos

| Pieza | Clase | Evidencia |
|---|---|---|
| `public.profile_photo_versions` (8 columnas de estado + CHECKs) | **PRESENT** | `P0_MINIMAL_SCHEMA_R4` §8, aplicado en QA |
| CHECK `ready_requires_derivative` | **PRESENT** | idem — `ready` sin `blurred_path` es imposible por esquema |
| `unique (profile_id, version_no)` y `unique (original_bucket, original_path)` | **PRESENT** | idem |
| Índice único parcial `profile_photo_one_ready` | **PRESENT** | R4 §301; verificado en `..._VERIFIER_R1_READ_ONLY.sql:66` |
| Índice único parcial `profile_photo_one_inflight` | **PRESENT** | `V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql:107` |
| `photo_reveal_requests` / `photo_reveal_events` | **PRESENT** | idem §…; certificado 53/53 |

Dos índices parciales hacen estructuralmente imposibles dos de los estados
prohibidos: dos versiones `ready` y dos operaciones en vuelo.

### A.2 · Storage

| Pieza | Clase | Evidencia |
|---|---|---|
| Bucket `profile-original` (privado, 10 MB, jpeg/png/webp) | **PRESENT** | R4 §16 |
| Bucket `profile-blurred` (privado, 4 MB, webp/jpeg) | **PRESENT** | R4 §16 |
| Policy INSERT en `profile-original` acotada a `folder[1] = auth.uid()` | **PRESENT** | R4 §17 |
| Policy SELECT en `profile-original` | **MISSING por diseño** | R4 §17: «Sin SELECT ni DELETE» |
| Policy DELETE en `profile-original` | **MISSING por diseño** (OBS-04) | consecuencia abajo |
| Policies en `profile-blurred` | **MISSING por diseño** (OBS-05) | sólo `service_role` escribe/lee |

Consecuencia de OBS-04 que este gate convierte en requisito: **el cliente puede
subir y no puede borrar**. Todo original huérfano —cancelado, fallido,
reemplazado— sólo puede limpiarse desde el servidor. Eso no es un descuido: es
la razón de que el borrado tenga que ser una decisión explícita (§F).

### A.3 · RPC

| Función | Clase | Notas |
|---|---|---|
| `photo_rules()` | **PRESENT** | lee `platform_settings['photo_rules']`, no duplica |
| `photo_begin_upload(integer, text)` | **PRESENT** | idempotente, serializa por perfil, ruta generada en servidor |
| `photo_activate(uuid, uuid, text)` | **PRESENT** | verifica que el objeto existe **en la ruta exacta**; versión optimista |
| `photo_set_derivative(uuid, text, integer)` | **PRESENT** | `service_role` obligatorio; retira la anterior |
| `photo_fail(uuid, text)` | **PRESENT** | `service_role` |
| `photo_cancel(uuid, text)` | **PRESENT** | dueño; sólo desde `pending_upload`/`processing` |
| `photo_get_operation(uuid)` + `photo_operation_vm()` | **PRESENT** | VM del contrato |
| `photo_get_rules()` (ART03) | **PRESENT** | proyección de 7 campos |
| **Consumidor de `pg_notify('photo_processing')`** | **MISSING** | grep en todo el repo: sólo la llamada que notifica |

### A.4 · Código

| Pieza | Clase | Evidencia |
|---|---|---|
| `src/server/photo/handler.ts` (blur + original) | **PRESENT** | certificado en QA |
| `src/server/photo/route.ts` (composición, clave de servicio aislada) | **PRESENT** | único punto que lee `serviceRoleKey` |
| `src/v2/photo-ports.ts` | **PRESENT**, pero **sólo 2 operaciones** | `ROUTE_BY_OPERATION` tiene 2 entradas |
| Endpoint de emisión de subida | **MISSING** | — |
| Endpoint de derivado | **MISSING** | — |
| Motor de derivado (`sharp`) conectado | **MISSING** | el esqueleto existe y **no está cableado** |
| `photoDerivation.ts` (esqueleto preservado) | **DRIFTED** | ver A.5 |

### A.5 · Los tres drift medidos

**D-01 · El esqueleto de derivado pide persistir campos que no existen.**
`runPhotoDerivation` llama `versions.activate({ ..., width, height, recipeVersion })`,
pero `photo_set_derivative(uuid, text, integer)` recibe tres argumentos y la
tabla no tiene columnas de dimensiones ni de receta. Hoy ese esqueleto **no se
puede cablear sin decidir** si se añaden columnas o se descartan los campos.

**D-02 · Dos versiones de reglas conviven.**
`photoDerivation.ts` lleva sus propias constantes (`revision:
'photo-rules-2026-10-25'`, `blurredMaxBytes`), mientras la fuente única en base
de datos dice `revision: '2026-10-28'` y **no** declara `blurredMaxBytes`. Un
motor que lea de sus constantes y no de `photo_rules` es una segunda fuente de
verdad de límites. El gate de implementación debe hacer que el motor reciba
las reglas de `photo_rules`.

**D-03 · La reutilización de `photo_begin_upload` deja la extensión mintiendo.**
Al reutilizar una fila `pending_upload`, actualiza `original_mime` y
`original_bytes` pero **no** `original_path`. Si el primer intento fue `png` y el
segundo `image/jpeg`, el objeto se llamará `original.png` y el mime será
`image/jpeg`. No rompe seguridad (el bucket admite los tres tipos y el motor
decodifica los bytes), pero deja un objeto que se describe mal a sí mismo y que
confunde cualquier auditoría posterior. Corrección propuesta en el candidato
SQL, `C1`.

### A.6 · Un `DRIFTED` de contrato, no de datos

`photo_begin_upload` devuelve 9 claves (`operationId`, `photoVersion`, `state`,
`presentation`, `error`, `uploadBucket`, `uploadPath`, `uploadToken`), pero el
modelo del contrato `PhotoOperation` (`models.ts:174-178`) declara **5**.
`uploadBucket`, `uploadPath` y `uploadToken` viajan fuera del modelo.

No es un error —el adaptador los consume y no los expone a la vista— pero sí es
una diferencia no declarada entre lo que el RPC devuelve y lo que el contrato
dice. Debe quedar escrita, porque es exactamente donde se colaría una ruta de
Storage hacia la UI si alguien mapeara el objeto tal cual.

---

## §B · `beginUpload` — contrato exacto

Ya implementado en QA. Lo que el diseño debe **conservar**:

| Requisito | Cómo lo cumple |
|---|---|
| Sólo identidad autenticada | `auth.uid()` nulo → `AUTH_REQUIRED` |
| Sólo para sí mismo | el perfil es `auth.uid()`, no un parámetro |
| Una sola operación en vuelo | índice parcial `profile_photo_one_inflight`; `processing` → `PHOTO_IN_PROGRESS` |
| Lista blanca de tipo | desde `photo_rules.mimeTypes`; si falta la fila → `BACKEND_NOT_READY` |
| Límite de tamaño | `least(maxBytes, 10485760)`; fuera → `INVALID_SIZE` |
| Estado equivalente a `pending_upload` | el valor literal del esquema |
| Idempotencia | reutiliza la fila `pending_upload` viva y devuelve la misma ruta |
| Semántica de reemplazo | **no** retira la versión vigente; ésta sólo se retira cuando la nueva llega a `ready` |
| Sin bucket/ruta arbitrarios | bucket fijado por CHECK a `profile-original`; ruta generada `uid/uuid/original.ext` |

Un detalle que merece leerse dos veces: **el reemplazo no retira la foto actual
al empezar, sino al terminar**. Quien sube una foto nueva y se arrepiente
conserva la anterior. Eso es correcto y hay que preservarlo: retirar antes de
tener la sustituta dejaría a la persona sin foto por una subida fallida.

---

## §C · Escritura en Storage — decisión

Comparación completa en `V2_PHOTO_STORAGE_SECURITY_MODEL_R1.md`. Resumen y
**recomendación**:

**Recomendada: A′ — URL de subida firmada, emitida por el servidor; los bytes
van del navegador a Storage, nunca por el servidor.**

Razones decisivas, no de preferencia:

1. **El cuerpo de una función serverless no admite 10 MB.** El límite de payload
   de entrada (≈4,5 MB en los hosts usados por el proyecto) hace que la opción
   «el servidor recibe los bytes» **rompa el límite de tamaño del propio
   producto**: `photo_rules.maxBytes` son 10 485 760. No es una optimización; es
   una imposibilidad.
2. **La ruta la fija el servidor**, no el cliente: el token se emite para
   `uid/versionUUID/original.ext`, la ruta exacta que ya registró
   `photo_begin_upload`.
3. **Vida corta**: el token de subida caduca; no hay URL reutilizable.
4. **La política INSERT existente queda como defensa en profundidad**, no como
   única garantía.

```
SERVICE_ROLE_BROWSER_EXPOSURE = NEVER
```

La clave de servicio sigue viviendo exactamente donde ya vive: en
`src/server/photo/route.ts`, que no se importa nunca desde el cliente
(`client-server-boundary.test.ts` lo comprueba). Ninguna de las tres opciones la
acerca al navegador; la que sí lo haría —firmar en el cliente— no se contempla.

---

## §D · Original + derivado

```
original subido (bucket privado del dueño)
   → photo_activate      : existe el objeto en la ruta exacta → processing
   → derivado (servidor) : descarga, valida de verdad, desenfoca, sube a profile-blurred
   → photo_set_derivative: ÚNICA puerta a ready
   → ready
```

**La validación P0 es honesta y se declara:** integridad de archivo/imagen y
reglas de producto. En concreto, y sólo esto:

- tamaño real = tamaño declarado (≤ 10 MB);
- formato real por decodificación de cabeceras (no por la cabecera HTTP);
- `width ≥ 320`, `height ≥ 320`, `width×height ≤ 40 000 000`;
- receta `blur-v1` aplicada y derivado ≤ 4 MB.

**No hay** validación humana, ni detección de contenido, ni moderación
automática. No se afirma ninguna de las tres. Cualquier afirmación de ese tipo
en UI o copy sería un incumplimiento del contrato, no una mejora.

---

## §E · Reemplazo y reconciliación con el runtime ya certificado

Lo ya existente, que este gate **no reabre**:

1. `photo_set_derivative` retira todas las `ready` del mismo perfil antes de
   poner la nueva en `ready` (misma transacción).
2. El trigger `photo_invalidate_on_retire_trg` marca `invalidated` toda concesión
   `pending`/`granted` atada a la versión retirada, con
   `invalidated_reason = 'photo_replaced'` y `revision + 1`.
3. `profile_photo_one_ready` impide dos `ready` aunque dos transacciones
   compitieran.
4. Los handles `pv:<uuid>` del runtime de lectura apuntan a **una versión**; una
   versión retirada ya no es servible (`state !== 'ready'` → `NOT_FOUND` en
   `/api/photo/blur`).

Consecuencia que el adaptador debe respetar: **un handle viejo no resucita**.
Tras un reemplazo, la vista debe refrescar la presentación; reintentar la lectura
con el handle anterior da `NOT_FOUND` y eso es correcto, no un error de red.

---

## §F · Estados de fallo

| Fallo | Estado final | Qué NO puede quedar |
|---|---|---|
| subida fallida (red, cancelada por el navegador) | fila `pending_upload`; expira por reutilización | `ready` sin bytes |
| archivo inválido (mime real no admitido) | `failed`, `process_error` saneado | bytes activos con versión inválida |
| tamaño real ≠ declarado | `failed`, `size_mismatch` | activación con metadatos mentirosos |
| derivado falla (decodificación, OOM) | `failed`, `processing_error` | `processing` eterno |
| activación falla (objeto ausente) | excepción `UPLOAD_NOT_FOUND`, fila intacta | `processing` sin original |
| cancelación | `failed`, `cancelled_by_owner` | reaparición posterior |
| reintento | nueva fila `version_no+1` | reutilizar una fila `failed` |

Los cuatro estados prohibidos del brief, y qué los impide:

| Prohibido | Impedido por |
|---|---|
| `ready` sin bytes | CHECK `ready_requires_derivative` + `photo_set_derivative` como única puerta |
| bytes activos sin versión válida | el derivado se escribe **antes** de la activación; si `activate` falla, `photo_fail` |
| dos versiones `active` | índice único `profile_photo_one_ready` |
| original huérfano sin reconciliación | **hoy no está impedido** → `photo_orphan_scan()` en el candidato SQL, más reintento de limpieza (§F.1) |

### F.1 · Los huérfanos son inevitables; lo que no puede pasar es no saberlo

Con escritura cliente→Storage y sin política DELETE, hay tres formas de dejar un
objeto sin versión `ready`: subir y no activar, cancelar, o fallar el derivado.
No se puede prevenir; sí se puede detectar y limpiar. La reconciliación es una
consulta determinista:

```
objeto en profile-original sin versión viva
  = prefijo uid/ cuyos objetos no están en (original_path de versiones
    en pending_upload | processing | ready)
```

Eso se implementa como lectura (`PHOTO_ORPHAN_SCAN`, en el candidato SQL) y como
tarea de limpieza con `service_role`, invocable por el ejecutor de baja de cuenta
y por mantenimiento. **No** como política DELETE para el cliente: darle borrado
de objetos en su carpeta le permitiría borrar el original de su foto vigente y
dejar el blur servible de una foto que ya no existe.

---

## §G · Puerta de onboarding — cuándo está completo

La condición ya está escrita en `V2_P0_ART05_ONBOARDING_R1.sql §5`:

```sql
select 'photo',
       exists (select 1 from public.profile_photo_versions v
                where v.profile_id = p_uid and v.state = 'ready'),
       null::text;
```

Por tanto, y sin inventar nada:

| Momento | ¿`MANDATORY_PHOTO` completo? |
|---|---|
| el usuario elige un archivo | **no** |
| `photo_beginUpload` devuelve ruta | **no** |
| el objeto está en Storage | **no** |
| `photo_activate` → `processing` | **no** |
| derivado subido pero no registrado | **no** |
| `photo_set_derivative` → `ready` | **sí** |
| `onboarding_complete` registra la versión | sí, y `is_eligible` puede pasar a `true` |

Y el detalle que evita una regresión sutil: `onboarding_complete` recibe
`p_expected_photo_version`. Si la foto cambió entre la vista y el envío, la
función responde con la versión esperada. El cliente debe **recargar estado**,
no reintentar con la versión vieja.

---

## §H · Elegibilidad — sin segunda fuente de verdad

```
profile_photo_versions.state = 'ready'
   └─► onboarding_requirement_state().photo
          └─► is_eligible()            (una sola autoridad)
                 └─► onboarding_get_state().stage = 'complete'
                        └─► /ahora
```

El patch de vencimiento de sanciones
(`V2_IS_ELIGIBLE_SANCTION_EXPIRATION_PATCH_CANDIDATE_R1.sql`) cambia
**únicamente** el término de restricción:
`not public.eligibility_access_restricted(p_uid)`. No toca el término de
requisitos ni el de `onboarding_completions`.

**La integración de foto no añade ninguna condición nueva a `is_eligible()`.** Si
algún día se añadiera —por ejemplo «la foto no puede estar pendiente de revisión»—
tendría que ser dentro de `onboarding_requirement_state()`, no en paralelo. Este
gate no propone ningún cambio en `is_eligible()`.

`PHOTO_ELIGIBILITY_BRIDGE = READY` porque no hay nada que construir: la cadena ya
existe y sólo estaba desconectada por falta de productor.

---

## §I · Compatibilidad con el borrado físico de cuenta

Contrato vigente: `V2_PHOTO_ACCOUNT_DELETION_BACKEND_DESIGN_R1.md` — tres fases
(marcar `retired` + invalidar reveal + auditar → borrar objetos de Storage,
idempotente, fuera de la transacción → borrar la fila).

Lo que este gate añade como requisito para que ese ejecutor funcione:

1. **Debe enumerar todas las versiones del perfil, no sólo las `ready`.** Una
   fila `failed` o `pending_upload` puede tener objeto subido: es justo el caso
   del huérfano. Si el ejecutor sólo mira `ready`, deja bytes.
2. **Debe usar `original_bucket`/`original_path` y `blurred_bucket`/`blurred_path`
   de cada fila**, y además barrer el prefijo `uid/` como red de seguridad. Los
   dos primeros sólo cubren lo registrado; el barrido cubre lo no registrado.
3. **El orden importa**: si se borra la fila primero, se pierden las coordenadas
   del objeto. `profiles` cascadea a `profile_photo_versions`, así que borrar
   `auth.users`/`profiles` antes de limpiar Storage deja objetos inalcanzables
   salvo por prefijo — y el prefijo es el uuid, que desaparece con la cuenta.

Ese punto 3 es el que hay que leer dos veces: **`on delete cascade` de
`profiles` hacia `profile_photo_versions` más un Storage que no cascadea es
exactamente el mecanismo que produce «objetos imposibles de reconciliar»**. Hoy
nadie ha borrado una cuenta, así que no hay daño; el diseño tiene que fijar el
orden antes de que lo haya.

`PHOTO_PHYSICAL_DELETE_COMPATIBILITY = PASS` **con esas tres condiciones**, que
son requisitos del ejecutor, no defectos de este diseño.

---

## §J · `legal_hold` y Storage

Medido en `V2_MODERATION_SUPERVISOR_STAFF_QA_ONLY_SUBSTRATE_R2.sql`:

```sql
subject_type text not null check (subject_type in ('profile','case','content'))
```

**`storage_object` no está admitido.** Si una retención legal tiene que cubrir
objetos concretos del bucket —y no sólo «todo el perfil»—, hace falta una
ampliación del CHECK, con su migración y su rollback.

```
STORAGE_LEGAL_HOLD_SCHEMA_CHANGE = YES
```

Y una precisión que evita una falsa sensación de cobertura: **hoy `legal_hold`
sobre `profile` ya cubre la foto**, porque la foto cuelga del perfil y el
ejecutor debe consultar `legal_hold_active('profile', id)` antes de borrar
nada —incluidos objetos de Storage—. Lo que no se puede hoy es retener **un
objeto suelto** sin retener la cuenta entera. Eso es `REQUIRED_SCHEMA_CHANGE`,
no un hueco de seguridad.

No se inventa el valor nuevo. Se registra.

---

## §K · Matriz de pruebas QA

Preparada en `V2_PHOTO_UPLOAD_QA_TEST_MATRIX_R1.md`, con los 15 escenarios
pedidos, precondiciones, llamadas exactas y criterio de PASS. **No ejecutada.**

---

## §L · Dependencia de auth

```
DESIGN_READY
QA_E2E_BLOCKED_BY_AUTH
```

El diseño no depende de AUTH cumplido: toda la cadena de backend está definida.
La **ejecución** de casi toda la matriz exige identidades autenticadas reales,
porque `photo_begin_upload` es `auth.uid()`-based y no hay forma de simular ese
claim sin un usuario de Auth.

Escenarios que sí pueden correr sin usuario: **5 comprobaciones, de las cuales
sólo 2 son escenarios numerados** — P12 (escaneo de huérfanos) y P13
(`service_role` fuera del navegador). Las otras tres son N1 (llamar sin sesión
no produce efecto), N2 (no hay política SELECT sobre los buckets) y N3 (no hay
política DELETE). La diferencia importa: son comprobaciones de sustrato, no
recorridos de producto; un `PASS` suyo no acredita que una persona pueda subir
una foto. El detalle está en `V2_PHOTO_UPLOAD_QA_TEST_MATRIX_R1.md` §1.1.

Los otros trece escenarios necesitan `createUser` autorizado por el owner.

```
QA_E2E_REQUIRES_AUTH_USERS = YES
```

---

## §M · Clasificación de artefactos de este gate

| Artefacto | Clase |
|---|---|
| `V2_PHOTO_UPLOAD_PRODUCER_BACKEND_PREFLIGHT_R1.md` | `HANDOFF` |
| `V2_PHOTO_UPLOAD_QA_IMPLEMENTATION_PLAN_R1.md` | `HANDOFF` · `DESIGN_ONLY` |
| `V2_PHOTO_UPLOAD_QA_CANDIDATE_R1.sql` | `QA_ONLY` · `PREPARED_NOT_EXECUTED` |
| `V2_PHOTO_STORAGE_SECURITY_MODEL_R1.md` | `DESIGN_ONLY` |
| `V2_PHOTO_UPLOAD_QA_TEST_MATRIX_R1.md` | `TEST_PLAN` · no ejecutada |

Sin cambios en Production. Sin cambios en Storage. **Nada pasa a Production.**

---

## Salida

```
PHOTO_BEGIN_UPLOAD                  = READY
PHOTO_STORAGE_WRITE                 = READY
PHOTO_DERIVATIVE_PIPELINE           = GAP
PHOTO_ACTIVATE                      = READY
PHOTO_REPLACEMENT                   = READY
PHOTO_ONBOARDING_BRIDGE             = READY
PHOTO_ELIGIBILITY_BRIDGE            = READY
PHOTO_PHYSICAL_DELETE_COMPATIBILITY = PASS
STORAGE_LEGAL_HOLD_SCHEMA_CHANGE    = YES
SERVICE_ROLE_BROWSER_EXPOSURE       = NO
QA_E2E_REQUIRES_AUTH_USERS          = YES
REMOTE_SQL_EXECUTED                 = NO
PRODUCTION_CHANGED                  = NO
DEPLOY                              = NO
```

**VEREDICTO: `V2_PHOTO_UPLOAD_PRODUCER_BACKEND_BLOCKED`**

Bloqueado por **un** motivo, y es un motivo muy concreto: entre
`photo_activate` y `photo_set_derivative` no hay nadie. El resto del productor
está medido, disponible y sólo espera el puente.
