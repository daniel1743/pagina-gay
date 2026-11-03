# V2 · REGISTRO MAESTRO DE BLOCKERS DEL LANZAMIENTO PÚBLICO

Owner: Daniel. Encargo `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1`, revisión **`R1_2` · STATUS_DELTA_SYNC / READ_ONLY / NO_REAUDIT**.
Modo: **PROGRAM_STATUS / READ_ONLY / NO_IMPLEMENTATION**. Fecha: 2026-10-28.
Alcance: consolidar en un solo registro todos los blockers reales que quedan antes del switch público V2.

**Esta revisión sustituye a `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_1.md`.** No se reauditó nada: se aplicaron **seis eventos ocurridos después de su corte temporal** (§0.6). Se congelan y no se tocan: la separación Universo A / Universo B, la semántica de los seis estados, el verificador, el `TOP_5_CRITICAL_PATH`, la clasificación `REPO_EVIDENCE_ONLY` y todas las decisiones ya cerradas.

**Lo que sí cambió, y es la noticia del tablero:** por primera vez una fila del switch está en `CLOSED` **dentro del Universo A** —`BLK-FE-01`—, así que `PUBLIC_SWITCH_BLOCKER_YES_TOTAL` y `SWITCH_BLOCKERS_PENDING` ya no coinciden. Eso es el registro funcionando, no un defecto: el número que decide el switch es el pendiente.

No se abrió código de `src/`, no se ejecutó SQL, no se tocó Supabase ni Production, no se reauditó funcionalidad desde cero. Todo lo que sigue proviene de los documentos ya aceptados, de sus mediciones citadas y de los reportes de sincronización del owner.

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

**Regla de nombre:** no existe ninguna cifra llamada «total de blockers abiertos» que incluya referencias históricas. Desde `R1_2` el Universo A **sí** contiene filas cerradas —`CLOSED_ROWS = 2`—: un blocker que estaba activo, se cerró con evidencia y se queda en su universo para ver decrecer el pendiente. Eso no es lo mismo que las 13 referencias históricas del Universo B, que nunca fueron filas.

## 0.1 · Recuento por estado · universo A

```
TOTAL_REGISTRY_ROWS               = 36
OPEN_ROWS                         = 24
IN_PROGRESS_ROWS                  = 1
READY_FOR_VERIFICATION_ROWS       = 0
BLOCKED_BY_DEPENDENCY_ROWS        = 6
CLOSED_ROWS                       = 2
DEFERRED_POST_LAUNCH_ROWS         = 3
STATUS_SUM                        = 36
STATUS_SUM_EQUALS_TOTAL_REGISTRY_ROWS = YES
```

`24 + 1 + 0 + 6 + 2 + 3 = 36`. Estados mutuamente excluyentes: cada fila tiene exactamente uno, comprobado por script. Las dos filas cerradas son `BLK-FE-01` y `BLK-NOT-01`, y **no** se trasladan al Universo B en esta revisión.

El paso de 34 a 36 no es inflación del pendiente: entran dos filas nuevas —`BLK-FE-05` y `BLK-PHOTO-03`— que el corte anterior no tenía registradas, y se cierran dos —`BLK-FE-01`, que sí era del switch, y `BLK-NOT-01`, que no lo era—. El pendiente del switch se queda en `29`, pero cambia de denominador: de `29 de 29` filas del switch a `29 de 30`. Lo que baja todavía es la proporción, no la cuenta: `BLK-FE-01` sale del pendiente y `BLK-FE-05` entra.

## 0.2 · Filtro del switch · subconjunto de universo A

```
PUBLIC_SWITCH_BLOCKER_YES_TOTAL   = 30
PUBLIC_SWITCH_BLOCKER_NO_TOTAL    = 6
OPEN_SWITCH_BLOCKERS              = 23
IN_PROGRESS_SWITCH_BLOCKERS       = 1
READY_SWITCH_BLOCKERS             = 0
BLOCKED_SWITCH_BLOCKERS           = 5
CLOSED_SWITCH_BLOCKERS            = 1
SWITCH_STATUS_SUM                 = 30
SWITCH_BLOCKERS_PENDING           = 29
```

