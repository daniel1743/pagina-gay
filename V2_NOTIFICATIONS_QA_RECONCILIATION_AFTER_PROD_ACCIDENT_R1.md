# V2 · Notificaciones · Reconciliación de QA tras el accidente en Production

**Gate:** `V2_NOTIFICATIONS_QA_RECONCILIATION_AFTER_PROD_ACCIDENT_R1`
**Modo:** `READ_ONLY_ANALYSIS + QA_SQL_PREP_ONLY`
**Fecha:** 2026-10-28
**Destino del SQL preparado:** QA `lbabocnkvdxjuddbaarn` · **NO** Production `uvggszuvxdrdbaaedqyr`

**Ejecución:** ninguna contra QA ni contra Production. El SQL preparado se validó en un
PostgreSQL 17.11 local desechable (§8) y se ha **destruido** al terminar. No se ha mutado nada,
no se ha hecho rollback, no se ha desplegado nada, no se ha leído ninguna fila de Production.

**Entregables:**

| archivo | líneas | SHA-256 |
|---|---|---|
| `V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql` | 1046 | `c71cf466562a303777418c3c3cf17be14890451837a9be73e876fff8e5814781` |
| `V2_NOTIFICATIONS_QA_RECONCILIATION_AFTER_PROD_ACCIDENT_R1.md` | 418 | este documento |
| `V2_PRODUCTION_PROMOTION_MANIFEST_R1.md` | 167 | `e65fe6c3cbb204b0df71e48b44e29243ce9ed69e0901445550346ff5641bf4b7` |

Añadidos en la revisión `PREFLIGHT` (2026-10-28), ninguno ejecutado:

| archivo | líneas | SHA-256 |
|---|---|---|
| `V2_NOTIFICATIONS_QA_RECONCILIATION_PREFLIGHT_R1.sql` | 518 | `beb605f7561c10b3e4bdea00c44c4743c885a9d493652cde08e0e8ddeb757bf1` |
| `V2_NOTIFICATIONS_QA_RECONCILIATION_PREFLIGHT_R1.md` | — | este informe acompaña al anterior |

Preexistentes, **sin modificar** en este gate:

| archivo | líneas | SHA-256 | comprobado |
|---|---|---|---|
| `…_NORMALIZATION_QA_R1.sql` | 948 | `ba9ed1e0…dcb1ea3` | idéntico |
| `…_VERIFIER_R6.sql` | 699 | `9ebc20b7…24b6521c` | idéntico |

`ARTIFACT_ID = V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1_6E2B4F71`

---

## 1. Reclasificación del incidente

```
PRODUCTION uvggszuvxdrdbaaedqyr   ·  PRODUCTION_ACCIDENTALLY_MUTATED / RECONCILIATION_REQUIRED
QA         lbabocnkvdxjuddbaarn   ·  NOT_NORMALIZED / SUBSTRATE_ABSENT
```

**Qué pasó.** El paquete `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql` — escrito para
QA, con guardas de QA y `Destino: QA` en la cabecera — llegó a `COMMIT` en el proyecto de
**Production**. El SQL en sí funcionó: aplicó la normalización. El error fue de **destino**.

**Qué NO cambia esto.**

- `QA_CERTIFIED` **no** se declara, ni para QA ni para Production.
- R6 (`…_VERIFIER_R6_NAMELESS_5C1D8A42`) sigue siendo `READ_ONLY_VERIFIER` y **no se ejecuta
  todavía**: QA no tiene el sustrato que verificar. Su hash no se toca.
- Lo que existe en Production **no** es una promoción. Es una mutación accidental.

**Qué explica, por fin, la serie de fallos.** R1, R2 y R5 fallaron en lo que se creía QA con
`ERROR: 42P01: relation "public" does not exist`. R4 midió 36 probetas con `ANOMALIES=0`, y el
análisis estático de R5 demostró que ninguno de los textos podía emitir ese mensaje. Este gate
aporta la pieza que faltaba: **en QA no existía `public.notifications`**, así que el verificador —
cuya primera guarda resolvía el nombre de la tabla — fallaba por la razón más simple posible. El
mensaje `relation "public" does not exist` era literal: la relación `public` en posición de nombre
no existe. R6, al eliminar toda resolución de nombres, ya no puede fallar así; y como ahora se sabe
que QA está vacío, la ejecución de R6 empieza por reportar `substrate_present = NO` en lugar de
abortar.

