# V2 · Notificaciones · Sustrato `public.user_preferences` en QA · R1

**Gate:** `V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1`
**Modo:** `READ_ONLY_ANALYSIS + SQL_PREP_ONLY`
**Estado:** **`PREPARED / NOT_YET_AUTHORIZED_FOR_QA_EXECUTION`**
**Fecha:** 2026-10-28
**Destino del SQL:** QA `lbabocnkvdxjuddbaarn` — **exclusivo**

> No se ha ejecutado nada contra QA. No se ha ejecutado nada contra Production. No se ha
> desplegado nada. El único SQL nuevo se validó en dos clústeres PostgreSQL 17.11 desechables,
> locales, creados y destruidos en este gate (§5).

---

## 1. Respuesta a la primera pregunta: ¿`user_preferences` es parte del P0 V2 ya autorizado?

**Sí, y en un sentido preciso que conviene no inflar:** `user_preferences` forma parte del P0
autorizado **como la superficie de preferencias que el propio P0 usa** (§6), y su definición
canónica existe completa en el repositorio (migraciones de identidad, RLS y grants). Lo que el P0
**no** hace es crearla: la presupone.

| evidencia | archivo:líneas | qué dice |
|---|---|---|
| §6 dentro del P0 | `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql:20` y `:767-866` (`ba9ed1e0…`) | «6. Preferencias in-app sobre `public.user_preferences`» — es una sección del paquete P0 autorizado |
| el reconciliador ya la trata como dependencia | `V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql:841-963` (`c71cf466…`) | §6 envuelto en `do $prefs$`: si falta la tabla **no** crea las funciones y avisa `BLOCKED_NO_SUBSTRATE` |
| el verificador la exige para cerrar | `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql:607-631` (`9ebc20b7…`) | `9_PREFERENCES`: tabla + 2 funciones + grant + rechazo de push ⇒ 4 filas `FAIL` mientras falte |
| el frontend V1 ya la usa así | `src/services/supabaseProfileService.js:274-290` | lee `.select('preferences')` y hace `upsert(..., { onConflict: 'user_id' })` sobre `user_preferences` |

**Consecuencia para la decisión:** al ser canónica y estar respaldada por fuente, se prepara el SQL
(no hay `OWNER_DECISION_REQUIRED` sobre «si existe la tabla»). Lo que sí queda como decisión es su
promoción a Production, por una divergencia encontrada en este gate (§6).

**Lo que NO se afirma:** que crear esta tabla sea imprescindible para que las notificaciones
funcionen. No lo es. Es imprescindible para que `9_PREFERENCES` deje de emitir `FAIL` y para que la
superficie de preferencias del P0 exista. Las notificaciones en sí (§1-§5, §7-§8 del P0) no
dependen de ella.

---

## 2. Evidencia canónica

Toda la estructura se toma de fuentes del repositorio. **Nada se infiere de Production.** (§6
explica por qué eso importa aquí más que en otros gates.)

| fuente | líneas | SHA-256 |
|---|---|---|
| `supabase/migrations/202608270001_identity_profiles.sql` (176 líneas) | tabla `41-47` · trigger `153-156` | `9540ebafe5f6fe38825086bd59384aacf290608c53639ae7faa015136ec63ecc` |
| `supabase/migrations/202608270004_rls_storage_realtime.sql` (546 líneas) | RLS `126` · policy `188-192` | `5e46b6861d165b66aaedf021024594edfebd7869459a08de59542d258ac33be8` |
| `supabase/migrations/202608270035_explicit_table_grants.sql` (173 líneas) | grants `166-167` | `9f6ce06e8654c4e44955f7eae617b9fab938dc676070dd3fdef991c35734a23c` |
| `documentacion_md/07-firebase-supabase-db/SQL_SUPABASE_CONSOLIDADO_ORDENADO_2026.sql` (4517 líneas) | `51-57` · `163-166` · `807` · `869-873` · `4510-4511` | `b2ea10be07e08659969a832f1404a9c21d96676a04342adbd984e056afa86ba2` |

