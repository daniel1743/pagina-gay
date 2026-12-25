# V2 · REGISTRO DE DECISIONES DEL OWNER APLICADAS — MODERACIÓN, SUPERVISOR Y STAFF

**Gate:** `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1`
**Modo:** `OWNER_DECISIONS_APPLIED / DESIGN_ONLY`
**Fecha:** 2026-10-29 · HEAD `f2d9d7d1`
**Rama:** `integrar-cambios`
**Packet de origen:** `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISION_PACKET_R1.md`
**Contrato actualizado:** `V2_MODERATION_SUPERVISOR_STAFF_PRODUCT_CONTRACT_R1.md`
**Handoff resultante:** `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_HANDOFF_R2.md`

> El owner aprobó **las siete recomendaciones del packet, sin cambios**. Este documento fija qué se aplicó, dónde quedó aplicado y qué opciones quedaron explícitamente descartadas. **No se decidió nada nuevo y no se reabrió ninguna decisión previa.**

---

# 0 · Resumen

| | |
|---|---|
| Decisiones del packet | **7** (`D-MOD-01`…`D-MOD-07`) |
| `OWNER_DECISION` | **`OWNER_APPROVED` en las 7** |
| `OWNER_DECISION = PENDING` dentro de `D-MOD-01…07` | **0** |
| Opción aplicada | **La recomendada en el packet, en los 7 casos** |
| Decisiones previas reabiertas | **0** (`AUTH-1/2/3`, `D-01…D-10`, `ST-01…ST-12`, `US-*`, `RM-*`, `TK-*`, `AD-*`, `OM-*`, `X-*`) |
| Las 13 decisiones de OPIN/Esencias | **Intactas** (`OWNER_APPROVED` desde su propio gate) |
| Implementable hoy | **0** — `staff_memberships` sigue sin existir |

**Lectura en una línea:** un owner único que delega el nombramiento operativo en `admin`; sanciones escalonadas por rol con `ban` desde `supervisor`; apelación de 14 días con revisor de nivel superior; dos eventos de notificación nuevos; automatización limitada a pre-publicación; retención de 24/12 meses; y el original histórico sólo para el owner.

---

# 1 · Registro aplicado

| DECISION_ID | QUESTION (resumen) | OPTION_APPLIED | RULE_APPLIED | OWNER_DECISION |
|---|---|---|---|---|
| `D-MOD-01` | Autoridad máxima y delegación | **B** | Un solo `owner`. `owner` concede/revoca `owner` y `admin`; `admin` concede/revoca `supervisor`, `moderator` y `support`. Nadie se concede a sí mismo. | `OWNER_APPROVED` |
| `D-MOD-02` | Sanciones permanentes y límites | **B** | `moderator`: `restrict` ≤7 días. `supervisor`: `suspend` ≤30 días y `ban` permanente. `admin`/`owner`: sin límite. | `OWNER_APPROVED` |
| `D-MOD-03` | Ventana y revisor de apelación | **B** | 14 días para apelar. `supervisor` distinto revisa a `moderator`; `admin`/`owner` revisan a `supervisor`; `owner` revisa a `admin`; la decisión de `owner` es final. | `OWNER_APPROVED` |
| `D-MOD-04` | Notificaciones de sanción y apelación | **B** | Dos eventos nuevos: `moderation_decision` y `moderation_appeal_result`. Taxonomía **19 → 21**. Sin reportero, sin texto denunciado, sin notas. | `OWNER_APPROVED` |
| `D-MOD-05` | Frontera de la acción automática | **A** (P0) | Sólo pre-publicación: `allow`, `review`, `block`. Ninguna acción automática sobre contenido publicado ni sobre cuentas. | `OWNER_APPROVED` |
| `D-MOD-06` | Retención de la auditoría | **B** | 24 meses para acciones y apelaciones; 12 meses para lecturas de contexto rutinarias; `legal_hold` indefinido y prevalente. | `OWNER_APPROVED` |
| `D-MOD-07` | Acceso al original histórico y PII | **A** (P0) | Sólo `owner` abre el original, con motivo obligatorio y auditoría. | `OWNER_APPROVED` |