---

## 2. Lo que este gate NO hace

- No modifica Production, ni para «arreglarla», ni para revertirla.
- No lee filas, usuarios ni datos de Production.
- No hace clone, ni replica, ni copia objetos legacy-only de Production.
- No crea tablas de dominio en QA: `private_requests`, `opin_comments`, `opin_reactions`,
  `essences`, `photo_reveal_requests`, `user_preferences` **no** se inventan.
- No ejecuta R6.
- No declara nada promovido.

---

## 3. Los tres estados comparados

| | fuente | qué es |
|---|---|---|
| **A** | `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql` (`ba9ed1e0…`) | **canónico**: la definición de lo que debe existir |
| **B** | recon `READ_ONLY` de Production, **reportado por el owner** | lo que hay hoy en Production |
| **C** | recon `READ_ONLY` de QA, **reportado por el owner** | lo que hay hoy en QA |

Sobre **B**, una precisión necesaria: el recon es **agregado** (20 columnas, 11 funciones,
7 triggers, 2 policies, realtime presente). No enumera objetos por nombre ni definición, así que la
matriz distingue lo que el agregado **demuestra** de lo que **no** puede demostrar. El detalle
exacto se pide en §12 (D-QA-3), no se supone.

Sobre **C**: QA reporta `public.notifications` **ABSENT** y contadores a cero. Las únicas tablas
fuente de productores que existen son `opin_posts` y `private_messages`.

---

## 4. Matriz de reconciliación

Leyenda de `PRODUCTION_CURRENT`:

- **`P·C`** presente y compatible con el canónico (lo crea el paquete canónico, que llegó a
  `COMMIT` en Production; el agregado del recon lo corrobora).
- **`P·?`** presente, pero su definición exacta no está enumerada: no se afirma nada más.
- **`P·EXTRA`** existe allí y **no** es canónico. No se copia a QA.