`23 + 1 + 0 + 5 + 1 = 30`. Los seis `NO` son `BLK-NOT-01` (`CLOSED`), `BLK-NOT-02` (`OPEN`), `BLK-ADMIN-01`, `BLK-ASSIST-01` y `BLK-FE-04` (`DEFERRED_POST_LAUNCH`) y `BLK-PHOTO-03` (`BLOCKED_BY_DEPENDENCY`).

**`SWITCH_BLOCKERS_PENDING = 29` ya no coincide con el total de 30**, y eso es exactamente lo previsto en `R1_1`: hay una fila del switch cerrada —`CLOSED_SWITCH_BLOCKERS = 1`, `BLK-FE-01`—. `PENDING = 23 OPEN + 1 IN_PROGRESS + 0 READY + 5 BLOCKED = 29`, y `30 − 1 = 29`. El número que decide el switch es el pendiente; el total sólo dice de dónde venimos.

## 0.3 · Vistas de espera · no aditivas

```
WAITING_COUNTS_ARE_NON_ADDITIVE   = YES
WAITING_AGENT1                    = 4
WAITING_AGENT2                    = 15
WAITING_OWNER                     = 5
WAITING_EXTERNAL_LEGAL_CONTENT    = 2
```

Estas cuatro cifras son **vistas sobre el subconjunto del switch, no particiones congeladas**: se superponen entre sí y con `BLOCKED_BY_DEPENDENCY`, y no se suman para obtener el total. Tres son cubos accionables y la cuarta es un **atributo** que cruza estados. Dos vistas distintas, ambas verdaderas:

| Vista | Definición | Reparto |
|---|---|---|
| **Accionable ahora** (`WAITING_AGENT1`, `WAITING_AGENT2`, `WAITING_OWNER`) | De los 29 pendientes, quién puede mover el blocker **hoy**: estado `OPEN` o `IN_PROGRESS` | Agent 1 `4` · Agent 2 `15` · Owner `5` · suman `24` |
| **Dueño asignado** (las 30 del switch) | Quién es el dueño, tenga o no vía libre | Agent 1 `7` · Agent 2 `16` · Owner `5` · Externo `2` · suman `30` |

La diferencia entre las dos vistas son los cinco `BLOCKED_BY_DEPENDENCY` —dos de Agent 1 (`BLK-FE-02`, `BLK-FE-03`), uno de Agent 2 (`BLK-ACCEPT-01`) y dos externos (`BLK-LEG-C-01`, `BLK-LEG-D-01`)— y la fila del switch ya cerrada `BLK-FE-01`: `24 + 5 + 1 = 30`.

`WAITING_EXTERNAL_LEGAL_CONTENT = 2` **no es un cuarto cubo accionable: es un atributo**. Cuenta las filas del switch cuyo desbloqueo depende de contenido externo, estén en el estado que estén — hoy las dos están `BLOCKED_BY_DEPENDENCY`, porque nadie del programa puede empezarlas. Por eso coincide con `OWNER_VIEW_EXTERNAL = 2` y no con un hueco en la vista accionable: si se tratara como cubo, daría `0` y el tablero perdería las dos filas externas.

**Ninguna combinación de estas cuatro cifras da 29.** El reparto que sí suma es el de la vista de dueño asignado (`7 + 16 + 5 + 2 = 30`) y el de estados, contando la fila cerrada: `23 + 1 + 0 + 5 + 1 = 30`; sin ella, los 29 pendientes son `23 + 1 + 0 + 5 = 29`.

## 0.4 · Resto del tablero

```
IN_PROGRESS_NOW                              = 1
REPO_ONLY_RISKS_REQUIRING_LIVE_CONFIRMATION  = 5
UNOWNED_ROWS                                 = 0
INVALID_STATUS                               = 0
INVALID_EVIDENCE_LEVEL                       = 0
EXCLUDED_BY_OWNER_DECISION                   = 5
HISTORICAL_CLOSED_REFERENCES                 = 13
SWITCH_BLOCKER_COUNT_RECONCILES              = YES
```

