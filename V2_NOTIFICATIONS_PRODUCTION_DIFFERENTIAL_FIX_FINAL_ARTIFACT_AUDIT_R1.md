# V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_FINAL_ARTIFACT_AUDIT_R1

**Gate:** `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_FINAL_ARTIFACT_AUDIT_R1`
**Modo:** `FINAL_ARTIFACT_AUDIT / READ_ONLY / NO_PRODUCTION_MUTATION`
**Fecha:** 2026-10-28
**Estado del paquete:** `PRODUCTION_CANDIDATE / OWNER_RUN_ONLY / NOT_AUTHORIZED_FOR_EXECUTION`

> Este gate **no autoriza ejecución** y no la ha realizado. No se ha abierto conexión
> contra Production (`uvggszuvxdrdbaaedqyr`) ni contra QA (`lbabocnkvdxjuddbaaarn`).
> No se ha usado Supabase CLI, ni `db push`, ni `migration up`, ni ningún canal SQL
> remoto. Todo lo medido aquí es lectura de archivos locales, o ejecución en un
> clúster PostgreSQL 17.11 desechable, local y efímero.

---

## 0 · Veredicto

```
V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_FINAL_ARTIFACT_AUDIT_PASS
```

Los tres artefactos coinciden bit a bit con los SHA-256 aprobados. El SQL que se
propone ejecutar contiene **exactamente dos mutaciones permanentes** de esquema/catálogo
funcional (una columna y una función), ambas dentro de una única transacción, precedidas
por 19 precondiciones que corren **antes** de la primera de ellas. No hay `DROP TABLE`,
ni `TRUNCATE`, ni borrado o sobrescritura de filas, ni cambios de ACL, ni cambios en el
emisor, en los productores, en los RPC legacy ni en las tablas de origen.

Se declaran además **dos escrituras de metadatos** (`COMMENT ON`) que el filtro del gate
no contemplaba y que se detallan en §11.1. No son mutaciones de esquema ni de datos, pero
son persistentes, y ocultarlas sería falsear la auditoría.

---

## 1 · Alcance y límites respetados

| Restricción | Cumplimiento |
|---|---|
| NO modificar Production | No hubo conexión. 0 sentencias contra `uvggszuvxdrdbaaedqyr`. |
| NO ejecutar el packet en Production | No ejecutado en remoto. Ejecutado sólo en clúster local desechable. |
| NO Supabase CLI | No invocada. |
| NO `db push` / `migration up` | No invocados. |
| NO `DROP TABLE` / `RENAME` / `TRUNCATE` / `REPLACE` de tabla / recreación / copiar QA / alterar datos | No existen en el packet (ver §3). |
| NO ejecutar SQL (sobre los proyectos) | Sólo lectura de archivos y clúster efímero local. |

---

## 2 · Integridad de los artefactos (SHA-256)

Recalculado al momento de este gate con `sha256sum` sobre los archivos del repositorio:

| Artefacto | Bytes | SHA-256 medido | Esperado | |
|---|---:|---|---|---|
| `…_EXECUTION_PACKET_R1.sql` | 25 286 | `bf3b19f87a4ee9ee7315b1a0f707bd79f7f11846e452ca36ef6a8a14627ae65a` | idéntico | ✅ |
| `…_POSTRUN_VERIFIER_R1.sql` | 29 106 | `8f48a463f05f17d16c93247b87f02d87de0593cad1dfdf6a7969154646d93a75` | idéntico | ✅ |
| `…_ROLLBACK_R1.sql` | 11 421 | `95057193d63eebce094f04bb260a5f6303ffbf1fe711edc7448aef9154bf0ac9` | idéntico | ✅ |

Ningún artefacto se ha tocado en este gate. Si se hubiera necesitado un cambio, habría
implicado un R1.1 nuevo y este audit habría abortado.

---

## 3 · Auditoría mecánica de mutaciones

No se hizo "a ojo": se ejecutó un analizador léxico *SQL-aware* que recorre cada
ocurrencia de palabra clave y la clasifica por contexto — `comment`, `string`,
`ident`, `do_body_code`, `function_body_code`, `top_level_code` — y además lista las
sentencias de nivel superior (fuera de *dollar quotes*).

### 3.1 Sentencias de nivel superior

**Packet — 10 sentencias, en este orden:**

