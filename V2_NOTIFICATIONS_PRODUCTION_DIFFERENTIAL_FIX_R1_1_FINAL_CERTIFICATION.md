# V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_R1_1_FINAL_CERTIFICATION

**Gate:** `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1_1`
**Modo:** `MINIMAL_PACKET_CORRECTION / DO_NOT_EXECUTE`
**Fecha:** 2026-10-28
**Veredicto:** `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_R1_1_CERTIFIED_FOR_OWNER_AUTHORIZATION_DECISION`

> Este gate **no autoriza ejecución** y no la ha realizado. Cero conexiones contra
> Production (`uvggszuvxdrdbaaedqyr`) ni contra QA (`lbabocnkvdxjuddbaaarn`). Cero
> Supabase CLI, `db push`, `migration up` o canal SQL remoto. Todo lo medido es lectura
> de archivos locales o ejecución en clústeres PostgreSQL 17.11 desechables, locales y
> efímeros, ya destruidos.

---

## 0 · Qué se corrigió y qué no

| | |
|---|---|
| **Discrepancia aceptada** | R1 contenía dos `COMMENT ON` que escribían en `pg_description`. `UNEXPECTED_PERSISTENT_WRITES = 2`. |
| **Corrección aplicada** | Se eliminan **exactamente** esas dos sentencias. |
| **Packet** | Nuevo archivo `…_EXECUTION_PACKET_R1_1.sql`. R1 **no se sobrescribe**. |
| **Verificador** | **Sin cambios** — no incorpora el SHA ni el artifact ID del packet (§4). |
| **Rollback** | **Sin cambios** — idem (§4). |
| **Guard** | No rediseñado. Mismo cuerpo, byte a byte. |
| **Precondiciones** | No cambiadas. Las mismas 19, en el mismo orden, con los mismos mensajes. |
| **Rollback semantics** | No cambiadas. |
| **Verifier semantics** | No cambiadas. |

```
R1_STATUS = SUPERSEDED_NOT_EXECUTED
```

---

## 1 · Diferencia exacta entre R1 y R1.1

Verificado con `diff` sobre archivo completo. **No hay ninguna otra diferencia.**

```diff
2c2
< -- V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1.sql
---
> -- V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1_1.sql
6,7c6,7
< -- Gate:   V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1
< -- Modo:   PRODUCTION_MUTATION_PACKET_PREPARATION / DO_NOT_EXECUTE
---
> -- Gate:   V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1_1
> -- Modo:   MINIMAL_PACKET_CORRECTION / DO_NOT_EXECUTE
9a10,15
> --
> -- R1.1 (corrección mínima sobre R1, que queda SUPERSEDED_NOT_EXECUTED):
> --   se eliminan las DOS sentencias de documentación de catálogo que escribían
> --   en pg_description. Nada más cambia: mismas 2 mutaciones, mismas 19
> --   precondiciones, mismo bloque post, misma transacción.
> --   Este archivo NO escribe metadatos de catálogo.
338,340d343
< comment on column public.user_preferences.preferences is
<   'Puente transitorio de compatibilidad (D-32). No es la representación final de V2: el contrato V2 define columnas explícitas.';
<
390,392d392
<
< comment on function public.notifications_writer_guard() is
<   'FAIL CLOSED. SECURITY INVOKER: autoriza sólo si current_user es el owner de la tabla, es decir sólo desde funciones SECURITY DEFINER del owner. No consulta ninguna marca de sesión.';
```

Lo único eliminado del cuerpo ejecutable son las dos sentencias `comment on …` y la
línea en blanco que las seguía. Las tres líneas restantes del diff son la cabecera
(nombre de archivo, gate, modo y la nota de procedencia), que **es documentación no
ejecutable** y que debe cambiar para que el archivo no se identifique como R1.

El paquete pasa de **25 286 → 25 184 bytes** (−102 B: exactamente el peso de las dos
sentencias más la cabecera ajustada).