- `IN_PROGRESS_NOW = 1` — sólo `BLK-FE-05`. **Se retira la cifra anterior de 2**: contaba el paquete de notificaciones, que ya está ejecutado y verificado, y sumaba a mano un trabajo que el verificador no podía derivar. Desde aquí `IN_PROGRESS_NOW = IN_PROGRESS_ROWS`, sin excepciones ni sumandos manuales. El trabajo de medición de Agent 2 —que no crea ni cambia filas— se describe en prosa en §0.6 y en las notas de `BLK-LIVE-00..03`, no se numera.
- `REPO_ONLY_RISKS_REQUIRING_LIVE_CONFIRMATION = 5` — filas con `EVIDENCE_LEVEL = REPO_EVIDENCE_ONLY`. **Sin cambios en `R1_2`**: el hecho de que Agent 2 esté midiendo no adelanta ningún resultado.
- `EXCLUDED_BY_OWNER_DECISION = 5` — §12. Están fuera del universo A **y** fuera del B: no son filas ni cerrados, son exclusiones vigentes con condición de reapertura.
- `HISTORICAL_CLOSED_REFERENCES = 13` — universo B, §13. No entra en ningún total. Las dos filas cerradas de `R1_2` **no** se cuentan aquí.

## 0.5 · `TOP_5_CRITICAL_PATH`

Ordenado por lo que **realmente** impide el switch, no por duración.

| # | `BLOCKER_ID` | Por qué está en esta posición |
|---|---|---|
| 1 | `BLK-RULES-01` · `app.getRules` | Es condición de **existencia**, no de contenido. `WithRules` (`views.tsx:37-44`) envuelve cada ruta en un `ResourceView` sobre `app.getRules`: si esa operación no está, no hay una sola pantalla —ni siquiera `/entrar`. Está por encima de B1, que es la raíz que declara la hoja de ruta |
| 2 | `BLK-LIVE-00` · identidad del esquema V2 | Sin saber qué proyecto y qué esquema sirven al contrato `2.0.0-design.2`, las otras doce confirmaciones backend y los cinco riesgos de repositorio son indemostrables. No bloquea código: bloquea **toda la evidencia** |
| 3 | `BLK-PHOTO-01` · 12 operaciones `photo.*` | Es la puerta de `_app`. La foto es obligatoria para completar la incorporación y la elegibilidad está atada a que esté lista: sin foto no hay un solo usuario elegible, y por tanto `/ahora` no tiene a quién mostrar |
| 4 | `BLK-AHORA-01` · `ahora.getSummary` | `/ahora` es el destino post-login por decisión del owner. Con el resumen sin certificar, el switch entrega a cada usuario en un panel muerto (`F-14`). Es el blocker que convierte todo lo demás en inútil aunque funcione |
| 5 | `BLK-LEG-A-01` · 8 decisiones del owner | Ningún esfuerzo de código lo mueve. Bloquea la redacción de los tres documentos obligatorios, y con ellos la aceptación que el propio producto exige para dejar entrar. Un backend perfecto con «Texto vigente en preparación» sigue sin poder abrir |

**Fuera del top 5 por leverage, pero primero por duración:** `BLK-CHAT-01` (chat privado: 6 operaciones más realtime, consentimiento, idempotencia y limpieza de sesión). Es el tramo más largo de la ruta crítica y el que decide la fecha, no el orden.

## 0.6 · Delta aplicado · `STATUS_SYNC_EVENTS_APPLIED = 6`

Seis eventos ocurridos después del corte de `R1_1`, y nada más. Cada uno declara su fuente; ninguno se infiere.

