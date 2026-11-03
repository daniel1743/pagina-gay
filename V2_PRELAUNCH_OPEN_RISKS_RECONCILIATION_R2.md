# V2 · RECONCILIACIÓN DE LAS CLASIFICACIONES P0 (R2)

**Gate:** `V2_PRELAUNCH_OPEN_RISKS_RECONCILIATION_R2`
**Rol:** AGENTE 3 NARANJA — RELEASE GOVERNANCE / PRODUCT POLICY
**Modo:** `READ_ONLY / DOCUMENTATION ONLY` · **Fecha:** 2026-10-29 · HEAD `f2d9d7d1`

```
NO SQL. NO backend. NO Production. NO deploy. NADA IMPLEMENTADO.
NO SE REHACEN LOS 16 RIESGOS: se reconcilian tres clasificaciones.
NINGUNA DECISIÓN DEL OWNER REABIERTA NI REINTERPRETADA.
NINGÚN P0 SUBIDO NI BAJADO SIN EVIDENCIA ARCHIVO:LÍNEA.
```

---

## §0 · Qué se reconcilia y qué no

El registro `V2_PRELAUNCH_OPEN_RISKS_CONSOLIDATION_R1.md` fija el baseline
`TOTAL_OPEN_RISKS = 16` · `P0_BLOCKERS = 12` · `PRODUCTION_BLOCKERS = 8`.
Este gate toca **sólo** `R-03`, `R-04` y `R-16`. Los otros trece quedan
**intactos** y siguen valiendo tal como están escritos en R1.

La regla que ordena el documento: se sube una clasificación **sólo** cuando la
evidencia demuestra que R1 se contradijo; se deja igual cuando R1 acertó; y se
declara `COUNSEL_DEPENDENT` cuando la evidencia no alcanza, sin elegir el
resultado más cómodo.

---

## §1 · `R-03` · ACCOUNT_DELETION_AMD13 → **`COUNSEL_DEPENDENT`**

### §1.1 · Advertencia de nomenclatura, antes de leer cualquier línea

Hay **dos** números `R-09` que no son el mismo y que ya han causado confusión:

| ESPACIO | `R-09` SIGNIFICA |
|---|---|
| Este registro (`V2_PRELAUNCH_OPEN_RISKS_CONSOLIDATION_R1`) | `DEPLOY_DRIFT` |
| Paquete legal (`B2`, `BLOQUEANTES_DE_REDACCION`) | **borrado físico de la foto** |

En §1 las citas del paquete legal se marcan **`R-09(legal)`**. No se mezclan.

### §1.2 · Las dos evidencias que chocan

| # | EVIDENCIA | DICE |
|---|---|---|
| E1 | `v2-integration/approved/src/contracts/capabilities.json:1087` | `accountDeletion` · grupo `excluded` · `NOT_NEEDED_V2` · `available: false` · `missing: "No implementation promised; any future addition needs its own scope"` |
| E2 | `V2_ACCOUNT_DELETION_PRIVACY_OWNER_DECISIONS_APPLIED_R1.md:29` | `D-ACCDEL-01 = A` — **la baja vuelve a V2 como flujo propio** · `OWNER_APPROVED` |
| E3 | `V2_ACCOUNT_DELETION_PRIVACY_OWNER_DECISIONS_APPLIED_R1.md:112,176` | El contrato se dejó **intacto a propósito**: `accountDeletion` sigue `NOT_NEEDED_V2`; el frontend sigue **fail-closed** — *«sin ruta, sin botón, sin plazo en pantalla»* |
| E4 | `V2_ACCOUNT_DELETION_PRIVACY_OWNER_DECISIONS_APPLIED_R1.md:43` | `D-06` del packet legal recomienda **`C`** («no hay botón; el owner atiende la petición») y con `D-ACCDEL-01 = A` esa recomendación queda **«desalineada»** |

**`D-ACCDEL-01 = A` y `NOT_NEEDED_V2` no pueden ser verdaderos a la vez para el
mismo alcance.** Uno dice que la baja es una capacidad propia de V2; el otro dice
que no se promete ninguna implementación. Ninguna fuente del repositorio resuelve
cuál gobierna **en el switch**, y este gate no elige ganador.

