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