| # | Evento | Fila | Antes | Después | Fuente |
|---|---|---|---|---|---|
| 1 | `V2_PUBLIC_LAUNCH_FRONTEND_P0_IMPLEMENTATION_PHASE1_R1` cerrado | `BLK-FE-01` | `IN_PROGRESS` | **`CLOSED`** · `CODE_MEASURED` | 12/12 T-A implementadas · 61 literales CP aplicados · typecheck limpio · 572/572 tests · build fail-closed PASS · SEO release guard PASS · worker smoke PASS |
| 2 | Nuevo trabajo de Agent 1 | `BLK-FE-05` (nueva) | — | `IN_PROGRESS` | `V2_PUBLIC_LAUNCH_FRONTEND_P0_VISUAL_AND_HIDDEN_SURFACE_ACCEPTANCE_R1`. **No se cierra hasta que llegue la evidencia** |
| 3 | Fix diferencial de notificaciones ejecutado | `BLK-NOT-01` | `BLOCKED_BY_DEPENDENCY` | **`CLOSED`** · `LIVE_BACKEND_MEASURED` | Production POSTRUN `51/51`, `complete = YES`, `failures = 0`, `V2_NOTIFICATIONS_PRODUCTION_DIFFERENTIAL_FIX_POSTRUN_VERIFIED`; R6 `72/72`, `complete = YES`, `failures = 0` |
| 4 | Alcance de notificaciones corregido | `BLK-NOT-02` | `OPEN` | `OPEN` (sin cambio de estado) | La afirmación «ninguna de las 8 operaciones está certificada» queda **superada** por el subconjunto P0 certificado; se corrige la descripción, no el estado |
| 5 | Promesa de foto en el frontend | `BLK-PHOTO-03` (nueva) | — | `BLOCKED_BY_DEPENDENCY` · switch `NO` | Copy equivalente a «Tu foto se ve desenfocada» y «Tú decides a quién mostrarla», con evidencia de la promesa `CONDITIONAL_ON_LIVE_BACKEND_CERTIFICATION` —calificador, no octavo nivel— |
| 6 | Medición de backend en curso | `BLK-LIVE-00..03` | `OPEN` | `OPEN` (sin cambio de estado) | `V2_PUBLIC_LAUNCH_LIVE_BACKEND_IDENTITY_AND_PHOTO_PRIVACY_RECON_R1`, `IN_PROGRESS`: sólo se anota el trabajo, **no se anticipa ningún resultado** |

**Trabajo de medición en vuelo, sin fila propia.** Agent 2 ejecuta `V2_PUBLIC_LAUNCH_LIVE_BACKEND_IDENTITY_AND_PHOTO_PRIVACY_RECON_R1` con el objetivo de cerrar `PREREQUISITE-00`, la identidad del backend de QA y Producción, el Storage de fotos vivo, el original privado, el blur, el reveal, el borrado, el modelo de edad y el modelo de moderación. Mientras no llegue su reporte:

- `BLK-LIVE-00`, `BLK-LIVE-01`, `BLK-LIVE-02` y `BLK-LIVE-03` **siguen `OPEN`**. Medir no es certificar; que alguien esté mirando no mueve una fila.
- `PHOTO_STORAGE_PRIVACY_LIVE_STATE_UNCONFIRMED`, `AGE_DATA_MODEL_LIVE_STATE_UNCONFIRMED` y `MODERATION_MODEL_LIVE_STATE_UNCONFIRMED` siguen abiertos y siguen siendo `REPO_EVIDENCE_ONLY`.
- No se adelanta ninguno de los ocho resultados posibles, ni en esta tabla ni en las notas de las filas.

**Notificaciones: qué se certificó y qué no.** `PRODUCTION_NOTIFICATIONS_P0_LAUNCH_SUBSET_CERTIFIED` — **no** `PRODUCTION_FULLY_CERTIFIED`. Los únicos productores que quedaron `BLOCKED` son `opin_reply` y la familia `essence_reply / like / repost`, que es coherente con `OPIN = HIDE_UNTIL_READY` y `ESENCIAS = HIDE_UNTIL_READY`: se bloquean porque el módulo del que dependen está oculto por decisión, no porque el sustrato falle. Rollback: `NOT_REQUIRED / DO_NOT_EXECUTE`.

**Lo que este delta NO toca.** Universo A / Universo B (§0.0), los seis estados y su semántica, el verificador, el `TOP_5_CRITICAL_PATH`, la clasificación `REPO_EVIDENCE_ONLY` y todas las decisiones ya cerradas. Las dos filas cerradas **se quedan en el Universo A**: no se trasladan a las referencias históricas, para poder ver cómo baja el pendiente.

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

Cada fila del universo A lleva **exactamente uno**. `CLOSED` es un estado válido del vocabulario y hoy **no lo usa ninguna fila**: los trece ítems cerrados del programa son referencias históricas del universo B y no filas. Si alguna vez se cierra una fila activa, pasa a `CLOSED_ROWS` y sale de `SWITCH_BLOCKERS_PENDING`.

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
| `NEXT_GATE` | `V2_AGENT2_PHOTO_PIPELINE_IMPLEMENTATION_R1` |
| `NOTES` | Es el blocker de mayor superficie del programa y la puerta de `_app`. La foto no se puede desactivar para lanzar antes: `ONB-01` ata la elegibilidad a que esté lista |