| # | Línea | Sentencia |
|---|---:|---|
| 1 | 38 | `begin;` |
| 2 | 41 | `set local lock_timeout = '5s'` |
| 3 | 42 | `set local statement_timeout = '120s'` |
| 4 | 48 | `do $pre$` … `$pre$;` (línea 326) — 19 precondiciones |
| 5 | **335** | `alter table public.user_preferences` ← **mutación 1** |
| 6 | 338 | `comment on column public.user_preferences.preferences is` |
| 7 | **361** | `create or replace function public.notifications_writer_guard()` ← **mutación 2** |
| 8 | 391 | `comment on function public.notifications_writer_guard() is` |
| 9 | 398 | `do $post$` … `$post$;` (línea 488) — comprobación posterior |
| 10 | 490 | `commit;` |

**Verificador — 4 sentencias:** `begin;` (29), `set transaction read only;` (31),
`set local statement_timeout='60s'` (32), y un único `with …` (34).

**Rollback — 9 sentencias:** `begin;` (55), dos `set local` (57-58), `do $pre$` (60-132),
`create or replace function … notifications_writer_guard()` (138 — resturación),
`do $drop$` (159-185), `do $post$` (189-233), `commit;` (235), y el informe final
`select 'REVERSION_APLICADA' …` (242).

### 3.2 Tabla de ocurrencias por contexto

Cada palabra clave que el gate exige buscar, con **todas** sus apariciones y su contexto
léxico real:

#### Packet

| Palabra clave | n | Contextos | Lectura |
|---|---:|---|---|
| `DROP` | 1 | `comment` (línea 25) | Prosa. No ejecutable. |
| `TRUNCATE` | 0 | — | Ausente. |
| `DELETE` | 1 | `comment` | Prosa. |
| `UPDATE` | 1 | `comment` | Prosa. |
| `INSERT` | 9 | `comment` ×1, `string` ×8 | Las 8 son el **patrón regex** `'insert\s+into\s+public\.notifications'` usado por PRE-15 para descubrir escritores. No son SQL ejecutable. |
| `ALTER` | 1 | `top_level_code` (335) | **Mutación 1** — `add column`. |
| `CREATE` | 1 | `top_level_code` (361) | **Mutación 2** — `create or replace function`. |
| `REPLACE` | 1 | `top_level_code` (361) | El `or replace` de la misma sentencia; no es `REPLACE TABLE`. |
| `COMMENT` | 2 | `top_level_code` (338, 391) | Escrituras de metadatos (§11.1). |
| `GRANT` / `REVOKE` | 1 | `comment` (línea 259) | Prosa, no SQL. **No hay ninguna concesión ni revocación de ACL.** |
| `EXECUTE` | 3 | `string` | Argumento de `has_function_privilege(…,'EXECUTE')`. No es `EXECUTE` de SQL dinámico. |
| `BACKFILL` | 1 | `comment` | Prosa. |
| `VACUUM` `COPY` `CALL` `PERFORM` `DISABLE` `ENABLE` `POLICY` `SEQUENCE` `OWNER TO` `RENAME` `RESET` | 0 | — | Ausentes. |

**Resultado: en el packet no existe ni una sola sentencia ejecutable de**
`DROP TABLE` · `TRUNCATE` · `DELETE` · `UPDATE` · `INSERT` · `ALTER COLUMN` ·
`DROP COLUMN` · `DROP INDEX` · `CREATE INDEX` · `GRANT` · `REVOKE` · `CALL` · `PERFORM`.

#### Verificador

| Palabra clave | n | Contexto | Lectura |
|---|---:|---|---|
| `INSERT` | 11 | `comment` ×1, `string` ×10 | Patrones regex dentro de `checks` de solo lectura. |
| `UPDATE` | 7 | `comment` ×1, `string` ×6 | ídem. |
| `DELETE` | 7 | `comment` ×1, `string` ×6 | ídem. |
| `EXECUTE` | 4 | `comment` ×2, `string` ×2 | ídem (argumentos de `has_function_privilege`). |
| `DROP` `TRUNCATE` `ALTER` `CREATE` `GRANT` `REVOKE` | 0 | — | Ausentes. |

El verificador **no ejecuta** `CALL` ni `PERFORM`: las funciones del dominio sólo se
inspeccionan por catálogo (`pg_proc.prosrc`, `has_function_privilege`). No invoca
ningún RPC real.

#### Rollback

