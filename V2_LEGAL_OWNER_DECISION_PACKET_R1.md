# V2_LEGAL_OWNER_DECISION_PACKET_R1

**Gate:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1` → **`APPLIED` el 2026-10-29**
**Rol:** AGENTE 3 NARANJA — PRODUCTO / LEGAL UX / POLICY CONTRACT
**Modo:** `OWNER_DECISION_PREP` → **`APPLIED`**
**Fecha:** 2026-10-29 · **Rama:** `integrar-cambios` · **HEAD:** `f2d9d7d1`

> **RESUELTO.** Las siete decisiones están tomadas por el owner y registradas abajo: **`OWNER_DECISIONS_PENDING = 0`**. Las recomendaciones del agente se conservan como historia del packet; **en `D-02`, `D-07` y `D-LEG-04` el owner eligió lo recomendado; en las demás también**, salvo matices anotados en cada fila. Detalle de la aplicación en `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md`.
>
> **OCTAVA DECISIÓN, añadida el 2026-10-29 (posterior a este packet).** El owner resolvió **`D-LEG-05 = B`**: confirma un menor `owner` o `admin`, **nunca** quien abrió la revisión; efecto = cierre + borrado de datos personales, sin ventana; `legal_hold` prevalece sólo donde sea estrictamente necesario. Se registra en `V2_LEGAL_OWNER_DECISIONS_APPLIED_R1.md` §A.8 y en `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md`. **Este packet no se reescribe**: sus siete filas y sus recuentos describen lo que se decidió en su fecha.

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
