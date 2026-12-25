# V2 · Notificaciones · Cierre de la certificación de QA y preparación del diff con Production · R1

**Gate:** `V2_NOTIFICATIONS_QA_CERTIFICATION_CLOSEOUT_AND_PRODUCTION_DIFF_PREP_R1`
**Modo:** `READ_ONLY_ANALYSIS / PRODUCTION_DIFF_PREP / NO_MUTATION`
**Fecha:** 2026-10-28
**Proyecto certificado:** QA `lbabocnkvdxjuddbaarn`
**Production `uvggszuvxdrdbaaedqyr`:** no tocada, no leída, no ejecutada.

**Estados registrados**

```
V2_NOTIFICATIONS_QA_CERTIFIED
V2_NOTIFICATIONS_R6_FINAL_PASS
PREVIOUS_42P01_EXTERNAL_TO_CANONICAL_R6_TEXT
PRODUCTION_USER_PREFERENCES_NAME_COLLISION        (sigue abierto)
POTENTIAL_RUNTIME_BREAKAGE / READ_ONLY_VERIFICATION_REQUIRED   (sigue abierto)
```

**Ejecuciones en este gate:** 0 · **Mutaciones:** 0 · **R7:** no creado · **R6:** no modificado.

---

## 1. Objetivo 1 · Cierre formal de QA como certificado

Ejecutado por el owner en QA, en orden: **A** (sustrato `user_preferences`, `9a0d8511…`) → **B**
(reconciliador `c71cf466…`, `COMMIT`) → **C** (verificador R6 `9ebc20b7…`, `READ_ONLY`).

| fila del verificador | valor |
|---|---|
| `0_INTEGRITY · artifact_id` | `V2_NOTIFICATIONS_P0_VERIFIER_R6_NAMELESS_5C1D8A42` |
| `0_INTEGRITY · checks_emitted` | **72** |
| `0_INTEGRITY · checks_expected` | 72 |
| `0_INTEGRITY · complete` | **YES · PASS** |
| `99_OVERALL · failures` | **0 · PASS** |
| `99_OVERALL · bloqueos fuera de productores` | **0** |
| `99_OVERALL · blocked` | 7 filas, todas de `8_PRODUCERS` |

Cumple la regla del manifiesto §7 (pasos 3–4) **en su destino**: el verificador se ejecutó en QA y
su propio resultado es `complete YES · PASS` + `failures 0 · PASS`.

```
QA: SUBSTRATE_APPLIED · QA_RECONCILED · QA_CERTIFIED
R6: READ_ONLY_VERIFIER / FINAL_PASS
```

---

## 2. Objetivo 2 · Verificación de los `BLOCKED` legítimos (no se aceptan: se derivan)

La lista aportada coincide **fila por fila** con lo que el contrato permite. `8_PRODUCERS` tiene 12
filas y el verificador sólo puede emitir `BLOCKED` en 7 —las que dependen de un sustrato fuente
ausente—; las otras 5 son `PASS`/`FAIL` por diseño.

| fila `8_PRODUCERS` | condición de `BLOCKED` en el contrato | tabla ausente en QA |
|---|---|---|
| `private_request_received` | `not exists rels.private_requests` | `private_requests` |
| `private_request_accepted` | ídem | `private_requests` |
| `private_request_status · conversation_id` | ídem | `private_requests` |
| `opin_comment` | `not exists rels.opin_comments` | `opin_comments` |
| `opin_reaction` | `not exists rels.opin_reactions` | `opin_reactions` |
| `opin_reply` | `BLOCKED` salvo que exista `opin_comments.parent_id` | `opin_comments` |
| `essence_reply / like / repost` | `BLOCKED` si faltan las tres tablas de esencia | `essence_reactions` · `essence_replies` · `essence_comments` |

Filas de `8_PRODUCERS` que **no** pueden quedar `BLOCKED` y por tanto salieron `PASS`:
`private_message`, `private_message sin contenido íntegro`, `private_request_status exige status`,
`productores no insertan directo`, `trigger heredado 202608270034`.

**Conclusión:** no hay ni un `BLOCKED` inexplicado. Los 7 son consecuencia de cuatro familias de
tablas ausentes en QA, y `failures` no los cuenta (regla del contrato: sólo un `BLOCKED` fuera de
`8_PRODUCERS` cuenta como fallo; son 0).