---

# 2 · `D-MOD-01` — Autoridad y delegación → **B aplicada**

## 2.1 Regla vigente

1. Existe **exactamente un `owner` activo**.
2. El `owner` concede y revoca membresías de **`owner`** y **`admin`**.
3. El `admin` concede y revoca membresías de **`supervisor`**, **`moderator`** y **`support`**.
4. El `admin` **no puede** conceder ni revocar `owner` ni `admin`; el intento devuelve `FORBIDDEN` y se audita.
5. Nadie concede, amplía ni revoca su propia membresía (`ST-04`).
6. Toda concesión y revocación es auditada y surte efecto en la petición siguiente (`ST-07`, `MSS-I08`).

## 2.2 Consecuencia derivada de mínimo privilegio

El `admin` ve el directorio de staff **acotado a las membresías que puede gestionar**: `supervisor`, `moderator` y `support`. No ve ni lista membresías `owner`/`admin`, y esa lectura queda auditada. Esto no es una decisión nueva: es la aplicación directa de “lo que su función exige y nada más”.

## 2.3 Dónde se aplica

| Documento | Cambio |
|---|---|
| Contrato §3.1, §3.2, §3.3, §3.7 | `admin` pasa de `P` a `✔` acotado en directorio y concesión; `owner` conserva la autoridad máxima |
| Handoff R2 §4.1, §5 | `staff.listMemberships` / `grantMembership` / `revokeMembership`: `owner` total, `admin` sólo `supervisor`/`moderator`/`support` |
| Invariantes | `MSS-I06`, `MSS-I13`, `MSS-I15` reescritas; `MSS-I49`, `MSS-I50` nuevas |
| QA | `MSS-QA-51`, `MSS-QA-52` |

## 2.4 No aplicado

- **A**: owner único que concede todo, sin delegación. Descartada.
- **C**: hasta dos owners y apelación de decisiones del owner ante el otro owner. Descartada. En consecuencia, en P0 **no existe la figura del segundo owner**.

---

# 3 · `D-MOD-02` — Límites de sanción → **B aplicada**

## 3.1 Escalón aprobado

| Sanción | `moderator` | `supervisor` | `admin` | `owner` |
|---|---|---|---|---|
| `restrict` ≤7 días | ✔ | ✔ | ✔ | ✔ |
| `restrict` 8–30 días | — | ✔ | ✔ | ✔ |
| `restrict` >30 días | — | — | ✔ | ✔ |
| `suspend` ≤30 días | — | ✔ | ✔ | ✔ |
| `suspend` >30 días | — | — | ✔ | ✔ |
| `ban` permanente | — | ✔ | ✔ | ✔ |

## 3.2 Reglas

1. El límite se valida **en servidor** por rol, tipo y duración; el cliente no calcula ni impone el máximo.
2. `moderator` que intenta `suspend`, `ban` o `restrict` de más de 7 días recibe `FORBIDDEN`.
3. `ban` exige motivo y es **siempre apelable**; el revisor nunca es quien lo impuso.
4. Revocar una sanción no borra el registro (`US-04`); añade `revoked` con actor y motivo.
5. La IA no aplica ninguna sanción de cuenta (`D-MOD-05 = A`, `MSS-I37`).

## 3.3 Dónde se aplica

| Documento | Cambio |
|---|---|
| Contrato §3.5, §5.1, §3.7 | `moderator` ≤7 días deja de ser “límite propuesto” y pasa a regla; `supervisor` obtiene `ban`; desaparecen los `P` de `ban` |
| Handoff R2 §4.2, §5 | `applyAccountSanction` valida el escalón por rol y duración |
| Invariantes | `MSS-I11`, `MSS-I51` |
| QA | `MSS-QA-24`, `MSS-QA-25`, `MSS-QA-53` |

## 3.4 No aplicado

