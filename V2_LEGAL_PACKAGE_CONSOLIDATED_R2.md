# V2_LEGAL_PACKAGE_CONSOLIDATED_R2

**Consolidado del gate `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1` — las 7 decisiones del owner aplicadas.**

**Fecha:** 2026-10-29 · **Rama:** `integrar-cambios` · **HEAD:** `f2d9d7d1` · **Contrato:** `2.0.0-design.2`

```
OWNER_DECISIONS_PENDING = 0
OWNER_DATA_PENDING = 3 (OI-01, OI-02, OI-03)
LEGAL_TEXT_PUBLISHED = NO
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
SQL_EXECUTED = NO · PRODUCTION_CHANGED = NO · DEPLOY = NO
```

---

## Índice

| # | Documento | Función |
|---|---|---|
| 1 | `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md` | Registro de las 7 decisiones aplicadas |
| 2 | `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R2.md` | **Contrato que gobierna** (sustituye a R1) |
| 3 | `V2_TERMS_OF_USE_DRAFT_R1.md` | `B1` Términos · v0.2 |
| 4 | `V2_PRIVACY_POLICY_DRAFT_R1.md` | `B2` Privacidad + `B5` Retención · v0.2 |
| 5 | `V2_COMMUNITY_NORMS_DRAFT_R1.md` | `B3` Normas · v0.2 · ruta `/legal/normas` |
| 6 | `V2_SAFETY_OFF_PLATFORM_DRAFT_R1.md` | `B4` Seguridad · v0.2 · no es contrato |
| 7 | `V2_LEGAL_OWNER_DECISION_PACKET_R1.md` | Packet, 7 `OWNER_APPROVED`, 0 `PENDING` |
| 8 | `V2_LEGAL_BACKEND_HANDOFF_REQUIREMENTS_R2.md` | 22 requisitos para Agent 2 |

**Superados y conservados como historia:** `…CONTRACT_R1.md`, `…BACKEND_HANDOFF_REQUIREMENTS_R1.md`, `V2_LEGAL_PACKAGE_CONSOLIDATED_R1.md`.

---



<!-- ===== DOCUMENTO 1 de 8: V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md ===== -->

---

# V2_LEGAL_OWNER_DECISIONS_APPLIED_R1

**Gate:** `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / LEGAL UX / POLICY CONTRACT
**Modo:** `OWNER_DECISION_APPLIED` — cero SQL, cero mutación de backend, cero Production, cero deploy, cero publicación de textos legales
**Fecha:** 2026-10-29
**Rama:** `integrar-cambios` · **HEAD:** `f2d9d7d1`
**Base:** los siete entregables de `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`

```
OWNER_DECISIONS_PENDING = 0
OWNER_DATA_PENDING      = 3      (OI-01, OI-02, OI-03)
LEGAL_TEXT_PUBLISHED    = NO
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
SQL_EXECUTED            = NO
PRODUCTION_CHANGED      = NO
DEPLOY                  = NO

