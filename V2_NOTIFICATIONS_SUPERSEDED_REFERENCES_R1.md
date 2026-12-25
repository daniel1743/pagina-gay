# V2 · REFERENCIAS SUPERADAS DE LA TAXONOMÍA DE NOTIFICACIONES (R1)

**Gate:** `V2_NOTIFICATIONS_CANONICAL_TAXONOMY_MASTER_RECONCILIATION_R1`
**Modo:** `READ_ONLY / DOCUMENTATION ONLY`
**Fecha:** 2026-10-29 · HEAD `f2d9d7d1`
**Fuente vigente:** `V2_NOTIFICATIONS_CANONICAL_TAXONOMY_MASTER_R1.md`

```
DOCUMENTOS_BORRADOS      = 0
DOCUMENTOS_EDITADOS      = 0
REFERENCIAS_CLASIFICADAS = 22  (10 desactualizadas · 2 de otro eje · 4 de contrato · 6 correctas ya en 21)
```

> **Regla de este documento:** el historial **no se borra y no se reescribe**. Un documento de octubre que dice «19 eventos» no es basura: es el registro de lo que se creía entonces. Lo que sí es un error es **citarlo hoy** como cifra vigente. Este documento existe para que nadie tenga que adivinarlo.

---

# §0 · Método

Para cada mención de un tamaño de conjunto se registran cinco cosas:

| Campo | Por qué |
|---|---|
| **Documento y línea** | verificable, no «en algún sitio» |
| **Qué dice** | literal, no parafraseado |
| **Fecha del documento** | decide si el error es histórico o contemporáneo |
| **Clase** | `SUPERSEDED_BY_NOTIFICATION_MASTER_R1` · `HISTORICAL_COUNT` · `CONTRACT_COUNT` · `DIFFERENT_AXIS` |
| **Qué leer en su lugar** | la referencia viva |

**La fecha es el criterio de justicia.** `D-MOD-04 = B` fijó 21 eventos el **2026-10-29** (`V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1.md:38`). Todo documento anterior a esa fecha que diga 19 **tenía razón**. Todo documento de esa fecha o posterior que diga 19 **está mal**.

```
CORTE = 2026-10-29 · D-MOD-04=B · 19 → 21
```

---

# §1 · Las 10 desactualizadas

## §1.1 Escritas **antes** del corte: correctas en su momento

| # | Documento | Dice | Fecha | Clase | Leer en su lugar |
|---|---|---|---|---|---|
| 1 | `V2_SUPPORT_NOTIFICATIONS_PRODUCT_ACCEPTANCE_R1.md:241,263,317,385` | «19 eventos», «8 categorías», «9 intents» | 2026-10-27 | `HISTORICAL_COUNT` | Maestro `§G`; R2 `§1` |
| 2 | `V2_SUPPORT_NOTIFICATIONS_OWNER_DECISIONS_OD_S1_S8_R1.md:126` | «El conjunto de 19 eventos y la regla una acción = una notificación» | 2026-10-27 | `HISTORICAL_COUNT` | Maestro `§A` |
| 3 | `V2_ADMIN_PANEL_V1_CAPABILITY_INVENTORY_R1.md:201` | «la taxonomía V2 es de 19 eventos» | 2026-10-28 | `HISTORICAL_COUNT` | Maestro `§G.1` |
| 4 | `V2_ADMIN_PANEL_V2_MODULE_PROPOSAL_R1.md:38` | «la taxonomía de 19 eventos» | 2026-10-28 | `HISTORICAL_COUNT` | Maestro `§G.1` |
| 5 | `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISION_PACKET_R1.md:180` | «La taxonomía canónica tiene 19 eventos» | 2026-10-29 (packet, previo a la aplicación) | `HISTORICAL_COUNT` | `…OWNER_DECISIONS_APPLIED_R1.md:165` |

## §1.2 La matriz de copy que este gate sustituye

| # | Documento | Dice | Clase | Leer en su lugar |
|---|---|---|---|---|
| 6 | `V2_NOTIFICATIONS_CANONICAL_EVENT_COPY_MATRIX_R1.md:20,35,224` | «19 eventos canónicos», «19 con título, cuerpo…» | `SUPERSEDED_BY_NOTIFICATION_MASTER_R1` | **`…COPY_MATRIX_R2.md`** (21 filas) |

Es la única sustitución **de contenido íntegro**: R2 reproduce las 19 filas de R1 sin tocar una coma y añade 2. R1 se conserva porque es el acta de lo aprobado antes de `D-MOD-04=B`.

## §1.3 Escritas el **mismo día** del corte: superadas, y tres de ellas defectuosas