- **A**: `moderator` con cualquier sanción, incluida la permanente. Descartada.
- **C**: `ban` con dos personas (`supervisor` propone, `owner` confirma) y doble persona para menores/ilegal/doxxing. **No aplicada**. Consecuencia declarada: en P0 el `ban` es una decisión de **una** persona con rango `supervisor` o superior, y la garantía frente al error descansa en la apelación (`D-MOD-03`) y en la auditoría.

> Si el equipo crece y el owner quiere convertir el `ban` en decisión de dos personas, es una decisión **nueva**; no se implementa por analogía.

---

# 4 · `D-MOD-03` — Apelaciones → **B aplicada**

## 4.1 Regla vigente

1. Ventana de apelación: **14 días naturales** desde la aplicación de la acción (`deadlineAt = createdAt + 14d`).
2. Una sola apelación por acción y sujeto (`MSS-I34`).
3. Escalón de revisor:

| Decisión original | Revisor admitido |
|---|---|
| `moderator` | `supervisor` distinto |
| `supervisor` | `admin` u `owner` distinto |
| `admin` | `owner` |
| `owner` | — (decisión final) |

4. El revisor debe ser distinto de quien decidió y no tener `conflictFlags`.
5. Sin SLA. La cola ordena por antigüedad y criticidad; ninguna pantalla promete plazo.
6. Apelación fuera de ventana: `CONFLICT` / `INVALID_INPUT` según el punto de entrada; se documenta el rechazo.

## 4.2 Consecuencia derivada de `D-MOD-01 = B`

Con un solo owner no hay segunda instancia por encima: **la decisión del owner es final y no apelable**. Se declara como consecuencia, no como decisión: si en el futuro se añadiera un segundo owner, la regla de apelación del owner tendría que revisarse.

## 4.3 Dónde se aplica

| Documento | Cambio |
|---|---|
| Contrato §8.3, §8.5 | Ventana de 14 días; escalón de revisor explícito; owner final |
| Handoff R2 §1.6, §8 | `Appeal.deadlineAt`; validación de revisor por nivel |
| Invariantes | `MSS-I34`, `MSS-I52`, `MSS-I53` |
| QA | `MSS-QA-33`, `MSS-QA-34`, `MSS-QA-54` |

## 4.4 No aplicado

- **A**: 7 días y moderador distinto revisando a moderador. Descartada.
- **C**: 30 días y sólo el owner revisa todo. Descartada.

---

# 5 · `D-MOD-04` — Taxonomía de notificaciones → **B aplicada**

## 5.1 Eventos aprobados

| Evento | Destinatario | Contenido permitido | Contenido prohibido |
|---|---|---|---|
| `moderation_decision` | Autor/cuenta afectada con cuenta V2 | Tipo de acción, categoría, duración, vía y plazo de apelación | Identidad del reportero, texto denunciado, notas internas, clasificación del modelo |
| `moderation_appeal_result` | Apelante | `outcome` y si hubo restauración | Detalles internos, identidad del reportero, razonamiento del revisor |

## 5.2 Reglas

1. La taxonomía canónica pasa de **19 a 21 eventos**.
2. Ambos eventos son **transaccionales**: no se silencian por preferencia del usuario.
3. `dedupeKey` por acción / por apelación; una acción produce como máximo una notificación de usuario (`MSS-I44`).
4. `report_status_changed` no cambia: sólo al cerrar, nunca revela sanción, autor ni reportero.
5. Un autor legacy no recibe ninguna de las dos notificaciones (`MSS-I26`).
6. Las alertas de staff siguen siendo internas y no son notificaciones de usuario.

## 5.3 Dónde se aplica

| Documento | Cambio |
|---|---|
| Contrato §7.2, §9.1, §9.3 | Se retira “pendiente `D-MOD-04`”; los dos eventos pasan a canónicos |
| Handoff R2 §10 | Se retira la rama condicional; se fija 21 eventos |
| OPIN handoff §6 | La fila “Resultado de moderación” deja de ser `OUT_OF_SCOPE R1`: existe evento propio |
| Esencias handoff §6 | Igual que OPIN |
| Invariantes | `MSS-I55` |
| QA | `MSS-QA-55` |

## 5.4 No aplicado