| Palabra clave | n | Contextos | Lectura |
|---|---:|---|---|
| `DROP` | 10 | `comment` ×5, `string` ×3, `do_body_code` ×2 | Las 2 de `do_body_code` son el **nombre del bloque** `$drop$` (apertura 159, cierre 184), no la palabra clave. Las 3 de `string` son `'… drop column preferences'` (181) y dos mensajes `RAISE NOTICE`. |
| `EXECUTE` | 1 | `do_body_code` (181) | **El único DROP COLUMN ejecutable del rollback**, dinámico y condicionado (§9). |
| `ALTER` | 2 | `comment` ×1, `string` ×1 (181) | El SQL dinámico que sólo se alcanza tras dos salidas tempranas. |
| `UPDATE` | 1 | `comment` | Prosa. |
| `CREATE` / `REPLACE` | 1 / 1 | `top_level_code` (138) | Restauración de la función, no de la tabla. |
| `TABLE` (DDL destructivo) | 0 | — | No hay `DROP TABLE` ni `TRUNCATE`. |

### 3.3 Mutaciones permanentes efectivas

| # | Objeto | Sentencia | Efecto |
|---|---|---|---|
| 1 | `public.user_preferences` | `alter table … add column preferences jsonb not null default '{}'::jsonb` | Añade una columna. En PG ≥ 11 es **solo metadatos**: sin reescritura ni backfill. |
| 2 | `public.notifications_writer_guard()` | `create or replace function … security invoker` | Reemplaza el cuerpo. Conserva el OID, así que el trigger existente sigue apuntando a ella. |

```
UNEXPECTED_MUTATIONS = 0
```

---

## 4 · Precondiciones: 19, todas antes de la primera mutación

El bloque `do $pre$` ocupa las líneas **48–326**. La primera mutación está en la
**línea 335**. Es decir: **las 19 precondiciones se evalúan, en su totalidad, antes de
que se escriba un solo byte de esquema**. Además las tres primeras y la cuarta abortan
antes de tocar nada, de modo que un proyecto equivocado no se modifica bajo ninguna
circunstancia.

| `PRE_ID` | `WHAT_IT_CHECKS` | `FAILS_BEFORE_MUTATION` | `WHY_REQUIRED` |
|---|---|---|---|
| **PRE-01** | Existe `public.user_preferences` | ✅ sí (`ABORT[PRE-01]`, línea 67) | Sin la tabla no hay dónde añadir la columna; señala proyecto equivocado. |
| **PRE-02** | Existe `public.notifications` | ✅ sí (línea 70) | Es la tabla cuyo trigger se va a redefinir. |
| **PRE-03** | Existe `auth.users` | ✅ sí (línea 73) | Discrimina un Supabase de este dominio de cualquier otro Postgres. |
| **PRE-04** | `user_preferences.preferences` **NO** existe todavía | ✅ sí (línea 85) | Es el **discriminador QA↔Production** y la **idempotencia**: si ya existe, el paquete ya se aplicó (o es QA) y se ordena ejecutar el verificador, no el paquete. |
| **PRE-05** | Las 8 columnas legacy de `user_preferences` con el tipo exacto medido | ✅ sí (línea 108) | Garantiza que la tabla es la medida y que el `ADD COLUMN` no convive con un esquema deformado. |
| **PRE-06** | `user_preferences` conserva su PRIMARY KEY y su FK a `auth.users` | ✅ sí (líneas 115, 121) | El paquete **no debe** tocar ni PK ni FK; si faltan, el esquema no es el contratado. |
| **PRE-07** | Las 16 columnas medidas de `notifications` | ✅ sí (línea 140) | La guarda y el verificador razonan sobre este conjunto exacto. |
| **PRE-08** | Existe un índice único por **forma** `{dedupe_key,type,user_id}` (no por nombre) | ✅ sí (línea 156) | El `ON CONFLICT` del emisor depende de él; sin él, el emisor rompería en runtime. |
| **PRE-09** | Los 7 triggers presentes **y** `tgenabled='O'` | ✅ sí (línea 178) | Existencia no es habilitación: un trigger `D` se dispara igual que uno ausente. Sin esta comprobación la guarda podría quedar inerte. |
| **PRE-10** | `notification_emit(10 args)` existe y su cuerpo es el canónico (`md5(prosrc)`) | ✅ sí (líneas 188, 193) | No se sustituye una guarda sobre un emisor no certificado. |
| **PRE-11** | `notification_preferences_get` canónico | ✅ sí (línea 201) | Idem para el lector de preferencias. |
| **PRE-12** | `notification_preferences_update` canónico | ✅ sí (línea 209) | Idem para el escritor de preferencias. |
| **PRE-13** | La guarda existe, **sigue siendo DEFINER** y su cuerpo es el pre-fix canónico | ✅ sí (líneas 222, 225, 230) | Evita reemplazar a ciegas: si ya es INVOKER, ya está aplicado; si el cuerpo no es el canónico, alguien la tocó. |
| **PRE-14** | El owner de la tabla es también el owner de `notification_emit` y de los 3 RPC legacy | ✅ sí (línea 249) | **Es la premisa del diseño**: la guarda autoriza por `current_user = owner de la tabla`. Si un escritor legítimo tuviera otro owner, la guarda nueva lo bloquearía. |
| **PRE-15** | Los escritores de `notifications` ejecutables por `authenticated` son **subconjunto** de `{send_private_message, send_private_request, respond_private_request}` | ✅ sí (línea 269) | Invariante de D-31. Se comprueba la dirección segura: una cuarta función que escriba invalida el diseño medido; que un RPC no sea ejecutable hoy no rompe nada. |
| **PRE-16** | Ninguna función ejecutable por `authenticated` pone la marca `chactivo.notification_emit` | ✅ sí (línea 286) | Si se pudiera poner por RPC, la guarda **antigua** habría sido un bypass trivial. |
| **PRE-17** | `authenticated` **no** puede ejecutar `notification_emit` | ✅ sí (línea 295) | Si pudiera, cualquier usuario emitiría notificaciones a cualquier otro. |
| **PRE-18** | Ni `authenticated` ni `anon` son miembros del rol owner | ✅ sí (línea 309) | Sin pertenencia no se puede "convertirse" en el owner; la guarda no es falsificable. |
| **PRE-19** | `authenticated` y `anon` **no** tienen `INSERT` sobre `notifications` | ✅ sí (líneas 316, 319) | El paquete **no concede ni revoca ACL**: sólo verifica que el invariante ya se cumple. Si no se cumpliera, se aborta y se decide en otro gate. |

