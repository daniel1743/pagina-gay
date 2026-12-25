# V2 · `D-LEG-05` — DECISIÓN DEL OWNER APLICADA (R1)

**Gate:** `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / POLICY / REGISTRO DE DECISIONES DEL OWNER
**Modo:** `DOCUMENTATION / DECISION APPLICATION ONLY`
**Fecha:** 2026-10-29 · **Rama:** `integrar-cambios` · **HEAD:** `f2d9d7d1`
**Decisión tomada por:** Daniel (owner) · **Fecha de la decisión:** 2026-10-29
**Naturaleza:** aplicar y registrar. **No implementa, no escribe SQL, no despliega.**

```
NO SQL. NO backend mutation. NO Production. NO deploy.
NINGUNA DECISIÓN YA CERRADA SE REABRE.
NINGUNA OPCIÓN HA SIDO ELEGIDA POR EL AGENTE.
```

---

# §0 · La decisión, literal

```
D-LEG-05 = B — OWNER_APPROVED

CONFIRMED_MINOR_CONFIRMATION_AUTHORITY =
OWNER_OR_ADMIN

SEPARATION_OF_DUTIES =
REQUIRED

REVIEW_OPENER_MAY_CONFIRM =
NO

SUPERVISOR_MAY_INVESTIGATE_AND_ESCALATE =
YES

SUPERVISOR_MAY_FINAL_CONFIRM =
NO

MODERATOR_MAY_FINAL_CONFIRM =
NO

SUPPORT_MAY_FINAL_CONFIRM =
NO

CONFIRMED_MINOR_EFFECT =
CLOSE_ACCOUNT_AND_DELETE_PERSONAL_DATA

CONFIRMED_MINOR_GRACE_PERIOD =
NONE

