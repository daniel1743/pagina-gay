# V2 · Plan de implementación — productor de foto (QA)

**Archivo:** `V2_PHOTO_UPLOAD_QA_IMPLEMENTATION_PLAN_R1.md`
**Gate:** `V2_PHOTO_UPLOAD_PRODUCER_BACKEND_PREFLIGHT_R1`
**Clase:** `IMPLEMENTATION_PLAN` · **no implementado**
**Fecha:** 2026-10-29

> **NO remote SQL. NO Production. NO deploy.**

---

## §0 · Alcance

Este plan construye **el productor**: la cadena que convierte un fichero elegido
por una persona en una versión `ready` y, con ella, en la condición que
desbloquea el onboarding. No construye el lector — ya está certificado.

**Dentro:**

| Operación de contrato | Estado medido hoy |
|---|---|
| `photo.getRules` | `NOT_IMPLEMENTED_YET` |
| `photo.beginUpload` | `NOT_IMPLEMENTED_YET` |
| `photo.upload` | `NOT_IMPLEMENTED_YET` |
| `photo.getOperation` | `NOT_IMPLEMENTED_YET` |
| `photo.activate` | `NOT_IMPLEMENTED_YET` |
| `photo.cancel` | `NOT_IMPLEMENTED_YET` |

**Fuera, explícitamente:**

- `photo.readBlurred`, `photo.readOriginal` — `CERTIFIED_AVAILABLE`. **No se reabren.**
- `D-PHOTO-SELF-01` — decisión cerrada. **No se reabre.**
- `photo.requestReveal` / `listRevealRequests` / `respondReveal` / `cancelReveal` /
  `revokeReveal` — escriben el dominio de reveal, no el de la foto. Son **otro
  gate**. Se mencionan aquí sólo para que no se confundan: comparten el prefijo
  `photo.` y nada más.
- `V2_IS_ELIGIBLE_SANCTION_EXPIRATION_PATCH_CANDIDATE_R1.sql` — no se toca.

---

## §1 · La cadena y dónde está rota

```
[1] photo.getRules        MISSING   ninguna superficie sirve photo_rules
[2] photo.beginUpload     RPC OK    photo_begin_upload existe en QA
[3] foto.upload           MISSING   no hay endpoint que emita URL de subida
[4] photo.activate        RPC OK    photo_activate existe y valida el objeto
[5] DERIVADO              MISSING   ← el eslabón que no existe
    photo_set_derivative  RPC OK
[6] photo.getOperation    RPC OK    photo_get_operation existe
[7] photo.cancel          RPC OK    photo_cancel existe
    ───────────────────────────────
[8] onboarding + is_eligible      ya leen state='ready'
```

El eslabón 5 es el único que **no tiene ni sustrato ni código**: entre
`photo_activate` (que deja la fila en `processing` y emite
`pg_notify('photo_processing', …)`) y `photo_set_derivative` (que es la única
puerta a `ready`) **no escucha nadie**. El `pg_notify` no tiene consumidor en
ningún sitio del repo.

Consecuencia, sin adornos: hoy se puede crear una fila `pending_upload`, subir
un objeto y llamar `photo_activate`; la fila queda en `processing` **para
siempre**, y `is_eligible()` es `false` **para siempre**. El productor sin el
eslabón 5 no produce nada: sólo cambia el sitio donde la gente se queda
atascada.

---

## §2 · Orden de implementación

El orden no es de conveniencia: cada paso es verificable sin el siguiente.

### W1 · `photo.getRules` — el servidor lee la regla, no la copia

**Archivo:** `src/server/photo/handler.ts` (extensión del handler existente) y
`src/v2/photo-ports.ts` (`ROUTE_BY_OPERATION`).

```
GET /api/photo/rules
  → select value from platform_settings where key = 'photo_rules'   [service_role o lectura RLS]
  → responde el jsonb tal cual, envuelto en el modelo PhotoRules
```

**Por qué primero:** fija la fuente de verdad antes de que nadie escriba
constantes. Ver §3.

**Aceptación:** la respuesta satisface `PhotoRules` (`revision`,
`recipeVersion`, `mimeTypes`, `maxBytes`, `minWidth`, `minHeight`,
`maxPixels`) y coincide **campo a campo** con la fila de `platform_settings`.
Sin sesión → `401`; no hay regla → `503`, nunca un valor por defecto inventado.

