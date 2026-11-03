# V2 · ENMIENDA SUPERVISORA DE LA CHECKLIST DEL OWNER (R1)

**Gate:** `V2_OWNER_PRELAUNCH_SETUP_CHECKLIST_SUPERVISORY_AMENDMENT_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCT GOVERNANCE
**Modo:** `DOCUMENTATION CORRECTION ONLY` · **Fecha:** 2026-10-29 · HEAD `f2d9d7d1`

```
NO SQL. NO backend. NO mutación de QA. NO Production. NO deploy.
NO git add / commit / push. NO se toca `v2-integration/approved`.
NO se crea trabajo nuevo. NO se amplía el inventario: siguen siendo 6.
```

**Qué corrige.** Una sola frase de `V2_OWNER_PRELAUNCH_SETUP_CHECKLIST_R1.md`, y
todo lo que se apoyaba en ella:

> `OWNER_CAN_COMPLETE_NOW = 5`

**Qué estaba mal.** No era un error de recuento: era un **error de autorización**.
Contar cinco ítems como «completables ahora» ponía en la misma bolsa actos
administrativos sin efecto (leer una consola) con **acciones técnicas que mutan
QA o Production** (crear un usuario, ejecutar SQL). Lo primero se puede preparar;
lo segundo **no está autorizado por existir**.

```
TECHNICAL_EXECUTIONS_AUTHORIZED_NOW = 0
SQL_EXECUTION_AUTHORIZED_NOW        = NO
QA_CREATEUSER_AUTHORIZED_NOW        = NO
```

---

## §1 · La separación correcta — tres bolsas, no una

| BOLSA | DEFINICIÓN | EFECTO FUERA DEL OWNER |
|---|---|---|
| **A · `OWNER_ADMIN_SETUP`** | acciones administrativas o preparatorias que **no mutan** QA, Production ni infraestructura sensible | ninguno: leer, crear un buzón propio, anotar una región |
| **B · `OWNER_AUTHORIZATION_REQUIRED_LATER`** | acciones que **requieren autorización explícita dentro de un gate técnico concreto** | mutan estado; no se ejecutan por existir un artefacto |
| **C · `COUNSEL_PENDING`** | acciones o **publicaciones** que esperan asesoría jurídica | ninguna hasta la respuesta |

### §1.1 · Reclasificación de los 6

| ITEM | QUÉ ES | BOLSA | EJECUTABLE HOY |
|---|---|---|---|
| `OS-01` Buzón de privacidad | crear el buzón **para preparación**, no publicarlo | **A** (con fase `C`) | **SÍ** — crear · **NO** — publicar |
| `OS-02` Identidad publicable | qué parte de la identidad se publica | **C** | **NO** |
| `OS-03` Consolas de proveedores | leer y anotar regiones | **A** | **SÍ** |
| `OS-04` Revocación de claves IA | mirar paneles y anotar fecha/nombre | **A** | **SÍ** |
| `OS-05` `createUser` en QA | **crear una identidad de prueba** | **B** | **NO** |
| `OS-06` Ejecución manual de SQL | **mutar QA o Production** | **B** | **NO** |

```
OWNER_SETUP_ITEMS_TOTAL            = 6
OWNER_ADMIN_SETUP_CAN_PREPARE_NOW  = 3    (OS-01 crear · OS-03 · OS-04)
GATED_TECHNICAL_ACTIONS            = 2    (OS-05 · OS-06)
COUNSEL_PENDING_ITEMS              = 1    (OS-02)
                                   ---
                                     6
