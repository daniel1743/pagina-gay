# V2_P0_REQUESTS_BLOCK_INVALIDATION_SEMANTICS_FIX_R1

- **Fecha:** 2026-10-28
- **Modo:** `QA_ONLY / REQUESTS_SINGLE_DEFECT / DESIGN_AND_LOCAL_VALIDATION_FIRST`
- **Destino único:** QA `lbabocnkvdxjuddbaarn` ("Chactivo QA temporal")
- **Production:** `uvggszuvxdrdbaaedqyr` — **NO TOCADA**
- **Ejecución en QA:** **NO**. Este gate no ejecuta nada remoto. El SQL se entrega para la ejecución manual del owner.
- **Veredicto:** `V2_P0_REQUESTS_BLOCK_INVALIDATION_FIX_READY`

---

## 0. Campos exigidos

| Campo | Valor |
|---|---|
| `ROOT_CAUSE` | `private_requests_open_pair_idx` define «solicitud abierta» como `status = 'pending'`, mientras que `requests_send` (dedupe) y `requests_invalidate_on_block` la definen como `status = 'pending' AND reason_code IS DISTINCT FROM 'blocked'`. La fila invalidada ocupa el hueco único que el RPC ya no considera suyo → el `INSERT` choca con `23505`. |
| `CANONICAL_INVALIDATED_REPRESENTATION` | `status = 'pending'` **+** `reason_code = 'blocked'`, proyectada por `requests_vm` como `status = 'invalidated'`. Es la única representación que el contrato escribe hoy (`safety_unblock` no toca la fila; el trigger sólo pone `reason_code` y sube `revision`). `requests_vm` también reconoce `status = 'blocked'` (legado del DDL del repo) como `invalidated`, pero **ART07 nunca escribe ese valor**. |
| `CHOSEN_FIX` | **Opción B**: mantener el estado raw (`pending` + `blocked`) y cambiar **sólo** el predicado del índice único parcial para que una fila bloqueada no cuente como abierta. |
| `WHY_NOT_RESURRECT_OLD_REQUEST` | Resucitar (limpiar `reason_code` o reabrir la fila) viola la semántica fijada: el desbloqueo no debe devolver la vida a una solicitud que fue invalidada por un bloqueo (punto 2), borraría la evidencia de que existió y fue invalidada (punto 3), y la solicitud nueva acabaría reutilizando el id viejo (punto 5). Además `requests_vm` seguiría viendo `revision` y `created_at` de una solicitud que el usuario ya vio como inválida: el historial mentiría. |
| `UNIQUE_INDEX_FINAL_PREDICATE` | `WHERE status = 'pending' AND reason_code IS DISTINCT FROM 'blocked'` |
| `LOCAL_FUNCTIONAL_CHECKS` | 45 comprobaciones, **45 PASS / 0 FAIL** con el fix (y con ART07-R3 desde cero). El mismo banco con el índice actual: **26 PASS / 10 FAIL**, con `23505` reproducible en CASE 5. Detalle en §5. |
| `OLD_REQUEST_REMAINS_INVALIDATED` | **SÍ.** Tras block y tras unblock: `status='pending'`, `reason_code='blocked'`, `revision=2`, y `requests_vm` → `invalidated` con `canAccept=false`, `canCancel=false`. La fila conserva id y no se modifica en ningún momento del fix. |
| `NEW_REQUEST_AFTER_UNBLOCK_CREATED` | **SÍ.** Id nuevo, `status='pending'`, `reasonCode=null`. |
| `NEW_REQUEST_ID_DIFFERS` | **SÍ.** `r2 ≠ r1` verificado explícitamente. |
| `DUPLICATE_OPEN_REQUEST_PREVENTED` | **SÍ.** Un segundo `send` devuelve la solicitud abierta (no crea una tercera) y un `INSERT` directo de una segunda abierta sigue recibiendo `23505`. |
| `CLIENT_23505_EXPOSED` | **NO** en la secuencia del defecto ni en ninguno de los 9 casos (véase §7.1 para el `23505` de carrera concurrente, que es preexistente y ajeno a este gate). |
| `NOTIFICATIONS_DOMAIN_MUTATIONS` | **0**. Este gate no ejecuta SQL remoto; el fix no nombra `notifications` ni ningún productor. |
| `PRODUCTION_CHANGED` | **NO**. |
| `QA_CHANGED` | **NO**. Ni una escritura remota: el QA no se ha tocado en este gate. |

