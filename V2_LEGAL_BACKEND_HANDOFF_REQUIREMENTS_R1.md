# V2_LEGAL_BACKEND_HANDOFF_REQUIREMENTS_R1

**Gate:** `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCTO / LEGAL UX / POLICY CONTRACT
**Modo:** `DESIGN / PRODUCT CONTRACT ONLY`
**Fecha:** 2026-10-29
**Destinatario:** AGENTE 2 MORADO — SUPABASE / BACKEND / SQL / SECURITY / QA

```
ESTO NO ES SQL. NO HAY NINGÚN ARTEFACTO EJECUTABLE EN ESTE DOCUMENTO.
CERO MUTACIÓN DE BACKEND · CERO PRODUCTION · CERO DEPLOY
CONTRATO DE REFERENCIA: 2.0.0-design.2 · r7-design2-20261022.1
```

---

## §0. Qué es esto

La lista de lo que el backend tiene que poder hacer para que los documentos legales puedan decir la verdad. **No es una propuesta de esquema ni de SQL**: son requisitos, con la tensión medida que cada uno resuelve.

Cada requisito lleva: **qué falta**, **qué tensión del contrato lo impide hoy**, **qué documento depende de él** y **qué ocurre si no se implementa**. Un requisito sin consecuencia no es un requisito, es un deseo.

**Regla que gobierna todos:** ningún texto legal se publica prometiendo una capacidad que no exista y no esté medida. Escribir primero y construir después es cómo se producen las políticas falsas.

---

## §1. Las ocho tensiones medidas

Lo que hay hoy en el frontend canónico, verificado en código.

| # | TENSIÓN | EVIDENCIA | DOCUMENTO AFECTADO |
|---|---|---|---|
| `T-1` | La casilla de alta acepta los términos pero no envía nada | `AuthForms.tsx:193-197` marca `adult`; `ports.ts:19` `auth.signUp` recibe sólo `{email, password, displayName}` | `B1` · `B2` |
| `T-2` | La aceptación de normas está deliberadamente desconectada | `incorporacion/index.tsx:27` `const NORMS_RECORDABLE = false;` con la checkbox `disabled` y un aviso de que «quedará registrada cuando el servicio esté habilitado» | `B3` |
| `T-3` | Un solo paso registra dos documentos | `onboarding.acceptPolicyAge` recibe `policyVersion` + `ageRuleVersion`; `presentation-rules.ts:8` exige que **`age` y `policy`** estén satisfechos. No hay clave `norms` y el código lo deja escrito: *«no invented combined key»* | `B1` · `B2` · `B3` |
| `T-4` | El servidor no compara la versión con la vigente | `acceptPolicyAge` guarda lo que llega; no hay rechazo de versión obsoleta | `B1` §14 · `B2` §13 |
| `T-5` | El servidor confía en un booleano del cliente | `ageAttestation: boolean` viaja desde el cliente; `accepted_at` se genera en servidor pero condicionado a ese booleano | `B1` §2 |
| `T-6` | La baja self-service no existe en el contrato | `capabilities.json`: `accountDeletion` → `NOT_NEEDED_V2`, `available: false`, `"No implementation promised"`; `ports.ts` no tiene `accountDeletion` ni `profile.delete` ni exportación | `B1` §15 · `B2` §7 |
| `T-7` | El borrado no borra la imagen | Recon vivo: los objetos de almacenamiento **sobreviven** a la eliminación de la cuenta; no hay trigger ni procedimiento | `B2` §3 `C-03` |
| `T-8` | Los documentos legales son placeholders | `routes/legal/$slug.tsx` sirve «Texto vigente en preparación» para los cuatro slugs; el paso de normas enlaza ahí | `B1` · `B2` · `B3` · `B4` |

---

## §2. Requisitos

### `R-01` — Registro de aceptación por documento

**QUÉ FALTA.** Una operación que registre la aceptación de **un** documento, con su tipo y su versión, y devuelva el estado de incorporación resultante.

**QUÉ IMPIDE HOY.** `T-1` y `T-3`: `auth.signUp` no transporta aceptación alguna; `acceptPolicyAge` registra dos cosas a la vez en una sola llamada y no admite un tercer documento.

**FORMA MÍNIMA REQUERIDA.** La operación debe aceptar `documentType ∈ {TERMS, PRIVACY, NORMS, AGE_POLICY}` y `documentVersion`, y debe devolver `OnboardingState`. Si el equipo prefiere tres operaciones separadas en lugar de una con tipo, es aceptable: lo que **no** es aceptable es que un documento no tenga su propio recibo distinguible.

**DEPENDE DE ELLO.** Todo el flujo de `B6`. Sin esto, la frase «acepto los términos» del §2.5 de `B1` es falsa.

**SI NO SE IMPLEMENTA.** Los términos no pueden publicarse con un mecanismo de aceptación válido; la única salida sería publicarlos sin aceptación registrada, que es peor que no publicarlos.

**NATURALEZA.** Cambio de contrato. Los contratos son de ingeniería: **lo decide y lo implementa Agent 2**, no este gate.

---

### `R-02` — Campos del recibo

**QUÉ FALTA.** Persistir, por cada aceptación:

| CAMPO | REGLA |
|---|---|
| `user_id` | De la sesión, **nunca** del cuerpo de la petición |
| `document_type` | Enumerado, uno por documento |
| `document_version` | La versión mostrada **y** la vigente; si difieren, se rechaza (§`R-06`) |
| `accepted_at` | Generado en servidor, UTC. No opcional, no sustituible por una marca del cliente |
| `acceptance_source` | `ONBOARDING_AGE_STEP` · `ONBOARDING_TERMS_STEP` · `ONBOARDING_PRIVACY_STEP` · `ONBOARDING_NORMS_STEP` · `REACCEPTANCE` · `SIGNUP_FORM` |

**QUÉ IMPIDE HOY.** `T-5`: el instante existe, pero el hecho que lo dispara es un booleano del cliente.

**DEPENDE DE ELLO.** `B1` §14.2 · `B2` §13.2 · `B3` §13.1 · `B2` `C-12`.

**NOTA.** `SIGNUP_FORM` sólo tiene sentido si el alta transporta versión. Hoy no la transporta; si `R-01` se resuelve sólo en incorporación, ese valor no se usa y la casilla de alta debe dejar de presentarse como aceptación (**ver `R-16`**).

---

### `R-03` — Consulta de aceptaciones propias

**QUÉ FALTA.** Una lectura que devuelva al usuario qué documentos aceptó, en qué versión y cuándo.

**QUÉ IMPIDE HOY.** No existe ninguna operación de lectura sobre aceptaciones. El contrato no tiene el concepto.

**DEPENDE DE ELLO.** `D-LEG-03`. Si el owner elige `B` (no visible), **este requisito se reduce** a que la constancia exista en backend; la lectura no se implementa.

**SI NO SE IMPLEMENTA Y SE ELIGE `A`/`C`.** La política no puede decir que el usuario puede comprobar qué aceptó.

---

### `R-04` — Clave de requisito `norms` y regla de presentación

**QUÉ FALTA.** Que `OnboardingState.requirements` pueda incluir una clave `norms` con su `requiredVersion`, y que la regla de presentación la trate como condición bloqueante.

**QUÉ IMPIDE HOY.** `T-3`. `presentation-rules.ts:8` documenta literalmente que los requisitos son **`age` AND `policy`**; el código busca sólo esas dos claves.

**LO QUE SÍ AYUDA.** `OnboardingState.requirements` es `Array<{key, satisfied, requiredVersion}>` — **genérico**. El modelo **no** necesita cambiar de forma: la clave nueva cabe en la estructura existente. Lo que cambia es la **regla** (`presentation-rules.ts`) y, sobre todo, la **operación** (`R-01`).

**DEPENDE DE ELLO.** `B3` §13.1 y el paso `COMMUNITY_NORMS_ACCEPTANCE` del flujo.

**SI NO SE IMPLEMENTA.** Las normas se siguen aceptando sin registro, y `NORMS_RECORDABLE` sigue en `false` — que es honesto, pero deja `B3` sin mecanismo de aceptación.

---

### `R-05` — Versiones vigentes consultables

**QUÉ FALTA.** Que el servidor exponga, para `terms`, `privacy`, `norms` y `age`, cuál es la versión vigente.

**QUÉ IMPIDE HOY.** Sólo existen `policyVersion` y `ageRuleVersion`, y viajan como versiones **requeridas** dentro de `requirements`, no como un registro de versiones.

**DEPENDE DE ELLO.** `B6`: el paso debe mostrar la versión que la persona acepta. Hoy el enlace muestra `policyVersion` pero el payload lleva también `ageRuleVersion`, que no aparece en pantalla.

**REGLA QUE NO SE PUEDE ROMPER.** La versión **mostrada** y la versión **enviada** tienen que ser la misma. Si el servidor cambia la vigente entre pintar y aceptar, la aceptación se rechaza y se repinta; no se acepta a ciegas una versión que no se leyó.

---

### `R-06` — Rechazo de versión no vigente

**QUÉ FALTA.** Validación en servidor: si la versión enviada no es la vigente, la operación falla con un error explícito y no registra nada.

**QUÉ IMPIDE HOY.** `T-4`: hoy se guarda lo que llegue.

**DEPENDE DE ELLO.** `B1` §14.5 · `B2` §13.5 · la frase del contrato §9.5 («la aceptación corresponde a la versión vigente») — **hoy sería falsa**.

**CARÁCTER.** Es el requisito de *integridad* del sistema de aceptación. Sin él, todo lo demás son apariencias.

---

### `R-07` — Baja de cuenta en el contrato

**QUÉ FALTA.** Cuatro operaciones, ya definidas por `D-ACCDEL-01 = A` y `D-ACCDEL-02 = 7 DÍAS`:

| OPERACIÓN | QUÉ HACE |
|---|---|
| `accountDeletion.getStatus` | Devuelve el estado y, si procede, `scheduledFor` **calculado en servidor** |
| `accountDeletion.request` | Marca la cuenta y programa la eliminación |
| `accountDeletion.cancel` | Devuelve la cuenta a `active`, idempotente |
| `accountDeletion.execute` | **Sólo servidor.** Ejecuta la eliminación |

**QUÉ IMPIDE HOY.** `T-6`: `accountDeletion` es `NOT_NEEDED_V2` en `capabilities.json` con `available: false`. La entrada del manifiesto dice literalmente: *«No implementation promised; any future addition needs its own scope»*.

**DEPENDE DE ELLO.** `B1` §15 completo y `B2` §7 completo. **Todos los apartados de baja, en los dos documentos.**

**IMPORTANTE.** El owner ya decidió; lo que falta es **cambiar el manifiesto y el contrato**, que es trabajo de ingeniería y no una activación. El frontend está y debe seguir **fail-closed** hasta que la operación esté certificada: hoy `/cuenta/eliminar` no existe y la fila de `/perfil` dice «Pendiente». **Eso es correcto y no se toca desde aquí.**

**PLAZO.** `scheduledFor = requestedAt + 7 × 24 h`, calculado **siempre** en servidor. El cliente pinta la fecha, nunca la suma.

---

### `R-08` — Precedencia de la conservación obligatoria en la ejecución

**QUÉ FALTA.** Que `accountDeletion.execute` **no** elimine lo que está bajo conservación obligatoria, y que la respuesta lo comunique.

**QUÉ IMPIDE HOY.** No hay ejecución, así que no hay precedencia que aplicar.

**DEPENDE DE ELLO.** `B1` §15.4 y §15.8 · `B2` §7.5.

**REGLA.** La conservación obligatoria **prevalece** sobre la baja. La operación omite lo conservado, no aborta la baja entera, y deja constancia de qué se omitió y por qué.

---

### `R-09` — Borrado del objeto de almacenamiento al ejecutar la baja

**QUÉ FALTA.** Que `accountDeletion.execute` elimine **los objetos de almacenamiento** de la foto original y de su derivado, además de las filas.

**QUÉ IMPIDE HOY.** `T-7`, medido en vivo: **los objetos sobreviven a la eliminación de la cuenta.** No hay trigger, no hay procedimiento, no hay nada.

**DEPENDE DE ELLO.** `B2` §3 `C-03` y `C-04`, y la frase del §7.4 («tu foto original y su versión difuminada» desaparecen). **Sin `R-09`, esa frase es falsa.**

**ESTE ES EL REQUISITO MÁS DURO DEL PAQUETE.** Es el único donde el producto prometería algo que hoy, comprobadamente, no ocurre: una imagen que sobrevive a una cuenta borrada. Y no es un detalle cosmético: es una imagen de una persona real que esa persona cree eliminada.

**NO SE PUEDE ESCRIBIR EL TEXTO ANTES.** Ni «eliminamos tu foto», ni «tu imagen se borra con la cuenta», ni equivalente, hasta que exista y esté **medido** en el entorno de QA con un objeto real.

---

### `R-10` — Ciclo de vida de la foto y sus derivados

**QUÉ FALTA.** Que cambiar de foto elimine la anterior y su derivado, y que la entrega firmada deje rastro de concesión vigente.

**QUÉ IMPIDE HOY.** La foto está certificada en QA (53/53) para el camino de **lectura**: original privado, entrega firmada, autorización por espectador. **El camino de sustitución y eliminación no está certificado.**

**DEPENDE DE ELLO.** `B1` §4 · `B2` §3 `C-03`/`C-04` · `C-05`.

**NOTA.** No se pide nada nuevo sobre el modelo de revelado, que está cerrado. Lo que se pide es que **lo que se borra, se borre de verdad**, en los dos casos: cambio de foto y baja de cuenta.

---

### `R-11` — Purga por plazo de conservación

**QUÉ FALTA.** Un mecanismo que suprima datos al vencer su plazo, por clase: medidas y reclamaciones a 24 meses, consultas de contexto a 12 meses, y las clases que fije `D-07`.

**QUÉ IMPIDE HOY.** `NO_AUTOMATED_RETENTION_POLICY_CONFIRMED`: no hay purga programada de ninguna clase. Los 24/12 meses están aprobados como **política**, no como **comportamiento**.

**DEPENDE DE ELLO.** `B2` §6 `6.5`. Mientras no exista, **ninguna frase del tipo «eliminamos a los X meses» puede publicarse.**

**MATIZ QUE IMPORTA.** Este requisito es el que separa una política de una declaración de intenciones. Publicar plazos sin purga es peor que no publicarlos: crea una expectativa y la incumple de forma sistemática.

**BLOQUEADO PARCIALMENTE.** Las clases distintas de moderación dependen de `D-07`, que está `PENDING`. Se puede implementar el mecanismo sin decidir todos los plazos; lo que no se puede es publicar la tabla completa.

---

### `R-12` — Retención del texto libre de las denuncias

**QUÉ FALTA.** Decidir si el campo de detalle de una denuncia hereda el plazo del caso (24 meses) o tiene uno propio, y garantizar que **nunca** se muestra la identidad del denunciante a la persona denunciada.

**QUÉ IMPIDE HOY.** El contrato guarda `details` como texto libre y el caso **no guarda `reporter_id`** (decisión del paquete de moderación para no exponer al denunciante). Eso protege la identidad pero **complica la respuesta a un derecho de acceso del propio denunciante**.

**DEPENDE DE ELLO.** `B2` `C-10` y el apartado de datos sensibles aportados de forma espontánea.

**TENSIÓN ABIERTA.** Sin `reporter_id` no hay forma de responder «¿qué denuncié yo?» más allá de la consulta de estado existente. Es correcto desde la privacidad y restrictivo desde el acceso. **Se reporta; no se resuelve aquí.**

---

### `R-13` — Avisos de moderación y acuse de aceptación

**QUÉ FALTA.** Que las medidas de moderación sigan emitiendo su aviso conforme a la taxonomía de 21 eventos, y que la aceptación de un documento **no** genere un aviso (no es un evento de producto).

**QUÉ IMPIDE HOY.** `NOTIFICATION_TAXONOMY_21_READY = NO`: QA tiene 15/21; el paquete de moderación añade 3 → 18/21; los 3 restantes pertenecen a soporte, otro gate.

**DEPENDE DE ELLO.** `B1` §12.5 · `B3` §11.5 («se te comunica el resultado»).

**REGLA QUE NO SE ROMPE.** Una acción, un aviso. No se duplica el aviso de una medida por reclamación o por aceptación.

---

### `R-14` — Canal de contacto operativo

**QUÉ FALTA.** Un buzón real, verificado y operativo, atendido por una persona.

**QUÉ IMPIDE HOY.** `OI-03` está bloqueado por `D-SUP-02`: no se publica un correo hasta verificar el buzón.

**DEPENDE DE ELLO.** `B1` §3.1 y §18 · `B2` §8.2 y §14 · `LR-08`.

**CONSECUENCIA.** Sin canal, **el derecho de acceso no es ejercitable** aunque esté escrito. La política puede describir el derecho; no puede ofrecer un procedimiento que no lleva a ninguna parte.

**NATURALEZA.** No es un requisito de backend: es una decisión operativa del owner. Se incluye aquí porque **bloquea la publicación igual que cualquier requisito técnico**.

---

### `R-15` — Componentes que no deben describirse

**QUÉ FALTA.** Nada que construir. Lo que falta es **no** construirlos ni documentarlos como activos.

| COMPONENTE | ESTADO REAL | QUÉ HACE EL BACKEND |
|---|---|---|
| Avisos al navegador (`push.*`) | `NOT_IMPLEMENTED_YET`, sin VAPID | Nada. `B2` `C-14` dice que no está implementado |
| Asistente | Endpoint implementado, **apagado** (fail-closed) | Nada. `B2` `C-19` dice que está apagado |
| Indicador de disponibilidad | Panel oculto al lanzar | Nada. `B2` `C-15` dice que no se recoge |
| Esencias | No existe | Nada. `B2` `C-18` no la describe |
| «Intenciones» / «Momentos» | No existe en el contrato | Nada. `B2` `C-22` declara que no existe |
| Exportación de datos | No existe operación | **Éste sí es un hueco**, no una exclusión: `B2` §8.4 no puede prometer descarga |

**REGLA.** Un componente apagado se describe como apagado. No se omite — omitirlo deja al usuario sin saber que existe — y no se describe como activo.

---

### `R-16` — La casilla de alta deja de ser una aceptación

**QUÉ FALTA.** Alinear `/crear-cuenta` con el modelo de aceptación.

**QUÉ IMPIDE HOY.** `T-1`: la casilla dice que aceptas los términos y la privacidad y **enlaza a dos placeholders**, mientras el backend no recibe nada.

**DOS SALIDAS POSIBLES:**

| SALIDA | QUÉ IMPLICA |
|---|---|
| **A.** La casilla se mantiene y el alta transporta `termsVersion` + `privacyVersion` | Exige que `auth.signUp` crezca. Duplica el registro: alta e incorporación. Exige decidir cuál manda si discrepan |
| **B.** La casilla se queda sólo como confirmación de 18+ y **no** dice que aceptas los términos | La aceptación ocurre entera en incorporación. Coherente con el flujo de `B6`, que ya contempla `TERMS_ACCEPTANCE` y `PRIVACY_ACCEPTANCE` como pasos propios |

**RECOMENDACIÓN:** **B**, porque el flujo de `B6` ya tiene los pasos y tener la aceptación en dos sitios crea dos fuentes de verdad.

**DECISIÓN.** Es de **ingeniería/producto**, no la toma este gate. Se reporta con la recomendación y no se implementa.

---

## §3. Matriz requisito → documento

Qué no se puede publicar si falta cada requisito.

| REQUISITO | `B1` | `B2` | `B3` | `B4` |
|---|---|---|---|---|
| `R-01` | **BLOQUEA** §2.5 | **BLOQUEA** | **BLOQUEA** §13 | — |
| `R-02` | **BLOQUEA** §14.2 | **BLOQUEA** §13.2 | **BLOQUEA** §13.1 | — |
| `R-03` | — | — | — | — (sólo si `D-LEG-03 = A/C`) |
| `R-04` | — | — | **BLOQUEA** §13 | — |
| `R-05` | **BLOQUEA** §14 | **BLOQUEA** §13 | **BLOQUEA** §13 | — |
| `R-06` | **BLOQUEA** §14.5 | **BLOQUEA** §13.5 | **BLOQUEA** | — |
| `R-07` | **BLOQUEA** §15 | **BLOQUEA** §7 | — | — |
| `R-08` | **BLOQUEA** §15.4 | **BLOQUEA** §7.5 | — | — |
| `R-09` | **BLOQUEA** §4.3 | **BLOQUEA** `C-03` | — | — |
| `R-10` | **BLOQUEA** §4 | **BLOQUEA** §3 | **BLOQUEA** §4.4 | **BLOQUEA** §5 |
| `R-11` | — | **BLOQUEA** §6.5 | — | — |
| `R-12` | — | **BLOQUEA** `C-10` | — | — |
| `R-13` | BLOQUEA §12.5 | — | BLOQUEA §11.5 | BLOQUEA §8 |
| `R-14` | **BLOQUEA** §18 | **BLOQUEA** §14 | — | — |
| `R-15` | — | parcial | — | — |
| `R-16` | BLOQUEA §2.5 | BLOQUEA | — | — |

**Lectura de la matriz: `B1` y `B2` no se pueden publicar hoy bajo ninguna combinación.** `B3` depende de `R-01`, `R-04`, `R-05`, `R-06` y de `D-02`. `B4` depende de `R-10` y de moderación.

---

## §4. Orden de implementación sugerido

No es una instrucción: es la secuencia en la que cada paso desbloquea el siguiente.

| ORDEN | REQUISITO | POR QUÉ EN ESTE ORDEN |
|---|---|---|
| 1 | `R-05` + `R-06` | Sin versiones vigentes y sin rechazo de versión obsoleta, todo lo demás registra aceptaciones que no significan nada |
| 2 | `R-01` + `R-02` + `R-04` | El registro por documento, con sus cinco campos, y la clave `norms`. Es el núcleo |
| 3 | `R-16` | Resolver la duplicidad de la casilla de alta **antes** de tocar `auth.signUp` |
| 4 | `R-07` + `R-08` | La baja existe en el contrato, con precedencia de la conservación |
| 5 | `R-09` + `R-10` | **El borrado real.** Es el más difícil y el más visible si falla |
| 6 | `R-11` + `R-12` | La purga por plazo, condicionada a `D-07` |
| 7 | `R-03` | La consulta, condicionada a `D-LEG-03` |
| 8 | `R-13` | Cierra la taxonomía con el gate de soporte |
| 9 | `R-14` | Canal operativo: ausencia bloqueante, no requisito técnico |

---

## §5. Lo que este handoff **no** hace

| NO HACE | POR QUÉ |
|---|---|
| No propone esquema de tablas | El diseño es de Agent 2 |
| No contiene SQL | Modo de este gate |
| No ejecuta nada | `NO SQL. NO backend mutation. NO Production. NO deploy.` |
| No cambia `capabilities.json` | Es propiedad de ingeniería; el cambio de `accountDeletion` necesita su propio gate |
| No toca el frontend | El frontend sigue fail-closed y **es correcto que lo haga** |
| No decide plazos | `D-07` está `PENDING` |
| No decide la casilla de alta | `R-16` se reporta con recomendación, no se implementa |
| No activa OPIN ni Esencias | Ocultas al lanzar |

---

## §6. Recuento

```
TENSIONES_MEDIDAS          = 8
REQUISITOS                 = 16   (R-01 … R-16)
  · BLOQUEAN B1            = 11
  · BLOQUEAN B2            = 12
  · BLOQUEAN B3            = 6
  · BLOQUEAN B4            = 2
