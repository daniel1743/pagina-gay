# V2 · CHECKLIST DE PREPARACIÓN DEL OWNER (R1)

**Gate:** `V2_OWNER_PRELAUNCH_SETUP_CHECKLIST_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCT GOVERNANCE / OWNER SETUP
**Modo:** `READ_ONLY / DOCUMENTATION ONLY` · **Fecha:** 2026-10-29 · HEAD `f2d9d7d1`

```
NO SQL ejecutado. NO backend. NO Production. NO deploy. NO git add / commit / push.
NO se modifica `v2-integration/approved`, ni contratos, ni textos legales.
NO se inventa ningún dato del owner. NO se pide RUT. NO se pide domicilio particular.
NO se toma ninguna decisión jurídica.
```

> ## ⚠️ ENMENDADO — `V2_OWNER_PRELAUNCH_SETUP_CHECKLIST_SUPERVISORY_AMENDMENT_R1`
>
> **La lectura operativa de este documento está corregida** por
> `V2_OWNER_PRELAUNCH_SETUP_CHECKLIST_SUPERVISORY_AMENDMENT_R1.md`.
>
> `OWNER_CAN_COMPLETE_NOW = 5` **no autoriza ninguna ejecución técnica**. Se
> sustituye por tres bolsas: **3** administrativas preparables ahora · **2**
> acciones técnicas que esperan autorización explícita en un gate concreto
> (`OS-05` `createUser` en QA · `OS-06` SQL) · **1** esperando al abogado (`OS-02`).
>
> Donde este documento diga «ejecutable ahora» sobre `OS-05` u `OS-06`, **vale la
> enmienda, no este texto**:
> `TECHNICAL_EXECUTIONS_AUTHORIZED_NOW = 0` · `SQL_EXECUTION_AUTHORIZED_NOW = NO`
> · `QA_CREATEUSER_AUTHORIZED_NOW = NO`.

**Qué es.** Todo lo que depende de **Daniel** y de nadie más, en una lista
ordenada por «qué puede hacer hoy».

**Qué no es.** No es una lista de decisiones: `NEW_OWNER_DECISIONS_REQUIRED = 0`.
Son **actos** — crear un buzón, abrir una consola, autorizar un usuario, pegar un
script. Nada de esto requiere que Daniel decida nada de producto.

---

## §0 · La regla que ordena todo

> **Ningún dato sensible se entrega antes de que el abogado diga que hace falta.**

Concretamente, y sin excepciones en este gate:

```
NO se pide RUT.
NO se pide domicilio particular.
NO se pide teléfono.
NO se pide DPO.
NO se elige el canal de privacidad por el owner.
```

`SENSITIVE_DATA_REQUESTED = 0`. Lo único que se pide hoy son **actos sin datos
personales**: buzones, consolas, autorizaciones y verificaciones.

---

## §1 · INVENTARIO — los 6 elementos

Seis, ni uno más. Cada uno con su fuente, su porqué y sus dos dependencias.

**Delta respecto al paquete jurídico, declarado y no silencioso:** allí eran **4**
(`OS-01..OS-04`). Aquí son **6** porque el registro de riesgos (`R1` §4, línea 375)
ya atribuía al owner dos acciones más que el paquete legal no recogía por no ser
jurídicas: **la autorización de `createUser` en QA** (`R-01`, `R-04B`) y **la
ejecución manual del SQL** (`R-13`, `R-15`). No se inventa ningún ítem: se
recuperan dos que ya estaban medidos y se les da el mismo formato.

```
4 (paquete jurídico) + 2 (R-01/R-04B y R-13/R-15) = 6
```

### `OS-01` · Buzón de privacidad

```
SOURCE_QUESTION         Q-12 (canal) · LR-08 · D-SUP-02
WHAT_IS_MISSING         un buzón verificado y atendido. NO la decisión de cuál:
                        eso es Q-12