### §1.3 · Por qué no es `A` (no puede abrirse sin baja): el camino del switch lo ignora

| COMPROBACIÓN | RESULTADO |
|---|---|
| `V2_PRELAUNCH_CRITICAL_PATH_R1.md` | **cero** apariciones de «baja de cuenta», «eliminación de cuenta» o `accountDeletion` |
| Superficie en V2 | sin ruta, sin botón (`E3`) |
| Contrato | fuera del MVP (`E1`) |

Por el lado del **camino del switch**, R1 tenía razón: no está en él.

### §1.4 · Por qué tampoco es `NO` sin más: lo que el texto publicado promete

| EVIDENCIA | PROMESA |
|---|---|
| `V2_COMMUNITY_NORMS_DRAFT_R1.md:93` | «**Si se confirma que la cuenta es de un menor.** Se **cierra** y se **eliminan sus datos personales**, incluida la foto … **No se esperan los 7 días**» · `[[D-LEG-04 · OWNER_APPROVED]]` |
| `V2_SAFETY_OFF_PLATFORM_DRAFT_R1.md:70` | idéntico, sin la espera de la baja |
| `V2_PRIVACY_POLICY_DRAFT_R1.md:108,513` | la promesa de borrado de la foto **«no se publica»** hasta que el mecanismo exista y esté certificado · `[[BLOQUEANTE R-09(legal) + R-18]]` |
| `V2_PRIVACY_POLICY_DRAFT_R1.md:578` | `BLOQUEANTES_DE_REDACCION = 7` (incluye `R-09(legal)`) |
| `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md:247,254,257,280` | `AMD-13`: **dos FK impiden el efecto** de `D-LEG-05 = B` |

Es decir: hay una **obligación de seguridad aprobada por el owner** y un
**mecanismo medido que no puede cumplirla**. Pero esa obligación sólo se
convierte en promesa pública cuando las normas y la política se publican, y eso
hoy está bloqueado por `R-10` (datos del owner) y `R-11` (abogacía) — ambos ya P0.

### §1.5 · Veredicto de `R-03`

```
P0_STATUS = COUNSEL_DEPENDENT
```

**Motivo, en una frase:** el disparador que convierte `R-03` en P0 es *publicar*
el texto que promete el cierre y el borrado, y qué dice ese texto —y si el flujo
tiene que existir en el switch o poco después— es decisión jurídica, no medida
técnica.

**Descomposición para que nada quede escondido en una etiqueta:**

| EJE | VALOR | BASE |
|---|---|---|
| `R03_P0_TECHNICAL_PATH` | `NO` | `E1` + `E3` + camino crítico |
| `R03_P0_LEGAL_BINDING` | `COUNSEL_DEPENDENT` | §1.4: promesa aprobada, mecanismo bloqueado |
| `R03_P0` | **`COUNSEL_DEPENDENT`** | — |
| `R03_PRODUCTION_BLOCKER` | `NO` (sin cambio) | sin superficie publicada |

**Qué lo mueve, y a qué:** si el abogado responde que la baja —o el cierre de
menores con borrado— tiene que existir **en el switch**, `R-03` pasa a
`P0 = YES` y `PRODUCTION_BLOCKER = YES` el mismo día, sin nueva evidencia
técnica: `AMD-13` ya está medido como bloqueante. Si responde que la baja puede
ser por petición durante la ventana inicial, `R-03` queda `NO` y baja al
`BACKLOG` como deuda de producto **con `D-ACCDEL-01 = A` todavía sin
implementar**. En ningún caso se cierra `R-03` por decisión de ingeniería.

---

## §2 · `R-04` → se separa en `R-04A` y `R-04B`

### §2.1 · La decisión del owner, citada sin interpretarla

`D-MOD-05 = A` está **aprobada como P0**, no como sugerencia:

| EVIDENCIA | TEXTO |
|---|---|
| `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1.md:39` | «`D-MOD-05` · Frontera de la acción automática · **`A` (P0)** · Sólo pre-publicación: `allow`, `review`, `block`. Ninguna acción automática sobre contenido publicado ni sobre cuentas. · `OWNER_APPROVED`» |
| `V2_MODERATION_SUPERVISOR_STAFF_OWNER_DECISIONS_APPLIED_R1.md:190` | «# 6 · `D-MOD-05` — Frontera automática → **`A` aplicada para P0**» |
| `…DECISION_PACKET_R1.md:378` | «**`A`** para P0; `B` como P1» |
| `V2_LEGAL_TERMS_PRIVACY_SAFETY_PRODUCT_CONTRACT_R2.md:248-255` | «El clasificador automático sólo permite, marca o bloquea **antes** de publicar. El cierre lo decide una persona» · `AUTOMATED_ACCOUNT_CLOSURE = FORBIDDEN` |

**No se reinterpreta:** `A` no autoriza cerrar cuentas, no oculta contenido ya
publicado y, sin clasificador, la categoría ambigua cae en `review`
(*fail-closed*, regla 4 de §6.1). Lo único que este gate añade es **medir si algo
de eso existe**.

### §2.2 · Lo medido: el contrato V2 no tiene moderación

Se enumeraron las **102** operaciones de `approved/src/contracts/capabilities.json`,
agrupadas como el propio contrato las agrupa:

```
rules · auth · onboarding · profiles · people · ahora · opinLive · opinReplies ·
requests · privateChat · rooms · presence · notifications · preferences ·
safety · photo · additional · excluded · push · album
```

**No existe ningún grupo `moderation`.** Y no es un olvido de nombre: buscando por
operación, **cero** operaciones de revisión, acción, apelación, sanción o
clasificación. Lo único que hay es `safety.*`, que es otra cosa:

| OPERACIÓN | QUÉ ES | ESTADO |
|---|---|---|
| `safety.report` | **entrada** de la denuncia (no decide nada) | `AVAILABLE_AFTER_BOUNDED_FIX` · `available: false` |
| `safety.listOwnReports` | la persona ve sus denuncias | `AVAILABLE_AFTER_BOUNDED_FIX` · `available: false` |
| `safety.block` / `unblock` / `listBlocked` | bloqueo **personal** entre personas | `AVAILABLE_AFTER_BOUNDED_FIX` |

Sustrato físico de `safety.report`: `blocks/reports/moderation_actions/audit_events`
— **la tabla del registro de moderación existe; ninguna operación la expone.**

Y las operaciones que **publican** contenido no tienen ninguna puerta previa:

| OPERACIÓN QUE PUBLICA | `missing` DECLARADO EN EL CONTRATO |
|---|---|
| `opin.create` · `opin.addComment` | «DTO/body, server author, grants/RLS, **moderation**, eligibility, photo and rules need repair» |
| `rooms.send` | «PUBLIC true policies, actor, audience, fields and eligibility need replacement» |
| `privateChat.send` | «… consent bypass/left_at, author_id, ON CONFLICT predicate, payload idempotency…» |

**Conclusión medida:** hoy V2 publica sin `allow`/`review`/`block` previo, porque
el contrato no describe esa capacidad. No es que esté apagada por bandera: **no
existe en el contrato que gobierna el frontend.**

### §2.3 · `R-04A` · MINIMUM_LAUNCH_MODERATION

```
DESCRIPTION      La política de moderación mínima está aprobada y no está construida:
                 `D-MOD-05 = A` exige `allow`/`review`/`block` ANTES de publicar y una
                 persona decide; el contrato V2 no tiene ninguna operación de moderación
                 (0 de 102). `safety.report` recibe la denuncia pero no hay camino de
                 revisión ni de acción. Las normas prometen lo contrario.
OWNER            Producto + ingeniería
CURRENT_STATUS   NOT_IMPLEMENTED_IN_CONTRACT · 0 operaciones de moderación
BLOCKER_CLASS    PRODUCT_BLOCKER  (secundaria: ENGINEERING_BLOCKER)
DEPENDENCY       R-13 (migración Supabase) · clasificador externo (`ai-moderate`) o regla local
NEXT_GATE        V2_MODERATION_MINIMUM_LAUNCH_CONTRACT_R1
P0_BLOCKER       YES    (decisión del owner vigente y aprobada COMO P0; sin implementación)
PRODUCTION_BLOCKER YES  (publicar con 0 moderación deja la promesa de las normas sin medio)
EVIDENCE         capabilities.json (102 ops, sin grupo `moderation`; `opin.create` cita
                 «moderation» como faltante) · V2_MODERATION_SUPERVISOR_STAFF_
                 OWNER_DECISIONS_APPLIED_R1.md:39,190 · V2_LEGAL_TERMS_…_CONTRACT_R2.md:248-255
                 · V2_COMMUNITY_NORMS_DRAFT_R1.md:89-93 (promete revisión humana con prioridad
                 y cierre de menores) · V2_SAFETY_OFF_PLATFORM_DRAFT_R1.md:70
```

