# V2 · PACKET DE DECISIONES DEL OWNER — MODERACIÓN, SUPERVISOR Y STAFF

**Gate:** `V2_MODERATION_SUPERVISOR_STAFF_PRODUCT_CONTRACT_R1`
**Modo:** `OWNER_DECISION_SUPPORT / DESIGN_ONLY`
**Fecha:** 2026-10-29 · HEAD `f2d9d7d1`
**Base:** `V2_MODERATION_SUPERVISOR_STAFF_PRODUCT_CONTRACT_R1.md`
**Decisiones previas:** `AUTH-1/2/3`, `D-01…D-10`, `ST-01…ST-12`, `US-*`, `RM-*`, `TK-*`, `AD-*`, `OM-*`, `X-*` — **no se reabren**

> **Sólo se preguntan decisiones nuevas.** Las 13 decisiones de OPIN/Esencias siguen `OWNER_APPROVED`; éstas no las tocan.
>
> **NO se implementa nada.** Sin SQL, sin backend, sin Production, sin deploy, sin Firebase, sin activar OPIN/Esencias.

---

# 0 · Resumen

| | |
|---|---|
| Decisiones nuevas | **7** |
| Decisiones ya cerradas reabiertas | **0** |
| Decisiones con recomendación del agente | **7** |
| `OWNER_DECISION` | **PENDING** en las 7 |
| Bloqueantes de lanzamiento | 4 condicionan política; 3 condicionan operación/privacidad |

**Lectura en una línea:** el contrato ya funciona con las reglas vigentes; estas siete preguntas deciden quién puede nombrar a quién, hasta dónde llega una sanción, cómo se apela, qué se notifica, dónde se detiene la automatización, cuánto se conserva el rastro y quién ve la PII histórica.

---

# 1 · `D-MOD-01` — Autoridad máxima y delegación de membresías

## 1.1 Situación medida

- `AUTH-1`: `staff_memberships` es la autoridad canónica; `profiles.role` es legado.
- `AUTH-2`: sólo una autoridad administrativa de máximo nivel, controlada por owner/admin autorizado, concede y revoca.
- `ST-03`: sólo la máxima autoridad concede y revoca.
- `ST-04`: nadie se concede a sí mismo.
- No existe hoy una definición que separe `owner` de `admin`, ni un número de autoridades máximas.
- `V2_ADMIN_PANEL_V2_MODULE_PROPOSAL_R1.md` llama `ADMIN_MAX` a “todo, incluida la gestión de membresías”, pero no resuelve si `admin` es esa autoridad o sólo un rol operativo.

## 1.2 Opciones

| Opción | Regla |
|---|---|
| **A** | Un solo `owner`. Sólo `owner` concede/revoca **todas** las membresías. `admin` opera moderación y auditoría, pero no nombra a nadie. |
| **B** | Un solo `owner`. `owner` concede/revoca `owner` y `admin`. `admin` concede/revoca `supervisor`, `moderator` y `support`. Nadie se concede a sí mismo. |
| **C** | Hasta dos `owner`. `owner` concede `owner`/`admin`; `admin` concede el resto. Las decisiones de `owner` se apelan ante el otro `owner`. |

## 1.3 Ventajas y riesgos

| Opción | Ventajas | Riesgos |
|---|---|---|
| A | Máximo control; interpretación estricta de `ST-03`; cero ambigüedad | Cuello de botella: una sola persona nombra hasta al último moderador; el owner se convierte en dependencia operativa |
| B | Delegación acotada; el owner conserva la autoridad; un admin no puede crear otro admin ni un owner | `admin` gana poder de nombramiento; exige auditoría estricta y separación de ámbitos |
| C | Continuidad y apelación de decisiones del owner | Dos autoridades máximas multiplican el riesgo; break-glass y recuperación se complican; `ST-03` habla de “la máxima autoridad” en singular |

## 1.4 Recomendación

**B.** Mantiene un solo `owner` —coherente con `ST-03` y `ST-10`— y permite que un `admin` de confianza nombre moderadores y soporte sin poder crear pares ni autoridades máximas. La delegación queda auditada y revocable.

## 1.5 Impacto

| | |
|---|---|
| **Producto** | Matriz de roles §3.7; el `admin` puede o no ver el directorio y nombrar |
| **Frontend** | Módulo Staff: botón “Conceder” visible según capacidad, no según rol |
| **Backend** | `staff.grantMembership` / `staff.revokeMembership` con autorización por rol; `ST-03` se interpreta como “autoridad máxima + admin delegado” |
| **Legal/privacidad** | Ninguno directo; sí afecta a quién puede crear accesos |