| OBJECT | CANONICAL_EXPECTED | PRODUCTION_CURRENT | QA_CURRENT | ACTION_QA | ACTION_PRODUCTION | CLASSIFICATION |
|---|---|---|---|---|---|---|
| `public.notifications` | tabla | `P·C` PRESENT | **ABSENT** | **CREATE** (§0b bootstrap) | NONE | `ABSENT_IN_QA` |
| columnas de almacenamiento | 10: `id,user_id,actor_id,type,title,message,is_read,resource_type,resource_id,created_at` | `P·?` (20 columnas en total) | 0 | CREATE | NONE | `ABSENT_IN_QA` |
| `read_at` | `timestamptz` | `P·C` | ABSENT | CREATE | NONE | `ABSENT_IN_QA` |
| `category` | `text` | `P·C` | ABSENT | CREATE | NONE | `ABSENT_IN_QA` |
| `intent` | `jsonb` | `P·C` | ABSENT | CREATE | NONE | `ABSENT_IN_QA` |
| `dedupe_key` | `text NOT NULL` + default | `P·C` | ABSENT | CREATE | NONE | `ABSENT_IN_QA` |
| `body` | generada `(message)` stored | `P·C` | ABSENT | CREATE | NONE | `ABSENT_IN_QA` |
| `event` | generada `(type)` stored | `P·C` | ABSENT | CREATE | NONE | `ABSENT_IN_QA` |
| `entity_type` / `entity_id` | generadas `(resource_type)` / `(resource_id)` | `P·C` | ABSENT | CREATE | NONE | `ABSENT_IN_QA` |
| columnas extra de Production | **ninguna** | `P·EXTRA` — 20 − 18 = **2 identificadas**: `read` y `notification_type` · `LEGACY_COMPAT_COLUMNS_IDENTIFIED` | — | **no se copian** | NONE | `PRODUCTION_LEGACY_RESIDUE` |
| PK + `id` default | `notifications_pkey` | `P·?` | ABSENT | CREATE | NONE | `ABSENT_IN_QA` |
| FK `user_id → profiles` | sí | `P·?` | ABSENT | CREATE (bootstrap) | NONE | `ABSENT_IN_QA` |
| FK `actor_id → profiles` | sí (`ON DELETE SET NULL`) | `P·?` | ABSENT | CREATE (§1d) | NONE | `ABSENT_IN_QA` |
| índice `notifications_dedupe_uidx` | unique (user,type,dedupe) | `P·?` | ABSENT | CREATE (§8) | NONE | `ABSENT_IN_QA` |
| índice `notifications_user_unread_p0_idx` | parcial, `read_at IS NULL` | `P·?` | ABSENT | CREATE (§8) | NONE | `ABSENT_IN_QA` |
| RLS | habilitado | `P·C` | ABSENT | ENABLE (§7) | NONE | `ABSENT_IN_QA` |
| policy `notifications_owner_select` | **1** (SELECT own-only) | `P·C`; el recon cuenta **2 policies**: la segunda es `user_preferences.user_preferences_own_all` — es de **otra tabla** | 0 | CREATE (§7) | NONE | `NOT_A_DIVERGENCE` |
| grants tabla | anon ninguna · authenticated SELECT · service_role ALL | `P·?` | 0 | SET (§7) | NONE | `ABSENT_IN_QA` |
| `notifications_sync_read_state()` | función + trigger | `P·C` | 0 | CREATE (§2) | NONE | `ABSENT_IN_QA` |
| `notifications_writer_guard()` | función + trigger | `P·C` | 0 | CREATE (§3) | NONE | `ABSENT_IN_QA` |
| `notification_emit()` | SECURITY DEFINER, allowlists, intent cerrado | `P·C` | 0 | CREATE (§3) | NONE | `ABSENT_IN_QA` |
| `notifications_produce_private_message()` | productor + trigger si hay sustrato | `P·C` | 0 | CREATE; trigger **CONDICIONAL** | NONE | `ABSENT_IN_QA` |
| `notifications_produce_opin_comment()` | productor + trigger | `P·C` | 0 | CREATE; trigger **CONDICIONAL** | NONE | `ABSENT_IN_QA` |
| `notifications_produce_opin_reaction()` | productor + trigger | `P·C` | 0 | CREATE; trigger **CONDICIONAL** | NONE | `ABSENT_IN_QA` |
| `notifications_produce_private_request()` | productor + trigger | `P·?` | 0 | CREATE; trigger **CONDICIONAL** | NONE | `ABSENT_IN_QA` |
| `notifications_produce_private_request_status()` | productor + trigger | `P·?` | 0 | CREATE; trigger **CONDICIONAL** | NONE | `ABSENT_IN_QA` |
| `notifications_mark_read/mark_all_read/unread_count()` | 3 funciones + grants | `P·C` | 0 | CREATE (§5) | NONE | `ABSENT_IN_QA` |
| `notification_preferences_get/update()` | 2 funciones + grants | `P·?` | 0 | CREATE **CONDICIONAL** a `user_preferences` | NONE | `ABSENT_IN_QA` |
| trigger `notifications_read_state` | sí | `P·C` | 0 | CREATE (§2) | NONE | `ABSENT_IN_QA` |
| trigger `notifications_writer_guard` | sí | `P·C` | 0 | CREATE (§3) | NONE | `ABSENT_IN_QA` |
| triggers de productores | hasta 5, según tablas fuente | `P·C` (7 triggers en total) | 0 | CREATE **CONDICIONAL** | NONE | `ABSENT_IN_QA` |
| publicación `supabase_realtime` | incluye `notifications` | `P·C` | presente, sin la tabla | ADD TABLE (§8) | NONE | `ABSENT_IN_QA` |

**Totales canónicos frente a lo reportado:**

| | canónico | Production (recon) | veredicto |
|---|---|---|---|
| columnas | **18** | **20** | +2 · `read` y `notification_type` — compat legacy, **identificadas** |
| funciones | **13** (si existen todas las tablas fuente) | **11** | **conteo discrepante** · ver abajo |
| triggers | **7** (2 + 5 productores) | **7** | coincide en número |
| policies | **1** sobre `notifications` | **2** «relacionadas» | 1 de `notifications` + 1 de `user_preferences` ⇒ **no hay divergencia** |
| realtime | sí | sí | coincide |

