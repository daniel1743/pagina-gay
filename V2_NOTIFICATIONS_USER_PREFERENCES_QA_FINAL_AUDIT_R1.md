# V2 · Notificaciones · `user_preferences` QA · Auditoría final del SQL A · R1

**Gate:** `V2_NOTIFICATIONS_USER_PREFERENCES_QA_FINAL_AUDIT_R1`
**Modo:** `STATIC_AUDIT_ONLY + SQL_PREP_ONLY` — **nada ejecutado**
**Estado del artefacto auditado:** `PREPARED / PENDING_OWNER_EXECUTION`
**Fecha:** 2026-10-28
**Objeto auditado:** `V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1.sql`

> No se ha ejecutado A. No se ha ejecutado el reconciliador. No se ha ejecutado R6. No se ha
> mutado QA. No se ha tocado Production. La única ejecución de este gate fue en un clúster
> PostgreSQL 17.11 **local y desechable** para validar la consulta `READ_ONLY` nueva (§6); el
> clúster se detuvo y se borró.

---

## 0. Identidad del archivo auditado

| campo | esperado | observado | resultado |
|---|---|---|---|
| SHA-256 | `9a0d851117520ff4fccab831bb14143175aefbeeb1110f88cf3becc2a62432a1` | `9a0d851117520ff4fccab831bb14143175aefbeeb1110f88cf3becc2a62432a1` | **MATCH** |
| líneas | — | 288 | — |
| bytes | — | 14 268 | — |
| sentencias de nivel superior | 1 | **1** (`do $up_substrate$ … $up_substrate$;`) | **OK** |

El archivo **no se ha modificado** en este gate. La auditoría es sobre el hash fijado.

---

## 1. Destino: QA exclusivo

| comprobación | resultado |
|---|---|
| ref de QA documentado en cabecera (`:8-9`) | `lbabocnkvdxjuddbaarn` · `DESTINO : QA … NO PRODUCTION` |
| ref de Production en el archivo (`uvggszuvxdrdbaaedqyr`) | **0 ocurrencias** |
| la palabra «Production» | 5 ocurrencias, todas **protectoras**: 3 comentarios («no se infiere estructura desde Production» `:26`, «Pegar esto en Production aborta aquí» `:52`, «no lee ni copia datos de Production» `:67`) y 1 mensaje de excepción (`:114`). Ninguna es una instrucción de destino |
| detección de project ref en SQL | **no existe, y no se finge**: queda declarado en `:20-22` y `:38-40`. La discriminación es de **estado** (G2), no de ref |

---

## 2. Cero acceso externo ni lectura de datos

Búsqueda insensible a mayúsculas sobre el archivo completo:

| token | ocurrencias | lectura |
|---|---|---|
| `uvggszuvxdrdbaaedqyr` | 0 | — |
| `dblink` | 0 | — |
| `foreign data wrapper` / `create foreign table` | 0 / 0 | — |
| `copy` | 0 | — |
| `pg_dump` | 0 | — |
| `insert into` | 0 | no hay DML de inserción |
| `delete from` / `truncate` / `update public` | 0 / 0 / 0 | no hay DML de borrado ni de actualización |
| `for update` / `for share` | 0 / 0 | — |
| `drop table` / `drop trigger` / `drop policy` | 0 / 0 / **1** | la de `drop policy` es **un comentario** (`:204`) que explica por qué **no** se incluye |
| `notify` / `listen` | 0 / 0 | — |
| `from public.<tabla>` / `join public.<tabla>` | **0** | ninguna tabla de negocio se lee; todas las lecturas son de catálogo |

Nota precisa sobre dos falsos positivos de un grep ingenuo:

- `insert` aparece **sólo** en la lista de privilegios del `grant` (`:221`), no como sentencia.
- `update` aparece **sólo** como `before update on` del trigger (`:245`) y en la misma lista de
  privilegios; no hay ninguna sentencia `UPDATE`.