COUNSEL_PENDING_FACETS             = 2    (OS-02 completo + la PUBLICACIÓN de OS-01)
```

**La cifra que se retira:** «5 de 6 se pueden hacer esta semana».
**La cifra que la sustituye:** **3 administrativos, 2 bloqueados por autorización
técnica, 1 esperando al abogado.**

---

## §2 · `OS-05` — `GATED_TECHNICAL_ACTION`

```
ITEM                        OS-05
CLASIFICACIÓN               GATED_TECHNICAL_ACTION
EXECUTION_AUTHORIZED_NOW    NO
MUTATES                     QA (`lbabocnkvdxjuddbaarn`) — crea un usuario
```

**Lo que la checklist decía, y se retira:**

> «Autorizar una identidad de prueba en QA … existe un usuario de prueba que ingeniería puede usar»

**Por qué se retira.** Tres razones, y basta con una:

1. **Una aprobación histórica no aplica a un gate nuevo.** Que el owner haya
   autorizado `createUser` en un gate anterior no autoriza identidades nuevas ni
   otro gate.
2. **La autorización implícita no existe.** Este documento no puede autorizar
   nada: no tiene la forma de una autorización de ejecución.
3. **`R-01` está bloqueado precisamente por esto.** El riesgo dice
   `BLOCKED_PENDING_AUTHORIZATION`, no «pendiente de que alguien se decida».

**Lo que sí queda dicho:** el bloqueo es real, es del owner y es explícito. Se
levanta en el gate `V2_AUTH_SESSION_QA_EXECUTION_R1`, con el proyecto nombrado y la
identidad descrita, no en una lista de pendientes.

---

## §3 · `OS-06` — `GATED_TECHNICAL_ACTION`

```
ITEM                        OS-06
CLASIFICACIÓN               GATED_TECHNICAL_ACTION
EXECUTION_AUTHORIZED_NOW    NO
MUTATES                     QA y/o Production (según el target)
```

**Lo que la checklist decía, y se retira:**

> «Pegar el SQL ya preparado cuando ingeniería diga qué script y en qué proyecto»
> «Este ítem es el que más desbloquea y el que menos depende de nadie.»

**Por qué se retira.** La segunda frase empuja a ejecutar. Y hay dos equivalencias
falsas detrás:

```
La existencia del SQL            ≠ autorización
La validación local (desechable) ≠ autorización de QA ni de Production
```

Que un script esté `READY` y haya pasado 45/45 en un clúster desechable significa
que **es correcto**, no que **esté autorizado**.

### §3.1 · Las 8 condiciones antes de cualquier ejecución futura

Ninguna ejecución se autoriza sin las ocho. Si falta una, no hay ejecución.

| # | CONDICIÓN | POR QUÉ |
|---|---|---|
| 1 | **target exacto** | QA y Production no son intercambiables |
| 2 | **proyecto / ref exacto** | `lbabocnkvdxjuddbaarn` no es `uvggszuvxdrdbaaedqyr` |
| 3 | **migration / gate exacto** | un script sin gate no tiene verificación asociada |
| 4 | **hash / artefacto exacto** | el mismo nombre de archivo no es el mismo contenido |
| 5 | **preflight** | comprobar estado previo; sin él no se sabe qué se está cambiando |
| 6 | **autorización explícita del owner** | nombrada para ese target y ese hash |
| 7 | **verifier post-run** | sin verificación, «corrió» no significa «funcionó» |
| 8 | **rollback aplicable** | si no hay vuelta atrás, no hay ejecución |

**Nada de esto se cumple en esta enmienda, y por eso `SQL_EXECUTED = NO`.**

---

## §4 · Buzón — crear no es publicar

La checklist mezclaba dos actos que la norma separa, y `D-SUP-02` ya distinguía.

| ACTO | CLASIFICACIÓN | ESTADO | EFECTO |
|---|---|---|---|
| `CREATE_PRIVATE_MAILBOX_FOR_PREPARATION` | **A** | **permitido para preparación** | ninguno hacia afuera |
| `PUBLISH_LEGAL_CONTACT` | **C** | **COUNSEL_PENDING** | publica un dato del responsable |

**Crear el buzón no implica que su publicación esté jurídicamente aprobada.** La
forma (correo / formulario / ambos) y el plazo de respuesta los fija `Q-12`; este
gate **no elige por el owner**.

Y una precisión que ya estaba en el paquete jurídico y aquí se subraya: crear el
buzón **no viola `D-SUP-02`** — lo que esa decisión prohíbe es *publicar un canal
que no exista*, no crear uno que todavía no se publica.

---

## §5 · Matriz corregida (sustituye a §2 de la checklist)

| ITEM | BOLSA | EJECUTABLE HOY | ESPERA A | BLOQUEA SWITCH |
|---|---|---|---|---|
| `OS-01` Buzón — **crear** | **A** | **SÍ** | — | **SÍ** |
| `OS-01` Buzón — **publicar** | **C** | **NO** | `Q-12` | **SÍ** |
| `OS-02` Identidad | **C** | **NO** | `Q-01` | **SÍ** |
| `OS-03` Consolas (leer) | **A** | **SÍ** | — | **SÍ** |
| `OS-04` Revocación (mirar) | **A** | **SÍ** | — | **SÍ** |
| `OS-05` `createUser` QA | **B** | **NO** | gate técnico + autorización explícita | **SÍ** |
| `OS-06` SQL manual | **B** | **NO** | gate técnico + las 8 condiciones | **SÍ** |

**Ningún ítem cambia de peso: los 6 siguen bloqueando el switch.** Lo que cambia es
**quién puede mover cada uno y en qué acto**.

---

## §6 · Tarjeta corregida (sustituye a §6 de la checklist)

### `DO_NOW_INTERNAL_PREPARATION` — tres cosas, ninguna muta nada

| # | ACCIÓN | CÓMO SE SABE QUE ESTÁ HECHA |
|---|---|---|
| 1 | **Crear el buzón de privacidad para uso interno** (sin publicarlo) | existe una dirección que ya se leyó y respondió; **no aparece en ningún texto** |
| 2 | **Leer y anotar 3 regiones**: Firestore/Storage/FCM · Cloudinary · Vercel | tres líneas `proveedor → región`, sin cambiar ninguna configuración |
| 3 | **Mirar los paneles de OpenAI, DeepSeek y DashScope**: ¿las 3 claves están revocadas? ¿alguna coincide con `7fc743a2…`? | fecha y nombre de clave anotados, **sin probar ninguna clave** |

### `DO_AUTHORIZATION_REQUIRED_LATER` — dos acciones, ninguna autorizada hoy

| # | ACCIÓN | QUÉ FALTA PARA QUE SEA POSIBLE |
|---|---|---|
| 1 | crear una identidad de prueba en QA | gate técnico nombrado + autorización explícita para **ese** proyecto |
| 2 | ejecutar SQL en QA o Production | las 8 condiciones de §3.1, con target, hash y verifier |

### `DO_AFTER_COUNSEL`

| # | ACCIÓN |
|---|---|
| 1 | entregar **sólo** la parte de la identidad que el abogado marque como publicable |
| 2 | elegir la forma del canal y el plazo de respuesta |
| 3 | **publicar** el buzón |

### `DO_NOT_PROVIDE_YET`

```
RUT · domicilio particular · teléfono · DPO
la dirección del buzón para publicar
la elección del canal
```

### `DO_NOT_DO_YET` — nueva, y es la que faltaba

```
NO crear usuarios de prueba por autorización implícita.
NO ejecutar SQL porque el artefacto esté READY o validado en local.
NO publicar el buzón antes de Q-12.
```

---

## §7 · Lo que la checklist acertó y sigue en pie

No se corrige lo que estaba bien:

| AFIRMACIÓN | ESTADO |
|---|---|
| `OWNER_SETUP_ITEMS_TOTAL = 6` | **vigente** |
| `NEW_OWNER_DECISIONS_REQUIRED = 0` | **vigente** — son actos, no decisiones |
| `SENSITIVE_DATA_REQUESTED = 0` | **vigente** |
| Las 4 superficies legales son placeholders | **vigente** |
| «Pedir un dato ≠ publicarlo» | **vigente** — y ahora también «crear ≠ publicar» |
| Las 15 preguntas no las responde el owner | **vigente** |

Lo único que cambia es **cuánto de la lista es preparación y cuánto es ejecución**.

---

## §8 · Salida

```
GATE                                = V2_OWNER_PRELAUNCH_SETUP_CHECKLIST_SUPERVISORY_AMENDMENT_R1

