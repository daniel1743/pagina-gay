# V2 · ESTADO VIVO DEL HANDOFF JURÍDICO — RECONCILIACIÓN (R1)

**Gate:** `V2_LEGAL_COUNSEL_PRELAUNCH_HANDOFF_PACKET_R1` (reemitido 2026-10-31)
**Agente:** AGENTE 3 NARANJA · **Modo:** `DOCUMENTATION / LEGAL HANDOFF ONLY`
**Fecha:** 2026-10-31 · HEAD `f2d9d7d1`

```
Este documento NO enmienda el paquete.
El paquete sigue siendo V2_LEGAL_COUNSEL_PRELAUNCH_HANDOFF_PACKET_R1.md (41 KB, 2026-10-29).
Esto es la reconciliación de estado que faltaba para cerrar el gate.
```

---

## §0 · STATUS RECOVERY

```
GATE_ID                = V2_LEGAL_COUNSEL_PRELAUNCH_HANDOFF_PACKET_R1
CURRENT_STATUS         = DELIVERED · CLOSED (paquete completo) + ESTADO VIVO RECONCILIADO HOY
FILES_CHANGED          = 0
FILES_CREATED          = 1   (V2_LEGAL_COUNSEL_PRELAUNCH_HANDOFF_PACKET_R1.md, 2026-10-29 00:12, 41.983 B)
ADDITIONAL_ARTIFACT    = V2_LEGAL_COUNSEL_RESPONSE_IMPACT_MAP_R1.md (2026-10-30 10:18, 25.154 B)
LAST_SUCCESSFUL_STEP   = §13 · Salida → `V2_LEGAL_COUNSEL_PRELAUNCH_HANDOFF_PACKET_READY`
TESTS_OR_CHECKS_RUN    = 0 automatizados · verificación documental y de código (read-only)
PENDING_SECTIONS       = 0 dentro del paquete (§0 … §13 existen y están completas)
UNSAVED_WORK           = NONE
COUNSEL_RESPONSES_RECEIVED = 0   (no existe ningún documento de respuesta del abogado)
BLOCKERS               = 5 preguntas P0 sin responder · 3 datos del owner · 5 dependencias de ingeniería
EXACT_NEXT_SAFE_STEP   = entregar el paquete al abogado tal cual y recoger las 15 respuestas;
                         no editar textos legales ni código antes
```

**Por qué no se empieza de cero:** el paquete existe, está completo y su veredicto fue
`READY`. Lo que faltaba no eran secciones, eran **contadores vivos**: entre su emisión
(2026-10-29) y hoy se aplicaron decisiones que cambian qué está cerrado por owner y qué
sólo espera implementación. Eso es lo que reconcilia este documento.

---

## §1 · Qué cambió desde el paquete

Decisiones aplicadas **después** del paquete y que alteran el estado de sus preguntas:

| Decisión | Fecha | Efecto sobre el paquete |
|---|---|---|
| `D-LEG-05 = B` (menor confirmado: owner/admin, separación de funciones) | 2026-10-29 16:09 | **Q-09 deja de ser decisión del owner.** Sigue abierta como revisión jurídica y como ingeniería |
| `D-ACCDEL-01 = A` · `D-ACCDEL-02 = 7 días` | 2026-10-29 | **Q-10 deja de ser decisión del owner.** Sigue abierta: `accountDeletion = NOT_NEEDED_V2` en el contrato |
| `D-07 = B` (siete clases de retención) · `D-MOD-06` intacta | 2026-10-29 | Q-06 pasa de «5 clases sin plazo» a **7 clases**, 2 sin clase por inexistencia |
| `D-02 = A` (`/legal/normas` canónica; legado redirige) | 2026-10-29 | resuelta la ruta; el **texto** sigue sin publicar |
| `D-LEG-03 = A` (historial de aceptaciones, no estado) | 2026-10-29 | `R-03` desbloqueado por decisión; **abierto por implementación** |
| `D-SUP-02` + `SUP-NOLOGIN-01 = A` | 2026-10-30 | Q-12 (canal de privacidad) sigue `OWNER_DATA` (`OI-03`); **no** se publica buzón |
| `D-PRIV-01` (tipografía autohospedada) | 2026-10-29 | no cierra Q-05: GA4 sigue vivo en la build V1 |

```
DECISIONES_REABIERTAS = 0
DECISIONES_OWNER_APPROVED_VIGENTES = 7   (D-01, D-02, D-07, D-LEG-01 … D-LEG-04)
DECISIONES_CERRADAS_LISTADAS = 13
```