```
PRECONDITIONS_BEFORE_MUTATION = YES   (19/19, líneas 48–326 < 335)
```

---

## 5 · Atomicidad

| Requisito | Evidencia |
|---|---|
| `BEGIN` antes de la primera mutación | `begin;` en línea 38; primera mutación en 335. |
| **Todas** las mutaciones en la misma transacción | Las 4 sentencias que escriben (335, 338, 361, 391) están entre `begin` (38) y `commit` (490). No hay otro `begin`. |
| `COMMIT` sólo al final | `commit;` en 490, tras el bloque `do $post$`. |
| Un `RAISE` revierte todo | Toda precondición y toda comprobación posterior usa `raise exception` (errcode por defecto), lo que aborta la transacción entera. |
| Sin DDL fuera de la transacción | El archivo tiene exactamente 10 sentencias de nivel superior; ninguna de ellas es un `ALTER`/`CREATE` suelto antes de `begin` ni después de `commit`. |
| `SET LOCAL` no persistente | `lock_timeout` y `statement_timeout` son `set local`: mueren con la transacción. |
| Sin concurrencia destructiva | `lock_timeout='5s'`: si no consigue el lock, aborta en lugar de esperar indefinidamente y bloquear el tráfico legado. |

```
ATOMIC_TRANSACTION = YES
```

**Nota de comportamiento** (no defecto): el bloque `do $post$` se ejecuta **dentro** de
la misma transacción, de modo que un fallo de post-comprobación revierte también las dos
mutaciones. Es el comportamiento fail-closed deseado.

---

## 6 · Auditoría de la guarda (mutación 2)

Texto exacto propuesto:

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

### 6.1 Comprobaciones exigidas por el gate

| Requisito | Evidencia en el SQL | |
|---|---|---|
| `SECURITY INVOKER` | `security invoker` explícito | ✅ |
| `search_path` restringido | `set search_path = pg_catalog, pg_temp` — sin `public`, sin `auth`, sin `"$user"` | ✅ |
| **NO** usa `current_setting('chactivo.notification_emit')` | No aparece la cadena en el cuerpo. Verificado además por el verificador (check 3.4: `NO_LA_LEE`) y en el clúster (PASO 5a: la marca puesta en la misma sesión **no** abre la puerta) | ✅ |
| Decide por el owner real de `TG_RELID` | `c.oid = tg_relid` + `pg_get_userbyid(c.relowner)` — sin resolución de nombres, sin `format_type`, sin dependencia del `search_path` | ✅ |
| Cliente bloqueado | `current_user` del cliente (`authenticated`/`app_client`) ≠ owner ⇒ `NOTIFICATION_WRITER_FORBIDDEN`, errcode `42501` (`insufficient_privilege`) | ✅ |
| RPC `SECURITY DEFINER` del owner permitido | Dentro de una función `DEFINER` de `postgres`, `current_user = postgres` = owner de la tabla ⇒ pasa | ✅ |
| `authenticated` sin `INSERT`/`UPDATE`/`DELETE` sobre `public.notifications` | El paquete **no toca ACL**; verificado en el clúster: los tres `false` antes y después (verificador 4.1–4.3) | ✅ |

