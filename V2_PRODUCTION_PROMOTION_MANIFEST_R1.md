# V2 · Promotion Manifest · R1

**Estado del archivo:** **CREADO** en este gate. No existía en el repositorio con anterioridad
(`V2_PRODUCTION_PROMOTION_MANIFEST_R1` no aparecía en ningún formato). No se ha «actualizado» un
documento previo: no había ninguno.

**Fecha:** 2026-10-28
**Gate de origen:** `V2_NOTIFICATIONS_QA_RECONCILIATION_AFTER_PROD_ACCIDENT_R1`
**Actualizado:** 2026-10-28 en `V2_NOTIFICATIONS_USER_PREFERENCES_QA_FINAL_AUDIT_R1` — PR-6, PR-7, PM-5 y el registro de `user_preferences` (§4.1, §5, §6)
**Actualizado:** 2026-10-28 en `V2_NOTIFICATIONS_QA_CERTIFICATION_CLOSEOUT_R1` — **`QA_CERTIFIED`** con R6 `failures = 0`, los 7 `BLOCKED` legítimos de `8_PRODUCERS`, el **alcance exacto** del certificado y el estado de QA reescrito (§5.1, §6). `PR-6` y `PR-7` siguen **abiertos**. Production **no** ha sido tocada.
**Actualizado:** 2026-10-28 en `V2_NOTIFICATIONS_PRODUCTION_READONLY_EXECUTION_PACKET_R1` — **QUERY B pasa a `R1.1` (`c6d467c5…`, antes `075d1e70…`)**: se corrige un defecto real de comparación de firma que reportaba `SIGNATURE_DIFFERS` por los *nombres* de parámetro y no por los tipos (§6, PM-7). Paquete de ejecución `READ_ONLY` para Production preparado, **no ejecutado**. Production **no** ha sido tocada.
**Actualizado:** 2026-10-28 en `V2_NOTIFICATIONS_PRODUCTION_RECONCILIATION_AFTER_READONLY_R1` — **el owner ejecutó P1 + P2 R1.1 + P3 R6 en Production `uvggszuvxdrdbaaedqyr`**. Se registra: `13 / 13` funciones con `SIGNATURE_MATCH`; R6 `failures = 0`; **2** `BLOCKED` legítimos; colisión de `user_preferences` **confirmada** y **rotura de preferencias confirmada**; `QA_CERTIFIED` **≠** Production fully certified. Estado combinado: **`PRODUCTION_NOTIFICATIONS_CORE_R6_PASS_WITH_CONFIRMED_PREFERENCES_RUNTIME_BREAKAGE`** (§5.2). **No hay promoción.** El `11 / 13` histórico queda **`SUPERSEDED`** (§4). Informe: `V2_NOTIFICATIONS_PRODUCTION_RECONCILIATION_AFTER_READONLY_R1.md`.
**Actualizado:** 2026-10-28 en `V2_NOTIFICATIONS_PRODUCTION_FINAL_PREFLIGHT_BEFORE_DIFFERENTIAL_FIX_R1` — preflight `READ_ONLY` **preparado y validado, no ejecutado** (`…_FINAL_PREFLIGHT_R1.sql`, `3159194c…`). **D2 cerrado** (`V1_SUPABASE_WRITE_PATH_INACTIVE`, medido en el bundle desplegado) y **D4 cerrado** (`read` y `notification_type` sin riesgo `23502`); D1, D3 y D5 cerrados **como instrumento**, pendientes de una única ejecución. **Hallazgo nuevo `B-04`** (P0 §7 deja a `authenticated` sin `UPDATE`/`DELETE`, lo que rompe marcar-leído y borrar de V1). **PM-8/9/10 cerradas** por `D-31`, `D-32` y `D-30`; se abre **PM-11** (§5.2, §6, §8). Production **no** ha sido tocada.
**Actualizado:** 2026-10-28 en `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1` — **el owner ejecutó el preflight y sus resultados se aceptan como canónicos**: D1 `7/7 TRIGGERS ENABLED`, D3 `EMITTER_BODY_CANONICAL_MATCH` (CRLF, sin overloads), D4 con `read` y `notification_type` presentes **y** las 12 columnas P0 + índice `notifications_dedupe_uidx` presentes, D5 ambas tablas `0 filas`, D31 conflicto **CONFIRMADO**. Por tanto **`B-05 = CLOSED / FALSE_POSITIVE_FROM_STALE_INVENTORY`** (era mi error: la captura `R2_3` era anterior a P0) y **`PM-12 = CLOSED / NOT_REQUIRED`**: *no* se añade ninguna columna a `notifications` ni se recrea el índice. Se preparan **tres artefactos no ejecutados** (packet `bf3b19f8…`, verificador `8f48a463…`, rollback `95057193…`) y el informe del gate; todo validado en clúster desechable PG 17.11 (§5.2.2). `PM-11` pasa a **`PACKET_DESIGN_APPROVED_ONLY`** (no es autorización de ejecución); `B-04` queda **`DEFERRED_LEGACY_DIRECT_CLIENT_PATH / NOT_REQUIRED_FOR_CURRENT_V2_FIX`**. Production **no** ha sido tocada.
**Proyecto de producción:** `uvggszuvxdrdbaaedqyr`

---

## 0. Regla que gobierna este manifiesto

> **`exists_in_production` ≠ `promoted`.**
>
> Un objeto presente en Production porque un script llegó ahí por error **no** está promovido.
> Está *materializado sin autorización*. Sólo cuenta como promoción cuando existe (a) una decisión
> del owner, (b) un paquete con destino declarado, (c) un verificador `READ_ONLY` ejecutado sobre
> el destino correcto con `failures = 0`, y (d) el registro de esa ejecución. Ninguna de las cuatro
> se cumple **hoy en Production** para notificaciones: (c) y (d) sí se cumplen ya **en QA**
> (§5.1), y eso certifica el candidato, no la promoción.

---

## 1. Incidente registrado