**Qué contiene exactamente el mínimo** — ni más ni menos que lo ya decidido:

1. Clasificación **pre-publicación** con tres salidas: `allow`, `review`, `block`.
2. `review` como salida por defecto ante ambigüedad (**fail-closed**).
3. Una **persona** que decide sobre lo retenido, con registro (`moderation_actions`).
4. Atención **prioritaria** de las denuncias de menores (`B3` §3.5).
5. **Ninguna** acción automática sobre cuentas ni sobre contenido ya publicado.

### §2.4 · `R-04B` · FULL_MODERATION_SYSTEM

```
DESCRIPTION      El sistema completo de moderación —5 roles, caso de 6 estados, 14
                 acciones, escalón de apelación, consola del supervisor— está diseñado y
                 su suite local dio 91/91, pero no se ha ejecutado nada en remoto: faltan
                 P1 (QA correcto), P2 (autorización de `createUser`), P3 (texto legal) y
                 P4 (ventana sin uso).
OWNER            Ingeniería + owner (P2)
CURRENT_STATUS   READY_NOT_EXECUTED · 0 ejecuciones remotas
BLOCKER_CLASS    QA_BLOCKER
DEPENDENCY       R-01 (identidades) · R-10/R-11 (texto legal de aceptación)
NEXT_GATE        V2_MODERATION_R2_QA_EXECUTION_R1
P0_BLOCKER       NO
PRODUCTION_BLOCKER NO
EVIDENCE         V2_MODERATION_R2_QA_EXECUTION_RUNBOOK_R1.md §10 (P1–P4) y §11
```

`R-04B` hereda íntegra la ficha de `R-04` de R1. **No pierde nada: cambia de
nombre y de alcance.** Lo que se le quita es lo que nunca le perteneció — la
política mínima ya decidida.

### §2.5 · Por qué R1 se equivocó (error probado, no preferencia)

R1 escribió, sobre la misma fila:

- `CURRENT_STATUS`: «se necesita para **operar**»
- `PRODUCTION_BLOCKER: NO` — «sin superficie de moderación publicada»

Y su propia definición de `PRODUCTION_BLOCKER` es «el artefacto **no puede operar**
en producción sin riesgo de datos, legales o servicio» (`R1` §0). Una cosa que se
necesita para operar no puede ser `NO` por definición propia. A eso se suma que
R1 no registró `D-MOD-05 = A` —que dice **P0** con todas las letras— y clasificó
`R-04` como si la única pregunta fuera la ejecución del runbook.

**Delta reconocido:** `R-04` deja de ser una fila y pasan a ser dos. No se
inventa un riesgo nuevo: se parte uno existente por la frontera que la propia
decisión del owner ya trazaba (pre-publicación mínima ≠ sistema completo).

---

## §3 · `R-16` · AI_CREDENTIAL_REVOCATION → **confirmado**, con la descripción corregida

### §3.1 · Los tres planos que el gate pide separar

| PLANO | PREGUNTA | MEDIDO | EVIDENCIA |
|---|---|---|---|
| `REMOVED_FROM_CODE` | ¿sigue en el repositorio y en `.env`? | **`YES`** | `.env` saneado el 2026-10-22; barrido local 2.028 archivos / **0** literales (`AI_POSTREVOCATION_VERIFICATION_REPORT.md:101`) |
| `REMOVED_FROM_SERVED_BUNDLE` | ¿sigue en el JS que se sirve? | **`NO`** | `index-bc764c90.js` responde **200**, `sk_literal_count: 2` (OpenAI byte 1.377.813 · DeepSeek byte 1.385.389), `unchanged_vs_pre_revocation_review: true`, `cache-control: public, max-age=31536000, immutable`, `x-vercel-cache: HIT` (`AI_POSTREVOCATION_PUBLIC_EXPOSURE_STATUS.json`) |
| `REVOKED_AT_PROVIDER` | ¿la clave ya no sirve? | **`OWNER_ATTESTED · NOT_INDEPENDENTLY_VERIFIED`** | `AI_CREDENTIAL_REVOCATION_RECEIPT.json`: `overall_result: PUBLIC_CREDENTIALS_REVOKED_PER_OWNER_ATTESTATION…`, `provider_api_calls_made: 0`, `credential_validity_tests_made: 0`; `AI_INCIDENT_FINAL_STATUS.json`: las tres `owner_reported: OWNER_REVOKED`, `independently_verified: false` |
| `VERIFIED_INVALID` | ¿alguien lo comprobó? | **`NO`** | mismo `independently_verified: false`; `authority_note`: «No credential was used against any provider, so revocation is not re-proven by the agent» |