**Regla aplicada al revisar marcadores históricos:** un `PENDING` del paquete que una
decisión posterior cerró **no se cuenta como abierto del owner**. Se cuenta, si
corresponde, como abierto de ingeniería o de revisión jurídica. `OWNER_DECISIONS_PENDING = 0`.

---

## §2 · Los 15 ítems vivos, en cuatro cubos

Un mismo ítem puede exigir dos cosas a la vez. La columna «bloquea» indica si impide
publicar textos antes del lanzamiento.

| Ítem | Materia | COUNSEL | OWNER_DATA | ENGINEERING | Bloquea publicación |
|---|---|---|---|---|---|
| `Q-01` | identificación publicable del responsable | **REQUIRED** | **`OI-01`** | — | **SÍ · P0** |
| `Q-02` | ley aplicable y tribunales | **REQUIRED** | depende de `OI-01` | — | no |
| `Q-03` | base jurídica de las 22 categorías | **REQUIRED** | — | — | **SÍ · P0** |
| `Q-04` | encargados y transferencias (8) | **REQUIRED** | **`OI-02`** | — | no |
| `Q-05` | cookies y analítica (GA4 vs «0 cookies») | **REQUIRED** | — | **medición de build** | **SÍ · P0** |
| `Q-06` | plazos de conservación (7 clases) | **REQUIRED** | — | purga por clase | no |
| `Q-07` | encuentros fuera de plataforma | **REQUIRED** | — | — | no |
| `Q-08` | licencia de contenido | **REQUIRED** | — | — | no |
| `Q-09` | menores: diligencia, conservación, comunicación | **REQUIRED** | — | **`AMD-13`** · 2 FK · `reason_code` | **SÍ · P0** |
| `Q-10` | baja como requisito de lanzamiento | **REQUIRED** | — | `accountDeletion = NOT_NEEDED_V2` | **SÍ · P0** |
| `Q-11` | borrado de foto y derivados | **REQUIRED** | — | borrado de objeto **no existe** | no |
| `Q-12` | canal de privacidad | **REQUIRED** | **`OI-03`** | — | no |
| `Q-13` | preaviso de cambios materiales | **REQUIRED** | — | — | no |
| `Q-14` | comunicación a autoridades | **REQUIRED** | — | — | no (`POST_LAUNCH_SAFE`) |
| `Q-15` | diligencia de la moderación mínima | **REQUIRED** | — | **`R-04A` P0 no construida** | no |

```
LEGAL_COUNSEL_ITEMS_TOTAL = 15
LEGAL_COUNSEL_ITEMS_CLOSED = 0      (ninguna respuesta del abogado recibida)
LEGAL_COUNSEL_ITEMS_OPEN = 15
LEGAL_COUNSEL_ITEMS_BLOCKING_PUBLICATION = 5    (Q-01 Q-03 Q-05 Q-09 Q-10)
```

---

## §3 · Los cuatro cubos, con sus números

```
COUNSEL_REQUIRED      = 15    (los 15 ítems; 0 respondidos)
OWNER_DATA_REQUIRED   = 3     (OI-01 identidad · OI-02 proveedores · OI-03 buzón)
OWNER_DECISIONS_REQUIRED = 0
ENGINEERING_REQUIRED  = 5     (Q-05 Q-09 Q-10 Q-11 Q-15) — dependencias ligadas a counsel
ENGINEERING_BACKEND_REQUIREMENTS = 22   (R-01 … R-22 del paquete legal de backend)
LEGAL_TEXT_BLOCKED    = 3     (términos · privacidad · normas) → documentos publicados: 0
READY_FOR_PRELAUNCH   = NO
```

**`OWNER_DATA_REQUIRED` no es trabajo del owner decidible.** `OI-01` (identificación del
responsable), `OI-02` (regiones/encargados reales) y `OI-03` (buzón verificado) son
**datos** que sólo el owner posee, no elecciones que se ofrecen en un packet. Y **no se
rellenan por inferencia**: dos contradicciones ya se detectaron (C-1 contacto · C-2
proveedores; F-1 GA4 contra «0 cookies»).

**Lo que no se pide y no se debe pedir:** RUT, domicilio inventado, asumir que la
identificación fiscal deba ser pública, ni elegir el canal de privacidad por el owner.

---

## §4 · Materias del gate, una por una