---

### W2 · `POST /api/photo/upload-url` — proyección de `photo.beginUpload` + URL firmada

**Contrato de entrada:** `{ operationId }`.
**Contrato de salida:** lo que ya declara `PhotoOperation`… no. Devuelve
`{ uploadUrl, expiresIn }` y el `operationId`; el cliente no ve bucket ni ruta.

```
1. verifica bearer → uid                              (mismo camino que hoy: /auth/v1/user)
2. lee profile_photo_versions por operationId         [service_role]
3. si profile_id <> uid          → 404 (no 403: no confirma existencia)
4. si state <> 'pending_upload'  → 409 PHOTO_NOT_PENDING
5. emite signed upload URL para (original_bucket, original_path), TTL corto
6. traza photo_upload_url_issued { version, profile, expiresIn }
```

**Decisión de arquitectura:** A′ (URL firmada emitida por el servidor), no A
(política RLS de escritura) ni B (servidor recibe bytes). El argumento decisivo
contra B es dimensional: `maxBytes = 10 485 760` no cabe en el cuerpo de una
función serverless (~4,5 MB), así que B contradice la propia regla de producto.
Detalle completo en `V2_PHOTO_STORAGE_SECURITY_MODEL_R1.md` §3.

**La política RLS INSERT se queda.** No se retira: es defensa en profundidad
para el caso de un token mal emitido.

**Aceptación:** la URL no permite leer; caduca; está atada a una ruta exacta;
una operación `ready` o `failed` no obtiene URL; la operación de otra persona
responde 404.

---

### W3 · `POST /api/photo/activate` — proxy del RPC + arranque del derivado

**Contrato de entrada:** `{ operationId, expectedPhotoVersion }`.
**Contrato de salida:** `PhotoOperation`.

```
1. verifica bearer → uid
2. llama photo_activate(operationId, expectedPhotoVersion)
   CON EL BEARER DEL USUARIO, no con service_role
3. si la fila quedó en 'processing': ejecuta el derivado (W4) en la misma
   petición
4. devuelve photo_get_operation(operationId)
```

El paso 2 es la parte que se equivoca sola: `photo_activate` usa `auth.uid()`,
y con `service_role` ese valor es `NULL` → `AUTH_REQUIRED`. **El servidor
reenvía el bearer del usuario para esa llamada y usa `service_role` sólo para
tocar Storage y para `photo_set_derivative`.** Es la misma separación que ya
hace hoy el endpoint de lectura: identidad para autorizar, clave de servicio
para los bytes.

**Aceptación:** una cuenta no puede activar la operación de otra
(`NOT_FOUND`); activar sin objeto subido da `UPLOAD_NOT_FOUND` y deja la fila
intacta; `expectedPhotoVersion` obsoleto da `PHOTO_VERSION_CHANGED`.

---

### W4 · El derivado — el eslabón 5

**Base reutilizable:** `preserved/agent1-auth-profile-photo-20261025/src/v2/adapters/supabase/server/photoDerivation.ts`
(161 líneas, `NOT wired`). Su orden es el correcto y se conserva:

```
mime → size declarado → markProcessing → download → size real vs declarado
     → inspect (¿decodifica?) → dimensiones → blur → upload blurred → activate
```

**Tres correcciones obligatorias antes de cablearlo:**

| # | Defecto del esqueleto | Corrección |
|---|---|---|
| D-01 | llama a `activate()` pasando `width/height/recipeVersion` que `photo_set_derivative(uuid, text, integer)` **no acepta** | no pasar esos campos; ver §4 |
| D-02 | `PHOTO_RULES` está **hardcodeado** con `revision: 'photo-rules-2026-10-25'` y un `blurredMaxBytes` que no existe en la base | leer `photo_rules` de la DB en cada ejecución (W1); `blurredMaxBytes` pasa a ser derivado de límite del bucket, o se añade a `photo_rules` por `REQUIRED_SCHEMA_CHANGE` |
| D-03 | `photo_begin_upload` reutiliza la fila `pending_upload` sin recalcular `original_path` | `V2_PHOTO_UPLOAD_QA_CANDIDATE_R1.sql` C1 |