---

## 2 · Auditoría mecánica de R1.1

Analizador léxico *SQL-aware*: clasifica cada ocurrencia de verbo SQL por contexto
(`comment` / `string` / `ident` / `do_body_code` / `function_body_code` /
`top_level_code`) y lista por separado las sentencias de nivel superior.

### 2.1 Sentencias de nivel superior — 8

| # | Línea | Sentencia | Naturaleza |
|---|---:|---|---|
| 1 | 43 | `begin;` | control de transacción |
| 2 | 46 | `set local lock_timeout = '5s'` | efímera (muere con la transacción) |
| 3 | 47 | `set local statement_timeout = '120s'` | efímera |
| 4 | 53 | `do $pre$ … $pre$;` | lecturas de catálogo + `raise` — **no escribe** |
| 5 | **340** | `alter table public.user_preferences add column preferences jsonb not null default '{}'::jsonb` | **MUTACIÓN PERSISTENTE 1** |
| 6 | **363** | `create or replace function public.notifications_writer_guard() … security invoker` | **MUTACIÓN PERSISTENTE 2** |
| 7 | 397 | `do $post$ … $post$;` | lecturas de catálogo + `raise` — **no escribe** |
| 8 | 489 | `commit;` | control de transacción |

### 2.2 Todos los verbos ejecutables, por contexto

| Verbo | n | Contexto | Lectura |
|---|---:|---|---|
| `ALTER` | 1 | `top_level_code` (340) | Mutación 1. |
| `CREATE` | 1 | `top_level_code` (363) | Mutación 2. |
| `REPLACE` | 1 | `top_level_code` (363) | El `or replace` de la **misma** sentencia; no es un verbo independiente ni `REPLACE TABLE`. |
| `COMMENT` | **0** | — | **Eliminado.** Ni una sola aparición como sentencia. |
| `INSERT` | 9 | `comment` ×1, `string` ×8 | Las 8 son el patrón regex `'insert\s+into\s+public\.notifications'` que usa PRE-15 para descubrir escritores. No es SQL ejecutable. |
| `UPDATE` | 1 | `comment` | Prosa ("No toca ACL ni policies: ni UPDATE, ni DELETE, ni INSERT para cliente"). |
| `DELETE` | 1 | `comment` | Prosa, misma línea. |
| `DROP` | 1 | `comment` | Prosa. |
| `TRUNCATE` | 0 | — | Ausente. |
| `GRANT` / `REVOKE` | 1 / 0 | `comment` | Prosa. **Ninguna concesión ni revocación de ACL.** |
| `EXECUTE` | 3 | `string` | Argumento de `has_function_privilege(…, 'EXECUTE')`. No es `EXECUTE` de SQL dinámico. |
| `BACKFILL` | 1 | `comment` | Prosa. |
| `VACUUM` `COPY` `CALL` `PERFORM` `DISABLE` `ENABLE` `POLICY` `SEQUENCE` `OWNER TO` `RENAME` `RESET` | 0 | — | Ausentes. |

**Nota de honestidad sobre `grep`:** una búsqueda literal de la subcadena `comment`
encuentra **dos** líneas en R1.1, y en ambas es parte de **nombres de objetos**, no el
verbo `COMMENT`:

```
175:                 ('notifications_opin_comment','opin_comments'),
468:                 ('notifications_opin_comment','opin_comments'),
```

Es el trigger productor y su tabla de origen, comprobados en PRE-09 y POST-04. La
búsqueda de la sentencia `comment on` devuelve **0**.

### 2.3 Contadores exigidos

```
COMMENT_ON                  = 0
INSERT_DATA                 = 0
UPDATE_DATA                 = 0
DELETE_DATA                 = 0
DROP_TABLE                  = 0
TRUNCATE                    = 0
CREATE_INDEX                = 0
DROP_INDEX                  = 0
GRANT_WRITE_TO_AUTHENTICATED = 0
GRANT_WRITE_TO_ANON         = 0
PERSISTENT_MUTATIONS        = 2
```