La discrepancia de funciones importa y no la voy a resolver por suposición. Si el paquete canónico
llegó a `COMMIT`, las 13 existen; el recon dice 11. Las explicaciones posibles son dos — que el
filtro del recon no capturara dos nombres, o que dos funciones no se crearan — y **no son
equivalentes**: en el segundo caso habría objetos canónicos ausentes en Production, que es
justo lo que un manifest de promoción tiene que registrar. No se afirma ninguna de las dos:
`NEEDS_EXACT_ENUMERATION` (§12, D-QA-3), y para eso está el preflight READ_ONLY.

Las otras dos diferencias **ya no son incógnitas**: las 2 columnas extra son `read` y
`notification_type` (`LEGACY_COMPAT_COLUMNS_IDENTIFIED`) y la 2.ª policy es
`user_preferences.user_preferences_own_all`, de otra tabla. Ninguna de las dos se copia a QA.

**Lo que la matriz deja claro:** «ya existe en Production» **no** significa «promovido
correctamente». Production tiene el objeto canónico **más residuo legacy** y, quizá, menos objetos
de los que el canónico declara. Es una mutación accidental, no un despliegue verificado.

---

## 5. Dependencias de QA: qué se instala y qué queda BLOCKED

QA sólo tiene como tablas fuente `opin_posts` y `private_messages`. El paquete canónico ya estaba
escrito para este caso: cada productor se adjunta **sólo si su tabla existe**, y el verificador
R6 traduce «tabla fuente ausente» a `BLOCKED` en `8_PRODUCERS` —que es el único sitio donde un
`BLOCKED` es honesto y no cuenta como fallo—.

| productor | tabla fuente | ¿en QA? | resultado |
|---|---|---|---|
| `private_message` | `private_messages` **+** `conversation_members` | `private_messages` sí · `conversation_members` **no confirmada** | **CONDICIONAL** |
| `opin_comment` | `opin_comments` + `opin_posts` | `opin_posts` sí · `opin_comments` **no** | **BLOCKED** |
| `opin_reaction` | `opin_reactions` + `opin_posts` | `opin_reactions` **no** | **BLOCKED** |
| `private_request_received` | `private_requests` | **no** | **BLOCKED** |
| `private_request_accepted` | `private_requests.status` | **no** | **BLOCKED** |
| `opin_reply` | `opin_comments.parent_id` | **no** | **BLOCKED** |
| `essence_*` | tablas de esencia | **no** | **BLOCKED** |
| preferencias | `user_preferences` | **no confirmada** | **CONDICIONAL** |

`photo_reveal_requests` y `essences` **no** tienen productor canónico en este paquete: no hay nada
que instalar y nada que bloquear. No se crean para contentar al verificador.

**Hallazgo que hay que decir sin adornos.** `private_message` **no** depende sólo de
`private_messages`: el productor canónico recorre `conversation_members` para saber a quién
notificar. Si `conversation_members` no existe en QA, el trigger no se adjunta y R6 reporta
`8_PRODUCERS · private_message = FAIL` — no `BLOCKED` — porque la tabla fuente **sí** existe y lo
que falta es una dependencia del productor. Medido en §8: es exactamente 1 de los 5 fallos del
peor caso. Y `user_preferences` ausente produce 4 `FAIL` en `9_PREFERENCES`.

Esas dos tablas no las he creado: no sé si forman parte del QA P0 autorizado. Es la decisión
D-QA-1 (§12).

---

## 6. El SQL preparado

`V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql` · 1046 líneas · 43.779 B ·
SHA-256 `c71cf466562a303777418c3c3cf17be14890451837a9be73e876fff8e5814781`

Es el paquete canónico **más** lo mínimo necesario para ejecutarlo donde la tabla no existe:

| bloque | origen | qué hace |
|---|---|---|
| **§0 guardas** | nuevo | aborta si el sustrato ya está normalizado, si falta `auth.uid()`, si falta `profiles` o los roles, si hay `content`, si hay filas |
| **§0b bootstrap** | nuevo | crea `public.notifications` con las 10 columnas de almacenamiento y las 2 FK |
| **§1–§8** | **verbatim** del canónico (`QA_R1.sql` 94–766 y 868–933) | columnas, estado de lectura, emisor, productores, API, policies, grants, índices, realtime |
| **§6 preferencias** | canónico, **envuelto** en guarda condicional | crea las 2 funciones sólo si `user_preferences` existe y tiene `preferences`/`updated_at` |
| **§9 resumen** | adaptado | — |