### `BLK-PHOTO-02` · El reveal no tiene contrapartida en el backend

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-PHOTO-02` |
| `AREA` | Foto obligatoria, blur y reveal (B2) |
| `DESCRIPTION` | El contrato expone `canOpenOriginal` y `revealState` por espectador; no existe dominio de reveal por versión ni concesión que los sostenga. Por `D-08 = A`, esto se **construye**, no se añade una guarda |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-PHOTO-01` |
| `WHAT_CLOSES_IT` | Concesión por versión y por espectador, con pedido, aceptación y revocación verificables; un intento de leer el original sin concesión falla del lado del servidor y queda registrado |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_REVEAL_DOMAIN_IMPLEMENTATION_R1` |
| `NOTES` | `D-08 = A` está condicionada a `BC-01..08`, que hoy son `REPO_EVIDENCE_ONLY`. Si el esquema real no tiene variantes, el reveal no es una guarda que falta: es un pipeline entero |

### `BLK-PHOTO-03` · La promesa de la foto depende de una medición que no existe

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-PHOTO-03` |
| `AREA` | Foto obligatoria, blur y reveal (B2) · promesa de producto |
| `DESCRIPTION` | El frontend de fase 1 aplica el copy aprobado de la foto: «Tu foto se ve desenfocada.» y «Tú decides a quién mostrarla.» Ambas frases afirman hechos del backend —original privado, derivado desenfocado servido por defecto, reveal por espectador— que hoy **no están medidos**: son exactamente las preguntas de `BLK-LIVE-01` |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `BLOCKED_BY_DEPENDENCY` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-LIVE-01` |
| `WHAT_CLOSES_IT` | La medición de sólo lectura de `BLK-LIVE-01` confirmando original privado, blur por defecto y reveal por espectador. Si la confirma, esta fila cierra y el copy se queda; si la desmiente, **se convierte en blocker P0 del lanzamiento** y el copy no puede publicarse así |
| `PUBLIC_SWITCH_BLOCKER` | `NO` |
| `NEXT_GATE` | `V2_PUBLIC_LAUNCH_LIVE_BACKEND_IDENTITY_AND_PHOTO_PRIVACY_RECON_R1` |
| `NOTES` | Evidencia de la promesa: `CONDITIONAL_ON_LIVE_BACKEND_CERTIFICATION`. **No es un octavo nivel de evidencia** —el vocabulario de §1 está congelado y el `EVIDENCE_LEVEL` de la fila sigue siendo `CODE_MEASURED`—: es un calificador, y dice que lo medido es el texto, no el hecho. **No se convierte en hecho certificado.** Es `NO` sólo mientras siga siendo una promesa retirable: el día que el copy se publique con la superficie visible sin medición, entra al switch |

### `BLK-LIVE-01` · `PHOTO_STORAGE_PRIVACY_LIVE_STATE_UNCONFIRMED`

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-LIVE-01` |
| `AREA` | Estado vivo no confirmado · almacenamiento de foto |
| `DESCRIPTION` | No hay medición del backend real sobre: bucket efectivo, público o privado, políticas de lectura y escritura, existencia y protección del original, derivados, blur, dominio de reveal, URLs firmadas frente a públicas, y quién obtiene la URL. La única evidencia disponible es del repositorio |
| `EVIDENCE_LEVEL` | `REPO_EVIDENCE_ONLY` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-LIVE-00` |
| `WHAT_CLOSES_IT` | Verificación de sólo lectura contra el backend real que responda las ocho preguntas anteriores con nombre de bucket, política y resultado. **No se cierra** con una migración |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_LIVE_PHOTO_STORAGE_PRIVACY_VERIFICATION_R1` |
| `NOTES` | El repositorio sugiere bucket público y sin política de lectura, pero eso **no** autoriza a afirmar que Production o QA estén expuestas hoy. La afirmación correcta es «no medido». **En medición:** recon en curso; la fila sigue `OPEN`, y `BLK-PHOTO-03` —la promesa del blur y del reveal— espera exactamente por esta medición |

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
| `WHAT_CLOSES_IT` | `app.getRules` certificada con revisión de reglas y de política versionada, y una ruta que renderiza sin `BACKEND_NOT_READY` con las reglas presentes |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_RULES_OPERATION_CERTIFICATION_R1` |
| `NOTES` | **Hallazgo de consolidación:** la hoja de ruta pone B1 como raíz. En el código, `app.getRules` está por encima: faltando B1 no hay sesión, pero faltando `app.getRules` no hay ni formulario de entrada. Los dos son raíz; este se lista primero porque no tiene sustituto |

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
| `WHAT_CLOSES_IT` | `getState` devuelve etapas reales (`auth_confirmation`, `photo`, `blocked`, `processing`, `complete`); `complete` exige la versión de foto esperada y rechaza una obsoleta; el usuario llega a `stage = complete` y desde ahí a `/ahora` |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_ONBOARDING_ELIGIBILITY_R1` |
| `NOTES` | `B2 → B3` es la única serialización forzada del plan. Construirlos en paralelo obliga a rehacer uno. `F-08` (activar la foto no navega) es frontend (`BLK-FE-02`), no esta fila |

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
| `NOTES` | Consecuencia directa: mientras no se mida, la privacidad **no puede** escribir «no guardamos tu edad», y el aviso de `/normas-comunidad` («sólo la usamos para verificar mayoría de edad») describe un tratamiento que V2 no realiza. **En medición:** recon en curso; la fila sigue `OPEN` |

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
| `WHAT_CLOSES_IT` | Pedir, aceptar, rechazar y caducar certificados; una solicitud no crea hilo sin aceptación; el directorio respeta la privacidad del perfil |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_REQUESTS_CERTIFICATION_R1` |
| `NOTES` | El esquema del repositorio tiene un bloqueo de contacto privado de 10 minutos; bajo la regla de hoy es `REPO_EVIDENCE_ONLY` y no se cita como comportamiento vivo |

### `BLK-SAFETY-01` · Bloqueo y reportes

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-SAFETY-01` |
| `AREA` | Bloqueo y reportes (B9) |
| `DESCRIPTION` | Las operaciones de seguridad y el alta de denuncias figuran `AVAILABLE_AFTER_BOUNDED_FIX`. `ReportReceipt` existe en el contrato, pero no hay proceso que lo produzca |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `AGENT2` |
| `DEPENDENCY` | `BLK-CHAT-01` |
| `WHAT_CLOSES_IT` | Bloquear y reportar certificados; el reporte devuelve su recibo con identificador y estado; el bloqueo surte efecto en chat y en el directorio |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_AGENT2_SAFETY_CERTIFICATION_R1` |
| `NOTES` | Su ausencia se nota el primer día de contenido público. Sin panel de moderación (`BLK-ADMIN-01`) el recibo se emite pero nadie lo atiende: eso es riesgo operativo aceptado, no un blocker de código |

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
| `NOTES` | **No describirlos todavía como política pública.** Las normas de comunidad no pueden enumerar sanciones que el backend no confirme, y el repositorio no es el backend. **En medición:** recon en curso; la fila sigue `OPEN` |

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
| `NOTES` | `D-10` es puerta de un solo sentido: lo que no se registre en el primer alta no se reconstruye, y la primera cohorte quedaría sin recibo para siempre. La etiqueta dice «edad y normas» y el payload no envía normas: eso es `F-07` en el frontend |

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

# 7 · Estado vivo no confirmado

Aquí viven las filas `REPO_EVIDENCE_ONLY`. Las tres primeras son los riesgos provisionales del programa; la cuarta es su prerequisito; la quinta es del modelo de aceptación y se registra en §6.2 porque el legal la nombra como `BC-11`/`BC-12`.

### `BLK-LIVE-00` · No se sabe qué esquema sirve al contrato V2

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-LIVE-00` |
| `AREA` | Estado vivo no confirmado · prerequisito |
| `DESCRIPTION` | `PREREQUISITE-00` sin responder: qué proyecto y qué esquema sirven al contrato `2.0.0-design.2`. Las migraciones del repositorio declaran por escrito que se prepararon localmente y no se ejecutaron. Hay proyectos distintos en juego —QA `lbabocnkvdxjuddbaarn`, Producción, y el V1 que hoy atiende `chactivo.com` |
| `EVIDENCE_LEVEL` | `REPO_EVIDENCE_ONLY` |
| `CURRENT_STATE` | `OPEN` |
| `OWNER_AGENT` | `OWNER` |
| `DEPENDENCY` | Ninguna. Es la raíz de la evidencia |
| `WHAT_CLOSES_IT` | El owner nombra el proyecto y el esquema que sirven al lanzamiento; Agent 2 lo confirma por lectura. Con eso, las doce confirmaciones y los cinco riesgos de repositorio pasan a medibles |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_LIVE_V2_SCHEMA_IDENTITY_CONFIRMATION_R1` |
| `NOTES` | Ninguna de las otras cuatro filas de esta sección puede cerrarse antes. Un dato medido en el esquema equivocado es peor que un dato ausente. **En medición:** `V2_PUBLIC_LAUNCH_LIVE_BACKEND_IDENTITY_AND_PHOTO_PRIVACY_RECON_R1` está en curso para responderla; la fila sigue `OPEN` y no se anticipa ningún resultado |

Las filas `REPO_EVIDENCE_ONLY` restantes, registradas arriba:

| `BLOCKER_ID` | Qué queda sin medir |
|---|---|
| `BLK-LIVE-01` | `PHOTO_STORAGE_PRIVACY_LIVE_STATE_UNCONFIRMED` — bucket, políticas, original, derivados, reveal, URLs |
| `BLK-LIVE-02` | `AGE_DATA_MODEL_LIVE_STATE_UNCONFIRMED` — atestación booleana frente a edad numérica |
| `BLK-LIVE-03` | `MODERATION_MODEL_LIVE_STATE_UNCONFIRMED` — sanciones, quién las aplica, cómo se obtiene el rol |
| `BLK-ACCEPT-01` | Recibo de aceptación y validación de versión vigente (§6.2) |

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

### `BLK-FE-05` · Aceptación visual y de superficies ocultas (en curso)

| Campo | Valor |
|---|---|
| `BLOCKER_ID` | `BLK-FE-05` |
| `AREA` | Frontend P0 · aceptación visual |
| `DESCRIPTION` | Verificación visual de lo implementado en fase 1 y, sobre todo, de que las superficies retiradas por decisión **quedaron realmente ocultas**: panel de presencia, OPIN y Esencias en nav, portada, asistente y `/ahora`. Trabajo en curso: `V2_PUBLIC_LAUNCH_FRONTEND_P0_VISUAL_AND_HIDDEN_SURFACE_ACCEPTANCE_R1` |
| `EVIDENCE_LEVEL` | `CODE_MEASURED` |
| `CURRENT_STATE` | `IN_PROGRESS` |
| `OWNER_AGENT` | `AGENT1` |
| `DEPENDENCY` | `BLK-FE-01` (cerrada). No depende de backend: lo que se verifica es lo que no debe aparecer |
| `WHAT_CLOSES_IT` | Capturas de cada superficie retirada demostrando su ausencia, y de cada superficie nueva con el copy aprobado. **No se marca cerrada hasta que llegue la evidencia** |
| `PUBLIC_SWITCH_BLOCKER` | `YES` |
| `NEXT_GATE` | `V2_PUBLIC_LAUNCH_FRONTEND_P0_VISUAL_AND_HIDDEN_SURFACE_ACCEPTANCE_R1` |
| `NOTES` | No sustituye la aceptación de 14 pasos con identidad real: el modo revisión del harness vale como prueba visual y nada más. `BLK-AHORA-02` sigue siendo la fila que cierra la retirada como blocker; esta la verifica y **no la cierra por inferencia** |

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
6. **Los tres `CORRECTION` del handoff legal bajan a `REPO_EVIDENCE_ONLY`.** No se reabren los documentos aceptados: el registro es el que cambia el nivel, y `BLK-LIVE-00` es la razón.
7. **No hay trabajo duplicado.** Los gates 5–16 en `DESIGN_ONLY`, los paquetes de QA sellados y los 11 archivos pendientes de ejecución se absorben en las filas B1–B9: no son filas nuevas.
8. **El registro tenía dos universos disueltos en un mismo bloque.** Las 34 filas activas y los 13 cerrados se presentaban juntos, y de ahí salía una aritmética que no podía cerrar. Se separan en §0.0 y no se vuelven a mezclar. Es el defecto que esta revisión corrige, y el verificador lo impide de aquí en adelante.
9. **El tablero ya registra movimiento sin reauditar nada.** `R1_2` no reinterpretó ninguna decisión ni volvió a medir funcionalidad: aplicó seis eventos posteriores al corte de `R1_1`. Entran dos filas que el corte no tenía (`BLK-FE-05`, `BLK-PHOTO-03`) y se cierran dos (`BLK-FE-01`, `BLK-NOT-01`). Por primera vez una fila del switch está `CLOSED` dentro del Universo A y `PUBLIC_SWITCH_BLOCKER_YES_TOTAL = 30` deja de coincidir con `SWITCH_BLOCKERS_PENDING = 29` — que es exactamente la divergencia que `R1_1` anticipó.

---

# 15 · Recuento y veredicto

Salida del verificador (`V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_2_VERIFY.py`), **recalculada leyendo las filas de este documento** —no heredada de `R1_1`— y comparada con las cifras declaradas aquí mismo.

```
UNIVERSE_A_TOTAL_REGISTRY_ROWS              = 36
  OPEN_ROWS                                 = 24
  IN_PROGRESS_ROWS                          =  1
  READY_FOR_VERIFICATION_ROWS               =  0
  BLOCKED_BY_DEPENDENCY_ROWS                =  6
  CLOSED_ROWS                               =  2
  DEFERRED_POST_LAUNCH_ROWS                 =  3
  STATUS_SUM                                = 36
  STATUS_SUM_EQUALS_TOTAL_REGISTRY_ROWS     = YES