---

## 1. FASE 1 — Recon read-only

### 1.1 Dónde vive cada pieza

| Objeto | Fichero | Línea (R1 / R2) |
|---|---|---|
| Tabla `private_requests` | `p0-canonical-backend-sql-r1/V2_P0_ART07_REQUESTS_R1.sql` | 89-100 / 100-111 |
| `private_requests_open_pair_idx` | ídem | **104-106** / **115-117** |
| `requests_send()` | ídem | 378-467 / 389-478 |
| `requests_respond()` | ídem | 469-542 / 480-553 |
| `requests_cancel()` | ídem | 544-601 / 555-612 |
| `requests_invalidate_on_block()` + trigger | ídem | 233-262 / 233-262 |
| `requests_vm()` | ídem | 264-310 / 264-310 |
| `safety_block()` / `safety_unblock()` | `V2_P0_ART02_SAFETY_R1.sql` | 97-127 / 129-152 |

### 1.2 CHECK constraint de `private_requests.status`

La respuesta **depende del entorno**, y esta es la diferencia que decide el gate.

**En el QA no existe.** El `CREATE TABLE` de ART07 sólo declara `check (from_user_id <> to_user_id)`; no hay ningún `CHECK (status IN (…))` ni en ART07 ni en el packet. Y la tabla del QA **la creó ART07**: el OpenAPI del QA
(`p0-qa-functional-r1/QA_OPENAPI_POST_R2.json`) expone `id, from_user_id, to_user_id, conversation_id, status, message, created_at, updated_at, revision, expires_at, reason_code, client_mutation_id` — **sin** `source_type` ni `source_id`, que sí existen en Production. Es una tabla nueva, no un clon: el único CHECK del QA es el de ART07.

**En Production sí existe**, y está medido en el censo
`CHACTIVO_R2_5_STAGE_B2A_FULL_CATALOG_CAPTURE_OUTPUT.json`
(`project_ref uvggszuvxdrdbaaedqyr`, 2026-10-24, SQL editor, transacción read-only):

```sql
private_requests_status_check
  CHECK (status = ANY (ARRAY['pending','accepted','declined','cancelled','blocked']))
```

Consecuencia inmediata: **`'invalidated'` no es un valor admitido en Production.** La opción A no es sólo indeseable: allí es *imposible* sin alterar además un CHECK.

Vocabulario en uso:

- `pending`, `accepted`, `cancelled` — escritos por los RPC y admitidos en ambos entornos;
- `rejected` — lo escribe `requests_respond` y **Production no lo admite** (allí el valor es `declined`): deuda separada, §6;
- `blocked` — admitido en Production y reconocido por `requests_vm` como `invalidated`; **ART07 nunca lo escribe**;
- `invalidated` — **nunca se escribe**; es sólo un valor de proyección.

> En el QA la ausencia de CHECK hace *tentadora* la opción A; en Production el CHECK la prohíbe. En los dos entornos, B es la única opción que no escribe `status`.

### 1.3 Las tres definiciones de «abierta» (hoy discrepan)

| Sitio | Predicado |
|---|---|
| `requests_send` (dedupe, línea 422/433) | `status = 'pending' AND coalesce(reason_code,'') <> 'blocked'` |
| `requests_invalidate_on_block` (línea 240) | `status = 'pending' AND reason_code IS DISTINCT FROM 'blocked'` |
| `private_requests_open_pair_idx` (línea 104/115) | `status = 'pending'` ← **la que discrepa** |

Las dos primeras son la misma condición escrita de dos formas. La tercera es la única que no distingue la fila invalidada. **Ese es el defecto entero.**

### 1.4 Todo lo que lee `status` / `reason_code`

| Consumidor | Qué hace con una fila `pending` + `blocked` |
|---|---|
| `requests_send` | La **descarta** en el dedupe → intenta insertar → colisión. |
| `requests_respond` | Tras comprobar `status = 'pending'`, corta con `BLOCKED` por `reason_code`. |
| `requests_cancel` | **No** comprueba `reason_code`: una fila invalidada *podría* cancelarse y pasaría a `status='cancelled'` (la UI no ofrece la acción: `canCancel=false`). Comportamiento preexistente; **no se toca** en este gate. |
| `requests_list` | Sin filtro de estado: el historial se lista siempre. |
| `requests_vm` | `reason_code='blocked'` → `invalidated` (**antes** de mirar `status`); `status='blocked'` → `invalidated`; cualquier otro valor desconocido → `invalidated`. |
| `requests_invalidate_on_block` | Marca `reason_code='blocked'` y `revision+1` sin tocar `status`. |