### 6.2 Por qué `SECURITY INVOKER` es la pieza correcta

Una función de trigger `SECURITY DEFINER` **siempre** ve `current_user = definer`, así
que es incapaz de distinguir cliente de servidor. Una `SECURITY INVOKER` ve el rol real:
`authenticated`/`app_client` cuando la escritura viene del cliente, y `postgres` cuando
viene de dentro de una función `DEFINER` del owner. Es la única construcción que separa
ambos caminos usando exclusivamente el catálogo, sin GUC y sin `search_path` mutable.

Por eso el fallo **también** se puede demostrar en ambas direcciones en el clúster
desechable (§10, PASO 2a vs PASO 5a).

---

## 7 · Auditoría de `user_preferences` (mutación 1)

| Requisito | Evidencia | |
|---|---|---|
| La tabla se conserva | `alter table … add column`; no hay `DROP TABLE`, ni `RENAME`, ni recreación | ✅ |
| Las 8 columnas legacy no se modifican | El packet no contiene ningún `ALTER COLUMN`, `DROP COLUMN` ni `SET TYPE`; PRE-05 las verifica antes, y el verificador 2.1–2.10 las vuelve a verificar después | ✅ |
| La FK no se toca | No hay `ADD CONSTRAINT`/`DROP CONSTRAINT`; PRE-06 exige que exista; verificado después (2.10) | ✅ |
| Las políticas no se tocan | El packet no contiene `POLICY`; el verificador 4.6 confirma 0 policies de escritura | ✅ |
| Los grants no se amplían | No hay `GRANT`/`REVOKE` ejecutable (la única aparición está en un comentario) | ✅ |
| Añadido idempotente **o** aborto controlado si ya existe | **Aborto controlado y explícito**: `ABORT[PRE-04]` (línea 85) antes de cualquier mutación — *"El paquete ya se aplicó o este no es el proyecto previsto. Ejecuta el VERIFICADOR, no el paquete."* Se eligió abortar en lugar de `IF NOT EXISTS` a propósito: `IF NOT EXISTS` ocultaría el caso "QA en lugar de Production" y el caso "ya aplicado" | ✅ |
| Sin backfill manual | No hay `UPDATE` ni `INSERT`; el `DEFAULT '{}'::jsonb` en PG ≥ 11 es metadata-only (sin reescritura de tabla, sin escritura de filas) | ✅ |

**Nota sobre la FK y `ON DELETE CASCADE`:** el paquete no la reescribe; el verificador
2.10 la cuenta (resultado `1`) antes y después.

---

## 8 · Auditoría del verificador (READ_ONLY)

| Requisito | Evidencia | |
|---|---|---|
| Verdaderamente READ_ONLY | `set transaction read only;` en línea 31, **antes** de la única consulta | ✅ |
| Sin DDL ni DML | 0 apariciones ejecutables de `ALTER`/`CREATE`/`DROP`/`INSERT`/`UPDATE`/`DELETE`/`GRANT` | ✅ |
| Sin invocar RPCs reales | 0 `CALL`, 0 `PERFORM`. Las funciones se inspeccionan sólo por catálogo (`prosrc`, `has_function_privilege`) | ✅ |
| 51 comprobaciones | `checks_emitidos = 51`, `checks_esperados = 51`, `complete = YES` (fila de integridad, bloque 0) | ✅ |
| Incluye las comprobaciones exigidas | Guarda: 3.1–3.7 · ACL: 4.1–4.6 · Emisor: 5.1–5.6 · RPC legacy: 6.1–6.6 · Columna e índices: 1.1–1.4, 7.1–7.3 · Triggers: 7.4 · Preferencias: 7.5–7.6 | ✅ |
| No toca datos existentes | El propio archivo declara su destino y el verificador lo imprime: `destino = PRODUCTION uvggszuvxdrdbaaedqyr` | ✅ |

Distribución de los 51 checks: bloque 1 = 4 · 2 = 12 · 3 = 7 · 4 = 6 · 5 = 6 · 6 = 6 ·
7 = 8 · 8 = 2 (suma 51). Las 5 filas del bloque `0_INTEGRITY` son el acta de integridad
(`artifact_id`, `checks_emitidos`, `checks_esperados`, `complete`, `destino`), no checks.

```
POSTRUN_READ_ONLY = YES
```

**Degradación segura:** ejecutado en estado pre-fix (no probado en este gate, verificado
en el gate anterior) devuelve 6 FAIL legítimos y el veredicto `…_FAILED_REVIEW_REQUIRED`,
sin error de ejecución. Es decir: no "aprueba por defecto".