## 1.6 ¿Bloquea el lanzamiento?

**Sí para el P0 de Staff si se quiere delegación.** Con la opción A se puede lanzar con un owner único, a costa de un cuello de botella operativo. La opción C afecta a break-glass y apelaciones finales.

## 1.7 Pregunta exacta

> ¿Cuántas autoridades máximas hay y puede un `admin` conceder membresías de `supervisor`, `moderator` y `support`, o sólo el `owner` concede todas?

---

# 2 · `D-MOD-02` — Sanciones permanentes y límites por rol

## 2.1 Situación medida

- `US-03`: sancionar exige motivo y duración; se valida en servidor.
- `US-04`: revocar no borra el registro.
- `MODERATION_ACT` permite sancionar, pero no fija máximos ni quién puede una sanción permanente.
- `D-05` y el P0 excluyen moderación automática; la IA no puede sancionar.
- La base de OPIN/Esencias ya distingue `restrict`/`suspend` de `remove` de contenido, pero no fija la autoridad de cada uno.

## 2.2 Opciones

| Opción | Regla |
|---|---|
| **A** | `moderator` puede aplicar cualquier sanción, incluida la permanente, con motivo. |
| **B** | `moderator`: `restrict` ≤7 días. `supervisor`: `suspend` ≤30 días y `ban` permanente. `admin`/`owner`: sin límite. |
| **C** | Como B, pero el `ban` permanente exige dos personas: `supervisor` propone y `owner` confirma. Menores/ilegal/doxxing siempre dos personas. |

## 2.3 Ventajas y riesgos

| Opción | Ventajas | Riesgos |
|---|---|---|
| A | Operación rápida; un solo actor resuelve | Un moderador de primera línea puede expulsar para siempre; error irreversible en la práctica |
| B | Escalón claro; primera línea no permanente; el supervisor responde | Un solo supervisor puede banear; si hay conflicto, la apelación queda dentro del mismo nivel |
| C | Máxima garantía para lo irreversible | Con un equipo pequeño puede no haber dos personas; retrasa casos críticos |

## 2.4 Recomendación

**B para P0.** Es proporcional y operable con un equipo mínimo. Si el owner prevé más de un supervisor, **C** es preferible para `ban` y para menores/ilegal/doxxing, porque convierte la decisión irreversible en una decisión de dos personas.

## 2.5 Impacto

| | |
|---|---|
| **Producto** | Matriz de sanciones; `moderator` no puede suspender ni banear |
| **Frontend** | Acciones visibles según capacidad y duración; el `ban` muestra confirmación reforzada |
| **Backend** | `moderation.applyAccountSanction` valida rol, tipo y duración; `ban` exige autoridad específica |
| **Apelaciones** | El `ban` siempre es apelable; el revisor no puede ser el decisor |

## 2.6 ¿Bloquea el lanzamiento?

**Sí para la política de sanciones permanentes.** Se puede lanzar con `restrict`/`suspend` y dejar el `ban` deshabilitado hasta que se decida; no se puede lanzar con un `ban` sin autoridad definida.

## 2.7 Pregunta exacta

> ¿Quién puede aplicar una sanción permanente y qué límites tiene un `moderator` para restringir o suspender una cuenta?

---

# 3 · `D-MOD-03` — Ventana y revisor de apelación

## 3.1 Situación medida

- La base de OPIN/Esencias exige apelación humana, pero no fija plazo, número de apelaciones ni revisor.
- `RM-12` ya regula la reapertura del contexto por apelación, pero no el procedimiento de apelación en sí.
- No hay SLA definido y este packet **no lo inventa**.
- `D-MOD-01` condiciona quién resuelve una apelación de `owner`.

## 3.2 Opciones

| Opción | Regla |
|---|---|
| **A** | 7 días para apelar. Un `moderator` distinto revisa. `owner` es la última instancia. |
| **B** | 14 días. Un `supervisor` distinto revisa moderadores; `admin`/`owner` revisan supervisores; `owner` revisa admins; decisión de `owner` es final salvo segundo owner (`D-MOD-01=C`). |
| **C** | 30 días. Sólo `owner` revisa todas las apelaciones. |

## 3.3 Ventajas y riesgos

| Opción | Ventajas | Riesgos |
|---|---|---|
| A | Rápida; poca carga | Un moderador revisa a otro moderador; poca independencia jerárquica |
| B | Independencia por nivel; 14 días da tiempo real sin eternizar | Más carga para supervisores; si sólo hay uno, hay que escalar a admin/owner |
| C | Máxima autoridad; criterio único | Cuello de botella; el owner revisa todo; 30 días puede ser demasiado para una sanción temporal de 7 |