### 1.5 Representación canónica de `INVALIDATED_BY_BLOCK`

**`status='pending'` + `reason_code='blocked'`**, proyectada como `invalidated`. No hay otra escritura en todo el contrato. La solución debe **conservarla**, no sustituirla.

---

## 2. FASE 2 — Evaluación de soluciones

### 2.1 Opción A — escribir un `status` no abierto (`invalidated` / `blocked`)

Posible **sólo en el QA** (allí no hay CHECK). En Production es directamente imposible: el CHECK del §1.2 no admite `invalidated`. Además:

- **Muta el estado raw del historial** (y exigiría una migración de datos para las filas ya bloqueadas).
- **Cambia el comportamiento de funciones certificadas**: `requests_respond` sobre una fila invalidada pasaría de `BLOCKED` a `CONFLICT` (el chequeo `status <> 'pending'` va antes que el de `reason_code`); `requests_cancel` pasaría de "acepta" a `CONFLICT`.
- **Escribe un valor de `status` que la tabla viva de Production no admite.** ART07-R2 lo dice literalmente: *"no se escribe un valor de status que la tabla viva pudiera no admitir"* — y ahora está medido: es cierto.
- Crea una **segunda representación** del mismo hecho que la VM ya sabe proyectar.
- Obligaría a un fix distinto en cada entorno (QA sin CHECK, Production con CHECK) en vez de uno solo válido para ambos.

### 2.2 Opción C — capturar `unique_violation` en `requests_send` y devolver un error de dominio

Arregla el síntoma (deja de verse un `23505` crudo) pero **no cumple la semántica**: el punto 4 exige que después del desbloqueo se pueda **crear** una solicitud nueva. Con C la creación sigue siendo imposible; sólo cambia el mensaje.

### 2.3 Opción C′ — limpiar `reason_code` en `safety_unblock`

Prohibida explícitamente por el gate: es resurrección de la solicitud vieja.

### 2.4 Opción C″ — borrar la fila invalidada al bloquear

Destruye el historial y contradice el punto 3.

### 2.5 Opción B — corregir el predicado del índice

| Criterio del gate | A | B | C |
|---|---|---|---|
| Menor mutación de datos históricos | ✗ (UPDATE masivo) | **✓ ninguna** | ✓ |
| Menor impacto en funciones certificadas | ✗ (cambia respond/cancel) | **✓ ninguna función cambia** | ✗ (cambia send) |
| Compatibilidad con Requests VM | ✓ | **✓ idéntica** | ✓ |
| Idempotencia | ✓ | **✓** | ✓ |
| Conservación de historial | ✓ parcial | **✓ total** | ✓ |
| Cero resurrección | ✓ | **✓** | ✗ (no resuelve) |
| Nueva solicitud tras unblock | ✓ | **✓** | ✗ |
| Protección contra dos abiertas | ✓ | **✓** | ✓ |

**Elegida: B.**

### 2.6 Por qué B es consistente con *todo* el contrato (no se copió el ejemplo del gate)

1. **Alinea las tres definiciones de abierta** (§1.3): la del índice pasa a ser exactamente la del dedupe y la del trigger. El índice deja de ser la excepción.
2. **La VM no cambia de comportamiento**: `requests_vm` decide por `reason_code` antes que por `status`, así que la fila vieja sigue proyectándose `invalidated` — con o sin índice nuevo.
3. **`requests_respond` conserva su respuesta certificada** (`BLOCKED`) porque la fila sigue en `pending`.
4. **`requests_cancel` conserva su comportamiento** (incluida su peculiaridad §1.4): no se toca.
5. **NULL-safe**: `reason_code IS DISTINCT FROM 'blocked'` es `true` cuando `reason_code` es `NULL`, así que toda solicitud normal sigue contando como abierta.
6. **No depende de ningún CHECK**: no escribe `status` ni `reason_code`.
7. **El contrato de unicidad se mantiene**: se sigue exigiendo un único `(from_user_id, to_user_id)` entre las filas que **el contrato considera abiertas**. Las filas bloqueadas no son abiertas para nadie más.

---

## 3. Artefactos entregados