**Matiz que no se oculta:** `BLOCKED` **no es** `PASS`. Es «no evaluable por falta de sustrato».
Es el estado honesto; no una verificación de esos cuatro productores.

---

## 3. Alcance exacto del certificado — lo que `QA_CERTIFIED` **no** dice

| # | límite | consecuencia |
|---|---|---|
| L1 | Los **4 productores bloqueados** no se han verificado | su corrección sigue siendo desconocida; QA no puede verificarlos mientras falten `private_requests`, `opin_comments`, `opin_reactions` y las tablas de esencia |
| L2 | R6 **no comprueba** que exista la columna `user_preferences.preferences` (§4.2 del manifiesto) | el certificado cubre presencia de la tabla, las dos funciones, su `EXECUTE` y el marcador P0 — **no** esa columna |
| L3 | Certificación con **0 filas de negocio**, por diseño | no es una certificación de datos; `PR-4` (filas en Production) sigue sin inspeccionar |
| L4 | **4 de las 13 funciones canónicas no se comprueban por nombre** | R6 nombra `notification_emit`, las tres de lectura, las dos de preferencias, `notifications_produce_private_message` y `notifications_produce_private_request_status`, y alcanza `notifications_produce_%` por patrón en una comprobación. **No** comprueba `notifications_sync_read_state`, `notifications_produce_opin_comment`, `notifications_produce_opin_reaction` ni `notifications_produce_private_request`. Las tres últimas corresponden a productores `BLOCKED`, así que su ausencia es coherente; `notifications_sync_read_state` simplemente queda fuera del alcance del verificador (el mecanismo de lectura sí se comprueba, vía trigger `notifications_read_state` y columna `read_at`) |
| L5 | `QA_CERTIFIED` **≠** `PROMOTED` | Production no ha sido verificada ni mutada; la promoción exige su propia ejecución y su propio registro |

---

## 4. Objetivos 3 y 4 · Lo que sigue abierto, explícito

| id | asunto | estado | por qué sigue abierto |
|---|---|---|---|
| **PR-6** | `PRODUCTION_USER_PREFERENCES_NAME_COLLISION` | **ABIERTO** | la tabla de Production **no es** la canónica: 8 columnas legacy, sin `preferences`, FK a `auth.users`, ACL `arwdDxtm`, policy `own_all`. Nada de esto se resuelve con un certificado de QA |
| **PR-7** | `POTENTIAL_RUNTIME_BREAKAGE / READ_ONLY_VERIFICATION_REQUIRED` para `notification_preferences_get` y `notification_preferences_update` | **ABIERTO** | ambas referencian `up.preferences` y la tabla de Production no tiene esa columna. No se ejecutan (prohibido en este gate); se miden por catálogo |

Ninguno de los dos se degrada por el hecho de que QA certifique: **QA y Production no comparten
estado.**

---

## 5. Objetivo 6 · Diff `QA_CERTIFIED_STATE` vs `PRODUCTION_CURRENT_STATE`

### 5.1 Qué se sabe de cada lado

| lado | fuente | fecha |
|---|---|---|
| **QA** | R6 ejecutado y `PASS` | **2026-10-28** (medido) |
| **Production** | recon **agregado** del owner + captura de catálogo `R2_2_PRODUCTION_POSTSTATE.json` | **2026-10-23** (agregado, no objeto a objeto) |

⚠️ El diff **no puede ser exacto hoy**: el lado de Production es agregado. La tabla de abajo es
exacta en lo que está medido y marca explícitamente lo que falta. Llamarla «exacta» sin cerrar esas
filas sería el error que este manifiesto ya cometió una vez.

### 5.2 Diff por dimensión