**Filas leídas: 0.** No hay `count(*)`, ni `select … from public.*`, ni constante de datos.

---

## 3. Objetos que el archivo **puede** tocar

Seis sentencias `execute` (más el `execute function` que forma parte del `CREATE TRIGGER`), todas
sobre `public.user_preferences` o su seguridad:

| # | línea | sentencia | efecto |
|---|---|---|---|
| 1 | `:174-183` | `create table public.user_preferences (…)` | crea la tabla |
| 2 | `:199` | `alter table public.user_preferences enable row level security` | cambia su RLS |
| 3 | `:208` | `create policy user_preferences_owner on public.user_preferences …` | añade su policy |
| 4 | `:220` | `revoke all on table public.user_preferences from anon, authenticated` | cambia su ACL |
| 5 | `:221` | `grant select, insert, update, delete … to authenticated` | cambia su ACL |
| 6 | `:244` | `create trigger user_preferences_set_updated_at …` | añade su trigger (condicional) |
| 7 | `:246` | `… execute function public.set_updated_at()` | **parte de la sentencia 6**, no una creación de función |

Objetos **dependientes** de la tabla y de nadie más: PK `user_preferences_pkey`, FK
`user_preferences_user_id_fkey`, policy `user_preferences_owner`, trigger
`user_preferences_set_updated_at`.

**Lecturas y bloqueos sin cambio de esquema:**

| objeto | qué hace el archivo |
|---|---|
| `public.profiles` | **sólo lectura**: `references public.profiles(id)` en la FK. `CREATE TABLE … REFERENCES` toma un bloqueo sobre la tabla referenciada (necesario para validar la FK). **No** le añade columnas, constraints, policies ni filas |
| `public.set_updated_at()` | **sólo comprobación de existencia** (vía `pg_proc`) y referencia en el trigger. **No se crea ni se modifica** |
| `auth.uid()` | referenciado en la expresión de la policy (`:210-211`). **No** se ejecuta al crear la tabla; se comprueba su existencia en G5 |
| catálogo | `pg_class`, `pg_namespace`, `pg_attribute`, `pg_proc`, `pg_type`, `pg_roles`, `pg_policies`, `aclexplode`, `format_type` — todos en `pg_catalog` |

---

## 4. Objetos que el archivo **no** toca

Verificado por ausencia de DDL/DML y por clasificación de las **24** menciones `public.<x>` del archivo
(13 `user_preferences` + 5 `set_updated_at` + 3 `profiles` + 3 `notifications`):

| objeto | menciones | naturaleza |
|---|---|---|
| `public.notifications` | 3 (`:50`, `:63`, `:114`) | **comentario + mensaje de excepción**. Nunca en DDL ni en DML. G2 aborta si existe |
| `public.profiles` | 3 (`:49`, `:101`, `:176`) | comentario · mensaje de excepción · **referencia de FK**. Ninguna modificación |
| `public.set_updated_at` | 5 (`:65`, `:224`, `:246`, `:278`, `:280`) | comentario · DDL del trigger · avisos. **Cero** `create … function` en el archivo |
| `public.user_preferences` | 13 | las de §3; el resto, comentarios y avisos |
| `auth.users` · `conversations` · `conversation_members` · `private_messages` · `opin_posts` · cualquier otra | **0** | no aparecen |

Búsqueda explícita de creación de otros objetos: `create function` **0**, `create schema` **0**,
`create role` **0**, `create extension` **0**. `alter table` aparece **una sola vez** y es sobre
`public.user_preferences`.

---

## 5. Guardas

Cinco guardas, todas **antes** de la primera DDL (DDL en `:174`; última guarda en `:165`):

