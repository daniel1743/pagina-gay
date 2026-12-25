# V2 · Notificaciones P0 · Preflight final del sustrato

**Gate:** `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_PREFLIGHT_R1`
**Modo:** `READ_ONLY / STATIC_REVIEW_ONLY / NO_EXECUTION`
**Fecha:** 2026-10-27
**Destino de los SQL:** QA `lbabocnkvdxjuddbaarn` (nunca Production en este gate)

> **No se ha ejecutado nada.** No se ha tocado QA, ni Production, ni se ha desplegado.
> Este documento es una revisión estática de los dos SQL y del diseño ya aceptado.

**Paquete heredado:** `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_READY` — aceptado a nivel de diseño.
**Decisión vigente:** `OD-1 = BODY`. La ejecución SQL **sigue sin autorizar**.

---

## 0. Qué ha producido este gate

1. **Auditoría sintáctica** línea a línea del SQL de normalización y del verificador.
2. **10 defectos corregidos** en el SQL de normalización y **11 carencias cerradas** en el verificador.
   Los dos SQL han cambiado respecto al paquete aceptado; los hashes finales están en §9.
3. **Confirmación** de los puntos 3, 4, 5, 6 y 7 del encargo (§3–§7 de este documento).
4. **Exposición literal** de `OD-2 … OD-7` como **seis** decisiones abiertas (§1).

Lo que este gate **no** hace: no ejecuta, no autoriza, no cambia el contrato (`src/contracts/`),
no toca `capabilities.json`, no toca frontend, no abre el gate de Production.

---

## 1. Decisiones del owner

### 1.1 Cerrada

| ID | Decisión | Estado |
|---|---|---|
| **OD-1** | `body` vs `content` | **DECIDIDA por el owner: `BODY`.** Se conserva `NotificationVM.body` como semántica canónica. No se añade `content` como cuarta representación. |

El SQL implementa OD-1: la columna física `message` sigue siendo el almacenamiento y
`body` es una proyección `GENERATED ALWAYS AS (message) STORED`. Si existiera una columna
`content`, la guarda `$guard$` **aborta** (firma de otra migración).

### 1.2 Abiertas — son **SEIS** (OD-2 … OD-7), no cinco

> **No se asume aprobación del owner sobre ninguna de las seis.** Las recomendaciones de
> abajo son técnicas; la decisión es de producto. Ninguna bloquea la ejecución en QA:
> el paquete funciona con los valores recomendados y cambiarlas es una edición localizada.

#### OD-2 · ¿Borrado directo de una notificación?

- **Pregunta:** ¿`authenticated` debe poder hacer `DELETE` sobre sus filas (o un `dismiss()`)?
- **Recomendación:** no en P0. El paquete deja `authenticated` con **sólo `SELECT`** y sin
  policy de `DELETE`; si más adelante se quiere, se añade `notifications_dismiss(uuid)`
  `SECURITY DEFINER` con `where id = p_id and user_id = auth.uid()`.
- **Si se rechaza** (es decir, si el owner quiere borrado ya): hay que añadir esa función o
  una policy `for delete using (user_id = auth.uid())` **más** el `GRANT DELETE`. Eso amplía la
  superficie de escritura y obliga a re-verificar el bloque de autoridad (§5). El SQL actual
  no lo implementa.
- **¿Bloquea QA?** No.

#### OD-3 · ¿`opin_likes` / reacciones notifican?

- **Pregunta:** ¿toda interacción de OPIN genera notificación?
- **Recomendación:** no. El contrato congelado no tiene evento `opin_like`; existe
  `opin_reaction`, y el productor se adjunta a `opin_reactions`. Añadir otro evento es un
  cambio de **contrato**, no de backend.
- **Si se rechaza:** habría que abrir el `NotificationEventName` cerrado (15 eventos) a un
  decimosexto valor, tocar `models.ts` y el adaptador. Fuera del alcance de este paquete.
- **¿Bloquea QA?** No.

#### OD-4 · ¿`private_request_rejected` notifica?

- **Pregunta:** ¿el rechazo de una solicitud de privado genera notificación?
- **Recomendación:** no en P0. Es señal negativa, sin copy aprobado. El evento **sí está ya
  en la allowlist del emisor**, así que el rechazo no requiere DDL nueva.