| Fichero | SHA-256 | Qué es |
|---|---|---|
| `V2_P0_REQUESTS_BLOCK_INVALIDATION_SEMANTICS_FIX_R1.sql` | `c3527da4451d998b1fb3d9b916c592b1040adb3015d17f97fa2a71b2c639a3c5` | **Se ejecuta en el QA.** Cerradura de destino + medición read-only + fix + postcondición + medición final. |
| `v2-integration/preserved/p0-canonical-backend-sql-r1/V2_P0_ART07_REQUESTS_R3.sql` | `e44ab37e86c51e0f35131e19e0d4f52838d023fe3fa9e65788972f2352ca4fd` | **Artefacto canónico corregido**, para que todo entorno que nazca de ART07 nazca sin el defecto. |

`V2_P0_ART07_REQUESTS_R1.sql` y `R2.sql` **no se editan**. El R3 es un fichero nuevo al lado; su delta respecto a R2 son exactamente tres cosas (verificado con `diff`):

1. cabecera (gate/versión/delta);
2. el preflight de duplicados, que ahora cuenta abiertas con el mismo predicado (si no, un entorno con dos filas bloqueadas del mismo par abortaría sin motivo);
3. el índice: `drop index if exists` + `create unique index … where status='pending' and reason_code is distinct from 'blocked'`.

Los **cuerpos de función de R3 son byte a byte idénticos a R2** (comprobado extrayéndolos de ambos ficheros y comparando).

### 3.1 Qué hace el SQL de aplicación

- **Cerradura**: exige `set p0.confirm_target = 'lbabocnkvdxjuddbaarn'` en el mismo batch y el bucket `profile-original`; si no, aborta.
- **Bloque A (read-only)**: índice actual, cuántas filas `pending`+`blocked`, cuántas abiertas, pares abiertos duplicados y **índices únicos gemelos** sobre el par. Aborta si hay duplicados abiertos, si hay un índice gemelo (mientras exista, el defecto sigue vivo) o si el índice no está.
- **Bloque B (el fix)**: `drop index` + `create unique index` con el predicado acordado, dentro de una transacción, con **postcondición** que aborta y deshace si el índice no quedó único, válido y con el predicado correcto.
- **Bloque C**: medición final para el registro.
- **No** toca datos, funciones, triggers, RLS, policies ni privilegios.

### 3.2 Coste y reversión

`drop index` + `create unique index` toman un `ACCESS EXCLUSIVE` breve sobre `private_requests`. En el QA (tabla diminuta) es despreciable. Si algún día se aplica en caliente sobre una tabla grande, hay que usar `CONCURRENTLY` en dos pasos — fuera del alcance de este gate.

Reversión: volver a crear el índice viejo con su predicado (`where status = 'pending'`). **Ojo:** en un par con dos filas `pending` bloqueadas, el índice viejo **ya no se puede construir** (medido, §5.4). Es decir, la vuelta atrás sólo es posible antes de que se acumulen dos filas bloqueadas del mismo par.

---

## 4. Semántica resultante (los 6 puntos del gate)

| # | Semántica exigida | Cómo queda con B |
|---|---|---|
| 1 | Un bloqueo invalida la solicitud pendiente | `requests_invalidate_on_block` (sin cambios): `reason_code='blocked'`, `revision+1`, `status` intacto |
| 2 | Desbloquear **no** resucita | `safety_unblock` sólo borra la fila de `blocks`; no toca `private_requests` |
| 3 | La histórica sigue reconocible como invalidada | `requests_vm` → `invalidated` por `reason_code`; id, `revision` y `created_at` intactos |
| 4 | Tras desbloquear se puede crear UNA nueva | el índice ya no cuenta la bloqueada → `INSERT` permitido |
| 5 | La nueva tiene id nuevo | fila nueva (`gen_random_uuid()`), verificada distinta |
| 6 | Nunca dos abiertas reales | índice único sobre las abiertas reales + prueba negativa con `INSERT` directo |

---

## 5. Validación local (PostgreSQL 17.11 desechable)

### 5.1 Banco

`v2-integration/preserved/p0-requests-block-invalidation-r1/local/`