---

## 9 · Auditoría del rollback

| Requisito | Evidencia | |
|---|---|---|
| Restaura la guarda pre-fix | `create or replace` (línea 138) con `security definer`, `set search_path = public, pg_temp` y el cuerpo GUC exacto. Comprobado por `md5(prosrc) = abea868a467c54ea4d8deb55e7c22f75` y por `ROLLBACK[POST-01]` si no coincidiera | ✅ |
| Restauración byte-equivalente | El bloque `do $post$` aborta si `prosecdef is not true`, si el md5 no está en `{abea868a…(LF), 7cb96f24…(CRLF)}` o si falta `search_path` | ✅ |
| Borra `preferences` **sólo** si no tiene datos reales | `count(*) filter (where preferences is distinct from '{}'::jsonb)` en el bloque `$pre$`; `v_safe_drop := (v_with_data = 0)` | ✅ |
| **No** la borra si hay datos | Salida temprana de PIEZA 1 (líneas 171–179); mensaje `DROP DENEGADO — % de % filas …` | ✅ |
| No toca otras columnas | El único `ALTER` es `drop column preferences`; `do $post$` **aborta** si falta cualquiera de las 8 legacy | ✅ |
| Falla de forma segura si se repite | `ABORT[RB-01]` si la guarda ya está en forma pre-fix; `ABORT[RB-03]` si está en un estado desconocido (*"No se revierte a ciegas"*) | ✅ |
| Sin pérdida silenciosa de datos | El único `DROP COLUMN` es dinámico (línea 181), dentro de `do $drop$`, y sólo alcanzable tras **dos** salidas tempranas con `return`. No hay `CASCADE` | ✅ |

El único `DROP COLUMN` ejecutable del rollback está en la línea 181, y el analizador lo
confirma como la única aparición de `DROP` en contexto ejecutable (las otras dos de
`do_body_code` son el nombre del bloque `$drop$`).

**Rollback y tipo de columna:** si `preferences` existiera con otro tipo, `ABORT[RB-04]`
lo detecta y no toca nada.

```
ROLLBACK_DATA_SAFE = YES
```

---

## 10 · Validación desechable (PostgreSQL 17.11)

**Entorno:** clúster local efímero, `initdb` limpio, `port 55513`, `listen_addresses=127.0.0.1`,
`trust` local. Fixture construido desde el sustrato P0 (`V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql`:
11 funciones canónicas extraídas por delimitador de *dollar quote*) más un
`public.notifications` con las 20 columnas medidas, `user_preferences` con las 8 legacy y
**sin** `preferences`, los 3 RPC legacy, RLS y las ACL medidas.
**Ningún dato real:** los `user_id` son `aaaaaaaa-0000-4000-8000-00000000000{1,2}` y el
valor JSON introducido es un placeholder de preferencias de UI.

> **Corrección de método aplicada en este gate.** La primera pasada del test de bypass
> por GUC estaba mal construida: ponía `set_config(..., true)` en una conexión `psql` y
> el `INSERT` en otra. Como `is_local = true` hace la marca *transaccional*, la marca
> moría antes del `INSERT` y el test "pasaba" sin probar nada. Se rehízo con
> `set_config` e `INSERT` en la **misma sesión y misma transacción**, y se añadió un
> control negativo (sin marca, misma sesión), que sí falla como debe. Los resultados de
> abajo son los de la pasada corregida.

### Secuencia ejecutada