### 2.4 Las dos mutaciones persistentes, literalmente

```sql
alter table public.user_preferences
  add column preferences jsonb not null default '{}'::jsonb;
```

```sql
create or replace function public.notifications_writer_guard()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, pg_temp
as $fn$
declare
  v_table_owner text;
begin
  select pg_catalog.pg_get_userbyid(c.relowner)
    into v_table_owner
    from pg_catalog.pg_class c
   where c.oid = tg_relid;

  if v_table_owner is null or current_user is distinct from v_table_owner then
    raise exception 'NOTIFICATION_WRITER_FORBIDDEN'
      using
        errcode = '42501',
        hint = 'public.notifications sólo se escribe desde funciones SECURITY DEFINER del owner (notification_emit y los RPC de servidor). No se admite escritura directa de cliente.';
  end if;

  return new;
end
$fn$;
```

Nada más. El archivo termina aquí en cuanto a escrituras.

---

## 3 · Prueba directa de que `pg_description` no se toca

No basta con leer el SQL: se midió el catálogo en un clúster limpio, antes y después de
aplicar R1.1 en la misma sesión de fixture.

| Medida | Antes | Después | |
|---|---|---|---|
| `md5(string_agg(…))` de **todas** las filas de `pg_description` | `3381eba2777a8ba674f2c65f4b80de99` | `3381eba2777a8ba674f2c65f4b80de99` | **idéntico** ✅ |
| Filas en `pg_description` | 5 205 | 5 205 | **sin cambios** ✅ |
| `col_description(user_preferences, preferences)` | `NULL` | `NULL` | ✅ |
| `obj_description(notifications_writer_guard, 'pg_proc')` | `NULL` | `NULL` | ✅ |
| Atributos vivos de `user_preferences` | 8 | **9** | +1 = la columna ✅ |
| `md5(prosrc)` de la guarda | `abea868a…` | `7cc90a82…` | mutación 2 ✅ |
| `prosecdef` de la guarda | `true` | `false` | INVOKER ✅ |
| Triggers de `notifications` | 2 *(fixture mínimo de esta prueba)* | 2 | sin cambios ✅ |

La huella global de `pg_description` es **byte-idéntica**: R1.1 no escribe un solo
comentario de catálogo. Es la diferencia observable y decisiva frente a R1.

---

## 4 · Por qué verifier y rollback NO se recrean

El gate condiciona la creación de R1.1 del verificador y del rollback a que *incorporen
SHA o artifact IDs del packet*. Se comprobó y **no lo hacen**:

| Artefacto | Referencias al SHA del packet | Referencias al artifact ID del packet | Veredicto |
|---|---|---|---|
| Verificador | 0 | 0 (su `artifact_id` es el **suyo**: `…_POSTRUN_VERIFIER_R1`, evaluado contra sí mismo en las filas 0 del acta) | **sin cambios** |
| Rollback | 0 | 0 | **sin cambios** |

Ambos mencionan el **nombre del gate** en una línea de comentario de cabecera
(`-- Gate:   …_EXECUTION_PACKET_R1`). Es prosa de procedencia, no ejecutable, no se lee
en tiempo de ejecución y no afecta a ninguna comprobación.

Se decidió **no** tocarla: cambiar un comentario habría producido un archivo nuevo que
difiere del auditado sólo por una línea de prosa, obligando a re-certificar un artefacto
que funcionalmente no necesita ningún cambio. Ese es exactamente el tipo de *churn* que
este gate quiere evitar. Si el owner prefiere que la cabecera diga `R1_1`, es un cambio
de una línea en cada archivo y su propio SHA — se hará si lo pide.