| # | Documento | Dice | Fecha | Clase |
|---|---|---|---|---|
| 7 | `V2_SUPPORT_TICKETS_ADMIN_PRODUCT_CONTRACT_R1.md:34` | «**19 canónicos**, 8 categorías, 9 `intent`» | **2026-10-29** | `SUPERSEDED_BY_NOTIFICATION_MASTER_R1` |
| 8 | `V2_SUPPORT_TICKETS_ADMIN_PRODUCT_CONTRACT_R1.md:55` | «el conjunto canónico tiene **19 eventos**» | **2026-10-29** | idem |
| 9 | `V2_SUPPORT_TICKETS_OWNER_DECISION_PACKET_R1.md:25` | «19 eventos canónicos y “una acción = una notificación” — Cerrada» | **2026-10-29** | idem |
| 10 | `V2_MODERATION_SUPERVISOR_STAFF_PRODUCT_CONTRACT_R1.md:219` | «matriz canónica de 19 eventos» | 2026-10-29 | idem (superado por su propio `D-MOD-04=B`) |

### §1.3.1 Nota de responsabilidad

Los documentos 7, 8 y 9 son **míos** (7 y 8 son dos líneas del mismo archivo), del gate de soporte inmediatamente anterior. Se escribieron el mismo día en que `D-MOD-04=B` fijó 21 y no incorporaron el delta. La decisión de producto que contenían sigue siendo correcta —soporte aporta 3 eventos y excluye 2— pero **la cifra del conjunto era falsa**.

```
DEFECTOS_PROPIOS_REGISTRADOS = 2 documentos · 3 líneas
CORRECCIÓN = este maestro + R2; los documentos no se editan (son el acta del gate)
```

El documento 10 tiene una explicación distinta y no una excusa: el contrato de producto de moderación escribió «matriz canónica de 19 eventos» en la línea 219 y su propia decisión aplicada, el mismo día, la movió a 21 sin volver a esa línea. Es el caso normal de dos documentos del mismo día en los que el segundo no actualiza al primero; se registra como superado, no como negligencia.

```
RESPONSABILIDAD = 2 documentos · 3 líneas  (7, 8 y 9)
SUPERADOS SIN DEFECTO DE AUTOR = 1 documento (10)
```

## §1.4 Un caso especial: handoff superado dentro de su propia familia

| # | Documento | Dice | Clase | Leer en su lugar |
|---|---|---|---|---|
| — | `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_HANDOFF_R1.md:595` | «Ampliación de la taxonomía de 19 eventos sin `D-MOD-04`» | `HISTORICAL_COUNT` | `…HANDOFF_R2.md:250` (21 eventos) |

No entra en las 10 porque su sucesor **ya existe en la misma familia** y lo dice bien. No requiere acción.

---

# §2 · Las dos «21» que no son el conjunto

| Documento | Dice | Clase | Qué es en realidad |
|---|---|---|---|
| `V2_NOTIFICATIONS_EVENT_MATRIX_R1.md:50` | «21 eventos identificados · 7 `BACKEND_ONLY` · 1 `CONTRACT_ONLY` · 13 `MISSING`» | `DIFFERENT_AXIS` | Inventario de auditoría del backend: incluye 3 eventos que el contrato no conoce y 13 que no existían |
| `V2_NOTIFICATIONS_GAP_MAP_R1.md:4` | remite a «(21 eventos)» | `DIFFERENT_AXIS` | Remite al inventario anterior |

**Por qué esto es peligroso.** Coincide en el número con el conjunto canónico y no coincide en una sola fila. `…EVENT_MATRIX_R1.md:202` lo dice con claridad: el contrato está «por detrás en 3» (`private_contact_request`, `private_contact_accepted`, `report_update`) que el backend legacy ya emite y el contrato desconoce. Los tres están **no adoptados** en la matriz de copy R2 `§5.2`, y `report_update` además tiene nombre canónico distinto (`report_status_changed`).

> Quien lea «21 eventos» en el inventario y crea que es la lista canónica reintroducirá dos eventos sin superficie y uno duplicado.

**Acción:** ninguna sobre el documento. El maestro `§0.1` lleva la advertencia.

---

# §3 · Los documentos que describen el contrato y **no** están desactualizados

`v2-integration/push-architecture/` habla del contrato `2.0.0-design.2`, que **sí** declara 15 eventos y 7 categorías. Decir «15 eventos canónicos» ahí es correcto **sobre el contrato**.

| Documento | Línea | Dice |
|---|---|---|
| `CHACTIVO_V2_NOTIFICATION_CAPABILITY_MATRIX.md` | 121 | «7 categorías de preferencia, 15 eventos canónicos» |
| `CHACTIVO_V2_NOTIFICATION_CONTRACT_REVISION_PROPOSAL.md` | 101, 240 | «15 eventos canónicos y 7 categorías» |
| `CHACTIVO_V2_NOTIFICATION_BACKEND_DEPENDENCIES.md` | 116 | «El contrato representa los 15 eventos aunque 12 no tengan productor» |
| `CHACTIVO_V2_NOTIFICATION_EVENT_MATRIX.md` | 363 | «Total: 15 eventos. 3 producibles…» |

