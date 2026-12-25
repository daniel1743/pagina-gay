# V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX · Execution Packet R1

**Clasificación del paquete:** `PRODUCTION_CANDIDATE / OWNER_RUN_ONLY / NOT_AUTHORIZED_FOR_EXECUTION`
**Proyecto destino:** PRODUCTION `uvggszuvxdrdbaaedqyr`
**Gate:** `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1`
**Modo:** `PRODUCTION_MUTATION_PACKET_PREPARATION / DO_NOT_EXECUTE`
**Fecha:** 2026-10-28
**Veredicto:** `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_PACKET_READY_FOR_OWNER_REVIEW`

---

## §0 · Qué se ha hecho y qué NO

Se ha preparado el paquete de SQL mínimo, reversible y con aborto previo para cerrar
el diferencial notificaciones V2 ⇄ PRODUCTION. **No se ha ejecutado nada contra
Production.** No se ha usado Supabase CLI, ni `db push`, ni `migration up`, ni `link`.

Toda la validación se hizo en un **clúster PostgreSQL 17.11 desechable** que reproduce
el estado medido (ver §8), ya eliminado.

Lo que el paquete **hace**, y nada más:

| # | Mutación | Objeto |
|---|---|---|
| 1 | `add column preferences jsonb not null default '{}'::jsonb` | `public.user_preferences` |
| 2 | `create or replace function … security invoker` | `public.notifications_writer_guard()` |

Lo que el paquete **no** hace: no crea ni borra tablas, no renombra, no recrea, no
copia nada de QA, no toca las 8 columnas legacy, no migra la FK, no toca
`notification_emit`, ni `notification_preferences_get`/`_update`, ni los productores,
ni los RPC `notifications_mark_read` / `_all_read` / `_unread_count`, ni las tablas
fuente, ni las columnas de `notifications`, ni el índice dedupe, ni OPIN, ni
`private_messages`, ni `private_requests`.

**No toca ACL ni policies.** Ni INSERT, ni UPDATE, ni DELETE para cliente.

### Sobre B-05

`B-05` queda **CLOSED / FALSE_POSITIVE_FROM_STALE_INVENTORY**. Fue un falso positivo
mío, derivado de una captura obsoleta (`R2_3_PRODUCTION_POSTSTATE.json`, anterior a
P0). La medición del owner demuestra que las columnas P0 y el índice
`notifications_dedupe_uidx (user_id,type,dedupe_key)` **ya están**. Por tanto el
paquete **no añade ninguna columna a `notifications` ni recrea el índice**; al
contrario, los verifica como precondición y aborta si faltara alguno.

---

## §1 · Artefactos

| Artefacto | Bytes | SHA-256 | Régimen |
|---|---:|---|---|
| `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1.sql` | 25 286 | `bf3b19f87a4ee9ee7315b1a0f707bd79f7f11846e452ca36ef6a8a14627ae65a` | `OWNER_RUN_ONLY` |
| `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_POSTRUN_VERIFIER_R1.sql` | 29 106 | `8f48a463f05f17d16c93247b87f02d87de0593cad1dfdf6a7969154646d93a75` | `READ_ONLY` |
| `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_ROLLBACK_R1.sql` | 11 421 | `95057193d63eebce094f04bb260a5f6303ffbf1fe711edc7448aef9154bf0ac9` | `ROLLBACK`, no ejecutar ahora |

Ninguno de los tres se ha aplicado a Production.

---

## §2 · Pieza 2 · el diseño de la guarda

### El problema medido (D-31)

La guarda PRE-fix era `SECURITY DEFINER` y autorizaba así:

```sql
if current_setting('chactivo.notification_emit', true) is distinct from 'on' then
  raise exception 'NOTIFICATION_WRITER_FORBIDDEN' …
```

Dentro de una función `SECURITY DEFINER`, `current_user` es **siempre** el definer,
así que la guarda **no podía** distinguir cliente de servidor: su única señal era la
marca. Y la marca sólo la pone `notification_emit`. Consecuencia medida: los 3 RPC
legacy V1 (`send_private_message`, `send_private_request`, `respond_private_request`)
escriben en `notifications` **sin** poner la marca ⇒ la guarda los bloqueaba a todos.