**La neutralización correcta no es que los bytes desaparezcan, sino que la clave
esté revocada** (`AI_POSTREVOCATION_PUBLIC_EXPOSURE_STATUS.json`,
`neutralization_basis`). Por eso el literal cacheado un año es tolerable **si y
sólo si** la revocación es cierta — y hoy es atestación del owner, no verificación.

### §3.2 · Lo que R1 describía mal

R1 decía: «Se retiraron del repositorio **y del bundle**». Lo primero es cierto,
lo segundo **no**: el bundle desplegado sigue sirviendo los dos literales. El
riesgo no cambia de clase ni de gravedad — cambia su descripción, y con ella la
razón por la que no puede cerrarse.

### §3.3 · Clasificación confirmada

```
R-16  P0_BLOCKER = YES · PRODUCTION_BLOCKER = YES · GOVERNANCE_BLOCKER = YES
R16_PROVIDER_REVOCATION_REQUIRED = YES
```

**Tres razones para no cerrarlo**, y basta con una:

1. Las tres revocaciones son **atestadas por el owner**, no verificadas.
2. Existe un **cuarto candidato** `7fc743a2…` (OpenAI, 164 caracteres, objeto Git
   colgante) en estado `IDENTITY_UNRESOLVED`: ni se sabe si es una clave viva ni
   con cuál coincide (`AI_INCIDENT_FINAL_STATUS.json`, `fourth_candidate`).
3. `AI_CREDENTIAL_INCIDENT_CONTAINED` **no se emitió**
   (`AI_POSTREVOCATION_VERIFICATION_REPORT.md:93`).

El cierre exige, en el mismo acto: `REVOKED_AT_PROVIDER` verificado para las tres,
identidad resuelta del cuarto candidato, y un despliegue limpio que sustituya el
bundle cacheado. Ninguna de las tres cosas se puede hacer desde este entorno.

---

## §4 · Recuento recalculado

Se recalcula **sólo** lo que `R-03`, `R-04` y `R-16` cambian. Los otros trece
conservan su clasificación de R1.

### §4.1 · Del baseline al recuento nuevo

| OPERACIÓN | FILAS | P0 | PRODUCCIÓN |
|---|---|---|---|
| Baseline `R1` | 16 | 12 | 8 |
| `R-04` → `R-04A` + `R-04B` (partición) | **+1** | — | — |
| `R-04A` = P0 | — | **+1** | — |
| `R-04A` = PRODUCTION_BLOCKER | — | — | **+1** |
| `R-03` = `COUNSEL_DEPENDENT` (no probado como P0) | — | **0** | **0** |
| `R-16` confirmado (ya contaba) | — | **0** | **0** |
| **Total** | **17** | **13** | **9** |

### §4.2 · Las listas, para que el recuento sea reproducible

```
P0 (13)        = R-01 R-02 R-04A R-07 R-08 R-09 R-10 R-11 R-12 R-13 R-14 R-15 R-16
NO P0 (4)      = R-03(COUNSEL_DEPENDENT) R-04B R-05 R-06
PRODUCCIÓN (9) = R-02 R-04A R-10 R-11 R-12 R-13 R-14 R-15 R-16
```

### §4.3 · Clases (una primaria por fila; el cruce de R1 §3 sigue vigente)

