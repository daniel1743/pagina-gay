> **CORRECCIÓN 2026-10-28 — `V2_SUPABASE_SINGLE_PRODUCTION_SINGLE_QA_NORMALIZATION_R1`**
> Este documento escribe el ref del QA canónico como `lbabocnkvdxjuddbaaarn`
> (21 caracteres). Es un **typo de transcripción**: el ref real es
> **`lbabocnkvdxjuddbaarn`** (20 caracteres, los que tiene toda ref de Supabase).
> Cualquier `NXDOMAIN` o `Invalid project ref format` obtenido sobre la cadena de
> 21 no prueba nada. El proyecto **existe, está activo y responde** (medido:
> PostgREST 200, 13 tablas expuestas, 5 buckets). El texto original se conserva
> como historia; esta nota es la corrección. Fuente única:
> `CHACTIVO_SUPABASE_ENVIRONMENTS.json`. Estado: `LEGACY_QA_DO_NOT_USE` aplica
> sólo a `tjigzcyoogmvdkivypym`, que sí está eliminado.

# V2 · REGISTRO MAESTRO DE BLOCKERS DEL LANZAMIENTO PÚBLICO

Owner: Daniel. Encargo `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1`, revisión **`R1_4` · STATUS_DELTA_SYNC / READ_ONLY / NO_REAUDIT**.
Modo: **PROGRAM_STATUS / READ_ONLY / NO_IMPLEMENTATION**. Fecha: 2026-10-28.
Alcance: consolidar en un solo registro todos los blockers reales que quedan antes del switch público V2.

**Esta revisión sustituye a `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_3.md`.** Todo el contenido de `R1_3` se conserva literalmente —sus nueve deltas, su manifiesto, sus decisiones y su `TOP_5_CRITICAL_PATH`— y se aplica **un solo delta posterior a su corte** (§0.11): la fila `BLK-FE-05` pasa de `IN_PROGRESS` a `CLOSED` con evidencia medida, por cierre del gate `V2_PUBLIC_LAUNCH_FRONTEND_P0_ACCESSIBILITY_AND_DISABLED_STATE_CLOSURE_R1`. Por primera vez desde `R1_2` **el pendiente del switch baja por una fila cerrada**, no por un cambio de razón. Se congelan y no se tocan: la separación Universo A / Universo B, la semántica de los seis estados, la clasificación `REPO_EVIDENCE_ONLY` y todas las decisiones ya cerradas.

**Lo que cambió en `R1_3`, y sigue siendo el estado del tablero:** la recon de backend **terminó** y su resultado es que **no hay backend V2 vivo** —`V2_LIVE_BACKEND_AVAILABLE = NO`—, la alarma del bucket `avatars public=true` quedó **desmentida** por medición viva, y el manifiesto forense demostró que el QA borrado **no destruyó implementación**: las piezas que faltan nunca tuvieron fuente canónica (§0.7–§0.10). `TOTAL_REGISTRY_ROWS` sigue en **36**.

**Lo que cambió en `R1_4`:** una fila cerrada. `CLOSED_ROWS` pasa de **2** a **3**, `IN_PROGRESS_ROWS` de **1** a **0** y `SWITCH_BLOCKERS_PENDING` de **29** a **28**. Nada más se movió: no entró ninguna fila, no se reabrió ninguna decisión, no cambió ningún nivel de evidencia de las filas de backend y el `TOP_5_CRITICAL_PATH` queda igual, porque `BLK-FE-05` nunca estuvo en él.

Este registro **no audita código**. El cierre de `BLK-FE-05` no lo decide este documento: lo decide la evidencia del gate citado, que se acepta tal como llegó. Aquí sólo se aplica el delta y se recalcula la aritmética leyendo las filas.

**Regla de evidencia de este registro:** los hallazgos derivados únicamente de migraciones o del repositorio **no se consideran estado vivo certificado**. Se clasifican `REPO_EVIDENCE_ONLY` hasta que exista medición del backend real. Ningún hallazgo de repositorio se ha subido de nivel por conveniencia.

---

# 0 · Salida ejecutiva

## 0.0 · Dos universos, una sola vez

La versión anterior de este registro mezclaba dos universos en el mismo bloque y de ahí salía una aritmética imposible: 34 filas activas, 29 de ellas con `PUBLIC_SWITCH_BLOCKER = YES`, y 13 cerrados. Los cerrados **no están dentro de esas filas**. Son referencias históricas.

| Universo | Qué contiene | Cuenta |
|---|---|---|
| **A · Filas activas del registro** (`TOTAL_REGISTRY_ROWS`) | 36 filas con los once campos y un estado cada una: 30 que bloquean el switch y 6 que no | `36` |
| **B · Referencias históricas cerradas** (`HISTORICAL_CLOSED_REFERENCES`) | 13 ítems ya cerrados, sin los once campos, que **no** se cuentan como filas y **no** se reabren | `13` |

`UNIVERSE_SEPARATION = ACTIVE_ROWS_36 + HISTORICAL_REFERENCES_13`. Nunca se suman en un total, y ningún bloque de este documento vuelve a presentar los 13 dentro de las filas activas.

**Regla de nombre:** no existe ninguna cifra llamada «total de blockers abiertos» que incluya referencias históricas. Desde `R1_2` el Universo A **sí** contiene filas cerradas —`CLOSED_ROWS = 3`—: un blocker que estaba activo, se cerró con evidencia y se queda en su universo para ver decrecer el pendiente. Eso no es lo mismo que las 13 referencias históricas del Universo B, que nunca fueron filas.

## 0.1 · Recuento por estado · universo A

```
TOTAL_REGISTRY_ROWS               = 36
OPEN_ROWS                         = 24
IN_PROGRESS_ROWS                  = 0
READY_FOR_VERIFICATION_ROWS       = 0
BLOCKED_BY_DEPENDENCY_ROWS        = 6
CLOSED_ROWS                       = 3
DEFERRED_POST_LAUNCH_ROWS         = 3
STATUS_SUM                        = 36
STATUS_SUM_EQUALS_TOTAL_REGISTRY_ROWS = YES
```

`24 + 0 + 0 + 6 + 3 + 3 = 36`. Estados mutuamente excluyentes: cada fila tiene exactamente uno, comprobado por script. Las tres filas cerradas son `BLK-FE-01`, `BLK-NOT-01` y `BLK-FE-05`, y **no** se trasladan al Universo B en esta revisión.

**`R1_3` no movió esta tabla; `R1_4` sí, y sólo por una fila.** `R1_3` no cerró ni creó nada (§0.10): la recon terminó y el manifiesto forense quedó registrado, pero ninguno de los dos cerró un blocker —`PREREQUISITE_00_STATUS = NOT_CLOSED`—. Lo que cambió entonces fue el **contenido** de siete filas y el **nivel de evidencia** de dos: `BLK-LIVE-00` y `BLK-LIVE-01` pasan de `REPO_EVIDENCE_ONLY` a `LIVE_BACKEND_MEASURED`. `R1_4` mueve una sola: `BLK-FE-05` de `IN_PROGRESS` a `CLOSED` (§0.11), y con eso `IN_PROGRESS_ROWS` queda en **0** por primera vez desde que existe la fila.

## 0.2 · Filtro del switch · subconjunto de universo A

```
PUBLIC_SWITCH_BLOCKER_YES_TOTAL   = 30
PUBLIC_SWITCH_BLOCKER_NO_TOTAL    = 6
OPEN_SWITCH_BLOCKERS              = 23
IN_PROGRESS_SWITCH_BLOCKERS       = 0
READY_SWITCH_BLOCKERS             = 0
BLOCKED_SWITCH_BLOCKERS           = 5
CLOSED_SWITCH_BLOCKERS            = 2
SWITCH_STATUS_SUM                 = 30
SWITCH_BLOCKERS_PENDING           = 28
```

`23 + 0 + 0 + 5 + 2 = 30`. Los seis `NO` son `BLK-NOT-01` (`CLOSED`), `BLK-NOT-02` (`OPEN`), `BLK-ADMIN-01`, `BLK-ASSIST-01` y `BLK-FE-04` (`DEFERRED_POST_LAUNCH`) y `BLK-PHOTO-03` (`BLOCKED_BY_DEPENDENCY`).

**`SWITCH_BLOCKERS_PENDING = 28` no coincide con el total de 30**, y eso es exactamente lo previsto en `R1_1`: hay **dos** filas del switch cerradas —`CLOSED_SWITCH_BLOCKERS = 2`, `BLK-FE-01` y `BLK-FE-05`—. `PENDING = 23 OPEN + 0 IN_PROGRESS + 0 READY + 5 BLOCKED = 28`, y `30 − 2 = 28`. El número que decide el switch es el pendiente; el total sólo dice de dónde venimos.

## 0.3 · Vistas de espera · no aditivas

```
WAITING_COUNTS_ARE_NON_ADDITIVE   = YES
WAITING_AGENT1                    = 3
WAITING_AGENT2                    = 15
WAITING_OWNER                     = 5
WAITING_EXTERNAL_LEGAL_CONTENT    = 2
```

Estas cuatro cifras son **vistas sobre el subconjunto del switch, no particiones congeladas**: se superponen entre sí y con `BLOCKED_BY_DEPENDENCY`, y no se suman para obtener el total. Tres son cubos accionables y la cuarta es un **atributo** que cruza estados. Dos vistas distintas, ambas verdaderas:

| Vista | Definición | Reparto |
|---|---|---|
| **Accionable ahora** (`WAITING_AGENT1`, `WAITING_AGENT2`, `WAITING_OWNER`) | De los 28 pendientes, quién puede mover el blocker **hoy**: estado `OPEN` o `IN_PROGRESS` | Agent 1 `3` · Agent 2 `15` · Owner `5` · suman `23` |
| **Dueño asignado** (las 30 del switch) | Quién es el dueño, tenga o no vía libre | Agent 1 `7` · Agent 2 `16` · Owner `5` · Externo `2` · suman `30` |

La diferencia entre las dos vistas son los cinco `BLOCKED_BY_DEPENDENCY` —dos de Agent 1 (`BLK-FE-02`, `BLK-FE-03`), uno de Agent 2 (`BLK-ACCEPT-01`) y dos externos (`BLK-LEG-C-01`, `BLK-LEG-D-01`)— y las dos filas del switch ya cerradas, `BLK-FE-01` y `BLK-FE-05`: `23 + 5 + 2 = 30`.

`WAITING_EXTERNAL_LEGAL_CONTENT = 2` **no es un cuarto cubo accionable: es un atributo**. Cuenta las filas del switch cuyo desbloqueo depende de contenido externo, estén en el estado que estén — hoy las dos están `BLOCKED_BY_DEPENDENCY`, porque nadie del programa puede empezarlas. Por eso coincide con `OWNER_VIEW_EXTERNAL = 2` y no con un hueco en la vista accionable: si se tratara como cubo, daría `0` y el tablero perdería las dos filas externas.

**Ninguna combinación de estas cuatro cifras da 28.** El reparto que sí suma es el de la vista de dueño asignado (`7 + 16 + 5 + 2 = 30`) y el de estados, contando las filas cerradas: `23 + 0 + 0 + 5 + 2 = 30`; sin ellas, los 28 pendientes son `23 + 0 + 0 + 5 = 28`.

## 0.4 · Resto del tablero

```
IN_PROGRESS_NOW                              = 0
REPO_ONLY_RISKS_REQUIRING_LIVE_CONFIRMATION  = 3
OWNER_DECISION_PENDING_COUNT                 = 4
LIVE_BACKEND_MEASURED_COUNT                  = 3
UNOWNED_ROWS                                 = 0
INVALID_STATUS                               = 0
INVALID_EVIDENCE_LEVEL                       = 0
EXCLUDED_BY_OWNER_DECISION                   = 5
HISTORICAL_CLOSED_REFERENCES                 = 13
SWITCH_BLOCKER_COUNT_RECONCILES              = YES
```

- `IN_PROGRESS_NOW = 0` — **ninguna fila del registro está en ejecución**: `BLK-FE-05`, la última, cerró en `R1_4` (§0.11). Sigue vigente la regla de `R1_2`: `IN_PROGRESS_NOW = IN_PROGRESS_ROWS`, sin sumandos manuales. Los trabajos que no son filas —el diseño de fuentes canónicas de Agent 2— no se cuentan aquí ni se numeran: se registran en §0.7 y §0.10.
- `REPO_ONLY_RISKS_REQUIRING_LIVE_CONFIRMATION = 3` — **baja de 5 a 3**: la recon midió `BLK-LIVE-00` y `BLK-LIVE-01`, que dejan de ser riesgo de repositorio. Quedan `BLK-LIVE-02` (edad), `BLK-LIVE-03` (moderación) y `BLK-ACCEPT-01` (recibo), que **no** pudieron medirse porque no hay backend V2 vivo contra el que medirlos.
- `OWNER_DECISION_PENDING_COUNT = 4` — `BLK-LEG-A-01`, `BLK-LEG-A-02`, `BLK-LEG-A-03` y `BLK-DEPLOY-02`. Las tres decisiones `X-1`, `X-2` y `X-4` del delta G **no eran filas** de este registro y no lo son ahora; su cierre se registra en §0.9 y se refleja en las filas que afectan.
- `LIVE_BACKEND_MEASURED_COUNT = 3` — `BLK-NOT-01` (ya lo era) más `BLK-LIVE-00` y `BLK-LIVE-01`.
- `EXCLUDED_BY_OWNER_DECISION = 5` — §12. Están fuera del universo A **y** fuera del B: no son filas ni cerrados, son exclusiones vigentes con condición de reapertura.
- `HISTORICAL_CLOSED_REFERENCES = 13` — universo B, §13. **Sigue siendo una lista cerrada de trece**: la recon terminada no entra ahí (`§0.7`), porque el Universo B no es un vertedero de gates cerrados, es el registro de trece ítems que nunca fueron filas.