### El diseño nuevo

```sql
create or replace function public.notifications_writer_guard()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, pg_temp
as $fn$
declare v_table_owner text;
begin
  select pg_catalog.pg_get_userbyid(c.relowner) into v_table_owner
    from pg_catalog.pg_class c where c.oid = tg_relid;

  if v_table_owner is null or current_user is distinct from v_table_owner then
    raise exception 'NOTIFICATION_WRITER_FORBIDDEN' using errcode = '42501', hint = '…';
  end if;

  return new;
end $fn$;
```

Tres decisiones, cada una con su porqué:

1. **`SECURITY INVOKER`.** Sin definer propio, `current_user` es el rol real de la
   sentencia. Es la única forma de distinguir A de B/C. (Medido en PG 17.11.)
2. **`tg_relid`, no un nombre.** El OID de la tabla que disparó el trigger no se
   resuelve por nombre: no hay `search_path` en juego ni forma de apuntar a otra tabla.
3. **La marca deja de ser autoridad.** La guarda **no la lee**. `notification_emit`
   la sigue poniendo (no se toca el emisor), pero ya no autoriza nada.

### Los tres casos exigidos

| Caso | Contexto de ejecución | `current_user` | Resultado |
|---|---|---|---|
| **A** · escritura directa de cliente | PostgREST → `set role authenticated` | `authenticated` | **BLOQUEADA** |
| **B** · `notification_emit` | función `SECURITY DEFINER` del owner | `postgres` = owner | **PERMITIDA** |
| **C** · RPC trusted `SECURITY DEFINER` | función `SECURITY DEFINER` del owner | `postgres` = owner | **PERMITIDA** |

Precondición `PRE-14` verifica que el owner de la tabla y el de las 4 funciones de
escritura (`notification_emit` + los 3 RPC) **coinciden**; si no coincidieran, la
guarda bloquearía al emisor y el paquete aborta.

### ¿Y por qué no bloquear a `service_role`?

`service_role` no es el owner, así que su escritura directa queda bloqueada. **No es
una regresión:** con la guarda PRE-fix tampoco pasaba, porque la marca sólo la pone
el emisor. Ninguno de los dos diseños admite INSERT directo de `service_role`; el
paquete no cambia eso ni lo necesita.

---

## §3 · Análisis del riesgo `set_config('chactivo.notification_emit', …)`

Este es el punto que el owner exigió demostrar, no declarar.

### 3.1 · La marca no está protegida por privilegios

Los GUC de usuario (`chactivo.*`) **no** son objetos del catálogo: no tienen ACL.
Cualquier rol que pueda ejecutar SQL puede hacer `set_config('chactivo.notification_emit','on',true)`.
No hay forma de "conceder" ni "revocar" esa marca. Es exactamente el motivo por el
que confiar en ella era un diseño débil.

### 3.2 · Por eso el diseño nuevo la elimina como rama de autorización

Después del fix, poner la marca **no hace nada**: la guarda no la consulta. Esto no es
una afirmación teórica, es la prueba B de §8:

```
rol test_writer (con INSERT por ACL, sin RLS) →
  select set_config('chactivo.notification_emit','on',true);   -- devuelve 'on'
  insert into public.notifications …                           -- NOTIFICATION_WRITER_FORBIDDEN
```

La marca se puso, la sesión la tenía en `on` y el INSERT fue rechazado igual.

### 3.3 · Aun así, el paquete verifica que la marca no sea alcanzable

Aunque ya no autorice, un cliente que pudiera ponerla tendría acceso a una función
capaz de emitir notificaciones a terceros. Dos precondiciones lo cierran y **abortan**
si cambian:

- **PRE-17** · `authenticated` **no** puede ejecutar `notification_emit`. (Medido así
  por el owner: `NO es ejecutable directamente por authenticated`.)