OWNER_SETUP_ITEMS_TOTAL             = 6
OWNER_ADMIN_SETUP_CAN_PREPARE_NOW   = 3    (OS-01 crear · OS-03 · OS-04)
GATED_TECHNICAL_ACTIONS             = 2    (OS-05 · OS-06)
COUNSEL_PENDING_ITEMS               = 1    (OS-02)
COUNSEL_PENDING_FACETS              = 2    (OS-02 + publicación de OS-01)

TECHNICAL_EXECUTIONS_AUTHORIZED_NOW = 0
SQL_EXECUTION_AUTHORIZED_NOW        = NO
QA_CREATEUSER_AUTHORIZED_NOW        = NO
SQL_PRECONDITIONS_REQUIRED          = 8
SQL_PRECONDITIONS_MET_TODAY         = 0/8

OWNER_CAN_COMPLETE_NOW              = RETIRADO  (sustituido por las tres bolsas)
SENSITIVE_DATA_REQUESTED            = 0
NEW_OWNER_DECISIONS_REQUIRED        = 0
APPROVED_TREE_CHANGED               = NO
LEGAL_TEXT_CHANGED                  = NO
CONTRACT_CHANGED                    = NO
SQL_EXECUTED                        = NO
QA_MUTATIONS                        = 0
PRODUCTION_CHANGED                  = NO
DEPLOY                              = NO

VEREDICTO: V2_OWNER_PRELAUNCH_SETUP_CHECKLIST_SUPERVISORY_AMENDMENT_READY
```

**STOP.**