## 3.4 Recomendación

**B.** 14 días es suficiente para que una persona reaccione y no tanto como para que el caso quede abierto indefinidamente. Un revisor de nivel superior al decisor preserva la independencia sin exigir siempre al owner.

## 3.5 Impacto

| | |
|---|---|
| **Producto** | Ventana visible; un solo recurso por acción; estado `appealed` |
| **Frontend** | Botón “Apelar” con plazo; estado y resultado; sin promesa de SLA |
| **Backend** | `Appeal` con `createdAt`, `deadlineAt`, `reviewerStaffId`; rechazo tardío |
| **Notificaciones** | Resultado de apelación (`D-MOD-04`) |

## 3.6 ¿Bloquea el lanzamiento?

**Sí para un debido proceso mínimo.** Se puede lanzar sin apelaciones sólo si se declara explícitamente que no hay revisión; no se recomienda y contradice la base de OPIN/Esencias.

## 3.7 Pregunta exacta

> ¿Cuántos días tiene una persona para apelar y quién debe resolver la apelación para que no la revise quien tomó la decisión?

---

# 4 · `D-MOD-04` — Notificaciones de sanción y apelación

## 4.1 Situación medida

- La taxonomía canónica tiene **19 eventos**.
- `report_status_changed` ya existe y sólo se emite al cerrar; no revela sanción ni autor.
- **No existe** evento para avisar al autor de una acción de moderación ni para el resultado de una apelación.
- El handoff de OPIN declara el resultado de moderación `OUT_OF_SCOPE R1`.
- Sin aviso, una `hide`/`restrict` se convierte en un castigo invisible: shadow ban de facto.

## 4.2 Opciones

| Opción | Regla |
|---|---|
| **A** | Sin notificación nueva. El afectado consulta el estado del caso. |
| **B** | Dos eventos nuevos: `moderation_decision` (tipo, categoría, duración, apelación) y `moderation_appeal_result` (resultado, restauración). Sin reportero, sin texto denunciado, sin notas. |
| **C** | Un evento con detalle ampliado, incluido extracto del contenido y motivo textual. |

## 4.3 Ventajas y riesgos

| Opción | Ventajas | Riesgos |
|---|---|---|
| A | No toca la taxonomía; menos copy | Castigo invisible; contradice “no shadow ban”; el usuario no sabe por qué no puede publicar |
| B | Transparencia mínima; permite apelar; no expone al reportero | Añade 2 eventos y copy; exige preferencia transaccional |
| C | Máximo detalle | Expone texto denunciado y motivos internos; riesgo de represalia y de revelar información del caso |

## 4.4 Recomendación

**B.** Dos eventos, mínimo detalle, carácter transaccional. El denunciante sigue recibiendo sólo `report_status_changed` al cierre. La taxonomía pasa de 19 a 21 eventos y debe actualizarse la matriz canónica antes de implementar.

## 4.5 Impacto

| | |
|---|---|
| **Producto** | Notificaciones §9; preferencias; copy |
| **Frontend** | Bandeja, detalle, enlace al caso; sin identidad del reportero |
| **Backend** | Dos eventos nuevos; `dedupeKey` por acción/apelación; no silenciables |
| **Contrato** | `NotificationEventName` pasaría de 19 a 21 |

## 4.6 ¿Bloquea el lanzamiento?

**Sí si hay sanciones de cuenta o contenido.** Sin aviso, la moderación es indistinguible de un shadow ban. Si se elige A, debe declararse como limitación consciente y no como olvido.

## 4.7 Pregunta exacta

> ¿Se avisa a la persona sancionada y al apelante, y con qué detalle mínimo, sabiendo que nunca debe revelarse la identidad de quien denunció?

---

# 5 · `D-MOD-05` — Frontera de la acción automática

## 5.1 Situación medida

- El P0 excluye “cualquier clase de moderación automática” (`P0 §2.2`).
- `D-05` excluye proveedor externo; `D-07` excluye IA administrativa.
- La base de Esencias ya admite `allow`, `redirect`, `review`, `block` pre-publicación y exige que `review` no se publique hasta decisión humana.
- El clasificador V1 existe, pero su acción automática no está autorizada como política de producto.
- No hay hoy una acción automática sobre contenido ya publicado.

## 5.2 Opciones