- **PRE-16** · ninguna otra función `public` que ponga la marca es ejecutable por
  `authenticated`. Hoy no hay ninguna: el emisor es la única, y está fuera de su alcance.

### 3.4 · Por qué un cliente normal no puede convertirse en el owner

La guarda autoriza con `current_user = owner`. Para lograrlo desde una sesión cliente
haría falta:

- `SET ROLE postgres` → exige **pertenencia** al rol. **PRE-18** verifica que ni
  `authenticated` ni `anon` son miembros del owner; si lo fueran, aborta.
- Escribir desde una función `SECURITY DEFINER` del owner que el cliente pueda
  ejecutar → **PRE-15** verifica que el conjunto de funciones ejecutables por
  `authenticated` que escriben en `notifications` es un **subconjunto** de los 3 RPC
  legacy medidos. Si aparece una cuarta, aborta.

Un superusuario sí puede saltarse todo esto, pero un superusuario también puede
`ALTER TABLE … DISABLE TRIGGER`. La guarda no pretende defenderse de un superusuario:
pretende que **un cliente normal no pueda escribir notificaciones**, y eso lo cumple
por construcción, no por confianza en un valor de sesión.

### 3.5 · Fail closed

- Si la consulta al catálogo no devuelve owner (`v_table_owner is null`) → **raise**.
- Si no se puede determinar nada → **raise**. No hay rama "permitir por defecto".
- `errcode 42501` (insufficient_privilege) para que el error sea clasificable.

---

## §4 · Precondiciones (19), todas dentro de la transacción

El paquete **aborta antes de mutar** si el estado no coincide con lo medido. Se
verifica **forma**, no sólo nombre, siempre que es posible.

| ID | Comprueba |
|---|---|
| PRE-01/02/03 | existen `public.user_preferences`, `public.notifications`, `auth.users` (vía `to_regclass`, sin 42P01) |
| PRE-04 | `user_preferences.preferences` **no** existe todavía — doble uso: idempotencia y discriminador de destino (en QA sí existe) |
| PRE-05 | las 8 columnas legacy, **por tipo exacto** (`uuid`, `text`, 3×`boolean`, 2×`timestamptz`) |
| PRE-06 | PK y FK a `auth.users` siguen donde estaban |
| PRE-07 | las 16 columnas de `notifications` que la medición dio por presentes (incluye `read`, `notification_type`, `body`, `read_at`) |
| PRE-08 | índice único por **forma**: columnas exactas `{dedupe_key,type,user_id}`, no por nombre |
| PRE-09 | los **7** triggers presentes **y** `tgenabled='O'` (existencia no basta: es el hueco que R6 no cubre) |
| PRE-10 | huella MD5 del cuerpo de `notification_emit` ∈ {LF `b2eab7e1…`, CRLF `a2b3c8b1…`} |
| PRE-11 | huella de `notification_preferences_get` ∈ {`0c312b6d…`, `e61974a4…`} |
| PRE-12 | huella de `notification_preferences_update` ∈ {`485db81d…`, `a9971287…`} |
| PRE-13 | la guarda sigue siendo **DEFINER** y con el cuerpo PRE-fix canónico (`abea868a…`/`7cb96f24…`); si ya es INVOKER → aborta con "ejecuta el verificador" |
| PRE-14 | owner de la tabla = owner de `notification_emit` y de los 3 RPC |
| PRE-15 | ningún ejecutable por `authenticated` escribe en `notifications` fuera de los 3 RPC (subconjunto) |
| PRE-16 | ninguna función ejecutable por `authenticated` pone la marca (salvo el emisor, que no es ejecutable) |
| PRE-17 | `authenticated` **no** puede ejecutar `notification_emit` |
| PRE-18 | `authenticated`/`anon` **no** son miembros del owner |
| PRE-19 | `authenticated` y `anon` **no** tienen INSERT sobre `notifications` |

`PRE-04` y `PRE-13` convierten el paquete en **no re-ejecutable a ciegas**: una
segunda pasada aborta. Es deliberado — si ya está aplicado, lo que toca es el
verificador, no el paquete.