- **Si se rechaza:** habilitar la rama `rejected` en `notifications_produce_private_request_status()`
  es una edición de tres líneas (el emisor ya lo admite); requiere además copy aprobado.
- **¿Bloquea QA?** No.

#### OD-5 · ¿`inApp = false` suprime la fila o sólo la oculta en cliente?

- **Pregunta:** ¿qué significa desactivar una categoría in-app?
- **Recomendación:** **suprimir en el emisor**. Así el contador de no leídos no miente.
- **Si se rechaza** (si se prefiere "se guarda pero no se pinta"): el emisor dejaría de leer
  la preferencia y la fila se insertaría igualmente; el cliente tendría que filtrar, y
  `notifications_unread_count()` contaría algo que el usuario nunca verá.
- **¿Bloquea QA?** No. **Ya está implementado como se recomienda** (`notification_emit` lee
  `user_preferences.preferences #>> '{notifications,categories,<cat>,inApp}'` y devuelve
  `null` sin insertar cuando vale `'false'`).

#### OD-6 · Mapa histórico de `type` para Production

- **Pregunta:** ¿qué `type` históricos de V1 (`info`, `private_request`, …) existen y cómo se
  mapean a los 15 eventos del contrato?
- **Recomendación:** definirlo **antes del gate de Production**, no ahora. En QA no hay filas
  (la guarda exige 0) y por tanto no hay nada que mapear.
- **Si se rechaza** (si se quiere resolver ya): hace falta un censo de valores distintos de
  `type` en Production (consulta de sólo lectura) y una tabla de mapeo a los 15 eventos. No
  requiere DDL, pero sí una decisión de producto.
- **¿Bloquea QA?** No. **Bloquea Production:** sí, de forma latente (ver §2.3, riesgo R-1).

#### OD-7 · ¿Es aceptable que el escritor heredado falle con `NOTIFICATION_WRITER_FORBIDDEN`?

- **Pregunta:** la guarda de escritor sólo deja insertar al emisor; cualquier `INSERT`
  heredado que aún quedara vivo fallará en duro.
- **Recomendación:** **sí**. Esos caminos ya están rotos por el `42702` de
  `send_private_message` / `respond_private_request`; fallar fuerte y visible es preferible a
  duplicar escrituras con dos ortografías.
- **Si se rechaza:** habría que retirar el trigger `notifications_writer_guard`, con lo que se
  pierde la garantía de escritor único (idempotencia por `dedupe_key`, supresión por
  preferencia y supresión de auto-notificación dejarían de ser universales).
- **¿Bloquea QA?** No.

---

## 2. Auditoría sintáctica final

### 2.1 Chequeos ejecutados y resultado