## 0.5 · `TOP_5_CRITICAL_PATH`

Ordenado por lo que **realmente** impide el switch, no por duración.

| # | `BLOCKER_ID` | Por qué está en esta posición |
|---|---|---|
| 1 | `BLK-RULES-01` · `app.getRules` | Es condición de **existencia**, no de contenido. `WithRules` (`views.tsx:37-44`) envuelve cada ruta en un `ResourceView` sobre `app.getRules`: si esa operación no está, no hay una sola pantalla —ni siquiera `/entrar`. Está por encima de B1, que es la raíz que declara la hoja de ruta |
| 2 | `BLK-LIVE-00` · `V2_BACKEND_P0_NOT_AVAILABLE` | La recon lo midió y el resultado es peor que una sospecha: **no hay backend V2 vivo**. `capabilities.json` da `0/102`, `remoteCertification = false` y el runtime cae en `BACKEND_NOT_READY`. No bloquea código: bloquea **toda la evidencia** y hace que activar el frontend hoy no produzca un V2 funcional |
| 3 | `BLK-PHOTO-01` · 12 operaciones `photo.*` | Es la puerta de `_app`. La foto es obligatoria para completar la incorporación y la elegibilidad está atada a que esté lista: sin foto no hay un solo usuario elegible, y por tanto `/ahora` no tiene a quién mostrar |
| 4 | `BLK-AHORA-01` · `ahora.getSummary` | `/ahora` es el destino post-login por decisión del owner. Con el resumen sin certificar, el switch entrega a cada usuario en un panel muerto (`F-14`). Es el blocker que convierte todo lo demás en inútil aunque funcione |
| 5 | `BLK-LEG-A-01` · 8 decisiones del owner | Ningún esfuerzo de código lo mueve. Bloquea la redacción de los tres documentos obligatorios, y con ellos la aceptación que el propio producto exige para dejar entrar. Un backend perfecto con «Texto vigente en preparación» sigue sin poder abrir |

**El orden se invirtió en un punto, y no en el top 5.** `photo_invalidate_on_block_trg` depende de `public.blocks`, así que `BLK-SAFETY-01` precede al reveal de foto (`BLK-PHOTO-02`) y no al revés. El orden `B2 (foto) → … → B9 (safety)` de la hoja de ruta queda superado en ese tramo: la foto no está completa como P0 reconstruible mientras falte safety. Ver §14, hallazgo 10.

**Fuera del top 5 por leverage, pero primero por duración:** `BLK-CHAT-01` (chat privado: 6 operaciones más realtime, consentimiento, idempotencia y limpieza de sesión). Es el tramo más largo de la ruta crítica y el que decide la fecha, no el orden.

## 0.6 · Delta de `R1_2` · `STATUS_SYNC_EVENTS_APPLIED = 6` · histórico

Seis eventos ocurridos después del corte de `R1_1`, y nada más. Se conservan aquí como registro de lo que se aplicó entonces; el delta de esta revisión está en §0.7–§0.10.

| # | Evento | Fila | Antes | Después | Fuente |
|---|---|---|---|---|---|
| 1 | `V2_PUBLIC_LAUNCH_FRONTEND_P0_IMPLEMENTATION_PHASE1_R1` cerrado | `BLK-FE-01` | `IN_PROGRESS` | **`CLOSED`** · `CODE_MEASURED` | 12/12 T-A implementadas · 61 literales CP aplicados · typecheck limpio · 572/572 tests · build fail-closed PASS · SEO release guard PASS · worker smoke PASS |
| 2 | Nuevo trabajo de Agent 1 | `BLK-FE-05` (nueva) | — | `IN_PROGRESS` | `V2_PUBLIC_LAUNCH_FRONTEND_P0_VISUAL_AND_HIDDEN_SURFACE_ACCEPTANCE_R1`. **No se cierra hasta que llegue la evidencia** |
| 3 | Fix diferencial de notificaciones ejecutado | `BLK-NOT-01` | `BLOCKED_BY_DEPENDENCY` | **`CLOSED`** · `LIVE_BACKEND_MEASURED` | Production POSTRUN `51/51`, `complete = YES`, `failures = 0`, `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_POSTRUN_VERIFIED`; R6 `72/72`, `complete = YES`, `failures = 0` |
| 4 | Alcance de notificaciones corregido | `BLK-NOT-02` | `OPEN` | `OPEN` (sin cambio de estado) | La afirmación «ninguna de las 8 operaciones está certificada» queda **superada** por el subconjunto P0 certificado; se corrige la descripción, no el estado |
| 5 | Promesa de foto en el frontend | `BLK-PHOTO-03` (nueva) | — | `BLOCKED_BY_DEPENDENCY` · switch `NO` | Copy equivalente a «Tu foto se ve desenfocada» y «Tú decides a quién mostrarla», con evidencia de la promesa `CONDITIONAL_ON_LIVE_BACKEND_CERTIFICATION` —calificador, no octavo nivel— |
| 6 | Medición de backend en curso | `BLK-LIVE-00..03` | `OPEN` | `OPEN` (sin cambio de estado) | `V2_PUBLIC_LAUNCH_LIVE_BACKEND_IDENTITY_AND_PHOTO_PRIVACY_RECON_R1`, `IN_PROGRESS`: sólo se anota el trabajo, **no se anticipa ningún resultado** |

**Estado de aquella medición, a fecha de este documento: terminada.** El evento 6 describía un trabajo en vuelo; ya no lo está. Su resultado está en §0.7 y cambió dos niveles de evidencia. Nada de lo que se dijo entonces se reinterpretó: se completó.

**Notificaciones: qué se certificó y qué no.** `PRODUCTION_NOTIFICATIONS_P0_LAUNCH_SUBSET_CERTIFIED` — **no** `PRODUCTION_FULLY_CERTIFIED`. Los únicos productores que quedaron `BLOCKED` son `opin_reply` y la familia `essence_reply / like / repost`, que es coherente con `OPIN = HIDE_UNTIL_READY` y `ESENCIAS = HIDE_UNTIL_READY`: se bloquean porque el módulo del que dependen está oculto por decisión, no porque el sustrato falle. Rollback: `NOT_REQUIRED / DO_NOT_EXECUTE`.

**Lo que aquel delta no tocó.** Universo A / Universo B (§0.0), los seis estados y su semántica, el `TOP_5_CRITICAL_PATH`, la clasificación `REPO_EVIDENCE_ONLY` y todas las decisiones ya cerradas. Las dos filas cerradas **se quedan en el Universo A**: no se trasladan a las referencias históricas, para poder ver cómo baja el pendiente.

## 0.7 · Recon de backend terminada · `BACKEND_RECON_SYNCED = YES`

Trabajo **cerrado**, y ya no está «en curso»: `V2_PUBLIC_LAUNCH_LIVE_BACKEND_IDENTITY_AND_PHOTO_PRIVACY_RECON_R1`.
Veredicto aceptado: `V2_LIVE_BACKEND_AND_PHOTO_PRIVACY_RECON_BLOCKER_FOUND`.

```
PHOTO_PRIVACY_P0_BLOCKER_CONFIRMED = NO
PREREQUISITE_00_STATUS             = NOT_CLOSED
V2_LIVE_BACKEND_AVAILABLE          = NO
PRODUCTION_CHANGED                 = NO
QA_CHANGED                         = NO
LIVE_V2_QA_AVAILABLE               = NO
```

| Hecho medido | Resultado | Filas que toca |
|---|---|---|
| Bucket `avatars public=true` del repositorio | **`REPO_EVIDENCE_NOT_LIVE`**: ese bucket no existe en los backends medidos. Producción sólo mostró `user-media`, privado. La fuga concreta queda `DISPROVEN_AS_LIVE_STATE` | `BLK-LIVE-01` (A descartada, B abierta) |
| Backend V2 vivo | **No existe.** `V2_LIVE_BACKEND_AVAILABLE = NO`: `capabilities.json` da `0/102`, `remoteCertification = false` y el runtime cae en `BACKEND_NOT_READY` | `BLK-LIVE-00` |
| Producción `uvggszuvxdrdbaaedqyr` | Substrato **legacy/parcial**. El frontend V2 apunta ahí, pero activarlo hoy **no produce un V2 funcional** | `BLK-LIVE-00` |
| QA temporal `lbabocnkvdxjuddbaaarn` | **NXDOMAIN** durante la recon. Desaparecido | `BLK-LIVE-00` |
| QA antiguo `tjigzcyoogmvdkivypym` | No disponible | `BLK-LIVE-00` |

**Nada de esto se convirtió en una fila nueva.** `V2_BACKEND_P0_NOT_AVAILABLE` es el nombre operativo de `BLK-LIVE-00`, que ya existía: la recon lo ascendió de sospecha a medición, no se duplicó. Y la desaparición de QA **no es pérdida irreversible** — el manifiesto forense de §0.8 demuestra que no se destruyó implementación (ver §0.8), y por eso vive dentro de `BLK-LIVE-00` y no como blocker propio.

## 0.8 · Manifiesto forense del sustrato canónico · `CANONICAL_MANIFEST_SYNCED = YES`

Gate aceptado: `V2_CANONICAL_BACKEND_SUBSTRATE_HAS_MISSING_SOURCE`.

```
TOTAL_BACKEND_ARTIFACTS          = 242
SQL_ARTIFACTS                    = 238
NON_SQL_SOURCE_ARTIFACTS         = 4
P0_REQUIRED_ARTIFACTS            = 11
P0_REQUIRED_APPLICATION_ARTIFACTS = 8
P0_REQUIRED_VERIFIER_ARTIFACTS   = 3
SUPERSEDED_ARTIFACTS             = 11
CANONICAL_SOURCE_MISSING_COUNT   = 8
TOTAL_REQUIRED_TABLES            = 15
TOTAL_REQUIRED_FUNCTIONS         = 36
TOTAL_REQUIRED_BUCKETS           = 5
```

**Lo que el manifiesto demuestra, y lo que no.**

- `QA_DELETION_DATA_LOSS = NONE`: borrar el QA **no destruyó implementación existente**. Las piezas que faltan nunca tuvieron fuente canónica terminada. Es la diferencia entre un incendio y un edificio que nunca se levantó.
- `PHOTO_PIPELINE_RECONSTRUCTABLE = YES`: el pipeline de foto se puede reconstruir desde lo que queda. No es un blocker de diseño, es un blocker de implementación.
- `APP_GETRULES_RECONSTRUCTABLE = NO`: **el top-1 del registro no se reconstruye**. `app.getRules` hay que diseñarlo y escribirlo desde cero, no recuperarlo. Esto es lo que hace que el delta H sea trabajo de diseño y no de arqueología.
- `P0_BACKEND_FULLY_RECONSTRUCTABLE = NO` y `CANONICAL_SOURCE_MISSING_COUNT = 8`: ocho capacidades P0 no tienen fuente canónica. **No** es una fila nueva: esas ocho capacidades **ya son filas** (`BLK-RULES-01`, `BLK-AUTH-01`, `BLK-PHOTO-01`, `BLK-ONB-01`, `BLK-CHAT-01`, `BLK-REQ-01`, `BLK-SAFETY-01` y el resto del grafo P0). Crear una novena fila «faltan fuentes» duplicaría exactamente el trabajo que esas filas ya miden.

## 0.9 · Decisiones del owner cerradas · `OWNER_DECISIONS_SYNCED = 3`

Dejan de estar pendientes. **No eran filas de este registro y no se convierten en filas ahora**: se aplican sobre las filas que ya existen.

| Decisión | Valor cerrado | Filas afectadas |
|---|---|---|
| `X-1` | `APP_GETRULES = P0_REQUIRED`. No es opcional en el frontend | `BLK-RULES-01` |
| `X-2` | `ONBOARDING_AUTHORITY = CURRENT_V2_CONTRACT_FIRST`. Flujo `AUTH_CONFIRMATION → AGE_POLICY_AND_NORMS_ACCEPTANCE → MANDATORY_PHOTO → ONBOARDING_COMPLETE → /ahora`, con **recibo persistido** y **una sola definición canónica de elegibilidad** | `BLK-ONB-01`, `BLK-ACCEPT-01` |
| `X-4` | `SAFETY.* = P0_REQUIRED` y `REQUESTS.* = P0_REQUIRED`: `block`, `report`, solicitudes list/create/accept/reject, la relación necesaria para el chat privado y el bloqueo cruzado | `BLK-SAFETY-01`, `BLK-REQ-01` |