| Opción | Regla |
|---|---|
| **A** | Sólo pre-publicación: `allow`, `review`, `block`. Ninguna acción automática sobre contenido publicado ni sobre cuentas. |
| **B** | A + ocultación temporal automática de contenido publicado en ilegal/menores/doxxing, con revisión humana ≤24 h. |
| **C** | Moderación automática completa, incluidas restricciones de cuenta. |

## 5.3 Ventajas y riesgos

| Opción | Ventajas | Riesgos |
|---|---|---|
| A | Coherente con el P0; cero sanciones automáticas; máximo control humano | Un contenido crítico ya publicado puede permanecer visible hasta que alguien lo vea |
| B | Reduce ventana de exposición en daños graves | Crea una acción automática sobre contenido publicado; exige reversión y revisión en 24 h; riesgo de falsos positivos |
| C | Escala | Contradice `D-05`/`D-07`; la IA sanciona; riesgo de daño masivo e irreversible |

## 5.4 Recomendación

**A para P0.** **B sólo como P1**, con límite de 24 h, revisión humana obligatoria, notificación y auditoría. **C queda descartada** por las decisiones vigentes y por el principio “la IA no sanciona”.

## 5.5 Impacto

| | |
|---|---|
| **Producto** | Supervisor §6; fail-closed; copy de revisión |
| **Frontend** | Estado “en revisión”; no publicación silenciosa |
| **Backend** | Clasificador sólo pre-publicación; sin ruta de sanción automática |
| **Legal** | La opción B cambia la exposición y exige revisión de falsos positivos |

## 5.6 ¿Bloquea el lanzamiento?

**No con A**, que es la regla vigente. **Sí si se elige B**, porque exige diseño de reversión, SLA de 24 h y notificación.

## 5.7 Pregunta exacta

> ¿La automatización se limita a retener o rechazar contenido antes de publicarlo, o también puede ocultar contenido ya publicado en casos críticos?

---

# 6 · `D-MOD-06` — Retención de la auditoría de moderación

## 6.1 Situación medida

- `OD-S2` fijó **12 meses** para tickets de soporte.
- El rastro administrativo y de moderación **no tiene plazo**.
- `legal_hold` puede preservar un caso indefinidamente.
- La retención afecta a privacidad, almacenamiento y capacidad de defensa ante una reclamación.

## 6.2 Opciones

| Opción | Regla |
|---|---|
| **A** | 12 meses para acciones, apelaciones y accesos a contexto. |
| **B** | 24 meses para moderación y apelaciones; 12 meses para lecturas de contexto rutinarias; legal hold indefinido. |
| **C** | 36 meses o indefinido para todo el rastro. |

## 6.3 Ventajas y riesgos

| Opción | Ventajas | Riesgos |
|---|---|---|
| A | Coherente con tickets; menos datos | Puede borrar el rastro de una sanción que aún se reclama |
| B | Cubre el ciclo de reclamación y apelación; distingue lectura rutinaria | Más almacenamiento y más PII potencial |
| C | Máxima defensa | Retención desproporcionada; choca con minimización |

## 6.4 Recomendación

**B.** 24 meses para acciones y apelaciones; 12 meses para lecturas de contexto; legal hold prevalece. No se purga nada antes de que esta decisión exista.

## 6.5 Impacto

| | |
|---|---|
| **Producto** | Política de privacidad; retención |
| **Frontend** | Sin cambio visible |
| **Backend** | Job de purga y excepciones por legal hold |
| **Legal** | Debe alinearse con el brief legal P0 |

## 6.6 ¿Bloquea el lanzamiento?

**No para construir**, pero **sí antes de purgar**. Mientras no se decida, el rastro se conserva y no se promete borrado.

## 6.7 Pregunta exacta

> ¿Cuánto tiempo se conserva el rastro de moderación, apelaciones y accesos a contexto, y qué excepción tiene un caso con legal hold?

---

# 7 · `D-MOD-07` — Acceso al original histórico y PII

## 7.1 Situación medida

- La importación histórica redacta teléfonos y conserva el original en almacenamiento restringido.
- El handoff de OPIN exige que la lectura del original sea auditada, pero **no define quién** puede hacerlo.
- El moderador ve `contentDisplay` redactado; no debe ver el original por defecto.
- El autor legacy no existe como cuenta y no puede consentir ni apelar.

## 7.2 Opciones

| Opción | Regla |
|---|---|
| **A** | Sólo `owner` puede abrir el original, con motivo y auditoría. |
| **B** | `owner` + un `admin` nombrado específicamente, con capability y motivo. |
| **C** | Cualquier `moderator` con motivo registrado. |