PRODUCT_POLICY_APPROVED != LEGAL_LANGUAGE_FINAL
```

---

## §0. Qué se aplicó y dónde

Siete decisiones del owner, tomadas el 2026-10-29. **Ninguna la tomó el agente.** Las siete quedan `OWNER_APPROVED` y **0 `PENDING`** en el packet. No se reabre ninguna de las trece decisiones cerradas con anterioridad.

| ID | DECISIÓN DEL OWNER | APLICADA EN |
|---|---|---|
| `D-01` | **`A`** — atestación 18+ pura en P0, sin verificación documental; no afirmar «no guardamos edad» hasta medir Producción | Contract `R2` §4.1 · `B1` §2.7 · `B2` §12 · aplicado en este registro §A.1 |
| `D-02` | **`A`** — `/legal/normas` canónica; `/normas-comunidad` deja de presentarse como vigente; no publicar el texto nuevo aún | Contract `R2` §8 · `B3` cabecera y §14 · §A.2 |
| `D-07` | **`B`** — retención por clases; **sin números** hasta revisión jurídica y mecanismo ejecutable | Contract `R2` §6 · `B2` §6 · `B5` · §A.3 |
| `D-LEG-01` | **`A`** + extensión mínima de `B` sólo si `D-07` lo exige; sin licencia promocional | Contract `R2` §5 · `B1` §5 · §A.4 |
| `D-LEG-02` | **`B`** — ley del domicilio del responsable, respetando derechos y tribunales obligatorios del usuario; **redacción bloqueada hasta `OI-01`** | Contract `R2` §7 · `B1` §16 (`BLOCKED_BY_OWNER_DATA`) · §A.5 |
| `D-LEG-03` | **`A`** — el usuario consulta documento, versión y fecha en ajustes; sin historial de textos completos en P0 | Contract `R2` §6.3 · `B2` §3 `C-12` · handoff `R2` `R-03` · §A.6 |
| `D-LEG-04` | **`C`** procedimiento + **`A`** resultado; `CONFIRMED_MINOR_GRACE_PERIOD = NONE` | Contract `R2` §9 · `B2` §12 · `B3` §3.5 · §A.7 + §C |

---

## §A. Las siete, una por una

### §A.1 — `D-01 = A` · Edad: atestación pura

**LO QUE QUEDA DECIDIDO.**

1. El servicio es 18+. La edad se **atesta**, no se verifica.
2. **No hay verificación documental** en P0: ni documento, ni selfie, ni reconocimiento.
3. **No se puede afirmar «no guardamos tu edad»** hasta que Producción esté medido. La prohibición es de redacción: la frase es un hecho verificable y hoy no lo está.
4. Los documentos dicen lo que **sí** pueden decir: *«Chactivo no comprueba documentación; tu declaración es una atestación»*.

**CONSECUENCIA QUE NO SE PUEDE ELUDIR.** El sustrato de QA **conserva un dato de edad numérico**; Producción no tiene sustrato V2. Mientras la medición de Producción no exista, la fila de edad en la política queda:

```
BLOCKED_PENDING_PRODUCTION_MEASUREMENT
```

**No es `BLOCKED_BY_OWNER_DATA`**: el owner ya decidió. Lo que falta es una medición, y esa la hace Agent 2.

**TEXTO AFECTADO.** `B1` §2.7 conserva «declarar tu edad no es verificarla». `B2` §12.2 conserva «no comprobamos documentación». **Ninguna frase sobre qué se conserva exactamente.**

---

### §A.2 — `D-02 = A` · Ruta canónica de las normas

**LO QUE QUEDA DECIDIDO.**

```
CANONICAL_COMMUNITY_NORMS_ROUTE = /legal/normas
LEGACY_NORMS_ROUTE_CLASSIFICATION = REDIRECT_TO_CANONICAL
LEGACY_NORMS_TEXT_STATUS = NOT_IN_FORCE
```

1. `/legal/normas` es la **única** ruta autoritativa de `B3`.
2. `/normas-comunidad` se clasifica `REDIRECT_TO_CANONICAL`. **No se implementa el frontend desde este gate**: es trabajo de Agent 1 y necesita su propio paso.
3. El texto «Blindaje de comunidad Chactivo» versión `2026-04-12` **no es vigente** y **no puede presentarse como vigente**.
4. **No se publica el texto nuevo todavía.** La sustitución del texto y la redirección son dos operaciones distintas y ninguna ha ocurrido.

**CONSECUENCIA OPERATIVA.** Desde ahora hay una ruta declarada autoritativa que sirve un placeholder y una ruta legacy que sirve texto no vigente. **El estado intermedio es peor que antes de decidir**, porque la autoridad está declarada pero no cumplida. Debe cerrarse antes de publicar `B3`. Se registra como riesgo, no se mitiga desde aquí.

**CLASIFICACIÓN FORENSE CONSERVADA.** Intacta, en el contract `R2` §8 y en `B3` Anexo: **16 fragmentos → 5 `REUSABLE` · 6 `REWRITE` · 4 `REMOVE` · 1 `LEGAL_REVIEW_REQUIRED`**. La decisión de ruta **no altera** la clasificación del contenido.

> **Corrección registrada.** `R1` declaró «15 fragmentos: 4 / 6 / 4 / 1». La auditoría tenía 16 filas y 5 `REUSABLE`; el recuento correcto es **16 = 5 + 6 + 4 + 1**. Las clasificaciones individuales no cambiaron: sólo el total y el número de `REUSABLE`.

---

### §A.3 — `D-07 = B` · Retención por clases, sin números

**LO QUE QUEDA DECIDIDO.**

1. Los plazos se agrupan en **siete clases** (§D). No hay un plazo por categoría ni un plazo único.
2. **No se fija ningún número nuevo.** Ninguna clase recibe un plazo en este gate ni en los documentos.
3. `D-MOD-06` **permanece intacta**: 24 meses acciones/apelaciones/sanciones/membresías · 12 meses lecturas de contexto · `legal_hold` prevalente.
4. Un plazo sólo se publica cuando existan **las dos cosas**: revisión jurídica **y** mecanismo ejecutable. Con una sola, no se publica.

**REGLA DE PUBLICACIÓN (nueva, derivada de la decisión).**

> Ninguna tabla de retención se publica hasta que la clase tenga plazo aprobado **y** exista purga que lo ejecute. Publicar el plazo sin la purga es peor que no publicarlo: crea una expectativa que el sistema incumple de forma sistemática.

**ESTADO.** 17 categorías sin plazo · 2 clases con plazo (moderación) · `legal_hold` sin plazo porque es indefinido por naturaleza.

---

### §A.4 — `D-LEG-01 = A` (+ `B` mínimo condicional) · Licencia de contenido

**LO QUE QUEDA DECIDIDO.** Autorización **limitada a operar el servicio**:

| PERMITIDO | NO PERMITIDO |
|---|---|
| Alojar el contenido | Publicidad general |
| Procesarlo técnicamente | Promoción externa |
| Mostrarlo a los destinatarios autorizados | Sublicencia comercial amplia |
| Adaptarlo técnicamente | Apropiación innecesaria de derechos |
| Generar difuminado y derivados | Venta o cesión a terceros |
| Distribuirlo **dentro** del servicio | Uso en campañas |

**DURACIÓN.** Mientras sea necesario para operar el servicio **o** durante una retención válida definida por política.

**LA EXTENSIÓN `B` ES CONDICIONAL Y ACOTADA.** Sólo se activa si `D-07` fija plazos posteriores a la baja para contenido público. **No es una autorización abierta**: es el mínimo necesario para que conservar por plazo sea lícito en lugar de ser un problema. Si ninguna clase fija plazo posterior a la baja, la extensión **no se aplica**.

**TEXTO APLICADO EN `B1` §5.2–§5.3.** La lista de usos permitidos es cerrada y está escrita. La lista de prohibiciones también.

---

### §A.5 — `D-LEG-02 = B` · Ley y jurisdicción

**LO QUE QUEDA DECIDIDO.**

1. Ley del **domicilio del responsable**.
2. **Respetando** los derechos y los tribunales que la norma obligue a reconocer al usuario, incluida la posibilidad de acudir a los tribunales de su domicilio cuando proceda.
3. Nada de arbitraje como vía principal.
4. **LA REDACCIÓN FINAL PERMANECE BLOQUEADA HASTA `OI-01`.**

**ESTADO DEL APARTADO `B1` §16.**

```
BLOCKED_BY_OWNER_DATA (OI-01)
```

Hay una diferencia importante entre este bloqueo y los demás: **la política está decidida**, lo que falta es el dato del que depende la frase. No es una decisión pendiente; es una frase que no se puede escribir sin el domicilio.

---

### §A.6 — `D-LEG-03 = A` · Historial de aceptaciones visible

**LO QUE QUEDA DECIDIDO.** En ajustes, el usuario puede consultar, por cada documento:

| CAMPO | VISIBLE |
|---|---|
| `document_type` | Sí |
| `document_version` | Sí |
| `accepted_at` | Sí |

**LO QUE NO SE HACE EN P0.** Mostrar el texto histórico completo de cada versión aceptada. Se muestra **qué** aceptó, **en qué versión** y **cuándo** — no una biblioteca de versiones.

**LO QUE SIGUE SIENDO OBLIGATORIO EN BACKEND.** Conservar recibos y versiones conforme al handoff. La decisión reduce **la interfaz**, no la obligación de registro. Un recibo que no se conserva no se puede mostrar.

**CONSECUENCIA TÉCNICA.** Requiere una operación de lectura que **no existe** en el contrato. Se mantiene como `R-03` en el handoff `R2`, ahora **desbloqueado por decisión** y bloqueado sólo por implementación.

---

### §A.7 — `D-LEG-04 = C` + `A` · Menores

**LO QUE QUEDA DECIDIDO.** Ver el protocolo completo en §C.

```
SUSPECTED_MINOR            = preventive suspension + human review
CONFIRMED_MINOR            = account closure + personal-data deletion + strictly-required retention only
CONFIRMED_MINOR_GRACE_PERIOD = NONE
AUTOMATED_ACCOUNT_CLOSURE  = FORBIDDEN
CONTRADICTS_D-MOD-05       = NO
```

**COHERENCIA CON `D-MOD-05 = A`.** El clasificador automático sólo puede permitir, marcar para revisión o bloquear **antes** de publicar. `D-LEG-04 = C` pone el cierre de cuenta en manos de una **persona**, así que no le da al clasificador ninguna facultad nueva. Si el sistema cerrase cuentas por sí solo, contradiría `D-MOD-05`; no lo hace.

**LA AUSENCIA DE VENTANA ES LA PARTE FUERTE.** La baja ordinaria tiene 7 días para cancelar. Un menor confirmado **no** los tiene: no se puede tener los datos de un menor vivos 72 × 7 horas por cortesía procesal. Es la única excepción al modelo de baja, y es una excepción **en la dirección correcta** — reduce el tiempo de exposición, no lo alarga.

---

## §B. Dimensión de los cambios por documento

| DOCUMENTO | CAMBIOS | NINGUNO |
|---|---|---|
| `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R2.md` | **Nuevo.** Gobierna; sustituye a `R1` | — |
| `V2_LEGAL_BACKEND_HANDOFF_REQUIREMENTS_R2.md` | **Nuevo.** 22 requisitos (16 de `R1` + 6 nuevos) | — |
| `V2_TERMS_OF_USE_DRAFT_R1.md` | §1, §2, §5, §15, §16 | §3, §4, §6–§14, §17 |
| `V2_PRIVACY_POLICY_DRAFT_R1.md` | §1, §3 (`C-03`, `C-12`), §6, §7, §8, §12, §14 | §2, §4, §5, §9, §10, §11, §13 |
| `V2_COMMUNITY_NORMS_DRAFT_R1.md` | Cabecera, §3.5, §13, §14 | §1, §2, §4–§12 |
| `V2_SAFETY_OFF_PLATFORM_DRAFT_R1.md` | §2.11, §9.5 | §1, §3–§8 |
| `V2_LEGAL_OWNER_DECISION_PACKET_R1.md` | §0, §1 (7 filas), §2, §4, §5, veredicto | — |

---

## §C. Protocolo de menores (aplicado)

**DISPARADOR.** Cualquier indicio de que una cuenta corresponde a una persona menor de 18 años: una denuncia, una declaración en el perfil o en una conversación, una revisión de moderación.

### `SUSPECTED_MINOR`

| PASO | QUÉ OCURRE |
|---|---|
| 1 | **Suspensión preventiva** de la cuenta. No es una sanción; es una medida cautelar. |
| 2 | **Revisión humana** por una persona con competencia. **En ningún caso automática.** |
| 3 | Si el indicio se descarta: restauración y, si procede, aviso a la persona. |
| 4 | Si el indicio se confirma: pasa a `CONFIRMED_MINOR`. |

**LO QUE NO HACE EL SISTEMA.** No cierra cuentas. No decide. No aplica el escalón de sanciones de `D-MOD-02`: un menor no es un usuario sancionado, es una cuenta que no debería existir.

### `CONFIRMED_MINOR`

| PASO | QUÉ OCURRE |
|---|---|
| 1 | **Cierre de la cuenta.** |
| 2 | **Eliminación de los datos personales**, incluida la foto original y su derivado. |
| 3 | **Sólo se conserva lo estrictamente obligatorio**, y se documenta qué y por qué. |
| 4 | **`CONFIRMED_MINOR_GRACE_PERIOD = NONE`**: no se aplica la ventana ordinaria de 7 días. |

**POR QUÉ SIN VENTANA.** La ventana existe para que un adulto que se equivoca pueda deshacerlo. Un menor confirmado no está en ese supuesto: la cuenta no debe existir y cada hora con los datos vivos es exposición. Mantener la ventana sería aplicar una cortesía diseñada para otro caso.

**INTERACCIÓN CON LA CONSERVACIÓN OBLIGATORIA.** Si existe obligación de conservar (por ejemplo, por un hecho que deba comunicarse), esa parte se conserva; el resto se elimina. La conservación no bloquea la eliminación de lo demás.

**INTERACCIÓN CON `R-09`.** Este protocolo **depende** de que el borrado real de la foto funcione. Mientras no funcione, «eliminación de datos personales» incluye una promesa que hoy el sustrato no cumple. Es un bloqueo técnico, no de política.

---

## §D. Las siete clases de retención (`D-07 = B`)

**Ninguna recibe plazo numérico en este gate.** Las que lo tienen es porque ya estaba aprobado en `D-MOD-06` y no se toca.

| CLASE | QUÉ AGRUPA | CATEGORÍAS | PLAZO |
|---|---|---|---|
| `R-CLASS-IDENTITY` | Cuenta, autenticación y constancias de aceptación | `C-01`, `C-12` | `PENDING` |
| `R-CLASS-CONTENT` | Perfil, foto y derivados, revelaciones, conversaciones, solicitudes, bloqueos, notificaciones, contenido OPIN activo | `C-02`, `C-03`, `C-04`, `C-05`, `C-06`, `C-07`, `C-08`, `C-09`, `C-13`, `C-16` | `PENDING` |
| `R-CLASS-TECHNICAL` | Avisos al navegador, disponibilidad, registros técnicos, almacenamiento del navegador | `C-14`, `C-15`, `C-20`, `C-21` | `PENDING` |
| `R-CLASS-SUPPORT` | Asistente y soporte | `C-19` | `PENDING` |
| `R-CLASS-MODERATION` | Denuncias, casos, medidas, reclamaciones, auditoría, accesos a contexto | `C-10`, `C-11` | **24 m** medidas/reclamaciones/sanciones/membresías · **12 m** lecturas de contexto — `D-MOD-06`, intacta |
| `R-CLASS-LEGAL_HOLD` | Transversal: lo sujeto a conservación obligatoria | cualquiera | **Indefinido mientras subsista**; prevalece sobre todas |
| `R-CLASS-ARCHIVE` | OPIN histórico | `C-17` | `PENDING` |

**CATEGORÍAS SIN CLASE, PORQUE NO EXISTEN.** `C-18` (Esencias), `C-22` (intenciones/Momentos). No se les asigna clase: asignar una clase a algo inexistente es inventar un tratamiento.

**REGLA DE PRECEDENCIA ENTRE CLASES.**

```
R-CLASS-LEGAL_HOLD  >  R-CLASS-MODERATION  >  cualquier otra clase
```

La conservación obligatoria nunca se ve limitada por un plazo de clase. La moderación nunca se ve recortada por una clase de contenido cuando el caso está abierto.

**LO QUE ESTE §D NO HACE.** No propone números. No sugiere «unos 12 meses» como punto de partida. Un borrador con un número plausible se convierte en un plazo publicado en cuanto alguien lo copia.

---

## §E. Lo que NO se rellena

### `BLOCKED_BY_OWNER_DATA`

| BLOQUE | DATO QUE FALTA | QUÉ QUEDA SIN REDACTAR |
|---|---|---|
| `B1` §1 — Quiénes somos | `OI-01` | Denominación, forma jurídica, domicilio, identificación fiscal |
| `B1` §16 — Ley aplicable | `OI-01` | La cláusula entera (decisión `B` tomada) |
| `B1` §18 — Contacto | `OI-03` | Canal publicable y monitoreado |
| `B2` §1 — Responsable del tratamiento | `OI-01` | Identificación completa |
| `B2` §4.3 — Proveedores | `OI-02` | Hosting, base de datos, storage, correo transaccional, avisos |
| `B2` §8.2 — Ejercicio de derechos | `OI-03` | Procedimiento y canal |
| `B2` §14 — Contacto | `OI-03` | Canal |
| `B3` §14 — Contacto | `OI-03` | Canal |

**NO SE INVENTA NINGUNO.** No se usa un correo de ejemplo, ni «pendiente de designación», ni un nombre genérico, ni un proveedor «habitual». Tres datos, ocho bloques.

### Bloqueos que no son del owner

| BLOQUE | TIPO | QUÉ FALTA |
|---|---|---|
| `B2` §12.3 / `C-01` | `BLOCKED_PENDING_PRODUCTION_MEASUREMENT` | Medir qué conserva Producción antes de afirmar nada sobre la edad |
| `B2` §3 `C-03` | `BLOCKED_PENDING_IMPLEMENTATION` (`R-09`) | El borrado real de la foto |
| `B2` §6.5 | `BLOCKED_PENDING_IMPLEMENTATION` (`R-11`) | La purga por plazo |
| `B2` §8.4 | `BLOCKED_PENDING_IMPLEMENTATION` | No existe exportación de datos |
| `B3` §13 / ruta | `BLOCKED_PENDING_FRONTEND` | Que `/legal/normas` sirva el texto y `/normas-comunidad` redirija |

---

## §F. Lo que no cambió

| NO CAMBIÓ | POR QUÉ |
|---|---|
| Las 13 decisiones cerradas | El gate prohíbe reabrirlas |
| `D-MOD-06` (24 / 12 / legal_hold) | Explícitamente intacta |
| Cookies `ESSENTIAL_ONLY`, sin banner | Medido; no hay tratamiento que consentir |
| Los 5 campos del recibo | Cerrado en el contract `R1` §6.3 |
| Las 3 versiones + `ageRuleVersion` | Cerrado en `R1` §7 |
| Los 6 cuerpos y su precedencia | `R2` los conserva sin cambios |
| Las 14 frases prohibidas | `R2` las conserva y amplía con dos más |
| La clasificación forense del texto V1 | Conservada: 16 = 5/6/4/1 (corregido desde el 15 = 4/6/4/1 de `R1`) |
| `OPIN` y `ESENCIAS` ocultos | Estado del lanzamiento |
| El frontend fail-closed | Nada de este gate toca código |

---

## §G. Verificación

| COMPROBACIÓN | RESULTADO |
|---|---|
| `OWNER_DECISIONS_PENDING` | **0** |
| Decisiones marcadas `OWNER_APPROVED` | **7 de 7** |
| `OWNER_DATA_PENDING` | **3** — `OI-01`, `OI-02`, `OI-03` |
| Bloques `BLOCKED_BY_OWNER_DATA` | **8** en 4 documentos |
| Decisiones cerradas reabiertas | **0** |
| `D-MOD-06` alterada | **NO** |
| Plazos numéricos nuevos inventados | **0** |
| Proveedores inventados | **0** |
| `LEGAL_TEXT_PUBLISHED` | **NO** |
| `LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION` | **YES** |
| `SQL_EXECUTED` | **NO** |
| `PRODUCTION_CHANGED` | **NO** |
| `DEPLOY` | **NO** |
| Código tocado | **0 archivos** |

---

## Veredicto

`V2_LEGAL_OWNER_DECISIONS_APPLIED_AND_BACKEND_HANDOFF_READY`

Las siete decisiones del owner están aplicadas en el packet, en el contract `R2`, en el handoff `R2` y en los cuatro drafts. **Cero decisiones pendientes.** Siguen faltando tres datos que sólo el owner tiene, y ocho bloques quedan marcados `BLOCKED_BY_OWNER_DATA` sin que se haya rellenado ninguno.

Lo que la aplicación deja **más claro que antes**, y conviene no perder: la retención se decidió por clases pero **sin números**, así que ningún documento puede publicarse con plazos hasta que haya una tabla aprobada y un mecanismo que la ejecute; y el protocolo de menores es el único punto del paquete donde el producto se compromete a borrar más rápido de lo ordinario, sobre una base que hoy —por `R-09`— todavía no sabe borrar.

**STOP. NO SQL. NO Production. NO deploy. NO publicar textos legales.**


<!-- ===== DOCUMENTO 2 de 8: V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R2.md ===== -->

---

# V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R2

**Gate:** `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / LEGAL UX / POLICY CONTRACT
**Modo:** `DESIGN / PRODUCT CONTRACT ONLY`
**Fecha:** 2026-10-29 · **Rama:** `integrar-cambios` · **HEAD:** `f2d9d7d1`
**Contrato de referencia:** `2.0.0-design.2` · `capabilitiesRevision = r7-design2-20261022.1`
**Sustituye a:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1.md`

```
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
PRODUCT_POLICY_APPROVED   = decidido por el owner y por los gates cerrados
LEGAL_LANGUAGE_DRAFT      = toda la redacción de los cuatro drafts
OWNER_DECISIONS_PENDING   = 0
OWNER_DATA_PENDING        = 3
LEGAL_TEXT_PUBLISHED      = NO
SQL_EXECUTED              = NO
BACKEND_CHANGED           = NO
PRODUCTION_CHANGED        = NO
DEPLOY                    = NO
```

---

## §0. Qué cambia respecto a `R1`

`R1` queda sustituido. Todo lo que no se lista aquí **se conserva sin cambios**: los seis cuerpos y su precedencia, los diez bloques `A`–`J`, el inventario de 22 categorías, el flujo de consentimiento, el modelo de tres versiones, la auditoría forense del texto heredado y las catorce frases prohibidas.

| # | CAMBIO | ORIGEN | SOBRE QUÉ ACTÚA |
|---|---|---|---|
| `C-1` | Edad: atestación pura, sin verificación documental | `D-01 = A` | `R1` §3, §4.1 |
| `C-2` | Ruta canónica de normas y clasificación de la legacy | `D-02 = A` | `R1` §8 |
| `C-3` | Retención por **siete clases**, sin números | `D-07 = B` | `R1` §5, §5.1 |
| `C-4` | Licencia de contenido cerrada y sin uso promocional | `D-LEG-01` | `R1` §4 bloque `J` |
| `C-5` | Ley y jurisdicción; redacción bloqueada | `D-LEG-02 = B` | `R1` §4 bloque `A` |
| `C-6` | Historial de aceptaciones visible (tres campos) | `D-LEG-03 = A` | `R1` §6.3, §5 `C-12` |
| `C-7` | Protocolo de menores, con excepción a la ventana de baja | `D-LEG-04` | `R1` §3, §5 |
| `C-8` | Dos frases prohibidas nuevas y una reescrita | derivadas | `R1` §9 |

---

## §1. Los seis cuerpos (sin cambios)

| ID | CUERPO | ACEPTACIÓN | VERSIÓN | RUTA |
|---|---|---|---|---|
| `B1` | Términos y Condiciones | Explícita, con recibo | `termsVersion` | `/legal/terminos` |
| `B2` | Política de Privacidad | Explícita, con recibo | `privacyVersion` | `/legal/privacidad` |
| `B3` | Normas de Comunidad | Explícita, **separada** | `normsVersion` | **`/legal/normas`** (`C-2`) |
| `B4` | Seguridad / fuera de Chactivo | **No se acepta** — no es contrato | Sin versión | `/legal/seguridad` |
| `B5` | Retención y eliminación | No se acepta por separado | Ligado a `privacyVersion` | Anexo de `B2` |
| `B6` | Consentimientos de onboarding | **Es** la aceptación | Cuatro versiones | `/incorporacion` |

**Precedencia:** se conservan las siete reglas de `R1` §2 sin alteración. En particular: `B4` no crea obligaciones **ni exime** a Chactivo, y `B6` no crea derechos — sólo registra.

---

## §2. Principios cerrados heredados (17 → 19)

Se conservan los diecisiete de `R1` §3. Se añaden dos, con su fuente:

| PRINCIPIO NUEVO | ORIGEN | DÓNDE APARECE |
|---|---|---|
| El usuario ve qué aceptó, en qué versión y cuándo | `D-LEG-03 = A` | `B2` `C-12` · contract §6.3 |
| Un menor confirmado se cierra **sin** ventana de 7 días | `D-LEG-04` | `B2` §12 · `B3` §3.5 · contract §9 |

**Los diecisiete anteriores, sin excepción:** 18+ · registro obligatorio sin invitados · foto obligatoria · foto real ≠ visibilidad pública · moderación humana con automatización limitada · denuncia · bloqueo · apelación 14 días con revisor superior · baja self-service · ventana de 7 días · retención de moderación 24/12 · `legal_hold` prevaleciente · histórico OPIN separado · cookies `ESSENTIAL_ONLY` · sin publicidad ni tracking · Inter propia · sin compraventa ni pagos.

---

## §3. Los diez bloques de los Términos (`B1`)

Se conservan los hechos medidos y los límites de `R1` §4. Cambios en dos bloques:

### `A` · Elegibilidad — **actualizado por `D-01`, `D-LEG-02`**

| QUÉ | ESTADO |
|---|---|
| 18+ por **atestación pura** | `OWNER_APPROVED (D-01 = A)` |
| Sin verificación documental en P0 | `OWNER_APPROVED` |
| No afirmar «no guardamos edad» sin medir Producción | `BLOCKED_PENDING_PRODUCTION_MEASUREMENT` |
| Ley y jurisdicción (bloque `A` del §4 `R1` se separa a §7) | `BLOCKED_BY_OWNER_DATA (OI-01)` |

### `J` · Licencia de contenido — **cerrado por `D-LEG-01`**

Ver §5. Ya no es una pregunta abierta: es una lista cerrada.

**Los ocho bloques restantes** (`B` conducta, `C` contacto y evasión, `D` encuentros, `E` transferencia, `F` dinero, `G` drogas, `H` moderación, `I` limitaciones) **no cambian**. Se conservan sus cuatro condiciones de evasión, su prohibición de formular encuentros como inmunidad, sus exclusiones de mercado y su honestidad sobre filtros.

---

## §4. Inventario de datos (22 categorías, sin cambios de numeración)

Se conservan `C-01` … `C-22` con sus ocho campos. Cambian tres filas y ninguna se añade ni se elimina.

### §4.1 — `C-01` Cuenta y autenticación · edad

| CAMPO | CONTENIDO ACTUALIZADO |
|---|---|
| **DATA** | Correo, contraseña almacenada de forma protegida, estado de sesión. **Sobre la edad: sólo la atestación y la versión de la regla**, no un dato de edad. |
| **ESTADO_DE_REDACCION** | `BLOCKED_PENDING_PRODUCTION_MEASUREMENT` |

**Regla de redacción (`D-01`):** la política **no puede afirmar «no guardamos tu edad»** hasta que Producción esté medido. El sustrato de QA conserva un dato de edad numérico; Producción no tiene sustrato V2. Sin medición, la frase es una afirmación sobre un hecho no verificado.

**Lo que sí se puede escribir hoy:** *«Chactivo no verifica tu edad con documentación; tu declaración es una atestación y la usamos para saber que el servicio es sólo para adultos»*. Eso es cierto y no depende de la medición.

### §4.2 — `C-12` Constancias de aceptación · **cerrado por `D-LEG-03`**

| CAMPO | CONTENIDO ACTUALIZADO |
|---|---|
| **VISIBILITY** | **El usuario ve sus propias aceptaciones:** `document_type`, `document_version`, `accepted_at`. **No** se muestran los textos históricos completos en P0. |
| **USER_CONTROL** | Consulta en ajustes. |
| **ESTADO** | `OWNER_APPROVED (D-LEG-03 = A)` · implementación dependiente de `R-03` |

### §4.3 — `C-17` Archivo histórico

Se conserva. Su plazo queda `PENDING` dentro de `R-CLASS-ARCHIVE`. **No cambia nada más**: sigue sin existir eliminación del archivo, sólo ocultación.

---

## §5. Licencia de contenido (`D-LEG-01`) — cerrada

**Autorización limitada a operar el servicio.** Lista cerrada.

| PERMITIDO | PROHIBIDO |
|---|---|
| Alojar el contenido | Publicidad general |
| Procesarlo técnicamente | Promoción externa |
| Mostrarlo a los destinatarios autorizados | Sublicencia comercial amplia |
| Adaptarlo técnicamente | Apropiación innecesaria de derechos |
| Generar difuminado y derivados | Venta o cesión a terceros |
| Distribuirlo **dentro** del servicio | Uso en campañas |

**DURACIÓN.** Mientras sea necesario para operar el servicio **o** durante una retención válida definida por política.

**EXTENSIÓN `B` — CONDICIONAL Y ACOTADA.** Sólo se activa si `D-07` fija plazos posteriores a la baja para contenido público. **No es una autorización abierta.** Si ninguna clase fija ese plazo, la extensión **no se aplica** y la licencia termina con la publicación.

**LO QUE NO SE HACE.** No se escribe una cláusula «y para cualquier otro uso que Chactivo considere necesario». Esa fórmula anula la lista de prohibiciones.

---

## §6. Retención por clases (`D-07 = B`)

### §6.1 — Las siete clases

| CLASE | QUÉ AGRUPA | CATEGORÍAS | PLAZO |
|---|---|---|---|
| `R-CLASS-IDENTITY` | Cuenta, autenticación, constancias de aceptación | `C-01`, `C-12` | `PENDING` |
| `R-CLASS-CONTENT` | Perfil, foto y derivados, revelaciones, conversaciones, solicitudes, bloqueos, notificaciones, OPIN activo | `C-02`, `C-03`, `C-04`, `C-05`, `C-06`, `C-07`, `C-08`, `C-09`, `C-13`, `C-16` | `PENDING` |
| `R-CLASS-TECHNICAL` | Avisos al navegador, disponibilidad, registros técnicos, almacenamiento del navegador | `C-14`, `C-15`, `C-20`, `C-21` | `PENDING` |
| `R-CLASS-SUPPORT` | Asistente y soporte | `C-19` | `PENDING` |
| `R-CLASS-MODERATION` | Denuncias, casos, medidas, reclamaciones, auditoría, accesos | `C-10`, `C-11` | **24 m** / **12 m** — `D-MOD-06`, intacta |
| `R-CLASS-LEGAL_HOLD` | Transversal: conservación obligatoria | cualquiera | **Indefinido mientras subsista**; prevalece |
| `R-CLASS-ARCHIVE` | OPIN histórico | `C-17` | `PENDING` |

**Sin clase, porque no existen:** `C-18` (Esencias), `C-22` (intenciones/Momentos). Asignar una clase a algo inexistente es inventar un tratamiento.

### §6.2 — Precedencia entre clases

```
R-CLASS-LEGAL_HOLD  >  R-CLASS-MODERATION  >  cualquier otra clase
```

### §6.3 — Regla de publicación de plazos

> Ninguna tabla de retención se publica hasta que la clase tenga **plazo aprobado** y exista **purga que lo ejecute**. Publicar el plazo sin la purga es peor que no publicarlo: crea una expectativa que el sistema incumple de forma sistemática.

**Hoy:** 5 clases sin plazo · 1 clase con plazo (`D-MOD-06`) · 1 clase indefinida por naturaleza. **Cero plazos numéricos nuevos.**

### §6.4 — Historial de aceptaciones (`D-LEG-03`)

En ajustes, el usuario consulta por cada documento: `document_type`, `document_version`, `accepted_at`. **No** se muestra el texto histórico completo de cada versión en P0.

**La decisión reduce la interfaz, no la obligación de registro.** El backend conserva recibos y versiones conforme al handoff `R2`. Un recibo que no se conserva no se puede mostrar.

---

## §7. Ley aplicable y jurisdicción (`D-LEG-02 = B`)

**LO DECIDIDO.** Ley del domicilio del responsable, **respetando** los derechos y los tribunales que la norma obligue a reconocer al usuario, incluida la posibilidad de acudir a los tribunales de su domicilio cuando proceda. Sin arbitraje como vía principal.

**ESTADO DE LA REDACCIÓN.**

```
BLOCKED_BY_OWNER_DATA (OI-01)
```

**La política está decidida; falta el dato del que depende la frase.** No es una decisión pendiente.

**LO QUE NO PUEDE APARECER.** Ninguna cláusula que excluya la competencia de los tribunales que la ley determine. Ninguna sumisión que prive al consumidor de la protección de su norma imperativa.

---

## §8. Normas canónicas (`D-02 = A`)

```
CANONICAL_COMMUNITY_NORMS_ROUTE     = /legal/normas
LEGACY_NORMS_ROUTE                  = /normas-comunidad
LEGACY_NORMS_ROUTE_CLASSIFICATION   = REDIRECT_TO_CANONICAL
LEGACY_NORMS_TEXT_STATUS            = NOT_IN_FORCE
FRONTEND_IMPLEMENTATION             = NOT_IN_THIS_GATE (Agent 1)
```

**El texto «Blindaje de comunidad Chactivo» versión `2026-04-12` no es vigente y no puede presentarse como vigente.**

### §8.1 — Auditoría forense, conservada con una corrección de recuento

**16 fragmentos: 5 `REUSABLE` · 6 `REWRITE` · 4 `REMOVE` · 1 `LEGAL_REVIEW_REQUIRED`.**

| CLASIFICACIÓN | FRAGMENTOS |
|---|---|
| `REUSABLE` | `LN-03` (18+) · `LN-05` (odio/violencia) · `LN-09` (evidencia y autoridades) · `LN-10` (veracidad) · `LN-12` (categorías de riesgo) |
| `REWRITE` | `LN-00` (intro) · `LN-01` (resumen) · `LN-06` (drogas) · `LN-07` (datos/contacto) · `LN-08` («silenciar») · `LN-13` (remoción) |
| `REMOVE` | `LN-02` (aviso de privacidad falso) · `LN-11` (aceptación implícita) · `LN-14` (eslogan + aceptación implícita) · `LN-15` (cabecera de versión) |
| `LEGAL_REVIEW_REQUIRED` | `LN-04` (menores, «remoción inmediata») — **procedimiento ya decidido** `D-LEG-04`; la redacción sigue exigiendo revisión jurídica |

**Lo que cae siempre, sin excepción:** *«solo la usamos para verificar mayoría de edad»* (falso: se atesta), *«silenciar»* (la acción no existe entre las 14), *«activación de remoción inmediata»* ante menores (prohibida por `D-MOD-05 = A`), y las dos aceptaciones implícitas.

### §8.2 — Riesgo vivo, declarado

La autoridad está **declarada y no cumplida**: `/legal/normas` sirve un placeholder y `/normas-comunidad` sirve texto no vigente. **El estado intermedio es más engañoso que el anterior**, porque la ruta autoritativa ya está fijada y no cumple. Se cierra antes de publicar `B3`.

---

## §9. Menores (`D-LEG-04`)

### §9.1 — `SUSPECTED_MINOR`

| PASO | QUÉ OCURRE |
|---|---|
| 1 | **Suspensión preventiva.** Medida cautelar, no sanción. |
| 2 | **Revisión humana** por persona con competencia. **Nunca automática.** |
| 3 | Indicio descartado → restauración. |
| 4 | Indicio confirmado → `CONFIRMED_MINOR`. |

### §9.2 — `CONFIRMED_MINOR`

| PASO | QUÉ OCURRE |
|---|---|
| 1 | **Cierre de la cuenta.** |
| 2 | **Eliminación de datos personales**, incluida la foto original y su derivado. |
| 3 | **Sólo se conserva lo estrictamente obligatorio**, documentado. |
| 4 | **`CONFIRMED_MINOR_GRACE_PERIOD = NONE`.** |

### §9.3 — Por qué sin ventana

La ventana de 7 días existe para que un adulto que se equivoca pueda deshacerlo. Un menor confirmado no está en ese supuesto. Mantener la ventana sería aplicar una cortesía diseñada para otro caso, con datos de un menor vivos 168 horas.

### §9.4 — Coherencia con `D-MOD-05 = A`

```
AUTOMATED_ACCOUNT_CLOSURE = FORBIDDEN
CONTRADICTS_D-MOD-05      = NO
```

El clasificador automático sólo permite, marca o bloquea **antes** de publicar. El cierre lo decide una persona. Un menor no es un usuario sancionado: es una cuenta que no debería existir, y no pasa por el escalón de `D-MOD-02`.

### §9.5 — Dependencia técnica

Este protocolo **depende de `R-09`**. Mientras el borrado real de la foto no funcione, «eliminación de datos personales» incluye una promesa que el sustrato no cumple. Es un bloqueo técnico, no de política.

---

## §10. Flujo de consentimiento (`B6`, sin cambios estructurales)

Los ocho pasos de `R1` §6 se conservan:

```
AUTH_CONFIRMATION → AGE_ATTESTATION → TERMS_ACCEPTANCE → PRIVACY_ACCEPTANCE
→ COMMUNITY_NORMS_ACCEPTANCE → MANDATORY_PHOTO → ONBOARDING_COMPLETE → /ahora
```

**Cambios de contenido, ninguno estructural:**

| PASO | QUÉ AÑADE |
|---|---|
| `COMMUNITY_NORMS_ACCEPTANCE` | Enlaza a **`/legal/normas`** (`D-02`). No puede enlazar a la legacy |
| Cualquiera | Si el documento no está publicado, **el paso no ofrece «Aceptar»**. Sigue vigente: aceptar sobre un placeholder es aceptar nada |

**Los cinco campos del recibo se conservan:** `user_id` · `document_type` · `document_version` · `accepted_at` · `acceptance_source`.

**Nueva conexión:** el recibo alimenta la consulta de `D-LEG-03`. Un recibo que no se conserva no se puede mostrar.

---

## §11. Frases prohibidas (14 → 17)

Se conservan las catorce de `R1` §9. Se añaden tres.

| # | FRASE PROHIBIDA | HECHO QUE LA CONTRADICE |
|---|---|---|
| `9.15` | «Eliminamos los datos de una cuenta de menor de inmediato» | Depende de `R-09`: hoy el objeto de almacenamiento sobrevive. La **política** es inmediata; la **capacidad** no está certificada |
| `9.16` | «Puedes consultar todas las versiones que has aceptado» | `D-LEG-03 = A` da tres campos, **no** el archivo de textos. Decir «todas las versiones» promete más de lo decidido |
| `9.17` | «Tu contenido sólo lo usamos para el servicio» **sin la lista cerrada** | Una fórmula genérica no delimita. O se escribe la lista de §5, o no se escribe nada |

**Reescrita:** `9.4` («No guardamos tu edad») pasa a `BLOCKED_PENDING_PRODUCTION_MEASUREMENT` — no se prohíbe para siempre, se prohíbe **hasta medir**.

---

## §12. Frontera de la revisión jurídica (11 materias, sin cambios)

`LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES`. Se conservan `LR-01` … `LR-11`. Dos se actualizan:

| ID | MATERIA | ESTADO |
|---|---|---|
| `LR-05` | Licencia de contenido | Decidida (`D-LEG-01`), **sigue exigiendo revisión** de redacción |
| `LR-07` | Menores | Decidida (`D-LEG-04`), **sigue exigiendo revisión**: es la materia más sensible del paquete |
| `LR-10` | Preaviso de cambios materiales | Depende de `D-LEG-02` y de la norma aplicable |

**Ninguna decisión del owner sustituye a la revisión jurídica.** `PRODUCT_POLICY_APPROVED ≠ LEGAL_LANGUAGE_FINAL`.

---

## §13. Estados de bloqueo

Tres tipos, y no son intercambiables.

| ESTADO | SIGNIFICADO | CUÁNTOS |
|---|---|---|
| `BLOCKED_BY_OWNER_DATA` | Falta un dato que sólo el owner tiene | **8** bloques en 4 documentos |
| `BLOCKED_PENDING_IMPLEMENTATION` | Falta una capacidad que no existe | 4 (`R-09`, `R-11`, exportación, `R-03`) |
| `BLOCKED_PENDING_PRODUCTION_MEASUREMENT` | Falta medir el entorno real | **1** (edad) |
| `BLOCKED_PENDING_FRONTEND` | Falta que la ruta autoritativa sirva el texto | **1** (normas) |

**Un bloqueo no se resuelve escribiendo.** Rellenar `BLOCKED_BY_OWNER_DATA` con un dato plausible es peor que dejarlo vacío.

---

## §14. Recuento

```
CUERPOS                              = 6
REGLAS_DE_PRECEDENCIA                = 7
PRINCIPIOS_CERRADOS                  = 19   (17 de R1 + 2)
BLOQUES_DE_TERMINOS                  = 10
CATEGORIAS_DE_DATOS                  = 22   (sin cambios de numeración)
CLASES_DE_RETENCION                  = 7
  · con plazo aprobado               = 1    (moderación, D-MOD-06)
  · sin plazo                        = 5
  · indefinida por naturaleza        = 1    (legal_hold)