| Chequeo | Resultado |
|---|---|
| Una sola transacción | `begin;` (l. 25) → `commit;` (l. 943). Nada fuera del bloque salvo comentarios. |
| `WHERE … WHERE …` accidental | **0 coincidencias** (búsqueda `where[^;]*where`). |
| Línea duplicada de una edición previa | **0** líneas consecutivas idénticas no vacías. |
| Fragmento antiguo + fragmento corregido coexistiendo | **0**: el antiguo `update … set user_id = user_id` fue **eliminado**, no comentado (§3). |
| `UNION` incompletos | El SQL de normalización **no contiene ningún `UNION`**. El verificador usa `union all` con 71 ramas, todas de 5 columnas (comprobado por script). |
| Comas / paréntesis | Balance de paréntesis `0` con profundidad mínima `0` en ambos archivos (escáner consciente de dollar-quotes). |
| Dollar-quotes | Todos los tags con número par de apariciones; 15 bloques `DO` y 13 funciones, todos cerrados. |
| Casts internos | `::regclass` sólo **después** de comprobar `to_regclass(...) is not null`; `'jsonb'::regtype`, `'public'::regnamespace`, `::name` para las sobrecargas de `has_*_privilege` (text→name es *assignment-only*: sin el cast la llamada es ambigua). |
| `pg_policies.with_check` | **No se usa.** El paquete sólo crea una policy `FOR SELECT` (`using`, no `with_check`) y **elimina** cualquier otra policy existente, incluidas las de escritura que pudieran tener `with_check`. |
| Columnas inexistentes | Cada referencia se contrastó con el repo: `opin_comments(id, post_id, author_id, …)`, `opin_reactions(post_id, user_id, reaction)` (PK compuesta), `private_messages(conversation_id, sender_id)`, `conversation_members(conversation_id, user_id, left_at)`, `blocks(blocker_id, blocked_id)`, `user_preferences(user_id, preferences, updated_at)`, `private_requests(…, status, conversation_id)`. Todas las que pueden faltar en el sustrato vivo están **guardadas** por `to_regclass` o por `information_schema`. |
| Referencias a columnas generadas | Prohibidas en el `INSERT` del emisor (l. 386-388) y verificadas por regex en el verificador (§8, V-5). El índice único y el `ON CONFLICT` usan **columnas reales** (`user_id, type, dedupe_key`), nunca generadas. |
| `CREATE OR REPLACE FUNCTION` | 13 funciones, todas `create or replace`; ninguna dependencia de firmas previas. Las dos de `private_requests` se generan con `format()` porque sus columnas de identidad se detectan en runtime. |
| `SECURITY DEFINER` | Todas las funciones del paquete (emisor, productores, API de lectura, preferencias, triggers) son `SECURITY DEFINER` con `set search_path = public, pg_temp`. **Ninguna excepción.** |
| Triggers | Todos con `drop trigger if exists` previo; los de tablas opcionales, dentro de `execute` guardado por `to_regclass`. |
| Grants / revokes | `revoke all … from public/anon/authenticated` en el emisor y en la API de lectura; `grant execute … to authenticated` sólo en la API de lectura y preferencias; `grant execute … to service_role` en el emisor; tabla: `anon` nada, `authenticated` sólo `SELECT`, `service_role` DML operativo. |
| Bloques `DO` | 15, todos con `raise exception` para abortar (fail-closed) y `raise notice` para dejar rastro en el log del editor. |
| `BEGIN`/`COMMIT` | Un solo par, envolviendo todo. Un `raise exception` en cualquier guarda aborta la transacción completa. |
| Dependencias "objeto creado antes de usarse" | El índice único que necesita el `ON CONFLICT` del emisor se crea en §8, **después** de la función. Es seguro porque el script no ejecuta ningún `INSERT` (precondición de 0 filas y ningún trigger de dominio se dispara durante el run); en la primera emisión real el índice ya existe. Se deja anotado aquí para que no parezca un descuido. |

### 2.2 Defectos encontrados y corregidos en este gate

Once cambios en `…_QA_R1.sql`. Los cinco primeros son **fallos reales** que habrían abortado
el run o roto un productor en runtime; el resto son guardas que faltaban.