| guarda | línea | comprueba | si falla |
|---|---|---|---|
| G1 | `:91-103` | `public.profiles` existe como tabla (`relkind='r'`) por catálogo | `ABORT[UP_SUBSTRATE]: public.profiles no existe como tabla…` |
| G2 | `:105-116` | `public.notifications` **no** existe, en ningún `relkind` | `ABORT…: ya existe public.notifications (relkind=%)…` |
| G3 | `:118-137` | `public.user_preferences` **no** existe; si existe, muestra su forma y aborta | `ABORT…: ya existe public.user_preferences (relkind=…, columnas…)…` |
| G4 | `:139-151` | roles `anon` y `authenticated` en `pg_roles` | `ABORT…: faltan roles: …` |
| G5 | `:153-167` | `auth.uid()` existe (`pg_proc` ⋈ `pg_namespace`) | `ABORT…: auth.uid() no existe…` |

Las cinco se validaron en el gate anterior (escenarios G2/G3/G4/G5, todos con `EXCEPTION` y estado
final sin cambios) y su texto no ha cambiado: mismo SHA.

**G2 merece una frase:** es un discriminador de estado medido —QA tiene `notifications` ABSENT,
Production PRESENT—, no una prueba de identidad del proyecto. Lo que garantiza es que pegar este
archivo en Production **aborta antes de crear nada**, y que el archivo no puede correr después del
reconciliador.

---

## 6. Definición exacta y seguridad

### 6.1 Tabla

Comparación byte a byte del bloque DDL (`:175-182`) contra
`supabase/migrations/202608270001_identity_profiles.sql:41-47`:

```
create table public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  locale text not null default 'es',
  timezone text not null default 'America/Santiago',
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
```

| elemento | canónico | archivo auditado | |
|---|---|---|---|
| 5 columnas, tipos y orden | igual | igual | ✔ |
| `not null` en las 5 | igual | igual | ✔ |
| defaults `'es'`, `'America/Santiago'`, `'{}'::jsonb`, `now()` | igual | igual | ✔ |
| PK `(user_id)` | igual | igual | ✔ |
| FK `→ public.profiles(id)` `ON DELETE CASCADE` | igual | igual | ✔ |
| constraints adicionales | ninguna | ninguna | ✔ |
| `IF NOT EXISTS` | presente en la migración | **ausente, deliberado** | ver abajo |

**Única desviación léxica:** se omite `if not exists`. No es cosmética: con la guarda G3, una tabla
preexistente **aborta**; conservar `if not exists` habría hecho que el comando «tuviera éxito» sobre
una tabla de forma desconocida, que es exactamente lo que el gate prohíbe. Probado: la reejecución
aborta con G3 y el postestado no cambia.

### 6.2 Seguridad

| control | archivo | fuente canónica | |
|---|---|---|---|
| RLS | `alter table … enable row level security` (`:199`) | `…0004:126` | ✔ |
| policy | `user_preferences_owner` · `for all to authenticated` · `using (user_id = auth.uid())` · `with check (user_id = auth.uid())` (`:208-211`) | `…0004:188-192` | ✔ |
| revoke | `revoke all … from anon, authenticated` (`:220`) | `…0035:166` | ✔ |
| grant | `grant select, insert, update, delete … to authenticated` (`:221`) | `…0035:167` | ✔ |
| anon | sin privilegio de tabla y sin policy aplicable | `…0035:166` | ✔ |
| `FORCE ROW LEVEL SECURITY` | **ausente** (0 ocurrencias) | el canónico no lo exige | ✔ |
| `revoke … from public` | **ausente** | el canónico no lo pide; PostgreSQL no concede privilegios de tabla a `PUBLIC` por defecto | ✔ |
| trigger | `user_preferences_set_updated_at` `before update … execute function public.set_updated_at()`, **sólo si** G-trigger encuentra la función (`:224-248`) | `…0001:153-156` | ✔ condicional |
| creación de `public.set_updated_at()` | **no** — `create function` = 0 ocurrencias | fuera de alcance | ✔ |