- **A**: sin notificación; el afectado consulta el estado del caso. Descartada: produciría un castigo invisible.
- **C**: evento con extracto del contenido y motivo textual. Descartada por riesgo de exponer texto denunciado y de represalia.

---

# 6 · `D-MOD-05` — Frontera automática → **A aplicada para P0**

## 6.1 Regla vigente

1. La automatización se limita a **contenido no publicado**: `allow`, `review`, `block`.
2. **No existe** ocultación, eliminación ni cierre automático sobre contenido ya publicado.
3. **No existe** ninguna sanción de cuenta automática.
4. Sin clasificador, con incertidumbre o con categoría ambigua: `review` (fail-closed).
5. Sin proveedor externo; sin inferencia de categorías sensibles.
6. El clasificador y el recomendador no tienen autoridad; sólo etiquetan y sugieren.

## 6.2 Estado de la opción B

**B no se implementa en P0.** Queda registrada como **P1 propuesto**, no aprobado como regla vigente: ocultación temporal automática de contenido publicado en ilegal/menores/doxxing con revisión humana ≤24 h exigiría diseño de reversión, SLA de 24 h, notificación y auditoría propios. Hasta que el owner la decida de forma explícita, **no hay ruta automática post-publicación**.

**C queda descartada** de forma permanente: contradice `D-05`, `D-07` y “la IA no sanciona”.

## 6.3 Dónde se aplica

| Documento | Cambio |
|---|---|
| Contrato §6.3, §6.5 | Frontera fijada sin condicionales |
| Handoff R2 §9.2 | Igual; se elimina la rama “si se elige B” |
| Invariantes | `MSS-I38`, `MSS-I39`, `MSS-I56` |
| QA | `MSS-QA-42`, `MSS-QA-43`, `MSS-QA-44` |

---

# 7 · `D-MOD-06` — Retención de auditoría → **B aplicada**

## 7.1 Plazos aprobados

| Clase de rastro | Retención |
|---|---|
| `ModerationAction` (acciones de contenido) | 24 meses |
| `Appeal` | 24 meses |
| `AccountSanction` | 24 meses |
| `AuditEvent` de concesión/revocación de membresía | 24 meses |
| `ModerationContextAccess` (lecturas de contexto) | 12 meses |
| Caso con `legal_hold` | Indefinido mientras dure el hold; prevalece sobre todo lo anterior |

## 7.2 Reglas

1. La purga sólo ocurre al cumplirse el plazo de su clase y **nunca** sobre un objeto bajo `legal_hold`.
2. La purga no crea huecos en la cadena de auditoría de un caso bajo hold.
3. No se purga nada que no esté clasificado en una de estas clases.
4. Los plazos deben alinearse con el brief legal P0 antes de fijar la política de privacidad publicada.
5. La implementación del job de purga queda fuera de este gate.

## 7.3 Dónde se aplica

| Documento | Cambio |
|---|---|
| Contrato §10 | “Pendiente `D-MOD-06`” se sustituye por la tabla de plazos |
| Handoff R2 §6.2, §7 | Igual; job de purga con excepción de legal hold |
| Invariantes | `MSS-I54` |
| QA | `MSS-QA-50`, `MSS-QA-56` |

## 7.4 No aplicado

- **A**: 12 meses para todo. Descartada: puede borrar el rastro de una sanción aún reclamada.
- **C**: 36 meses o indefinido para todo. Descartada por desproporción frente a minimización.

---

# 8 · `D-MOD-07` — Acceso al original histórico → **A aplicada para P0**

## 8.1 Regla vigente

1. **Sólo `owner`** puede abrir el texto histórico sin redactar (`archive.getOriginal`).
2. El acceso exige **motivo obligatorio** y deja `AuditEvent` con actor, target y motivo.
3. No hay exportación del original; no hay descarga; no hay copia a cliente.
4. `moderator`, `supervisor` y `admin` ven `contentDisplay` redactado y **no** pueden abrir el original.
5. El autor legacy no consiente ni apela; el acceso se limita a lo imprescindible para el caso.

## 8.2 Dónde se aplica