| campo | valor |
|---|---|
| objeto/sustrato afectado | `public.notifications` (normalización P0) |
| paquete ejecutado | `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql` |
| SHA-256 del paquete | `ba9ed1e0355560b13edea55ed51871fea446c52a6c5ebb87cf4193da6dcb1ea3` |
| destino declarado en su cabecera | **QA** `lbabocnkvdxjuddbaarn` |
| destino real de ejecución | **Production** `uvggszuvxdrdbaaedqyr` |
| naturaleza | ejecución accidental · destino erróneo · SQL correcto |
| resultado en Production | `COMMIT` — normalización materialmente aplicada |
| resultado en QA | no se ejecutó · `public.notifications` ABSENT |
| estado asignado a Production | `PRODUCTION_ACCIDENTALLY_MUTATED / RECONCILIATION_REQUIRED` |
| estado asignado a QA | `NOT_NORMALIZED / SUBSTRATE_ABSENT` |
| rollback ejecutado | **NO** (prohibido en el gate) |
| `QA_CERTIFIED` | **NO** se declara |
| veredicto de promoción | `NOT_PROMOTED` |

**No se ha revertido Production.** La decisión de revertir, reconciliar o asumir lo que hay es del
owner y no se toma en este manifiesto.

> **Actualización 2026-10-28 — QA ya no está en el estado de §1.** La tabla anterior describe el
> estado *en el momento del accidente* y se conserva como registro histórico. Después, y con
> autorización del owner, se ejecutaron **A** (sustrato `user_preferences`), **B** (reconciliador) y
> **R6** (verificador): R6 terminó con `checks_emitted = 72/72`, `complete = YES · PASS`,
> `failures = 0 · PASS` y `bloqueos fuera de productores = 0`. El estado vigente de QA es
> **`QA_CERTIFIED`** y está en **§5.1**. Production sigue
> `PRODUCTION_ACCIDENTALLY_MUTATED / RECONCILIATION_REQUIRED` y **`NOT_PROMOTED`**: un certificado
> de QA **no** promueve nada.

---

## 2. Inventario de Production (según recon `READ_ONLY` del owner)

El recon es **agregado**. Se registra tal cual, y se distingue lo que demuestra de lo que no.

| objeto | recon | lectura |
|---|---|---|
| `public.notifications` | PRESENT | existe |
| columnas | **20** | el canónico define **18** ⇒ 2 extra: **`read`** y **`notification_type`** — compatibilidad legacy, **identificadas** |
| funciones de notificaciones | **11** *(recon agregado, histórico)* → **13 / 13 medidas** el 2026-10-28 | el canónico declara **13**. El recon de 11 estaba **mal contado**, no faltaban objetos: `QUERY B R1.1` midió **13 / 13 PRESENT · SIGNATURE_MATCH**. El `11 / 13` queda **`SUPERSEDED_BY_DIRECT_MEASUREMENT`** (PR-2, §4) |
| triggers | **7** | coincide con el máximo canónico (2 + 5 productores). R6 los comprobó uno a uno en Production y dieron `PASS` — comprueba **existencia**, no `tgenabled` (§5.2) |
| policies relacionadas | **2** | 1 sobre `notifications` (`notifications_owner_select`) + 1 sobre **`user_preferences`** (`user_preferences_own_all`) ⇒ **ninguna extra sobre `notifications`** |
| `public.user_preferences` | PRESENT · **no es la tabla canónica** | 8 columnas legacy, sin `preferences`, FK a `auth.users`, ACL completa para `anon`/`authenticated`/`service_role` ⇒ **`PRODUCTION_USER_PREFERENCES_NAME_COLLISION_CONFIRMED`** por P1 (`c5950b6e…`, 2026-10-28). Detalle en §4.1 |
| realtime | presente | coincide con el canónico |
| normalización | materialmente aplicada | `body`/`event`/`entity_*` como generadas |

---

## 3. Qué coincide con el canónico

`V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_QA_R1.sql` era el paquete que llegó a `COMMIT`, así
que por construcción Production contiene lo que el canónico define. El recon lo corrobora en
agregado para: la tabla, la normalización (generadas), los triggers (7), el realtime y las
funciones de emisión y lectura, entre otras.

**Pero «coincide en agregado» no es «verificado objeto a objeto».** Este manifiesto **no** registra
una promoción verificada de notificaciones. Registra que el sustrato está ahí y que su forma exacta
está pendiente de enumeración.

> **Actualización 2026-10-28:** la enumeración **ya no está pendiente**. `QUERY B R1.1`
> (`c6d467c5…`) midió las 13 funciones una a una —**13 / 13 `SIGNATURE_MATCH`**— y R6
> (`9ebc20b7…`) recorrió el sustrato en Production con `failures = 0`. Lo que sigue sin medirse no
> son objetos, son **propiedades**: si los triggers están habilitados (`tgenabled`), si la tabla
> acepta un `INSERT` (nulabilidad de las columnas extra) y si los cuerpos coinciden byte a byte con
> los certificados (§5.2).

---

## 4. Reconciliación pendiente en Production

Estos puntos **no** se resuelven por suposición. Cada uno queda abierto con su acción.