`OWNER_DECISION_PENDING_COUNT` sigue en **4** y no baja por esto: las cuatro filas con nivel `OWNER_DECISION_PENDING` son `BLK-LEG-A-01`, `BLK-LEG-A-02`, `BLK-LEG-A-03` y `BLK-DEPLOY-02`, que son decisiones jurídicas y de superficie, no estas tres. Lo que cambia es que `X-1`, `X-2` y `X-4` **ya no pueden seguir apareciendo como pendientes en ningún documento del programa**.

## 0.10 · Delta aplicado · `STATUS_DELTA_EVENTS_APPLIED = 9`

Nueve deltas posteriores al corte de `R1_2`, uno por cada letra del encargo. Ninguno se infiere; ninguno se reauditó.

| # | Delta | Filas tocadas | Antes | Después |
|---|---|---|---|---|
| 1 | **A** · recon terminada, veredicto `..._BLOCKER_FOUND` | `BLK-LIVE-00..03` | `REPO_EVIDENCE_ONLY` · «en medición» | `BLK-LIVE-00` y `BLK-LIVE-01` pasan a `LIVE_BACKEND_MEASURED`; `-02` y `-03` siguen `REPO_EVIDENCE_ONLY` porque no hay backend contra el que medirlas |
| 2 | **B** · falso positivo `avatars public=true` | `BLK-LIVE-01` | «posible bucket público vivo» | `DISPROVEN_AS_LIVE_STATE`; se separa A (fuga descartada) de B (pipeline y reveal sin certificar) |
| 3 | **C** · QA V2 desapareció | `BLK-LIVE-00` | Medido sólo en Producción | `LIVE_V2_QA_AVAILABLE = NO`: `lbabocnkvdxjuddbaaarn` NXDOMAIN, `tjigzcyoogmvdkivypym` no disponible. Blocker de ejecución, **no** pérdida irreversible |
| 4 | **D** · Producción no es backend V2 completo | `BLK-LIVE-00` | «no se sabe qué esquema sirve» | `V2_BACKEND_P0_NOT_AVAILABLE`, switch `YES`, ya representada: `0/102` capacidades y `BACKEND_NOT_READY` |
| 5 | **E** · manifiesto forense | `BLK-RULES-01`, `BLK-PHOTO-01` | «falta implementación» | `APP_GETRULES_RECONSTRUCTABLE = NO`, `PHOTO_PIPELINE_RECONSTRUCTABLE = YES`, `QA_DELETION_DATA_LOSS = NONE` (§0.8) |
| 6 | **F** · dependencia safety → photo | `BLK-PHOTO-02`, `BLK-SAFETY-01` | Safety después de foto | `photo_invalidate_on_block_trg` depende de `public.blocks`: **safety precede al reveal** |
| 7 | **G** · decisiones `X-1`, `X-2`, `X-4` | `BLK-RULES-01`, `BLK-ONB-01`, `BLK-ACCEPT-01`, `BLK-SAFETY-01`, `BLK-REQ-01` | `OWNER_DECISION_PENDING` implícito | Cerradas y aplicadas (§0.9) |
| 8 | **H** · trabajo actual de Agent 2 | `BLK-RULES-01`, `BLK-PHOTO-01`, `BLK-ONB-01` | Sin carril de diseño | `V2_P0_MISSING_BACKEND_CAPABILITIES_CANONICAL_DESIGN_R1`, `IN_PROGRESS`: **ninguna capacidad se marca implementada** |
| 9 | **I** · Agent 1 | `BLK-FE-05` | `IN_PROGRESS` | `IN_PROGRESS` (sin cambio, por instrucción): no se cierra hasta que llegue la evidencia |

**Trabajo en curso de Agent 2, sin fila propia.** `V2_P0_MISSING_BACKEND_CAPABILITIES_CANONICAL_DESIGN_R1` está `IN_PROGRESS` y su objetivo es diseñar la **fuente canónica reproducible** de las ocho capacidades P0 que no la tienen. No crea filas, no cambia estados y **no marca ninguna capacidad como implementada**: diseñar la fuente no es implementarla. Por eso no aparece en `IN_PROGRESS_NOW`, que mide filas y no trabajos: en `R1_3` esa cifra era `1` y medía sólo `BLK-FE-05`; en `R1_4` es `0` porque esa fila cerró (§0.11).

**Lo que este delta NO toca.** Universo A / Universo B, los seis estados y su semántica, el verificador de `R1_3` —que se conserva sin modificar y sigue pasando sobre `R1_3`—, la clasificación `REPO_EVIDENCE_ONLY` como principio, y las decisiones ya cerradas. **En `R1_3` no se cerró ninguna fila y no se creó ninguna**: el pendiente del switch quedó en 29 y se midió con el mismo denominador que en `R1_2`. Un delta que engorda el registro no es un delta, es contaminación documental.

## 0.11 · Delta de `R1_4` · `R1_4_STATUS_DELTA_EVENTS_APPLIED = 1`

Un solo delta posterior al corte de `R1_3`. Se aplica tal como llegó, sin reauditar el trabajo que lo cierra: este registro no vuelve a medir el frontend.

| # | Delta | Fila tocada | Antes | Después |
|---|---|---|---|---|
| 1 | **Cierre de la aceptación visual y de estados deshabilitados** · `V2_PUBLIC_LAUNCH_FRONTEND_P0_ACCESSIBILITY_AND_DISABLED_STATE_CLOSURE_R1`, aceptado por el owner | `BLK-FE-05` | `IN_PROGRESS` · `CODE_MEASURED` | `CLOSED` · `CODE_MEASURED` |

**Qué evidencia lo cierra**, y qué no. Cierra dos defectos P0 medidos en el gate anterior de aceptación visual: el contraste AA insuficiente —15 clases, 59 instancias, 24 páginas medidas por CDP, corregidas con los tokens que ya existían y sin mover la paleta— y el selector de foto deshabilitado sin explicación —ahora con copy aprobado, asociado por `aria-describedby` al botón y al `input`, y presente en el árbol de accesibilidad—. Con el cierre: 0 fallos AA de producto, typecheck limpio, 573/573 tests, build fail-closed PASS y la guarda de release SEO idéntica al baseline.

No cierra nada más. Es un cierre de **implementación medida**, no de aceptación con identidad real: el frontend no se probó contra un backend vivo, porque `BLK-LIVE-00` sigue diciendo que no hay ninguno. Los títulos de OPIN y Esencias siguen `DEFER_UNTIL_FEATURE_REOPEN`, y la aceptación de 14 pasos con identidad real no se tocó.

**Aritmética del delta.** `CLOSED_ROWS 2 → 3` · `IN_PROGRESS_ROWS 1 → 0` · `CLOSED_SWITCH_BLOCKERS 1 → 2` · `IN_PROGRESS_SWITCH_BLOCKERS 1 → 0` · `SWITCH_BLOCKERS_PENDING 29 → 28` · `WAITING_AGENT1 4 → 3` · `IN_PROGRESS_NOW 1 → 0`. `TOTAL_REGISTRY_ROWS` sigue en **36**: quinta vez consecutiva que no entra ni sale ninguna fila.

---

# 1 · Vocabulario: siete niveles de evidencia, seis estados

**Niveles de evidencia.** Sólo estos siete. Un hallazgo no se sube de nivel por repetición.

| Nivel | Significado |
|---|---|
| `LIVE_BACKEND_MEASURED` | Medido contra el backend real en modo lectura, con resultado registrado |
| `QA_CERTIFIED` | Ejecutado y certificado en el entorno de QA, con evidencia archivada |
| `CODE_MEASURED` | Leído en el código o en el manifiesto del árbol canónico; describe lo que el producto **haría** |
| `REPO_EVIDENCE_ONLY` | Derivado de migraciones o del repositorio. **No es estado vivo.** Requiere medición antes de afirmarse |
| `PRODUCT_DECISION` | Se sostiene en una decisión ya tomada del owner, no en una medición |
| `OWNER_DECISION_PENDING` | El hallazgo **es** una decisión que falta |
| `EXTERNAL_CONTENT_PENDING` | El cierre depende de contenido producido fuera del programa |

**Estados.** Sólo estos seis: `OPEN` · `IN_PROGRESS` · `READY_FOR_VERIFICATION` · `BLOCKED_BY_DEPENDENCY` · `CLOSED` · `DEFERRED_POST_LAUNCH`.

Cada fila del universo A lleva **exactamente uno**. `CLOSED` es un estado válido del vocabulario y hoy lo usan **tres** filas —`BLK-FE-01`, `BLK-NOT-01` y `BLK-FE-05`—; los trece ítems cerrados del programa que están en el universo B son referencias históricas y nunca fueron filas. Una fila activa que se cierra pasa a `CLOSED_ROWS` y sale de `SWITCH_BLOCKERS_PENDING`.

**Regla de mezcla:** un blocker backend no puede figurar como `CLOSED` por una migración. Como máximo, `READY_FOR_VERIFICATION` con `REPO_EVIDENCE_ONLY`.

**Nota sobre los documentos aceptados.** Los tres `CORRECTION-01..03` del handoff legal (`V2_PUBLIC_LAUNCH_LEGAL_BACKEND_CONFIRMATION_HANDOFF_R1` §7) describen el esquema **del repositorio**: bucket `avatars` público, `profiles.age smallint`, escalera de sanciones no uniforme y rol de moderador obtenible por recompensa. Bajo la regla de hoy **no son estado vivo**: se registran como `REPO_EVIDENCE_ONLY` en `BLK-LIVE-01`, `BLK-LIVE-02` y `BLK-LIVE-03`. No se reabren los documentos aceptados para reescribirlos; el registro es el que corrige el nivel.

---

# 2 · Identidad y sesión · B1

### `BLK-AUTH-01` · Seis operaciones `auth.*` sin certificar

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-AUTH-01` |
| `AREA` | Identidad y sesión (B1) |
| `DESCRIPTION` | `auth.getState`, `signIn`, `signUp`, `signOut`, `requestRecovery`, `completeRecovery` (6 ops) y `realtime.auth` figuran como `AVAILABLE_AFTER_BOUNDED_FIX`. Falta provider V2, configuración de callbacks, confirmación y recuperación, y certificación `Result` por operación |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | Ninguna. Es la raíz del grafo de operaciones |
| `WHAT_CLOSES_IT` | Cada una de las 6 operaciones devuelve `Result` conforme en éxito inducido, error inducido y reintento idempotente; `realtime.auth` cierra la suscripción en `signOut`; las pantallas dejan de recibir `BACKEND_NOT_READY` |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_AUTH_OPERATIONS_CERTIFICATION_R1` |
| `NOTES` | Aquí **no** entra la migración de cuentas V1: `RE_REGISTER_IN_V2` la eliminó del plan. Tampoco hay modo invitado (`NO_GUEST_PARTICIPATION_IN_V2`) |

### `BLK-AUTH-02` · No existe operación de confirmación de correo

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-AUTH-02` |
| `AREA` | Identidad y sesión (B1) |
| `DESCRIPTION` | El manifiesto no contiene ninguna operación de confirmación de correo, y `/auth/callback` puede quedarse esperando sin error ni salida (`F-05`). Es un hueco de contrato, no de certificación |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-AUTH-01` |
| `WHAT_CLOSES_IT` | O bien una operación de confirmación en el contrato con su certificación, o bien una decisión explícita de que el alta no requiere confirmación — con el estado de UI correspondiente y `F-04`/`F-05` cerrados |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_AUTH_EMAIL_CONFIRMATION_OPERATION_R1` |
| `NOTES` | No se resuelve «certificando»: primero hay que decidir si la confirmación es requisito de alta. Con `RE_REGISTER_IN_V2` la cuenta es nueva y el correo sin verificar es un vector de suplantación |

---

# 3 · Foto · B2

### `BLK-PHOTO-01` · Doce operaciones `photo.*` sin implementar

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-PHOTO-01` |
| `AREA` | Foto obligatoria, blur y reveal (B2) |
| `DESCRIPTION` | Las 12 operaciones `photo.*` más `realtime.reveal` están `NOT_IMPLEMENTED_YET`. No hay procesamiento físico, versionado, variantes, dominio de reveal ni puerto autenticado de bytes. Existe diseño (`NITRO_SHARP_DESIGN.md` y dos migraciones en `preserved/agent1-auth-profile-photo-20261025/`), no implementación |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-AUTH-01` |
| `WHAT_CLOSES_IT` | Las 12 operaciones certificadas; ninguna vista puede mostrar un original sin reveal autorizado; el bucket privado no sirve bytes sin sesión autorizada; el reintento no duplica variantes |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_P0_MISSING_BACKEND_CAPABILITIES_CANONICAL_DESIGN_R1` (diseño, `IN_PROGRESS`) → `V2_AGENT2_PHOTO_PIPELINE_IMPLEMENTATION_R1` |
| `NOTES` | Es el blocker de mayor superficie del programa y la puerta de `_app`. La foto no se puede desactivar para lanzar antes: `ONB-01` ata la elegibilidad a que esté lista. **`PHOTO_PIPELINE_RECONSTRUCTABLE = YES`** (§0.8): se puede reconstruir desde lo que queda, así que es un blocker de implementación, no de diseño perdido. No está completo como P0 mientras falte `BLK-SAFETY-01` (delta F) |