| # | Defecto | Consecuencia si se ejecutaba tal cual | Corrección |
|---|---|---|---|
| **QA-1** | `drop trigger if exists private_request_notification_state on public.private_requests;` **sin guarda** | `DROP TRIGGER … ON <tabla>` falla con *relation does not exist* **aunque lleve `IF EXISTS`**. Si `private_requests` no existe, aborta toda la transacción — justo el caso que `$peers$` tolera con un `notice`. | Envuelto en `do $legacy$` con `to_regclass(...) is not null` + `execute`. |
| **QA-2** | El productor de aceptación referenciaba `new.conversation_id` siempre | Si el sustrato vivo no tiene esa columna, el trigger falla en runtime en **cada** cambio de estado de una solicitud. | La expresión del `intent` se elige en tiempo de generación (`%3$s`): con columna → `kind=conversation`; sin columna → `kind=request`. |
| **QA-3** | `create trigger … after update of status` sin comprobar la columna | `CREATE TRIGGER … OF status` sobre una columna inexistente falla al crear el trigger. | Sólo se adjunta si `private_requests.status` existe; si no, `notice` y no se adjunta. |
| **QA-4** | El productor de privados consulta `conversation_members` sin comprobar que exista | Trigger instalado que falla en el primer mensaje privado. | Se exige `to_regclass('public.conversation_members') is not null` para adjuntarlo. |
| **QA-5** | `update public.notifications set dedupe_key = … where dedupe_key is null` | Inofensivo pero es un `UPDATE` de negocio **muerto**: la guarda garantiza 0 filas. | Eliminado. El cambio de forma se hace sólo con `set default` + `set not null`. |
| **QA-6** | Faltaba huella del sustrato | El script normalizaba sin comprobar que las decisiones de autoridad seguían aplicando. | §0b: aborta si `user_id` no tiene FK a `profiles`, si `authenticated` ya puede `INSERT`/`UPDATE`, o si **no** puede `SELECT`. Las tres son estables antes y después del run (reejecutable). |
| **QA-7** | Faltaba comprobar columnas `NOT NULL` sin `DEFAULT` fuera del emisor | Un `notification_type NOT NULL` heredado haría fallar **toda** emisión en runtime, con un error opaco. | §1f: aborta nombrando las columnas que el emisor no escribe. |
| **QA-8** | Las columnas generadas no verificaban que su fuente sea real | `body ← message` sería un ciclo si `message` fuese generada. | `$body$`, `$event$`, `$entity$` abortan si la fuente es generada. |
| **QA-9** | El emisor quedaba **sin `EXECUTE` para nadie** salvo el owner | `service_role` (servidor) no podía producir, contradiciendo §5. | `grant execute … to service_role`, guardado por existencia del rol. La tabla sigue sin `INSERT` para nadie: la guarda de escritor manda. |
| **QA-10** | `on conflict … do update set preferences = coalesce(public.user_preferences.preferences, …)` | Referencia de tabla calificada con esquema dentro de `DO UPDATE`: gramática frágil entre versiones. | `insert into … as up …` y referencias por alias (`up.preferences`). |
| **QA-11** | El `notice` de `private_requests` decía "sin status" también cuando faltaba el productor | Diagnóstico engañoso. | Texto corregido a "sin columna status (o sin productor)". |

**Ninguno de estos cambios altera la semántica aceptada**: el modelo (legacy almacena,
contrato proyecta), la autoridad (RLS lectura / RPC escritura) y el orden de ejecución son los
mismos del paquete aceptado.

### 2.3 Riesgos residuales (no son defectos; son abortos deliberados)

- **R-1 · `type` ausente o `notification_type NOT NULL`.** Si el sustrato vivo tiene
  `notification_type` en lugar de `type`, o lo tiene además como `NOT NULL` sin `DEFAULT`, el
  script **aborta** en `$guard$` o en `$writable$` nombrando la columna. No se adivina un
  mapeo: es exactamente OD-6. **Esto es el comportamiento correcto**, pero el owner debe
  saber que puede ocurrir.
- **R-2 · `private_requests` con un par de columnas de identidad distinto** de
  `requester_id/recipient_id` o `from_user_id/to_user_id`: aborta con mensaje explícito.
- **R-3 · Dependencias de las vistas/funciones ajenas sobre `notifications.body`.** Si algo
  dependiera de la `body` muerta (`DEFAULT ''`), el `DROP COLUMN` falla y aborta. Con 0 filas
  es improbable, pero es un aborto limpio, no una pérdida de datos.
- **R-4 · Realtime.** Si `supabase_realtime` no existe, se avisa y no se hace nada; el
  verificador lo marcará `FAIL` porque la publicación es parte del P0.

---

## 3. El no-op de `user_id`

**Ya no existe.** El paquete aceptado lo había sustituido, y este preflight lo confirma:
`update public.notifications set user_id = user_id where user_id is null;` **no aparece en el
archivo** (búsqueda literal: 0 coincidencias) y no queda como comentario.

El único tratamiento de `NULL` en `user_id` es el bloque fail-closed `$recip$` (l. 149-158):

```sql
select count(*) into v_null from public.notifications where user_id is null;
if v_null > 0 then
  raise exception 'ABORT[P0_SUBSTRATE]: % notificaciones sin destinatario; no se inventa un user_id', v_null;
end if;
```

y a continuación `alter table public.notifications alter column user_id set not null;`.
Con 0 filas garantizadas por `$guard$`, el recuento es 0 y el `SET NOT NULL` es seguro. **No
se hace ningún `UPDATE` de negocio sobre la tabla.** El único `UPDATE` que quedaba
(`dedupe_key`) se ha eliminado en este gate (QA-5).