**4 archivos, 5 líneas, 0 correcciones.** Son el eje 1 del maestro (`§G.1`). Marcarlos como «desactualizados» sería el error contrario: haría creer que el contrato ya cambió, cuando **no se ha tocado** (`NO contratos modificados`).

---

# §4 · Los `18/21` no se reclasifican

Estos documentos cuentan **implementación en QA tras el paquete de moderación**, y son exactos:

| Documento | Línea |
|---|---|
| `V2_BACKEND_LEGAL_MODERATION_RECONCILIATION_PREFLIGHT_R1.md` | 39, 462, 530 |
| `V2_LEGAL_BACKEND_HANDOFF_REQUIREMENTS_R1.md` | 221 |
| `V2_LEGAL_BACKEND_HANDOFF_REQUIREMENTS_R2.md` | 65 |
| `V2_LEGAL_BACKEND_IMPLEMENTATION_MAP_R1.md` | 81 |
| `V2_LEGAL_PACKAGE_CONSOLIDATED_R1.md` | 2379 |
| `V2_LEGAL_PACKAGE_CONSOLIDATED_R2.md` | 2632 |
| `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_PREFLIGHT_R1.md` | 283, 388 |

```
REFERENCIAS_18_21_RECLASIFICADAS = 0
```

El gate de soporte trató esta cifra como si fuera un error de producto. **No lo era**: es el contador del eje 5. La premisa equivocada estaba en *nombrar* mal los 3 restantes, no en el número. Queda escrito aquí para que no se repita la corrección innecesaria.

---

# §5 · Los que ya dicen 21 y son coherentes

Sin acción, citables:

| Documento | Línea |
|---|---|
| `V2_ESENCIAS_BACKEND_HANDOFF_REQUIREMENTS_R1.md` | 234 |
| `V2_OPIN_BACKEND_HANDOFF_REQUIREMENTS_R1.md` | 291 |
| `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1.md` | 147 |
| `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1.md` | 38, 165, 177 |
| `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_HANDOFF_R2.md` | 29, 250, 544, 632, 652, 681 |
| `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_PREFLIGHT_R1.md` | 28, 172 (como objetivo) |

---

# §6 · Tabla de sustitución, de un vistazo

| Si el documento dice… | Significa hoy… | Cita correcta |
|---|---|---|
| «19 eventos canónicos» | 21 canónicos | Maestro `§A` |
| «18/21» | 18 de 21 aceptados **en QA**, tras un paquete **no ejecutado** | Maestro `§G.1` |
| «15 eventos canónicos» | correcto: el contrato declara 15 de 21 (eje 1) y el producto tiene 21 (eje 3). Nunca es un error, siempre es un eje | Maestro `§G.1` |
| «21 eventos identificados» | inventario de auditoría, **no** el conjunto canónico | Maestro `§0.1` |
| «faltan 3» | frase prohibida: falta decir de qué conjunto y en qué entorno | Maestro `§G.2` |
| «8 categorías» | correcto | R2 `§1.2` |
| «9 intents» | **10** desde la inclusión de `moderation` | R2 `§1.3` |
| «9 categorías» (paquete de moderación) | 8; el paquete añade dos que el producto no define | Maestro `§C.3` |

---

# §7 · Qué no se hace con este documento

| Prohibido | Por qué |
|---|---|
| Editar los documentos listados para «corregir» la cifra | Son actas de un gate con su fecha y su veredicto. Reescribirlas destruye la trazabilidad |
| Borrar la matriz de copy R1 | Es el registro de lo aprobado antes de `D-MOD-04=B`, y R2 la reproduce |
| Marcar los documentos de contrato como desactualizados | Describen el contrato, que no ha cambiado |
| Añadir «aviso: desactualizado» dentro de los `.md` históricos | Un aviso dentro de un acta la convierte en otra acta. El índice es este documento |
| Reclasificar los `18/21` como errores | Son correctos en su eje |

---

# §8 · Veredicto

`V2_NOTIFICATIONS_SUPERSEDED_REFERENCES_READY`

22 referencias clasificadas: 10 desactualizadas (5 históricas de días anteriores, 1 matriz sustituida íntegra, 3 líneas propias contemporáneas y 1 contrato del mismo día), 2 de otro eje, 4 de contrato vigentes y 6 correctas ya en 21. Cero documentos borrados, cero editados, cero reclasificaciones indebidas. **Sin SQL, sin Production, sin deploy.**

**STOP. NO SQL. NO Production. NO deploy.**