PLAZOS_NUMERICOS_NUEVOS              = 0
PASOS_DE_CONSENTIMIENTO              = 8
VERSIONES_DE_DOCUMENTO               = 3 + ageRuleVersion
FRAGMENTOS_HEREDADOS_AUDITADOS       = 16   (5 / 6 / 4 / 1)
FRASES_PROHIBIDAS                    = 17   (14 de R1 + 3)
MATERIAS_DE_REVISION_JURIDICA        = 11

OWNER_DECISIONS_PENDING              = 0
OWNER_DATA_PENDING                   = 3
BLOQUES_BLOCKED_BY_OWNER_DATA        = 8
BLOQUEOS_DE_IMPLEMENTACION           = 4

SQL_EXECUTED · BACKEND_CHANGED · PRODUCTION_CHANGED · DEPLOY = NO
LEGAL_TEXT_PUBLISHED = NO
```

**Corrección de un error aritmético.** `R1` declaró «15 fragmentos: 4 `REUSABLE`, 6 `REWRITE`, 4 `REMOVE`, 1 `LEGAL_REVIEW_REQUIRED`». La tabla de `R1` tenía en realidad **16 filas** (`LN-00` … `LN-15`) y **5** de ellas eran `REUSABLE`. El recuento correcto es:

```
16 = 5 REUSABLE + 6 REWRITE + 4 REMOVE + 1 LEGAL_REVIEW_REQUIRED
```

La tabla de §8.1 está ahora completa y cuadra. **Las clasificaciones de cada fragmento no cambiaron** — sólo el total y el número de `REUSABLE`. `LN-04` se clasifica `LEGAL_REVIEW_REQUIRED` y no `REWRITE` porque su reescritura depende de una revisión jurídica, no de una decisión de producto: la de producto ya está tomada (`D-LEG-04`).

---

## Veredicto

`V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R2_READY`

Las siete decisiones del owner están incorporadas al contrato que gobierna. **Cero decisiones pendientes.** La retención se agrupa en siete clases sin un solo número nuevo. La licencia es una lista cerrada sin uso promocional. Los menores tienen protocolo con excepción explícita a la ventana de baja. La ruta canónica de normas está fijada y su cumplimiento pendiente.

Lo que sigue sin poder hacerse: publicar. Ocho bloques esperan un dato del owner, cuatro esperan implementación, uno espera una medición y uno espera un frontend. **Ninguno de esos huecos se rellena escribiendo.**

**STOP. NO SQL. NO Production. NO deploy. NO publicar textos legales.**


<!-- ===== DOCUMENTO 3 de 8: V2_TERMS_OF_USE_DRAFT_R1.md ===== -->

---

# V2_TERMS_OF_USE_DRAFT_R1

**Gate:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`
**Cuerpo:** `B1` — Términos y Condiciones
**Modo:** `DESIGN / PRODUCT CONTRACT ONLY`
**Fecha:** 2026-10-29
**Versión de este draft:** `terms-draft-0.2` · **7 decisiones del owner aplicadas 2026-10-29** · no publicable

```
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
TODO EL TEXTO DE ESTE DOCUMENTO ES LEGAL_LANGUAGE_DRAFT
NO ES ASESORÍA JURÍDICA
NO SE PUBLICA
```

## Cómo leer este draft

Cada sección lleva dos etiquetas:

- **`PRODUCT_POLICY_APPROVED`** — la decisión de producto está cerrada y este draft la refleja.
- **`PRODUCT_POLICY_PENDING`** — la decisión de producto está abierta; el texto es provisional y **puede cambiar**.
- **`LEGAL_LANGUAGE_DRAFT`** — la redacción es un borrador. **Aplica a todo el documento.**

Los marcadores `[[LEGAL_REVIEW: …]]` señalan lo que un profesional del derecho debe revisar o escribir. Los marcadores `[[D-xx · OWNER_APPROVED]]` señalan una decisión de producto **ya tomada**, con su estado. Los marcadores `[[OI-xx]]` señalan un dato del owner que sigue pendiente y que **no se inventa**. **No queda ninguna decisión de producto pendiente.**

**Nada de este texto está publicado.** `/legal/terminos` sigue sirviendo «Texto vigente en preparación».

---

## §1. Quiénes somos y qué es Chactivo

`BLOCKED_BY_OWNER_DATA (OI-01, OI-03)` · `LEGAL_LANGUAGE_DRAFT`

Chactivo es un servicio en línea para que personas adultas conversen, se conozcan y compartan espacios de conversación.

**Este apartado no puede redactarse todavía.** Falta el sujeto responsable: denominación, forma jurídica, domicilio, identificación fiscal y canal de contacto operativo. `[[OI-01]]` `[[OI-03]]` `[[LEGAL_REVIEW: identificación completa del prestador de servicios]]`

> **`BLOCKED_BY_OWNER_DATA (OI-01)`** Sujeto responsable: denominación, forma jurídica, domicilio, identificación fiscal. **No aportado.**
> **`BLOCKED_BY_OWNER_DATA (OI-03)`** Canal de contacto publicable, bloqueado por `D-SUP-02` (no se publica un correo hasta verificar el buzón).
>
> Sin estas dos, el documento no puede publicarse aunque todo lo demás esté aprobado. Unos términos sin sujeto identificado no identifican a nadie.

---

## §2. Requisitos para usar Chactivo

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

Para usar Chactivo necesitas:

**2.1. Tener 18 años o más.** El servicio está reservado exclusivamente a personas mayores de edad. Al registrarte declaras que cumples este requisito.

**2.2. Tener capacidad para obligarte** por estas condiciones. `[[LEGAL_REVIEW: capacidad y representación legal]]`

**2.3. Crear una cuenta con datos veraces.** Necesitamos un nombre visible, un correo electrónico al que tengas acceso y una contraseña. Respondes de la exactitud de esos datos y de mantenerlos al día.

**2.4. No suplantar a nadie.** No puedes hacerte pasar por otra persona, usar su nombre, su foto o su identidad, ni hacerte pasar por Chactivo o por su personal.

**2.5. Aceptar estos términos, la política de privacidad y las normas de comunidad**, cada uno por separado, con constancia registrada de la versión que aceptaste.

**2.6. Tener una foto de perfil.** Es obligatoria para participar. `[[LEGAL_REVIEW: obligatoriedad de la imagen y base jurídica de su tratamiento]]`

**2.7. No hay acceso como invitado.** No existe uso del servicio sin cuenta: no hay chat para visitantes ni participación anónima.

**2.8. Si detectamos que una cuenta corresponde a un menor de edad**, la cuenta se suspende, una persona la revisa y, si se confirma, **se cierra y se eliminan sus datos personales**, conservando sólo lo que la ley obligue. En ese caso **no se aplica la espera de 7 días** del §15. `[[D-LEG-04 · OWNER_APPROVED]]` `[[LEGAL_REVIEW: tratamiento de la cuenta de un menor confirmado]]`

**Lo que estas condiciones no hacen.** Declarar tu edad **no** es un mecanismo de verificación: Chactivo no comprueba documentación, no verifica identidad y no dispone de un sistema de verificación por selfie o documento. La foto de perfil es una imagen de presentación, no una acreditación de identidad.

**Lo que Chactivo no garantiza.** Chactivo no garantiza que ninguna persona declare su edad con exactitud, ni que la información de un perfil sea verdadera, ni que no existan cuentas múltiples.

---

## §3. Tu cuenta

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**3.1. Eres responsable de tu cuenta y de tu contraseña.** No compartas tus credenciales y avísanos si crees que alguien ha accedido a tu cuenta. `[[OI-03]]` `[[LEGAL_REVIEW: canal de notificación de incidentes de cuenta]]`

**3.2. Cada cuenta es personal.** `[[LEGAL_REVIEW: prohibición de cesión de cuenta y consecuencias]]`

**3.3. Podemos pedirte que confirmes tu correo.** La cuenta no está plenamente activa hasta que confirmes la dirección.

**3.4. Podemos suspender o cerrar cuentas** en los supuestos y con los límites del §11 y de las Normas de Comunidad.

---

## §4. Tu foto y quién puede verla

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**4.1. La foto es obligatoria y real.** Debe ser una imagen tuya y actual. No puedes usar imágenes de otras personas, imágenes generadas para simular ser otra persona, ni imágenes que infrinjan derechos de terceros. `[[LEGAL_REVIEW: exigencia de imagen real y consecuencias de su incumplimiento]]`

**4.2. Que subas una foto no significa que sea pública en su versión original.** Chactivo guarda la imagen original de forma privada y genera una versión difuminada para mostrar en la comunidad.

**4.3. La imagen original sólo se muestra a quien tú autorices.** Otra persona solicita verla; tú decides si concedes, y puedes retirar la autorización cuando quieras. La entrega de la imagen original se hace desde nuestros servidores y sólo cuando existe autorización.

**4.4. Lo que la autorización no puede hacer.** Una vez que alguien ha visto tu imagen, o si ha podido guardar una copia mientras estaba autorizada, Chactivo no puede recuperar lo que esa persona ya tiene. Retirar la autorización impide el acceso **posterior**; no borra lo que ya ocurrió. `[[LEGAL_REVIEW: alcance de la eficacia de la revocación frente a terceros]]`

**4.5. No podemos garantizar que nadie haga capturas de pantalla.** Ninguna plataforma puede impedirlo y no prometemos lo contrario.

**4.6. La foto no verifica tu identidad.** Es una imagen de perfil. Chactivo no comprueba que corresponda a una persona real mediante documento ni reconocimiento.

---

## §5. Tu contenido

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**5.1. El contenido que publicas es tuyo.** Conservas la titularidad de lo que escribes y de las imágenes que subes.

**5.2. Nos autorizas a usarlo para que el servicio funcione.** Al publicar contenido concedes a Chactivo una autorización **no exclusiva**, **gratuita** y **limitada a operar el servicio**. La lista de usos es **cerrada**: alojar el contenido · procesarlo técnicamente · mostrarlo a los destinatarios que corresponda · adaptarlo técnicamente (por ejemplo, generar la versión difuminada o convertir el formato) · generar derivados · distribuirlo **dentro** del servicio. `[[D-LEG-01 · OWNER_APPROVED]]`

**5.3. Lo que esta autorización no permite, sin excepciones.** No permite: publicidad general · promoción externa · sublicencia comercial amplia · venta o cesión a terceros · apropiación innecesaria de derechos · uso en campañas. **No existe una cláusula de «cualquier otro uso que Chactivo considere necesario»**: si existiera, anularía esta lista. `[[LEGAL_REVIEW: licencia de contenido, su alcance y su duración]]`

**5.3.bis. Cuánto dura.** Mientras sea necesario para operar el servicio, o durante una retención válida definida por la política de retención. Esa extensión **sólo** se activa si la política fija un plazo posterior a la baja para contenido público; si no lo fija, la autorización termina con la publicación.

**5.4. Respondes de lo que publicas.** Garantizas que tienes derecho a publicarlo y que no infringe derechos de terceros.

**5.5. Podemos retirar contenido** en los supuestos del §11 y de las Normas de Comunidad. Retirar contenido no elimina automáticamente la constancia de la moderación correspondiente.

---

## §6. Conducta prohibida

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

Está prohibido, con carácter general:

**6.1. Acoso, amenazas y coacción.** Incluye intimidación, hostigamiento persistente, extorsión, chantaje y cualquier presión para obtener algo de otra persona.

**6.2. Odio y discriminación.** Incluye atacar a personas o grupos por su orientación sexual, identidad o expresión de género, sexo, origen, etnia, religión, discapacidad, edad o cualquier otra condición protegida.

**6.3. Violencia.** Incluye amenazar con violencia, celebrarla, incitarla o compartir contenido que la muestre con esa finalidad.

**6.4. Exposición de datos personales de otras personas (doxxing).** Incluye publicar, sin autorización, el nombre real, la dirección, el teléfono, el lugar de trabajo, las redes sociales, imágenes íntimas o cualquier dato que permita localizar o identificar a alguien.

**6.5. Suplantación de identidad.** Incluye hacerse pasar por otra persona o por el personal de Chactivo.

**6.6. Fraude y estafa.** Incluye engañar para obtener dinero, datos, imágenes o cualquier beneficio.

**6.7. Spam y manipulación.** Incluye publicidad no solicitada, envío masivo, creación de cuentas para eludir una sanción, y automatización para inflar la actividad.

**6.8. Contenido ilegal.** Incluye cualquier contenido cuya difusión sea ilícita.

**6.9. Explotación y abuso de personas.** Incluye cualquier conducta que sexualice, cosifique o exponga a menores, y cualquier forma de trata o explotación.

**6.10. Las conductas detalladas en las Normas de Comunidad**, que forman parte de estas condiciones.

Estas prohibiciones no son una lista cerrada. Las Normas de Comunidad desarrollan cada una.

---

## §7. Datos de contacto y evasión de controles

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**7.1. Podemos restringir la publicación de datos de contacto.** Chactivo puede limitar o impedir la publicación de números de teléfono, cuentas de WhatsApp, Telegram u otras aplicaciones de mensajería, direcciones de correo electrónico, enlaces a redes sociales externas, otras vías de contacto y otros datos personales, propios o de terceros.

**7.2. La prohibición cubre la evasión deliberada.** No está permitido escribir datos de contacto de forma que intente eludir estos controles. Eso incluye, sin limitarse a: números escritos con letras en lugar de cifras, con espacios, puntos, guiones o símbolos intercalados, con emojis, mediante imágenes o capturas que contengan el dato, mediante códigos o referencias que remitan a él, mediante sustituciones de caracteres, y **en cualquier otro formato diseñado para evadir los controles del servicio**.

**7.3. Que no lo detectemos no lo convierte en permitido.** La imposibilidad técnica de detectar una evasión **no significa que esté permitida**. La obligación existe aunque ningún control la detecte.

**7.4. No prometemos detección perfecta.** Chactivo no garantiza que sus controles detecten todas las formas de evasión, ni en el momento de publicar ni después. Que un contenido permanezca visible no significa que esté autorizado.

**7.5. Puedes denunciarlo.** Si alguien intenta llevarte a un canal externo de forma abusiva, fraudulenta o insistente, puedes denunciarlo desde el propio servicio.

---

## §8. Encuentros fuera de Chactivo

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**8.1. Chactivo no organiza ni supervisa encuentros presenciales.** El servicio permite conversar; no convoca, no planifica, no coordina, no acompaña ni supervisa encuentros entre personas.

**8.2. Chactivo no garantiza la identidad, la conducta, las intenciones ni la seguridad de ninguna persona.** No verificamos identidad, no comprobamos antecedentes, no evaluamos intenciones y no podemos saber cómo se comportará alguien.

**8.3. La decisión de encontrarte con alguien es tuya y es voluntaria.** Nadie de Chactivo te pedirá que lo hagas. Si decides hacerlo, lo haces por tu propia decisión.

**8.4. Recomendaciones.** Recomendamos quedar en lugares públicos, avisar a alguien de confianza de dónde estarás, no depender de la otra persona para el transporte, mantener tu propio medio de volver, no compartir tu dirección ni tu ubicación exacta antes de conocer a alguien, y desconfiar de quien presione para cambiar el plan, aislarte o ir a un lugar privado. Consulta la guía de seguridad del servicio.

**8.5. Denuncia.** Si una persona que conociste en Chactivo te presiona, te amenaza o se comporta de forma abusiva, puedes denunciarlo en el servicio, incluso si la conducta ocurrió fuera de la plataforma.

**8.6. Lo que este apartado es y lo que no es.** Este apartado describe cómo funciona el servicio y qué recomendamos. **No es una exención de las obligaciones que legalmente correspondan a Chactivo**, ni una renuncia a derechos que te correspondan. `[[LEGAL_REVIEW: redacción de la cláusula de encuentros fuera de plataforma y su eficacia]]` Este punto es la materia más sensible de todo el documento: es donde una redacción descuidada se convierte en una exención de responsabilidad. `[[D-LEG-02 = B · OWNER_APPROVED]]`

---

## §9. Dinero, compras y servicios de terceros

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**9.1. Chactivo no es un mercado, ni un banco, ni una entidad de pago, ni un servicio financiero, ni un intermediario financiero, ni un servicio de compraventa.** No se realizan pagos a través del servicio, no se procesan datos de tarjeta y no se ofrecen productos ni servicios a la venta dentro de Chactivo.

**9.2. No envíes dinero a alguien que sólo conociste en Chactivo.** Chactivo no puede recuperar un dinero que hayas enviado por otro medio, no puede intervenir en una transferencia y no puede garantizar la devolución.

**9.3. Prohibido.** No puedes usar Chactivo para solicitar dinero de forma fraudulenta, para estafar, para proponer inversiones engañosas, para vender productos o servicios ilícitos, ni para cualquier operación comercial o financiera entre personas.

**9.4. Si alguien te pide dinero**, desconfía aunque la conversación parezca prolongada y de confianza: es un patrón habitual de fraude. Denúncialo.

**9.5. Servicios de terceros.** Si otra persona te remite a un servicio externo, ese servicio se rige por sus propias condiciones. Chactivo no responde de su funcionamiento. `[[LEGAL_REVIEW: responsabilidad por servicios de terceros a los que remite un usuario]]`

---

## §10. Drogas y actividad ilegal

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**10.1. Prohibido.** No puedes promocionar, ofrecer, solicitar, comprar, vender, distribuir ni facilitar drogas ilegales, sustancias prohibidas, armas, documentos falsificados ni ninguna otra actividad delictiva.

**10.2. Lo que sí está permitido.** Puedes conversar sobre experiencias personales, sobre salud, sobre reducción de riesgos o sobre información pública relacionada con estos temas. La diferencia es concreta: **hablar de un tema no es ofrecer, vender, facilitar ni promocionar**. `[[LEGAL_REVIEW: distinción entre conversación y promoción en materia de sustancias]]`

**10.3. Cuando la conversación se convierte en oferta.** Si una conversación pasa de hablar del tema a ofrecer, coordinar o facilitar el acceso a una sustancia o actividad ilegal, deja de estar permitida.

**10.4. Moderación.** Chactivo puede actuar sobre el contenido en los términos del §11, con las medidas disponibles.

**10.5. Lo que Chactivo no hace por sí solo.** El servicio no presenta denuncias ni comunica hechos a autoridades de forma automática. Cuando exista una obligación legal de hacerlo, corresponde al responsable del servicio, no al sistema, y se rige por la política aplicable. `[[LEGAL_REVIEW: régimen de comunicación a autoridades y su alcance]]` `[[LEGAL_REVIEW (LR-11)]]`

---

## §11. Moderación: qué podemos hacer y cómo

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

Esta sección refleja el contrato de moderación aprobado. **No añade facultades que el producto no tenga y no debe ampliarse sin una decisión nueva.**

**11.1. Quién modera.** La moderación la realiza el equipo humano con distintos niveles de responsabilidad. Existe un reparto de funciones entre quien atiende, quien revisa y quien decide en última instancia. El sistema puede clasificar contenido de forma automática **antes de que se publique**, y únicamente puede permitir, marcar para revisión o impedir la publicación. `[[LEGAL_REVIEW: descripción del sistema de moderación y de las garantías del usuario]]`

**11.2. Medidas disponibles.** Según la gravedad y la reincidencia, Chactivo puede:

| MEDIDA | QUÉ HACE |
|---|---|
| Avisar | Notificar a la persona que su conducta infringe las normas |
| Ocultar contenido | Dejar de mostrarlo al público sin eliminarlo |
| Retirar contenido | Eliminarlo de la vista del servicio |
| Cerrar una discusión | Impedir nuevas respuestas en un hilo |
| Restringir | Limitar el uso de determinadas funciones durante un periodo |
| Suspender la cuenta | Impedir el acceso temporalmente |
| Cerrar la cuenta | Impedir el acceso de forma definitiva |
| Ocultar contenido de archivo | Dejar de mostrar contenido histórico sin alterarlo |

**11.3. Lo que no hacemos.** No aplicamos medidas ocultas que la persona afectada no pueda conocer. No existe una modalidad de silenciamiento invisible: si limitamos tu cuenta, lo sabes y puedes reclamarlo. `[[LEGAL_REVIEW: transparencia de las medidas de moderación]]`

**11.4. No hay plazos de respuesta garantizados.** Chactivo no promete un tiempo máximo de respuesta a una denuncia ni a una reclamación. Procuramos atender con la mayor diligencia posible, pero no ofrecemos un compromiso de plazo. `[[LEGAL_REVIEW: ausencia de compromiso de plazo y su efecto]]`

**11.5. Cómo se decide.** Las medidas se adoptan por quien tiene competencia para ellas según su gravedad, y las más graves requieren un nivel superior. `[[LEGAL_REVIEW: descripción del escalonamiento sin revelar la estructura interna]]`

**11.6. Preservación de evidencia.** Cuando sea necesario para atender una denuncia, una reclamación o un requerimiento legal, Chactivo puede conservar el contenido y la información asociada más allá de los plazos ordinarios. Esta conservación se documenta y se limita a lo necesario para esa finalidad. `[[LEGAL_REVIEW: conservación por deber legal y probatorio]]`

**11.7. Denuncias.** Puedes denunciar perfiles, publicaciones, comentarios y mensajes desde el propio servicio. Tu identidad como denunciante no se muestra a la persona denunciada. Puedes consultar el estado de tus propias denuncias.

**11.8. Acoso entre personas.** Puedes bloquear a cualquier persona. El bloqueo impide que esa persona te contacte por las vías del servicio.

---

## §12. Reclamaciones contra una medida de moderación

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**12.1. Puedes reclamar** una medida de moderación que te afecte.

**12.2. Plazo.** Dispones de **14 días** desde que se te comunica la medida para presentar la reclamación.

**12.3. Quién revisa.** La revisa una persona con un nivel de responsabilidad **estrictamente superior** a quien adoptó la medida. Nadie revisa su propia decisión.

**12.4. Decisión final.** La reclamación se resuelve con una decisión que puede confirmar, revocar o modificar la medida. El nivel máximo de decisión del servicio resuelve en última instancia y su decisión no admite otra reclamación interna. `[[LEGAL_REVIEW: carácter definitivo de la decisión interna y vías externas de reclamación]]`