Los MD5 aceptan **dos variantes** (LF y CRLF) porque el transporte del fichero decide
cuál llega; el owner midió CRLF. Cualquier otra cosa aborta.

---

## §5 · Transacción y atomicidad

```sql
begin;
set local lock_timeout = '5s';
set local statement_timeout = '120s';
… 19 precondiciones (do $pre$) …
… add column …        (pieza 1)
… create or replace function …   (pieza 2)
… 5 post-condiciones (do $post$) …
commit;
```

- `begin`/`commit` **explícitos**, porque el SQL Editor de Supabase no siempre envuelve
  el script en una transacción.
- Cualquier `raise` deja la transacción abortada: **no hay estado parcial posible**.
- `lock_timeout 5s`: si `user_preferences` está bloqueada, aborta en vez de encolarse.
- Las 5 post-condiciones (`POST-01…05`) comprueban **dentro de la misma transacción**
  que la columna quedó `jsonb`/`NOT NULL`/default `'{}'::jsonb`, que las 8 legacy
  siguen, que la guarda quedó `INVOKER` con `search_path` fijo y sin leer la marca,
  que los 7 triggers siguen habilitados y que el cliente sigue sin INSERT.

---

## §6 · Verificador post-run (READ_ONLY)

`begin; set transaction read only;` — el servidor rechazaría cualquier escritura.
**No ejecuta ningún RPC real** ni llama a `notification_emit`.

51 comprobaciones en 8 bloques, más integridad y veredicto:

| Bloque | Contenido | Cubre el requisito |
|---|---|---|
| `0_INTEGRITY` | artifact_id, 51 checks esperados, `complete YES/NO` | anti-pega-truncado |
| `1_PREFERENCES` | existe · `jsonb` · `NOT NULL` · default `'{}'::jsonb` | **1** |
| `2_LEGACY` | las 8 columnas **por tipo**, PK, FK, columnas dropeadas | **2** |
| `3_GUARD` | INVOKER · `search_path` · no lee la marca · `tg_relid`+`current_user` · huella · trigger adjunto y `O` | **3** |
| `4_ACL` | `authenticated` INSERT/UPDATE/DELETE = false · `anon` INSERT = false · SELECT conservado · sin policies de escritura | **4** |
| `5_EMITTER` | existe · **no** ejecutable por `authenticated` · ejecutable por `service_role` · DEFINER y `search_path` intactos · **huella intacta** | **5** |
| `6_LEGACY_RPC` | los 3 RPC con firma y `definer` · owner = owner de la tabla · EXECUTE por rol (informativo, sin baseline asumido) · ningún otro escritor para `authenticated` | **6** |
| `7_NOTIFICATIONS` | 12 columnas P0 · índice único por columnas · índice de no leídos · 7 triggers en `O` · huellas de `_get`/`_update` · RPC de lectura | **7** |
| `8_R6_PREREQ` | pre-requisitos para que R6 vuelva a dar `complete YES` / `failures 0`, y aviso de ejecutar R6 aparte | **8** |
| `99_VERDICT` | `failures` y `POSTRUN_VERIFIED` / `POSTRUN_FAILED_REVIEW_REQUIRED` | — |

**Sobre el punto 8**: este fichero **no sustituye a R6**. R6 se ejecuta aparte, y es
el que da el `complete YES` / `failures 0`. El bloque `8_R6_PREREQ` comprueba las
invariantes de R6 que este paquete *podría* haber roto (triggers, índice dedupe,
índice de no leídos, policies, SELECT).

Sobre el punto 6: no se asume un valor de EXECUTE que no se haya medido. El verifier
**reporta** el estado por rol como `INFO` y exige lo que sí es estructural (existencia,
`SECURITY DEFINER`, owner correcto). El paquete no toca privilegios de función.

---

## §7 · Rollback y su condición de seguridad

### Reversión de la pieza 2