### `BLK-PHOTO-02` · El reveal no tiene contrapartida en el backend

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-PHOTO-02` |
| `AREA` | Foto obligatoria, blur y reveal (B2) |
| `DESCRIPTION` | El contrato expone `canOpenOriginal` y `revealState` por espectador; no existe dominio de reveal por versión ni concesión que los sostenga. Por `D-08 = A`, esto se **construye**, no se añade una guarda |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-PHOTO-01` y **`BLK-SAFETY-01`**: `photo_invalidate_on_block_trg` depende de `public.blocks` |
| `WHAT_CLOSES_IT` | Concesión por versión y por espectador, con pedido, aceptación y revocación verificables; un intento de leer el original sin concesión falla del lado del servidor y queda registrado; y la invalidación al bloquear funciona, lo que exige que `public.blocks` exista antes |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_REVEAL_DOMAIN_IMPLEMENTATION_R1` |
| `NOTES` | `D-08 = A` está condicionada a `BC-01..08`. **Dependencia invertida (delta F):** el orden de la hoja de ruta ponía safety después de foto; `photo_invalidate_on_block_trg` depende de `public.blocks`, así que **safety precede al reveal**. La foto **no** se marca como P0 reconstruible completa mientras safety no exista, aunque el pipeline sea `PHOTO_PIPELINE_RECONSTRUCTABLE = YES` |

### `BLK-PHOTO-03` · La promesa de la foto espera a un backend que no existe

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-PHOTO-03` |
| `AREA` | Foto obligatoria, blur y reveal (B2) · promesa de producto |
| `DESCRIPTION` | El frontend de fase 1 aplica el copy aprobado de la foto: «Tu foto se ve desenfocada.» y «Tú decides a quién mostrarla.» Ambas frases afirman hechos del backend —original privado, derivado desenfocado servido por defecto, reveal por espectador— que **no existen hoy en ningún entorno**: no se confirmó fuga pública, pero tampoco hay backend V2 vivo que certifique blur ni reveal. El pipeline de foto es reconstruible y el reveal depende de safety, aún no implementado |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `BLOCKED_BY_DEPENDENCY` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-PHOTO-01`, `BLK-PHOTO-02`, `BLK-SAFETY-01` |
| `WHAT_CLOSES_IT` | Un backend V2 construido y certificado donde el original sea privado, el blur sea el derivado por defecto y el reveal sea por espectador. Si eso se cumple, esta fila cierra y el copy se queda; si no, **se convierte en blocker P0 del lanzamiento** y el copy no puede publicarse así |
| `PUBLIC_SWITCH_BLOCKER` | `NO` |
| `NEXT_GATE` | `V2_AGENT2_PHOTO_PIPELINE_IMPLEMENTATION_R1` → `V2_PUBLIC_LAUNCH_LIVE_BACKEND_IDENTITY_AND_PHOTO_PRIVACY_RECON_R1` (repetición sobre backend vivo) |
| `NOTES` | La pregunta ya **no** es si `avatars` live era público: esa parte se midió y se descartó (`DISPROVEN_AS_LIVE_STATE`, §0.7). Evidencia de la promesa: `CONDITIONAL_ON_BACKEND_IMPLEMENTATION_AND_CERTIFICATION`. **No es un octavo nivel** —el vocabulario de §1 está congelado y el `EVIDENCE_LEVEL` sigue siendo `CODE_MEASURED`—: es un calificador, y dice que lo medido es el texto, no el hecho. **No se trata como hecho vivo.** Es `NO` sólo mientras siga siendo una promesa retirable: el día que el copy se publique con la superficie visible sin certificación, entra al switch |

### `BLK-LIVE-01` · almacenamiento de foto: fuga descartada, garantía pendiente

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-LIVE-01` |
| `AREA` | Estado vivo medido · almacenamiento de foto |
| `DESCRIPTION` | **A · fuga por `avatars public=true`: `DISPROVEN_AS_LIVE_STATE`.** El repositorio declaraba ese bucket público; la medición viva determinó `REPO_EVIDENCE_NOT_LIVE`: el bucket no existe en los backends medidos y Producción sólo mostró `user-media`, privado. **B · pipeline de foto y reveal: sigue abierto.** No existe backend V2 vivo que garantice original privado, derivados, blur, URLs firmadas ni reveal por espectador, y el reveal además no está implementado (`BLK-PHOTO-02`) |
| `EVIDENCE_LEVEL` | `LIVE_BACKEND_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-LIVE-00` |
| `WHAT_CLOSES_IT` | Que exista un backend V2 y que, al medirlo, el bucket sea privado, el original no se sirva sin autorización, el blur sea el derivado por defecto y existan URLs firmadas. **No se cierra** con una migración ni con la desaparición de un bucket que nunca existió |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_PHOTO_PIPELINE_IMPLEMENTATION_R1` → `V2_LIVE_PHOTO_STORAGE_PRIVACY_VERIFICATION_R1` |
| `NOTES` | **La parte A se descarta y no debe volver a aparecer como riesgo vivo** en ningún documento del programa: no hay afirmación de bucket público sostenible. La parte B es la que queda, y su cierre es de implementación y certificación, no de arqueología —`PHOTO_PIPELINE_RECONSTRUCTABLE = YES`—. `BLK-PHOTO-03`, la promesa del blur y del reveal, depende de esta fila |

---

# 4 · Reglas, incorporación y edad · B3

### `BLK-RULES-01` · `app.getRules` sin implementar

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-RULES-01` |
| `AREA` | Reglas versionadas (B3) · transversal a toda ruta |
| `DESCRIPTION` | `app.getRules` está `NOT_IMPLEMENTED_YET` y `WithRules` (`views.tsx:37-44`) envuelve la ruta completa en un `ResourceView` sobre él. No es un dato que falte en una pantalla: es la condición de existencia de `/entrar`, `/ahora` y de todas las demás |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-AUTH-01` para el actor; ninguna para implementar la operación |
| `WHAT_CLOSES_IT` | `app.getRules` certificada con revisión de reglas y de política versionada, y una ruta que renderiza sin `BACKEND_NOT_READY` con las reglas presentes. **Hay que diseñarla y escribirla**, no recuperarla: `APP_GETRULES_RECONSTRUCTABLE = NO` (§0.8) |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_P0_MISSING_BACKEND_CAPABILITIES_CANONICAL_DESIGN_R1` (diseño, `IN_PROGRESS`) → `V2_AGENT2_RULES_OPERATION_CERTIFICATION_R1` |
| `NOTES` | **Hallazgo de consolidación:** la hoja de ruta pone B1 como raíz. En el código, `app.getRules` está por encima: faltando B1 no hay sesión, pero faltando `app.getRules` no hay ni formulario de entrada. Los dos son raíz; este se lista primero porque no tiene sustituto. **X-1 cerrada** (§0.9): `APP_GETRULES = P0_REQUIRED` y **no** es opcional en el frontend — no cabe degradarla a función opcional para lanzar antes. Y no hay fuente canónica que restaurar: es la pieza que hace esto diseño y no arqueología |

### `BLK-ONB-01` · Incorporación y elegibilidad sin implementar

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-ONB-01` |
| `AREA` | Incorporación (B3) |
| `DESCRIPTION` | `onboarding.getState` y `onboarding.complete` están `NOT_IMPLEMENTED_YET`, y la elegibilidad está atada a foto lista. La pantalla exige `state.canComplete` más `state.photoVersion` para dejar completar (`incorporacion/index.tsx:80`) |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-PHOTO-01`, `BLK-RULES-01` |
| `WHAT_CLOSES_IT` | `getState` devuelve etapas reales (`auth_confirmation`, `photo`, `blocked`, `processing`, `complete`); `complete` exige la versión de foto esperada y rechaza una obsoleta; el usuario llega a `stage = complete` y desde ahí a `/ahora`. El flujo es el de `X-2` y **debe dejar recibo persistido** |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_ONBOARDING_ELIGIBILITY_R1` |
| `NOTES` | `B2 → B3` es la única serialización forzada del plan. Construirlos en paralelo obliga a rehacer uno. `F-08` (activar la foto no navega) es frontend (`BLK-FE-02`), no esta fila. **X-2 cerrada** (§0.9): `ONBOARDING_AUTHORITY = CURRENT_V2_CONTRACT_FIRST`, flujo `AUTH_CONFIRMATION → AGE_POLICY_AND_NORMS_ACCEPTANCE → MANDATORY_PHOTO → ONBOARDING_COMPLETE → /ahora`, con **una sola definición canónica de elegibilidad**. Que haya dos definiciones —una en el contrato y otra en el esquema— es exactamente el defecto que esta fila tiene que no permitir |

### `BLK-LIVE-02` · `AGE_DATA_MODEL_LIVE_STATE_UNCONFIRMED`

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-LIVE-02` |
| `AREA` | Estado vivo no confirmado · modelo de edad |
| `DESCRIPTION` | El contrato V2 sólo tiene una atestación booleana de mayoría de edad; el esquema del repositorio tiene además `profiles.age smallint check (18..120)` y `show_age boolean`. No hay medición que diga cuál de los dos modelos está desplegado, ni si la edad numérica se recoge alguna vez |
| `EVIDENCE_LEVEL` | `REPO_EVIDENCE_ONLY` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-LIVE-00` |
| `WHAT_CLOSES_IT` | Verificación de sólo lectura de columnas efectivas, política de lectura, quién escribe, si existe valor distinto de nulo y quién puede leerlo. Con eso, `D-01` (atestación frente a dato) queda confirmada o contradicha |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_LIVE_AGE_DATA_MODEL_VERIFICATION_R1` |
| `NOTES` | Consecuencia directa: mientras no se mida, la privacidad **no puede** escribir «no guardamos tu edad», y el aviso de `/normas-comunidad` («sólo la usamos para verificar mayoría de edad») describe un tratamiento que V2 no realiza. **La recon no pudo cerrarla** —`V2_LIVE_BACKEND_AVAILABLE = NO`—: no hay backend V2 cuyo modelo de edad leer. Deja de ser riesgo de repositorio para convertirse en consecuencia de `BLK-LIVE-00` |

### `BLK-WELCOME-01` · La bienvenida social P0 no tiene carril

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-WELCOME-01` |
| `AREA` | Incorporación social (bienvenida) |
| `DESCRIPTION` | El requisito P0 de bienvenida y onboarding social no lo implementa ningún agente: Agent 3 sólo entrega el estado de elegibilidad. El paquete está aprobado y preservado (39 archivos) y en producción sigue apagado |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT1` |
| `DEPENDENCY` | `BLK-ONB-01` (elegibilidad), `BLK-AHORA-01` (destino) |
| `WHAT_CLOSES_IT` | Agent 1 implementa la bienvenida sobre el estado de elegibilidad que ya recibe; Agent 2 aporta lo que el modelo requiera. Con eso, la bienvenida deja de ser un paquete preservado y pasa a ser una superficie del lanzamiento |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT1_WELCOME_ELIGIBILITY_IMPLEMENTATION_R1` |
| `NOTES` | **Hallazgo de consolidación:** está declarado P0 en su propio gate y **no aparece en la hoja de ruta B1–B10 ni en el handoff de Agent 1**. Se registra como blocker de switch por su propia declaración; si el owner lo reclasifica, esta fila es la que hay que mover, no un documento disperso. Restricción vigente: `presence_state` no autoriza clasificar participantes ni la elegibilidad de quien saluda |

---

# 5 · Perfil, Ahora, Salas, Chat, Solicitudes y Seguridad · B4–B9

### `BLK-PROF-01` · Perfil y privacidad en `AVAILABLE_AFTER_BOUNDED_FIX`

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-PROF-01` |
| `AREA` | Perfil y privacidad (B4) |
| `DESCRIPTION` | Las operaciones de perfil propio y de ajustes de privacidad figuran como `AVAILABLE_AFTER_BOUNDED_FIX`. `ProfilePatch` sólo admite nombre, bio y ciudad: no hay operación de baja de cuenta ni de exportación |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-AUTH-01` |
| `WHAT_CLOSES_IT` | Perfil propio certificado con allowlist de campos, y los ajustes de privacidad que el producto anuncia aplicados del lado del servidor |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_PROFILE_PRIVACY_CERTIFICATION_R1` |
| `NOTES` | B4 está en la ruta crítica porque B6, B7 y B8 proyectan identidad: sin perfil seguro, el resto muestra datos sin allowlist |