| # | discrepancia | canónico | Production | estado | acción |
|---|---|---|---|---|---|
| PR-1 | columnas extra | 18 | 20 | `LEGACY_COMPAT_COLUMNS_IDENTIFIED` | son **`read`** y **`notification_type`** (identificadas por el recon del owner). Decidir si se conservan como compatibilidad o se retiran; **no** se copian a QA en ningún caso. |
| PR-2 | ~~funciones no contabilizadas~~ **CERRADA** | 13 | **13 / 13** | **`CLOSED_BY_DIRECT_MEASUREMENT`** · el recon de **`11 / 13`** queda **`SUPERSEDED`** (no borrado) | medido por `QUERY B R1.1` (`c6d467c5…`) el 2026-10-28: **13 `PRESENT · SIGNATURE_MATCH`**, 0 `ABSENT`, 0 `SIGNATURE_DIFFERS`, 0 `NOT_IN_CANONICAL`, 0 `OVERLOAD`. No faltaba ningún objeto: el conteo agregado era defectuoso |
| PR-3 | policy «extra» | 1 | 2 | `NOT_A_DIVERGENCE` | la segunda es **`user_preferences.user_preferences_own_all`**: pertenece a `user_preferences`, no a `notifications`. No hay policy extra sobre `notifications`. |
| PR-4 | datos existentes | — | desconocido | `NOT_INSPECTED` | el paquete exigía 0 filas en QA; en Production no se ha mirado. Si hay filas reales, el rollback ya no es trivial. **Medición D5 pendiente** (§5.2): `count(*)` en `user_preferences` y `notifications`, `READ_ONLY` |
| PR-5 | sustrato vivo | — | **verificado** | **`LIVE_VERIFIED`** (2026-10-28) | R6 `9ebc20b7…` corrido en Production por el owner: `failures = 0`, `complete YES/PASS`, `bloqueos fuera de productores = 0`. **Pero** verificado ≠ certificado: R6 no mira la columna `preferences` ni `tgenabled` (§5.2) |
| PR-6 | `public.user_preferences` | canónico V2: 5 columnas, FK→`public.profiles`, policy `user_preferences_owner` | **otra tabla**: 8 columnas legacy (`theme`, `language`, `hidden_from_discovery`, `show_online_status`, `allow_private_requests`, `created_at`, `updated_at`), **sin `preferences`**, FK→**`auth.users`**, ACL `arwdDxtm` para `anon`/`authenticated`/`service_role`, policy `user_preferences_own_all` | **`PRODUCTION_USER_PREFERENCES_NAME_COLLISION_CONFIRMED`** · sustrato QA: `PRODUCTION_CANDIDATE_LOGIC / PRODUCTION_COLLISION_BLOCKED` · tabla existente: `LEGACY_OR_DIFFERENT_SCHEMA / RECONCILIATION_REQUIRED` | **no** copiar QA→Production · **no** reemplazar · **no** alterar Production · **no** asumir compatibilidad por nombre · **no** considerarlo promovido. Detalle en §4.1 |
| PR-7 | funciones de preferencias del accidente | §6 canónico: leen y escriben `up.preferences` | **`preferences` ABSENT** medido; **2** funciones la referencian (P1); por lectura de fuente canónica son **3**, porque `notification_emit` también la lee (`ba9ed1e0…:373-382`) | **`PRODUCTION_PREFERENCES_RUNTIME_BREAKAGE_CONFIRMED`** (2026-10-28) | **no** corregir · **no** ejecutar las funciones · **no** mutar Production. Diseño del fix en `V2_NOTIFICATIONS_PRODUCTION_RECONCILIATION_AFTER_READONLY_R1.md` (§§4-11). El censo de P1 cuenta 2 porque busca las funciones de preferencias; no contradice las 3 |

**PR-5 y PR-2 ya están cerrados, la segunda por medición directa.** El owner ejecutó el paquete
`READ_ONLY` completo en Production el 2026-10-28 y el resultado está en §5.2.

**Enumeración: ejecutada y cerrada.** `QUERY B R1.1` (`c6d467c5…`) comparó las **13** funciones
canónicas en Production —nombre, firma de tipos, `SECURITY DEFINER/INVOKER` y `md5(prosrc)`— y
devolvió **13 / 13 `PRESENT · SIGNATURE_MATCH`**. La versión anterior del mismo query (`075d1e70…`)
está **superada**: comparaba los nombres de parámetro como parte de la firma y producía
`SIGNATURE_DIFFERS` falsos. No se usa. El recon agregado de `11` funciones no se corrige ni se
borra: se marca `SUPERSEDED` y se conserva como historia.

Las diferencias de columnas y de policy **quedan cerradas** como identificadas (PR-1, PR-3).

### 4.1 `PRODUCTION_USER_PREFERENCES_NAME_COLLISION` (PR-6)

Production tiene `public.user_preferences`, pero **no es equivalente al sustrato canónico V2 de QA**.

| | sustrato canónico (QA) | Production (captura de catálogo `READ_ONLY`, 2026-10-23T12:40:50Z) |
|---|---|---|
| columnas | `user_id`, `locale`, `timezone`, `preferences` jsonb, `updated_at` | `user_id`, `theme`, `language`, `hidden_from_discovery`, `show_online_status`, `allow_private_requests`, `created_at`, `updated_at` |
| `preferences` | sí | **no existe** |
| FK | `public.profiles(id)` `ON DELETE CASCADE` | **`auth.users(id)`** `ON DELETE CASCADE` |
| constraints extra | ninguna | `CHECK (theme in ('dark','light','system'))` |
| policy | `user_preferences_owner` | `user_preferences_own_all` |
| ACL de tabla | `authenticated` = `S,I,U,D` · `anon` nada | `anon`, `authenticated`, `service_role` = **`arwdDxtm`** |

Clasificación registrada:

- **sustrato canónico de QA:** `PRODUCTION_CANDIDATE_LOGIC / PRODUCTION_COLLISION_BLOCKED`
- **tabla existente en Production:** `LEGACY_OR_DIFFERENT_SCHEMA / RECONCILIATION_REQUIRED`

> **Confirmado por medición el 2026-10-28 (P1 `c5950b6e…`).** La forma de la tabla, la ausencia de
> `preferences` y la referencia de las dos funciones de preferencias ya no son «según la captura»:
> las midió el owner en Production. `preferences_present = NO`,
> `funciones_que_referencian_preferences = 2`, `runtime_breakage_expected = YES`.
> Estado: **`PRODUCTION_USER_PREFERENCES_NAME_COLLISION_CONFIRMED`**. Por lectura del cuerpo canónico
> del emisor, la cifra real de funciones afectadas es **3** (§4.2).

Reglas que se siguen de esto y que **no** se relajan:

- **NO** copiar QA → Production;
- **NO** reemplazar la tabla;
- **NO** alterar Production;
- **NO** asumir compatibilidad por nombre;
- **NO** considerar ese objeto correctamente promovido.

Consecuencia operativa: el sustrato `user_preferences` de QA
(`V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1.sql`, `9a0d8511…`) es **lógicamente promovible**
y **materialmente bloqueado** por la colisión. Resolverla exige un plan explícito del owner
(renombrar, migrar con crosswalk, o adoptar) que este manifiesto no propone.

### 4.2 `notification_preferences_get` / `notification_preferences_update` (PR-7)

`PRODUCTION_PREFERENCES_RUNTIME_BREAKAGE_CONFIRMED` — **ya no es potencial** (2026-10-28)