| # | dimensión | QA (certificado) | Production (último dato) | estado | lo resuelve |
|---|---|---|---|---|---|
| D1 | tabla `notifications` | PRESENTE · RLS · forma del contrato (17 comprobaciones de columna `PASS`) | PRESENTE · normalización aplicada | **MATCH agregado** | R6 en Production |
| D2 | columnas | las del contrato | **20** vs 18 canónicas · 2 extra identificadas: **`read`**, **`notification_type`** | **DIVERGE · conocido (PR-1)** | — (decisión del owner: conservar o retirar) |
| D3 | funciones | las que R6 nombra o alcanza por patrón, todas `PASS`; **4 de las 13 no se comprueban por nombre** (L4) | **11** de **13** | **DIVERGE · sin identificar cuáles** | **QUERY B** `075d1e70…` |
| D4 | triggers | los del contrato (`private_message` + `private_request_*` + `opin_*`), 7 | **7** | **MATCH agregado** | R6 en Production |
| D5 | policies sobre `notifications` | 1 SELECT own-only; 0 de escritura | **1** + 1 sobre `user_preferences` | **MATCH agregado** | R6 en Production |
| D6 | grants | `anon` sin escritura · `authenticated`/`service_role` según contrato | no re-medidos | **DESCONOCIDO** | R6 en Production |
| D7 | realtime | `supabase_realtime` publica `notifications`, lectura own-only | presente | **MATCH agregado** | R6 en Production |
| D8 | `public.user_preferences` | tabla + 2 funciones + marcador P0 `PASS` (columna no verificada, L2) | **otro objeto**: 8 columnas legacy, sin `preferences`, FK `auth.users`, ACL `arwdDxtm` | **DIVERGE · COLISIÓN DE NOMBRE (PR-6)** | preferencias `c5950b6e…` |
| D9 | funciones de preferencias | presentes y `PASS` en QA | presentes; referencian `up.preferences` | **ROTURA POTENCIAL (PR-7)** | preferencias `c5950b6e…` |
| D10 | sustrato fuente de productores | `private_messages` sí · `private_requests`, `opin_comments`, `opin_reactions`, `essence_*` **no** | **desconocido** | **DESCONOCIDO** | R6 en Production (8_PRODUCERS) |
| D11 | filas de negocio | 0 por diseño | no inspeccionadas | **NO COMPARABLE (PR-4)** | fuera de alcance salvo petición expresa |

### 5.3 Las tres consecuencias que importan

1. **D2 y D3 son divergencias reales, no ruido**: 2 columnas extra y 2 funciones de menos. La
   segunda es la que impide saber si Production emite todos sus eventos.
2. **D8 es la que bloquea la promoción**, y no se arregla con un verificador: son dos tablas
   distintas con el mismo nombre.
3. **D10 es la que más cambia la lectura de R6 en Production**: en QA esos 4 productores son
   `BLOCKED`; en Production, si las tablas existen, serán `PASS` o `FAIL` — y ahí es donde el
   verificador dirá algo nuevo por primera vez.

---

## 6. Objetivo 5 · Recon `READ_ONLY` para Production — preparado, NO ejecutado

Tres artefactos ya existentes cubren las tres preguntas. **No hace falta ajustar ninguno**, y se
explica por qué en §6.4.

### 6.1 Qué se ejecuta, en qué orden

| orden | artefacto | SHA-256 | responde | produce |
|---|---|---|---|---|
| 1 | `V2_NOTIFICATIONS_PRODUCTION_USER_PREFERENCES_READONLY_R1.sql` | `c5950b6e…` | **forma real** de `user_preferences` (¿existe `preferences`?) y **cuerpo** de las dos funciones (¿referencian `up.preferences`? ¿en qué líneas?) | `1_CONTEXT` · `2_COLUMNS` · `3_FUNCTIONS` · `4_VERDICT` |
| 2 | `V2_NOTIFICATIONS_PRODUCTION_PREFLIGHT_QUERY_B_R1.sql` | `075d1e703fb61d06dd5fa62bc9786fc1b646eebc8c5b6dcf236c426593d22a27` | **cuáles** de las 13 funciones canónicas existen, con qué firma y `md5(prosrc)` | 13 filas + filas 98/99 (sobrecargas / no canónicas) |
| 3 | `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql` | `9ebc20b7…` | **enumeración objeto a objeto** del estado de Production: columnas, grants, policies, triggers, realtime, productores | 79 filas con `status` por comprobación |

Orden recomendado: **1 → 2** (ambos cortos y de alcance nulo) y después **3**, que es el que produce
el diff real. Los tres son `READ_ONLY`, ninguno lee filas de negocio y ninguno ejecuta funciones de
usuario.

### 6.2 Reglas de ejecución (idénticas a las ya auditadas)

- destino: **Production `uvggszuvxdrdbaaedqyr`** únicamente;
- **no** ejecutar `notification_preferences_get` ni `notification_preferences_update` — se miden por
  catálogo (`prosrc`, firmas, ACL);