LEGAL_HOLD =
PREVAILS_ONLY_WHERE_STRICTLY_REQUIRED
```

**Qué es.** La opción **B** del packet consolidado
(`V2_OWNER_PENDING_DECISIONS_CONSOLIDATED_PACKET_R1.md` §D): confirmar un menor es
competencia de **`owner` o `admin`**, y **nunca** de quien abrió la revisión.

**Qué sustituye.** `CONFIRM_MINOR_AND_DELETE = BLOCKED_BY_OWNER_DECISION_D-LEG-05`
deja de ser cierto en todo documento vigente. No queda ninguna pieza del flujo de
menores esperando al owner.

---

# §1 · Lo que esta decisión **no** toca

| Decisión cerrada | Qué sigue siendo verdad | Verificación |
|---|---|---|
| `D-LEG-04` | `C` procedimiento + `A` resultado; `CONFIRMED_MINOR_GRACE_PERIOD = NONE` | la decisión **repite** `NONE`; no lo cambia |
| `D-01 = A` | 18+ por atestación. El rango del menor es `< 18` y **no se inventa** | el owner no lo reabre; no aparece en el bloque |
| `D-MOD-01..07` | `B/B/B/B/A/B/A`: owner único que delega en `admin`; escalón de sanciones; apelación; notificaciones; automatización sólo pre-publicación; retención 24/12; original sólo `owner` | la autoridad nueva **usa** el escalón que `D-MOD-01 = B` ya nombró; no lo redefine |
| `D-MOD-05 = A` | la automatización no cierra cuentas: **decide una persona** | la confirmación es humana por construcción |
| `D-ACCDEL-01/02` | baja self-service con 7 días cancelables | el menor confirmado es la **excepción** ya declarada: sin ventana |
| `D-ACCDEL-03` | `TECHNICAL_DERIVATION` (perfil borrado con `on delete set null`; `CASCADE` excluido por `D-MOD-06`) | la decisión no lo menciona; sigue igual |
| `D-MOD-06` | retención 24 meses de moderación; `legal_hold` prevalente | ver §5: la prevalencia **se acota**, no se elimina |
| `D-07 = B` | retención por clases, sin plazos nuevos | no se fija ningún plazo |

```
CLOSED_DECISIONS_REOPENED = 0
```

---

# §2 · La regla que no se puede confundir

```
SUSPECTED_MINOR  ≠  CONFIRMED_MINOR
```

| | `SUSPECTED_MINOR` | `CONFIRMED_MINOR` |
|---|---|---|
| Qué es | indicio: denuncia, declaración, revisión | hecho administrativo decidido por una persona con competencia |
| Quién actúa | staff autorizado: `moderator`+ abre; `supervisor`+ descarta | **sólo `owner` o `admin`** confirman |
| Qué se aplica | medida **cautelar**: `account_holds(preventive_minor)`, revisión, alerta, auditoría | cierre de la cuenta y eliminación de datos personales |
| Qué NO es | no es una sanción y no se apela | no es una sanción: la cuenta no debería existir |
| Efecto sobre la cuenta | suspendida preventivamente, reversible | irreversible, **sin ventana** |

**La sospecha no autoriza el borrado.** Abrir una revisión no acerca a nadie a la
confirmación: la revisión puede descartarse y de hecho se descarta con
`moderation_dismiss_minor`, que exige **dos personas distintas** y ya está
operativa.

---

# §3 · Matriz de autoridad aplicada

Leyenda de rangos, la que ya usa el paquete: `support` 1 · `moderator` 2 ·
`supervisor` 3 · `admin` 4 · `owner` 5.

| Acción | `support` | `moderator` | `supervisor` | `admin` | `owner` |
|---|---|---|---|---|---|
| Abrir sospecha (`moderation_open_minor_review`) | — | **SÍ** | SÍ | SÍ | SÍ |
| **Investigar** el indicio | — | SÍ | **SÍ** | SÍ | SÍ |
| **Escalar** la revisión | — | SÍ | **SÍ** | SÍ | SÍ |
| Descartar (`moderation_dismiss_minor`) | — | — | **SÍ** (2 personas) | SÍ | SÍ |
| **Confirmar y ordenar el cierre** | **NO** | **NO** | **NO** | **SÍ** | **SÍ** |

**Tres cosas que la matriz fija y que no se pueden derivar de otra:**

1. `supervisor` **investiga y escala**, pero **no confirma**. Es la frontera exacta
   que la decisión añade.
2. `moderator` **no confirma**, y esto es coherente con `D-MOD-02 = B`: su escalón
   llega a `restrict` ≤ 7 días; borrar una cuenta excede cualquier sanción suya.
3. `support` **no aparece en ninguna fila de menores**: su ámbito es cola e hilo
   (`AUTH-3`), y un ticket nunca se convierte en caso de moderación.

---

# §4 · Separación de funciones, formalizada

```
SEPARATION_OF_DUTIES = REQUIRED
REVIEW_OPENER_MAY_CONFIRM = NO
```

**La regla.** Quien abre la revisión **no puede** ser quien la confirma. Y la
confirmación exige **dos personas distintas en la misma fila**, no dos acciones de
la misma persona.

El sustrato ya soporta la mitad de esto y hay que decirlo con precisión:

| Pieza existente | Qué garantiza hoy | Qué falta |
|---|---|---|
| `minor_reviews.opened_by` (`not null`) | existe el autor de la apertura, persistido | — |
| `minor_reviews.reviewed_by` | quién decide | — |
| `CHECK minor_reviews_two_people`: `reviewed_by <> opened_by` | **ya** impide que el mismo staff decida su propia revisión | se activa al escribir `state ≠ suspected` |
| `moderation_dismiss_minor`: `if v_r.opened_by = v_actor.id → MINOR_REVIEW_TWO_PEOPLE_REQUIRED` | misma garantía en la RPC de descarte | — |

**Consecuencia.** La RPC de confirmación no necesita esquema nuevo para la
separación: necesita **la misma comprobación**, y la necesita **antes** de tocar
nada, porque su efecto es irreversible. `ENFORCED_BY_CONTRACT = YES` significa
exactamente esto: la regla vive en el contrato y en el servidor, no en la UI. La
UI puede ocultar el botón; la garantía es que sin ella el servidor sigue negando.

**Caso límite, declarado y no resuelto por invención.** Si `owner` abre la revisión,
el único que puede confirmarla es otro `owner` o un `admin`. La decisión no dice
qué ocurre si sólo existe **una** autoridad máxima; el sistema debe fallar cerrado
(`MINOR_REVIEW_TWO_PEOPLE_REQUIRED`), no relajar la regla. Se registra como
`D-LEG-05-EDGE-01` y **no** se resuelve aquí.

---

# §5 · `LEGAL_HOLD = PREVAILS_ONLY_WHERE_STRICTLY_REQUIRED`

Esta línea **acota** una regla que hasta hoy se aplicaba sin matices. No la anula.

| Antes (diseño de baja, §4) | Después (decisión) |
|---|---|
| `legal_hold` activo **>** baja de cuenta, siempre | `legal_hold` prevalece **sólo donde sea estrictamente necesario** |
| `execute` no corre si existe cualquier hold sobre el perfil | un hold **general** no impide la eliminación de datos personales de un menor confirmado; uno **estrictamente necesario** sí |

**Lo que no cambia.** Ningún plazo, ninguna clase, ninguna precedencia de retención
(`R-CLASS-LEGAL_HOLD` sigue `period = indefinido`), ni quién puede poner un hold
(`moderation.setLegalHold` sigue siendo `owner` por el handoff `R2`).

**El hueco que la decisión deja a la vista, y que no es del owner.** Hoy el sistema
**no puede saber** si un hold es «estrictamente necesario»: `legal_holds.reason_code`
es texto libre con longitud acotada y `legal_holds` no tiene ninguna marca de
necesidad. Sin esa distinción, la regla no es ejecutable y cualquier implementación
elegirá por su cuenta —que es exactamente lo que esta decisión prohíbe.

| Pieza | Clasificación | Resuelve |
|---|---|---|
| Vocabulario cerrado de necesidad (`strictly_required` / `general`) o lista cerrada de `reason_code` que cuentan como estrictamente necesarios | `ENGINEERING_DECISION` sobre una **lista que fija el consejo** | ingeniería, con `LC-05` |
| Qué obligaciones son «estrictamente necesarias» | `LEGAL_COUNSEL` → `LC-05` | revisión jurídica |
| **Mientras no exista**: qué hace el sistema | **Fail-closed a favor de la conservación**: si la necesidad no está probada, el hold **no** autoriza a destruir evidencia; si está probada, prevalece | derivado — no se pregunta |

**`LC-05` es nuevo** y se añade al registro: `LEGAL_COUNSEL_ITEMS_PENDING` pasa de
4 a 5. No es una decisión de producto: es una lista de obligaciones.

---

# §6 · Efecto y ventana

```
CONFIRMED_MINOR_EFFECT      = CLOSE_ACCOUNT_AND_DELETE_PERSONAL_DATA
CONFIRMED_MINOR_GRACE_PERIOD = NONE
```

Ya estaba decidido por `D-LEG-04` y se aplica sin cambios. Lo que la decisión
**no** fija, y no se inventa aquí:

| Pregunta | Estado |
|---|---|
| ¿Se borra también el **contenido publicado** por el menor? | **`LC-02`** — depende de qué sea dato personal del menor en cada norma |
| ¿Se conserva el **hecho administrativo** de la confirmación? | **SÍ**: `minor_reviews` está en `R-CLASS-MODERATION` (24 m) y su `profile_id` es `on delete set null` por diseño. Se conserva el hecho, no la prueba (`V2_BACKEND_LEGAL_MODERATION_RECONCILIATION_PREFLIGHT_R1.md:170`) |
| ¿Qué foto y derivados se borran? | los del perfil: `R-CLASS-IDENTITY`; depende de `R-09`, que **no existe** |
| ¿Se libera la cautelar? | **derivado**: sí. Confirmada la revisión, la medida cautelar pierde su causa; mantenerla sería la «sanción encubierta» que el propio comentario de la tabla prohíbe |

---

# §7 · Obligaciones derivadas — backend

Lo que la decisión **obliga** a construir. Nada de esto se escribe en este gate:
es especificación para el backend, en el mismo formato que el handoff `R2`.

## 7.1 · Operación `moderation.minor.confirm`

| Campo | Valor |
|---|---|
| Nombre de contrato | `moderation.minor.confirm` |
| Actor mínimo | **`admin` (4)** — `owner` incluido. La RPC comprueba `staff_membership_of(4)` |
| Entrada | `reviewId`, `outcomeCode = 'MINOR_CONFIRMED'`, `reasonCode` cerrado |
| Rechazos obligatorios | sin sesión (`AUTH_REQUIRED`) · rango < 4 (`FORBIDDEN`) · `review_id` inexistente (`MINOR_REVIEW_NOT_FOUND`) · `state ≠ suspected` (`MINOR_REVIEW_STATE_INVALID`) · **`opened_by = actor`** (`MINOR_REVIEW_TWO_PEOPLE_REQUIRED`) |
| Precondición de efecto | el borrado físico de foto (`R-09`) debe existir; mientras no exista, la operación **no se escribe** |
| Auditoría | una fila en `moderation_audit` con `subject_type = 'minor_review'`, `reason_code` cerrado, **sin texto libre y sin cuerpos** |
| Alerta | `staff_alert(kind = 'minor_confirmed')` — el tipo ya está declarado en `AMD-08` |

**Orden de escritura exigido** (el que hace verdadera la decisión):

```
1. validar rango y separación de funciones      ← antes de tocar nada
2. comprobar legal_hold estrictamente necesario ← si lo hay, no se borra
3. marcar la revisión como confirmed             (state, reviewed_by, decided_at, outcome_code)
4. liberar la cautelar                           (account_holds → released)
5. cerrar la cuenta                              (estado de la cuenta, no sanción)
6. borrar datos personales                       (perfil, foto y derivados, R-09)
7. auditar y alertar                             (moderation_audit + staff_alert)
```

Si un paso falla, los anteriores **no se compensan a mano**: la operación es una
transacción salvo el borrado de objetos de Storage, que se ejecuta con un estado
intermedio declarado y reintentable.

## 7.2 · Dos defectos del sustrato que esta decisión deja a la vista

Se midieron en el DDL, no se supusieron. **No se corrigen aquí** (este gate no toca
SQL): se registran para la enmienda `AMD-13`.

| # | Defecto | Evidencia | Efecto real |
|---|---|---|---|
| **D1** | `account_holds.profile_id` es `NOT NULL` con `on delete cascade` | `..._SUBSTRATE_R2.sql:245` | al borrar el perfil, la cautelar **se destruye**, contra su propio comentario de clase `R-CLASS-MODERATION; period=24m` (`:261`) |
| **D2** | `minor_reviews.hold_id` referencia `account_holds(id)` **sin** `on delete` | `:272` | el `cascade` de D1 intenta borrar una cautelar **referenciada** por la revisión → `23503`; el borrado del perfil **falla** en todo menor confirmado que tenga revisión |

**Consecuencia para el diseño.** Sin `AMD-13`, el efecto literal de la decisión
—cerrar y borrar datos personales— **no se puede ejecutar**: la FK lo impide o,
si se fuerza, se lleva por delante la evidencia de moderación que `D-MOD-06`
manda conservar 24 meses. `AMD-13` debe: hacer `profile_id` nullable con
`on delete set null`, y decidir la forma de `minor_reviews.hold_id` (nullable o
`on delete set null`) para que el hecho administrativo sobreviva sin su cautelar.

**Esto no es una decisión nueva del owner**: es la misma derivación de
`D-ACCDEL-03`, aplicada a dos tablas más.

## 7.3 · Contrato y capacidad

| Pieza | Estado | Bloqueo |
|---|---|---|
| `moderation.minor.confirm` en el contrato `design.2` | **no declarada** | revisión de contrato (ingeniería) |
| Capability correspondiente | `BLOCKED_BACKEND` | `R-09` + `AMD-13` |
| Superficie de staff | `/equipo/{caseId}` — existe como concepto, sin montar | depende de `staff_memberships` |
| UI | **no se construye** en este gate | — |

---

# §8 · Lo que sigue bloqueado, y por qué ya no es del owner

| Bloqueo | Tipo | Resuelve |
|---|---|---|
| Borrado físico de foto y derivados | `ENGINEERING_PENDING` (`R-09`) | ingeniería |
| `AMD-13` — dos FKs que impiden el efecto | `ENGINEERING_PENDING` (derivado) | ingeniería |
| Necesidad de los `legal_hold` | `LEGAL_COUNSEL` → `LC-05` | revisión jurídica |
| Alcance del borrado más allá de la cuenta | `LEGAL_COUNSEL` → `LC-02` | revisión jurídica |
| Declaración de la operación en el contrato | `ENGINEERING_PENDING` | ingeniería |
| `staff_memberships` inexistente | `BLOCKED_BACKEND` | Agent 2 |
| **`C07` del verificador `R2`** codifica el bloqueo: espera `0` funciones `%confirm_minor%` y sólo da `MATCH` en ese caso | `ENGINEERING_PENDING` (derivado) | el mismo gate que escriba la RPC |

**Sobre el SQL, dejado intacto por instrucción.** Quedan **tres** comentarios y una
comprobación con el marcador antiguo, en `..._SUBSTRATE_R2.sql:264`,
`..._RPC_R2.sql:1119` y `..._VERIFIER_R2.sql:237`. **No se tocan**: este gate no
modifica SQL, y además son ciertos —la función no existe—. `C07` es el que sí habrá
que cambiar: hoy **pasa por ausencia**, y cuando exista la RPC pasará por presencia.

**Ninguno de estos es una decisión del owner.** `D-LEG-05` está cerrada; lo que
queda es trabajo y consejo jurídico.

---

# §9 · Criterios de aceptación (cuando se implemente)

No ejecutados. Se fijan para que la decisión sea verificable, no declarativa.

| ID | Caso | Esperado | Falla si |
|---|---|---|---|
| `DL5-01` | `admin` confirma una revisión que abrió otro | confirma | se niega por rango |
| `DL5-02` | `owner` confirma | confirma | se niega por rango |
| `DL5-03` | `supervisor` intenta confirmar | `FORBIDDEN` | confirma |
| `DL5-04` | `moderator` intenta confirmar | `FORBIDDEN` | confirma |
| `DL5-05` | `support` intenta confirmar | `FORBIDDEN` | confirma o ni siquiera ve la operación |
| `DL5-06` | quien abrió la revisión intenta confirmarla | `MINOR_REVIEW_TWO_PEOPLE_REQUIRED` | confirma |
| `DL5-07` | confirmar una revisión ya descartada | `MINOR_REVIEW_STATE_INVALID` | cambia el estado |
| `DL5-08` | confirmar dos veces | la segunda falla con estado inválido; **0** filas nuevas de auditoría duplicada | idempotente por accidente sin rastro |
| `DL5-09` | `legal_hold` **estrictamente necesario** activo | no se borra; la revisión queda `suspected` con alerta | se borra igual |
| `DL5-10` | `legal_hold` **general** activo | se borra lo personal; el hold sigue vivo para lo que cubre | se bloquea todo |
| `DL5-11` | evidencia de moderación tras la confirmación | `minor_reviews` conserva el hecho con `profile_id` nulo; `moderation_audit` intacta | el hecho desaparece |
| `DL5-12` | foto original y derivado tras la confirmación | borrados; el reveal vigente queda `invalidated` | quedan objetos accesibles |
| `DL5-13` | intento de confirmar por la UI sin rango | el servidor niega aunque la UI lo permita | la UI es la única guarda |
| `DL5-14` | auditoría de la confirmación | `reason_code` cerrado, sin texto libre, sin cuerpos | hay PII del menor en la auditoría |
| `DL5-15` | separación de funciones | ningún camino permite que `opened_by` confirme | hay un camino alternativo |

---

# §10 · Fuentes actualizadas en este gate

Cada marcador vivo se sustituye por el estado real. **No se editan las copias
congeladas de `v2-integration/preserved/`**: son evidencia histórica y su marcador
describe lo que era cierto cuando se escribieron.

| Archivo | Antes | Después |
|---|---|---|
| `V2_PHOTO_ACCOUNT_DELETION_BACKEND_DESIGN_R1.md:7` | `BLOCKED_BY_OWNER_DECISION_D-LEG-05` | `DISEÑADA · D-LEG-05 = B aplicada` |
| ídem `:21` | fila `BLOCKED` | `READY (diseño)` · bloqueo `R-09` + `AMD-13` |
| ídem `:179` | `CONFIRM_MINOR_AND_DELETE = BLOCKED_…` | `DESIGNED_BY_D-LEG-05_B` |
| ídem `:275` | `… = BLOCKED_BY_OWNER_DECISION_D-LEG-05` | `= DESIGNED · BLOCKED_BY_R-09` |
| ídem `:282` | «decisiones que esperan al owner: `D-ACCDEL-03` y `D-LEG-05`» | sólo `D-ACCDEL-03`, y no es del owner |
| `V2_MODERATION_CAPABILITIES_FRONTEND_HANDOFF_R1.md:113-114` | «No existe y no se declarará hasta que el owner resuelva» | operación declarada, actor `admin`+, SoD, `BLOCKED_BACKEND` |
| `V2_AUTH_ONBOARDING_ELIGIBILITY_QA_INTEGRATION_PREFLIGHT_R1.md:291` | `CONFIRMED_MINOR = BLOCKED_BY_D-LEG-05` | `DESIGNED · R-09` |
| ídem `:349` | misma línea en el bloque de salida | ídem |
| `V2_MODERATION_SUPERVISOR_STAFF_QA_IMPLEMENTATION_PLAN_R2.md` §5 | «Decisión que sigue esperando al owner» | decisión aplicada; bloqueo técnico `R-09` + `AMD-13`. También cambia `§11` PASO 0 (`RESUELTA`) y el catálogo de enmiendas, donde `AMD-13` queda declarada **propuesta y fuera del paquete** |
| `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_HANDOFF_R2.md` §4.2 | sin la operación | `moderation.minor.confirm` requerida, `BLOCKED_BACKEND` |
| `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md` | 7 decisiones | **8** aplicadas; `D-LEG-05` añadida |
| `V2_LEGAL_OWNER_DECISION_PACKET_R1.md` | 7 filas | nota de la 8.ª, con enlace a este registro |
| `V2_OWNER_PENDING_DECISIONS_CONSOLIDATED_PACKET_R1.md` | `D-LEG-05` `PENDING` · 8 pendientes | `OWNER_APPROVED` · **7** pendientes |

---

# §11 · Verificación

| Comprobación | Resultado |
|---|---|
| `D_LEG_05_STATUS` | **`OWNER_APPROVED`** |
| Opción aplicada | **`B`** |
| `CONFIRMED_MINOR_CONFIRMATION` | **`OWNER_OR_ADMIN`** |
| `SEPARATION_OF_DUTIES` | **`ENFORCED_BY_CONTRACT`** |
| `REVIEW_OPENER_MAY_CONFIRM` | **`NO`** |
| `SUPERVISOR_MAY_FINAL_CONFIRM` | **`NO`** (investiga y escala: **SÍ**) |
| `MODERATOR_MAY_FINAL_CONFIRM` | **`NO`** |
| `SUPPORT_MAY_FINAL_CONFIRM` | **`NO`** |
| `CONFIRMED_MINOR_EFFECT` | **`CLOSE_ACCOUNT_AND_DELETE_PERSONAL_DATA`** |
| `CONFIRMED_MINOR_GRACE_PERIOD` | **`NONE`** |
| `LEGAL_HOLD` | **`PREVAILS_ONLY_WHERE_STRICTLY_REQUIRED`** · mecanismo **GAP** (`LC-05`) |
| `BLOCKED_BY_D_LEG_05_REFERENCES_REMAINING` | **0 / 7** en documentación viva — 7 marcadores en 4 documentos, todos sustituidos (3 diseño, 1 handoff de capacidades, 2 preflight, 1 plan QA). Quedan **7** en copias congeladas de `v2-integration/preserved/` (intactas por diseño) y **3 en comentarios SQL** más `C07` (intactos por «NO modificar SQL») |
| `OWNER_DECISIONS_PENDING_BEFORE` | **8** |
| `OWNER_DECISIONS_PENDING_AFTER` | **7** |
| `LEGAL_COUNSEL_ITEMS_PENDING` | **5** (se añade `LC-05`) |
| Decisiones cerradas reabiertas | **0** |
| `SQL_EXECUTED` | **NO** |
| `PRODUCTION_CHANGED` | **NO** |
| `DEPLOY` | **NO** |
| `CODE_MODIFIED` | **NO** |
| `LEGAL_TEXT_PUBLISHED` | **NO** |
| `CONFIRM_MINOR_RPC_WRITTEN` | **NO** |

---

# Veredicto

`V2_D_LEG_05_OWNER_DECISION_APPLIED`

La confirmación de un menor deja de ser una pregunta y pasa a ser una regla:
`owner` o `admin`, nunca quien abrió la revisión, sin ventana y con el cierre y el
borrado como efecto. La sospecha sigue siendo reversible y la confirma una persona,
no un sistema.

Tres cosas quedan dichas para que no se descubran implementando. La primera: la
decisión **acota** `legal_hold` a lo estrictamente necesario, y hoy el sistema no
puede distinguir «necesario» de «existe» —eso es `LC-05`, y mientras no exista la
implementación debe conservar, no destruir. La segunda: dos claves ajenas del
sustrato (`account_holds` con `cascade`, `minor_reviews.hold_id` sin `on delete`)
hacen que el efecto literal **falle o destruya evidencia**; eso es `AMD-13`, no una
decisión. La tercera: el efecto completo depende de `R-09`, que no existe, así que
la operación se especifica hoy y se escribe cuando el borrado físico sea real.

**STOP.**