| campo | valor |
|---|---|
| funciones | `notification_preferences_get()` y `notification_preferences_update(p_patch jsonb)` · **y `notification_emit(...)`** |
| origen | §6 del paquete canónico (`ba9ed1e0…:771-866`), que las crea **sin condición alguna**; el emisor en `:373-382` |
| por qué rompen | las tres referencian `up.preferences`; la tabla de Production no tiene esa columna (§4.1) |
| por qué pudieron crearse igual | en PL/pgSQL el cuerpo no resuelve columnas al crear; el fallo llega **en la primera ejecución** (`42703 · column up.preferences does not exist`) |
| estado | **medido por P1** en Production: ambas funciones presentes y ambas referencian la columna ausente. La tercera (emisor) se deduce del cuerpo canónico; se confirma con el `definition_id` que P2 ya devolvió (§5.2) |
| alcance | **no es sólo la UI de preferencias.** Los 5 productores no capturan excepciones: un `emit` fallido **aborta el `INSERT`/`UPDATE` de dominio** que disparó el trigger (mensaje privado, comentario OPIN, reacción, invitación) — **condicionado** a que el trigger esté habilitado y a que el V1 desplegado escriba por Supabase (§5.2, mediciones D1/D2) |
| acción permitida | ninguna sobre Production: **no** corregir, **no** ejecutar las funciones, **no** mutar |
| cómo se mide | **ejecutado**: `V2_NOTIFICATIONS_PRODUCTION_USER_PREFERENCES_READONLY_R1.sql` (`c5950b6e…`, `READ_ONLY`, **ejecutado 2026-10-28**) |
| diseño del fix | `V2_NOTIFICATIONS_PRODUCTION_RECONCILIATION_AFTER_READONLY_R1.md` — opciones A/B/C en 9 dimensiones, recomendación A + decisión D-31. **Sin SQL ejecutable** |

**Límite del verificador — que resultó ser el límite del certificado, no una nota al pie:** R6
`9_PREFERENCES` (`9ebc20b7…:607-631`) comprueba presencia, `EXECUTE` y el texto
`PREFERENCE_KEY_NOT_SUPPORTED_IN_P0`, pero **no** que exista la columna `user_preferences.preferences`.
En Production esas filas **dieron `PASS` con las funciones rotas**: ya no es una hipótesis, es el
hecho que obliga al estado combinado de §5.2. No se modifica R6 en este gate.

Segundo límite del mismo verificador: comprueba que los triggers **existen**
(`exists (select 1 from pg_trigger where tgname = … and tgrelid = …)`), **no** que estén habilitados
(`tgenabled`). Un trigger deshabilitado también da `PASS`.

---

## 5. Estado de los dos proyectos — en bloques separados, nunca mezclados

Deliberadamente **separado**: los dos proyectos no comparten estado y no deben confundirse en el
mismo bloque. Este capítulo mantiene la separación aunque ahora tenga dos destinatarios:

| bloque | proyecto | cuándo |
|---|---|---|
| **§5 · tabla inicial** e **§5.1** | **QA** `lbabocnkvdxjuddbaarn` | histórico (pre-A/B) y vigente `QA_CERTIFIED` |
| **§5.2** | **Production** `uvggszuvxdrdbaaedqyr` | medido el 2026-10-28 (P1+P2+P3) |

Ninguna fila de §5.2 procede de QA ni viceversa. Un estado de QA **no** se hereda en Production, y
uno de Production **no** convierte a QA en promocionado.

> **Bloque histórico (pre-A/B).** La tabla de abajo es el estado de QA **antes** de que el owner
> ejecutara A y B. Se conserva sin reescribir. El estado vigente está en **§5.1**. Ninguna fila de
> esta tabla debe citarse como estado actual de QA.

| objeto | QA `lbabocnkvdxjuddbaarn` |
|---|---|
| `public.notifications` | **ABSENT** |
| columnas de notificaciones | 0 |
| funciones de notificaciones | 0 |
| policies | 0 |
| triggers | 0 |
| tablas fuente presentes | `conversations`, `conversation_members`, `private_messages`, `opin_posts`, `profiles` (medido por `QUERY A`) |
| tablas fuente ausentes | `private_requests`, `opin_comments`, `opin_reactions`, `essences`, `photo_reveal_requests` |
| `public.user_preferences` | **ABSENT** (medido por `QUERY A`) · sustrato preparado `V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1.sql` · `9a0d8511…` · **no ejecutado** |
| SQL de reconciliación preparado | `V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql` · `c71cf466…` · **no ejecutado** |
| verificador | R6 · `9ebc20b7…` · **no ejecutado** (no hay sustrato que verificar) |

Orden de ejecución en QA, si el owner lo autoriza: **A** sustrato `user_preferences` →
**B** reconciliador `c71cf466…` → **C** verificador R6 `9ebc20b7…`. Invertir A y B deja §6 del
reconciliador en `BLOCKED_NO_SUBSTRATE` y obliga a una segunda mutación.

### 5.1 Estado vigente de QA — `QA_CERTIFIED` (2026-10-28)

Ejecutado por el owner en QA `lbabocnkvdxjuddbaarn`, en este orden: **A** (sustrato
`user_preferences`, `9a0d8511…`) → **B** (reconciliador `c71cf466…`, `COMMIT`) → **C** (verificador
R6 `9ebc20b7…`, `READ_ONLY`).

**Resultado de R6 — `V2_NOTIFICATIONS_R6_FINAL_PASS`:**

| fila | valor |
|---|---|
| `0_INTEGRITY · artifact_id` | `V2_NOTIFICATIONS_P0_VERIFIER_R6_NAMELESS_5C1D8A42` |
| `0_INTEGRITY · checks_emitted` | **72** |
| `0_INTEGRITY · checks_expected` | 72 |
| `0_INTEGRITY · complete` | **YES · PASS** |
| `99_OVERALL · failures` | **0 · PASS** |
| `99_OVERALL · bloqueos fuera de productores` | **0** |

**`BLOCKED` legítimos — 7 filas, todas en `8_PRODUCERS`.** Verificadas contra el contrato: son
exactamente las que el verificador marca `BLOCKED` cuando falta el sustrato fuente, y sólo esas.