| Paso | Acción | Resultado |
|---|---|---|
| 0 | Clúster | `PostgreSQL 17.11 on x86_64-windows, compiled by msvc-19.44.35228, 64-bit` |
| 1 | **Baseline medido** | `emit_md5=b2eab7e1…` · `guard_md5=abea868a…` · `definer=t` · `triggers_on=8` (los 7 de `notifications` + `user_preferences_set_updated_at`) · `prefs_cols=8` · `has_prefs=0` · `auth_ins=f` · `auth_emit=f` |
| 2a-control | `test_writer` **sin** marca, misma sesión | `ERROR: NOTIFICATION_WRITER_FORBIDDEN` ✔ (control) |
| 2a | `test_writer` **con** `set_config('chactivo.notification_emit','on',true)` + `INSERT` en la **misma sesión** | **`filas_escritas_pre_fix = 1`** ⇒ **el defecto existe**: la guarda pre-fix es *spoofeable por GUC* |
| 2b | RPC legacy `send_private_message` como `authenticated` con guarda pre-fix | `ERROR: NOTIFICATION_WRITER_FORBIDDEN` ⇒ **D-31 reproducido**: hoy los RPC legados están rotos |
| 3 | **PACKET** | `PRE: 19 comprobaciones superadas` · `POST: OK. guard md5=7cc90a82c845eb8d036d025a25b8f42a` · `COMMIT` · rc=0 |
| 4 | **POSTRUN** | `checks_emitidos=51`, `complete=YES`, `failures=0`, veredicto `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_POSTRUN_VERIFIED` |
| 5a | `test_writer` + marca + `INSERT`, **misma sesión**, guarda nueva | `ERROR: NOTIFICATION_WRITER_FORBIDDEN` · `filas_escritas_post_fix_con_guc = 0` ⇒ **bypass cerrado** |
| 5b | `authenticated`: `INSERT` directo | `ERROR: permission denied for table notifications` |
| 5c | `authenticated`: `UPDATE` y `DELETE` directos | `ERROR: permission denied for table notifications` (×2) |
| 5d | `authenticated`: `EXECUTE notification_emit` | `ERROR: permission denied for function notification_emit` |
| 5e | **`send_private_message` como `authenticated`, guarda nueva** | **devuelve uuid** y `notif_creadas_por_rpc_legada = 1` ⇒ **camino legacy restaurado** |
| 5f | `notification_emit` como `service_role` | devuelve uuid ⇒ servidor puede emitir |
| 6 | **PACKET otra vez** | `ERROR: ABORT[PRE-04] … YA existe … Ejecuta el VERIFICADOR` · guarda intacta `7cc90a82… , invoker` ⇒ **idempotencia segura, sin mutación** |
| 7 | **ROLLBACK vacío** | `RB-04: DROP permitido — 0 de 0 filas` · `PIEZA 1: preferences borrada` · `POST: guarda PRE-fix restaurada (md5=abea868a…); columna preferences AUSENTE` · fila final `REVERSION_APLICADA \| t \| abea868a… \| f \| 0 \| 0` |
| 8 | **PACKET de nuevo** desde pre-fix | `PRE: 19 superadas` · `POST: OK` ⇒ **re-aplicable tras un rollback limpio** |
| 9 | **Dato de prueba no sensible** | 2 filas; 1 con `{"notifications":{"categories":{"messages":{"inApp":false}}}}`, 1 con `{}` |
| 10 | **ROLLBACK con datos** | `RB-04: DROP DENEGADO — 1 de 2 filas …` · `PIEZA 1: NO se borra preferences (1 filas con datos)` · `POST: … columna preferences CONSERVADA` · fila final `… \| t \| abea868a… \| t \| 1 \| 2` |
| 11 | **Comprobación final** | El dato sigue exactamente igual en las 2 filas · `guard_md5=abea868a…`, `definer=t`, `prefs_col=1` ⇒ **columna y dato intactos, guarda restaurada** |
| 12 | Clúster destruido | `pg_ctl -m immediate stop` + `rm -rf ./pgdata` |

### Lectura de las columnas del informe final del rollback

`resultado | guarda_es_definer | guarda_md5 | columna_preferences_presente | filas_con_datos | filas_totales`

- Paso 7 → `t | abea868a… | f | 0 | 0`: guarda en DEFINER ✔, columna ausente ✔, tabla vacía.
- Paso 10 → `t | abea868a… | t | 1 | 2`: guarda en DEFINER ✔, columna conservada ✔, 1 de 2 con datos ✔.

```
THROWAWAY_VALIDATION_PASS
```

---

## 11 · Divulgaciones y observaciones

### 11.1 Dos `COMMENT ON` que son escrituras persistentes

El packet incluye dos sentencias `COMMENT ON` (líneas 338 y 391) que escriben en
`pg_description`:

```sql
comment on column public.user_preferences.preferences is
  'Puente transitorio de compatibilidad (D-32). No es la representación final de V2: …';

comment on function public.notifications_writer_guard() is
  'FAIL CLOSED. SECURITY INVOKER: autoriza sólo si current_user es el owner de la tabla, …';
```

**Qué son:** metadatos de documentación. No alteran estructura, ni tipos, ni datos, ni
ACL, ni comportamiento. No están en la lista de prohibiciones del owner.

**Qué no son:** efímeras. Persisten en `pg_description` y `DROP`-arlas requeriría
`COMMENT ON … IS NULL`.

**Por qué no se han tocado:** modificar el archivo cambiaría el SHA-256 aprobado y este
gate habría tenido que abortar. Se divulgan en lugar de esconderse. Si el owner quiere
cero escrituras de catálogo más allá de las dos mutaciones, eso corresponde a un
`R1.1` con su propio SHA y su propio audit; no a un parche silencioso aquí.