---

## 4. Guardas de QA vacía

| Requisito del encargo | Dónde | ¿Aborta? |
|---|---|---|
| `public.notifications` no existe | `$guard$` l. 36-38 (`to_regclass`) | Sí |
| `public.profiles` no existe (no es el sustrato V2) | `$guard$` l. 39-41 | Sí |
| Ya se aplicó otra migración con `content` | `$guard$` l. 44-48 | Sí |
| Faltan columnas esperadas | `$guard$` l. 50-57 (agrega **todas** las que faltan y las nombra) | Sí |
| La tabla tiene filas | `$guard$` l. 59-62 (`execute 'select count(*) …'`) | Sí |
| La FK / los grants previos no son los medidos | `$guard$` §0b (nuevo, QA-6) | Sí |
| Hay columnas `NOT NULL` sin `DEFAULT` que el emisor no escribe | §1f (nuevo, QA-7) | Sí |
| Fuente de una columna generada ya es generada | §1a-1c (nuevo, QA-8) | Sí |
| `private_requests` sin par de identidad reconocible | `$peers$` | Sí |
| **No se supone que Production esté vacía** | — | El script **no** afirma nada sobre Production: la precondición de 0 filas es del proyecto donde se pega. Un run en Production distinto de 0 filas → aborto. La normalización de Production es otro gate. |

Todas las guardas corren **dentro** de la transacción: cualquier `raise exception` deshace el
run completo. No hay estado intermedio.

---

## 5. Autoridad final

### 5.1 Matriz

| Rol | SELECT | INSERT | UPDATE | DELETE | EXECUTE del emisor |
|---|---|---|---|---|---|
| `anon` | — | — | — | — | — |
| `authenticated` | **sí**, sólo filas propias (RLS `using (user_id = auth.uid())`) | **no** | **no** | **no** | **no** |
| `service_role` | sí (DML operativo) | **grant de tabla sí, pero la guarda de escritor lo rechaza** | sí (operativo) | sí (operativo) | **sí** (nuevo, QA-9) |
| Owner de la migración / triggers `SECURITY DEFINER` | — | **sí, única vía de producción** | — | — | — |

La asimetría de `service_role` es deliberada y hay que leerla así: **el servidor produce por
`notification_emit`**, no por `INSERT` directo. La guarda `notifications_writer_guard`
(`before insert`) exige `set_config('chactivo.notification_emit','on', true)`, que sólo fija
el emisor dentro de su propia transacción. Un `INSERT` de `service_role` (o de cualquier
escritor heredado) falla con `NOTIFICATION_WRITER_FORBIDDEN` — que es OD-7.

### 5.2 `markRead` / `markAllRead` no dependen de `UPDATE` directo

- `notifications_mark_read(uuid)` y `notifications_mark_all_read()` son **`SECURITY DEFINER`**
  con `search_path` fijo y filtran por `user_id = auth.uid()`. `authenticated` **no** tiene
  `UPDATE` sobre la tabla: la única forma de marcar leída es ejecutar el RPC.
- Escriben **sólo** `read_at`. `is_read` se deriva en el trigger `notifications_read_state`
  (`BEFORE INSERT OR UPDATE`), de modo que ninguna de las dos ortografías puede divergir.
- El verificador (V-8) exige que las tres funciones de lectura existan, sean `SECURITY
  DEFINER`, tengan `search_path` fijado y estén concedidas a `authenticated`.

---

## 6. Columnas generadas

| Columna | Fuente (columna real) | Expresión | ¿Ciclo? | ¿La escribe algún productor? | Rollback |
|---|---|---|---|---|---|
| `body` | `message` | `GENERATED ALWAYS AS (message) STORED` | No: `message` no puede ser generada (`$body$` aborta si lo fuera) | No. El `INSERT` del emisor (l. 386-388) escribe `message`, nunca `body`. Además es inmutable por definición. | `drop column body` — `message` conserva el hecho completo. |
| `event` | `type` | `GENERATED ALWAYS AS (type) STORED` | No (`$event$` aborta si `type` fuera generada) | No. El emisor escribe `type`. | `drop column event` — `type` conserva el hecho. |
| `entity_type` | `resource_type` | `GENERATED ALWAYS AS (resource_type) STORED` | No (`$entity$` aborta si `resource_*` fuera generada) | No. El emisor escribe `resource_type`. | `drop column entity_type` — `resource_type` conserva el hecho. |
| `entity_id` | `resource_id` | `GENERATED ALWAYS AS (resource_id) STORED` | No | No. El emisor escribe `resource_id`. | `drop column entity_id` — `resource_id` conserva el hecho. |