**12.5. Notificación.** Se te comunica el resultado de la reclamación.

**12.6. Reclamación fuera del servicio.** Esta vía no te impide acudir a las autoridades o a los mecanismos de resolución que la ley ponga a tu disposición. `[[LEGAL_REVIEW: derechos del usuario frente a la decisión interna]]`

---

## §13. Limitaciones del servicio

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**13.1. Los filtros pueden fallar.** Los sistemas automáticos de clasificación de contenido pueden no detectar una conducta prohibida, pueden marcarla por error y pueden comportarse de forma distinta según el idioma, el formato o el contexto. Publicar contenido que pase un filtro no significa que esté permitido.

**13.2. La moderación no detecta todo.** Ninguna moderación, humana o automática, detecta toda conducta prohibida. Chactivo no puede garantizar que no exista contenido o conducta contraria a las normas.

**13.3. La foto obligatoria no es una verificación de identidad.** Explicado en el §4.6.

**13.4. No garantizamos compatibilidad, intenciones ni comportamiento.** Chactivo no garantiza que encuentres a nadie, que una conversación resulte como esperas, ni que las intenciones de otra persona coincidan con lo que declara.

**13.5. La disponibilidad puede variar.** El servicio puede interrumpirse, cambiar o dejar de ofrecer determinadas funciones. `[[LEGAL_REVIEW: alcance de las obligaciones de disponibilidad y su modificación]]`

**13.6. Ninguna cláusula de este documento es una garantía de seguridad absoluta.** `[[LEGAL_REVIEW: límites de las limitaciones de responsabilidad admisibles]]`

**13.7. Lo que este apartado no hace.** No excluye ni limita la responsabilidad de Chactivo en los supuestos en que la ley no lo permita, ni priva al usuario de derechos que le correspondan. Las limitaciones anteriores describen el funcionamiento real del servicio; no son una renuncia a obligaciones legales. `[[LEGAL_REVIEW: validez de las limitaciones de responsabilidad conforme a la norma aplicable]]`

---

## §14. Cambios en estas condiciones

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**14.1.** Cada documento tiene su propia versión.

**14.2. Cambios que exigen que aceptes de nuevo.** Si el cambio afecta a las categorías de datos tratados, a las finalidades, a los destinatarios, a los plazos de conservación, a tus derechos, al régimen de medidas y reclamaciones, o al requisito de edad, se te pedirá que aceptes la nueva versión antes de seguir usando el servicio.

**14.3. Cambios que no lo exigen.** Las correcciones de erratas, de formato o de enlaces no obligan a una nueva aceptación; se registran en el historial de versiones.

**14.4. Aviso previo.** Te informaremos antes de que la nueva versión entre en vigor. `[[LEGAL_REVIEW: plazo de preaviso y su forma]]` `[[LEGAL_REVIEW (LR-10)]]`

**14.5. Nunca con efecto retroactivo.** La versión nueva rige desde su entrada en vigor. Lo ocurrido bajo una versión anterior se rige por ella, salvo que la nueva sea más favorable.

**14.6. Las versiones anteriores quedan consultables.**

---

## §15. Baja y cierre de cuenta

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**15.1. Puedes cerrar tu cuenta tú mismo**, desde el propio servicio, sin tener que pedirlo a una persona ni justificar el motivo.

**15.2. La cuenta no se cierra de inmediato.** Al solicitarlo, la cuenta queda marcada y se elimina **7 días** después de la solicitud. La fecha exacta se te muestra al pedirlo.

**15.3. Puedes cancelar la baja** durante esos 7 días, y la cuenta vuelve a su estado normal.

**15.4. Cuándo no se aplica la espera.** Si existe una conservación obligatoria por una obligación legal o por la atención de una reclamación o un procedimiento, la eliminación se pospone respecto de lo conservado obligatoriamente, y se te informa. `[[LEGAL_REVIEW: excepciones a la baja y su comunicación]]`

**15.4.bis. Los 7 días no se aplican a una cuenta de menor confirmada.** Si se confirma que la cuenta corresponde a una persona menor de edad, se cierra y se eliminan sus datos personales **sin esperar los 7 días**, conservando sólo lo estrictamente obligatorio. La espera existe para que un adulto pueda deshacer una baja; no es una cortesía que se aplique a una cuenta que no debería existir. `[[D-LEG-04 · OWNER_APPROVED]]`

**15.5. Qué se elimina.** Los datos de tu cuenta, tu perfil, tu foto y sus versiones derivadas, tus conversaciones y tus solicitudes, salvo lo que deba conservarse por las razones anteriores.

**15.6. Qué ocurre con el contenido que publicaste.** `[[LEGAL_REVIEW: tratamiento del contenido publicado tras la baja]]` El tratamiento concreto del contenido público tras la baja de la cuenta depende de la política de conservación, que es una decisión abierta. `[[D-07 = B · clase sin plazo]]`

**15.7. También podemos cerrar tu cuenta** en los supuestos del §11.

**15.8. La baja no es un derecho absoluto frente a obligaciones legales.** Lo conservado por obligación legal no se conserva por decisión de Chactivo. `[[LEGAL_REVIEW: articulación entre baja y conservación obligatoria]]`

---

## §16. Ley aplicable y resolución de conflictos

`BLOCKED_BY_OWNER_DATA (OI-01)` · `LEGAL_LANGUAGE_DRAFT`

**La política está decidida; la frase no se puede escribir.** `D-LEG-02 = B`: ley del domicilio del responsable, **respetando los derechos y los tribunales que la norma obligue a reconocer al usuario**, incluida la posibilidad de acudir a los tribunales de su domicilio cuando proceda. Sin arbitraje como vía principal. `[[D-LEG-02 · OWNER_APPROVED]]`

**Lo que falta para redactar:** el domicilio del responsable. `[[OI-01]]`

**Ninguna cláusula de este documento puede excluir la competencia de los tribunales que la ley determine.**

---

## §17. Disposiciones generales

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**17.1. Nulidad parcial.** Si una cláusula resultara inválida, el resto sigue vigente y la cláusula inválida se sustituye por lo que mejor se ajuste a su finalidad dentro de la ley. `[[LEGAL_REVIEW: cláusula de salvaguarda]]`

**17.2. Cesión.** `[[LEGAL_REVIEW: cesión de la posición contractual]]`

**17.3. Integridad.** Estos términos, junto con la política de privacidad y las normas de comunidad —cada uno con su versión aceptada—, forman el acuerdo entre tú y Chactivo.

**17.4. Idioma.** `[[LEGAL_REVIEW: idioma prevalente y traducciones]]`

---

## §18. Contacto

`BLOCKED_BY_OWNER_DATA (OI-03)` · `LEGAL_LANGUAGE_DRAFT`

`[[OI-03]]` No se publica un canal de contacto hasta que exista un buzón verificado y operativo. Este apartado **no puede** contener un correo provisional, una dirección de ejemplo ni un formulario que no entregue a una persona.

`[[LEGAL_REVIEW: canal para el ejercicio de derechos y para consultas sobre las condiciones]]`

---

## Anexo: límites explícitos de este draft

| FRASE QUE NO APARECE Y NO PUEDE APARECER | MOTIVO |
|---|---|
| «Verificamos tu edad» | Sólo hay atestación |
| «Verificamos tu identidad» | No existe verificación |
| «Tu foto original nunca sale del servidor» / «nadie puede verla sin ti» | Sólo se puede afirmar que no se entrega sin autorización |
| «Al borrar tu cuenta se elimina todo» | El borrado de objetos de almacenamiento no está implementado |
| «Respondemos en 24 horas» | No hay ningún plazo comprometido |
| «No nos hacemos responsables de nada» | Prohibido por el contrato, §2.4 |
| «Al continuar aceptas» | Aceptación implícita prohibida |
| «Detectamos todo el contenido prohibido» | Filtros que pueden fallar |
| «Puedes descargar todos tus datos» | No existe exportación |

```
SECCIONES                 = 18
PRODUCT_POLICY_APPROVED   = 15
BLOCKED_BY_OWNER_DATA     = 3   (§1 → OI-01/OI-03 · §16 → OI-01 · §18 → OI-03)
PRODUCT_POLICY_PENDING    = 0
LEGAL_LANGUAGE_DRAFT      = 18/18
DECISIONES_DEL_OWNER_APLICADAS = 6  (D-01, D-02, D-LEG-01, D-LEG-02, D-LEG-04 + ruta de normas)
DECISIONES_PENDIENTES     = 0
DATOS_DEL_OWNER_PENDIENTES = 3   (OI-01, OI-02, OI-03)
PUBLICADO                 = NO
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
```


<!-- ===== DOCUMENTO 4 de 8: V2_PRIVACY_POLICY_DRAFT_R1.md ===== -->

---

# V2_PRIVACY_POLICY_DRAFT_R1

**Gate:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`
**Cuerpo:** `B2` — Política de Privacidad (con anexo `B5` — Retención y eliminación)
**Modo:** `DESIGN / PRODUCT CONTRACT ONLY`
**Fecha:** 2026-10-29
**Versión de este draft:** `privacy-draft-0.2` · **7 decisiones del owner aplicadas 2026-10-29** · no publicable

```
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
TODO EL TEXTO DE ESTE DOCUMENTO ES LEGAL_LANGUAGE_DRAFT
NO ES ASESORÍA JURÍDICA
NO SE PUBLICA
```

## Cómo leer este draft

- **`PRODUCT_POLICY_APPROVED`** — la decisión de producto está cerrada.
- **`PRODUCT_POLICY_PENDING`** — decisión abierta; el texto es provisional.
- **`LEGAL_LANGUAGE_DRAFT`** — **aplica a todo el documento.**
- `[[LEGAL_REVIEW: …]]` — revisión profesional necesaria.
- `[[D-xx · OWNER_APPROVED]]` — decisión tomada · `[[OI-xx]]` — dato del owner pendiente.

**Regla que gobierna este documento: no se describe ningún tratamiento que no exista.** Tampoco se omite ninguno que sí exista. Las 22 categorías del contrato se recorren una a una, incluidas las que resultan inexistentes.

---

## §1. Quién trata tus datos

`BLOCKED_BY_OWNER_DATA (OI-01, OI-03)` · `LEGAL_LANGUAGE_DRAFT`

**Este apartado no puede redactarse todavía.** Faltan el responsable del tratamiento con su identificación completa, su domicilio, su identificación fiscal y un canal de contacto operativo. `[[OI-01]]` `[[OI-03]]` `[[LEGAL_REVIEW: identificación del responsable del tratamiento]]`

> Sin sujeto identificado no hay política de privacidad: no hay a quién dirigir un derecho.

---

## §2. Resumen: qué tratamos y qué no

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**Lo que sí.** Tratamos los datos necesarios para crear tu cuenta, mostrarte una foto de perfil, permitirte conversar, moderar la comunidad, atender denuncias y reclamaciones, y cumplir obligaciones legales.

**Lo que no hacemos, y no hace falta que aceptes porque no ocurre:**

| NO HACEMOS | COMPROBACIÓN |
|---|---|
| Publicidad | No hay ningún SDK ni integración publicitaria |
| Perfilado con fines publicitarios | No existe |
| Venta de datos a terceros | No existe ningún destinatario comercial |
| Analítica de terceros | No hay ninguna herramienta de analítica instalada |
| Rastreo entre sitios | No hay píxeles ni etiquetas de seguimiento |
| Uso de tu ubicación precisa | No se recoge ubicación; la ciudad del perfil es un texto que tú escribes |
| Reconocimiento facial | No existe verificación biométrica |
| Lectura del contenido de tus chats privados por parte del personal | No ocurre, salvo lo estrictamente necesario para atender una denuncia o una obligación legal |

**Lo que no sabemos y por eso no afirmamos.** No afirmamos una base jurídica concreta para cada tratamiento en este borrador: es una calificación jurídica que corresponde revisar y decidir. `[[LEGAL_REVIEW: base jurídica de cada tratamiento]]` `[[LEGAL_REVIEW (LR-02)]]`

---

## §3. Tus datos, categoría por categoría

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

Cada categoría con los ocho campos del contrato. **Los plazos marcados `PENDIENTE` no se inventan**: aparecerán cuando la decisión esté tomada.

### `C-01` Cuenta y autenticación

| Campo | Contenido |
|---|---|
| **DATA** | Dirección de correo electrónico, contraseña almacenada de forma protegida, estado de la sesión |
| **PURPOSE** | Crear y proteger tu cuenta, confirmar tu correo, permitirte entrar y recuperar el acceso |
| **VISIBILITY** | Sólo tú. El correo **no** se muestra en tu perfil público |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Se elimina con la baja de la cuenta |
| **LEGAL_HOLD** | Se conserva si existe una conservación obligatoria |
| **THIRD_PARTIES** | El proveedor de infraestructura del servicio. `[[PENDIENTE OI-02]]` `[[LEGAL_REVIEW: encargados del tratamiento]]` |
| **USER_CONTROL** | Cambiar contraseña, cerrar sesión, dar de baja la cuenta |

> **Sobre la edad.** `D-01 = A`: la edad se **atesta**, no se verifica, y no hay verificación documental. Lo que este documento puede decir hoy es: *«Chactivo no verifica tu edad con documentación; tu declaración es una atestación y la usamos para saber que el servicio es sólo para adultos»*. **No puede decir «no guardamos tu edad»** hasta que Producción esté medido — el sustrato de QA conserva un dato de edad numérico y Producción no tiene sustrato V2. `BLOCKED_PENDING_PRODUCTION_MEASUREMENT`

### `C-02` Perfil

| Campo | Contenido |
|---|---|
| **DATA** | Nombre visible, descripción, ciudad, preferencias de visibilidad |
| **PURPOSE** | Que otras personas sepan quién eres dentro de la comunidad |
| **VISIBILITY** | Público: nombre, descripción, ciudad y foto difuminada. **El correo y la edad nunca.** |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja. No existe borrado de un campo aislado: se edita o se da de baja |
| **LEGAL_HOLD** | Se conserva si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Editar el perfil; ocultarte de la búsqueda |

### `C-03` Foto original

| Campo | Contenido |
|---|---|
| **DATA** | La imagen que subes |
| **PURPOSE** | Identificación visual dentro de la comunidad y, si lo autorizas, mostrarla sin difuminar a una persona concreta |
| **VISIBILITY** | **Privada.** No se muestra a nadie hasta que tú autorizas a una persona concreta. La entrega se hace desde nuestros servidores · [[LEGAL_REVIEW: prueba de entrega y registro de accesos]] |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja, **incluida la eliminación del archivo de imagen** |
| **LEGAL_HOLD** | Se conserva si existe una conservación obligatoria |
| **THIRD_PARTIES** | El almacenamiento de nuestro proveedor de infraestructura |
| **USER_CONTROL** | Cambiar la foto; revocar una autorización |

> **Compromiso que exige implementación.** «Con la baja, incluida la eliminación del archivo de imagen» **hoy no se cumple**: no existe ningún mecanismo que borre el objeto de almacenamiento al eliminar la cuenta. Este párrafo no puede publicarse hasta que ese mecanismo exista y esté verificado. `[[BLOQUEANTE R-09]]`

### `C-04` Versión difuminada de la foto

| Campo | Contenido |
|---|---|
| **DATA** | La versión difuminada y la referencia técnica que permite mostrarla |
| **PURPOSE** | Mostrar tu presencia sin entregar la imagen original |
| **VISIBILITY** | Visible para la comunidad |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja, junto con la original |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Almacenamiento del proveedor de infraestructura |
| **USER_CONTROL** | Cambiar la foto |

### `C-05` Solicitudes de ver tu foto y autorizaciones

| Campo | Contenido |
|---|---|
| **DATA** | Quién pidió verla, cuándo, si concediste, si rechazaste, si retiraste la autorización |
| **PURPOSE** | Que tú decidas quién ve tu imagen y que el sistema pueda impedir el acceso de los demás |
| **VISIBILITY** | Tú ves quién lo ha pedido y a quién has autorizado. La otra persona sólo ve el estado de su propia solicitud |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Conceder, rechazar, retirar la autorización |

### `C-06` Conversaciones en salas públicas

| Campo | Contenido |
|---|---|
| **DATA** | Los mensajes que escribes en salas abiertas |
| **PURPOSE** | Conversación pública dentro de la comunidad |
| **VISIBILITY** | Visible a quien participa en la sala |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja de la cuenta. **No existe borrado de un mensaje concreto** |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | No puedes editar ni borrar mensajes individuales una vez enviados |

### `C-07` Conversaciones privadas

| Campo | Contenido |
|---|---|
| **DATA** | Los mensajes de tus conversaciones privadas |
| **PURPOSE** | La función principal del servicio |
| **VISIBILITY** | Sólo las dos personas que conversan. **El personal no lee tus chats privados**; puede acceder a un fragmento concreto únicamente cuando resuelve una denuncia que lo señala o ante un requerimiento legal, y ese acceso queda registrado |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja de la cuenta. **No existe borrado de una conversación concreta** |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | No puedes borrar una conversación |

### `C-08` Solicitudes de conversación privada

| Campo | Contenido |
|---|---|
| **DATA** | Quién solicita hablar contigo, cuándo y el estado de la solicitud |
| **PURPOSE** | Que tú controles quién puede escribirte |
| **VISIBILITY** | Remitente y destinatario |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Cancelar una solicitud; dejar de aceptar solicitudes |

### `C-09` Bloqueos

| Campo | Contenido |
|---|---|
| **DATA** | A quién has bloqueado y cuándo |
| **PURPOSE** | Tu seguridad personal |
| **VISIBILITY** | Sólo tú. El efecto del bloqueo es que esa persona no puede contactarte |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja |
| **LEGAL_HOLD** | Si existe una conservación obligatoria |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Bloquear y desbloquear |

### `C-10` Denuncias

| Campo | Contenido |
|---|---|
| **DATA** | Qué denuncias, la categoría, el texto que escribas libremente, el contenido señalado y el estado del caso |
| **PURPOSE** | Moderación y seguridad de la comunidad |
| **VISIBILITY** | El equipo de moderación. **Tu identidad como denunciante no se muestra a la persona denunciada.** Tú ves el estado de tus propias denuncias |
| **RETENTION** | **24 meses** desde el cierre del caso `[[D-MOD-06 · sin cambios]]`. El periodo del texto libre que escribas está `PENDIENTE` de confirmación `[[LEGAL_REVIEW: texto libre del denunciante y su plazo]]` |
| **DELETION** | Con la baja de la cuenta, salvo que el caso esté sujeto a conservación |
| **LEGAL_HOLD** | Sí, y prevalece |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Denunciar; consultar el estado de tus denuncias |

> **Textos libres.** El campo de detalle de una denuncia es escritura libre. Puede contener datos personales, incluidos datos de salud o de carácter especialmente sensible, porque la persona denunciante los escriba. No pedimos esos datos; si los escribes, se tratan con la finalidad de atender la denuncia. `[[LEGAL_REVIEW: datos sensibles aportados de forma espontánea]]`

### `C-11` Moderación, auditoría y registros de acceso

| Campo | Contenido |
|---|---|
| **DATA** | Casos, medidas adoptadas, reclamaciones, quién revisó qué, cuándo se consultó un contenido, y el registro de acciones sobre cuentas |
| **PURPOSE** | Moderar, resolver reclamaciones, demostrar que la moderación existió y atender requerimientos |
| **VISIBILITY** | Personal por nivel de responsabilidad. **Nadie por debajo del nivel que la apertura del archivo histórico requiera** |
| **RETENTION** | **24 meses**: medidas, reclamaciones, sanciones y estados de pertenencia al equipo. **12 meses**: consultas de contexto. Conservación obligatoria: **indefinida** mientras subsista |
| **DELETION** | Se suprime por plazos al vencer; **nunca** mientras exista conservación obligatoria |
| **LEGAL_HOLD** | Sí, y prevalece sobre todo |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Recibes aviso cuando se adopta una medida sobre tu cuenta y puedes reclamar |

### `C-12` Constancias de aceptación

| Campo | Contenido |
|---|---|
| **DATA** | Qué documento aceptaste, qué versión, en qué instante y desde qué paso del registro |
| **PURPOSE** | Demostrar que aceptaste cada documento y qué versión |
| **VISIBILITY** | **Tú ves tus propias aceptaciones**: qué documento, en qué versión y cuándo. **No** se muestran los textos históricos completos en P0. `[[D-LEG-03 · OWNER_APPROVED]]` |
| **RETENTION** | `PENDIENTE` — clase `R-CLASS-IDENTITY` `[[D-07 = B]]` |
| **DELETION** | Con la baja, salvo deber de prueba |
| **LEGAL_HOLD** | Sí |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Consulta en ajustes: `document_type`, `document_version`, `accepted_at` |

### `C-13` Notificaciones y preferencias

| Campo | Contenido |
|---|---|
| **DATA** | Las notificaciones que recibes y las preferencias que marcas |
| **PURPOSE** | Avisarte de lo que ocurre con tu cuenta y tu actividad |
| **VISIBILITY** | Sólo tú |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Con la baja. Marcar como leída no borra |
| **LEGAL_HOLD** | Sí |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Elegir qué notificaciones recibes |

### `C-14` Avisos en el navegador

| Campo | Contenido |
|---|---|
| **DATA** | La suscripción técnica para enviarte avisos al navegador |
| **PURPOSE** | Avisarte cuando no tienes la página abierta |
| **VISIBILITY** | Sólo tú y el servicio de avisos de tu navegador |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Al desactivarlo |
| **LEGAL_HOLD** | — |
| **THIRD_PARTIES** | El servicio de avisos del navegador que uses |
| **USER_CONTROL** | Activar y desactivar |

> **Estado real: este tratamiento no está implementado.** La función de avisos al navegador no existe todavía. La política sólo puede describirla cuando exista. `[[BLOQUEANTE]]`

### `C-15` Indicador de disponibilidad

| Campo | Contenido |
|---|---|
| **DATA** | Si estás conectado o no |
| **PURPOSE** | Mostrar quién está disponible |
| **VISIBILITY** | Actualmente **oculto en el lanzamiento**: el panel de disponibles no se muestra |
| **RETENTION** | **No se recoge** mientras el panel no se muestre |
| **DELETION** | N/A |
| **LEGAL_HOLD** | — |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | N/A mientras no exista |

> **Decisión de este borrador:** no se describe como tratamiento activo porque no lo está. Si el panel se activa, entra aquí con su propio plazo y su propia decisión.

### `C-16` OPIN publicaciones

| Campo | Contenido |
|---|---|
| **DATA** | Tus publicaciones y comentarios en OPIN y su relación con tu cuenta |
| **PURPOSE** | La función de opiniones |
| **VISIBILITY** | Público |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Retirar una publicación la quita de la vista; **no** elimina la huella de autoría asociada |
| **LEGAL_HOLD** | Sí |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | Retirar contenido |

> **Estado real: OPIN no está activo en el lanzamiento.** Está oculto. Esta fila existe porque la función está construida y puede activarse.

### `C-17` OPIN histórico

| Campo | Contenido |
|---|---|
| **DATA** | El archivo histórico de publicaciones de la etapa anterior del servicio |
| **PURPOSE** | Conservación de archivo |
| **VISIBILITY** | Público, salvo el contenido marcado como oculto por moderación |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]`. Es un archivo **separado** del contenido activo |
| **DELETION** | **No existe eliminación del archivo histórico.** Sólo puede ocultarse de la vista |
| **LEGAL_HOLD** | Sí |
| **THIRD_PARTIES** | Ninguno |
| **USER_CONTROL** | **Ninguno** |