- `00-base.sql` — tablas con la forma de los artefactos (ART02/05/06/07) y **el índice en su estado actual** (`where status='pending'`), más semilla: A y B elegibles, C existe pero no es elegible.
- `10-functions.sql` — **generado** por `extract.sh`, que **extrae literalmente** los cuerpos de `safety_*`, `onboarding_*`, `is_eligible`, `person_card`, `get_or_create_direct_conversation`, `requests_*` y el trigger, desde los artefactos. No se recopió nada a mano: si el artefacto cambia, el banco cambia con él.
- `10-cases.sql` — CASE 1..9 con aserciones; el mismo fichero corre antes y después del fix.
- `run.sh pre` / `run.sh post <sql>` — dos bases idénticas; **la única variable es el índice**.

Salidas guardadas: `out-pre-fix.txt`, `out-post-fix.txt`, `out-r3.txt`.

### 5.2 Antes del fix (estado del QA hoy)

`26 PASS / 10 FAIL`. La secuencia del gate se reproduce exactamente:

```
CASE 5 | send tras unblock PASS               | f | 23505 llave duplicada viola restricción de unicidad «private_requests_open_pair_idx»
CASE 5 | id nuevo distinto del invalidado     | f | no hubo id: SQLSTATE 23505
CASE 6 | no crea una tercera: devuelve la abierta | f | 23505 …
CASE 8 | A->B abierta antes del block          | f | 23505 …
CASE 9 | ningun send expone 23505 al cliente   | f | fallos con 23505=4
```

Estado final del banco pre-fix: **una sola** fila `pending`+`blocked` en A→B (el par muerto) y la fila A→C intacta — el defecto es del par, no global. CASE 6/7/8 fallan **por arrastre**, no por causas propias.

### 5.3 Después del fix

`45 PASS / 0 FAIL`, con el mismo `10-cases.sql`:

| Caso | Comprobaciones | Resultado |
|---|---|---|
| BANCO | 5 | A/B elegibles, C no; índice presente; sin datos previos |
| CASE 1 send → pending | 2 | `pending`, `outgoing` |
| CASE 2 duplicado | 3 | mismo id por `client_mutation_id` y por par; una sola abierta |
| CASE 3 send → block | 7 | raw `pending`+`blocked`+`revision=2`; VM `invalidated`, `canAccept/canCancel=false` |
| CASE 4 unblock | 5 | raw intacta; VM sigue `invalidated` |
| CASE 5 send tras unblock | 4 | **PASS**, id nuevo ≠ viejo, `pending`, sin `reasonCode` |
| CASE 6 tercera send | 3 | devuelve la abierta; abiertas=1; **`INSERT` directo de otra abierta → `23505`** |
| CASE 7a accept | 4 | `accepted`, `conversationId`, 2 miembros, reintento idempotente |
| CASE 7b reject | 2 | `rejected` |
| CASE 7c cancel | 1 | `cancelled` |
| CASE 8 block de nuevo | 6 | A→B invalidada; **A→C intacta**; rechazada y cancelada intactas |
| CASE 9 | 2 | **ningún `23505` en ningún send** |

Estado final: `pending+blocked` (r1), `accepted`, `cancelled`, `rejected`, `pending+blocked` (r5) y A→C `pending`. **Dos filas bloqueadas del mismo par coexisten** — es historial, no apertura.

### 5.4 ART07-R3 desde cero, y pruebas negativas

- **R3 sobre un banco con el índice viejo**: instala limpio, deja el predicado nuevo y los 9 casos dan **45/45**. Los cuerpos extraídos de R3 son **idénticos** a los de R2.
- **Idempotencia**: ejecutar el fix por segunda vez deja el mismo índice (`P0_FIX_POSTCONDITION_OK`), sin error.
- **Guard de índice gemelo**: con un índice único extra sobre el par, el fix **aborta** con `P0_FIX_ABORT[índice gemelo]` y no toca nada.
- **Hallazgo colateral**: tras el fix, intentar crear el índice **viejo** falla con `23505` — las dos filas bloqueadas del mismo par ya no caben en el predicado antiguo. Es la demostración más directa de que las dos definiciones son materialmente distintas.

### 5.5 Reproducir

```bash
cd v2-integration/preserved/p0-requests-block-invalidation-r1/local
./run.sh pre                                                   # reproduce el 23505
./run.sh post "<ruta>/V2_P0_REQUESTS_BLOCK_INVALIDATION_SEMANTICS_FIX_R1.sql"   # 45/45
```

Requiere PostgreSQL 17 local (`C:/Users/Lenovo/PostgreSQL/17/bin`). El banco es desechable (`local/pgdata`), no toca el QA ni Production.

---

## 6. Qué NO se ha hecho