Restaura el cuerpo PRE-fix **byte a byte** (misma función, mismo `set search_path`,
misma marca). Huella verificada tras el rollback: `abea868a467c54ea4d8deb55e7c22f75`
(LF) / `7cb96f242592ed2eb32fc1ba1eba2e61` (CRLF). No es una reconstrucción "parecida":
el test §8 lo comprueba por MD5.

### Condición de seguridad para `DROP COLUMN preferences`

**No** se hace un drop ciego. La regla es:

> Se permite el `DROP` **sólo** si todas las filas tienen `preferences = '{}'::jsonb`
> o la tabla está vacía. En cualquier otro caso **no se borra**: se revierte sólo la
> guarda y la columna se conserva con sus datos.

El script decide **dentro de la transacción, con la medición del momento**, mediante
SQL dinámico — no con una suposición del que lee el fichero. Se distingue por tanto:

| Escenario | Qué hace |
|---|---|
| **Rollback inmediato**, antes de uso real (`preferences` todo vacío) | revierte guarda **y** borra la columna |
| **Rollback tras uso real** (alguna fila con datos) | revierte **sólo** la guarda; **conserva** la columna, sin tocarla |

Por qué es lo correcto: la columna es **aditiva** y el código anterior la ignora.
Borrarla cuando ya tiene preferencias reales es una pérdida de datos silenciosa que
no deshace nada útil — la guarda se revierte igual sin tocar la columna.

Si aun así hiciera falta el borrado completo con datos, hay una consulta de
**exportación** documentada en el fichero para ejecutar aparte y decidir de forma
explícita con el owner. El script no lo hace solo.

### Qué significa revertir, dicho sin adornos

El estado PRE-fix **es el estado roto medido**:

- la guarda PRE-fix bloquea a los 3 RPC legacy y a los 5 productores (D-31);
- `notification_preferences_get/update` leen `user_preferences.preferences`, que en
  Production **no existe** ⇒ fallan en runtime.

Revertir devuelve exactamente eso. Es correcto como rollback, no como estado deseable.

---

## §8 · Validación ejecutada

Clúster PostgreSQL 17.11 desechable (eliminado al terminar), stub que reproduce el
estado **medido** de Production: 7 triggers en `O`, `notification_emit` con el cuerpo
canónico, guarda DEFINER con `abea868a…`, `user_preferences` con las 8 legacy y **sin**
`preferences`, `authenticated` INSERT=false / SELECT=true, emit EXECUTE=false.

| # | Prueba | Resultado |
|---|---|---|
| 1 | Baseline del stub vs. medición del owner | **coincide** (7 triggers `O`, huellas, ACL, 8 columnas) |
| 2 | Aplicar el paquete | **COMMIT**; 19/19 precondiciones; guarda `7cc90a82…` |
| 3 | Verificador post-run | **51 checks, `failures 0`**, `POSTRUN_VERIFIED` |
| 4 | Re-aplicar el paquete | **ABORT[PRE-04]**, sin cambios en la BD |
| 5 | **A** · cliente con INSERT por ACL escribe directo | `NOTIFICATION_WRITER_FORBIDDEN` |
| 6 | **B** · cliente pone la marca y escribe directo | `set_config` devuelve `on` → **sigue** `NOTIFICATION_WRITER_FORBIDDEN` |
| 7 | **C** · `notification_emit` | fila insertada |
| 8 | **C** · `send_private_message` (RPC legacy, definer) | fila insertada |
| 9 | Cliente `authenticated` insertando directo | `permission denied for table notifications` (ACL) |
| 10 | Rollback con columna vacía | columna **borrada**; guarda `abea868a…`, `definer=true` |
| 11 | Rollback repetido | **ABORT[RB-01]** (ya está en PRE-fix) |
| 12 | Guarda PRE-fix + RPC legacy (contraste D-31) | **`NOTIFICATION_WRITER_FORBIDDEN`** |
| 13 | Re-aplicar + filas con datos + rollback | **DROP DENEGADO**; columna conservada; datos **intactos** |
| 14 | Verificador en estado PRE-fix | 6 `FAIL` legítimos, **sin error**; `POSTRUN_FAILED_REVIEW_REQUIRED` |