**Consecuencia práctica:** el verificador y el rollback que se usarán junto a R1.1 son
los mismos archivos ya auditados y aprobados. Sus SHA aparecen abajo sin cambios, y así
se reportan.

---

## 5 · Validación desechable (PostgreSQL 17.11)

Clúster local efímero, `initdb` limpio, puerto 55513, `listen_addresses=127.0.0.1`,
`trust` local. Fixture desde el sustrato P0 (11 funciones canónicas) más un
`public.notifications` con las 20 columnas medidas, `user_preferences` con las 8 legacy
**sin** `preferences`, los 3 RPC legacy, RLS y las ACL medidas.
**Cero datos reales**: los ids son `aaaaaaaa-0000-4000-8000-00000000000{1,2}` y el JSON
introducido es un placeholder de preferencias de UI.

### 5.1 Secuencia exigida

| Paso | Acción | Resultado |
|---|---|---|
| 0 | Clúster | `PostgreSQL 17.11 on x86_64-windows, compiled by msvc-19.44.35228, 64-bit` |
| 1 | **Baseline medido** | `emit=b2eab7e1…` · `guard=abea868a…` · `definer=t` · `prefs_cols=8` · `has_prefs=0` · `auth_ins=f` · `auth_emit=f` |
| 2 | Defecto pre-fix (control) | `test_writer` sin marca → `NOTIFICATION_WRITER_FORBIDDEN` ✅ |
| 2 | Defecto pre-fix (reproducción) | `test_writer` + `set_config` + `INSERT` **en la misma sesión** → **1 fila escrita** ⇒ el defecto existe |
| 2 | Defecto pre-fix (RPC) | `send_private_message` como `authenticated` → `NOTIFICATION_WRITER_FORBIDDEN` ⇒ D-31 |
| 3 | **R1.1** | `PRE: 19 comprobaciones superadas` · `POST: OK. guard md5=7cc90a82c845eb8d036d025a25b8f42a` · `COMMIT` · rc=0 |
| 4 | **POSTRUN** | `checks_emitidos=51`, `complete=YES`, `failures=0`, `…_POSTRUN_VERIFIED` |
| 6 | **R1.1 otra vez** | `ERROR: ABORT[PRE-04] … YA existe … Ejecuta el VERIFICADOR` · guarda intacta `7cc90a82…, invoker` ⇒ **sin mutación** |
| 7 | **Rollback vacío** | `RB-04: DROP permitido — 0 de 0 filas` · `PIEZA 1: preferences borrada` · `POST: guarda PRE-fix restaurada (md5=abea868a…); columna AUSENTE` · `t \| abea868a… \| f \| 0 \| 0` |
| 8 | **R1.1 de nuevo** | `PRE: 19 superadas` · `POST: OK` ⇒ re-aplicable tras rollback limpio |
| 9 | **Dato sintético** | 2 filas: `{"notifications":{"categories":{"messages":{"inApp":false}}}}` y `{}` |
| 10 | **Rollback con dato** | `RB-04: DROP DENEGADO — 1 de 2 filas` · `PIEZA 1: NO se borra` · `POST: … columna CONSERVADA` · `t \| abea868a… \| t \| 1 \| 2` |
| 11 | **Conservación** | Las 2 filas exactamente iguales · `guard=abea868a…`, `definer=t`, `prefs_col=1` |
| 12 | Clúster destruido | `pg_ctl -m immediate stop` + `rm -rf ./pgdata` |

### 5.2 Pruebas de seguridad exigidas

| Prueba | Resultado |
|---|---|
| cliente + GUC (`set_config` e `INSERT` en la **misma** sesión, guarda nueva) | `ERROR: NOTIFICATION_WRITER_FORBIDDEN` · **0 filas escritas** ✅ |
| `authenticated` `INSERT` directo | `ERROR: permission denied for table notifications` ✅ |
| `authenticated` `UPDATE` directo | `ERROR: permission denied for table notifications` ✅ |
| `authenticated` `DELETE` directo | `ERROR: permission denied for table notifications` ✅ |
| `authenticated` `EXECUTE notification_emit` | `ERROR: permission denied for function notification_emit` ✅ |
| RPC legacy `send_private_message` como `authenticated` | **devuelve uuid**, 1 notificación creada ✅ |
| `notification_emit` como `service_role` | devuelve uuid ✅ |