- **No se ejecutó nada contra el QA.** `QA_CHANGED = NO`.
- **No se preparó ni tocó el diferencial de Production.** `PRODUCTION_CHANGED = NO`.
- **Notifications**: 0 mutaciones. Se mantiene `PRIVATE_REQUEST_NOTIFICATION_COUNT = 0` y `C06_STATUS = C06_BLOCKED_MISSING_PRODUCER`; **no se arregla aquí**.
- **Presence, Photo, Onboarding, OPIN y Esencias**: intactos; ningún artefacto los nombra.
- **Otros índices**: no se tocan. El fix sólo sustituye `private_requests_open_pair_idx` y aborta si detecta un índice gemelo.
- **Deudas separadas registradas, no corregidas:**

  | Deuda | Qué es | Evidencia |
  |---|---|---|
  | `SAFETY_REPORT_STATUS_AUTH_ACL_DRIFT` | ART02 concede `safety_report_status` sólo a `service_role`, pero `authenticated` la ejecuta por las default privileges de Supabase | certificación funcional R1, §4 |
  | `REQUESTS_STATUS_VOCABULARY_DRIFT` | `requests_respond` escribe `status='rejected'`; Production sólo admite `declined`. En Production el reject fallaría por CHECK, y `requests_vm` proyectaría `declined` como **`invalidated`** (cae en el `else`) | censo Production 2026-10-24 (`private_requests_status_check`) + ART07 línea 547 |
  | `REQUESTS_MESSAGE_MAX_DRIFT` | ART01 siembra `request_message_max = 500`; Production tiene `CHECK (char_length(message) <= 300)`. Un mensaje de 301–500 caracteres fallaría allí | seed ART01 línea 83 + censo Production (`private_requests_message_check`) |

  Ninguna se toca aquí: este gate es **un solo defecto**, y las tres viven en otros artefactos (ART01/02) o en el vocabulario del contrato. Pero las dos de REQUESTS afectan al mismo dominio y deben resolverse **antes del diferencial de Production**.

---

## 7. Riesgos residuales y notas para el owner

1. **`23505` de carrera concurrente (preexistente, fuera de alcance).** Dos `requests_send` simultáneos del mismo actor al mismo destinatario con `client_mutation_id` distintos: ambos pasan el dedupe, uno gana y el otro recibe `23505`. **No tiene nada que ver con el bloqueo** — ocurre igual hoy con dos envíos en paralelo. El gate pide que no se exponga `23505` en la secuencia del defecto, y eso se cumple; arreglar la carrera exigiría tocar `requests_send` (una función certificada) y no se justifica en un fix de «un solo defecto». Si se quiere cerrar, es un gate propio.
2. **Índice gemelo: existe en Production, no en el QA.** El censo del 2026-10-24 muestra **dos** índices idénticos en Production:
   `private_requests_open_pair_idx` y `private_requests_pending_unique_idx`, ambos
   `UNIQUE (from_user_id, to_user_id) WHERE status = 'pending'`. El QA sólo tiene el
   primero (lo creó ART07), así que el fix pasará el guard allí. **En Production, el
   fix abortará a propósito**: mientras el gemelo siga con el predicado viejo, el
   defecto sobrevive aunque se cambie el otro. El diferencial de Production tiene que
   tratar los dos (reemplazar uno y retirar el duplicado, o reemplazar ambos).
3. **CHECK de `status` en Production.** Irrelevante para este fix: no se escribe ningún `status`. Es, en cambio, la razón por la que A queda descartada (§1.2, §2.1).
4. **Orden de aplicación.** El fix del índice debe aplicarse **antes** de re-ejecutar el arnés funcional; si no, CASE 5 seguirá fallando.
5. **Recertificación.** Después de aplicar, el dominio REQUESTS hay que re-certificarlo (el informe anterior quedó `BLOCKED` por este único defecto). Eso no lo hace este gate.
6. **Concurrencia del `drop/create index`.** Ver §3.2.

---

## 8. Veredicto

`V2_P0_REQUESTS_BLOCK_INVALIDATION_FIX_READY`

Diseño demostrado localmente (9/9 casos, más pruebas negativas), artefacto canónico corregido (ART07-R3) y SQL de aplicación con cerradura, preflight, postcondición y guard de índice gemelo. **Nada ejecutado contra el QA.** El owner ejecuta `V2_P0_REQUESTS_BLOCK_INVALIDATION_SEMANTICS_FIX_R1.sql` cuando lo decida.