| CLASE | FILAS | N |
|---|---|---|
| `ENGINEERING_BLOCKER` | R-02 · R-03 · R-13 · R-15 | **4** |
| `PRODUCT_BLOCKER` | **R-04A** · R-05 · R-06 | **3** |
| `LEGAL_BLOCKER` | R-10 · R-11 · R-12 | **3** |
| `GOVERNANCE_BLOCKER` | R-07 · R-08 · R-16 | **3** |
| `QA_BLOCKER` | R-01 · **R-04B** | **2** |
| `DEPLOY_BLOCKER` | R-09 · R-14 | **2** |
| | | **17** |

`LEGAL_BLOCKERS` y `GOVERNANCE_BLOCKERS` **no cambian**. `QA_BLOCKERS` sigue en
**2**: `R-04` se convierte en `R-04B` y conserva su clase; `R-04A` no es un
problema de ejecución de QA sino una capacidad que no existe.

---

## §5 · Salida

```
GATE                            = V2_PRELAUNCH_OPEN_RISKS_RECONCILIATION_R2

R03_P0                          = COUNSEL_DEPENDENT
R03_P0_TECHNICAL_PATH           = NO
R03_P0_LEGAL_BINDING            = COUNSEL_DEPENDENT
R03_PRODUCTION_BLOCKER          = NO
  motivo: D-ACCDEL-01 = A (vuelve a V2 como flujo propio) contra
          accountDeletion = NOT_NEEDED_V2 en el contrato; y el cierre de menores
          (B3:93) depende de un borrado que AMD-13 impide. Ninguna fuente
          resuelve cuál gobierna en el switch. NO se elige ganador.

R04A_MINIMUM_MODERATION_P0      = YES
R04A_PRODUCTION_BLOCKER         = YES
R04B_FULL_MODERATION_P0         = NO
R04B_PRODUCTION_BLOCKER         = NO
  base: D-MOD-05 = A está aprobada «para P0» (OWNER_DECISIONS_APPLIED:39,190) y
        el contrato V2 tiene 0 operaciones de moderación de 102. R1 se contrajo
        al escribir «se necesita para operar» con PRODUCTION_BLOCKER = NO.

R16_PROVIDER_REVOCATION_REQUIRED = YES
R16_REMOVED_FROM_CODE            = YES
R16_REMOVED_FROM_SERVED_BUNDLE   = NO     (index-bc764c90.js: 200 · 2 literales ·
                                            immutable 1 año · x-vercel-cache HIT)
R16_REVOKED_AT_PROVIDER          = OWNER_ATTESTED_NOT_VERIFIED
R16_VERIFIED_INVALID             = NO
R16_FOURTH_CANDIDATE             = IDENTITY_UNRESOLVED
R16_P0 / PRODUCTION / GOVERNANCE = YES / YES / YES   (confirmados)

TOTAL_OPEN_RISKS                = 17      (delta +1 justificado: partición R-04)
P0_BLOCKERS                     = 13      (baseline 12 · +R-04A · R-03 no probado)
PRODUCTION_BLOCKERS             = 9       (baseline 8 · +R-04A)
LEGAL_BLOCKERS                  = 3       (sin cambio)
QA_BLOCKERS                     = 2       (sin cambio en número: R-04 → R-04B)
GOVERNANCE_BLOCKERS             = 3       (sin cambio)
P0_COUNSEL_DEPENDENT            = 1       (R-03)
OWNER_DECISIONS_PENDING_P0      = 0
PUBLIC_SWITCH_READY             = NO

RIESGOS NO TOCADOS              = 13      (R-01 R-02 R-05 R-06 R-07 R-08 R-09
                                            R-10 R-11 R-12 R-13 R-14 R-15)
OWNER_DECISION_REOPENED         = 0
SQL_EXECUTED = NO · PRODUCTION_CHANGED = NO · DEPLOY = NO · IMPLEMENTED = NO

VEREDICTO: V2_PRELAUNCH_OPEN_RISKS_RECONCILIATION_READY
```

**Dos cosas que este gate deja dichas y no resuelve**, porque no le tocan:
`R-03` necesita una respuesta jurídica —no una decisión de ingeniería— para
moverse de `COUNSEL_DEPENDENT`; y `R-04A` no se cierra ejecutando el runbook de
moderación, que ya está escrito, sino escribiendo la capacidad mínima en el
contrato, que hoy tiene cero operaciones de moderación.

**STOP.**