> **Este apartado es especialmente delicado** y debe redactarse con precisión: hay contenido histórico publicado por personas que puede corresponder a cuentas ya inexistentes, y el servicio no ofrece un mecanismo para retirarlo más allá de ocultarlo. `[[LEGAL_REVIEW: archivo histórico, derechos de las personas concernidas y ausencia de mecanismo de supresión]]` `[[D-07 = B · clase sin plazo]]`

### `C-18` Esencias

**No aplica.** La función no existe en el producto ni tiene datos asociados. No se describe. `[[BLOQUEANTE]]` Sólo entrará si el producto la incorpora, con su propia decisión.

### `C-19` Asistente

| Campo | Contenido |
|---|---|
| **DATA** | Tus consultas al asistente y sus respuestas |
| **PURPOSE** | Resolver dudas sobre el funcionamiento del servicio |
| **VISIBILITY** | Sólo tú |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]`, aplicable **sólo si se enciende** |
| **DELETION** | — |
| **LEGAL_HOLD** | — |
| **THIRD_PARTIES** | `[[PENDIENTE OI-02]]` depende del proveedor que se use |
| **USER_CONTROL** | — |

> **Estado real: implementado y apagado.** El asistente tiene un interruptor cerrado y no responde. La política no lo describe como activo.

### `C-20` Registros técnicos

| Campo | Contenido |
|---|---|
| **DATA** | Registros de acceso y de errores del servicio |
| **PURPOSE** | Seguridad, prevención de abuso y diagnóstico de fallos |
| **VISIBILITY** | Personal técnico |
| **RETENTION** | `PENDIENTE` `[[D-07 = B · clase sin plazo]]` |
| **DELETION** | Por plazo |
| **LEGAL_HOLD** | Sí |
| **THIRD_PARTIES** | El proveedor de infraestructura |
| **USER_CONTROL** | Ninguno |

### `C-21` Cookies y almacenamiento local

| Campo | Contenido |
|---|---|
| **DATA** | Nada persistente. Un dato efímero de estado de la interfaz que desaparece al cerrar la pestaña |
| **PURPOSE** | Que la interfaz recuerde cosas durante la sesión, como que ya viste un aviso |
| **VISIBILITY** | Sólo tu navegador |
| **RETENTION** | Efímera: muere al cerrar la pestaña |
| **DELETION** | Al cerrar la pestaña |
| **LEGAL_HOLD** | — |
| **THIRD_PARTIES** | **Ninguno** |
| **USER_CONTROL** | Configuración de tu navegador |

### `C-22` «Intenciones» y «Momentos»

**No aplica. No existe esta categoría.** El producto no recoge intenciones, ni etiquetas de intención, ni caducidades de intención, ni «Momentos». No hay ningún campo, ninguna pantalla y ninguna operación.

> Se deja escrito aquí explícitamente **para que nadie lo añada por inercia desde la etapa anterior del servicio**: si el producto recupera esa función, será una categoría nueva con su propio plazo y su propia decisión, y esta política tendrá que actualizarse antes de que exista.

---

## §4. Quién más puede ver tus datos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**4.1. Otras personas usuarias.** Ven lo que el §3 marca como público. **Nunca tu correo. Nunca tu edad.**

**4.2. El equipo del servicio.** Accede a datos personales sólo en la medida necesaria para moderar, atender una reclamación, resolver una incidencia técnica o cumplir una obligación legal. El acceso a contextos concretos queda registrado.

**4.3. Proveedores de infraestructura.** El servicio se apoya en proveedores tecnológicos que tratan datos por cuenta de Chactivo. **La lista concreta de proveedores y su ubicación no se ha aportado**, y por tanto este documento no la puede detallar.

> `[[PENDIENTE OI-02]]` **No se inventa ningún proveedor.** No se nombra a ninguno, ni se afirma ni se niega una transferencia internacional, hasta que exista la lista real y la ubicación de cada uno. `[[LEGAL_REVIEW: encargados, subencargados y transferencias internacionales]]`

**4.4. Autoridades.** Cuando exista una obligación legal de comunicar información, se comunica lo estrictamente requerido. El sistema no comunica nada por iniciativa propia.

**4.5. Nadie más.** No cedemos datos a anunciantes, a intermediarios de datos, a redes sociales ni a terceros con fines comerciales, porque ese tratamiento no existe en el servicio.

---

## §5. Lo que no hacemos con tus datos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**5.1.** No vendemos tus datos.

**5.2.** No los usamos para publicidad.

**5.3.** No los usamos para crear un perfil comercial tuyo.

**5.4.** No los usamos para rastrear tu actividad fuera de Chactivo.

**5.5.** No usamos reconocimiento facial ni análisis biométrico.

**5.6.** No leemos tus conversaciones privadas por rutina.

---

## §6. Anexo `B5` — Cuánto tiempo conservamos cada cosa

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**6.1. Regla general.** Conservamos cada dato mientras exista una finalidad para él y, cuando el plazo está fijado, **sólo** hasta ese plazo.

**6.2. Cómo se agrupan los datos (`D-07 = B`).** Los plazos se agrupan en **clases**, no se deciden dato por dato ni con un plazo único. `[[D-07 = B · OWNER_APPROVED]]`

| CLASE | QUÉ AGRUPA | PLAZO |
|---|---|---|
| Identidad | Cuenta, autenticación, constancias de aceptación | **Sin plazo decidido** |
| Contenido | Perfil, foto y derivados, revelaciones, conversaciones, solicitudes, bloqueos, notificaciones, OPIN activo | **Sin plazo decidido** |
| Técnico | Avisos al navegador, disponibilidad, registros técnicos, almacenamiento del navegador | **Sin plazo decidido** |
| Soporte | Asistente y soporte | **Sin plazo decidido** |
| Moderación | Denuncias, casos, medidas, reclamaciones, auditoría, accesos a contexto | **24 meses** medidas/reclamaciones/sanciones/membresías · **12 meses** lecturas de contexto |
| Conservación obligatoria | Lo sujeto a una obligación legal | **Mientras subsista**, y **prevalece sobre todas las demás** |
| Histórico | OPIN histórico | **Sin plazo decidido** |

**6.3. Plazos pendientes.** Cinco clases **no tienen plazo decidido**. Este documento no los publica hasta que lo tengan: un plazo se publica sólo cuando exista **plazo aprobado y mecanismo que lo ejecute**. Con una sola de las dos cosas, no se publica.

> `[[D-07 = B · OWNER_APPROVED]]` **No se inventa ningún plazo.** Ningún número de este documento es una estimación: las clases de moderación tienen sus cifras porque ya estaban aprobadas, y el resto quedan vacías a propósito. `[[LEGAL_REVIEW: plazos de conservación por clase]]`

**6.4. Ventana de 7 días de la baja.** No es un plazo de conservación: es el tiempo durante el cual puedes **cancelar** la baja. `[[BLOQUEANTE: no confundir ambos conceptos en la redacción]]` `[[LEGAL_REVIEW: distinción entre ventana de cancelación y plazo de conservación]]`

**6.5. Lo que no está implementado y no puede prometerse.** Hoy **no existe** un mecanismo automático que elimine datos al vencer un plazo. Mientras no exista, ninguna frase del tipo «eliminamos tus datos a los X meses» puede publicarse. `[[BLOQUEANTE R-11]]`

---

## §7. Dar de baja tu cuenta

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**7.1. Puedes darte de baja tú mismo**, desde el propio servicio.

**7.2. La baja no es inmediata.** Se ejecuta **7 días** después de que la solicites. La fecha exacta se muestra al pedirlo y se calcula en el servidor.

**7.3. Puedes cancelar la baja** durante ese plazo, y tu cuenta vuelve a estar activa con normalidad.

**7.4. Qué desaparece.** Tu cuenta, tu perfil, tu foto original y su versión difuminada, tus autorizaciones, tus conversaciones, tus solicitudes, tus bloqueos y tus datos de notificación.

**7.5. Qué puede conservarse.** El contenido y los datos sujetos a una obligación legal de conservación, y los relacionados con una reclamación o un procedimiento abierto. Se conserva lo necesario para esa finalidad y no para otras. La conservación obligatoria **prevalece** sobre la baja.

**7.5.bis. Si la cuenta es de un menor confirmado, no hay 7 días.** Se cierra y se eliminan sus datos personales **sin esperar la ventana**, conservando sólo lo estrictamente obligatorio. La ventana existe para que un adulto deshaga una baja; no se aplica a una cuenta que no debería existir. `[[D-LEG-04 · OWNER_APPROVED]]`

**7.6. Una advertencia honesta sobre el contenido publicado.** `[[LEGAL_REVIEW: contenido publicado y baja de la cuenta]]` Qué ocurre con el contenido público tras la baja depende de la política de conservación, que está abierta. `[[D-07 = B · clase sin plazo]]`

**7.7. Derechos que no se pierden por dar de baja.** Puedes ejercer tus derechos antes de darte de baja, y algunos pueden ejercerse después en los términos de la ley.

---

## §8. Tus derechos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**8.1. Qué puedes pedir.** Acceder a tus datos, corregirlos, eliminarlos, limitar su tratamiento, oponerte a un tratamiento, y recibir los que hayas aportado en un formato utilizable.

**8.2. Cómo se ejerce.** `[[LEGAL_REVIEW: procedimiento de ejercicio de derechos, plazos de respuesta y verificación de identidad del solicitante]]` **El canal está pendiente de existir.** `BLOCKED_BY_OWNER_DATA (OI-03)` Sin un canal operativo, un derecho no es ejercitable.

**8.3. Reclamación ante la autoridad.** Puedes reclamar ante la autoridad de protección de datos competente. `[[LEGAL_REVIEW: identificación de la autoridad competente, que depende del responsable]]`

**8.4. Lo que hoy no es posible.** `[[BLOQUEANTE]]` **No existe ningún mecanismo de descarga o exportación de tus datos**. Este apartado no puede prometer una descarga mientras no exista. El texto puede describir el derecho y el procedimiento por el que se atiende, pero no puede ofrecer un botón que no existe ni un plazo que nadie cumple.

---

## §9. Cookies y almacenamiento del navegador

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**9.1. No usamos cookies.** El servicio no instala cookies en tu navegador.

**9.2. No usamos almacenamiento local persistente.** No guardamos información en tu navegador que sobreviva al cierre de la pestaña.

**9.3. Usamos almacenamiento de sesión efímero.** Para que la interfaz recuerde, mientras tienes la pestaña abierta, cosas como la posición de desplazamiento o que ya viste un aviso. Desaparece al cerrar la pestaña.

**9.4. No hay cookies de terceros, ni analítica, ni publicidad, ni seguimiento.** Comprobado: cero cookies, cero almacenamiento local persistente, cero herramientas de terceros.

**9.5. No hay banner de cookies porque no hay cookies que consentir.** Mostrar un aviso de cookies declararía un tratamiento que no existe.

**9.6. Puedes borrar el almacenamiento de sesión** cerrando la pestaña o limpiando los datos del sitio en tu navegador.

---

## §10. Tipografía y peticiones a terceros

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**10.1.** La tipografía que usa Chactivo se sirve **desde nuestros propios servidores**.

**10.2.** Cuando abres el servicio, tu navegador **no** realiza peticiones a un proveedor externo de tipografías. No se comunica tu dirección IP a un tercero por este motivo.

**10.3.** Los archivos de tipografía son Inter, bajo licencia SIL Open Font License 1.1, y se distribuyen junto con el servicio.

**10.4.** Esta es una decisión deliberada: se eliminó la dependencia externa para no tener que informarte de un tratamiento que no aporta valor.

---

## §11. Seguridad de tus datos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**11.1. Medidas.** El acceso a la imagen original requiere autorización y se sirve desde el servidor; el acceso a datos de moderación está limitado por nivel de responsabilidad; las contraseñas se almacenan protegidas. `[[LEGAL_REVIEW: descripción de medidas de seguridad sin comprometerse a un catálogo cerrado]]`

**11.2. Ninguna medida es absoluta.** Ningún sistema es invulnerable y no afirmamos lo contrario.

**11.3. Incidentes.** Si se produce un incidente que afecte a tus datos, se te informará cuando corresponda. `[[LEGAL_REVIEW: régimen de notificación de brechas]]`

---

## §12. Menores de edad

`PRODUCT_POLICY_APPROVED (D-LEG-04)` · `LEGAL_LANGUAGE_DRAFT`

**12.1.** El servicio está reservado a personas mayores de edad. Al registrarte declaras tener 18 años o más.

**12.2. No verificamos la edad.** Chactivo no comprueba documentación ni verifica la edad. La declaración es una atestación. `[[D-01 = A · OWNER_APPROVED]]`

**12.3. Si hay un indicio de que una cuenta es de un menor**, se **suspende preventivamente** y una **persona** la revisa. Si el indicio se descarta, la cuenta se restaura. **El sistema no cierra cuentas por sí solo.** `[[D-LEG-04 = C · OWNER_APPROVED]]`

**12.4. Si se confirma que la cuenta es de un menor**, se **cierra** y se **eliminan los datos personales**, incluida la foto. Se conserva **sólo lo estrictamente obligatorio**, y queda constancia de qué y por qué. **No se aplica la espera de 7 días** de una baja ordinaria.

**12.5. Por qué esta excepción.** La ventana de 7 días existe para que un adulto pueda deshacer una baja por error. Una cuenta de un menor confirmada no está en ese supuesto: no debería existir, y mantener los datos 168 horas más sería aplicar una cortesía diseñada para otro caso. `[[LEGAL_REVIEW: tratamiento de datos de menores detectados, especialmente sensible]]`

**12.6. Lo que todavía no se puede prometer.** La eliminación depende de que el borrado real de la foto funcione. Hoy, por `R-09`, el archivo de imagen **sobrevive** a la eliminación de la cuenta. Esta promesa **no se publica** hasta que exista y esté certificado. `[[BLOQUEANTE R-09 + R-18]]`

---

## §13. Cambios en esta política

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**13.1.** Esta política tiene versión propia, independiente de los términos y de las normas.

**13.2. Cambios que exigen aceptación.** Cuando el cambio afecte a las categorías de datos, a las finalidades, a los destinatarios o a los plazos, o altere tus derechos, se te pedirá aceptar la versión nueva cuando el consentimiento sea la base del tratamiento afectado.

**13.3. Cambios que no.** Las correcciones de erratas o de formato no obligan a aceptar de nuevo; se registran en el historial.

**13.4. Aviso previo.** Te informaremos antes de que la nueva versión entre en vigor. `[[LEGAL_REVIEW: forma y plazo del aviso]]`

**13.5. Nunca con efecto retroactivo.**

**13.6. Historial consultable.**

---

## §14. Contacto

`BLOCKED_BY_OWNER_DATA (OI-03)` · `LEGAL_LANGUAGE_DRAFT`

`[[OI-03]]` Sin canal verificado no hay apartado de contacto. **No se escribe un correo provisional.**

---

## Anexo: frases prohibidas en este documento

| FRASE | POR QUÉ NO PUEDE APARECER |
|---|---|
| «Guardamos tu edad para verificar que eres mayor de edad» | No se verifica; se atesta. Además el sustrato vivo conserva un dato de edad numérico que hay que aclarar antes de redactar `[[D-01 = A · OWNER_APPROVED]]` |
| «Al borrar tu cuenta eliminamos tu foto» | **Hoy sería falso**: no se borra el objeto de almacenamiento |
| «Eliminamos tus datos a los X meses» para cualquier X no aprobado | Sólo hay plazos decididos para moderación; no existe purga automática |
| «Usamos cookies analíticas» o «cookies de terceros» | Cero cookies |
| «Colaboramos con Google Fonts» | La tipografía es propia |
| «Puedes descargar todos tus datos» | No existe exportación |
| «Nuestros proveedores son…» | No se inventa ningún proveedor `[[OI-02]]` |
| «Tus chats son privados, nadie los lee» sin matiz | El personal accede en casos concretos de denuncia o requerimiento legal |
| «Cifrado de extremo a extremo» | No está demostrado y no se afirma |

```
CATEGORIAS               = 22   (C-01 … C-22)
  · ACTIVAS              = 16
  · NO IMPLEMENTADAS     = 2    (C-14, C-19)
  · NO RECOGIDAS         = 1    (C-15)
  · INEXISTENTES         = 2    (C-18, C-22)
  · ARCHIVO/LATENTE      = 2    (C-16, C-17) — OPIN oculto al lanzar
PLAZOS_DECIDIDOS         = 2 clases (D-MOD-06) + conservación obligatoria
PLAZOS_PENDIENTES        = 17 categorías (D-07)
SECCIONES                = 14
PRODUCT_POLICY_APPROVED  = 11
BLOCKED_BY_OWNER_DATA    = 3   (§1 → OI-01/OI-03 · §8.2 → OI-03 · §14 → OI-03)
PRODUCT_POLICY_PENDING   = 0
CLASES_DE_RETENCION      = 7
  · con plazo aprobado   = 1   (moderación, D-MOD-06)
  · sin plazo            = 5
  · indefinida           = 1   (conservación obligatoria)
PLAZOS_NUMERICOS_NUEVOS  = 0
DECISIONES_DEL_OWNER_APLICADAS = 7
DECISIONES_PENDIENTES    = 0
DATOS_DEL_OWNER_PENDIENTES = 3  (OI-01, OI-02, OI-03)
BLOQUEANTES_DE_REDACCION = 7   (R-09, R-11, R-18, C-14, C-18, C-22, exportación)
PUBLICADO                = NO
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
```


<!-- ===== DOCUMENTO 5 de 8: V2_COMMUNITY_NORMS_DRAFT_R1.md ===== -->

---

# V2_COMMUNITY_NORMS_DRAFT_R1

**Gate:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`
**Cuerpo:** `B3` — Normas de Comunidad
**Modo:** `DESIGN / PRODUCT CONTRACT ONLY`
**Fecha:** 2026-10-29
**Versión de este draft:** `norms-draft-0.2` · **7 decisiones del owner aplicadas 2026-10-29** · no publicable

```
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
TODO EL TEXTO DE ESTE DOCUMENTO ES LEGAL_LANGUAGE_DRAFT
NO ES ASESORÍA JURÍDICA
NO SE PUBLICA
CANONICAL_COMMUNITY_NORMS_ROUTE     = /legal/normas      (D-02 = A · OWNER_APPROVED)
LEGACY_NORMS_ROUTE                  = /normas-comunidad
LEGACY_NORMS_ROUTE_CLASSIFICATION   = REDIRECT_TO_CANONICAL
LEGACY_NORMS_TEXT_STATUS            = NOT_IN_FORCE
FRONTEND_IMPLEMENTATION             = NOT_IN_THIS_GATE (Agent 1)
```

## Cómo leer este draft

- **`PRODUCT_POLICY_APPROVED`** — decisión cerrada.
- **`PRODUCT_POLICY_PENDING`** — decisión abierta.
- **`LEGAL_LANGUAGE_DRAFT`** — **aplica a todo el documento.**
- `[[LEGAL_REVIEW: …]]` — revisión jurídica · `[[D-xx · OWNER_APPROVED]]` — decisión tomada · `[[OI-xx]]` — dato del owner pendiente

**Este documento sustituye** al texto «Blindaje de comunidad Chactivo» versión `2026-04-12`, que hoy se sirve en `/normas-comunidad`. La auditoría de aquel texto está en `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R2.md` §8: de **16 fragmentos**, 5 se conservan, 6 se reescriben, 4 se eliminan y 1 exige revisión jurídica. Ese texto **no está en vigor** y no se presenta como vigente.

**Lo que se ha eliminado del texto anterior y por qué:**

| ELIMINADO | MOTIVO |
|---|---|
| «Solo la usamos para verificar mayoría de edad» | Falso: no se verifica nada |
| «Al continuar en Chactivo aceptas estas normas» | Aceptación implícita prohibida |
| «Silenciar» como medida | Esa medida no existe en el contrato de moderación |
| «Activación de remoción inmediata» ante un caso de menores | Promete automatismo que el producto no tiene |
| «La seguridad de la comunidad no es negociable» (como eslogan de cierre) | No dice nada operativo y arrastraba una aceptación implícita |
| Cabecera de versión `2026-04-12` | No es la versión vigente de este documento |

**Lo que se conserva del texto anterior:** el requisito de 18+, la lista de conductas de alto riesgo, la prohibición de odio, amenazas, acoso, coerción, extorsión y violencia, la preservación de evidencia con colaboración con autoridades, y la responsabilidad sobre la veracidad de los datos.

---

## §1. Quién puede estar en Chactivo

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**1.1. Sólo personas mayores de 18 años.** Sin excepciones.

**1.2. Sólo personas con cuenta.** No hay acceso como invitado, no hay chat para visitantes, no hay participación anónima.

**1.3. Sólo personas con foto.** La foto de perfil es obligatoria para participar.

**1.4. La foto debe ser tuya y actual.** No valen fotos de otras personas, ni imágenes generadas para aparentar ser otra persona, ni imágenes que no tengas derecho a usar.

**1.5. Declarar tu edad no es verificarla.** Chactivo no comprueba documentación. La declaración es tuya y la responsabilidad de hacerla con verdad también.

---

## §2. Cómo tratamos a las demás personas

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**2.1. Respeto.** Trata a las personas como querrías que te trataran. El desacuerdo y la crítica son bienvenidos; el ataque a la persona, no.