Salida esperada al ejecutarse (post-estado emitido, no supuesto): tabla · `rls: ENABLED` · policy
`user_preferences_owner` · `grants: authenticated {DELETE,INSERT,SELECT,UPDATE}` · trigger
`creado` u `OMITIDO`.

---

## 7. Lo que esta auditoría **no** demuestra

Declarado para que nadie lo lea como más de lo que es:

1. **Que el destino sea QA.** G2 discrimina por estado, no por ref. La confirmación fina es leer la
   salida y, después, `QUERY A`.
2. **Que `profiles.id` tenga unicidad.** No se comprueba aparte: la creación de la FK lo exige y, si
   no la hubiera, el `CREATE TABLE` falla y el bloque entero revierte — sigue siendo fail-closed,
   pero el mensaje sería el de PostgreSQL, no el de una guarda.
3. **Que `public.set_updated_at()` exista en QA.** No se sabe y no hace falta: si falta, el trigger se
   omite y las notificaciones no dependen de él (la función de preferencias fija `updated_at = now()`).
4. **Comportamiento en runtime.** No se ha ejecutado nada. La tabla queda vacía; no se rellenan filas
   para los `profiles` existentes, y no hace falta (get devuelve defaults con `revision='0'`; update
   inserta con `on conflict (user_id)`).
5. **Que el archivo completo sea lo que el owner pegue.** Mismo límite de siempre: el hash es el
   contrato; si el editor muestra otro texto, no es este artefacto.

---

## 8. Registro en el manifiesto de promoción

`V2_PRODUCTION_PROMOTION_MANIFEST_R1.md` **actualizado** en este gate (único archivo de gate
anterior modificado, y por instrucción explícita):

| sección | cambio |
|---|---|
| cabecera | línea de actualización: PR-6, PR-7, PM-5 y el registro de `user_preferences` |
| §2 inventario | nueva fila `public.user_preferences` = PRESENT · **no es la tabla canónica** |
| §4 | **PR-6** (`PRODUCTION_USER_PREFERENCES_NAME_COLLISION`) y **PR-7** (`POTENTIAL_RUNTIME_BREAKAGE / READ_ONLY_VERIFICATION_REQUIRED`) |
| §4.1 | colisión de nombre, comparación campo a campo, clasificaciones y las cinco reglas (no copiar · no reemplazar · no alterar · no asumir · no promover) |
| §4.2 | funciones de preferencias del accidente, base de evidencia, límite de R6 |
| §5 | QA medido: `conversation_members`/`profiles`/`conversations` PRESENT, `user_preferences` ABSENT, sustrato preparado, orden A→B→C |
| §6 | dos filas nuevas en el registro (`PRODUCTION_COLLISION_BLOCKED`, `READ_ONLY_PREPARED`) |
| §8 | **PM-5** (decisión sobre la colisión) y **PM-6** (ejecutar el `READ_ONLY` de Production) |

Regla del manifiesto que este gate refuerza: **`exists_in_production` ≠ `promoted`**. Añádase:
**mismo nombre ≠ mismo objeto**.

---

## 9. Consulta `READ_ONLY` preparada para Production (no ejecutada)

**Archivo:** `V2_NOTIFICATIONS_PRODUCTION_USER_PREFERENCES_READONLY_R1.sql`
**223 líneas · 10 016 bytes · 1 sentencia `select`**
`ARTIFACT_ID = V2_NOTIFICATIONS_PRODUCTION_USER_PREFERENCES_READONLY_R1_2F9A64B3`
SHA-256 `c5950b6e2a7ad2a0205b14e5ffbe6b2cdc1c68c68112e5fb2adcc4a44efd24f4`

Verifica **exactamente tres cosas**, y nada más:

| sección | qué responde |
|---|---|
| `1_CONTEXT` | base, usuario, si `public.user_preferences` existe, si existen las dos funciones |
| `2_COLUMNS` | columnas **reales** de la tabla, una fila por columna canónica esperada, `column_count`, `preferences_present` |
| `3_FUNCTIONS` | firma, `SECURITY DEFINER/INVOKER`, `md5(prosrc)`, número de ocurrencias de `preferences` y **las líneas que lo nombran** |
| `4_VERDICT` | `runtime_breakage_expected` y `classification` |