**Motor:** `sharp` en el runtime del servidor. Es la única dependencia nueva.

**Los cuatro invariantes de fallo (F del brief), cada uno con su guardián:**

| Invariante | Guardián |
|---|---|
| nunca `ready` sin bytes | `ready_requires_derivative` (CHECK) + el motor sólo llama `photo_set_derivative` tras subir el blur |
| nunca bytes sin versión válida | `photo_activate` exige la fila y la ruta exacta |
| nunca dos `ready` por perfil | índice único parcial `profile_photo_one_ready` |
| nunca un original huérfano sin reconciliar | **no tiene guardián automático** — se detecta con `photo_orphan_scan()` (§C2 del candidato SQL) y se limpia a mano |

El cuarto se declara como aceptado y observable, no como resuelto. Prometer
«cero huérfanos» exigiría un limpiador que este gate no diseña.

**Validación honesta de P0.** El motor comprueba: mime real (por contenido, no
por declaración), tamaño real, decodificación, dimensiones, píxeles máximos.
**No comprueba** que la foto sea de una persona, que sea apropiada, ni que no
sea un dibujo. P0 es validación **técnica**; no hay validación humana ni IA, y
esta frase no debe reescribirse en ningún documento de producto como «revisión
de fotos».

**Aceptación:** un fichero truncado acaba en `failed` con `process_error` en
código cerrado; un fichero de 6 MB declarado como 1 byte acaba en `failed`
(`size_mismatch`), nunca en `ready`; un fallo del derivado **conserva** la
versión `ready` anterior.

---

### W5 · Adaptador de cliente para las seis operaciones

**Archivo:** `src/v2/photo-ports.ts`.
Hoy `ROUTE_BY_OPERATION` mapea sólo las dos lecturas. Hay que añadir las seis.

`photo.upload` es el único que no es una llamada JSON: su firma de contrato es
`Op<Mutation & { operationId, bytes: Blob }, PhotoOperation>`, así que el
adaptador hace `PUT` de los bytes a la URL que obtuvo en W2 y **después** lee
el estado con `photo.getOperation`. El contrato no cambia: el `Blob` sigue
siendo el input.

**Puente de sesión.** `setPhotoRuntimeAccessToken` existe y tiene **0
llamantes**. Sin él, todo lo demás responde `AUTH_REQUIRED`. Cablearlo es parte
del gate de auth, no de éste — se declara como dependencia, no se resuelve aquí.

**Aceptación:** cada operación tiene ruta; una operación sin sesión devuelve
`AUTH_REQUIRED` y no `BACKEND_NOT_READY`; el cliente nunca construye buckets ni
rutas.

---

### W6 · Promoción de capacidades

Las seis entradas de `capabilities.json` no pasan de una vez. La escalera:

```
NOT_IMPLEMENTED_YET → IMPLEMENTED_NOT_CERTIFIED → CERTIFIED_AVAILABLE
```

| Paso | Quién lo autoriza |
|---|---|
| `IMPLEMENTED_NOT_CERTIFIED` | la implementación existe y compila; **lo declara el implementador** |
| `CERTIFIED_AVAILABLE` | evidencia de ejecución real contra QA; **lo declara la matriz §P1–P15**, no el implementador |

Subir de escalón sin la matriz es exactamente el error que este gate existe
para evitar. `photo.getRules` puede llegar a `CERTIFIED_AVAILABLE` con la
prueba P-rules sola; las otras cinco no, porque sin auth no hay ejecución.

---

### W7 · `photo.cancel`

Ya existe el RPC. Sólo necesita ruta y adaptador. Estado final `failed`,
`process_error = 'cancelled_by_owner'`. El objeto huérfano lo detecta
`photo_orphan_scan()`.

---

## §3 · Fuente única de reglas (D-02)

Hoy hay **dos** revisiones vivas:

| Sitio | `revision` | Campos extras |
|---|---|---|
| `photoDerivation.ts` (código, no cableado) | `photo-rules-2026-10-25` | `blurredMaxBytes` |
| `platform_settings['photo_rules']` (base, ART03) | `photo-rules-2026-10-28` | — |

Ninguna es «la buena»: son dos copias divergentes. La regla de este gate:

> La base es la fuente. El código no contiene ninguna constante de reglas.

`photo_rules` ya **coincide exactamente** con el modelo `PhotoRules` del
contrato (`revision`, `recipeVersion`, `mimeTypes`, `maxBytes`, `minWidth`,
`minHeight`, `maxPixels`), así que W1 puede servirlo sin traducción. `revision`
deja de ser un identificador de código y pasa a ser un dato que el servidor
publica — y que puede cambiar sin desplegar.

Si `blurredMaxBytes` se necesita como regla, se añade a `photo_rules`:
`REQUIRED_SCHEMA_CHANGE` de datos, menor, sin DDL. Se declara, no se inventa.

---

## §4 · Metadatos del derivado (D-01) — `REQUIRED_SCHEMA_CHANGE`

`photo_set_derivative(p_version_id uuid, p_blurred_path text, p_blurred_bytes integer)`
no tiene dónde guardar `width`, `height` ni `recipeVersion`. El esqueleto de
derivación los pasa; el RPC vivo no los acepta.

**Lo que no se hace:** `create or replace function photo_set_derivative` con seis
argumentos. Eso **no reemplaza** la función de tres: crea una **segunda**
función. A partir de ahí hay un overload ambiguo, y `photo_set_derivative($1,$2,$3)`
puede resolver a cualquiera de las dos según cómo se llame. Es exactamente el
tipo de cambio que parece pequeño y rompe una certificación.

**Camino correcto, si el owner quiere los metadatos:**

```
1. alter table profile_photo_versions
     add column if not exists blurred_width  integer,
     add column if not exists blurred_height integer,
     add column if not exists recipe_version text;
2. create or replace function photo_set_derivative(
     p_version_id uuid, p_blurred_path text, p_blurred_bytes integer,
     p_width integer default null, p_height integer default null,
     p_recipe_version text default null)
   -- MISMA firma de 3 args visibles por defaults, una sola función
3. verificar que sigue habiendo UNA sola entrada en pg_proc para ese nombre
4. re-ejecutar la certificación de reveal (53/53) porque el cuerpo cambió
```

**Recomendación de este gate:** **no hacerlo ahora.** Los metadatos no son
necesarios para que el onboarding funcione. Añadirlos obliga a re-certificar
reveal, que hoy está certificado y no debe reabrirse. Se aparca con nombre y
propietario: `D-PHOTO-DERIV-01`, decisión del owner.

Mientras no se decida, el derivado **no pasa** `width/height/recipeVersion` y
esas columnas no existen. Nada se inventa.

---

## §5 · Compatibilidad con el borrado físico de cuentas (I)

`profiles.id → auth.users(id) on delete cascade` → al borrar la cuenta se van
las filas de `profile_photo_versions`. **Storage no cascadea**: los objetos
quedan en `profile-original`/`profile-blurred` con un prefijo `uid/` que ya no
corresponde a ninguna fila.

`V2_PHOTO_ACCOUNT_DELETION_BACKEND_DESIGN_R1.md` exige borrar bytes **antes** de
la fila. `photo_orphan_scan()` (§C2) es la red que detecta lo que se escape de
ese orden. Ambos son compatibles sin cambios; el plan los enlaza:

```
borrado de cuenta:
  1. listar objetos por prefijo uid/ en ambos buckets      [service_role]
  2. borrarlos
  3. verificar que no quedan  → si quedan, STOP
  4. borrar la fila de profiles (cascade arrastra las versiones)
  5. photo_orphan_scan() debe devolver 0 para ese uid
```

El paso 3 es el que hace que el borrado sea verificable en vez de confiado.

---

## §6 · `legal_hold` y `storage_object` (J)

`legal_holds.subject_type` tiene CHECK `('profile','case','content')`.
`storage_object` **no** está. Retener un objeto de Storage que no corresponde a
ningún perfil (por ejemplo, un original de una cuenta ya borrada) no es
expresable.

**Clasificación: `REQUIRED_SCHEMA_CHANGE`.** No se inventa un valor, no se
mete la ruta dentro de `subject_id` como si fuera un uuid, no se usa `content`.
Se registra como cambio de esquema pendiente, y su disparador es el borrado
físico con retención — que hoy no está implementado.