**2.2. Consentimiento.** No insistas cuando alguien no quiere hablar, no quiere compartir algo o no quiere quedar. Un «no» es una respuesta completa.

**2.3. No eres portavoz de nadie.** No generalices sobre lo que «todos» los de un grupo piensan, ni uses tu experiencia para descalificar la de otra persona.

---

## §3. Prohibido: violencia, odio y acoso

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**Estas conductas son de atención prioritaria. Se actúa sobre ellas con la máxima diligencia que el servicio permite.**

**3.1. Amenazas y violencia.** Amenazar con hacer daño, incitar a la violencia, celebrarla, o compartir contenido que la muestre con esa finalidad.

**3.2. Acoso.** Hostigamiento persistente, insultos reiterados, persecución, contacto insistente después de un «no», o coordinación de varias personas contra una.

**3.3. Coacción y extorsión.** Presionar, chantajear o amenazar con revelar algo para obtener dinero, imágenes, encuentros o cualquier otra cosa.

**3.4. Odio y discriminación.** Atacar a personas o grupos por su orientación sexual, su identidad o expresión de género, su sexo, su origen, su etnia, su religión, su discapacidad, su edad, su situación de salud o cualquier otra condición protegida.

**3.5. Menores.** Cualquier contenido que sexualice a menores, cualquier intento de contactar con un menor con esa finalidad, y cualquier facilitación de acceso a menores. `[[LEGAL_REVIEW: protocolo ante indicios de menor de edad y régimen de comunicación]]` `[[D-LEG-04 · OWNER_APPROVED]]`

> **Sobre «detección».** El servicio **no** tiene un sistema que detecte automáticamente un caso de menores y actúe por sí solo. Lo que hace es: recibir denuncias, revisarlas con personas que tienen competencia para ello y adoptar las medidas disponibles. **No prometemos que una situación así se detecte automáticamente.** Lo que sí prometemos es que una denuncia de este tipo se atiende con prioridad.

**Si se sospecha que una cuenta es de un menor.** La cuenta se **suspende preventivamente** y una **persona** la revisa. Si el indicio se descarta, se restaura. **El sistema no cierra cuentas por sí solo.**

**Si se confirma que la cuenta es de un menor.** Se **cierra** y se **eliminan sus datos personales**, incluida la foto, conservando sólo lo que la ley obligue. **No se esperan los 7 días** de una baja ordinaria: no es una baja, es una cuenta que no debería existir.

**Lo que esto no es.** No es una sanción, así que no pasa por el escalón del §9.4 ni puede reclamarse como si lo fuera — aunque sí puedes reclamar si crees que la revisión se equivocó (§11).

**3.6. Contenido sexual no consentido.** Compartir imágenes íntimas de alguien sin su consentimiento, o amenazar con hacerlo.

---

## §4. Prohibido: exponer datos de otras personas

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**4.1. No publiques datos de otras personas sin su permiso.** Nombre real, dirección, teléfono, lugar de trabajo, centro de estudios, redes sociales, matrícula, o cualquier dato que permita localizarlas o identificarlas.

**4.2. No publiques imágenes de otras personas sin su permiso**, especialmente imágenes íntimas.

**4.3. No publiques capturas de conversaciones privadas** identificando a la otra persona sin su consentimiento.

**4.4. No reveles la foto de alguien.** La imagen original de una persona sólo puede verse con su autorización. Si la has visto porque te la autorizó, no puedes difundirla, mostrarla a terceros ni hacerla pública. **Hacerlo es una de las infracciones más graves que existen en este servicio.** `[[LEGAL_REVIEW: difusión de imagen autorizada y consecuencias]]`

---

## §5. Prohibido: contactos externos y evasión

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**5.1. Podemos restringir la publicación de datos de contacto.** Chactivo puede limitar o impedir la publicación de teléfonos, cuentas de WhatsApp, Telegram u otras aplicaciones de mensajería, correos electrónicos, enlaces a redes externas, otras vías de contacto y otros datos personales.

**5.2. No está permitido disfrazar un dato de contacto para saltarte los controles.** Da igual el formato: números escritos con letras, espacios, puntos, guiones, símbolos, emojis intercalados, imágenes que contengan el dato, códigos que remitan a él, sustituciones de caracteres, o **cualquier otra forma pensada para que el control no lo detecte**.

**5.3. Que no lo detectemos no lo hace permitido.** La imposibilidad técnica de detectar una evasión **no significa que esté permitida**. La norma existe aunque ningún control la vea.

**5.4. No prometemos detección perfecta.** No detectamos todas las formas de evasión, ni al publicar ni después. Que algo siga visible no significa que esté autorizado.

**5.5. Insistir para sacar a alguien del servicio es una infracción.** Si alguien te pide reiteradamente que sigas la conversación por otro canal, o te presiona para ello, puedes denunciarlo.

**5.6. Cuando el contacto externo es legítimo.** Compartir tus propios datos con alguien **si tú quieres** es tu decisión. Lo que está prohibido es usarlo para acosar, estafar, presionar, o insistir después de un «no». `[[LEGAL_REVIEW: distinción entre decisión propia y conducta abusiva]]`

---

## §6. Prohibido: fraude y dinero

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**6.1. No pidas dinero a nadie.** Chactivo no es un mercado ni una plataforma de pagos. No se vende, no se compra y no se transfiere dinero a través del servicio.

**6.2. Esto es estafa y está prohibido:** pedir dinero con una historia falsa, proponer inversiones, prometer rentabilidad, pedir datos bancarios, pedir criptomonedas, ofrecer un préstamo, o cualquier variante.

**6.3. Aunque lleves semanas hablando con alguien, desconfía si te pide dinero.** Es un patrón habitual de fraude y la confianza previa forma parte del método. Denúncialo.

**6.4. No puedes recuperar un dinero enviado.** Chactivo no interviene en transferencias y no puede devolverte nada.

---

## §7. Prohibido: drogas y actividad ilegal

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**7.1. Prohibido:** promocionar, ofrecer, solicitar, comprar, vender, distribuir o facilitar drogas ilegales, sustancias prohibidas, armas, documentos falsificados o cualquier otra actividad delictiva.

**7.2. Hablar de un tema no es ofrecerlo.** Puedes conversar sobre experiencias personales, sobre salud, sobre reducción de riesgos o sobre información pública. **La diferencia es concreta: hablar no es ofrecer, vender ni facilitar.**

**7.3. Cuándo deja de estar permitido.** Cuando la conversación pasa a ofrecer, coordinar o facilitar el acceso a una sustancia o una actividad ilegal.

**7.4. Lo que el servicio no hace.** Chactivo no denuncia ni comunica hechos a las autoridades por iniciativa propia. Cuando exista una obligación legal, corresponde al responsable del servicio decidir cómo cumplirla. `[[LEGAL_REVIEW: comunicación a autoridades]]`

---

## §8. Prohibido: suplantación, spam y manipulación

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**8.1. No te hagas pasar por otra persona**, ni por el personal de Chactivo, ni por una figura pública.

**8.2. No uses fotos de otras personas.**

**8.3. No hagas spam.** Publicidad no solicitada, envío masivo de mensajes, cadenas, enlaces promocionales.

**8.4. No crees cuentas nuevas para eludir una medida.** Si tu cuenta está restringida, suspendida o cerrada, crear otra para seguir entrando es una infracción independiente.

**8.5. No automatices** la actividad para simular conversación o inflar la actividad.

---

## §9. Cómo moderamos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**9.1. Personas con competencia.** La moderación la realizan personas del equipo con distintos niveles de responsabilidad. Las medidas más graves no las puede adoptar cualquier persona del equipo.

**9.2. Automatización limitada.** El sistema puede clasificar contenido automáticamente **antes** de que se publique. Sólo puede permitir la publicación, marcarla para revisión humana o impedirla. **El sistema no decide sanciones por su cuenta.**

**9.3. Medidas disponibles.**

| MEDIDA | QUÉ SIGNIFICA |
|---|---|
| Aviso | Se te comunica que tu conducta infringe las normas |
| Ocultar | Tu contenido deja de mostrarse, sin eliminarse |
| Retirar | Tu contenido se elimina de la vista del servicio |
| Cerrar una discusión | No se admiten más respuestas en un hilo |
| Restringir | Algunas funciones quedan limitadas durante un periodo |
| Suspender | Tu cuenta queda inaccesible temporalmente |
| Cerrar la cuenta | Tu cuenta queda inaccesible de forma definitiva |
| Ocultar contenido de archivo | Contenido histórico deja de mostrarse sin alterarse |

**9.4. Según la gravedad y la reincidencia.** Una infracción leve puede recibir un aviso; una grave, una suspensión; una muy grave o reiterada, el cierre.

**9.5. No hacemos medidas ocultas.** No existe silenciamiento invisible. Si se limita tu cuenta, lo sabes.

**9.6. Sin plazos de respuesta garantizados.** No prometemos un tiempo máximo para atender una denuncia. Procuramos la mayor diligencia, pero no damos un plazo que no podamos cumplir.

**9.7. Preservación de evidencia.** Podemos conservar contenido e información asociada cuando sea necesario para atender una denuncia, una reclamación o un requerimiento legal. Esa conservación se limita a esa finalidad.

---

## §10. Denunciar y bloquear

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**10.1. Puedes denunciar** perfiles, publicaciones, comentarios y mensajes desde el propio servicio.

**10.2. Puedes denunciar aunque la conducta haya ocurrido fuera de Chactivo**, si la persona la conociste aquí.

**10.3. Tu identidad como denunciante no se muestra a la persona denunciada.**

**10.4. Puedes consultar el estado de tus denuncias.**

**10.5. Puedes bloquear a cualquiera.** El bloqueo impide que esa persona te contacte por las vías del servicio.

**10.6. Si estás en peligro inmediato**, acude a los servicios de emergencia de tu país. Chactivo no es un servicio de emergencia y no puede responder a una urgencia en tiempo real. `[[LEGAL_REVIEW: advertencia sobre servicios de emergencia]]`

---

## §11. Reclamar una medida

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**11.1. Puedes reclamar** cualquier medida de moderación que te afecte.

**11.2. Plazo: 14 días** desde que se te comunica.

**11.3. La revisa alguien con un nivel de responsabilidad estrictamente superior** a quien adoptó la medida. Nadie revisa su propia decisión.

**11.4. El resultado puede confirmar, revocar o modificar la medida.** El nivel máximo de decisión resuelve en última instancia dentro del servicio.

**11.5. Se te comunica el resultado.**

**11.6. Esta vía no te impide acudir a las autoridades** ni a los mecanismos que la ley ponga a tu disposición.

---

## §12. Qué no prometemos

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**12.1.** No detectamos toda conducta contraria a estas normas. Ninguna moderación lo consigue.

**12.2.** Que una conducta pase un filtro no significa que esté permitida.

**12.3.** No verificamos identidades ni edades.

**12.4.** No garantizamos las intenciones ni el comportamiento de nadie.

**12.5.** No podemos impedir que alguien haga una captura de pantalla.

**12.6. Lo que sí prometemos.** Que cuando denuncies, una persona con competencia lo revisará; que si se adopta una medida contra ti, lo sabrás; que podrás reclamarla; y que el resto de estas normas se aplicará sin excepciones inventadas sobre la marcha.

---

## §13. Aceptación y cambios

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**13.1. Estas normas se aceptan de forma explícita y separada** de los términos y de la política de privacidad, al registrarte, y queda constancia de la versión aceptada.

**13.2. No hay aceptación por uso.** Que sigas usando el servicio no equivale a aceptar una versión nueva.

**13.3. Los cambios que afecten a tus derechos, al régimen de medidas o al de reclamaciones exigen que aceptes la versión nueva** antes de seguir usando el servicio.

**13.4. El resto de cambios** se registran en el historial y no obligan a nueva aceptación.

**13.5. Las versiones anteriores quedan consultables.**

---

## §14. Contacto

`BLOCKED_BY_OWNER_DATA (OI-03)` · `LEGAL_LANGUAGE_DRAFT`

**Este apartado no puede redactarse todavía.** Las normas apuntan a denunciar y a reclamar dentro del producto, y esos dos caminos existen; pero un documento de conducta que impone obligaciones necesita además un canal escrito para consultar, reclamar o ejercer derechos, y ese buzón **no está verificado ni atendido**.

`[[OI-03]]` bloqueado por `D-SUP-02`: no se publica un correo hasta verificar el buzón. **No se escribe un correo provisional.**

---

## Anexo: correspondencia con el texto anterior

| ESTE § | FRAGMENTO HEREDADO | TRATAMIENTO |
|---|---|---|
| §1 | «Acceso solo para adultos» punto 1 | `REUSABLE` → `LN-03` |
| §3.5 | «Acceso solo para adultos» punto 2 | `LEGAL_REVIEW_REQUIRED` → `LN-04` (sin prometer automatismo; redacción pendiente de revisión jurídica) |
| §3.1–3.4 | «Cero tolerancia» punto 1 | `REUSABLE` → `LN-05` |
| §7 | «Cero tolerancia» punto 2 | `REWRITE` → `LN-06` (se separa hablar de ofrecer) |
| §5 | «Cero tolerancia» punto 3 | `REWRITE` → `LN-07` (se añade la evasión) |
| §9.3 | «Moderación y medidas» punto 1 | `REWRITE` → `LN-08` (sin «silenciar») |
| §9.7 | «Moderación y medidas» punto 2 | `REUSABLE` → `LN-09` |
| §2, §8.1–8.2 | «Responsabilidad del usuario» punto 1 | `REUSABLE` → `LN-10` |
| §13 | «Responsabilidad del usuario» punto 2 | `REMOVE` → `LN-11` (aceptación implícita) |
| §3 | «Resumen operativo» categorías de riesgo | `REUSABLE` → `LN-12` |
| §9.3 | «Resumen operativo» remoción | `REWRITE` → `LN-13` |
| §13 | «Resumen operativo» cierre | `REMOVE` → `LN-14` |
| — | Cabecera `2026-04-12` | `REMOVE` → `LN-15` |
| §3.5 | Menores | `LEGAL_REVIEW_REQUIRED` — procedimiento decidido (`D-LEG-04`); redacción pendiente de revisión jurídica |

```
SECCIONES                       = 14
PRODUCT_POLICY_APPROVED         = 13
BLOCKED_BY_OWNER_DATA           = 1   (§14 → OI-03)
PRODUCT_POLICY_PENDING          = 0
LEGAL_LANGUAGE_DRAFT            = 14/14
FRAGMENTOS_HEREDADOS_ABSORBIDOS = 16 de 16 · 5 REUSABLE / 6 REWRITE / 4 REMOVE / 1 LEGAL_REVIEW_REQUIRED (corregido desde el 15 de R1)
DECISIONES_DEL_OWNER_APLICADAS  = 3   (D-02, D-LEG-04, más D-07 por las clases)
DECISIONES_PENDIENTES           = 0
DATOS_DEL_OWNER_PENDIENTES      = 1   (OI-03)
RUTA_DE_PUBLICACION             = /legal/normas (D-02 = A) · legacy REDIRECT_TO_CANONICAL
  · cumplimiento                = PENDIENTE (frontend, Agent 1)
PUBLICADO                       = NO
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
```


<!-- ===== DOCUMENTO 6 de 8: V2_SAFETY_OFF_PLATFORM_DRAFT_R1.md ===== -->

---

# V2_SAFETY_OFF_PLATFORM_DRAFT_R1

**Gate:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`
**Cuerpo:** `B4` — Seguridad / encuentros fuera de Chactivo
**Modo:** `DESIGN / PRODUCT CONTRACT ONLY`
**Fecha:** 2026-10-29
**Versión de este draft:** `safety-draft-0.2` · **decisiones del owner aplicadas 2026-10-29** · no publicable

```
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
TODO EL TEXTO DE ESTE DOCUMENTO ES LEGAL_LANGUAGE_DRAFT
NO ES ASESORÍA JURÍDICA
NO SE PUBLICA
ESTE DOCUMENTO NO ES UN CONTRATO
```

## Naturaleza de este documento

**Este texto no es un contrato y no se acepta.** No crea obligaciones para quien lo lee y **no exime a Chactivo de ninguna obligación legal**. Su función es informar y recomendar.

La regla de precedencia del contrato de producto (§2.4) lo dice así: *«`B4` no es contrato. No crea obligaciones para el usuario ni exime a Chactivo de responsabilidad.»* Existe precisamente para impedir que una guía de seguridad se convierta en una cláusula de inmunidad.

**Lo que este documento puede decir:** cómo funciona el servicio, qué riesgos existen, qué recomendamos, qué hacemos cuando alguien denuncia.
**Lo que este documento no puede decir:** «no somos responsables de nada», «el riesgo es tuyo y sólo tuyo», «si te pasa algo es porque decidiste quedar».

---

## §1. Qué hace Chactivo y qué no

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**1.1. Chactivo te permite conversar** con otras personas adultas, en salas abiertas y en conversaciones privadas, y decidir quién puede ver tu foto sin difuminar.

**1.2. Chactivo no organiza encuentros presenciales.** No convoca, no planifica, no coordina, no acompaña, no supervisa y no está presente en ningún encuentro.

**1.3. Chactivo no verifica identidades.** No comprobamos documentos, no verificamos la edad, no comprobamos antecedentes y no evaluamos a las personas.

**1.4. Chactivo no puede saber qué intenciones tiene alguien** ni cómo se comportará cuando os encontréis.

**1.5. Esto no significa que no nos importe.** Significa que describimos con exactitud lo que el servicio puede y no puede hacer. Prometer una seguridad que no existe sería el peor servicio posible: te daría una falsa tranquilidad.

---

## §2. Antes de encontrarte con alguien

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**Estas recomendaciones no son condiciones. Son lo que haríamos nosotros.**

**2.1. Habla el tiempo que necesites.** No hay ninguna prisa. Si alguien tiene prisa por quedar, pregúntate por qué.

**2.2. Busca coherencia.** ¿Lo que cuenta encaja? ¿La foto coincide con lo que dice de sí? Un perfil coherente no garantiza nada, pero una incoherencia es un motivo para parar.

**2.3. Una videollamada antes ayuda.** Confirma que la persona es quien dice ser. No es una garantía, pero descarta suplantaciones evidentes.

**2.4. Dile a alguien dónde vas.** Nombre de la persona, lugar, hora. Comparte tu ubicación en directo con alguien de confianza si puedes.

**2.5. No dependas de la otra persona.** Llega por tu cuenta, vete por tu cuenta, y ten tu propio medio de volver.

**2.6. Queda en un lugar público** la primera vez. Un bar, una cafetería, un sitio con gente y con salida fácil.

**2.7. No compartas tu dirección** ni tu ubicación exacta antes de conocer a alguien. Tampoco tu lugar de trabajo ni tu rutina.

**2.8. Desconfía si te presionan para cambiar el plan.** Cambiar a un lugar privado, a una hora intempestiva, o que alguien insista en recogerte en tu casa: son señales de alarma.

**2.9. Ten tu propio transporte y tu propio dinero.** No dependas de nadie para volver.

**2.10. Puedes irte cuando quieras.** No tienes que dar explicaciones, ni terminar la cita, ni quedarte por educación.

**2.11. Si la persona con la que hablas parece ser menor de edad**, no sigas y denúncialo. Chactivo es sólo para adultos; si se confirma que una cuenta es de un menor, se cierra y se eliminan sus datos, sin la espera habitual de una baja. `[[D-LEG-04 · OWNER_APPROVED]]`

---

## §3. Señales de alarma

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**Para detectarlas en la conversación, antes de quedar:**

- Te pide dinero, sea cual sea el motivo. **Siempre es estafa.**
- Te propone una inversión.
- Te pide datos bancarios, de tarjeta o una transferencia.
- Quiere que te mudes la conversación a otro canal **y se molesta si dices que no**.
- Te pide fotos íntimas muy pronto, o te envía las suyas sin que las pidas.
- Insiste después de un «no».
- Quiere saber tu dirección exacta muy pronto.
- Dice ser de otro país y tener una urgencia económica.
- Su historia cambia entre conversaciones.
- Te pide que no cuentes a nadie que habéis hablado.

**Para detectarlas en el encuentro:**

- Cambia el plan a un lugar privado sin motivo.
- Insiste en llevarte o recogerte.
- No respeta un «no».
- Te ofrece algo para beber o comer que no has pedido y no has visto servir.
- Te hace sentir incómoda o incómodo y resta importancia cuando lo dices.
- Intenta aislarte de otras personas.

**Si algo de esto ocurre, vete.** No hace falta ser educado con alguien que no lo está siendo contigo.

---

## §4. Dinero: nunca

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**4.1. Chactivo no es un mercado, ni un banco, ni un servicio de pagos.** No se compra, no se vende y no se transfiere dinero dentro del servicio.

**4.2. No envíes dinero a alguien que sólo conociste en Chactivo.** Da igual la historia: una urgencia médica, un billete de avión, una inversión, una tasa, un préstamo, criptomonedas, una «prueba de confianza». **Es fraude.**

**4.3. No podemos recuperar tu dinero.** Chactivo no interviene en transferencias, no puede revertirlas y no puede devolverte nada.

**4.4. Si alguien te pide dinero, denúncialo.** Está prohibido en estas normas y es una de las conductas sobre las que más rápido actuamos.

---

## §5. Tu foto y tu imagen

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**5.1. Tu foto nunca se muestra sin difuminar hasta que tú autorizas** a una persona concreta.

**5.2. Puedes retirar la autorización cuando quieras.** Dejará de poder verla.

**5.3. Pero no puedes recuperar lo que ya vio.** Si alguien ha visto tu imagen original, o ha podido guardar una copia mientras estaba autorizada, retirar la autorización no lo deshace. **No existe ninguna plataforma que pueda garantizar lo contrario.**

**5.4. Nadie puede impedir una captura de pantalla.** Si compartes algo, asume que puede circular. Es injusto y es así.

**5.5. Si alguien difunde tu foto sin permiso, es una infracción grave.** Denúncialo. `[[LEGAL_REVIEW: difusión no consentida de imagen y vías de actuación]]`

**5.6. No envíes fotos íntimas a alguien que no conoces.** Sé especialmente cuidadoso o cuidadosa con contenido que no querrías ver publicado.

---

## §6. Datos personales: qué compartes y cuándo

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**6.1. No compartas tu dirección, tu teléfono, tus documentos, tus datos bancarios, tu ubicación exacta ni tu lugar de trabajo** antes de conocer a alguien y tener confianza.

**6.2. Compartir tus datos es tu decisión**, y cuando lo haces dejas de estar bajo el control de Chactivo.

**6.3. Cuando compartes algo fuera del servicio**, ya no depende de nosotros. Chactivo **no controla** lo que un servicio externo, o la persona que lo recibe, haga con esa información.

**6.4. Pero eso no elimina nuestras obligaciones.** Chactivo sigue respondiendo de lo que legalmente le corresponda, con independencia de lo que hagas fuera del servicio. `[[LEGAL_REVIEW: alcance de la responsabilidad más allá de la plataforma]]`

**6.5. Compartir datos de otras personas sin su permiso está prohibido** y es de las infracciones más graves del servicio.

---

## §7. Si algo va mal

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**7.1. Si estás en peligro inmediato, llama a los servicios de emergencia.** Chactivo no es un servicio de emergencia, no atiende urgencias en tiempo real y no puede enviar ayuda.

**7.2. Denuncia en el servicio.** Si una persona que conociste aquí te ha acosado, amenazado, estafado o difundido tu imagen, denúncialo en Chactivo **aunque haya ocurrido fuera**. Puedes denunciar perfiles, publicaciones, comentarios y mensajes.

**7.3. Bloquea.** Bloquear impide que esa persona te contacte por las vías del servicio.

**7.4. Cuéntaselo a alguien.** A una persona de confianza, a alguien que pueda ayudarte. No lo cargues solo.

**7.5. Denuncia también fuera si procede.** Chactivo no presenta denuncias ante las autoridades en tu nombre ni por iniciativa propia. `[[LEGAL_REVIEW: orientación sobre canales de denuncia externos y su exactitud por jurisdicción]]`

**7.6. Qué haremos nosotros.** Revisaremos el caso con una persona con competencia para decidir, y aplicaremos las medidas disponibles, que pueden llegar al cierre de la cuenta. **No prometemos un plazo de respuesta**, porque no queremos comprometer un tiempo que no podamos cumplir.

---

## §8. Reclamaciones y apelaciones

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**8.1.** Si se adopta una medida sobre tu cuenta, se te comunica.

**8.2.** Puedes reclamar en **14 días** desde que se te comunica.

**8.3.** La revisa una persona con un nivel de responsabilidad **estrictamente superior** a quien adoptó la medida.

**8.4.** La decisión final del servicio no admite otra reclamación interna, pero no te impide acudir a las autoridades ni a los mecanismos que la ley ponga a tu disposición.

---

## §9. Lo que este documento no hace

`PRODUCT_POLICY_APPROVED` · `LEGAL_LANGUAGE_DRAFT`

**9.1. No es un contrato.** No lo aceptas y no crea obligaciones para ti.

**9.2. No exime a Chactivo.** Que la decisión de quedar sea tuya **no** significa que Chactivo quede libre de las obligaciones que legalmente le correspondan. `[[LEGAL_REVIEW: articulación entre autonomía del usuario y responsabilidad del prestador]]` `[[D-LEG-02 = B · OWNER_APPROVED]]`

**9.3. No sustituye a la policía, a los servicios sociales ni a la atención sanitaria.** No somos ninguno de los tres.

**9.4. No promete que no te pase nada.** Ninguna plataforma puede prometerlo, y una que lo prometa te está dando una falsa seguridad.

**9.5. No sustituye a las Normas ni a los Términos.** Este documento recomienda; las normas obligan y los términos son el contrato. Si algo de aquí parece contradecir a las normas, prevalecen las normas. `[[LEGAL_REVIEW: jerarquía entre el documento de seguridad y los documentos vinculantes]]`

---

## Anexo: frases que este documento no puede contener

| FRASE PROHIBIDA | POR QUÉ |
|---|---|
| «Chactivo no se hace responsable de ningún encuentro» | Inmunidad. Prohibida por el contrato §2.4 y §4.2 |
| «El riesgo es exclusivamente tuyo» | Exención encubierta: la autonomía del usuario no traslada toda la responsabilidad |
| «Verificamos a las personas para que puedas quedar tranquilo» | No se verifica nada |
| «Si te pasa algo es porque decidiste quedar» | Culpabiliza a la víctima y exonera al servicio |
| «Nadie puede ver tu foto sin ti» | No se puede afirmar sobre algo ya visto o ya copiado |
| «Garantizamos tu seguridad» | Falso e imposible |
| «Estamos disponibles 24/7 para emergencias» | No existe ese servicio |
| «Recuperaremos tu dinero» | No se puede |

```
SECCIONES                      = 9
PRODUCT_POLICY_APPROVED        = 9
PRODUCT_POLICY_PENDING         = 0
BLOCKED_BY_OWNER_DATA          = 0
LEGAL_LANGUAGE_DRAFT           = 9/9
DECISIONES_DEL_OWNER_APLICADAS = 1   (D-LEG-04, en §2.11)
ES_CONTRATO                    = NO
SE_ACEPTA                      = NO
TIENE_VERSION_PROPIA           = NO
PUBLICADO                      = NO
LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES
```


<!-- ===== DOCUMENTO 7 de 8: V2_LEGAL_OWNER_DECISION_PACKET_R1.md ===== -->

---

# V2_LEGAL_OWNER_DECISION_PACKET_R1

**Gate:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1` → **`APPLIED` el 2026-10-29**
**Rol:** AGENTE 3 NARANJA — PRODUCTO / LEGAL UX / POLICY CONTRACT
**Modo:** `OWNER_DECISION_PREP` → **`APPLIED`**
**Fecha:** 2026-10-29 · **Rama:** `integrar-cambios` · **HEAD:** `f2d9d7d1`