Las tres migraciones y el consolidado **coinciden entre sí** en columnas, tipos, PK, FK, `ON DELETE`,
RLS, expresión de la policy y grants. El consolidado es espejo literal de las migraciones en este
objeto; no hay dos versiones canónicas enfrentadas.

---

## 3. Estructura exacta determinada

### 3.1 Tabla

```sql
create table public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  locale text not null default 'es',
  timezone text not null default 'America/Santiago',
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
```

| elemento | valor | fuente |
|---|---|---|
| columnas | `user_id uuid` · `locale text` · `timezone text` · `preferences jsonb` · `updated_at timestamptz` | `…0001:41-47` |
| nulabilidad | las 5 `not null` | `…0001:41-47` |
| defaults | `'es'` · `'America/Santiago'` · `'{}'::jsonb` · `now()` | `…0001:41-47` |
| PK | `(user_id)` — nombre real `user_preferences_pkey` (PostgreSQL lo deriva) | `…0001:42` |
| FK | `user_id → public.profiles(id)` · **`ON DELETE CASCADE`** — nombre real `user_preferences_user_id_fkey` | `…0001:42` |
| otras constraints | **ninguna** (sin `CHECK`, sin `UNIQUE` adicional) | `…0001:41-47` |
| trigger | `user_preferences_set_updated_at` `BEFORE UPDATE … EXECUTE FUNCTION public.set_updated_at()` | `…0001:153-156` |

`ON DELETE CASCADE` no es una elección de este gate: es lo que dicen el canónico y la convención
del esquema (columna de propiedad ⇒ `CASCADE`). No hay ambigüedad que dirimir aquí.

### 3.2 Seguridad

| control | canónico | fuente |
|---|---|---|
| RLS | `enable row level security` (sin `FORCE`) | `…0004:126` |
| policy | `user_preferences_owner` · `FOR ALL TO authenticated` · `USING (user_id = auth.uid())` · `WITH CHECK (user_id = auth.uid())` | `…0004:188-192` |
| grants | `revoke all … from anon, authenticated` + `grant select, insert, update, delete … to authenticated` | `…0035:166-167` |
| anon | **nada** | `…0035:166` |
| escritura de cliente | permitida a `authenticated` **sólo sobre filas propias** (la acota la policy) | `…0004:188-192` |

**No se añade** `FORCE ROW LEVEL SECURITY`: el canónico no lo usa, y las funciones de §6 del
reconciliador son `SECURITY DEFINER` sobre filas propias. **No se revoca de `PUBLIC`**: el canónico
no lo hace y PostgreSQL no concede privilegios de tabla a `PUBLIC` por defecto; añadirlo sería
inventar un control que la fuente no pide.

---

## 4. El SQL preparado

**Archivo:** `V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1.sql`
**288 líneas · 14 268 bytes · 1 sentencia de nivel superior**
`ARTIFACT_ID = V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1_7D3B46E1`

### 4.1 Por qué una sola sentencia y sin `begin;`/`commit;`

Todo el trabajo vive en un bloque `do $up_substrate$ … $up_substrate$;`. El SQL Editor de Supabase
no garantiza sesión compartida entre sentencias (lección de `_diag_r3`), así que la atomicidad y las
guardas **no pueden depender del orden de varias sentencias**. Un solo bloque = una sola
transacción: si una guarda falla, la excepción revierte el bloque completo y no queda nada creado.

Consecuencia práctica: no se usa `create table if not exists`. Sería una guarda falsa: «si existe,
seguir» deja la tabla en una forma que nadie verificó. Aquí, «si existe» ⇒ **abortar**.

### 4.2 Guardas (todas `READ_ONLY` hasta el primer `CREATE`)