PUBLIC_SWITCH_BLOCKER_YES_TOTAL             = 30
  OPEN_SWITCH_BLOCKERS                      = 23
  IN_PROGRESS_SWITCH_BLOCKERS               =  1
  READY_SWITCH_BLOCKERS                     =  0
  BLOCKED_SWITCH_BLOCKERS                   =  5
  CLOSED_SWITCH_BLOCKERS                    =  1
  DEFERRED_SWITCH_BLOCKERS                  =  0
  SWITCH_STATUS_SUM                         = 30
  SWITCH_BLOCKER_COUNT_RECONCILES           = YES
  SWITCH_BLOCKERS_PENDING                   = 29
PUBLIC_SWITCH_BLOCKER_NO_TOTAL              =  6

WAITING_COUNTS_ARE_NON_ADDITIVE             = YES
  WAITING_AGENT1                            =  4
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
IN_PROGRESS_NOW                             =  1
REPO_ONLY_RISKS_REQUIRING_LIVE_CONFIRMATION =  5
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
  REPO_EVIDENCE_ONLY         =  5
  OWNER_DECISION_PENDING     =  4
  PRODUCT_DECISION           =  1
  EXTERNAL_CONTENT_PENDING   =  1
  LIVE_BACKEND_MEASURED      =  1
  QA_CERTIFIED               =  0
  ───────────────────────────────
  24+5+4+1+1+1               = 36