REQUISITOS_CON_DECISIÓN_PENDIENTE = 4  (R-03, R-08, R-11, R-12 → D-07 / D-LEG-03)
REQUISITOS_IMPLEMENTABLES_HOY (sólo backend, sin decisión nueva) = 7
  (R-04, R-05, R-06, R-09, R-10, R-13, R-15)
OBJETOS_DE_ALMACENAMIENTO_QUE_SOBREVIVEN_AL_BORRADO = sí, hoy (R-09)

SQL_EJECUTADO        = 0
BACKEND_MUTADO       = 0
PRODUCTION_TOCADO    = 0
DEPLOY               = 0
FRONTEND_TOCADO      = 0
DOCUMENTOS_PUBLICADOS = 0
```

---

## Veredicto

`V2_LEGAL_BACKEND_HANDOFF_READY_FOR_AGENT_2`

Dieciséis requisitos derivados de ocho tensiones medidas en el código. Siete son implementables sin ninguna decisión nueva; cuatro esperan una decisión del owner; uno —el borrado real de la imagen al dar de baja la cuenta— es un defecto comprobado del sustrato actual, no una funcionalidad ausente: hoy el producto **no puede** decir la verdad sobre lo que borra porque no la borra.

**STOP. NO SQL. NO Production. NO deploy.**