### `BLK-AHORA-01` · `/ahora` no puede renderizarse

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-AHORA-01` |
| `AREA` | Ahora (B5) |
| `DESCRIPTION` | `ahora.getSummary` está `NOT_IMPLEMENTED_YET`. `/ahora` es el destino post-login por decisión del owner y consume 7 filas / 9 operaciones, con 16 ítems de aceptación. `POST_LAUNCH_CAPABILITIES = 0`: no hay una sola capacidad de `/ahora` que pueda esperar |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-RULES-01`, `BLK-PROF-01` |
| `WHAT_CLOSES_IT` | Las cinco operaciones mínimas certificadas —`app.getRules`, `ahora.getSummary`, `profile.getOwn`, `requests.list`, `privateChat.list`— y los 16 `B5-ACC` en PASS. Presencia y Esencias **no** entran: están excluidas por decisión |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_AHORA_SUMMARY_CERTIFICATION_R1` |
| `NOTES` | Cada panel tiene su propio estado y nunca comparte el resumen: una sección caída no tumba las demás. `B5-ACC` tiene `UNOWNED_ITEMS = 0` |

### `BLK-AHORA-02` · Los paneles que no deben verse siguen montados

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-AHORA-02` |
| `AREA` | Ahora (B5) · retirada de paneles |
| `DESCRIPTION` | `/ahora` y la navegación anuncian Esencias (sin operación en el manifiesto) y OPIN (sin certificar); la meta description añade una promesa que no existe. `D-LAUNCH-04` se incumple en cuatro sitios |
| `EVIDENCE_LEVEL` | `PRODUCT_DECISION` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT1` |
| `DEPENDENCY` | Ninguna. Es frontend puro y **puede empezar hoy** |
| `WHAT_CLOSES_IT` | `PRESENCE_PANEL_P0 = HIDE_UNTIL_CERTIFIED`, `OPIN_IN_AHORA = HIDE_UNTIL_READY` y `ESENCIAS_IN_AHORA = HIDE_UNTIL_READY` aplicados en nav, portada, asistente y `/ahora`, con la promesa de la meta description retirada |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT1_AHORA_PANEL_RETIREMENT_R1` |
| `NOTES` | Es el único blocker de `/ahora` que no espera a nadie. Ocultar no es lo mismo que certificar: las capacidades siguen sin existir y no vuelven por estar ocultas |

### `BLK-ROOM-01` · Salas públicas sin certificar

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-ROOM-01` |
| `AREA` | Salas públicas (B6) |
| `DESCRIPTION` | Las operaciones de salas y su realtime figuran sin certificar. Es la primera superficie donde un usuario nuevo escribe en público |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-PROF-01` |
| `WHAT_CLOSES_IT` | Listado, lectura y escritura certificadas con moderación de contenido aplicada del lado del servidor, y realtime que cierra suscripciones al salir |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_ROOMS_CERTIFICATION_R1` |
| `NOTES` | Fuera de la ruta crítica pero obligatorio: puede terminar antes sin retrasar nada, y no se salta |

### `BLK-CHAT-01` · Chat privado, el tramo más largo

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-CHAT-01` |
| `AREA` | Chat privado (B7) |
| `DESCRIPTION` | Seis operaciones de chat privado más `realtime.chat`: consentimiento, idempotencia, entrega y limpieza de suscripciones al cerrar sesión. El media privado arrastra además un `42702` (columna ambigua) que hoy lo bloquea |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-PROF-01`, `BLK-REQ-01` para el flujo completo |
| `WHAT_CLOSES_IT` | Las seis operaciones certificadas con idempotencia verificada, realtime que no deja suscripciones vivas tras `signOut`, y el `42702` resuelto con evidencia de que el adjunto se sirve sólo a los participantes |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_PRIVATE_CHAT_CERTIFICATION_R1` |
| `NOTES` | Decide la fecha del lanzamiento. `B8` depende de aquí por construcción: una solicitud termina en un hilo privado |

### `BLK-REQ-01` · Solicitudes y Personas

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-REQ-01` |
| `AREA` | Solicitudes y Personas (B8) |
| `DESCRIPTION` | Las operaciones de solicitud y el directorio de personas no están certificadas. La solicitud de chat privado requiere consentimiento explícito del destinatario |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-CHAT-01` |
| `WHAT_CLOSES_IT` | Pedir, aceptar, rechazar y caducar certificados; una solicitud no crea hilo sin aceptación; el directorio respeta la privacidad del perfil; el **bloqueo cruzado** impide la solicitud en los dos sentidos |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_REQUESTS_CERTIFICATION_R1` |
| `NOTES` | El esquema del repositorio tiene un bloqueo de contacto privado de 10 minutos; bajo la regla de hoy es `REPO_EVIDENCE_ONLY` y no se cita como comportamiento vivo. **X-4 cerrada** (§0.9): `REQUESTS.* = P0_REQUIRED` — list/create/accept/reject y la relación necesaria para el chat privado son obligatorios, no opcionales |

### `BLK-SAFETY-01` · Bloqueo y reportes

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-SAFETY-01` |
| `AREA` | Bloqueo y reportes (B9) |
| `DESCRIPTION` | Las operaciones de seguridad y el alta de denuncias figuran `AVAILABLE_AFTER_BOUNDED_FIX`. `ReportReceipt` existe en el contrato, pero no hay proceso que lo produzca |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | Ninguna de foto: al contrario, **`BLK-PHOTO-02` depende de esta fila** (delta F) |
| `WHAT_CLOSES_IT` | Bloquear y reportar certificados; el reporte devuelve su recibo con identificador y estado; el bloqueo surte efecto en chat y en el directorio; y `public.blocks` existe con la forma que `photo_invalidate_on_block_trg` espera |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_SAFETY_CERTIFICATION_R1` |
| `NOTES` | Su ausencia se nota el primer día de contenido público. Sin panel de moderación (`BLK-ADMIN-01`) el recibo se emite pero nadie lo atiende: eso es riesgo operativo aceptado, no un blocker de código. **X-4 cerrada** (§0.9): `SAFETY.* = P0_REQUIRED` — `block` y `report` no son opcionales. **Orden invertido (delta F):** `photo_invalidate_on_block_trg` depende de `public.blocks`, así que esta fila **precede** al reveal de foto y no lo sigue |

### `BLK-LIVE-03` · `MODERATION_MODEL_LIVE_STATE_UNCONFIRMED`

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-LIVE-03` |
| `AREA` | Estado vivo no confirmado · moderación |
| `DESCRIPTION` | No hay medición del modelo de moderación real: tipos de sanción admitidos, quién puede aplicarlos, duración, si quedan registrados con motivo y caducidad, quién ve las denuncias y cómo se obtiene el rol. El repositorio describe una escalera no uniforme —cinco tipos en un punto y seis en otro— y un rol de moderador obtenible por recompensa |
| `EVIDENCE_LEVEL` | `REPO_EVIDENCE_ONLY` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-LIVE-00` |
| `WHAT_CLOSES_IT` | Verificación de sólo lectura del conjunto efectivo de acciones, de quién las aplica y de la ruta real de obtención de rol. Con eso `D-04` y `D-05` dejan de ser condicionales |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_LIVE_MODERATION_MODEL_VERIFICATION_R1` |
| `NOTES` | **No describirlos todavía como política pública.** Las normas de comunidad no pueden enumerar sanciones que el backend no confirme, y el repositorio no es el backend. **La recon no pudo cerrarla** —`V2_LIVE_BACKEND_AVAILABLE = NO`—: no hay backend V2 cuyo modelo de moderación leer. Con `X-4` (`SAFETY.* = P0_REQUIRED`) el modelo se va a construir, así que esta fila se cerrará midiendo lo que se construya, no lo que el repositorio sugiere |

---

# 6 · Legal · cuatro categorías separadas

`LEGAL` no es un blocker. Son cuatro, con dueños y desbloqueos distintos, y una parte de cada uno ya está registrada arriba: no se duplica.

## 6.1 · A · Decisiones del owner pendientes

### `BLK-LEG-A-01` · Ocho decisiones antes de redactar

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-LEG-A-01` |
| `AREA` | Legal · A · decisiones del owner |
| `DESCRIPTION` | `D-01`, `D-02`, `D-04`, `D-05`, `D-06`, `D-07`, `D-08` y `D-10` siguen sin respuesta. Cada una cambia una frase de un documento obligatorio o un mecanismo que el documento promete |
| `EVIDENCE_LEVEL` | `OWNER_DECISION_PENDING` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `OWNER` |
| `DEPENDENCY` | Ninguna. Nada del programa la desbloquea |
| `WHAT_CLOSES_IT` | Ocho respuestas `A`/`B`/`C` (o una contrapropuesta) sobre el paquete de decisiones ya entregado. Hay recomendación para las ocho |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_PUBLIC_LAUNCH_LEGAL_OWNER_ANSWERS_R1` |
| `NOTES` | Dos son puertas de un solo sentido: `D-07` (retención) y `D-10` (recibos de aceptación). Ninguna admite cambio post-lanzamiento. `RETENTION_TERMS_PROPOSED = 0`: no hay ni un plazo propuesto a propósito |

### `BLK-LEG-A-02` · Dos decisiones antes del switch

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-LEG-A-02` |
| `AREA` | Legal · A · decisiones del owner |
| `DESCRIPTION` | `D-03` (reaceptación al cambiar las normas) y `D-09` (proceso de reportes) pueden cerrarse después de redactar, pero no después de abrir |
| `EVIDENCE_LEVEL` | `OWNER_DECISION_PENDING` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `OWNER` |
| `DEPENDENCY` | Ninguna |
| `WHAT_CLOSES_IT` | Dos respuestas. `D-03` habilita además `BLK-ACCEPT-01` |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_PUBLIC_LAUNCH_LEGAL_OWNER_ANSWERS_R1` |
| `NOTES` | `D-03 = B` (plegar las normas en la política) evita el problema de raíz: hoy no existe una clave `norms` que pueda disparar reaceptación |

### `BLK-LEG-A-03` · Tres datos del owner sin aportar

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-LEG-A-03` |
| `AREA` | Legal · A · entradas del owner |
| `DESCRIPTION` | `OI-01..03` no son decisiones: son datos que nadie puede inventar — responsable del tratamiento, proveedores y región de alojamiento, y canal de contacto |
| `EVIDENCE_LEVEL` | `OWNER_DECISION_PENDING` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `OWNER` |
| `DEPENDENCY` | Ninguna |
| `WHAT_CLOSES_IT` | Los tres datos, por escrito |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_PUBLIC_LAUNCH_LEGAL_OWNER_INPUTS_R1` |
| `NOTES` | Sin región no se puede afirmar dónde se alojan los datos; sin canal de contacto no se puede cumplir la promesa de ejercer derechos. No hay opción A/B/C posible: son hechos |

## 6.2 · B · Confirmaciones de backend pendientes

Materializado en filas ya registradas, para no contarlas dos veces:

| Categoría B | Fila del registro |
|---|---|
| `BC-01..06` almacenamiento, original, derivados, blur, reveal, URLs | `BLK-LIVE-01` |
| `BC-07`, `BC-08` permisos de lectura y acceso físico | `BLK-LIVE-01`, `BLK-PHOTO-02` |
| `BC-09` ¿existe borrado real? | `BLK-LIVE-01` · condiciona `D-06 = C` |
| `BC-10` quién retira contenido ajeno y quién ve denuncias | `BLK-LIVE-03` |
| `BC-11`, `BC-12` recibo de aceptación y rechazo de versión no vigente | `BLK-ACCEPT-01` |

**La recon contestó una de estas y sólo una.** `BC-01..08` giraban en torno a un bucket público que **no existe** en los backends medidos: esa alarma queda `DISPROVEN_AS_LIVE_STATE` y se retira de los documentos del programa. `BC-09..12` **no se pudieron medir**: no hay backend V2 vivo. No es lo mismo «no hay fuga» que «hay garantía».