```

**Las cinco igualdades que sostienen el tablero:**

1. `24 + 1 + 0 + 6 + 2 + 3 = 36` — estados del universo A, excluyentes, suman el total.
2. `23 + 1 + 0 + 5 + 1 + 0 = 30` — estados del filtro switch, suman su total.
3. `23 + 1 + 0 + 5 = 29` — el pendiente del switch, que ya **no** es igual a su total: `30 − 1 = 29`.
4. `30 + 6 = 36` — el filtro switch y su complemento reconstruyen el universo A.
5. `36 + 13 + 5 = 54` — universo A, más referencias históricas (universo B), más exclusiones. Los tres conjuntos son disjuntos; ese 54 no es un total de nada y no se reporta como cifra de trabajo.

`UNOWNED_ROWS = 0`. `READY_FOR_VERIFICATION_ROWS = 0`: nada está esperando verificación. Las dos filas cerradas ya la pasaron —`BLK-FE-01` con implementación medida, `BLK-NOT-01` con POSTRUN y R6 completos— y `BLK-FE-05` sigue en ejecución, no en espera.

**`V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_2_SYNCED`**

**Límites de este gate:** no se modificó código, ni SQL, ni Supabase, ni Production, ni Vercel; no se ejecutó ninguna consulta; no se reauditó funcionalidad desde cero; no se reabrió ninguno de los documentos aceptados ni se decidió por el owner ninguna de las decisiones pendientes. Los hallazgos de repositorio se registran como `REPO_EVIDENCE_ONLY` y no como estado vivo. No se anticipó ningún resultado del trabajo de medición de Agent 2. Este gate no reinterpretó ninguna decisión ni cambió el `TOP_5_CRITICAL_PATH`: aplicó **seis eventos** posteriores al corte de `R1_1` y recalculó los recuentos desde las filas.