| # | guarda | si falla |
|---|---|---|
| G1 | `public.profiles` existe como tabla | `ABORT`: no es el sustrato V2 |
| G2 | `public.notifications` **no** existe | `ABORT`: destino equivocado o fuera de orden |
| G3 | `public.user_preferences` **no** existe | `ABORT`: no se modifica ni se «completa»; muestra la forma existente |
| G4 | roles `anon` y `authenticated` existen | `ABORT`: sin ellos no hay seguridad canónica |
| G5 | `auth.uid()` existe | `ABORT`: la policy no se podría definir |

**G2 es la guarda de destino.** Es un discriminador de **estado**, no de project ref: QA tiene
`notifications` ABSENT y Production PRESENT (hecho medido en `QUERY A`). Pegar este archivo en
Production aborta en G2 antes de crear nada. No hay detección de project ref en SQL y no se finge
que la haya; la verificación fina sigue siendo leer el resultado.

G2 también protege el **orden**: después de B (reconciliador), `notifications` existe, así que este
archivo ya no se puede ejecutar. Es lo correcto.

### 4.3 Qué hace, en orden

1. Tabla canónica (definición de §3.1, carácter por carácter).
2. `alter table … enable row level security`.
3. `create policy user_preferences_owner …` (definición de §3.2).
4. `revoke all … from anon, authenticated` + `grant select, insert, update, delete … to authenticated`.
5. Trigger `user_preferences_set_updated_at` **sólo si** `public.set_updated_at()` ya existe. No lo crea.
6. Post-estado emitido como `NOTICE`: columnas, RLS, policy, ACL real leída de `pg_class.relacl` con
   `aclexplode`, y si el trigger entró o se omitió.

No incluye `drop policy if exists`: G3 garantiza tabla nueva, así que un `drop` sólo podría ocultar
un estado que la guarda ya prohíbe.

### 4.4 Lo que no hace

- no crea `public.notifications`, ni productores, ni funciones de preferencias;
- no crea `public.set_updated_at()` (si falta, el trigger se omite y lo dice);
- no toca ninguna otra tabla, policy, función ni rol;
- no lee ni copia datos de Production; no escribe ninguna fila;
- no rellena filas para los `profiles` ya existentes — **no hace falta**:
  `notification_preferences_get()` devuelve defaults con `revision = '0'` cuando no hay fila, y
  `notification_preferences_update()` inserta con `on conflict (user_id)`.

---

## 5. Validación local (desechable, no QA, no Production)

Dos clústeres PostgreSQL **17.11** locales y desechables (`initdb`, puertos 55437/55438), con
fixtures que imitan el estado de QA (`profiles` + PK, `auth.uid()`, roles `anon`/`authenticated`,
`public.set_updated_at()`). Detenidos y borrados al terminar. **No se ejecutó nada contra QA ni
contra Production.**

| # | escenario | resultado observado |
|---|---|---|
| 1 | QA canónico | exit 0. Tabla con 5 columnas/tipos/defaults exactos, PK `user_preferences_pkey`, FK `…_user_id_fkey REFERENCES profiles(id) ON DELETE CASCADE`, `relrowsecurity=t`, `relforcerowsecurity=f`, 1 policy `user_preferences_owner ALL {authenticated}`, ACL `authenticated {DELETE,INSERT,SELECT,UPDATE}`, trigger creado |
| 2 | reejecución sobre la misma BD | `ABORT[UP_SUBSTRATE]: ya existe public.user_preferences (relkind=r, user_id uuid, locale text, …)` · postestado intacto (5 columnas, 1 policy) |
| 3 | destino tipo Production (`notifications` presente) | `ABORT[UP_SUBSTRATE]: ya existe public.notifications (relkind=r)…` · `user_preferences` sigue ABSENT |
| 4 | sin `public.set_updated_at()` | exit 0 · tabla, RLS, policy y grants creados · `trigger: OMITIDO` · 0 triggers |
| 5 | sin roles `anon`/`authenticated` | `ABORT[UP_SUBSTRATE]: faltan roles: anon, authenticated…` · nada creado |
| 6 | sin `auth.uid()` | `ABORT[UP_SUBSTRATE]: auth.uid() no existe…` · nada creado |
| 7 | conteo de sentencias de nivel superior | **1** (parser propio ignorando comentarios y cuerpos `$tag$`) |