### `BLK-ACCEPT-01` · El recibo de aceptación no está garantizado

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-ACCEPT-01` |
| `AREA` | Legal · B · aceptaciones y recibos |
| `DESCRIPTION` | El repositorio pone el instante de aceptación con `now()` del servidor pero toma la versión del cliente truncada a 40 caracteres y sin compararla con la vigente. No hay columnas por documento —términos, privacidad, normas— y `requirements` sólo consulta `age` y `policy`: no existe `norms`. `AR-02` queda incumplido |
| `EVIDENCE_LEVEL` | `REPO_EVIDENCE_ONLY` |
| `CURRENT_STATE` | `BLOCKED_BY_DEPENDENCY` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-LEG-A-02` (`D-03`) y `BLK-LIVE-00` |
| `WHAT_CLOSES_IT` | Versión validada del lado del servidor contra la vigente, registro por documento de lo aceptado, y una pantalla donde el usuario pueda consultar sus aceptaciones |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_ACCEPTANCE_RECEIPT_MODEL_R1` |
| `NOTES` | `D-10` es puerta de un solo sentido: lo que no se registre en el primer alta no se reconstruye, y la primera cohorte quedaría sin recibo para siempre. La etiqueta dice «edad y normas» y el payload no envía normas: eso es `F-07` en el frontend. **X-2 cerrada** (§0.9): el onboarding autoritativo es el del contrato V2 e incluye `AGE_POLICY_AND_NORMS_ACCEPTANCE` con **recibo persistido** — el recibo deja de ser una posibilidad y pasa a ser requisito del flujo |

## 6.3 · C · Redacción y revisión externa pendientes

### `BLK-LEG-C-01` · Tres documentos obligatorios sin redactar

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-LEG-C-01` |
| `AREA` | Legal · C · redacción externa |
| `DESCRIPTION` | Términos, privacidad y normas de comunidad no existen. El brief entregó 16 temas obligatorios, 11 excluidos, 14 categorías de normas y 10 requisitos de recibo; la redacción y su revisión son trabajo externo al programa |
| `EVIDENCE_LEVEL` | `EXTERNAL_CONTENT_PENDING` |
| `CURRENT_STATE` | `BLOCKED_BY_DEPENDENCY` |
| `OWNER_AGENT` | `EXTERNAL` |
| `DEPENDENCY` | `BLK-LEG-A-01`, `BLK-LEG-A-03` |
| `WHAT_CLOSES_IT` | Los tres documentos redactados sobre el brief, sin inventar secciones que el producto no tiene —analítica, cookies de terceros, pagos, exportación, baja— y con las correcciones de repositorio incorporadas |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_PUBLIC_LAUNCH_LEGAL_EXTERNAL_DRAFTING_R1` |
| `NOTES` | La privacidad **no puede** publicarse con plazos: `DATA_CATEGORIES_WITH_RETENTION = 0` de 23. Tampoco puede decir «no guardamos tu edad» hasta cerrar `BLK-LIVE-02` |

## 6.4 · D · Placeholders que bloquean el switch

### `BLK-LEG-D-01` · Las rutas legales sirven texto en preparación

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-LEG-D-01` |
| `AREA` | Legal · D · placeholders |
| `DESCRIPTION` | Cuatro rutas legales sirven «Texto vigente en preparación» mientras la aceptación interpola números de versión y exige una casilla. Se está aceptando, con un clic, un acuerdo cuyo contenido no existe |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `BLOCKED_BY_DEPENDENCY` |
| `OWNER_AGENT` | `EXTERNAL` |
| `DEPENDENCY` | `BLK-LEG-C-01` |
| `WHAT_CLOSES_IT` | Las cuatro rutas con contenido vigente y versionado; `D-02 = A` deja `/legal/normas` como canónica y `/normas-comunidad` se retira o redirige |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_PUBLIC_LAUNCH_LEGAL_PLACEHOLDER_REMOVAL_R1` |
| `NOTES` | `LEGAL_PLACEHOLDERS_REMAIN_LAUNCH_BLOCKER = YES`. Hay dos normas de comunidad y ninguna sirve: `/legal/normas` vacía frente a `/normas-comunidad` con contenido V1 real |

---

# 7 · Estado vivo medido

Aquí viven las filas que nacieron como `REPO_EVIDENCE_ONLY`. **Desde `R1_3` dos de ellas ya están medidas** y siguen `OPEN` —medir no es certificar—: `BLK-LIVE-00` y `BLK-LIVE-01`. Las otras dos siguen siendo de repositorio porque no existe backend contra el que medirlas. La quinta es del modelo de aceptación y se registra en §6.2 porque el legal la nombra como `BC-11`/`BC-12`.

### `BLK-LIVE-00` · `V2_BACKEND_P0_NOT_AVAILABLE` · no hay backend V2 vivo

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-LIVE-00` |
| `AREA` | Estado vivo medido · prerequisito |
| `DESCRIPTION` | `PREREQUISITE_00_STATUS = NOT_CLOSED` y el motivo ya no es que falte medir: **`V2_LIVE_BACKEND_AVAILABLE = NO`**. No existe backend V2 vivo. Producción `uvggszuvxdrdbaaedqyr` contiene substrato **legacy/parcial**; el frontend V2 apunta ahí, pero `capabilities.json` da `0/102` y `remoteCertification = false`, así que el runtime cae en `BACKEND_NOT_READY` y activar el frontend público hoy **no produce un V2 funcional**. QA temporal `lbabocnkvdxjuddbaaarn` da NXDOMAIN y el QA antiguo `tjigzcyoogmvdkivypym` tampoco está disponible (`LIVE_V2_QA_AVAILABLE = NO`) |
| `EVIDENCE_LEVEL` | `LIVE_BACKEND_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `OWNER` |
| `DEPENDENCY` | Ninguna. Es la raíz de la evidencia |
| `WHAT_CLOSES_IT` | Que exista un backend V2 al que certificar: fuentes canónicas de las ocho capacidades P0 sin fuente (§0.8), despliegue, un entorno de QA disponible y certificación contra él. Nombrar un proyecto que no tiene V2 no lo cierra — es exactamente lo que la recon demostró |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_P0_MISSING_BACKEND_CAPABILITIES_CANONICAL_DESIGN_R1` (diseño, `IN_PROGRESS`) → despliegue → `V2_LIVE_V2_SCHEMA_IDENTITY_CONFIRMATION_R1` |
| `NOTES` | **Nombre operativo: `V2_BACKEND_P0_NOT_AVAILABLE`.** La recon terminó (`V2_LIVE_BACKEND_AND_PHOTO_PRIVACY_RECON_BLOCKER_FOUND`, §0.7): `PRODUCTION_CHANGED = NO` y `QA_CHANGED = NO`. La desaparición de QA **no es pérdida irreversible** —`QA_DELETION_DATA_LOSS = NONE`— y no se registra como fila aparte. `P0_BACKEND_FULLY_RECONSTRUCTABLE = NO`: ocho capacidades P0 nunca tuvieron fuente canónica, y esa obligación ya está repartida en sus filas |

Las filas que siguen sin poder medirse, registradas arriba:

| `BLOCKER_ID` | Qué sigue sin medirse, y por qué |
|---|---|
| `BLK-LIVE-02` | `AGE_DATA_MODEL_LIVE_STATE_UNCONFIRMED` — atestación booleana frente a edad numérica. No hay backend V2 donde leer el modelo |
| `BLK-LIVE-03` | `MODERATION_MODEL_LIVE_STATE_UNCONFIRMED` — sanciones, quién las aplica, cómo se obtiene el rol. No hay backend V2 donde leerlo |
| `BLK-ACCEPT-01` | Recibo de aceptación y validación de versión vigente (§6.2). Depende de `D-03` y del modelo que aún no existe |

**`BLK-LIVE-01` ya no está en esta tabla y sigue `OPEN`.** Se midió el bucket —y el resultado desmintió al repositorio (§0.7)—, pero lo que la fila protege ahora es que **no hay backend V2 que certifique blur ni reveal**. Medida la fuga, sigue abierta la garantía.

---

# 8 · Frontend P0 · Agent 1

El handoff de implementación tiene 25 tareas; 21 son `LAUNCH_BLOCKER`. Agrupadas por desbloqueo, no por tarea, para que el registro no repita el handoff.

### `BLK-FE-01` · Fase 1: doce tareas de frontend puro (cerrada)

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-FE-01` |
| `AREA` | Frontend P0 · fase 1 |
| `DESCRIPTION` | Las 12 tareas de frontend que no dependen de backend: explicar «cuenta nueva», retirar Esencias y OPIN de nav y portada, corregir la contraseña corta de V1, estados honestos sin jerga, y la meta description. Cubrían `F-01`, `F-02`, `F-06`, `F-11`, `F-13` y parte de `F-07`. Implementadas en `V2_PUBLIC_LAUNCH_FRONTEND_P0_IMPLEMENTATION_PHASE1_R1` |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `CLOSED` |
| `OWNER_AGENT` | `AGENT1` |
| `DEPENDENCY` | Ninguna |
| `WHAT_CLOSES_IT` | Cerrada: 12/12 T-A implementadas · 61 literales CP aplicados · typecheck limpio · 572/572 tests · build fail-closed PASS · SEO release guard PASS · worker smoke PASS |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_PUBLIC_LAUNCH_FRONTEND_P0_IMPLEMENTATION_PHASE1_R1` (cerrado) |
| `NOTES` | **Primera fila del switch cerrada dentro del Universo A.** Se queda aquí y no pasa al Universo B: sale del pendiente del switch en esta misma revisión. Lo que **no** cubre: ninguna de estas doce tareas se probó con identidad real ni con backend vivo, así que el cierre es de implementación, no de aceptación — de eso se ocupa `BLK-FE-05`. Las ocho tareas dependientes de backend siguen en `BLK-FE-02` |

### `BLK-FE-05` · Aceptación visual y de superficies ocultas (cerrada)

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-FE-05` |
| `AREA` | Frontend P0 · aceptación visual |
| `DESCRIPTION` | Verificación visual de lo implementado en fase 1 y, sobre todo, de que las superficies retiradas por decisión **quedaron realmente ocultas**: panel de presencia, OPIN y Esencias en nav, portada, asistente y `/ahora`. Cerrada en dos gates consecutivos: `V2_PUBLIC_LAUNCH_FRONTEND_P0_VISUAL_AND_HIDDEN_SURFACE_ACCEPTANCE_R1` (aceptación) y `V2_PUBLIC_LAUNCH_FRONTEND_P0_ACCESSIBILITY_AND_DISABLED_STATE_CLOSURE_R1` (los dos defectos P0 que aquél descubrió) |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `CLOSED` |
| `OWNER_AGENT` | `AGENT1` |
| `DEPENDENCY` | `BLK-FE-01` (cerrada). No depende de backend: lo que se verifica es lo que no debe aparecer |
| `WHAT_CLOSES_IT` | Cerrada por `V2_PUBLIC_LAUNCH_FRONTEND_P0_ACCESSIBILITY_AND_DISABLED_STATE_CLOSURE_R1`: 71 capturas desktop y mobile · 0 OPIN y 0 Esencias promocionales accionables · 0 enlaces muertos · 0 overflow · `/ahora` PASS · 0 fallos AA de producto tras corregir 15 clases en 24 páginas · selector de foto deshabilitado con copy aprobado y `aria-describedby` · typecheck limpio · 573/573 tests · build fail-closed PASS · guarda de release SEO idéntica |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_PUBLIC_LAUNCH_FRONTEND_P0_ACCESSIBILITY_AND_DISABLED_STATE_CLOSURE_R1` (cerrado) |
| `NOTES` | Cierre de **implementación medida**, no de aceptación con identidad real: el frontend no se probó contra backend vivo porque `BLK-LIVE-00` dice que no hay ninguno, y los títulos de OPIN y Esencias quedan `DEFER_UNTIL_FEATURE_REOPEN`. `BLK-AHORA-02` sigue siendo la fila que cierra la retirada como blocker; esta la verifica y **no la cierra por inferencia**. Queda declarado un residuo fuera de AA —el eslogan del logo, exento por WCAG 1.4.3 y por la regla del gate— para que el owner decida en una línea |

### `BLK-FE-02` · Ocho tareas que esperan backend

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-FE-02` |
| `AREA` | Frontend P0 · dependiente de backend |
| `DESCRIPTION` | Las 8 tareas que sólo se pueden cerrar cuando la operación existe: confirmación de correo (`F-04`, `F-05`), foto que no finge estar lista (`F-08`, `F-09`, `F-10`), estados reintentables (`F-13`), limpieza de suscripciones en logout (`F-12`) y llegada a `/ahora` (`F-14`) |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `BLOCKED_BY_DEPENDENCY` |
| `OWNER_AGENT` | `AGENT1` |
| `DEPENDENCY` | `BLK-AUTH-01/02`, `BLK-PHOTO-01`, `BLK-AHORA-01` |
| `WHAT_CLOSES_IT` | Cableado real contra las operaciones certificadas, con los estados de fallo probados. Ninguna pantalla puede mostrar «lista» antes de que el servidor lo diga |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_PUBLIC_LAUNCH_FRONTEND_P0_PHASE2_R1` |
| `NOTES` | Se puede cablear contra el contrato antes de que exista la certificación; lo que no se puede es cerrar. Sin `bun`, `npm` y `playwright` reinstalados no hay build ni capturas: la limpieza de disco los retiró |

### `BLK-FE-03` · Copy legal en las pantallas

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-FE-03` |
| `AREA` | Frontend P0 · legal |
| `DESCRIPTION` | `T-C-01` (bloqueante) y `T-C-02` (P1): enlazar y mostrar los documentos legales, y dejar de interpolar números de versión en el copy de usuario (`F-16`) |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `BLOCKED_BY_DEPENDENCY` |
| `OWNER_AGENT` | `AGENT1` |
| `DEPENDENCY` | `BLK-LEG-C-01`, `BLK-LEG-D-01` |
| `WHAT_CLOSES_IT` | Los enlaces apuntan a contenido vigente y la aceptación muestra lo que realmente se acepta |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_PUBLIC_LAUNCH_LEGAL_COPY_WIRING_R1` |
| `NOTES` | El copy ya está entregado: 90 piezas, 23 bloqueantes, ninguna en código |