- **no** leer filas de negocio; `pg_stat_activity` tampoco hace falta aquí;
- **no** se modifica ningún objeto; no hay DDL ni DML en los tres artefactos;
- copiar con verificación de hash y de portapapeles, igual que se hizo con R6 en QA;
- **R6 en Production fallará comprobaciones por diseño** (D2, D3, D8): un `FAIL` ahí no es un defecto
  del verificador, es el diff.

### 6.3 Qué NO hay que esperar del recon

- no resuelve `PR-6` (la colisión de nombre) — la mide y la deja registrada;
- no resuelve `PR-1` (2 columnas extra) — las enumera; la decisión es del owner;
- no responde `PR-4` (filas existentes) — leerlas queda fuera de alcance salvo petición expresa;
- no certifica ni promueve nada: **sin mutación no hay promoción**.

### 6.4 Por qué no se ajusta el artefacto de preferencias

El gate permitía ajustarlo. **No hace falta y no se hace**, por tres razones:

1. **Alcance ya correcto:** cubre exactamente las dos preguntas de §5-objetivos (a) y (b) — forma de
   la tabla y referencia a `up.preferences` — y su veredicto `4_VERDICT` está calibrado para ellas.
2. **Añadirle el inventario de `notifications` crearía una tercera definición** de «estado de
   Notifications», distinta de la de R6. Para un diff entre QA y Production lo que se compara debe
   ser **el mismo instrumento en ambos lados**: R6.
3. **Estabilidad de hash:** los artefactos ya preparados están registrados. Cambiarlos sin necesidad
   obliga a re-auditarlos y rompe la trazabilidad del manifiesto.

---

## 7. Objetivo 7 · Sin SQL de mutación

No se propone, no se prepara y no se insinúa ningún `ALTER`, `CREATE`, `DROP`, `GRANT` ni `UPDATE`
sobre Production. La secuencia de este gate termina en **lectura**. Cualquier corrección
(renombrar la tabla legacy, migrar con crosswalk, adoptar su forma, retirar las 2 columnas extra,
recrear las 2 funciones ausentes) es una decisión del owner y exigirá su propio gate con su propio
paquete, sus guardas de destino y su verificador.

---

## 8. Cambios aplicados al manifiesto

`V2_PRODUCTION_PROMOTION_MANIFEST_R1.md` actualizado (no reescrito):

| ubicación | cambio |
|---|---|
| cabecera | nueva línea `Actualizado: 2026-10-28 … QA_CERTIFIED` |
| §0 | la regla `exists ≠ promoted` se matiza: (c) y (d) ya se cumplen **en QA**, no en Production |
| §1 | nota de actualización: el estado de §1 es histórico; QA está certificado (§5.1) |
| §5 | banner de «bloque histórico (pre-A/B)» sobre la tabla de QA |
| **§5.1** | **nuevo**: estado vigente de QA, resultado de R6, los 7 `BLOCKED` con su causa y el alcance exacto del certificado |
| §6 | registro actualizado a `QA_CERTIFIED` + fila nueva de QUERY B |
| §8 | **PM-7**: decisión sobre ejecutar el recon `READ_ONLY` completo en Production |

`PR-6` y `PR-7` **no** se tocan: siguen abiertos y explícitos.

---

## 9. Veredicto

```
V2_NOTIFICATIONS_PRODUCTION_READONLY_RECON_READY
```

| | |
|---|---|
| QA | **`QA_CERTIFIED`** · R6 `FINAL_PASS` · `failures = 0` · `bloqueos fuera = 0` |
| `BLOCKED` | 7, todas en `8_PRODUCERS`, todas explicadas por sustrato ausente |
| Production | sin tocar · sin leer · `NOT_PROMOTED` |
| `PR-6` | abierto — `PRODUCTION_USER_PREFERENCES_NAME_COLLISION` |
| `PR-7` | abierto — `POTENTIAL_RUNTIME_BREAKAGE / READ_ONLY_VERIFICATION_REQUIRED` |
| recon preparado | preferencias `c5950b6e…` → QUERY B `075d1e70…` → R6 `9ebc20b7…` |
| SQL de mutación | **ninguno propuesto** |
| R7 | no creado |

Me detengo aquí. No se ejecuta nada en Production sin instrucción explícita del owner.