**Caso especial:** si el sustrato **no tiene** `resource_type`/`resource_id`, `entity_type` y
`entity_id` se crean como columnas **reales** (no generadas) y se emite un `notice`. En ese
caso no hay hecho fuente que perder en el rollback: las columnas no existían antes.

**Consecuencia:** hay exactamente **un hecho almacenado por hecho**. El paquete cura las tres
parejas escribibles duplicadas (`read`/`is_read`, `message`/`body`, `type`/`notification_type`)
sin dual-write y sin posibilidad de deriva.

---

## 7. Productores

| Evento | Sustrato | Estado real | Garantía |
|---|---|---|---|
| `private_message` | `private_messages` + `conversation_members` | **READY** si ambas existen (se exige `sender_id` y `conversation_members`) | Cuerpo **genérico**: `p_body := 'Tienes un nuevo mensaje privado.'`. El productor **nunca** lee `new.content`; el verificador lo comprueba con regex sobre `prosrc` (V-2). Destinatarios: miembros con `left_at is null` y `user_id <> new.sender_id`. Dedupe por mensaje+destinatario. |
| `private_request_received` | `private_requests` | **READY** si existe el par de identidad | Dedupe por `id`. |
| `private_request_accepted` | `private_requests.status` + opcional `conversation_id` | **READY** si existe `status` | `intent` degrada a `kind=request` si no hay `conversation_id` (QA-2). `rejected` **no** emite (OD-4). |
| `opin_comment` | `opin_comments` + `opin_posts` | **READY** si ambas existen | Autor ≠ actor; dedupe por comentario. |
| `opin_reaction` | `opin_reactions` + `opin_posts` | **READY** si ambas existen | Autor ≠ actor; dedupe por publicación+usuario+reacción. |
| `opin_reply` | requiere `opin_comments.parent_id` | **BLOCKED** | No existe `parent_id` en el esquema; el verificador sólo acepta `BLOCKED` **mientras** siga sin existir, y marca `FAIL` si aparece (V-1). |
| Esencias (`essence_reply` / `essence_like` / `essence_repost`) | sin tablas de interacción | **BLOCKED_NO_SUBSTRATE** | El verificador exige que `essence_reactions`/`essence_replies`/`essence_comments` sigan **todas** ausentes; si alguna aparece, marca `FAIL` (V-2). |

**Ningún evento se declara PASS artificialmente:** el verificador sólo cuenta `PASS` cuando el
trigger está realmente adjunto a la tabla; si la tabla no existe, el estado es `BLOCKED`; si
existe y el trigger falta, es `FAIL`. Además (V-6) comprueba que **ningún** productor hace
`INSERT` directo sobre `notifications`: todos pasan por el emisor.

---

## 8. Verificador

### 8.1 Propiedades

- **READ_ONLY de verdad:** una sola sentencia `SELECT` con CTEs. No hay DDL, DML, `set`,
  `create temp`, ni escritura de ninguna clase. Sólo catálogos del sistema
  (`pg_attribute`, `pg_constraint`, `pg_proc`, `pg_trigger`, `pg_policies`, `pg_indexes`,
  `pg_class`, `pg_roles`, `pg_publication*`, `information_schema.columns`) y funciones puras
  (`has_table_privilege`, `has_function_privilege`, `to_regclass`, `to_regprocedure`).
- **No lee filas de negocio.** Ninguna consulta toca `public.notifications` como tabla.
- **71 ramas, todas de 5 columnas** (`ord | section | item | esperado | status`), comprobado
  por script. Paréntesis y dollar-quotes balanceados.