### `BLK-FE-04` · Tres tareas P1 de post-lanzamiento

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-FE-04` |
| `AREA` | Frontend P1 |
| `DESCRIPTION` | `T-D-01..T-D-03`: afordances decorativas, progreso de subida y estados menores |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `DEFERRED_POST_LAUNCH` |
| `OWNER_AGENT` | `AGENT1` |
| `DEPENDENCY` | Ninguna del switch |
| `WHAT_CLOSES_IT` | Después del switch, sin bloquear el lanzamiento |
| `PUBLIC_SWITCH_BLOCKER` | `NO` |
| `NEXT_GATE` | `V2_PUBLIC_LAUNCH_FRONTEND_P1_R1` |
| `NOTES` | Se registran para que no se confundan con las 21 bloqueantes |

---

# 9 · Deploy y SEO

### `BLK-DEPLOY-01` · El switch no tiene artefacto de despliegue

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-DEPLOY-01` |
| `AREA` | Deploy, SEO y estados no participantes (B10) |
| `DESCRIPTION` | No existe `vercel.json` ni `.vercel` en `v2-integration/approved`. Faltan rewrites SPA, el traslado de 21 redirects, 1 rewrite y 7 cabeceras, sitemap y robots, y los estados de no participación que exige `D-LAUNCH-02` |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT1` |
| `DEPENDENCY` | Ninguna. Puede producirse desde el día 1; la **activación** va al final |
| `WHAT_CLOSES_IT` | Cada uno de los 21 redirects con destino equivalente o baja documentada; ninguna ruta profunda da 404 al recargar; ninguna superficie pública ofrece compositor ni participación |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_PUBLIC_LAUNCH_DEPLOY_AND_REDIRECT_MAP_R1` |
| `NOTES` | `PUBLIC_SWITCH_LAST_STEP`: desplegar sólo a preview hasta el paso 5. Lo que no se despliega es un `vercel.json` mergeado en la URL pública |

### `BLK-DEPLOY-02` · Locales y FAQ sin decisión

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-DEPLOY-02` |
| `AREA` | Deploy · equivalencia de superficie |
| `DESCRIPTION` | V1 sirve `es/ar/br/mx` y `faq`; V2 sirve español y cuatro legales. Un redirect a la portada no es equivalencia: es retirar una superficie que posicionaba. Tres opciones —replicar, redirigir aceptando la pérdida, o mantener V1 sirviendo esas rutas un tiempo— y ninguna decidida |
| `EVIDENCE_LEVEL` | `OWNER_DECISION_PENDING` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `OWNER` |
| `DEPENDENCY` | Ninguna |
| `WHAT_CLOSES_IT` | La opción elegida, aplicada en el mapa de redirects |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_PUBLIC_LAUNCH_LOCALES_FAQ_DECISION_R1` |
| `NOTES` | No bloquea B1–B9; bloquea el cierre de B10, y B10 es paso obligado del switch |

---

# 10 · Notificaciones

### `BLK-NOT-01` · El fix de Producción está ejecutado y verificado

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-NOT-01` |
| `AREA` | Notificaciones · sustrato en Producción |
| `DESCRIPTION` | El paquete de corrección diferencial —exactamente 2 mutaciones permanentes, columna `preferences` y `notifications_writer_guard()`, más dos `COMMENT ON`— se ejecutó en Producción y se verificó después. `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_POSTRUN_VERIFIED` con POSTRUN `51/51`, `complete = YES`, `failures = 0`; R6 `72/72`, `complete = YES`, `failures = 0` |
| `EVIDENCE_LEVEL` | `LIVE_BACKEND_MEASURED` |
| `CURRENT_STATE` | `CLOSED` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | Ninguna: ejecutado y verificado |
| `WHAT_CLOSES_IT` | Cerrada: `EXECUTED_AND_VERIFIED` en Producción con el POSTRUN y el R6 completos y sin fallos |
| `PUBLIC_SWITCH_BLOCKER` | `NO` |
| `NEXT_GATE` | `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_POSTRUN_VERIFIED` (cerrado) |
| `NOTES` | Clasificación exacta: `PRODUCTION_NOTIFICATIONS_P0_LAUNCH_SUBSET_CERTIFIED` — **no** `PRODUCTION_FULLY_CERTIFIED`. Rollback `NOT_REQUIRED / DO_NOT_EXECUTE`. Lo que queda fuera del subconjunto son los productores `opin_reply` y la familia `essence_reply / like / repost`, bloqueados porque su módulo está oculto por decisión: eso vive en `BLK-NOT-02`, no aquí |

### `BLK-NOT-02` · El módulo no está certificado en su totalidad ni en el alcance del lanzamiento

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-NOT-02` |
| `AREA` | Notificaciones · alcance |
| `DESCRIPTION` | El subconjunto P0 del lanzamiento está certificado en Producción (`BLK-NOT-01`, cerrada), pero **no** el módulo entero: los productores `opin_reply` y la familia `essence_reply / like / repost` quedan `BLOCKED`. Y el módulo no está en la hoja de ruta B1–B10, así que no hay carril que complete el resto antes del switch |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT1` |
| `DEPENDENCY` | Ninguna para el estado honesto; los productores restantes dependen de que OPIN y Esencias dejen de estar ocultos |
| `WHAT_CLOSES_IT` | O bien el módulo se declara fuera de alcance en lo que falta y la campana no anuncia nada que no entregue (`D-LAUNCH-04`), o bien se certifican los productores restantes antes del switch y entra como blocker de pleno derecho |
| `PUBLIC_SWITCH_BLOCKER` | `NO` |
| `NEXT_GATE` | `V2_NOTIFICATIONS_LAUNCH_SCOPE_DECISION_R1` |
| `NOTES` | **Se convierte en blocker de switch** si la campana sigue anunciada en el shell al abrir. Es la única fila de esta sección con esa condición. La afirmación anterior —«ninguna de las 8 operaciones está certificada»— queda **superada** por el subconjunto P0 certificado; lo que sigue sin certificar es el resto del módulo |

---

# 11 · Fuera del switch, registrado para que no se pierda

### `BLK-ADMIN-01` · No hay panel de moderación en V2

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-ADMIN-01` |
| `AREA` | Administración y moderación |
| `DESCRIPTION` | El panel de V1 no se migra. Todo el trabajo de moderación está bloqueado por la ausencia de `staff_memberships`. La política del P0 está cerrada con 62 requisitos y 10 decisiones resueltas |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `DEFERRED_POST_LAUNCH` |
| `OWNER_AGENT` | `OWNER` |
| `DEPENDENCY` | `BLK-LIVE-03` para el modelo; ninguno para el switch |
| `WHAT_CLOSES_IT` | Un carril de administración posterior al lanzamiento. Mientras tanto, las denuncias se emiten sin bandeja que las reciba |
| `PUBLIC_SWITCH_BLOCKER` | `NO` |
| `NEXT_GATE` | `V2_ADMIN_PANEL_SCOPE_DECISION_R1` |
| `NOTES` | Riesgo operativo explícito: el día 1 hay `ReportReceipt` y no hay quien lo atienda. El owner debe aceptarlo por escrito antes del switch, o adelantar un mínimo de bandeja |