**Nota de método:** el test de bypass por GUC se ejecutó en **una sola sesión y una sola
transacción**. `set_config(..., true)` es *transaccional*; separarlo del `INSERT` en dos
conexiones hace que la marca muera antes y el test "pase" sin probar nada. En la pasada
correcta, el resultado es unívoco: pre-fix escribe, post-fix bloquea.

```
THROWAWAY_VALIDATION_PASS
```

---

## 6 · Riesgos y notas que el owner debe tener presentes

| # | Nota | Estado |
|---|---|---|
| N-1 | **La columna `preferences` queda sin comentario de catálogo.** R1 lo documentaba con un `COMMENT ON`. Esa documentación ahora vive **sólo en este informe y en la cabecera del packet**, no en la base. Consecuencia aceptada al eliminar la sentencia. | Divulgado |
| N-2 | **La guarda queda sin comentario de catálogo.** Su contrato está en el `hint` de la excepción y en la cabecera del packet — ambos visibles en cualquier error, `pg_get_functiondef` y el propio archivo. | Divulgado |
| N-3 | Verificador y rollback conservan la cabecera `-- Gate: …EXECUTION_PACKET_R1`. Prosa, no ejecutable. Recrearlos sólo por eso obligaría a re-certificarlos. | Divulgado |
| N-4 | `PRE-04` usa la ausencia de `preferences` como discriminador QA↔Production: el packet ejecutado en QA aborta sin escribir nada. | Por diseño |
| N-5 | Un ciclo aplicar → rollback → aplicar deja lápida `attisdropped`; el verificador informa `2.11 = 1`. No es un fallo: es el catálogo real. | Divulgado |
| N-6 | Tras aplicar, si `preferences` recibe datos reales, el rollback **se niega** a borrarla. Sin pérdida de datos. | Por diseño |

---

## 7 · Informe final

```
R1_STATUS = SUPERSEDED_NOT_EXECUTED

R1_1_PACKET_SHA256   = e74f3f4ae7ae2de3f181cbf16d4551058dd425642f213436c9b661a357b844b4
R1_1_POSTRUN_SHA256  = 8f48a463f05f17d16c93247b87f02d87de0593cad1dfdf6a7969154646d93a75
R1_1_ROLLBACK_SHA256 = 95057193d63eebce094f04bb260a5f6303ffbf1fe711edc7448aef9154bf0ac9

PERSISTENT_MUTATIONS = 2
COMMENT_ON = 0
PRECONDITIONS = 19
POSTRUN_CHECKS = 51
ATOMIC_TRANSACTION = YES
CLIENT_DIRECT_WRITE_STILL_BLOCKED = YES
GUC_BYPASS_ABSENT = YES
LEGACY_RPC_PATH_PRESERVED = YES
ROLLBACK_DATA_SAFE = YES
THROWAWAY_VALIDATION_PASS = YES
```

El valor `R1_1_POSTRUN_SHA256` y `R1_1_ROLLBACK_SHA256` son **idénticos a los de R1 a
propósito**: esos dos artefactos no incorporan el SHA ni el artifact ID del packet
(§4), de modo que la corrección mínima no los toca.

```
V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_R1_1_CERTIFIED_FOR_OWNER_AUTHORIZATION_DECISION
```

El paquete R1.1 sigue en estado `PRODUCTION_CANDIDATE / OWNER_RUN_ONLY / NOT_AUTHORIZED_FOR_EXECUTION`.
Este gate no concede autorización de ejecución. Me detengo aquí. **NO Production.**