WHY_IT_IS_NEEDED         sin canal no hay derecho ejercitable; B2 §8.2 no se publica
BLOCKS_PUBLIC_SWITCH    YES
COUNSEL_REQUIRED_FIRST  NO para crearlo · YES para publicarlo (forma y plazo)
ENGINEERING_REQUIRED_AFTER NO
```

**Detalle que evita un error:** `D-SUP-02` prohíbe publicar un canal que no exista.
Crear el buzón **no** viola nada; publicarlo antes de que `Q-12` diga la forma sí.

---

### `OS-02` · Identidad publicable del responsable

```
SOURCE_QUESTION         Q-01 · LR-01
WHAT_IS_MISSING         la confirmación de QUÉ parte de la identidad es publicable
                        (nombre, forma, ciudad/país, domicilio, identificación fiscal)
WHY_IT_IS_NEEDED         sin sujeto no hay documento: 8 bloques de B1/B2/B3
BLOCKS_PUBLIC_SWITCH    YES
COUNSEL_REQUIRED_FIRST  YES — es el único elemento que espera al abogado
ENGINEERING_REQUIRED_AFTER NO
```

**Lo ya conocido y que no hace falta volver a decir:** Daniel Falcón · persona
natural / titular del servicio (**provisional**) · Santiago de Chile, Chile ·
sin sociedad constituida.

**Lo que NO se pide:** RUT, domicilio particular, teléfono, DPO. El propio packet
jurídico establece que «no se asume que la identificación fiscal deba ser
pública»: eso es exactamente lo que responde `Q-01`. Entrega condicionada, no
entrega previa.

---

### `OS-03` · Consolas de proveedores (regiones)

```
SOURCE_QUESTION         Q-04 · LR-09 · OI-02
WHAT_IS_MISSING         la región de 6 de 8 proveedores; el repositorio sólo
                        verifica Supabase (us-east-2) y Firebase Functions (us-central1)
WHY_IT_IS_NEEDED         B2 §4.3 no se puede redactar sin saber dónde se tratan los datos
BLOCKS_PUBLIC_SWITCH    YES
COUNSEL_REQUIRED_FIRST  NO — leer una consola no es decidir nada
ENGINEERING_REQUIRED_AFTER NO
```

**Es información de consola, no conocimiento de memoria.** Si Daniel no lo sabe de
cabeza, está bien: se lee en el panel.

---

### `OS-04` · Revocación verificable de las claves de IA

```
SOURCE_QUESTION         R-16 (seguridad) · no es pregunta jurídica
WHAT_IS_MISSING         evidencia de que las 3 claves están revocadas, y la
                        identidad del 4.º candidato `7fc743a2…`
WHY_IT_IS_NEEDED         hoy es atestación del owner, no verificación:
                        `credential_validity_tests_made: 0`
BLOCKS_PUBLIC_SWITCH    YES  (R-16 es P0 y PRODUCTION_BLOCKER)
COUNSEL_REQUIRED_FIRST  NO
ENGINEERING_REQUIRED_AFTER NO
```

**No hay que probar ninguna clave.** El paquete prohíbe usarlas. Basta con mirar el
listado del panel y anotar fecha y nombre de la clave.

---

### `OS-05` · Autorización de identidad de prueba en QA

```
SOURCE_QUESTION         R-01 (QA remoto) · R-04B (moderación) · no es pregunta jurídica
WHAT_IS_MISSING         autorización para crear un usuario de prueba en el proyecto
                        de QA (`lbabocnkvdxjuddbaarn`)