| fila `8_PRODUCERS` | causa | ¿cuenta como fallo? |
|---|---|---|
| `private_request_received` | falta `private_requests` | no |
| `private_request_accepted` | falta `private_requests` | no |
| `private_request_status · conversation_id` | falta `private_requests` | no |
| `opin_comment` | falta `opin_comments` | no |
| `opin_reaction` | falta `opin_reactions` | no |
| `opin_reply` | falta `opin_comments.parent_id` | no |
| `essence_reply / like / repost` | faltan `essence_reactions` / `essence_replies` / `essence_comments` | no |

Las otras 5 filas de `8_PRODUCERS` (`private_message`, `private_message sin contenido íntegro`,
`private_request_status exige status`, `productores no insertan directo`, `trigger heredado
202608270034`) son `PASS`, y **no** pueden quedar `BLOCKED` por diseño.

**Alcance exacto del certificado — lo que `QA_CERTIFIED` NO cubre:**

1. **Los 4 productores bloqueados**: con su tabla fuente ausente en QA, su corrección es
   **inverificable** en QA. El certificado no dice nada sobre ellos; dice que están bloqueados por
   sustrato, que es un estado legítimo y distinto de `PASS`.
2. **La columna `user_preferences.preferences`**: R6 `9_PREFERENCES` comprueba presencia de la tabla,
   de las dos funciones, su `EXECUTE` y el marcador `PREFERENCE_KEY_NOT_SUPPORTED_IN_P0`, pero **no**
   que exista la columna `preferences` (límite ya anotado en §4.2). El sustrato A la crea; el
   verificador **no la mira**.
3. **Datos**: QA se certifica con 0 filas de negocio por diseño. No es una certificación de datos.
4. **Cuatro de las 13 funciones canónicas no se comprueban por nombre**: R6 no verifica
   `notifications_sync_read_state`, `notifications_produce_opin_comment`,
   `notifications_produce_opin_reaction` ni `notifications_produce_private_request`. Las tres últimas
   corresponden a productores `BLOCKED` (su ausencia es coherente con el bloqueo); la primera queda
   fuera del alcance del verificador, que sí comprueba el mecanismo de lectura por trigger
   (`notifications_read_state`) y columna (`read_at`).

**Regla que no se relaja:** `QA_CERTIFIED` **no** es `PROMOTED`. Certifica el **candidato de QA**;
Production no se ha verificado ni mutado desde el accidente. La promoción exige, en Production, su
propia ejecución y su propio registro (§7).

*(Corrección de esta frase, 2026-10-28, sin borrar la original: Production **ya ha sido medida**,
en `READ_ONLY`, con P1+P2+P3 — ver §5.2. Lo que sigue sin ocurrir es **verificarla como promoción**
y **mutarla**. «Medida» y «certificada» siguen siendo estados distintos.)*

### 5.2 Estado vigente de Production — `PRODUCTION_NOTIFICATIONS_CORE_R6_PASS_WITH_CONFIRMED_PREFERENCES_RUNTIME_BREAKAGE`

Medido por el owner en `uvggszuvxdrdbaaedqyr` el 2026-10-28, en este orden: **P1** preferencias →
**P2** `QUERY B R1.1` → **P3** R6. Todo `READ_ONLY`; ninguna mutación.

| medición | resultado |
|---|---|
| **P1** · `public.user_preferences` | **PRESENT**, 8 columnas legacy, **`preferences` ABSENT** |
| **P1** · funciones que la referencian | **2** (el censo busca las de preferencias; el emisor también la lee → **3** reales) |
| **P1** · `runtime_breakage_expected` | **YES** |
| **P2** · funciones canónicas | **13 / 13 `PRESENT · SIGNATURE_MATCH`** |
| **P2** · categorías vacías | `ABSENT` 0 · `SIGNATURE_DIFFERS` 0 · `NOT_IN_CANONICAL` 0 · `OVERLOAD` 0 |
| **P3** · R6 `checks_emitted` / `expected` | **72 / 72** |
| **P3** · `complete` | **YES · PASS** |
| **P3** · `99_OVERALL failures` | **0 · PASS** |
| **P3** · `bloqueos fuera de productores` | **0** |
| **P3** · `BLOCKED` legítimos | **2**: `opin_reply` (falta `opin_comments.parent_id`) · `essence_reply / like / repost` (faltan las tablas de esencias) |
| **P3** · productores `PASS` | `opin_comment`, `opin_reaction`, `private_message`, `private_request_received`, `private_request_accepted`, `private_request_status`, resto |

Estados registrados por esta medición:

| estado | valor |
|---|---|
| `PRODUCTION_USER_PREFERENCES_NAME_COLLISION_CONFIRMED` | **registrado** |
| `PRODUCTION_PREFERENCES_RUNTIME_BREAKAGE_CONFIRMED` | **registrado** |
| `PRODUCTION_NOTIFICATIONS_CORE_R6_PASS` | **registrado** |
| `PRODUCTION_FULLY_CERTIFIED` | **NO registrado** — R6 no mira la columna `preferences` (§4.2) |
| **estado combinado** | **`PRODUCTION_NOTIFICATIONS_CORE_R6_PASS_WITH_CONFIRMED_PREFERENCES_RUNTIME_BREAKAGE`** |
| `promotion_state` | **`NOT_PROMOTED`** — no cambia en este gate |

**Asimetría QA ↔ Production que no se debe perder:** en QA, `8_PRODUCERS` tuvo **7** `BLOCKED`
(faltaban tablas fuente); en Production, **2**. Production ha sido verificada en filas
(`private_request_received/accepted/status`) que QA **no pudo** verificar, y QA certificó filas que
Production no ha certificado como certificado. Ningún entorno es superconjunto del otro.

**Lo que esta medición NO dice, y es la cola de trabajo** (nada de esto requiere mutar nada):

| id | pregunta abierta | instrumento |
|---|---|---|
| D1 | ¿los 7 triggers están `tgenabled`? | `READ_ONLY` sobre `pg_trigger` |
| D2 | ¿el V1 desplegado escribe por Supabase (`VITE_AUTH_PROVIDER`)? | inspección del build |
| D3 | ¿el cuerpo del emisor es el canónico? | comparar `definition_id` de P2 con los fingerprints `md5(prosrc)` (§5 del informe de reconciliación) |
| D4 | ¿`read` / `notification_type` son `NOT NULL` con default? | `READ_ONLY` sobre `pg_attribute` |
| D5 | ¿cuántas filas hay en `user_preferences` / `notifications`? (PR-4) | `READ_ONLY` con `count(*)` |