### `BLK-ASSIST-01` · Asistente implementado y apagado

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-ASSIST-01` |
| `AREA` | Asistente |
| `DESCRIPTION` | El endpoint existe y está apagado por diseño (`G4` fail-closed), sobre Vercel aprobado. 28 decisiones reducidas a 9 buckets, 5 desbloquean ahora; el anclaje textual sigue a revisión |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `DEFERRED_POST_LAUNCH` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | Ninguna del switch |
| `WHAT_CLOSES_IT` | Certificación de las 9 decisiones y revisión del anclaje, después del lanzamiento |
| `PUBLIC_SWITCH_BLOCKER` | `NO` |
| `NEXT_GATE` | `V2_ASSISTANT_CERTIFICATION_GATE_R1` |
| `NOTES` | Lo que **sí** es del switch: el mensaje que ve un visitante antes de registrarse —«El servicio de respuestas aún no está certificado»— viola `D-LAUNCH-04` y vive en `BLK-FE-02` |

---

# 12 · Excluidos por decisión del owner

No son blockers y no se cuentan. Se registran porque cada uno tiene una condición que los devuelve al alcance.

| `BLOCKER_ID` | Qué queda fuera | Decisión | Condición que lo reabre |
|---|---|---|---|
| `EXCLUIDO-01` | Certificación de presencia (3 operaciones) | `PRESENCE_PANEL_P0 = HIDE_UNTIL_CERTIFIED` | Que el owner quiera el panel en el lanzamiento. Ocultarlo es `BLK-AHORA-02` |
| `EXCLUIDO-02` | OPIN pleno | `OPIN_IN_AHORA = HIDE_UNTIL_READY` | `D-LAUNCH-04` exige retirarlo si no está certificado; si se certifica a tiempo, entra entre B6 y B7 |
| `EXCLUIDO-03` | Esencias | `ESENCIAS_IN_AHORA = HIDE_UNTIL_READY` | Cero capacidades en el contrato. Sólo vuelve si aparece la operación |
| `EXCLUIDO-04` | Push | Sin operaciones certificadas | Que se decida incluirlo en el lanzamiento |
| `EXCLUIDO-05` | Panel social de bienvenida como **opción** | `HIDE_UNTIL_READY` aplicable al saludo social decorativo | Distinto de `BLK-WELCOME-01`, que es el requisito P0 de bienvenida y sí es blocker |

---

# 13 · Cerrados · universo B, fuera de las filas del universo A

Los trece ítems de esta sección son **referencias históricas cerradas** (`HISTORICAL_CLOSED_REFERENCES = 13`), no filas del registro. Cumplen las tres condiciones que los dejan fuera de `TOTAL_REGISTRY_ROWS`:

1. **No tienen los once campos.** No son blockers: son cierres con su evidencia.
2. **No tienen dueño ni próximo gate.** Un blocker cerrado no tiene a quién esperar.
3. **Su identificador lleva prefijo `CLOSED-`, no `BLK-`.** El prefijo es la garantía de que el script de validación no los cuenta como filas.

Si alguna vez uno de estos trece resulta falsamente cerrado, **no se renombra a `BLK-`**: se abre una fila nueva en el universo A que lo contradice, y esta sección conserva el registro de lo que se creyó. Así el error queda visible en los dos sentidos y nunca se pierde historia.

**No confundir con las dos filas cerradas del universo A.** Desde `R1_2`, `BLK-FE-01` y `BLK-NOT-01` están `CLOSED` y **se quedan en el universo A**, con sus once campos: un blocker que estaba activo y se cierra con evidencia sigue siendo fila, para que el pendiente del switch se vea bajar. Esta sección no las recibe. Sólo contiene cierres que **nunca fueron filas** de este registro.

**Ninguno vuelve a presentarse como pendiente.** Se registra la evidencia que los cierra y el motivo por el que no deben reabrirse.

| `CLOSED-ID` | Ítem cerrado | `EVIDENCE_LEVEL` | Evidencia de cierre |
|---|---|---|---|
| `CLOSED-01` | Implementación SEO del switch V1→V2 | `CODE_MEASURED` | 9 URLs, 46 reglas, hreflang y guarda `verify:release`, sobre el worker real |
| `CLOSED-02` | Verificación SEO en preview | `QA_CERTIFIED` | Preview sirviendo el worker real; comprobación ejecutada con resultado registrado |
| `CLOSED-03` | Copias de recuperación | `QA_CERTIFIED` | `RECOVERY_COPY_1` sellado e inmutable (3 044 archivos) y `RECOVERY_COPY_2` verificado (421 archivos, bundle Git de 119 refs con los 2 commits no publicados y el stash) |
| `CLOSED-04` | Limpieza de disco | `CODE_MEASURED` | 20,37 GiB liberados. **Nota operativa:** `npm`, `bun` y `playwright` deben reinstalarse antes de construir. No es un blocker: es una precondición de taller |
| `CLOSED-05` | QA de notificaciones | `QA_CERTIFIED` | Certificación de QA con 37/37 PASS y P0 de causa raíz ejecutado y parcheado |
| `CLOSED-06` | `D1`–`D5` | `PRODUCT_DECISION` | Cerradas como **decisiones** del owner (`D1` resuelta con atestación 18+). Su implementación no está cerrada y vive en B1–B9: una decisión cerrada no ejecuta código |
| `CLOSED-07` | `B-05` | `CODE_MEASURED` | Falso positivo: la captura era anterior al P0. No reabrir sin una captura posterior a la corrección |
| `CLOSED-08` | Mercado Pago | `PRODUCT_DECISION` | No integrado, y no se integra: el manual de prevención es referencia heredada de otro proyecto que nunca cobró. No hay nada que terminar aquí |
| `CLOSED-09` | Incidente de credenciales públicas | `LIVE_BACKEND_MEASURED` | Exposición pública contenida: las tres claves con presencia pública están revocadas por el owner, `VITE_*` de IA ausentes en los tres entornos de Vercel, guarda de secretos cableada a build. **Residual no bloqueante:** identidad de un cuarto candidato local, nunca publicado, sin resolver |
| `CLOSED-10` | Gate de integridad de estado de recursos | `QA_CERTIFIED` | PASS: los paneles de `/ahora` dejaron de compartir el resumen |
| `CLOSED-11` | Gate de accesibilidad de primitivos | `QA_CERTIFIED` | PASS: `J1`–`J5`, filtros sin roles de tabla, `Checkbox` con mensaje, `Modal` con `inert` y foco devuelto |
| `CLOSED-12` | Los cinco gates de la cola frontend V2 | `QA_CERTIFIED` | Los cinco en PASS, con su evidencia archivada |
| `CLOSED-13` | Riesgo de pérdida del árbol canónico | `QA_CERTIFIED` | Mitigado por `CLOSED-03`. **Sigue siendo cierto** que `v2-integration/approved` no está versionado — 0 archivos rastreados — así que el despliegue se hace desde un árbol sellado, nunca desde una copia de trabajo ciega |

---

# 14 · Qué cambia respecto de los documentos que consolida

1. **`app.getRules` está por encima de B1.** La hoja de ruta declara B1 la raíz; en el código, faltando `app.getRules` no hay ni formulario de entrada. Se registra primero, sin reordenar los demás.
2. **La bienvenida P0 no tiene carril.** Está declarada P0 en su gate y no aparece en B1–B10 ni en el handoff de Agent 1. Es exactamente el tipo de blocker disperso que este registro existe para sacar a la luz.
3. **Legal deja de ser un bloque.** Son cuatro: A (owner, 3 filas), B (backend, materializado en `BLK-LIVE-01/03` y `BLK-ACCEPT-01`), C (redacción externa), D (placeholders). Sólo se cuentan las filas, no las categorías.
4. **Notificaciones no está en el camino del switch** — pero `BLK-NOT-02` se convierte en blocker si la campana sigue anunciada. Esa condición está escrita, no supuesta.
5. **`D1`–`D5` cerradas como decisiones no cierran su implementación.** Se registran en `CLOSED-06` con esa frase dentro, para que nadie lea «cerrado» como «hecho».
6. **Los tres `CORRECTION` del handoff legal se registraron como `REPO_EVIDENCE_ONLY`** y no se reabrieron los documentos aceptados. **`R1_3` confirma al menos uno por medición viva:** el backend real no tiene bucket `avatars` y Producción sólo expone `user-media`, privado — la corrección era verdad y el repositorio era el que mentía.
7. **No hay trabajo duplicado.** Los gates 5–16 en `DESIGN_ONLY`, los paquetes de QA sellados y los 11 archivos pendientes de ejecución se absorben en las filas B1–B9: no son filas nuevas.
8. **El registro tenía dos universos disueltos en un mismo bloque.** Las 34 filas activas y los 13 cerrados se presentaban juntos, y de ahí salía una aritmética que no podía cerrar. Se separan en §0.0 y no se vuelven a mezclar. Es el defecto que `R1_1` corrige, y el verificador lo impide de aquí en adelante.
9. **El tablero registra movimiento sin reauditar nada.** `R1_2` aplicó seis eventos posteriores al corte de `R1_1`: entraron dos filas (`BLK-FE-05`, `BLK-PHOTO-03`) y se cerraron dos (`BLK-FE-01`, `BLK-NOT-01`), y por primera vez `PUBLIC_SWITCH_BLOCKER_YES_TOTAL = 30` deja de coincidir con `SWITCH_BLOCKERS_PENDING = 29`.
10. **Safety precede al reveal de foto, no lo sigue.** `photo_invalidate_on_block_trg` depende de `public.blocks`. El orden `B2 → … → B9` de la hoja de ruta queda superado en ese tramo: construir el reveal antes de que exista el bloqueo obliga a rehacerlo, y la foto no se marca como P0 completa mientras safety no exista. Es el segundo hallazgo de reordenación del registro, después de `app.getRules`.
11. **El manifiesto forense cambia la naturaleza del hueco backend.** No es que se haya perdido implementación: `QA_DELETION_DATA_LOSS = NONE`, `SUPERSEDED_ARTIFACTS = 11` y `CANONICAL_SOURCE_MISSING_COUNT = 8` capacidades P0. Lo que falta **nunca tuvo fuente canónica**, y `APP_GETRULES_RECONSTRUCTABLE = NO` significa que la pieza número uno del registro hay que diseñarla desde cero. Eso convierte el trabajo de recuperación en trabajo de diseño, y por eso `V2_P0_MISSING_BACKEND_CAPABILITIES_CANONICAL_DESIGN_R1` es el gate correcto.
12. **«No hay fuga» no es «hay garantía».** La recon descartó la fuga concreta del bucket y no pudo certificar nada del pipeline: sin backend V2 no hay modelo de edad, ni de moderación, ni de recibo que medir. El registro separa las dos cosas en `BLK-LIVE-01` y deja de presentar un riesgo de repositorio desmentido como riesgo vivo.
13. **Un delta que engorda el registro no es un delta.** `R1_3` trae nueve deltas y no añadió ni cerró una sola fila: `V2_BACKEND_P0_NOT_AVAILABLE` se registró sobre `BLK-LIVE-00` en lugar de crear una fila nueva, la desaparición de QA vive dentro de esa misma fila, y las ocho capacidades sin fuente canónica ya estaban repartidas en las filas B1–B9. El pendiente mide trabajo real, no volumen documental.

---

# 15 · Recuento y veredicto

Salida del verificador (`V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4_VERIFY.py`), **recalculada leyendo las filas de este documento** —no heredada de `R1_3`— y comparada con las cifras declaradas aquí mismo.

```
UNIVERSE_A_TOTAL_REGISTRY_ROWS              = 36
  OPEN_ROWS                                 = 24
  IN_PROGRESS_ROWS                          =  0
  READY_FOR_VERIFICATION_ROWS               =  0
  BLOCKED_BY_DEPENDENCY_ROWS                =  6
  CLOSED_ROWS                               =  3
  DEFERRED_POST_LAUNCH_ROWS                 =  3
  STATUS_SUM                                = 36
  STATUS_SUM_EQUALS_TOTAL_REGISTRY_ROWS     = YES

PUBLIC_SWITCH_BLOCKER_YES_TOTAL             = 30
  OPEN_SWITCH_BLOCKERS                      = 23
  IN_PROGRESS_SWITCH_BLOCKERS               =  0
  READY_SWITCH_BLOCKERS                     =  0
  BLOCKED_SWITCH_BLOCKERS                   =  5
  CLOSED_SWITCH_BLOCKERS                    =  2
  DEFERRED_SWITCH_BLOCKERS                  =  0
  SWITCH_STATUS_SUM                         = 30
  SWITCH_BLOCKER_COUNT_RECONCILES           = YES
  SWITCH_BLOCKERS_PENDING                   = 28
  SWITCH_PENDING_RECONCILES                 = YES
PUBLIC_SWITCH_BLOCKER_NO_TOTAL              =  6

WAITING_COUNTS_ARE_NON_ADDITIVE             = YES
  WAITING_AGENT1                            =  3
  WAITING_AGENT2                            = 15
  WAITING_OWNER                             =  5
  WAITING_EXTERNAL_LEGAL_CONTENT            =  2
  OWNER_VIEW_AGENT1                         =  7
  OWNER_VIEW_AGENT2                         = 16
  OWNER_VIEW_OWNER                          =  5
  OWNER_VIEW_EXTERNAL                       =  2

UNIVERSE_B_HISTORICAL_CLOSED_REFERENCES     = 13
EXCLUDED_BY_OWNER_DECISION                  =  5

STATUS_SYNC_EVENTS_APPLIED                  =  6
STATUS_DELTA_EVENTS_APPLIED                 =  9
R1_4_STATUS_DELTA_EVENTS_APPLIED            =  1
IN_PROGRESS_NOW                             =  0
REPO_ONLY_RISKS_REQUIRING_LIVE_CONFIRMATION =  3
OWNER_DECISION_PENDING_COUNT                =  4
LIVE_BACKEND_MEASURED_COUNT                 =  3
UNOWNED_ROWS                                =  0
INVALID_STATUS                              =  0
INVALID_EVIDENCE_LEVEL                      =  0

BLOCKERS_BY_AREA_YES_SWITCH:
  Identidad y sesión         = 2   (AUTH-01, AUTH-02)
  Foto                       = 3   (PHOTO-01, PHOTO-02, LIVE-01)
  Reglas e incorporación     = 4   (RULES-01, ONB-01, LIVE-02, WELCOME-01)
  Perfil y superficies       = 8   (PROF-01, AHORA-01, AHORA-02, ROOM-01, CHAT-01, REQ-01, SAFETY-01, LIVE-03)
  Legal                      = 6   (LEG-A-01, A-02, A-03, C-01, D-01, ACCEPT-01)
  Estado vivo (prerequisito) = 1   (LIVE-00)
  Frontend P0                = 4   (FE-01, FE-05, FE-02, FE-03)
  Deploy                     = 2   (DEPLOY-01, DEPLOY-02)
  ───────────────────────────────
  2+3+4+8+6+1+4+2            = 30

EVIDENCE_LEVEL_DISTRIBUTION:
  CODE_MEASURED              = 24
  REPO_EVIDENCE_ONLY         =  3
  OWNER_DECISION_PENDING     =  4
  PRODUCT_DECISION           =  1
  EXTERNAL_CONTENT_PENDING   =  1
  LIVE_BACKEND_MEASURED      =  3
  QA_CERTIFIED               =  0
  ───────────────────────────────
  24+3+4+1+1+3               = 36
```

**Las cinco igualdades que sostienen el tablero:**

1. `24 + 0 + 0 + 6 + 3 + 3 = 36` — estados del universo A, excluyentes, suman el total.
2. `23 + 0 + 0 + 5 + 2 + 0 = 30` — estados del filtro switch, suman su total.
3. `23 + 0 + 0 + 5 = 28` — el pendiente del switch, que ya **no** es igual a su total: `30 − 2 = 28`.
4. `30 + 6 = 36` — el filtro switch y su complemento reconstruyen el universo A.
5. `36 + 13 + 5 = 54` — universo A, más referencias históricas (universo B), más exclusiones. Los tres conjuntos son disjuntos; ese 54 no es un total de nada y no se reporta como cifra de trabajo.

`UNOWNED_ROWS = 0`. `READY_FOR_VERIFICATION_ROWS = 0`: nada está esperando verificación. Las tres filas cerradas ya la pasaron —`BLK-FE-01` con implementación medida, `BLK-NOT-01` con POSTRUN y R6 completos, `BLK-FE-05` con dos gates de aceptación medidos—.

**Las cifras que `R1_3` no movió, y por qué eso fue el resultado.** `R1_3` dejó el pendiente en **29**, las filas en **36**, sin cerrar ni crear nada. La recon terminó y produjo un veredicto duro —`V2_LIVE_BACKEND_AND_PHOTO_PRIVACY_RECON_BLOCKER_FOUND`— que **no cierra un blocker por bueno**: confirma que no hay backend al que certificar. Un delta de estado honesto puede dejar todos los recuentos iguales y aun así cambiar el programa por completo; lo que cambió entonces fue la razón de las filas y el nivel de evidencia de tres de ellas.

**Las cifras que `R1_4` sí movió.** `SWITCH_BLOCKERS_PENDING = 30 − 2 = 28`, filas en **36**, una fila cerrada. Y una advertencia que el descenso no autoriza a olvidar: de los 28 pendientes, **23 son `OPEN` y 5 `BLOCKED_BY_DEPENDENCY`**, y de los 23 `OPEN` ninguno se puede cerrar sin backend. `BLK-FE-05` fue la única fila del switch que se movía sin él, y ya está cerrada.

**`V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4_SYNCED`**

**Límites de este gate:** no se modificó código en el cierre registrado aquí —el cambio de código es del gate `..._ACCESSIBILITY_AND_DISABLED_STATE_CLOSURE_R1` y llega ya medido—, ni SQL, ni Supabase, ni Production, ni Vercel; no se ejecutó ninguna consulta; no se reauditó funcionalidad desde cero; no se reabrió ninguno de los documentos aceptados ni se decidió por el owner ninguna de las decisiones pendientes. Los hallazgos de repositorio siguen registrados como `REPO_EVIDENCE_ONLY` y no como estado vivo. Este gate aplicó **un delta** posterior al corte de `R1_3`, no reinterpretó ninguna decisión, no cambió el `TOP_5_CRITICAL_PATH` en su orden y recalculó todos los recuentos desde las filas.