## 7.3 Ventajas y riesgos

| Opción | Ventajas | Riesgos |
|---|---|---|
| A | Mínima exposición; coherente con “mínimo privilegio” | Cuello de botella si hay que revisar PII histórica |
| B | Delegación operativa | Amplía el círculo de acceso a PII de personas que no están presentes |
| C | Rápido | Convierte la PII histórica en accesible a toda la primera línea; riesgo alto |

## 7.4 Recomendación

**A para P0.** Si la revisión de PII histórica se vuelve carga operativa, **B** con un admin nombrado y auditoría reforzada; **C no**.

## 7.5 Impacto

| | |
|---|---|
| **Producto** | Privacidad §10; acceso restringido |
| **Frontend** | Botón “Ver original” sólo para capability; motivo obligatorio |
| **Backend** | `archive.getOriginal` con autorización, motivo y auditoría |
| **Legal** | Minimización y acceso restringido a PII |

## 7.6 ¿Bloquea el lanzamiento?

**No para el archivo público**, que usa `contentDisplay` redactado. **Sí si se necesita revisar el original** para moderar un caso concreto.

## 7.7 Pregunta exacta

> ¿Quién puede ver el texto histórico original sin redactar, y con qué motivo y rastro?

---

# 8 · Tabla final

| DECISION_ID | QUESTION | OPTIONS | AGENT_RECOMMENDATION | IMPACT | OWNER_DECISION=PENDING |
|---|---|---|---|---|---|
| `D-MOD-01` | ¿Cuántas autoridades máximas hay y puede un `admin` conceder membresías de supervisor/moderador/soporte, o sólo el owner concede todas? | A: owner único, sólo owner concede. B: owner único; owner concede owner/admin, admin concede el resto. C: hasta dos owners; admin concede el resto. | **B** | Roles, módulo Staff, `staff.grantMembership`, break-glass y apelación final | PENDING |
| `D-MOD-02` | ¿Quién puede aplicar una sanción permanente y qué límites tiene un moderador para restringir o suspender? | A: moderador puede todo. B: moderador restrict ≤7d; supervisor suspend ≤30d y ban; admin/owner sin límite. C: como B, ban y casos críticos con dos personas. | **B** para P0; C si hay más de un supervisor | Sanciones de cuenta, apelaciones, notificaciones | PENDING |
| `D-MOD-03` | ¿Cuántos días hay para apelar y quién resuelve para no revisar su propia decisión? | A: 7 días, moderador distinto. B: 14 días, supervisor distinto; admin/owner por nivel; owner final. C: 30 días, sólo owner. | **B** | Estado `appealed`, revisor independiente, notificaciones | PENDING |
| `D-MOD-04` | ¿Se avisa a la persona sancionada y al apelante, y con qué detalle mínimo? | A: sin aviso. B: dos eventos mínimos (`moderation_decision`, `moderation_appeal_result`). C: detalle ampliado con extracto. | **B** | Taxonomía 19→21, preferencias, copy, bandeja | PENDING |
| `D-MOD-05` | ¿La automatización sólo retiene/rechaza antes de publicar, o también oculta contenido ya publicado en casos críticos? | A: sólo pre-publicación (`allow`/`review`/`block`). B: A + ocultación temporal automática en ilegal/menores/doxxing con revisión ≤24h. C: moderación automática completa. | **A** para P0; B como P1 | Clasificador, fail-closed, auditoría, notificaciones | PENDING |
| `D-MOD-06` | ¿Cuánto se conserva el rastro de moderación, apelaciones y accesos a contexto, y qué excepción tiene el legal hold? | A: 12 meses. B: 24 meses acciones/apelaciones, 12 meses lecturas, legal hold indefinido. C: 36 meses o indefinido. | **B** | Privacidad, almacenamiento, job de purga | PENDING |
| `D-MOD-07` | ¿Quién puede ver el texto histórico original sin redactar, y con qué motivo y rastro? | A: sólo owner. B: owner + admin nombrado. C: cualquier moderador con motivo. | **A** para P0 | Acceso a PII histórica, `archive.getOriginal`, auditoría | PENDING |

---

# 9 · Condición de cierre

`V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISION_PACKET_READY`

**7 decisiones planteadas, 7 recomendaciones, 0 decisiones tomadas.** Ninguna decisión previa se reabre. El contrato y el handoff quedan condicionados por estas ramas; nada se implementa hasta que el owner responda.

**STOP. NO SQL. NO Production. NO deploy. NO Firebase mutation. NO activar OPIN. NO activar Esencias.**