#### 5.2.1 Preflight final — estado de la cola D1–D5 (2026-10-28)

Instrumento: `V2_NOTIFICATIONS_PRODUCTION_FINAL_PREFLIGHT_R1.sql`, **un solo `SELECT`**,
27.496 B · SHA-256 `3159194c7cb8a59120a91886214e1a717616811ace8005b426c21789f8118319`.
Validado en clúster desechable PostgreSQL 17.11 con cuatro escenarios (canónico, negativos,
fix aplicado, D-31); destruido, sin restos. **No ejecutado en Production.**

| id | estado | evidencia |
|---|---|---|
| D1 | **`CLOSED`** · `7 / 7 TRIGGERS ENABLED` | ejecutado por el owner: los siete con `tgenabled = 'O'`. Confirmaba el hueco que R6 no ve (su CTE `trgs` **no filtra `tgenabled`**) |
| D2 | **`CLOSED` → `V1_SUPABASE_WRITE_PATH_INACTIVE`** | `App-a60809f7.js`: `kc = "supabase" === String({}.VITE_AUTH_PROVIDER \|\| "firebase")` → `false`; constante de **build**. OPIN además anclado por `isSupabaseOpinEnabled = () => false` |
| D3 | **`CLOSED`** · `EMITTER_BODY_CANONICAL_MATCH` | el cuerpo de `notification_emit` coincide con el canónico **CRLF**; `notification_preferences_get` y `_update` también; **sin overloads ambiguos** |
| D4 | **`CLOSED`** · `read` y `notification_type` presentes | `read = PRESENT / NULLABLE / DEFAULT false`; `notification_type = PRESENT / NULLABLE / DEFAULT 'system'`. **Sin riesgo `23502`**. La ampliación se cerró **en negativo**: `actor_id, category, dedupe_key, intent, is_read, message, read_at, resource_id, resource_type, title, type, user_id` **y** el índice `notifications_dedupe_uidx (user_id,type,dedupe_key)` ya están ⇒ **no hay nada que añadir** |
| D5 | **`CLOSED`** · ambas tablas `0 filas` | `public.notifications = 0`, `public.user_preferences = 0` antes del fix. El `ADD COLUMN … NOT NULL DEFAULT` es sólo metadatos, así que el guion no cambia si apareciera una fila entre medición y ejecución |

**`B-04`** (independiente del de `preferences`): P0 §7 hace
`revoke all on table public.notifications from authenticated` y sólo devuelve `SELECT`. En
cuanto el camino Supabase se encienda, V1 pierde marcar-leído
(`supabasePrivateChatService.js:559`, `systemNotificationsService.js:406,429`) y borrar
(`supabasePrivateChatService.js:564`) con `42501`. `B-03` (la rotura por `preferences`) pasa a
**latente**, no viva, coherente con `D2 = INACTIVE`.
**Estado: `DEFERRED_LEGACY_DIRECT_CLIENT_PATH / NOT_REQUIRED_FOR_CURRENT_V2_FIX`** por decisión
del owner. El paquete del fix **no** abre `authenticated UPDATE notifications` ni
`authenticated DELETE notifications`, y **no** crea ninguna policy ni grant de escritura
directa de cliente.

**`B-05` → `CLOSED / FALSE_POSITIVE_FROM_STALE_INVENTORY`.** Fue un **error mío**, no un
hallazgo: la captura `R2_3_PRODUCTION_POSTSTATE.json` es **anterior** a P0, así que las cuatro
columnas y el índice “ausentes” que reporté ya estaban en Production. La medición de D4 lo
desmiente. **No se añade ninguna columna a `notifications` y no se recrea el índice**; al
contrario, el paquete los verifica como **precondición** y aborta si faltara alguno.

#### 5.2.2 Paquete del fix diferencial — preparado, **no ejecutado** (2026-10-28)

Gate `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1`, modo
`PRODUCTION_MUTATION_PACKET_PREPARATION / DO_NOT_EXECUTE`. **Dos mutaciones, ninguna más:**
(a) `user_preferences` + `preferences jsonb not null default '{}'::jsonb`; (b)
`notifications_writer_guard()` → `SECURITY INVOKER`. Informe:
`V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1.md`.

| artefacto | SHA-256 | régimen |
|---|---|---|
| `…_EXECUTION_PACKET_R1.sql` | `bf3b19f87a4ee9ee7315b1a0f707bd79f7f11846e452ca36ef6a8a14627ae65a` | `PRODUCTION_CANDIDATE / OWNER_RUN_ONLY / NOT_AUTHORIZED_FOR_EXECUTION` |
| `…_POSTRUN_VERIFIER_R1.sql` | `8f48a463f05f17d16c93247b87f02d87de0593cad1dfdf6a7969154646d93a75` | `READ_ONLY / OWNER_RUN_ONLY` |
| `…_ROLLBACK_R1.sql` | `95057193d63eebce094f04bb260a5f6303ffbf1fe711edc7448aef9154bf0ac9` | rollback, no ejecutar ahora |

**Diseño de la guarda (cierra `D-31` sin depender de la marca).** La guarda PRE-fix era
`SECURITY DEFINER` y autorizaba leyendo `current_setting('chactivo.notification_emit')`. Dos
defectos: un `SECURITY DEFINER` **no puede** distinguir cliente de servidor (`current_user` es
siempre el definer), y los GUC de usuario **no están protegidos por privilegios** — cualquier
rol que pueda ejecutar SQL puede poner la marca. El diseño nuevo es `SECURITY INVOKER` y
autoriza sólo si `current_user` **es el owner de la tabla** (`tg_relid` → `relowner`): cliente →
`authenticated` (**bloqueado**), dentro de un `SECURITY DEFINER` del owner → `postgres`
(**permitido**). **La marca ya no se lee.** Medido en clúster: con la marca puesta desde una
sesión cliente el INSERT sigue dando `NOTIFICATION_WRITER_FORBIDDEN`, y el mismo RPC
`send_private_message` falla con la guarda PRE-fix y funciona con la nueva.