**Salida esperada (caso real QA, con `set_updated_at` presente):**

```
NOTICE:  UP_SUBSTRATE · tabla    : public.user_preferences · 5 columnas canónicas
NOTICE:  UP_SUBSTRATE · rls      : ENABLED
NOTICE:  UP_SUBSTRATE · policy   : user_preferences_owner · ALL / authenticated / user_id = auth.uid() · policies en la tabla = 1
NOTICE:  UP_SUBSTRATE · grants   : authenticated {DELETE,INSERT,SELECT,UPDATE}
NOTICE:  UP_SUBSTRATE · trigger  : user_preferences_set_updated_at · public.set_updated_at() ya existía
```

Si `set_updated_at` no existe en QA, la línea del trigger dirá `OMITIDO`. Eso **no** bloquea nada de
notificaciones.

---

## 6. Divergencia encontrada: en Production, ese nombre ya es otra tabla

Este gate no toca Production. Pero al auditar fuentes apareció un hecho que condiciona la promoción
y que no estaba registrado. Se reporta aquí; **no** se corrige.

**Fuente:** `R2_2_PRODUCTION_POSTSTATE.json` — captura de catálogo `READ_ONLY`
(`read_only=on`, `repeatable read`, `captured_at 2026-10-23T12:40:50Z`,
`project_ref uvggszuvxdrdbaaedqyr`), 1 174 217 bytes,
SHA-256 `a5326c6051c7d872b3c9c54d95bb1185ff17f70291cc19fcde61262319cff745`,
entrada `prestate_inventory.tables[17]`.

| | canónico del repo (lo que este gate crea en QA) | Production (capturado 2026-10-23) |
|---|---|---|
| columnas | `user_id`, `locale`, `timezone`, `preferences` jsonb, `updated_at` | `user_id`, `theme`, `language`, `hidden_from_discovery`, `show_online_status`, `allow_private_requests`, `created_at`, `updated_at` |
| ¿`preferences`? | **sí** (`jsonb not null default '{}'`) | **no existe** |
| FK | `public.profiles(id)` `ON DELETE CASCADE` | **`auth.users(id)`** `ON DELETE CASCADE` |
| constraints extra | ninguna | `user_preferences_theme_check` (`theme in ('dark','light','system')`) |
| PK | `user_id` | `user_id` |
| RLS | habilitada | habilitada (`force_rls=false`) |
| policy | `user_preferences_owner` | `user_preferences_own_all` |
| ACL de tabla | `authenticated` = `S,I,U,D` · `anon` nada | `anon`, `authenticated`, `service_role` = **`arwdDxtm`** (ACL completa, incluido `TRUNCATE`) |

**Es otra tabla con el mismo nombre.** No es una variante: no comparte columnas clave, ni destino de
FK, ni ACL.

### 6.1 Lo que se sigue de esto

1. **Confirmada la regla del gate:** inferir la estructura desde Production habría producido una
   tabla sin `preferences` y con FK a `auth.users`, y las funciones de §6 habrían quedado rotas.
   La fuente canónica del repo es la correcta para QA.
2. **Promoción bloqueada por colisión de nombre** — `OWNER_DECISION_REQUIRED`. La tabla canónica no
   se puede «promover» a Production: el nombre está ocupado por otra tabla. Exige un plan explícito
   (renombrar, migrar con crosswalk, o adoptar). No es de este gate y no se propone aquí.