> **RESUELTO.** Las siete decisiones están tomadas por el owner y registradas abajo: **`OWNER_DECISIONS_PENDING = 0`**. Las recomendaciones del agente se conservan como historia del packet; **en `D-02`, `D-07` y `D-LEG-04` el owner eligió lo recomendado; en las demás también**, salvo matices anotados en cada fila. Detalle de la aplicación en `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md`.

```
OWNER_DECISIONS_PENDING = 0
OWNER_DATA_PENDING      = 3   (OI-01, OI-02, OI-03)
CERO SQL · CERO BACKEND · CERO PRODUCTION · CERO DEPLOY · CERO PUBLICACIÓN
NINGUNA DECISIÓN DE ESTE PACKET HA SIDO TOMADA POR EL AGENTE
```

---

## §0. Lo que este packet **no** reabre

Trece decisiones ya cerradas. Se listan para que nadie las confunda con huecos.

| CERRADA | QUÉ QUEDÓ DECIDIDO | DÓNDE |
|---|---|---|
| `D-03` (antiguo) | Modelo de versiones | **Cerrada** en el gate anterior: tres versiones propias (`termsVersion`, `privacyVersion`, `normsVersion`) más `ageRuleVersion` |
| `D-04` (antiguo) | Aviso de bienvenida | `D-MOD-02` aplicada |
| `D-05` (antiguo) | Facultades del operador | Contrato de moderación: 5 roles, 14 acciones |
| `D-06` (antiguo) | Baja de cuenta | `D-ACCDEL-01 = A` · `D-ACCDEL-02 = 7 DÍAS` |
| `D-08` (antiguo) | Foto y revelado | `V2_P0_PHOTO_PRIVACY_REVEAL_QA_CERTIFIED` (53/53) |
| `D-09` (antiguo) | Escalado de sanciones | Contrato de moderación; `D-MOD-02 = B` |
| `D-10` (antiguo) | Campos del recibo | Contract `R1` §6.3 (cinco campos) |
| `D-MOD-01…07` | Moderación, Supervisor y staff | `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1` |
| `D-ACCDEL-01/02` | Baja self-service, 7 días | Aplicadas |
| `D-PRIV-01` | Inter desde el propio dominio | Aplicada en código |
| `D-MOD-06` | Retención 24 / 12 meses | **Aprobada, sin cambios.** El owner la mantuvo intacta al decidir `D-07` |
| Cookies `ESSENTIAL_ONLY` | Sin banner | Medido; no hay tratamiento que consentir |
| `OPIN` / `ESENCIAS` ocultos al lanzar | Estado del lanzamiento | Sin cambios |

**Si alguna de estas trece aparece marcada `PENDING` en un documento anterior, ese documento está desactualizado, no este.**

---

## §1. Las siete decisiones · **0 restantes**

---

### `D-01`

| CAMPO | CONTENIDO |
|---|---|
| **QUESTION** | ¿Qué se declara sobre la edad: que se atesta o que se verifica, y qué se hace con cualquier dato de edad que el sustrato conserve? |
| **OPTIONS** | **A.** Atestación pura: 18+ declarado, sin ningún dato de edad guardado. **B.** Atestación + conservación de un dato de edad para seguridad interna. **C.** Atestación + verificación documental en algún supuesto. |
| **RECOMMENDATION** | **A**, con una condición de medición. |
| **PRODUCT_IMPACT** | **A** es lo que el contrato ya hace: `onboarding.acceptPolicyAge` recibe `ageAttestation: boolean` y `ageRuleVersion`. Los términos y la privacidad pueden decir «no verificamos» sin matizar. **B** obliga a explicar en la política por qué se conserva un dato de edad que no se usa para verificar. **C** es una vertical nueva (`selfieDocument` = `NOT_NEEDED_V2`). |
| **LEGAL_REVIEW_REQUIRED** | **SÍ** |
| **OWNER_DECISION** | **`A`** — 2026-10-29. Atestación 18+ pura en P0. **No verificación documental.** **No afirmar «no guardamos edad» hasta medir Producción.** → `OWNER_APPROVED` |

**APLICACIÓN.** `B1` §2.7 · `B2` §12.2 · contract `R2` §4.1. La fila de edad en la política queda `BLOCKED_PENDING_PRODUCTION_MEASUREMENT`: la decisión está tomada, falta la medición.

---

### `D-02`

| CAMPO | CONTENIDO |
|---|---|
| **QUESTION** | ¿Cuál es la ruta autoritativa de las Normas de Comunidad: `/legal/normas` (hoy vacía) o `/normas-comunidad` (hoy sirviendo el texto V1 de 2026-04-12)? |
| **OPTIONS** | **A.** `/legal/normas` única autoritativa; `/normas-comunidad` redirige y el texto V1 se retira. **B.** Al revés. **C.** Ambas conviven. |
| **RECOMMENDATION** | **A** |
| **PRODUCT_IMPACT** | La incorporación y el pie ya enlazan a `/legal/normas`; sólo la ruta heredada sirve texto. **A** alinea ruta y producto. **C** mantiene dos URLs vivas y multiplica el riesgo de que una quede obsoleta — que es el estado actual. |
| **LEGAL_REVIEW_REQUIRED** | **NO** en cuanto a la ruta. **SÍ** en cuanto a qué se hace con el texto V1 al retirarlo |
| **OWNER_DECISION** | **`A`** — 2026-10-29. **`CANONICAL_COMMUNITY_NORMS_ROUTE = /legal/normas`.** La ruta legacy deja de presentarse como vigente. **No publicar el texto nuevo aún.** → `OWNER_APPROVED` |

**APLICACIÓN.** `B3` cabecera y §14 · contract `R2` §8. Clasificación registrada:

```
LEGACY_NORMS_ROUTE_CLASSIFICATION = REDIRECT_TO_CANONICAL
LEGACY_NORMS_TEXT_STATUS          = NOT_IN_FORCE
FRONTEND_IMPLEMENTATION           = NOT_IN_THIS_GATE (Agent 1)
```

**RIESGO VIVO Y NO MITIGADO.** La autoridad está **declarada** y no **cumplida**: `/legal/normas` sigue vacía y `/normas-comunidad` sigue sirviendo texto no vigente. El intermedio es más engañoso que el estado anterior. Se cierra antes de publicar `B3`.

---

### `D-07`

| CAMPO | CONTENIDO |
|---|---|
| **QUESTION** | ¿Qué plazo de conservación tiene cada categoría de datos fuera de moderación, y con qué criterio se agrupan? |
| **OPTIONS** | **A.** Plazos por categoría. **B.** Plazos agrupados en clases. **C.** Plazo único con excepciones. |
| **RECOMMENDATION** | **B**, por clases |
| **PRODUCT_IMPACT** | **B** es redactable y ejecutable: una tabla corta y un criterio que una purga puede implementar. **A** produce 17 plazos que nadie justifica. **C** es arbitrario en ambos sentidos. |
| **LEGAL_REVIEW_REQUIRED** | **SÍ** — la materia de mayor peso del paquete |
| **OWNER_DECISION** | **`B`** — 2026-10-29. Retención agrupada por clases. **NO fijar números concretos todavía** sin revisión jurídica **y** mecanismo ejecutable. → `OWNER_APPROVED` |

**APLICACIÓN.** Contract `R2` §6 · `B2` §6 · `B5`. Siete clases definidas (§D del registro de aplicación):

```
R-CLASS-IDENTITY · R-CLASS-CONTENT · R-CLASS-TECHNICAL · R-CLASS-SUPPORT
R-CLASS-MODERATION · R-CLASS-LEGAL_HOLD · R-CLASS-ARCHIVE
```

**`D-MOD-06` PERMANECE INTACTA:** 24 meses acciones/apelaciones/sanciones/membresías · 12 meses lecturas de contexto · `legal_hold` prevalente.

**CONSECUENCIA.** Ningún plazo numérico nuevo aparece en ningún documento. La regla queda escrita: un plazo se publica sólo cuando existan **revisión jurídica y purga ejecutable**. Con una sola, no se publica.

---

### `D-LEG-01`

| CAMPO | CONTENIDO |
|---|---|
| **QUESTION** | ¿Qué amplitud tiene la autorización que el usuario concede sobre su contenido? |
| **OPTIONS** | **A. Mínima.** **B. Mínima + conservación posterior.** **C. Amplia con uso promocional.** |
| **RECOMMENDATION** | **A**, con la extensión de **B** acotada a los plazos de `D-07`. **C** no recomendada |
| **PRODUCT_IMPACT** | **A** cubre todo lo que el producto hace. **B** sólo es necesario si `D-07` fija plazos posteriores a la baja para contenido público. **C** no tiene caso de uso y genera desconfianza |
| **LEGAL_REVIEW_REQUIRED** | **SÍ** |
| **OWNER_DECISION** | **`A` + extensión mínima de `B` sólo cuando `D-07` lo requiera.** Licencia limitada a operar el servicio. **NO licencia promocional general.** → `OWNER_APPROVED` |

**APLICACIÓN.** `B1` §5.2–§5.3 · contract `R2` §5. Lista cerrada de usos permitidos: alojar · procesar técnicamente · mostrar a destinatarios autorizados · adaptar técnicamente · generar difuminado y derivados · distribuir dentro del servicio. Prohibido: publicidad general · promoción externa · sublicencia comercial amplia · apropiación innecesaria.

**LA EXTENSIÓN ES CONDICIONAL.** Si ninguna clase de `D-07` fija plazo posterior a la baja para contenido público, la extensión **no se aplica**. No es una autorización abierta.

---

### `D-LEG-02`

| CAMPO | CONTENIDO |
|---|---|
| **QUESTION** | ¿Qué ley rige y qué jurisdicción resuelve los conflictos? |
| **OPTIONS** | **A.** Ley y tribunales del responsable. **B.** Ley del responsable respetando derechos y tribunales obligatorios del usuario. **C.** Arbitraje como vía principal. |
| **RECOMMENDATION** | **B** |
| **PRODUCT_IMPACT** | **B** respeta los derechos imperativos del consumidor. **A** pura puede ser inoponible. **C** añade fricción sin eliminar la vía judicial |
| **LEGAL_REVIEW_REQUIRED** | **SÍ**, obligatoriamente |
| **OWNER_DECISION** | **`B`** — 2026-10-29. Ley del domicilio del responsable, respetando derechos y tribunales obligatorios del usuario cuando corresponda. **La redacción final permanece bloqueada hasta `OI-01`.** → `OWNER_APPROVED` |

**APLICACIÓN.** `B1` §16 · contract `R2` §7. **Estado del apartado:**

```
BLOCKED_BY_OWNER_DATA (OI-01)
```

La política está decidida; falta el domicilio. No es una decisión pendiente — es una frase que no se puede escribir sin el dato.

---

### `D-LEG-03`

| CAMPO | CONTENIDO |
|---|---|
| **QUESTION** | ¿Puede el usuario consultar en el producto qué aceptó, en qué versión y cuándo? |
| **OPTIONS** | **A.** Sí: documento, versión y fecha en ajustes. **B.** No visible. **C.** Sí + versiones históricas completas. |
| **RECOMMENDATION** | **A** |
| **PRODUCT_IMPACT** | **A** convierte un recibo interno en algo verificable por la persona. **B** la deja sin saber qué aceptó. **C** exige conservar íntegras todas las versiones — trabajo real y permanente |
| **LEGAL_REVIEW_REQUIRED** | **SÍ** |
| **OWNER_DECISION** | **`A`** — 2026-10-29. El usuario consulta **documento, versión y fecha** en ajustes. **No hace falta** mostrar todas las versiones históricas completas en P0. → `OWNER_APPROVED` |

**APLICACIÓN.** Contract `R2` §6.3 · `B2` §3 `C-12` · handoff `R2` `R-03`.

**MATIZ QUE NO SE PIERDE.** La decisión reduce **la interfaz**, no la obligación de registro. El backend sigue conservando recibos y versiones conforme al handoff: un recibo que no se conserva no se puede mostrar.

---

### `D-LEG-04`

| CAMPO | CONTENIDO |
|---|---|
| **QUESTION** | Si se detecta que una cuenta corresponde a un menor, ¿qué ocurre con la cuenta y con sus datos? |
| **OPTIONS** | **A.** Cierre inmediato + eliminación. **B.** Cierre + conservación de evidencia por plazo. **C.** Suspensión preventiva, revisión humana, decisión caso por caso. |
| **RECOMMENDATION** | **C** como procedimiento, con **A** como resultado al confirmarse |
| **PRODUCT_IMPACT** | **C** exige revisión humana: `D-MOD-05 = A` limita al sistema a permitir/marcar/bloquear antes de publicar y **no** le da facultad de cerrar cuentas. **A** automática cerraría cuentas de adultos por error |
| **LEGAL_REVIEW_REQUIRED** | **SÍ**, con urgencia |
| **OWNER_DECISION** | **`C`** como procedimiento: suspensión preventiva + revisión humana. Si se confirma menor, **resultado `A`**: cierre de cuenta + eliminación de datos personales, salvo conservación estrictamente obligatoria. **No aplicar la ventana ordinaria de 7 días.** → `OWNER_APPROVED` |

**APLICACIÓN.** Contract `R2` §9 · `B2` §12 · `B3` §3.5 · protocolo completo en `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md` §C.

```
SUSPECTED_MINOR             = preventive suspension + human review
CONFIRMED_MINOR             = closure + personal-data deletion + strictly-required retention only
CONFIRMED_MINOR_GRACE_PERIOD = NONE
AUTOMATED_ACCOUNT_CLOSURE   = FORBIDDEN
CONTRADICTS_D-MOD-05        = NO
```

**POR QUÉ NO CONTRADICE `D-MOD-05`.** El clasificador no cierra nada. La decisión la toma una persona con competencia. Si el sistema cerrase cuentas por sí solo, habría contradicción; no la hay.

---

## §2. Datos que el owner debe aportar · **3, ninguno rellenado**

No son decisiones: son información que sólo el owner tiene. **Siguen los tres pendientes.**

| ID | QUÉ SE NECESITA | QUÉ QUEDA BLOQUEADO | ESTADO |
|---|---|---|---|
| `OI-01` | **Sujeto responsable:** denominación, forma jurídica, domicilio, identificación fiscal | `B1` §1 y §16 · `B2` §1 · `D-LEG-02` | `PENDING` |
| `OI-02` | **Proveedores reales y ubicación:** hosting, base de datos, storage, correo transaccional, avisos/notificaciones si aplica | `B2` §4.3 · `LR-09` · toda afirmación sobre transferencias internacionales | `PENDING` |
| `OI-03` | **Canal publicable y monitoreado** para privacidad, derechos y legal | `B1` §18 · `B2` §14 y §8.2 · `B3` §14 · `LR-08` | `BLOCKED` por `D-SUP-02` |

**Regla que no se rompe:** no se rellena un hueco con un correo de ejemplo, ni con «pendiente de designación», ni con un nombre genérico, ni con un proveedor «habitual». Ocho bloques marcados `BLOCKED_BY_OWNER_DATA`, cero rellenados.

---

## §3. Decisiones que este packet **no** abre

| NO ABIERTA | MOTIVO |
|---|---|
| Banner de cookies | `ESSENTIAL_ONLY` medido: 0 cookies, 0 almacenamiento persistente |
| Plazo de la baja | 7 días, `D-ACCDEL-02` |
| Ventana de 7 días para un menor confirmado | Cerrada por `D-LEG-04`: `CONFIRMED_MINOR_GRACE_PERIOD = NONE` |
| Campos del recibo | Cinco, contract `R1` §6.3 |
| Modelo de versiones | Tres + `ageRuleVersion` |
| Roles de moderación | Cinco, `D-MOD-01` |
| Plazo de apelación | 14 días, `D-MOD-03` |
| SLA de moderación | No hay y no se propone |
| Plazos numéricos de retención | `D-07 = B` decidió clases **y** dijo que no se fijan números todavía |
| Preaviso exacto de cambios | `LR-10`, depende de `D-LEG-02` y de la norma aplicable |

---

## §4. Orden de cierre recomendado (ya no es de decisión, es de ejecución)

Ninguna fila espera al owner. Todas esperan un dato o una implementación.

| ORDEN | QUÉ | ESPERA |
|---|---|---|
| 1 | `OI-01` | Al owner. Bloquea `B1` §1, §16, `B2` §1 |
| 2 | Cerrar el intermedio de `D-02` | A Agent 1: que `/legal/normas` sirva y `/normas-comunidad` redirija |
| 3 | `OI-03` | Al owner (bloqueado por `D-SUP-02`) |
| 4 | Medición de Producción para `D-01` | A Agent 2 |
| 5 | `R-09` borrado real de la foto | A Agent 2 |
| 6 | Tabla de plazos por clase | Revisión jurídica + `R-11` |
| 7 | `OI-02` | Al owner. Necesario para publicar, no para redactar el resto |
| 8 | `R-03` historial de aceptaciones | A Agent 2 (decisión `D-LEG-03` ya tomada) |