| aspecto | estado |
|---|---|
| Precondiciones | **19**, abortan antes de mutar; verifican **forma** (tipos, columnas del índice, huellas MD5), no sólo nombres |
| Transacción | `begin`/`commit` explícitos + `lock_timeout 5s`; cualquier fallo ⇒ **rollback**, sin estado parcial |
| Verificador | **51** comprobaciones `READ_ONLY`, cubre los 8 puntos exigidos; **no** ejecuta RPC reales; R6 se ejecuta aparte |
| Rollback | guarda restaurada **byte a byte** (`abea868a…`/`7cb96f24…`); `DROP COLUMN preferences` **sólo** si todas las filas están vacías — con datos, conserva la columna y revierte sólo la guarda |
| Validación | clúster desechable PG 17.11 con el estado medido: aplicar ⇒ 51/51 `PASS`; re-aplicar ⇒ `ABORT[PRE-04]`; rollback vacío ⇒ borra; rollback con datos ⇒ **deniega** el borrado; verificador en estado PRE-fix ⇒ 6 `FAIL` legítimos **sin romperse** |

**Riesgo residual declarado:** el diseño confía en que “escribir como owner” significa
“servidor de confianza”. `PRE-15` acota hoy el conjunto a los 3 RPC legacy medidos y **aborta**
si aparece una cuarta función, pero es una precondición del paquete, no un control permanente:
conviene una comprobación continua en R6 o en un gate periódico.



---

## 6. Registry de promoción

| sustrato | paquete | ejecutado en destino | verificado en destino | promotion_state |
|---|---|---|---|---|
| notificaciones P0 | `…_NORMALIZATION_QA_R1.sql` (`ba9ed1e0…`) | **Producción sí (accidental)** · QA sí (vía B) | **Production sí · 2026-10-28 (R6 `failures = 0`)** — con los límites de §5.2 · QA sí (`failures = 0`) | `PRODUCTION_ACCIDENTALLY_MUTATED` · `PRODUCTION_PROMOTION_PENDING` · **`NOT_PROMOTED`** |
| notificaciones P0 (QA) | `…_QA_RECONCILIATION_EXECUTABLE_R1.sql` (`c71cf466…`) | **QA sí · 2026-10-28 (`COMMIT`)** | **QA sí · R6 `failures = 0`** | **`QA_RECONCILED / QA_CERTIFIED`** |
| notificaciones P0 (verificador) | `…_VERIFIER_R6.sql` (`9ebc20b7…`) | **QA sí · 2026-10-28** | **QA sí · `V2_NOTIFICATIONS_R6_FINAL_PASS`** | **`QA_CERTIFIED`** |
| `user_preferences` (sustrato de identidad para el P0) | `…_USER_PREFERENCES_QA_SUBSTRATE_R1.sql` (`9a0d8511…`) | **QA sí (A)** · Production no | QA sólo en lo que R6 mira (§5.1) | `QA_CERTIFIED` · `PRODUCTION_CANDIDATE_LOGIC / PRODUCTION_COLLISION_BLOCKED` |
| `user_preferences` · verificación Production | `…_PRODUCTION_USER_PREFERENCES_READONLY_R1.sql` (`c5950b6e…`) | **Production sí · 2026-10-28 (P1)** | **Production sí** | **`EXECUTED`** · `PRODUCTION_USER_PREFERENCES_NAME_COLLISION_CONFIRMED` · `PRODUCTION_PREFERENCES_RUNTIME_BREAKAGE_CONFIRMED` |
| notificaciones P0 · funciones, verificación Production | `…_PRODUCTION_PREFLIGHT_QUERY_B_R1.sql` (**R1.1** `c6d467c5…`, antes `075d1e70…`) | **Production sí · 2026-10-28 (P2)** | **Production sí · 13 / 13 `SIGNATURE_MATCH`** | **`EXECUTED`** · el `075d1e70…` queda **`SUPERSEDED`** (comparaba nombres de parámetro) |
| notificaciones P0 · verificador, ejecución en Production | `…_VERIFIER_R6.sql` (`9ebc20b7…`) | **Production sí · 2026-10-28 (P3)** | **Production sí · `failures = 0` · `complete YES/PASS` · 2 `BLOCKED` legítimos** | **`EXECUTED`** · `PRODUCTION_NOTIFICATIONS_CORE_R6_PASS` · **no** `PRODUCTION_FULLY_CERTIFIED` |
| notificaciones · preflight final D1–D5 | `…_FINAL_PREFLIGHT_R1.sql` (`3159194c…`) | **Production sí · 2026-10-28** | **Production sí** — D1 `7/7 ENABLED`, D3 match CRLF, D4 completo, D5 `0 filas`, D31 confirmado | **`EXECUTED`** · cierra D1, D3, D5 y deja **`B-05`** como falso positivo |
| notificaciones · fix diferencial (paquete) | `…_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1.sql` (`bf3b19f8…`) | **Production no** | **no** — validado en clúster PG 17.11 (aplicar, re-aplicar, rollback vacío y con datos) | **`READY_NOT_EXECUTED`** · `NOT_PROMOTED` · espera autorización de ejecución del owner |
| notificaciones · fix diferencial (verificador) | `…_DIFFERENTIAL_FIX_POSTRUN_VERIFIER_R1.sql` (`8f48a463…`) | **Production no** | **no** — 51/51 `PASS` sobre el clúster con el fix aplicado | **`READY_NOT_EXECUTED`** · `READ_ONLY` |
| notificaciones · fix diferencial (rollback) | `…_DIFFERENTIAL_FIX_ROLLBACK_R1.sql` (`95057193…`) | **Production no** | **no** — restaura `abea868a…` byte a byte; `DROP COLUMN` condicionado a columna vacía | **`READY_NOT_EXECUTED`** · no se ejecuta salvo reversión |

Ningún sustrato figura en este manifiesto como `PROMOTED`.

Informes de este gate (no son sustratos, no promueven nada):
`V2_NOTIFICATIONS_PRODUCTION_READONLY_EXECUTION_PACKET_R1.md` (paquete de ejecución),
`V2_NOTIFICATIONS_PRODUCTION_RECONCILIATION_AFTER_READONLY_R1.md` (diff final y diseño del fix
diferencial, sin SQL ejecutable),
`V2_NOTIFICATIONS_PRODUCTION_FINAL_PREFLIGHT_BEFORE_DIFFERENTIAL_FIX_R1.md` (preflight final,
tabla `CHECK_ID · QUESTION · MEASURED_RESULT · RISK · IMPACT_ON_FIX · STATUS`,
cierre D1–D5 y `FINAL_DIFFERENTIAL_FIX_SCOPE`) y
`V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_EXECUTION_PACKET_R1.md` (paquete del fix
diferencial: diseño de la guarda, análisis del spoofing de la marca, 19 precondiciones,
verificador y condición de seguridad del rollback).