- **`99_OVERALL.failures` no puede ser 0 si algo requerido falla.** La definición es:
  `failures = (filas FAIL) + (filas BLOCKED fuera de 8_PRODUCERS)`, y la fila de estado pasa a
  `FAIL` si existe cualquiera de las dos. Es decir: un `BLOCKED` sólo es aceptable en la
  sección de productores (donde significa "el sustrato no existe y **no se inventa**");
  en cualquier otra sección cuenta como fallo. Un `totals` en 0 exige por tanto que **todas**
  las invariantes P0 requeridas estén en `PASS`.

### 8.2 Carencias cerradas en este gate

| # | Antes | Ahora |
|---|---|---|
| V-1 | `opin_reply` era `BLOCKED` incondicional | `BLOCKED` sólo si falta `parent_id`; si existe, `FAIL` |
| V-2 | Esencias era `BLOCKED` incondicional | `BLOCKED` sólo si no hay ninguna tabla de interacción; si hay alguna, `FAIL` |
| V-3 | `search_path` se comprobaba como "contiene search_path" | Se exige el valor exacto `public, pg_temp` |
| V-4 | Sólo se comprobaba que `authenticated` no puede ejecutar el emisor | También `anon`; y se exige que `service_role` **sí** pueda |
| V-5 | No se comprobaba que el emisor evite columnas generadas | Regex sobre la lista de columnas del `INSERT`: `body/event/entity_type/entity_id` prohibidas |
| V-6 | No se comprobaba que los productores no inserten directo | `prosrc ~* 'insert\s+into\s+public\.notifications'` en cualquier `notifications_produce_*` → `FAIL` |
| V-7 | No se comprobaba el ciclo de las generadas ni el hueco `NOT NULL`/`DEFAULT` | Ambos verificados por columna |
| V-8 | No se verificaba que el RPC de lectura sea `SECURITY DEFINER` | Los tres: presencia + `prosecdef` + `search_path` exacto |
| V-9 | Con la tabla ausente, los checks de grants daban `PASS` por `coalesce(NULL,false)` | Ahora dan `FAIL` |
| V-10 | No se comprobaba la coherencia `status` / `conversation_id` del productor de aceptación | Dos checks nuevos (referencia sólo si la columna existe) |
| V-11 | `BLOCKED` fuera de productores no afectaba a `failures` | Cuenta como fallo (§8.1) |

---

## 9. Entrega

### 9.1 Archivos

| Archivo | Líneas | Bytes | SHA-256 |
|---|---|---|---|
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql` | 948 | 39.762 | `ba9ed1e0355560b13edea55ed51871fea446c52a6c5ebb87cf4193da6dcb1ea3` |
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R1.sql` | 293 | 25.712 | `e6cc64b982776d760388a1abb82d5bb08643e1e21631622a4f564b5cd4967f44` |
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_R1.md` | — | 22.736 | `f4c1ec9c032114db1fde853f373f9ec79780d77a32f07b34258f86e9ab4e20fd` |
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_PREFLIGHT_R1.md` | — | este documento | — |

### 9.2 Estado del paquete

- Sintaxis: verificada estáticamente (paréntesis, dollar-quotes, anchura de columnas,
  duplicados, fragmentos huérfanos).
- Semántica: **no** verificada en runtime — eso sólo lo puede dar la ejecución en QA, que
  **sigue sin autorizar**.
- Los abortos previstos (§2.3) están diseñados para detener el run sin dejar estado a medias.
- El verificador sólo puede dar `failures = 0` con todas las invariantes requeridas en `PASS`.

### 9.3 Lo que falta para ejecutar

1. Autorización explícita del owner para ejecutar `…_QA_R1.sql` **en QA** `lbabocnkvdxjuddbaarn`.
2. Pegarlo en el SQL Editor (Daniel lo ejecuta a mano; el agente no tiene canal SQL).
3. Ejecutar después `…_VERIFIER_R1.sql` y adjuntar la salida.
4. Sólo entonces, decidir sobre `OD-2 … OD-7` con datos delante.

**No se ha ejecutado nada. No se ha tocado QA. No se ha tocado Production. No hay deploy.**

---

## Veredicto

```
V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_PREFLIGHT_PASS
```