Consecuencia práctica hoy: **ningún `legal_hold` puede proteger bytes de
Storage.** Se declara en voz alta porque el diseño de borrado podría asumir lo
contrario.

---

## §7 · Lo que no se hace en este plan

- No se toca `photo_set_derivative` (ver §4).
- No se toca `is_eligible()` ni el patch de sanciones.
- No se crean políticas de SELECT ni DELETE sobre los buckets.
- No se crea un cron ni un worker en segundo plano: el derivado corre en la
  petición de `activate`, que es más simple y más fácil de razonar. Si el
  tiempo de una función serverless no basta para el límite de 10 MB, se
  reconsidera con una medición, no con una intuición.
- No se implementa el dominio de reveal (§0).
- No se promociona ninguna capacidad a `CERTIFIED_AVAILABLE` sin matriz.

---

## §8 · Criterios de aceptación

| # | Criterio | Verificación |
|---|---|---|
| A1 | `photo.getRules` sirve la regla de la base, campo a campo | comparación contra `platform_settings` |
| A2 | ninguna constante de reglas en el código del servidor | `grep` del literal de revisión → 0 |
| A3 | una cuenta sube su foto y llega a `ready` | P1 |
| A4 | otra cuenta no puede escribir en su carpeta ni activar su operación | P2 |
| A5 | `ready` es inalcanzable sin derivado | P4, P7 + CHECK `ready_requires_derivative` |
| A6 | exactamente una `ready` por perfil tras reemplazo | P9 |
| A7 | el reemplazo invalida las concesiones de reveal de la versión retirada | P10 |
| A8 | `is_eligible` sigue siendo `false` en todo el recorrido hasta `ready` | P14 |
| A9 | `is_eligible` pasa a `true` sólo con la versión vigente | P15 |
| A10 | `service_role` no aparece en el bundle del cliente | P13 |
| A11 | los huérfanos son detectables | P12 |

---

## §9 · `DESIGN_READY` frente a `QA_E2E_BLOCKED_BY_AUTH`

Esta distinción es la conclusión operativa del gate, y se mantiene:

### `DESIGN_READY` — lo que este paquete entrega

- arquitectura de escritura elegida y argumentada (A′);
- contrato de los dos endpoints nuevos, con su separación de identidades;
- correcciones exigidas al esqueleto de derivación (D-01, D-02, D-03);
- candidato SQL para C1/C2, sin ejecutar;
- matriz de 15 escenarios.

Un `DESIGN_READY` no autoriza a escribir código sin decidir; autoriza a decidir
con todo delante.

### `QA_E2E_BLOCKED_BY_AUTH` — lo que impide probarlo

La cadena completa necesita **dos** identidades en QA. El agente no las puede
crear (el proyecto no tiene canal SQL desde esta máquina) y no puede sostener
una sesión. Por tanto:

| Bloque | Ejecutable hoy |
|---|---|
| P13, P12 (sin auth) | **sí**, en cuanto exista C2 |
| P2, P3, P4, P5, P8, P11, P14 (RPC directas, con 2 usuarios) | sí, con autorización del owner para `createUser` |
| P1, P6, P7, P9, P10, P15 (endpoints + motor) | **no**, hasta W1–W5 |

Es decir: el dominio se puede certificar **por partes** y hay una parte que no
depende de la implementación. Eso es lo que hace que este gate sea útil aunque
su veredicto sea `BLOCKED`.

---

## §10 · Resumen del plan

| Paso | Operación | Depende de | Bloqueado por |
|---|---|---|---|
| W1 | `photo.getRules` | — | nada (implementable hoy) |
| W2 | `photo.upload` (upload-url) | W1 | — |
| W3 | `photo.activate` (proxy) | W2 | — |
| W4 | derivado (`sharp`) | W3, C1 | decisión `D-PHOTO-DERIV-01` |
| W5 | adaptador cliente (6 ops) | W1–W4 | puente de sesión (gate de auth) |
| W6 | promoción de capacidades | W5 + matriz | dos identidades en QA |
| W7 | `photo.cancel` | W5 | — |

La única tarea implementable **hoy, sin auth y sin decisión pendiente** es
**W1**. Todo lo demás espera: una decisión (`D-PHOTO-DERIV-01`), una
autorización (`createUser` en QA) o una implementación previa.