Que §1–§8 sean el texto canónico sin cambios no es comodidad: es la propiedad que hace que el
estado final en QA sea **el mismo** que el canónico define, y comparable con Production.

**Lo que el bootstrap añade y el canónico no tenía:** `create table` con
`user_id uuid not null references public.profiles(id) on delete cascade` y
`actor_id uuid references public.profiles(id) on delete set null`. El paquete de normalización no
fijaba esas acciones porque asumía tabla preexistente; el **esquema canónico sí las fija**
(`SQL_SUPABASE_CONSOLIDADO_ORDENADO_2026.sql:376-386`), así que ambas son
`CANONICAL_CONFIRMED`, no una decisión del owner (§4 del informe del preflight, D-QA-2 resuelta).

**Nada de Production entra en el archivo.** El `CREATE TABLE` es una definición, no una copia: no
hay `pg_dump`, no hay `INSERT … SELECT`, no hay `dblink`, no hay FDW, no hay datos.

---

## 7. Guardas (por qué este script no puede repetir el accidente)

`§0a` es la guarda que importa:

```sql
if exists (select 1 from pg_class c
             join pg_namespace n on n.oid = c.relnamespace
             join pg_attribute a on a.attrelid = c.oid
            where n.nspname = 'public' and c.relname = 'notifications'
              and c.relkind = 'r' and a.attname = 'body'
              and a.attgenerated <> '' and not a.attisdropped)
then raise exception 'ABORT[TARGET_STATE]: … si esta sesión apunta a Production, NO ejecutar…';
```

En Production, `body` es una columna generada: **el script aborta antes de tocar nada.** No depende
de que alguien recuerde seleccionar el proyecto correcto.

**Lo que esta guarda no es.** No es una guarda de «project ref»: PostgreSQL no expone el ref del
proyecto al SQL Editor de forma fiable, y no voy a fabricar una comprobación que parezca más de lo
que es. Es una guarda **estructural**: protege exactamente el estado que Production tiene hoy.

**El precio, dicho claro:** si QA se reconcilia y alguien vuelve a pegarlo, **también aborta**. Es
intencional: la re-ejecución no es el mecanismo de comprobación; para eso está R6, que es
`READ_ONLY`. La idempotencia del archivo es de objeto (`if not exists`, `create or replace`) para
que cada paso sea seguro si se alcanza, no para permitir runs repetidos.

Guardas restantes: `auth.uid()` presente · `public.profiles` presente · roles `anon` y
`authenticated` presentes · sin columna `content` · columnas legacy esperadas · **0 filas** ·
`authenticated` sin INSERT/UPDATE previos.

---

## 8. Validación local (medida, no afirmada)

PostgreSQL 17.11 desechable (`initdb` en un directorio temporal, puerto 55451, `wal_level=logical`).
Nada de esto se ejecutó contra QA ni contra Production. El cluster se destruyó al terminar.

Cuatro bases sintéticas, con la forma que el recon describe para QA (roles de Supabase,
`auth.uid()`, `profiles`, `opin_posts`, `private_messages`, publicación `supabase_realtime`):

| base | variante | script | R6 |
|---|---|---|---|
| `qa1` | **sin** `conversation_members` ni `user_preferences` | `COMMIT` | 79 filas · `failures = 5` · FAIL |
| `qa2` | **con** `conversation_members` y `user_preferences` | `COMMIT` | 79 filas · **`failures = 0` · PASS** · `complete = YES/PASS` |
| `qa3` | tabla legacy **ya existente** (camino sin bootstrap) | `COMMIT` | 79 filas · misma salida que `qa1` salvo el nombre de base |
| `qa2` 2.ª vez | re-ejecución sobre sustrato normalizado | **`ABORT[TARGET_STATE]`** | — |

**`qa2` es el caso bueno:** R6 certifica sin cambios, con **7 `BLOCKED` legítimos** en
`8_PRODUCERS` (`private_request_received`, `private_request_accepted`, `opin_comment`,
`opin_reaction`, `private_request_status · conversation_id`, `opin_reply`, `essence_*`) y
`bloqueos fuera de productores = 0`.