Las pruebas 5–6 y 12 son la evidencia de los tres puntos que importaban: la escritura
de cliente se bloquea, **la marca no es un bypass**, y el fix es justo lo que
desbloquea a los RPC legacy (el mismo RPC falla antes y funciona después).

Las pruebas 4, 11, 13 y 14 son los caminos negativos: nada de esto puede dejar la BD
en un estado a medias, y el verificador sabe decir "no" sin romperse.

---

## §9 · Invariantes que el paquete mantiene

- `authenticated INSERT notifications` = **false**
- `authenticated UPDATE notifications` = **false**
- `authenticated DELETE notifications` = **false**
- `anon INSERT notifications` = **false**
- `authenticated SELECT notifications` = **sin cambios**
- **Ninguna** policy ni grant de escritura directa para cliente (B-04 sigue diferido)
- `notification_emit` sigue **sin** EXECUTE para `authenticated`
- Los 7 triggers siguen habilitados; no se recrea ni se reordena ninguno
- No se toca ninguna columna ni índice de `notifications`

---

## §10 · Estado del manifiesto

| Elemento | Estado |
|---|---|
| D1 · triggers habilitados | **CLOSED** · 7/7 `tgenabled='O'` |
| D3 · cuerpo del emisor | **CLOSED** · match canónico CRLF, sin overloads |
| D5 · tablas vacías | **CLOSED** · `notifications` 0, `user_preferences` 0 |
| B-05 · columnas P0 / índice dedupe | **CLOSED** · falso positivo por inventario obsoleto |
| PM-12 · columnas P0 en `notifications` | **CLOSED / NOT_REQUIRED** |
| PM-11 · autorización de la pieza 2 | **PACKET_DESIGN_APPROVED_ONLY** (no es autorización de ejecución) |
| B-04 · vía directa de cliente V1 | **DEFERRED / NOT_REQUIRED_FOR_CURRENT_FIX** |
| Paquete | **NOT_PROMOTED** |

---

## §11 · Riesgos residuales y lo que queda fuera

1. **Dependencia del owner de la tabla.** El diseño asume que escribir como owner es
   señal de "servidor de confianza". Es cierto hoy (PRE-14 lo verifica, y PRE-15
   acota quién puede llegar ahí), pero si en el futuro se creara una función
   `SECURITY DEFINER` del owner ejecutable por clientes que escriba en
   `notifications`, la guarda la permitiría. **PRE-15 aborta si eso aparece**, pero
   es una precondición del paquete, no un control permanente: conviene una
   comprobación en R6 o en un gate periódico.
2. **Certificación de runtime.** No se ejecutan RPC reales como prueba (prohibido en
   este gate). Que los RPC legacy *pasan la guarda* está demostrado; que todo su
   flujo funcione de punta a punta, no. Eso es B-04 / certificación de runtime.
3. **Doble variante de huella.** El verificador acepta LF y CRLF porque el transporte
   lo decide. Es una concesión consciente: cualquier otra variante falla.
4. **`supabase_admin`.** Es superusuario y no es el owner: una escritura directa suya
   quedaría bloqueada por la guarda. Puede desactivar el trigger si alguna vez lo
   necesita; no se le abre ninguna excepción.
5. **La marca sigue en el emisor.** No se ha tocado `notification_emit` (prohibido).
   Sigue haciendo `set_config`, ya sin efecto autorizante. Eliminarla sería una
   limpieza posterior, en otro gate.

---

## §12 · Veredicto

```
V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_PACKET_READY_FOR_OWNER_REVIEW
```

Dos mutaciones, aditivas y reversibles; 19 precondiciones que abortan antes de mutar;
verificación dentro de la transacción; rollback byte-exacto con condición de seguridad
para el único borrado; verificador READ_ONLY de 51 comprobaciones que cubre los 8
puntos exigidos. **Nada ejecutado contra Production.** El siguiente paso es del owner:
revisar, autorizar la ejecución y pegarlo a mano en el SQL Editor de Production.

**FIN — sin mutación de Production en este gate.**