WHY_IT_IS_NEEDED         sin identidad no se ejecuta nada remoto: 0 llamadas hechas
BLOCKS_PUBLIC_SWITCH    YES  (R-01 es P0)
COUNSEL_REQUIRED_FIRST  NO
ENGINEERING_REQUIRED_AFTER NO — el adaptador está escrito
```

---

### `OS-06` · Ejecución manual del SQL preparado

```
SOURCE_QUESTION         R-13 · R-15 · canal único de SQL
WHAT_IS_MISSING         pegar a mano los scripts ya preparados, en QA y en Production
WHY_IT_IS_NEEDED         desde esta máquina no hay canal SQL; el owner es el único camino
BLOCKS_PUBLIC_SWITCH    YES  (R-13 y R-15 son P0/producción)
COUNSEL_REQUIRED_FIRST  NO
ENGINEERING_REQUIRED_AFTER NO — los artefactos están READY y validados en local
```

**`GATED_TECHNICAL_ACTION` · `EXECUTION_AUTHORIZED_NOW = NO`.** El SQL ya está
escrito y validado en local, pero **existir no es estar autorizado** y **validar en
un clúster desechable no autoriza QA ni Production**. Requiere las 8 condiciones de
la enmienda supervisora §3.1.

---

## §2 · MATRIZ DE SWITCH — qué puede hacer hoy

| ITEM | BOLSA | EJECUTABLE HOY | ESPERA A | BLOQUEA SWITCH |
|---|---|---|---|---|
| `OS-01` Buzón — crear | **A** admin | **SÍ** | — | **SÍ** |
| `OS-01` Buzón — publicar | **C** counsel | **NO** | `Q-12` | **SÍ** |
| `OS-02` Identidad | **C** counsel | **NO** | `Q-01` | **SÍ** |
| `OS-03` Consolas (leer) | **A** admin | **SÍ** | — | **SÍ** |
| `OS-04` Revocación (mirar) | **A** admin | **SÍ** | — | **SÍ** |
| `OS-05` `createUser` QA | **B** técnica | **NO** | gate + autorización explícita | **SÍ** |
| `OS-06` SQL manual | **B** técnica | **NO** | gate + 8 condiciones | **SÍ** |

```
OWNER_SETUP_ITEMS_TOTAL              = 6
OWNER_ADMIN_SETUP_CAN_PREPARE_NOW     = 3   (OS-01 crear · OS-03 · OS-04)
GATED_TECHNICAL_ACTIONS               = 2   (OS-05 · OS-06)
COUNSEL_PENDING_ITEMS                 = 1   (OS-02)
PUBLIC_SWITCH_BLOCKING_OWNER_ITEMS    = 6
TECHNICAL_EXECUTIONS_AUTHORIZED_NOW   = 0
```

**Tres son preparación administrativa; dos son ejecución técnica que no está
autorizada por existir; una espera al abogado.** Ver la enmienda supervisora.

---

## §3 · PRIVACY_CONTACT — tres opciones, ninguna elegida

Sólo opciones. No se crea ninguna cuenta, no se inventa ninguna dirección y no se
elige por el owner.

| OPCIÓN | QUÉ ES | VENTAJA | COSTE | RIESGO SI SE ELIGE MAL |
|---|---|---|---|---|
| **`A`** | correo dedicado | verificable, archivable, fácil de publicar | hay que atenderlo con disciplina | si es un correo personal, se publica un dato que no debía serlo |
| **`B`** | formulario web | no expone dirección; deja traza en el producto | es una capacidad más que construir y mantener | un formulario caído es un canal inexistente |
| **`C`** | ambos | cubre a quien no quiere usar el formulario | doble superficie que atender | incoherencia si uno de los dos no responde |

**Lo que hace falta decidir, y no lo decide este gate:** cuál de las tres, y qué
plazo de respuesta se compromete por escrito (`Q-12`).

**Mientras tanto, `OS-01` sigue siendo válido:** crear el buzón no depende de la
opción, sólo publicarlo.

---

## §4 · OWNER_IDENTITY — lo conocido, lo pendiente, lo prohibido

| BLOQUE | CONTENIDO | ESTADO |
|---|---|---|
| **CONOCIDO** | Daniel Falcón · persona natural / titular (**provisional**) · Santiago de Chile, Chile · sin sociedad constituida | `OWNER_DECLARED` |
| **PENDIENTE DE COUNSEL** | ¿hace falta identificación fiscal pública? ¿hace falta domicilio completo público? ¿cuál es la redacción exacta? | `COUNSEL_PENDING` |
| **NO SE PIDE** | RUT · domicilio particular · teléfono · DPO | **prohibido en este gate** |

**La distinción que importa:** el dato es de Daniel; **qué se publica de ese dato
es del abogado**. Por eso `OS-02` es el único que espera.

Y una precisión que evita un malentendido frecuente: **pedir el dato y publicarlo
son actos distintos**. Este gate no pide ninguno de los dos.

---

## §5 · PROVIDER_SETUP — por proveedor

¿Existe alguna acción del owner para completar la divulgación o el contacto de
cada proveedor?

| # | PROVEEDOR | CLASE | QUÉ HARÍA EL OWNER | NOTA |
|---|---|---|---|---|
| 1 | **Supabase** (`uvggszuvxdrdbaaedqyr`) | **`NO_ACTION`** | nada | región ya verificada: `us-east-2` |
| 2 | **Firebase / Google** | **`OWNER_CAN_DO_NOW`** | abrir consola y anotar la región de Firestore, Storage y FCM | Functions ya está en `us-central1` |
| 3 | **Google Analytics 4** (`G-PZQQL7WH39`) | **`WAIT_FOR_COUNSEL`** | nada todavía | la pregunta es de consentimiento (`Q-05`), no de región |
| 4 | **Google Fonts** | **`ENGINEERING_EVIDENCE_REQUIRED`** | nada | retirado de V2; depende de qué build se sirva |
| 5 | **Cloudinary** (`dw9xypbzs`) | **`OWNER_CAN_DO_NOW`** | abrir consola y anotar la región | además tiene un preset **sin firma**: eso es ingeniería, no owner |
| 6 | **DiceBear** | **`WAIT_FOR_COUNSEL`** | nada | API pública, sin cuenta; la pregunta es si el `seed` es dato personal |
| 7 | **Vercel** (`pagina-gay.`) | **`OWNER_CAN_DO_NOW`** | abrir el proyecto y anotar la región de los logs | — |
| 8 | **DeepSeek / OpenAI** (`ai-moderate`) | **`ENGINEERING_EVIDENCE_REQUIRED`** | nada ahora; después, verificar revocación (`OS-04`) | no se sabe si la función está desplegada con claves |

```
OWNER_CAN_DO_NOW            = 3   (Firebase · Cloudinary · Vercel)
WAIT_FOR_COUNSEL            = 2   (GA4 · DiceBear)
ENGINEERING_EVIDENCE_REQUIRED = 2 (Google Fonts · ai-moderate)
NO_ACTION                   = 1   (Supabase)
                             ---
                              8
