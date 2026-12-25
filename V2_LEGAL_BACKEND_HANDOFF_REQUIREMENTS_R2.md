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