3. **Consecuencia probable del accidente, no verificada:** el paquete que llegó a `COMMIT` en
   Production crea las dos funciones de preferencias **sin condición** (`ba9ed1e0…:771-866`), y
   ambas referencian `up.preferences` (`:784`, `:848-857`), columna que Production no tiene.
   En PL/pgSQL el cuerpo no resuelve columnas al crear, así que las funciones pudieron crearse y
   fallar **en ejecución** con `column up.preferences does not exist`. Estado:
   `EVIDENCE_BASED · NOT_RECHECKED`. No se ha verificado contra Production y este gate no lo hace.
4. **Ya hay un artefacto preparado para medirlo:** `QUERY B`
   (`V2_NOTIFICATIONS_PRODUCTION_PREFLIGHT_QUERY_B_R1.sql:78-79`) enumera
   `notification_preferences_get` y `notification_preferences_update` entre las 13 canónicas. Su
   resultado —junto con PR-2 del manifiesto— dirá si §6 se aplicó en Production. No se creó ningún
   artefacto nuevo para Production en este gate.
5. **Divergencia QA/Production declarada:** tras este gate, QA tendrá una `user_preferences`
   canónica que Production no tiene (ni en forma ni en dueño de FK). Debe registrarse al promover.
   El manifiesto `V2_PRODUCTION_PROMOTION_MANIFEST_R1.md` **no se ha modificado** en este gate: los
   entregables son los dos de §8 y el registro corresponde al siguiente.

**Observación sobre el verificador (no se cambia):** R6 `9_PREFERENCES` comprueba presencia, grant y
el texto `PREFERENCE_KEY_NOT_SUPPORTED_IN_P0`. En Production esas filas podrían dar `PASS` con las
funciones rotas, porque R6 no verifica que `user_preferences.preferences` exista. Queda anotado como
límite conocido del verificador; **no** se modifica `9ebc20b7…` en este gate.

---

## 7. Orden de ejecución recomendado

```
A.  V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1.sql   (este gate; crea la tabla)
        ↓
B.  V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql    (c71cf466…; crea notifications + §6)
        ↓
C.  V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql  (9ebc20b7…; verifica)
```

**Por qué A antes de B, y no al revés:** §6 del reconciliador decide **en tiempo de ejecución** si
crea las dos funciones de preferencias mirando si la tabla existe. Si B corre antes que A, §6 sale
`BLOCKED_NO_SUBSTRATE`, las funciones no se crean y `9_PREFERENCES` queda en `FAIL` hasta que alguien
vuelva a ejecutar B. Ese segundo run de B sería otra mutación evitable.

**Por qué no integrarlo dentro de R1:**

1. `c71cf466…` está **aceptado y registrado** (PREPARED, con hash y manifiesto). Editarlo invalidaría
   su SHA y la trazabilidad de PR-1…PR-5 sin necesidad.
2. Son **capas distintas**: `user_preferences` es esquema de identidad canónico (migraciones 0001 /
   0004 / 0035), no un objeto del P0 de notificaciones. Mezclarlas haría que el paquete de
   notificaciones creara sustrato de identidad.
3. §6 ya degrada de forma segura y **honesta** cuando falta la tabla. No hay bug que justifique
   tocar R1.
4. Un archivo independiente se puede auditar, autorizar y ejecutar una sola vez, con su propio
   registro. Si el owner prefiriera un único run, la vía correcta sería **un artefacto nuevo con hash
   nuevo**, no una edición en sitio. **No se modifica el reconciliador.**

**Qué se espera de R6 después de A + B** (predicción del preflight, a confirmar por R6):

| momento | `9_PREFERENCES` | `99_OVERALL failures` |
|---|---|---|
| hoy (ni A ni B) | 4 `FAIL` | 4 |
| sólo A | 1 `PASS` + 3 `FAIL` | 3 |
| A + B | 4 `PASS` | **0** |

El `0` supone que el resto del sustrato QA sigue como lo midió `QUERY A`. No se declara aquí:
lo declara R6 cuando se ejecute.