```

**Ninguna de las tres «ahora» pide un dato personal ni muta configuración.** Son
**lecturas de panel**, bolsa `A`: abrir, leer y anotar. Si alguna exigiera cambiar un
ajuste, dejaría de ser `OWNER_CAN_DO_NOW` y pasaría a `GATED_TECHNICAL_ACTION`.

---

## §6 · OWNER_ACTION_CARD

La tarjeta corta. Si Daniel sólo lee una sección, es esta.

### `DO_NOW_INTERNAL_PREPARATION` — tres cosas, ninguna muta nada

| # | ACCIÓN | CÓMO SE SABE QUE ESTÁ HECHO |
|---|---|---|
| 1 | **Crear el buzón de privacidad para uso interno** (sin publicarlo) | existe una dirección que alguien ya leyó y respondió; **no aparece en ningún texto** |
| 2 | **Abrir 3 consolas y anotar 3 regiones**: Firestore/Storage/FCM · Cloudinary · Vercel | tres líneas escritas: `proveedor → región`, sin cambiar ninguna configuración |
| 3 | **Mirar los paneles de OpenAI, DeepSeek y DashScope**: ¿las 3 claves están revocadas? ¿alguna se llama como `7fc743a2…`? | fecha y nombre de clave anotados, **sin probar ninguna** |

### `DO_AUTHORIZATION_REQUIRED_LATER` — dos acciones, **ninguna autorizada hoy**

| # | ACCIÓN | QUÉ FALTA |
|---|---|---|
| 1 | crear una identidad de prueba en QA (`lbabocnkvdxjuddbaarn`) | gate técnico nombrado + autorización explícita para **ese** proyecto · `QA_CREATEUSER_AUTHORIZED_NOW = NO` |
| 2 | ejecutar el SQL preparado | las 8 condiciones de la enmienda §3.1 (target, ref, gate, hash, preflight, autorización, verifier, rollback) · `SQL_EXECUTION_AUTHORIZED_NOW = NO` |

### `DO_AFTER_COUNSEL`

| # | ACCIÓN |
|---|---|
| 1 | entregar **sólo** la parte de la identidad que el abogado marque como publicable |
| 2 | elegir la forma del canal (correo / formulario / ambos) y el plazo de respuesta |
| 3 | publicar el buzón, ya con la forma decidida |

### `DO_AFTER_ENGINEERING`

| # | ACCIÓN |
|---|---|
| 1 | confirmar si `ai-moderate` está desplegado y con claves, cuando ingeniería indique cómo |
| 2 | saber qué build se sirve, antes de publicar el apartado de cookies |

### `DO_NOT_PROVIDE_YET`

```
RUT
domicilio particular
teléfono
DPO
la dirección del buzón para publicar
la elección del canal
```

**Y una cosa que NO es un ítem de esta lista, aunque lo parezca:** las 15 preguntas
del paquete jurídico no las responde Daniel. Él entrega el paquete al abogado y
devuelve las respuestas; no las completa.

---

## §7 · Lo que esta checklist demuestra

| AFIRMACIÓN | VEREDICTO |
|---|---|
| «El lanzamiento espera al abogado» | **PARCIALMENTE FALSO.** 3 de 6 ítems son preparación administrativa |
| «El owner tiene que decidir cosas» | **FALSO.** `NEW_OWNER_DECISIONS_REQUIRED = 0` |
| «Hace falta que el owner entregue datos sensibles para avanzar» | **FALSO hoy.** Cero datos sensibles; sólo actos |
| «Todo depende de ingeniería» | **FALSO**, pero **`OS-06` no es un ítem que baste con ejecutar**: es una acción técnica que exige gate, hash, preflight, autorización explícita, verifier y rollback |

**La lectura operativa (corregida):** Daniel puede **preparar** tres cosas sin
depender de nadie y **sin mutar nada**. Dos están bloqueadas por autorización
técnica explícita, no por falta de voluntad ni por falta de artefacto. Una espera al
abogado. Y **publicar** espera al abogado en dos frentes: `OS-02` y la forma del
buzón.

---

## §8 · Salida

```
DELIVERABLE                          = V2_OWNER_PRELAUNCH_SETUP_CHECKLIST_R1.md
OWNER_SETUP_ITEMS_TOTAL              = 6    (OS-01 .. OS-06)
OWNER_ADMIN_SETUP_CAN_PREPARE_NOW    = 3    (OS-01 crear · OS-03 · OS-04)
GATED_TECHNICAL_ACTIONS              = 2    (OS-05 createUser QA · OS-06 SQL)
COUNSEL_PENDING_ITEMS                = 1    (OS-02 identidad publicable)
PUBLIC_SWITCH_BLOCKING_OWNER_ITEMS   = 6
TECHNICAL_EXECUTIONS_AUTHORIZED_NOW  = 0
SQL_EXECUTION_AUTHORIZED_NOW         = NO
QA_CREATEUSER_AUTHORIZED_NOW         = NO