| Materia | Estado vivo | Cubo |
|---|---|---|
| **`legal_hold`** | decisión del owner aplicada: `PREVAILS_ONLY_WHERE_STRICTLY_REQUIRED`. El **mecanismo es un GAP**: `legal_holds.reason_code` es texto libre, sin marca de necesidad, y `R-08` no está implementado | `ENGINEERING` + `COUNSEL` (`LC-05`) |
| **baja de cuenta** | `D-ACCDEL-01 = A`, `D-ACCDEL-02 = 7 días`, `AUTOMATED_ACCOUNT_CLOSURE = FORBIDDEN`. `accountDeletion` no existe en el contrato | `ENGINEERING` (`R-09`, `R-22`) + `COUNSEL` (Q-10) |
| **menor confirmado** | `D-LEG-05 = B` aplicada: `OWNER_OR_ADMIN`, separación de funciones obligatoria, `GRACE_PERIOD = NONE`, efecto = cierre + borrado de datos personales. Bloqueada por `AMD-13` (2 FK) | `ENGINEERING` + `COUNSEL` (Q-09) |
| **retención** | `D-07 = B` (7 clases) · `D-MOD-06` intacta (24/12 meses) · **0 plazos numéricos nuevos** · 2 categorías sin clase por inexistencia | `COUNSEL` (Q-06) |
| **privacidad** | `D-PRIV-01` aplicada (tipografía autohospedada, `ESSENTIAL_ONLY` medido en V2). La build V1 sigue con GA4 | `COUNSEL` (Q-05) + `ENGINEERING` (medición) |
| **aceptación de términos/normas** | `D-LEG-03 = A` (historial). `V2_LEGAL_ACCEPTANCE_QA_CANDIDATE_R1.sql` existe como `QA_ONLY · PREPARED_NOT_EXECUTED`. Ruta canónica `/legal/normas`; legado redirige; `LEGACY_NORMS_TEXT_STATUS = NOT_IN_FORCE` | `ENGINEERING` (`R-03`) |
| **publicación final de textos** | `DOCUMENTOS_PUBLICADOS = 0/3`. Las 4 rutas de `/legal` muestran estados «en preparación» honestos | `LEGAL_TEXT_BLOCKED` |

```
PROMESAS_DE_BORRADO_NO_CERTIFICADAS = 4   (R-22)
TENSIONES_MEDIDAS = 8 · REQUISITOS = 22 · CLASES_DE_RETENCION = 7
```

---

## §5 · Separación de responsabilidades

| Cubo | Qué falta exactamente | Quién |
|---|---|---|
| **LEGAL** | 15 respuestas; 5 deciden si hay lanzamiento con textos | abogado |
| **ENGINEERING** | 22 requisitos de backend + medición de build + `AMD-13` + borrado real de Storage | MORADO / ingeniería |
| **OWNER_DATA** | 3 datos que sólo el owner posee | owner **informa**, no decide |
| **OWNER_DECISION** | **nada** | — |

```
NO publicar ningún texto legal todavía.
NO rellenar un bloque BLOCKED_BY_OWNER_DATA con un dato plausible.
NO cerrar R-03 por decisión de ingeniería.
NO declarar LEGAL_READY porque las decisiones estén tomadas.
```

---

## §6 · Salida

```
GATE_ID = V2_LEGAL_COUNSEL_PRELAUNCH_HANDOFF_PACKET_R1
CURRENT_STATUS = DELIVERED · STATUS_RECONCILED

LEGAL_COUNSEL_ITEMS_TOTAL = 15
LEGAL_COUNSEL_ITEMS_CLOSED = 0
LEGAL_COUNSEL_ITEMS_OPEN = 15

OWNER_DECISIONS_REQUIRED = 0
OWNER_DATA_REQUIRED = 3
ENGINEERING_DEPENDENCIES = 5        (22 requisitos de backend en total)

LEGAL_PUBLICATION_READY = NO        (0 de 3 documentos)
PRELAUNCH_LEGAL_READY = NO

CODE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
LEGAL_TEXT_MODIFIED = NO
OWNER_DECISIONS_REOPENED = 0
SUP_NOLOGIN_01 = "A"   (no reabierta)
```

```
VEREDICTO: V2_LEGAL_COUNSEL_PRELAUNCH_HANDOFF_READY
```

**STOP.** El paquete se entrega; no se implementa, no se publica texto y no se toca
`approved/`, el backend ni Production.