### 11.2 El `ROLLBACK[RB-01]` que "falla" al repetirse es correcto

En una pasada intermedia de la validación, ejecutar el rollback sobre una guarda **ya**
pre-fix devolvió `ABORT[RB-01]`. No es un defecto: es la propiedad de "falla de forma
segura si se repite" que el gate pedía. Un rollback idempotente que se aplicara dos
veces podría volver a evaluar el `DROP` en un estado distinto.

### 11.3 La lápida `attisdropped` tras un ciclo DROP + ADD

Si se hace `rollback` (borra `preferences`) y luego se vuelve a aplicar el packet, queda
una lápida: `pg_attribute.attisdropped = true` para el `attnum` reciclado. El verificador
lo reporta correctamente en **2.11 columnas dropeadas** con valor `1` en lugar de `0`.

Esto **no** es un falso fallo: es el estado real del catálogo. En la pasada limpia de este
gate, donde el packet se aplica sobre una tabla que nunca tuvo la columna, 2.11 devuelve
`0`. Conviene saberlo para no leer como incidente un `1` tras un ciclo
aplicar→revertir→aplicar en el mismo proyecto.

### 11.4 `PRE-04` como discriminador QA↔Production

`PRE-04` exige que `preferences` **no** exista. En QA `lbabocnkvdxjuddbaaarn` la columna
ya existe (se aplicó allí). Por tanto, ejecutar este packet en QA aborta en la primera
precondición sin escribir nada. Es una protección, no un estorbo: la única vía de
aplicación es Production, y sólo desde el SQL Editor del owner.

### 11.5 `PRE-15` comprueba subconjunto, no igualdad

Se verificó en el clúster que los 3 RPC son ejecutables por `authenticated`
(`escritores-auth=respond_private_request,send_private_message,send_private_request`).
En Production ese grant no se ha medido en este gate. Por eso la comprobación es
`v_writers <@ array[...]`: si un RPC no fuera ejecutable, la guarda nueva no perdería
nada; si apareciera un **cuarto** escritor, se aborta. Exigir igualdad estricta
abortaría por un grant no medido, sin proteger nada.

---

## 12 · Riesgos residuales

| # | Riesgo | Estado |
|---|---|---|
| R-1 | El owner ejecuta el packet y **no** ejecuta el verificador después | Mitigado por diseño (`do $post$` dentro de la misma transacción comprueba el resultado antes del `COMMIT`); el verificador sigue siendo obligatorio como acta. |
| R-2 | Un cuarto escritor de `notifications` aparece entre la medición y la ejecución | Cubierto: `ABORT[PRE-15]`. |
| R-3 | El owner de la tabla o de los RPC cambia (p. ej. por una migración de Supabase) | Cubierto: `ABORT[PRE-14]`. |
| R-4 | Alguien concede `INSERT` a `authenticated` antes de ejecutar | Cubierto: `ABORT[PRE-19]`. |
| R-5 | Los dos `COMMENT ON` dejan metadatos que alguien querría revertir | Divulgado (§11.1). Reversible con `COMMENT ON … IS NULL`; no afecta a comportamiento. |
| R-6 | Tras aplicar, `preferences` queda vacía y alguien la llena con datos reales antes de un eventual rollback | El rollback **se niega** a borrarla en ese caso (§9, PASO 10). Sin pérdida de datos. |
| R-7 | El runtime de V1 no escribe por Supabase (constante de build), así que el fix no cambia el comportamiento de V1 desplegado | Fuera del alcance de este gate; registrado ya en el manifiesto. |

---

## 13 · Informe final

```
EXECUTION_PACKET_SHA_MATCH        = YES
POSTRUN_SHA_MATCH                 = YES
ROLLBACK_SHA_MATCH                = YES
UNEXPECTED_MUTATIONS              = 0
PRECONDITIONS_BEFORE_MUTATION     = YES
ATOMIC_TRANSACTION                = YES
CLIENT_DIRECT_WRITE_STILL_BLOCKED = YES
GUC_BYPASS_ABSENT                 = YES
LEGACY_RPC_PATH_PRESERVED         = YES
POSTRUN_READ_ONLY                 = YES
ROLLBACK_DATA_SAFE                = YES
THROWAWAY_VALIDATION_PASS         = YES
```

```
V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_FINAL_ARTIFACT_AUDIT_PASS
```

El paquete **no** ha sido ejecutado en Production y sigue en estado
`PRODUCTION_CANDIDATE / OWNER_RUN_ONLY / NOT_AUTHORIZED_FOR_EXECUTION`.
Este gate no concede autorización de ejecución. Se detiene aquí.