**`qa1` es el caso malo, y es informativo, no un defecto del SQL:** los 5 fallos son
`8_PRODUCERS · private_message` (existe `private_messages` pero falta `conversation_members`) y los
4 de `9_PREFERENCES` (`user_preferences` ausente). Es el verificador diciendo la verdad sobre el
sustrato, que es para lo que está.

**`qa3` demuestra** que el camino «crear» y el camino «normalizar una tabla que ya existía» acaban
en el **mismo estado**: la salida de R6 es idéntica fila a fila salvo `1_CONTEXT · database`.

Inventario de `qa2` tras el script (contrastable con el recon de Production):

| objeto | canónico | `qa2` |
|---|---|---|
| columnas | 18 | **18** |
| funciones `notification%` | 11 en este escenario (sin las 2 de `private_requests`) | **11** |
| triggers | 3 en este escenario (2 + `private_message`) | **3** |
| policies | 1 | **1** |
| índices | 3 (PK + 2) | **3** |
| realtime incluye `notifications` | sí | **sí** |

Columnas resultantes, en orden: `id, user_id, actor_id, type, title, message, is_read,
resource_type, resource_id, created_at` (almacenamiento) · `read_at, category, intent, dedupe_key`
(reales) · `body←message, event←type, entity_type←resource_type, entity_id←resource_id`
(generadas `s`).

---

## 9. ¿R6 sigue siendo utilizable? — **Sí, sin cambios. No hace falta R7.**

Razones medidas, no de diseño:

1. **`8_PRODUCERS` ya traduce ausencia a `BLOCKED`.** Verificado en §8: 7 `BLOCKED`, y
   `99_OVERALL · bloqueos fuera de productores = 0`.
2. **`99_OVERALL · failures` ignora los `BLOCKED` de `8_PRODUCERS`** y sólo suma FAIL + BLOCKED
   fuera de esa sección: `qa2` da `0 | PASS` sin tocar el SQL.
3. **R6 no resuelve nombres**, así que la causa del 42P01 desapareció por construcción.
4. `0_INTEGRITY · complete = YES/PASS` en las dos bases (72 comprobaciones).

Un detalle operativo de R6 en QA: la sección `1_CONTEXT` incluirá `substrate_present`; en un QA sin
normalizar dará `NO | FAIL` — que es información útil, no un fallo del verificador.

**Condición para certificar:** R6 devolverá `failures = 0` **sólo si** existen
`conversation_members` y `user_preferences` (medido: 0 en `qa2`, 5 en `qa1`). Decisión D-QA-1.

**No se crea R7.** No hay necesidad demostrada.

---

## 10. Rollback del SQL preparado

Exacto, y **no** en el mismo run. Sólo aplica a QA; en Production no se ejecuta nada de esto.

```sql
begin;

-- 1. Triggers sobre notifications (los de dominio caen con sus tablas: no se tocan).
drop trigger if exists notifications_read_state   on public.notifications;
drop trigger if exists notifications_writer_guard on public.notifications;

-- 2. Funciones creadas por el paquete (si existen).
drop function if exists public.notifications_produce_private_message();
drop function if exists public.notifications_produce_opin_comment();
drop function if exists public.notifications_produce_opin_reaction();
drop function if exists public.notifications_produce_private_request();
drop function if exists public.notifications_produce_private_request_status();
drop function if exists public.notifications_mark_read(uuid);
drop function if exists public.notifications_mark_all_read();
drop function if exists public.notifications_unread_count();
drop function if exists public.notification_preferences_get();
drop function if exists public.notification_preferences_update(jsonb);
drop function if exists public.notification_emit(uuid,uuid,text,text,text,text,jsonb,text,uuid,text);
drop function if exists public.notifications_writer_guard();
drop function if exists public.notifications_sync_read_state();

-- 3. Tabla. Se elimina del publication automáticamente al hacer DROP.
--    Sólo si la creó este paquete (en QA no existía antes).
drop table if exists public.notifications;

commit;
```

Si la tabla **ya existía** (caso `qa3`), el paso 3 debe omitirse: el rollback sería quitar columnas
generadas, luego `dedupe_key/intent/category/read_at`, y los índices —y eso sólo con autorización
expresa, porque destruiría un sustrato previo—.

---

## 11. Promotion manifest