**Verificación del sustrato sin R6:** `V2_NOTIFICATIONS_QA_PREFLIGHT_QUERY_A_R1.sql`
(`fae78d91…`, `READ_ONLY`) — `2_PRESENCE`, `5_USER_PREFERENCES`, `6_…_KEYS` y `11_VERDICT` deben
pasar a `PRESENT`/`READY`.

---

## 8. Entregables

| archivo | líneas | bytes | SHA-256 | estado |
|---|---|---|---|---|
| `V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1.sql` | 288 | 14 268 | `9a0d851117520ff4fccab831bb14143175aefbeeb1110f88cf3becc2a62432a1` | `PREPARED · NOT_EXECUTED` · 1 sentencia |
| `V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1.md` | este archivo | — | — | `PREPARED` |

**Artefactos congelados — no modificados** (hashes re-verificados al cerrar este gate):

| archivo | SHA-256 | verificación |
|---|---|---|
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql` | `ba9ed1e0355560b13edea55ed51871fea446c52a6c5ebb87cf4193da6dcb1ea3` | intacto |
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql` | `9ebc20b7b3e96401b8a654dacc463cda30672965575edc0ba1867e6624b6521c` | intacto |
| `V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql` | `c71cf466562a303777418c3c3cf17be14890451837a9be73e876fff8e5814781` | intacto |

Tampoco se modificaron `V2_NOTIFICATIONS_QA_PREFLIGHT_QUERY_A_R1.sql` (`fae78d91…`),
`V2_NOTIFICATIONS_PRODUCTION_PREFLIGHT_QUERY_B_R1.sql` (`075d1e70…`), el manifiesto de promoción ni
el informe de reconciliación.

---

## 9. Decisiones abiertas

| id | decisión | clasificación | quién |
|---|---|---|---|
| OD-UP-1 | colisión de nombre con Production: `user_preferences` ya existe allí con otra forma, otra FK y otra ACL. ¿renombrar, migrar con crosswalk o adoptar? | `OWNER_DECISION_REQUIRED` | owner |
| OD-UP-2 | nombre de policy: canónico `user_preferences_owner` (repo) vs `user_preferences_own_all` (Production). Cuál se estandariza al promover | `OWNER_DECISION_REQUIRED` (sólo afecta a promoción; en QA se aplica el canónico) | owner |
| OD-UP-3 | ¿la UI de ajustes de V2 necesitará `theme` / `language` / `show_online_status` en QA? Fuera del sustrato de notificaciones; añadirlas sería otra decisión y otra migración | `DEFERRED_OUT_OF_SCOPE` | owner / frontend |
| OD-UP-4 | ¿rellenar filas de `user_preferences` para los `profiles` existentes en QA? | `NOT_REQUIRED` — las funciones tratan la ausencia (revision `'0'`, upsert en la primera escritura) | — |
| OD-UP-5 | consecuencia del accidente en Production (§6.1-3): funciones de preferencias probablemente rotas en ejecución | `EVIDENCE_BASED · NOT_RECHECKED` · medible con `QUERY B` | owner |

---

## 10. Registro del artefacto

```
ARTIFACT_ID   V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1_7D3B46E1
FILE          V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1.sql
SIZE          14268 bytes · 288 líneas
SHA-256       9a0d851117520ff4fccab831bb14143175aefbeeb1110f88cf3becc2a62432a1
STATEMENTS    1  (`do $up_substrate$ … $up_substrate$;`)
DESTINATION   QA lbabocnkvdxjuddbaarn  ·  NO PRODUCTION
GUARDS        G1 profiles · G2 notifications ausente · G3 user_preferences ausente ·
              G4 roles · G5 auth.uid()
CREATES       public.user_preferences · RLS · policy user_preferences_owner · grants ·
              trigger si public.set_updated_at() existe
TOUCHES       nada más
VALIDATION    PG 17.11 desechable ×2 · 6 escenarios · clústeres destruidos
EXECUTED      NO
```

---

**Veredicto:** `V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_READY`