| Documento | Cambio |
|---|---|
| Contrato §3.2, §3.3, §3.4, §3.7, §10 | `admin`/`supervisor` pasan de `P` a `—`; `owner` a `✔` |
| Handoff R2 §4.3, §5 | `archive.getOriginal`: sólo `owner` |
| Invariantes | `MSS-I47` |
| QA | `MSS-QA-46`, `MSS-QA-57` |

## 8.3 No aplicado

- **B**: `owner` + un `admin` nombrado. Descartada para P0. Si la revisión de PII histórica se convierte en carga operativa, es una decisión **nueva**.
- **C**: cualquier `moderator` con motivo. Descartada.

---

# 9 · Referencias dependientes actualizadas

| Documento | Qué dependía | Qué se hizo |
|---|---|---|
| `V2_MODERATION_SUPERVISOR_STAFF_PRODUCT_CONTRACT_R1.md` | Siete `PENDING` y ramas `P` en matrices | Actualizado: decisiones aplicadas, matrices cerradas, retención y acceso al original fijados |
| `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_HANDOFF_R1.md` | Ramas condicionales, `P` en permisos, taxonomía de 19 | Superado por `V2_MODERATION_SUPERVISOR_STAFF_BACKEND_HANDOFF_R2.md`; R1 se conserva como histórico |
| `V2_OPIN_BACKEND_HANDOFF_REQUIREMENTS_R1.md` | Estados del caso y fila “Resultado de moderación = `OUT_OF_SCOPE R1`” | Referencia al handoff actualizada a R2; `moderation_decision` pasa a evento canónico existente; permisos de Moderador/Supervisor precisados |
| `V2_ESENCIAS_BACKEND_HANDOFF_REQUIREMENTS_R1.md` | Fila “Resultado de moderación = `OUT_OF_SCOPE R1`”; permisos de Moderador/Supervisor | `moderation_decision` pasa a evento canónico existente; permisos precisados con el escalón de sanción aprobado |

**No se modificó** ninguna decisión de OPIN/Esencias (`D-OPIN-*`, `D-ES-*`): siguen `OWNER_APPROVED` tal como se registraron.

---

# 10 · Lo que sigue bloqueado físicamente

Las decisiones de producto están cerradas; el sustrato no existe. Nada de lo siguiente se ha ejecutado:

| Dependencia | Estado | Qué bloquea |
|---|---|---|
| `staff_memberships` | `NOT_IMPLEMENTED` | Todo el staff, la autoridad y la cola |
| Tablas/RPC de moderación | `NOT_IMPLEMENTED` | Casos, acciones, sanciones, apelaciones, overlays |
| Enmienda de `capabilities.json` | Registrada, no ejecutada | El panel responde `BACKEND_NOT_READY` |
| Archivo histórico importado | No certificado | Moderación de histórico |
| OPIN | `HIDDEN` | Superficie no activada |
| ESENCIAS | `HIDDEN` | Superficie no activada |

Estos estados son de **entorno**, no de decisión: no hay pregunta abierta que los desbloquee.

---

# 11 · Verificación de cierre

| Comprobación | Resultado |
|---|---|
| `OWNER_DECISION` de `D-MOD-01`…`D-MOD-07` | **`OWNER_APPROVED` ×7** |
| `OWNER_DECISION = PENDING` dentro de `D-MOD-01…07` | **0** |
| Recomendaciones aplicadas sin desviación | **7/7** |
| Decisiones previas reabiertas | **0** |
| Decisiones nuevas inventadas en este gate | **0** |
| SQL ejecutado | **0** |
| Mutación de backend / Firebase | **0** |
| Deploy / Production | **0** |
| OPIN / Esencias activadas | **0** |

---

# 12 · Veredicto

`V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_AND_BACKEND_HANDOFF_READY`

Siete decisiones aplicadas exactamente como se recomendaron, cero `PENDING`, contrato y handoff R2 actualizados, referencias de OPIN y Esencias reconciliadas, y el sustrato sigue marcado como no implementado. **Sin SQL, sin mutación de backend, sin Production, sin deploy y sin activar OPIN ni Esencias.**