NOTA: la cifra `OWNER_CAN_COMPLETE_NOW = 5` queda RETIRADA por
      `..._SUPERVISORY_AMENDMENT_R1` (confundía preparación con ejecución).

PRIVACY_CONTACT_OPTIONS              = 3    (correo · formulario · ambos) — ninguna elegida
PROVIDER_SETUP: OWNER_CAN_DO_NOW     = 3    (Firebase · Cloudinary · Vercel)
PROVIDER_SETUP: WAIT_FOR_COUNSEL     = 2    (GA4 · DiceBear)
PROVIDER_SETUP: ENGINEERING_EVIDENCE = 2    (Google Fonts · ai-moderate)
PROVIDER_SETUP: NO_ACTION            = 1    (Supabase)

SENSITIVE_DATA_REQUESTED             = 0
RUT_REQUESTED                        = NO
PRIVATE_ADDRESS_REQUESTED            = NO
NEW_OWNER_DECISIONS_REQUIRED         = 0
LEGAL_DECISION_MADE                  = NO
APPROVED_TREE_CHANGED                = NO
LEGAL_TEXT_CHANGED                   = NO
CONTRACT_CHANGED                     = NO
SQL_EXECUTED                         = NO
PRODUCTION_CHANGED                   = NO
DEPLOY                               = NO

VEREDICTO: V2_OWNER_PRELAUNCH_SETUP_CHECKLIST_READY
```

**STOP.**