---

## 7. Procedimiento para que algo entre como `PROMOTED`

1. Decisión explícita del owner sobre el paquete y el destino.
2. Paquete con guardas de destino y de estado (como el de reconciliación de QA).
3. Ejecución en el destino por el owner (el agente no tiene canal SQL).
4. Verificador `READ_ONLY` ejecutado en ese mismo destino: `0_INTEGRITY · complete · YES · PASS` y
   `99_OVERALL · failures · 0 · PASS`.
5. Registro aquí: fecha, paquete, SHA-256, resultado del verificador, y **enumeración** de objetos
   creados/modificados — no un conteo agregado.

El paso 5 es el que faltaba cuando ocurrió el accidente: no había manifiesto, así que «está en
Production» no se podía contrastar con nada.

---

## 8. Decisiones abiertas (propias de este manifiesto)

| id | decisión | por qué espera |
|---|---|---|
| PM-1 | ¿se revierte, se reconcilia o se asume la mutación en Production? | irreversible sin autorización del owner |
| PM-2 | ~~¿se ejecuta el preflight READ_ONLY (`QUERY B`) y/o R6 sobre Production?~~ **CERRADA** | el owner ejecutó P1, P2 y P3 el 2026-10-28 (§5.2) |
| PM-3 | ¿hay filas reales en `public.notifications` de Production? (PR-4) | **instrumento listo** (`D5`, dos `count(*)` en el preflight final); si las hay, cambia el guion de verificación posterior, no la forma del fix (el `ADD COLUMN … NOT NULL DEFAULT` es sólo metadatos desde PG 11) |
| PM-4 | ~~¿se mantiene la 2.ª policy?~~ **CERRADA** | no era una policy de `notifications`: es `user_preferences.user_preferences_own_all` |
| PM-5 | ¿qué se hace con la colisión de `user_preferences` en Production (PR-6): renombrar el objeto legacy, migrar con crosswalk o adoptar su forma? | `OWNER_DECISION_REQUIRED`; no se toca Production, no se copia, no se reemplaza. **Nota 2026-10-28:** el diseño del fix no renombra, no reemplaza y no migra; conserva la tabla y sus 8 columnas. La decisión sigue abierta para la representación canónica (PM-9) |
| PM-6 | ~~¿se ejecuta el `READ_ONLY` de preferencias en Production (PR-7) para confirmar o descartar la rotura?~~ **CERRADA** | ejecutado el 2026-10-28: rotura **confirmada** (§5.2) |
| PM-7 | ~~¿se ejecuta el recon `READ_ONLY` completo en Production…?~~ **CERRADA** | ejecutado el 2026-10-28 con R6 `failures = 0` (§5.2) |
| **PM-8** | ¿cómo conviven la guarda de escritor y los 3 RPC legacy de V1 (`send_private_message`, `send_private_request`, `respond_private_request`), que insertan directo en `notifications`? | ~~`OWNER_DECISION_REQUIRED`~~ **CERRADA por `D-31`** (`GUARD_CLIENT_WRITES_ONLY / PRESERVE_TRUSTED_SERVER_RPC_WRITES`) con diseño conceptual cerrado: la guarda pasa a **`SECURITY INVOKER`** y acepta `current_user = <owner>` o la marca del emisor; medido en clúster que un guard `INVOKER` ve `authenticated` desde un cliente y `postgres` desde un RPC `SECURITY DEFINER` del owner. Descarta (a) —reescribir los RPC— por `D-30` y (c) —deshabilitar la guarda— por dejar la tabla abierta. **La ejecución espera autorización separada** y la medición de D1 |
| **PM-9** | ¿cuál es la representación canónica de preferencias: `preferences jsonb` o **columnas explícitas**? | ~~`OWNER_DECISION_REQUIRED`~~ **CERRADA por `D-32`**: jsonb como **puente transitorio** de compatibilidad; el contrato V2 (`capabilities.json:559-606`, `physicalSubstrate: "user_preferences explicit columns"`) sigue definiendo columnas explícitas como modelo futuro. El jsonb **no** se declara representación final |
| **PM-10** | ¿el chat privado y OPIN de V1 por Supabase deben seguir funcionando durante la transición? | ~~`OWNER_DECISION_REQUIRED`~~ **CERRADA por `D-30`** (`V1_MUST_REMAIN_FUNCTIONAL_UNTIL_PUBLIC_SWITCH`). Además **medido**: `V1_SUPABASE_WRITE_PATH_INACTIVE` — el build desplegado tiene `isSupabaseAuthEnabled()` como constante `false`, así que hoy la ruta está inactiva y la rotura es latente. Sigue siendo bloqueante para el switch |
| **PM-11** | ¿se autoriza la **pieza 2** del fix (guarda `SECURITY INVOKER`)? | **`PACKET_DESIGN_APPROVED_ONLY`** por el owner: autoriza **diseñar** el paquete, **no ejecutarlo**. El diseño está cerrado y validado en clúster (§5.2.2): la guarda **no** consulta la marca y autoriza por `current_user = owner`. **La ACL de escritura directa `B-04` queda fuera de este paquete** por decisión del owner (`DEFERRED / NOT_REQUIRED_FOR_CURRENT_V2_FIX`): no se abre `authenticated UPDATE/DELETE notifications`. Siguiente paso: **autorización explícita de ejecución** |
| **PM-12** | ~~¿se autoriza la **pieza 1** (`read_at`, `category`, `intent`, `dedupe_key` + índice único) si D4-3 confirma que faltan?~~ **CERRADA** | **`CLOSED / NOT_REQUIRED`**: la medición probó que las cuatro columnas **y** el índice `notifications_dedupe_uidx` ya están. `B-05` era un falso positivo por inventario obsoleto. **No se añade ninguna columna a `notifications`** |