---

## §5. Recuento

```
DECISIONES_ABIERTAS          = 0
DECISIONES_OWNER_APPROVED    = 7   (D-01, D-02, D-07, D-LEG-01 … D-LEG-04)
DECISIONES_CERRADAS_LISTADAS = 13
DECISIONES_REABIERTAS        = 0
DATOS_DEL_OWNER_PENDIENTES   = 3   (OI-01, OI-02, OI-03)
  · BLOQUEADOS               = 1   (OI-03 por D-SUP-02)
BLOQUES_BLOCKED_BY_OWNER_DATA = 8  en 4 documentos
DECISIÓN_TOMADA_POR_EL_AGENTE = 0
PLAZOS_NUMERICOS_NUEVOS      = 0
PROVEEDORES_INVENTADOS       = 0

SQL · BACKEND · PRODUCTION · DEPLOY · PUBLICACIÓN = 0
```

---

## Veredicto

`V2_LEGAL_OWNER_DECISION_PACKET_APPLIED`

Las siete decisiones están tomadas y registradas. **`OWNER_DECISIONS_PENDING = 0`.** No se reabra ninguna de las trece cerradas. Quedan tres datos del owner y ocho bloques marcados `BLOCKED_BY_OWNER_DATA`, sin inventar nada.

**STOP.**


<!-- ===== DOCUMENTO 8 de 8: V2_LEGAL_BACKEND_HANDOFF_REQUIREMENTS_R2.md ===== -->

---

# V2_LEGAL_BACKEND_HANDOFF_REQUIREMENTS_R2

**Gate:** `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / LEGAL UX / POLICY CONTRACT
**Fecha:** 2026-10-29 · **Rama:** `integrar-cambios` · **HEAD:** `f2d9d7d1`
**Destinatario:** AGENTE 2 MORADO — SUPABASE / BACKEND / SQL / SECURITY / QA
**Sustituye a:** `V2_LEGAL_BACKEND_HANDOFF_REQUIREMENTS_R1.md`
**Gobierna:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R2.md`

```
ESTO NO ES SQL. NO HAY NINGÚN ARTEFACTO EJECUTABLE EN ESTE DOCUMENTO.
CERO MUTACIÓN DE BACKEND · CERO PRODUCTION · CERO DEPLOY
CONTRATO DE REFERENCIA: 2.0.0-design.2 · r7-design2-20261022.1
OWNER_DECISIONS_PENDING = 0 · OWNER_DATA_PENDING = 3
```

---

## §0. Qué cambia respecto a `R1`

`R1` tenía 16 requisitos derivados de 8 tensiones. `R2` **conserva los 16** y **añade 6**. Las siete decisiones del owner cambian el **estado** de algunos: cuatro dejan de estar bloqueados por decisión y pasan a estar bloqueados sólo por implementación.

| REQUISITO | `R1` | `R2` |
|---|---|---|
| `R-03` historial de aceptaciones | Bloqueado por `D-LEG-03 = PENDING` | **Desbloqueado por decisión** (`D-LEG-03 = A`). Bloqueado sólo por implementación |
| `R-08` precedencia de conservación | Bloqueado por `D-07` pendiente | **Desbloqueado**: `D-07 = B` fijó clases. La precedencia se puede implementar |
| `R-11` purga por plazo | Bloqueado por `D-07` pendiente | **Parcialmente desbloqueado**: las clases existen; los números no |
| `R-12` texto libre de denuncias | Bloqueado por `D-07` pendiente | Clase asignada (`R-CLASS-MODERATION`); plazo del texto libre sigue abierto |

**Requisitos nuevos:** `R-17` … `R-22`.

---

## §1. Las ocho tensiones medidas (conservadas)

| # | TENSIÓN | EVIDENCIA |
|---|---|---|
| `T-1` | La casilla de alta acepta los términos pero no envía nada | `AuthForms.tsx:193-197` marca `adult`; `ports.ts:19` recibe sólo `{email, password, displayName}` |
| `T-2` | La aceptación de normas está desconectada a propósito | `incorporacion/index.tsx:27` `NORMS_RECORDABLE = false` |
| `T-3` | Un paso registra dos documentos | `acceptPolicyAge` recibe `policyVersion` + `ageRuleVersion`; `presentation-rules.ts:8` exige **`age` AND `policy`**; no hay clave `norms` |
| `T-4` | El servidor no compara la versión con la vigente | `acceptPolicyAge` guarda lo que llega |
| `T-5` | El servidor confía en un booleano del cliente | `ageAttestation: boolean` |
| `T-6` | La baja self-service no existe en el contrato | `accountDeletion` = `NOT_NEEDED_V2`, `available: false` |
| `T-7` | **El borrado no borra la imagen** | Objetos de Storage **sobreviven** a la eliminación de la cuenta |
| `T-8` | Los documentos legales son placeholders | `routes/legal/$slug.tsx` sirve «Texto vigente en preparación» |

---

## §2. Requisitos `R-01` … `R-16` · estado actualizado

| ID | REQUISITO | ESTADO ACTUAL |
|---|---|---|
| `R-01` | Registro de aceptación **por documento** (`documentType` + `documentVersion` → `OnboardingState`) | **ABIERTO** · cambio de contrato de ingeniería |
| `R-02` | Cinco campos del recibo: `user_id`, `document_type`, `document_version`, `accepted_at` (servidor, UTC), `acceptance_source` | **ABIERTO** |
| `R-03` | Consulta de aceptaciones propias: `document_type`, `document_version`, `accepted_at` | **DECISIÓN TOMADA** (`D-LEG-03 = A`) · **ABIERTO por implementación** |
| `R-04` | Clave `norms` en `requirements` + regla de presentación | **ABIERTO** · el modelo `{key, satisfied, requiredVersion}` lo admite sin cambios de forma |
| `R-05` | Versiones vigentes consultables (`terms`, `privacy`, `norms`, `age`) | **ABIERTO** |
| `R-06` | Rechazo de versión no vigente en servidor | **ABIERTO** · es el requisito de **integridad** del sistema |
| `R-07` | Cuatro operaciones de baja: `getStatus`, `request`, `cancel`, `execute(serverOnly)` | **ABIERTO** · decisión tomada (`D-ACCDEL-01 = A`, 7 días) |
| `R-08` | Precedencia de `legal_hold` en `execute`: omite lo conservado, no aborta la baja | **ABIERTO** · sin bloqueo de decisión |
| `R-09` | **Borrado real del objeto de Storage** al ejecutar la baja | **ABIERTO** · **el más duro del paquete** |
| `R-10` | Ciclo de vida de la foto: cambio de foto borra la anterior y su derivado | **ABIERTO** |
| `R-11` | Purga por plazo, por clase | **ABIERTO** · clases definidas, números no |
| `R-12` | Texto libre de denuncias: plazo propio o heredado | **ABIERTO** · clase asignada, plazo del texto libre sin decidir |
| `R-13` | Avisos de moderación según taxonomía 21; aceptación no genera aviso | **ABIERTO** · `NOTIFICATION_TAXONOMY_21_READY = NO` (18/21) |
| `R-14` | Canal de contacto operativo | **BLOQUEADO** por `OI-03` / `D-SUP-02` · no es técnico |
| `R-15` | No describir como activo lo que está apagado | **REGLA PERMANENTE** |
| `R-16` | La casilla de alta deja de ser una aceptación (o transporta versión) | **ABIERTO** · decisión de ingeniería |

---

## §3. Requisitos nuevos `R-17` … `R-22`

### `R-17` — Protocolo de menor: sospechado y confirmado

**QUÉ FALTA.** Un procedimiento que soporte los dos estados de `D-LEG-04`.

| ESTADO | QUÉ DEBE PERMITIR EL BACKEND |
|---|---|
| `SUSPECTED_MINOR` | Registrar el indicio con su origen · **suspender la cuenta** como medida cautelar · ponerla en cola de **revisión humana** · restaurarla si el indicio se descarta |
| `CONFIRMED_MINOR` | Cerrar la cuenta · eliminar los datos personales · conservar **sólo** lo estrictamente obligatorio, con constancia de qué y por qué · **sin** ventana de 7 días |

**QUÉ IMPIDE HOY.** No existe ningún concepto de menor en el contrato. `moderation_*` está `NOT_IMPLEMENTED`; el caso de moderación tiene seis estados y **ninguno** es «menor».

**RESTRICCIONES QUE NO SE PUEDEN ROMPER.**

```
AUTOMATED_ACCOUNT_CLOSURE   = FORBIDDEN
CONTRADICTS_D-MOD-05 = A    = NO
CONFIRMED_MINOR_GRACE_PERIOD = NONE
```

**POR QUÉ NO CONTRADICE `D-MOD-05 = A`.** El clasificador sólo permite, marca o bloquea **antes** de publicar. El cierre lo decide una persona con competencia. Si `R-17` se implementase con cierre automático, contradiría la decisión; por eso la restricción está escrita aquí, no sólo en el contrato.

**DEPENDE.** `R-09` para que la eliminación sea real. `R-07` para el cierre sin ventana.

---

### `R-18` — Eliminación de datos de un menor confirmado

**QUÉ FALTA.** Un camino de eliminación que **no** pase por la ventana de 7 días y que borre de verdad.

**QUÉ LO HACE DISTINTO DE UNA BAJA ORDINARIA.**

| DIMENSIÓN | BAJA ORDINARIA | MENOR CONFIRMADO |
|---|---|---|
| Espera | 7 × 24 h, cancelable | **Ninguna** |
| Cancelable por el usuario | Sí | **No aplica** |
| Foto y derivados | Se borran | Se borran |
| Conservación obligatoria | Prevalece | Prevalece |
| Quién lo decide | La persona | Una persona con competencia |

**TENSIÓN ABIERTA.** Este camino comparte casi todo con `accountDeletion.execute` salvo la espera y el disparador. **Recomendación de diseño:** un único procedimiento de eliminación con dos disparadores (`USER_REQUEST` con espera, `CONFIRMED_MINOR` sin espera), no dos procedimientos paralelos. Dos procedimientos de borrado divergen, y el que se corrige siempre es el que se usa más.

**NO SE IMPLEMENTA AQUÍ.** Es diseño de Agent 2.

---

### `R-19` — Ruta canónica de las normas (registro, no backend)

**QUÉ SE REGISTRA.**

```
CANONICAL_COMMUNITY_NORMS_ROUTE   = /legal/normas
LEGACY_NORMS_ROUTE                = /normas-comunidad
LEGACY_NORMS_ROUTE_CLASSIFICATION = REDIRECT_TO_CANONICAL
LEGACY_NORMS_TEXT_STATUS          = NOT_IN_FORCE
```

**NATURALEZA.** **No es un requisito de backend.** Es una decisión de producto aplicada (`D-02 = A`) cuya implementación es **frontend** y pertenece a **Agent 1**, con su propio paso. Se incluye aquí porque el handoff de `R1` la mencionaba y porque `B3` no puede publicarse sin ella.

**LO QUE EL BACKEND **SÍ** NECESITA.** Nada específico de la ruta. Sí necesita `R-01`/`R-04`: la aceptación de normas con su versión y su clave de requisito. La ruta es la dirección del documento; el recibo es lo que lo hace vinculante.

**ESTADO DEL INTERMEDIO, declarado:** la autoridad está fijada y no cumplida. `/legal/normas` sirve un placeholder; `/normas-comunidad` sirve texto no vigente. **Es peor que el estado anterior** y debe cerrarse antes de publicar `B3`.

---

### `R-20` — Registro de clases de retención

**QUÉ FALTA.** Que el backend tenga un registro de **clases** de retención, con la categoría asignada a cada una, y que no haya categoría sin clase.

**LAS SIETE CLASES.**

| CLASE | CATEGORÍAS |
|---|---|
| `R-CLASS-IDENTITY` | `C-01`, `C-12` |
| `R-CLASS-CONTENT` | `C-02` … `C-09`, `C-13`, `C-16` |
| `R-CLASS-TECHNICAL` | `C-14`, `C-15`, `C-20`, `C-21` |
| `R-CLASS-SUPPORT` | `C-19` |
| `R-CLASS-MODERATION` | `C-10`, `C-11` |
| `R-CLASS-LEGAL_HOLD` | transversal |
| `R-CLASS-ARCHIVE` | `C-17` |

**SIN CLASE, PORQUE NO EXISTEN:** `C-18` (Esencias), `C-22` (intenciones/Momentos).

**LO QUE ESTE REQUISITO **NO** PIDE.** No pide decidir los números. Pide que **el concepto de clase exista** para que, cuando la revisión jurídica fije un plazo, el mecanismo de `R-11` tenga a qué aplicarlo.

**REGLA QUE SE CONSERVA.** `R-CLASS-LEGAL_HOLD > R-CLASS-MODERATION > cualquier otra`.

**`D-MOD-06` INTACTA.** 24 meses acciones/apelaciones/sanciones/membresías · 12 meses lecturas de contexto · `legal_hold` prevalente. **No se toca ningún número de esa clase.**

---

### `R-21` — Medición de Producción para la edad

**QUÉ FALTA.** Medir qué conserva Producción sobre la edad, antes de que cualquier documento diga algo.

**QUÉ SE MIDE.**

| PREGUNTA | POR QUÉ |
|---|---|
| ¿Producción tiene sustrato V2? | Hoy no. Sin sustrato no hay nada que medir ni que afirmar |
| ¿Existe algún dato de edad numérico? | QA conserva uno; Producción no está confirmado |
| ¿Se registra la atestación y su versión? | Es lo que `D-01 = A` describe |

**QUÉ DESBLOQUEA.** El bloque `BLOCKED_PENDING_PRODUCTION_MEASUREMENT` del contract `R2` §4.1. Hasta entonces, la política **no puede afirmar «no guardamos tu edad»**.

**POR QUÉ ES UN REQUISITO Y NO UNA NOTA.** Porque la frase es un hecho verificable sobre el sistema, y hoy nadie lo ha verificado. Un documento que lo afirme sin medición es una afirmación sin respaldo, no una política.

**NATURALEZA.** **No es SQL de mutación.** Es una medición de sólo lectura en Producción, con autorización explícita del owner. Hasta entonces: **no se ejecuta nada.**

---

### `R-22` — Ninguna promesa de borrado sin certificación

**QUÉ FALTA.** Un guard que impida que un texto legal prometa un borrado que no está certificado.

**LA REGLA.**

> Ningún documento del paquete afirma que un dato **se elimina** salvo que el mecanismo que lo elimina esté **certificado y medido** en QA sobre un objeto real. La frase se escribe **después** de la certificación, nunca antes.

**DE DÓNDE NACE.** `T-7`: los objetos de Storage sobreviven al borrado de la cuenta. Es el único punto del paquete donde el producto prometería algo que **comprobadamente no ocurre**.

**DÓNDE SE APLICA.**

| DOCUMENTO | FRASE AFECTADA | ESTADO |
|---|---|---|
| `B2` §3 `C-03` | «Con la baja, incluida la eliminación del archivo de imagen» | **NO CERTIFICADO** |
| `B2` §7.4 | «tu foto original y su versión difuminada» desaparecen | **NO CERTIFICADO** |
| `B1` §15.5 | «tu foto y sus versiones derivadas» se eliminan | **NO CERTIFICADO** |
| `B2` §12.3 / contract §9.2 | eliminación de datos de un menor confirmado | **NO CERTIFICADO** |

**CÓMO SE LEVANTA EL GUARD.** Certificación en QA con: una cuenta de prueba con foto real, ejecución de la baja, y **medición de que el objeto ya no existe** — no que la fila desapareció. La fila ya desaparecía antes; lo que no ocurría era el borrado del archivo.

**CONSECUENCIA DE NO LEVANTARLO.** Los dos documentos principales siguen sin publicarse, por mucho que todo lo demás esté terminado. **No es un bloqueo administrativo: es que la frase sería falsa.**

---

## §4. Matriz requisito → documento

| REQUISITO | `B1` | `B2` | `B3` | `B4` |
|---|---|---|---|---|
| `R-01` | **BLOQUEA** §2.5 | **BLOQUEA** | **BLOQUEA** §13 | — |
| `R-02` | **BLOQUEA** §14.2 | **BLOQUEA** §13.2 | **BLOQUEA** §13.1 | — |
| `R-03` | — | **BLOQUEA** `C-12` | — | — |
| `R-04` | — | — | **BLOQUEA** §13 | — |
| `R-05` | **BLOQUEA** §14 | **BLOQUEA** §13 | **BLOQUEA** §13 | — |
| `R-06` | **BLOQUEA** §14.5 | **BLOQUEA** §13.5 | **BLOQUEA** | — |
| `R-07` | **BLOQUEA** §15 | **BLOQUEA** §7 | — | — |
| `R-08` | **BLOQUEA** §15.4 | **BLOQUEA** §7.5 | — | — |
| `R-09` | **BLOQUEA** §15.5 | **BLOQUEA** `C-03` | — | — |
| `R-10` | **BLOQUEA** §4 | **BLOQUEA** §3 | **BLOQUEA** §4.4 | **BLOQUEA** §5 |
| `R-11` | — | **BLOQUEA** §6.5 | — | — |
| `R-12` | — | **BLOQUEA** `C-10` | — | — |
| `R-13` | BLOQUEA §12.5 | — | BLOQUEA §11.5 | BLOQUEA §8 |
| `R-14` | **BLOQUEA** §18 | **BLOQUEA** §14 | **BLOQUEA** §14 | — |
| `R-17` | — | **BLOQUEA** §12.3 | **BLOQUEA** §3.5 | — |
| `R-18` | — | **BLOQUEA** §12.3 | — | — |
| `R-19` | — | — | **BLOQUEA** §14 (ruta) | — |
| `R-20` | — | **BLOQUEA** §6 | — | — |
| `R-21` | — | **BLOQUEA** `C-01` | — | — |
| `R-22` | **BLOQUEA** §15.5 | **BLOQUEA** `C-03` | — | — |

**`B1` y `B2` siguen sin poder publicarse.** Los requisitos nuevos no cambian esa conclusión: la profundizan.

---

## §5. Secuencia de implementación actualizada

| ORDEN | REQUISITO | QUÉ DESBLOQUEA |
|---|---|---|
| 1 | `R-05` + `R-06` | Sin versiones vigentes y rechazo de versión obsoleta, todo lo demás registra aceptaciones sin significado |
| 2 | `R-01` + `R-02` + `R-04` | El núcleo: recibo por documento, cinco campos, clave `norms` |
| 3 | `R-16` | Resolver la duplicidad de la casilla alta **antes** de tocar `auth.signUp` |
| 4 | `R-07` + `R-08` | La baja existe, con precedencia de conservación |
| 5 | `R-09` + `R-10` + **`R-22`** | **El borrado real.** Es el más difícil y el más visible si falla. `R-22` es su guard |
| 6 | `R-20` + `R-11` + `R-12` | Clases primero, después la purga. Los números esperan revisión jurídica |
| 7 | `R-17` + `R-18` | Menores: **sólo** después de que `R-09` esté certificado, porque promete eliminación |
| 8 | `R-03` | Consulta de aceptaciones (decisión ya tomada) |
| 9 | `R-21` | Medición de Producción: desbloquea la redacción de `C-01` |
| 10 | `R-13` | Cierra la taxonomía con el gate de soporte |
| 11 | `R-19` | Frontend, Agent 1, su propio paso |
| 12 | `R-14` | Canal operativo: ausencia bloqueante, no técnico |

**ORDEN QUE NO SE INVERSIONA.** `R-17`/`R-18` **no** pueden ir antes de `R-09`. Prometerían un borrado inmediato de datos de un menor sobre un sustrato que no borra.

---

## §6. Lo que este handoff **no** hace

| NO HACE | POR QUÉ |
|---|---|
| No propone esquema de tablas | Diseño de Agent 2 |
| No contiene SQL | Modo de este gate |
| No ejecuta nada | `NO SQL. NO backend mutation. NO Production. NO deploy.` |
| No cambia `capabilities.json` | Propiedad de ingeniería; `accountDeletion` necesita su propio gate |
| No toca el frontend, ni siquiera `R-19` | Agent 1, con su propio paso |
| No fija plazos numéricos | `D-07 = B` decidió clases y aplazó los números |
| No decide la casilla de alta | `R-16` se reporta con recomendación |
| No mide Producción | `R-21` es un requisito; su ejecución necesita autorización explícita del owner |
| No activa OPIN ni Esencias | Ocultas al lanzar |

---

## §7. Recuento

```
TENSIONES_MEDIDAS                    = 8
REQUISITOS                           = 22   (R-01 … R-16 de R1 + R-17 … R-22)
  · desbloqueados por decisión       = 3    (R-03, R-08, y R-11 parcialmente)
  · bloqueados por dato del owner    = 1    (R-14)
  · bloqueados por implementación    = 18
CLASES_DE_RETENCION                  = 7
CATEGORIAS_SIN_CLASE_POR_INEXISTENCIA = 2
PLAZOS_NUMERICOS_NUEVOS              = 0
PROMESAS_DE_BORRADO_NO_CERTIFICADAS  = 4    (R-22)

SQL_EJECUTADO · BACKEND_MUTADO · PRODUCTION_TOCADO · DEPLOY · FRONTEND_TOCADO = 0
DOCUMENTOS_PUBLICADOS = 0
```

---

## Veredicto

`V2_LEGAL_BACKEND_HANDOFF_R2_READY_FOR_AGENT_2`

Veintidós requisitos. Las siete decisiones del owner desbloquearon tres y **no** desbloquearon los demás: el resto espera implementación, no política. Tres requisitos nuevos merecen atención desproporcionada a su tamaño: `R-09` (el borrado que no borra), `R-18` (la eliminación de un menor, que no puede ser más rápida que el mecanismo que la ejecuta) y `R-22` (el guard que impide escribir una promesa antes de cumplirla).

**STOP. NO SQL. NO Production. NO deploy.**


---

**FIN DEL PAQUETE CONSOLIDADO R2** — 8 documentos. `OWNER_DECISIONS_PENDING = 0` · `OWNER_DATA_PENDING = 3` · `LEGAL_TEXT_PUBLISHED = NO` · `SQL_EXECUTED = NO` · `PRODUCTION_CHANGED = NO` · `DEPLOY = NO`.

**STOP.**