**`V2_PRODUCTION_PROMOTION_MANIFEST_R1.md` no existía en el repo.** Lo he **creado**; no lo he
«actualizado», porque no había nada que actualizar. Contiene: la mutación accidental, el inventario
agregado de Production, qué coincide con el canónico, qué exige reconciliación futura y el estado de
QA por separado.

La regla que lo gobierna, escrita allí: **`exists_in_production` no es `promoted`.**

---

## 12. Lo que falta del owner

**D-QA-1 — `conversation_members` y `user_preferences` en QA.** ¿Existen? El recon no lo dice (sólo
enumera tablas *fuente de productores*). Si no existen, R6 dará 5 `FAIL` honestos y QA no se
certifica. Opciones: (a) forman parte del QA P0 autorizado y se traen con su propio paquete;
(b) se acepta que QA no certifique `private_message` ni preferencias por ahora. **No las creo sin
autorización.**

**D-QA-2 — acción de las FK: RESUELTA · `CANONICAL_CONFIRMED`.** No era una decisión del owner. El
paquete de normalización no las fijaba porque asumía tabla preexistente, pero el **esquema canónico
sí**: `SQL_SUPABASE_CONSOLIDADO_ORDENADO_2026.sql:376-386` declara la tabla `public.notifications`
con `user_id … on delete cascade` y `actor_id … on delete set null` (líneas 378-379), y el propio
paquete canónico crea `notifications_actor_id_fkey … on delete set null` en §1d. La convención del
esquema lo confirma sin excepciones: **66** FK hacia `profiles(id)` con `CASCADE` (columnas de
propiedad), **14** con `SET NULL` (columnas de actor), **0** sin `ON DELETE`. El bootstrap del
ejecutable ya declara esas dos semánticas; **el ejecutable no se toca**.

**D-QA-3 — enumeración de funciones en Production: acotada, con artefacto.** Lo único abierto es
qué funciones existen realmente (11 en el recon frente a 13 canónicas). Las columnas extra y la
2.ª policy ya están identificadas. Lo resuelve `QUERY B` del preflight READ_ONLY
(`V2_NOTIFICATIONS_QA_RECONCILIATION_PREFLIGHT_R1.sql`, `beb605f7…`), que compara las 13 funciones
canónicas con nombre, firma y `md5(prosrc)` y señala extra y sobrecargas. **No ejecutada.**

**D-QA-4 — ejecución.** El SQL preparado **no** se ha ejecutado en ningún proyecto. Para
certificar: pegar en **QA** `lbabocnkvdxjuddbaarn`, comprobar `COMMIT`, y después ejecutar R6
(`c71cf466…` no; R6 es `9ebc20b7…`) esperando `0_INTEGRITY · complete · YES · PASS` y
`99_OVERALL · failures · 0 · PASS`.

---

## 13. Registro de artefactos

| artefacto | clase | estado |
|---|---|---|
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql` | `PRODUCTION_CANDIDATE` — fuente lógica | **ejecutado por error en Production** · `ba9ed1e0…` |
| `V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql` | `QA_EXECUTABLE` — preparado, **no ejecutado** | `c71cf466…` |
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql` | `READ_ONLY_VERIFIER` — vigente, **no ejecutado en QA** | `9ebc20b7…` |
| `V2_PRODUCTION_PROMOTION_MANIFEST_R1.md` | `PROMOTION_MANIFEST` — creado en este gate | `e65fe6c3…` (antes de la revisión PREFLIGHT) |
| `V2_NOTIFICATIONS_QA_RECONCILIATION_PREFLIGHT_R1.sql` | `READ_ONLY_PREFLIGHT` — preparado, **no ejecutado** | `beb605f7…` · 518 líneas |
| `V2_NOTIFICATIONS_QA_RECONCILIATION_PREFLIGHT_R1.md` | informe del preflight | — |

Estado del ejecutable: **`PREPARED / NOT_YET_AUTHORIZED_FOR_QA_EXECUTION`**. No se toca hasta que
vuelvan los resultados READ_ONLY.

Promotion state global:

```
PRODUCTION_ACCIDENTALLY_MUTATED / RECONCILIATION_REQUIRED
PRODUCTION_PROMOTION_PENDING
QA_NOT_NORMALIZED  →  reconciliación preparada, pendiente de ejecución del owner
```

**No** se declara `QA_CERTIFIED`. **No** se declara nada promovido a Production.