Cero filas de negocio: sólo `pg_class`, `pg_namespace`, `pg_attribute`, `pg_attrdef`, `pg_proc`.
Sin `::regclass`, sin `to_regclass`, sin `has_*_privilege`, sin `information_schema`.

Validada en PG 17.11 desechable (clúster borrado) sobre tres fixtures:

| fixture | filas | resultado |
|---|---|---|
| tabla legacy de 8 columnas sin `preferences` + las dos funciones que la nombran | 29 | `preferences_column ABSENT` · `funciones_que_referencian_preferences 2` · `runtime_breakage_expected YES` · `POTENTIAL_RUNTIME_BREAKAGE / READ_ONLY_VERIFICATION_REQUIRED` |
| tabla canónica con `preferences` + las dos funciones | 29 | `preferences_column PRESENT` · `runtime_breakage_expected NO` · `NO_BREAKAGE_DETECTED` |
| base vacía | 21 | `ABSENT` en todo · `TABLE_ABSENT · nada que clasificar` · **sin error** |

**No se ha ejecutado en Production.** Cuando el owner decida, el resultado de `4_VERDICT` cierra o
confirma PR-7.

---

## 10. Entregables y estado

| archivo | líneas | bytes | SHA-256 | estado |
|---|---|---|---|---|
| `V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1.sql` (auditado) | 288 | 14 268 | `9a0d8511…` | **sin cambios** · `PENDING_OWNER_EXECUTION` |
| `V2_NOTIFICATIONS_USER_PREFERENCES_QA_FINAL_AUDIT_R1.md` | este archivo | — | — | entregado |
| `V2_NOTIFICATIONS_PRODUCTION_USER_PREFERENCES_READONLY_R1.sql` | 223 | 10 016 | `c5950b6e…` | `READ_ONLY_PREPARED · NOT_EXECUTED` |
| `V2_PRODUCTION_PROMOTION_MANIFEST_R1.md` | — | — | — | actualizado (PR-6, PR-7, §4.1, §4.2, §5, §6, PM-5, PM-6) |

**Congelados, sin tocar** (hashes re-verificados):

| archivo | SHA-256 |
|---|---|
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql` | `ba9ed1e0355560b13edea55ed51871fea446c52a6c5ebb87cf4193da6dcb1ea3` |
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql` | `9ebc20b7b3e96401b8a654dacc463cda30672965575edc0ba1867e6624b6521c` |
| `V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql` | `c71cf466562a303777418c3c3cf17be14890451837a9be73e876fff8e5814781` |

---

## 11. Registro

```
GATE          V2_NOTIFICATIONS_USER_PREFERENCES_QA_FINAL_AUDIT_R1
MODE          STATIC_AUDIT_ONLY + SQL_PREP_ONLY
EXECUTED      NO · nada en QA · nada en Production
AUDITED FILE  V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1.sql
SHA-256       9a0d851117520ff4fccab831bb14143175aefbeeb1110f88cf3becc2a62432a1   MATCH
             288 líneas · 14 268 B · 1 sentencia
CHECKS        1 destino QA ✔ · 2 cero acceso externo ✔ · 3 objetos tocados ✔ ·
              4 objetos no tocados ✔ · 5 guardas G1-G5 ✔ · 6 definición exacta ✔ ·
              7 RLS/policy/grants ✔ · 8 trigger condicional sin crear función ✔
```

**Veredicto:** `V2_NOTIFICATIONS_USER_PREFERENCES_QA_EXECUTION_READY`

Sujeto a lo que este documento no puede dar por sí mismo: la autorización de ejecución del owner.
La ejecución A → B → C sigue sin lanzarse.
