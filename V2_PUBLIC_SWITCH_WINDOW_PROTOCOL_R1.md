# V2 · PROTOCOLO DE LA VENTANA DEL `PUBLIC_SWITCH` (R1)

**Gate:** `V2_PUBLIC_SWITCH_WINDOW_PROTOCOL_R1`  ·  `HG-06`
**Agente:** AGENTE 3 NARANJA — PRODUCT GOVERNANCE / RELEASE OPERATIONS
**Modo:** `DOCUMENTATION_ONLY` · **Fecha:** 2026-10-30 · HEAD `f2d9d7d1`
**Autoridad:** `V2_PRODUCTION_RELEASE_UNOWNED_CRITICAL_GAPS_OWNERSHIP_AND_HANDOFF_R1.md` · `V2_PRODUCTION_LAUNCH_OPERATIONAL_RUNBOOK_R1.md`

```
NO Production. NO Vercel. NO DNS. NO dominio. NO SQL. NO Supabase.
NO deploy. NO approved/. NO código. NO Git.
NO se firma por el owner. NO se inventan deployment IDs ni hashes.
```

**Estado de entrada, como lo fija la autoridad:**

```
HOST                        DEC-INFRA-01 = RESOLVED_VERCEL
                            proyecto V2 separado · root v2-integration/approved
                            dominio asignado explícitamente · V1 sigue en pie antes
REDIRECTS                   21/21 en código V2
RESIDUAL                    7 reglas de cabecera / build Vercel (HG-03)
IDENTITY_ROLLBACK_STATUS    NOT_DESIGNED
```

---

## §0 · Qué es esto, y las tres reglas que lo gobiernan

Esto es el **protocolo** que se usará el día del switch. No es el switch, no lo
autoriza y no puede autorizarlo: la autorización es una frase del owner con hashes
concretos, emitida el día, contra un deployment que existe.

Tres reglas gobiernan todo lo que sigue.

**R1 · La ventana no construye.** El flag de indexación es **de build**, no de
runtime: `src/v2/seo.ts:73` lee `import.meta.env.VITE_PUBLIC_INDEXABLE === 'true' &&
import.meta.env.PROD`, y `scripts/prepare-public-sitemap.mjs:14` genera el sitemap
en el mismo momento. Un bundle nace indexable o noindex. Por tanto **el artefacto
que se sirve en la ventana ya existe y ya fue verificado antes de abrirla**; dentro
de la ventana no se compila, no se construye y no se «arregla» nada.

**R2 · La autorización nombra los hashes.** Si un hash cambia, la autorización
**deja de valer** y la ventana **no se abre**. Es la regla que ya se aplicó en
`CH01_A5_2_WINDOW_ARTIFACT_UPDATE_F1.md:71-80`: la autorización previa fijaba
`rollback_sha256=123CFE19…`, el artefacto cambió, y la ventana no se abrió.

**R3 · Una autorización no se reutiliza.** Ni una histórica, ni la de esta
simulación, ni la de la ventana anterior. Cada ventana tiene su frase, con su
`WINDOW_ID`.

---

## §1 · A · PLANTILLA VACÍA (real, copiable)

Así se entrega la plantilla el día. **Ningún valor de esta plantilla se rellena
hoy.** Los `<…>` se sustituyen una sola vez, el día, contra artefactos que existen.

```
================================================================
AUTORIZO V2 PUBLIC_SWITCH — WINDOW <SW-ID>
================================================================

target_domain          = <EXACT_DOMAIN>                 (hoy: chactivo.com)
target_project         = <VERCEL_V2_PROJECT_ID>
deployment_id          = <EXACT_DEPLOYMENT_ID>
build_sha256           = <EXACT_BUILD_SHA256>
changeset_sha          = <EXACT_GIT_SHA>
legacy_manifest_sha256 = <EXACT_LEGACY_MANIFEST_SHA256>
rollback_plan_sha256   = <EXACT_ROLLBACK_PLAN_SHA256>
indexable_flag         = <true|false>
window                 = <MAX_DURATION>
rollback_threshold     = <THRESHOLD_SET_ID>

================================================================
FIRMA DEL OWNER (al emitir, el día; no antes)
================================================================
```

**Lo que esta frase autoriza:** servir `deployment_id` en `target_domain`, dentro
de `window`, mientras los hashes coincidan.
**Lo que no autoriza:** SQL · migración de identidad · publicación legal distinta
de la verificada · otro deployment · otra ventana · prorrogarse.

---

## §2 · B · INSTRUCCIONES DE LLENADO

| CAMPO | DE DÓNDE SALE | FORMATO | VALIDACIÓN AL ABRIR |
|---|---|---|---|
| `SW-ID` | secuencia del día: `SW-YYYYMMDD-NN` | ASCII | no existe una ventana previa con el mismo ID |
| `target_domain` | la autoridad: `chactivo.com` | FQDN, sin esquema | coincide con el `baseUrl` de `src/v2/public-routes.json` |
| `target_project` | panel de Vercel del owner | id del proyecto V2 | **no** es el proyecto de V1 (`pagina-gay.`) |
| `deployment_id` | panel de Vercel, tras el deploy de HG-03 | id opaco | el deployment **existe** y está en estado listo |
| `build_sha256` | recibo de build de HG-03 | 64 hex | coincide con el artefacto del `deployment_id` |
| `changeset_sha` | `git rev-parse HEAD` del árbol canónico | 40 hex | coincide con el commit desplegado |
| `legacy_manifest_sha256` | `sha256sum src/v2/legacy-routes.json` | 64 hex | coincide con el archivo del árbol desplegado |
| `rollback_plan_sha256` | recibo de HG-07 (ensayo) | 64 hex | el plan referido existe y fue ensayado |
| `indexable_flag` | el valor **con el que se construyó** el deployment | `true` / `false` | el HTML servido coincide (si no, `TARGET_MISMATCH`) |
| `window` | decisión de la ventana | duración | ≤ la ventana máxima declarada; nunca «abierta» |
| `rollback_threshold` | `THRESHOLD_SET_ID` de §12 | id | todos los umbrales del conjunto están `READY`, no `DEPENDENCY_PENDING` |

**Reglas de llenado:**

```
1. Un campo vacío invalida la frase entera. No hay campos opcionales.
2. Un `DEPENDENCY_PENDING` en el conjunto de umbrales invalida la frase.
3. El `indexable_flag` NO se elige: se copia del build. Elegirlo es el error
   que produce un sitio indexable verificado con un deployment no indexable.
4. Nadie rellena esto por el owner. La frase la emite él, el día.
```

---

## §3 · C1 · `PRE_SWITCH_CHECK`

### §3.1 · Los ocho prerrequisitos (estado de hoy, no declarado cerrado)

| ID | PRERREQUISITO | EVIDENCIA EXIGIDA | ESTADO HOY | CIERRA CON |
|---|---|---|---|---|
| `PS-01` | Legal | 5 preguntas bloqueantes respondidas + 4 textos publicados | `BLOCKED` — 0/5, 4 placeholders | counsel + `M-07` |
| `PS-02` | Aceptación UX | 14 bloqueantes del contrato de aceptación cerrados | `BLOCKED` | Agent 3 + ingeniería |
| `PS-03` | SEO | `verify:release` verde **sobre el HTML servido**, 9 URLs, canonical | `PARTIAL` | HG-03 + HG-04 |
| `PS-04` | Redirects | 21/21 devuelven 301 al destino de la tabla §5.1 | `PARTIAL` — en código; falta medir en deployment | HG-04 |
| `PS-05` | Analítica | decidido GA4 sí/no; si sí, con consentimiento | `BLOCKED` — `Q-05` | counsel |
| `PS-06` | Disponibilidad | `health/live` y `health/ready` respondiendo | `UNKNOWN` — **no existen** | HG-05 |
| `PS-07` | Fallback de incidente | acto escrito para volver a noindex y a V1, con firmante | `NOT_STARTED` | HG-07 + este protocolo |
| `PS-08` | Ventana y responsable | una persona nombrada con capacidad de ejecutar el rollback | `NOT_STARTED` | owner |

`PS-01`…`PS-08` **no se declaran cerrados aquí**. Este gate no puede cerrarlos.

### §3.2 · Evidencia mínima adicional (nueve puntos del gate)

| # | EVIDENCIA | CÓMO SE COMPRUEBA | HOY |
|---|---|---|---|
| E-1 | release candidate certificado | gate de frontend en PASS sobre el árbol desplegado | `PARTIAL` |
| E-2 | procedencia del build | `build_sha256` + `changeset_sha` + `deployment_id` coinciden entre sí | `NOT_STARTED` — HG-03 |
| E-3 | `health/ready` verde | respuesta 200 con `checks` completos | `UNKNOWN` — HG-05 |
| E-4 | redirects y cabeceras verificados | HG-04: 21/21 y 7/7 | `PARTIAL` |
| E-5 | prerrequisito de backup | `AB-1` con marca temporal < 24 h | `UNKNOWN` — HG-02 |
| E-6 | prerrequisito de rollback | HG-07: `R-1`…`R-5` con resultado escrito | `PARTIAL` |
| E-7 | prerrequisitos legales | `PS-01` + `PS-05` | `BLOCKED` |
| E-8 | observabilidad mínima | HG-01A + HG-01B: las 5 clases emiten | `PARTIAL` |
| E-9 | target de Production confirmado | `EXACT_TARGET` completo y verificado | `DEPENDENCY_PENDING` |

### §3.3 · Regla de la compuerta

```
SI alguno de PS-01…PS-08 está abierto
   O alguna evidencia E-1…E-9 es NOT_STARTED/UNKNOWN/BLOCKED
   → PRE_SWITCH_GATE_OPEN
   → DO_NOT_SWITCH
   → la ventana no se abre. No se abre "a medias". No se abre "para ver".
```

Hoy: **8 de 8 prerrequisitos sin cerrar**. La compuerta está cerrada.

---

## §4 · C2 · `OWNER_AUTHORIZATION_PHRASE`

La plantilla es §1. Sus reglas de validez, sin excepciones:

```
V1  vale sólo para ese deployment_id
V2  vale sólo para esos hashes (build · changeset · legacy manifest · rollback plan)
V3  vale sólo para ese dominio y ese proyecto
V4  vale sólo durante esa ventana
V5  NO autoriza SQL
V6  NO autoriza identity migration
V7  NO autoriza publicación legal distinta de la verificada
V8  NO autoriza otro deployment
V9  si cambia UN hash → AUTHORIZATION_INVALID · WINDOW_DOES_NOT_OPEN
V10 una autorización histórica no se reutiliza
```

**Precedente que fija la forma** (`CH01_A5_2_WINDOW_ARTIFACT_UPDATE_F1.md`): la
autorización anterior no cubría el artefacto actual porque el hash del rollback
había cambiado; la ventana **no se abrió** aunque el resto seguía vigente. Eso es
exactamente lo que este protocolo exige del switch.

**Quién firma:** el owner. **Cuándo:** el día, después del `PRE_SWITCH_CHECK` y
antes del `WINDOW_OPEN`. **Cómo se registra:** la frase completa, literal, con sus
hashes, en el recibo de la ventana. Este documento **no** contiene ninguna firma y
**no** puede sustituirla.

---

## §5 · C3 · `EXACT_TARGET`

```
DOMAIN              chactivo.com            (apex; www lo resuelve el código:
                                             legacyHostRedirect, legacy-routes.ts:77-83)
VERCEL PROJECT      <VERCEL_V2_PROJECT_ID>  — distinto del proyecto de V1 (`pagina-gay.`)
DEPLOYMENT ID       <EXACT_DEPLOYMENT_ID>
SUPABASE REF        uvggszuvxdrdbaaedqyr    (Production; `src/shared/runtime-environment.ts:35`)
CHANGESET SHA       <EXACT_GIT_SHA>
```

**Verificaciones de target, todas obligatorias:**

```
T-1  el proyecto NO es el de V1 (`./.vercel/project.json` de la raíz: `pagina-gay.`)
T-2  el deployment existe y está listo
T-3  el ref de Supabase del build es el de Production — no `lbabocnkvdxjuddbaarn` (QA)
T-4  `RUNTIME_TARGET` no resuelve a `qa` (`runtime-environment.ts:40-60`)
T-5  el dominio que se asigna es el apex, no un preview
```

Un `T-*` en rojo es `TARGET_MISMATCH` → `DO_NOT_SWITCH`.

---

## §6 · C4 · `START_TIMESTAMP`

Todo en **UTC**. Formato `YYYY-MM-DDTHH:MM:SSZ`.

| MARCA | DEFINICIÓN | QUIÉN LA ESCRIBE |
|---|---|---|
| `WINDOW_OPEN` | instante en que se asigna el dominio al deployment V2 | ejecutor |
| `WINDOW_DEADLINE` | `WINDOW_OPEN + window`; al llegar, **la ventana se cierra sola** | aritmética, no criterio |
| `WINDOW_CLOSED` | instante del recibo final (`SWITCH_SUCCESS` / `ROLLED_BACK` / `ABORTED`) | ejecutor |

**Reglas temporales:**

```
TM-1  si WINDOW_CLOSED no existe cuando llega WINDOW_DEADLINE → ABORTED, no "en curso"
TM-2  una ventana vencida no se prorroga: se abre otra, con otra frase
TM-3  ninguna acción se ejecuta fuera de [WINDOW_OPEN, WINDOW_DEADLINE]
TM-4  WINDOW_OPEN es posterior a la firma, nunca anterior
```

---

## §7 · C5 · `CHANGESET_ID`

El `CHANGESET_ID` amarra cinco cosas. Si una no coincide con las otras cuatro, no
hay cambioset: hay un artefacto suelto.

```
git sha                  <EXACT_GIT_SHA>              ← el árbol desplegado
build sha256             <EXACT_BUILD_SHA256>         ← el artefacto construido
deployment id            <EXACT_DEPLOYMENT_ID>        ← lo que Vercel sirve
legacy manifest sha256   <EXACT_LEGACY_MANIFEST_SHA256> ← src/v2/legacy-routes.json
rollback plan sha256     <EXACT_ROLLBACK_PLAN_SHA256> ← el plan ensayado en HG-07
```

```
CH-1  los cinco existen y son verificables sin construir nada
CH-2  el build corresponde al git sha (procedencia, no confianza)
CH-3  el deployment corresponde al build
CH-4  el legacy manifest es el del árbol desplegado, no el de la rama
CH-5  el rollback plan es el ensayado, no uno nuevo
```

`CH-*` en rojo → `HASH_CHANGED` o `DEPLOYMENT_CHANGED` → `DO_NOT_SWITCH`.

---

## §8 · C6 · `ROLLBACK_THRESHOLD`

### §8.1 · Contrato del campo

`rollback_threshold` **no es una frase**: es un `THRESHOLD_SET_ID` que apunta a un
conjunto completo (§12) donde **cada clase** tiene su criterio medible y su
estado. El conjunto no puede contener ningún `DEPENDENCY_PENDING` el día de la
ventana.

```
THRESHOLD_SET_ID = SW-RT-<SW-ID>
Regla: un umbral sin medición disponible NO es un umbral:
       es un `DEPENDENCY_PENDING` y bloquea la apertura.
```

### §8.2 · Lo que no se admite como criterio

```
NO:  "si algo sale mal"           NO:  "si vemos cosas raras"
NO:  "si el equipo lo considera"  NO:  "si hay muchos errores"
SÍ:  número + ventana + forma de medirlo + quién lo mira
```

---

## §9 · C7 · `POST_SWITCH_VERIFY`

Diecinueve comprobaciones, en este orden, dentro de la ventana. Cada una con
resultado escrito; la primera que falle dispara su umbral (§12).

| ID | QUÉ | ESPERADO | MEDICIÓN |
|---|---|---|---|
| `PV-01` | homepage `/` | 200, `index, follow` si el flag es `true` | HTTP + `<meta name="robots">` |
| `PV-02` | 9 URLs del sitemap | 200 y presentes en `sitemap.xml` | las 9 de `public-routes.json` |
| `PV-03` | privadas (`/ajustes`, `/notificaciones`, `/chat/*`, `/perfil`, `/u/*`) | `noindex` | `<meta>` o `X-Robots-Tag` |
| `PV-04` | auth: `/entrar`, `/crear-cuenta`, `/recuperar`, `/restablecer` | 200, sin 5xx | HTTP |
| `PV-05` | onboarding: `/incorporacion` | 200; edad 18+ visible | HTTP + contenido |
| `PV-06` | foto: `photo.readBlurred`, `photo.readOriginal` | no 5xx | HTTP |
| `PV-07` | `/ahora` | 200 (o redirección de sesión coherente, nunca 5xx) | HTTP |
| `PV-08` | `/personas` | idem | HTTP |
| `PV-09` | `/chat/salas` | idem | HTTP |
| `PV-10` | `/chat/privados` | idem | HTTP |
| `PV-11` | `/chat/solicitudes` | idem | HTTP |
| `PV-12` | 21 redirects | 21/21 en 301 al destino de la tabla §5.1 | uno por uno |
| `PV-13` | 7 cabeceras | `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, CORS, `Cache-Control` en assets, `Content-Type` en sitemap/robots | HTTP |
| `PV-14` | `health/live` | 200 | HTTP |
| `PV-15` | `health/ready` | 200 con todos los `checks` | HTTP |
| `PV-16` | errores nuevos | ninguno de clase nueva respecto al pre-switch | log del host |
| `PV-17` | página de error | en español, sin traza | ruta inexistente + excepción |
| `PV-18` | `www` → apex | 301 | HTTP |
| `PV-19` | umbrales | ningún `RT-*` disparado | §12 |

```
PV-01…PV-19 en verde → se puede cerrar como SWITCH_SUCCESS
cualquiera en rojo con su RT-* asociado → ROLLBACK
cualquiera en rojo sin RT-* asociado → ABORTED y decisión del owner
```

---

## §10 · C8 · `CLOSE_WINDOW`

El recibo final, obligatorio, en los tres desenlaces. Se escribe **siempre**,
incluso si la ventana no se abrió.

```
================================================================
RECIBO DE VENTANA — <SW-ID>
================================================================
RESULTADO                SWITCH_SUCCESS | ROLLED_BACK | ABORTED
WINDOW_OPEN              <UTC>
WINDOW_DEADLINE          <UTC>
WINDOW_CLOSED            <UTC>

DEPLOYMENT SERVIDO       <deployment_id o "ninguno">
DOMINIO                  <target_domain o "sin cambio">
INDEXABLE_FLAG           <true|false>
CHANGESET_ID             <...>

RESULTADOS DE VERIFICACIÓN
  PV-01 … PV-19          <PASS/FAIL por ítem>
  UMBRALES DISPARADOS    <RT-* o "ninguno">

DECISIÓN
  ROLLBACK_EJECUTADO     <SÍ/NO>
  MOTIVO                 <código de §11 o "n/a">
  ESTADO FINAL SERVIDO   <deployment V1 anterior | deployment V2>

CONFIRMACIÓN DEL OWNER   <nombre y frase de cierre>
================================================================
```

**Reglas del recibo:**

```
RC-1  sin recibo, la ventana no ocurrió — aunque el sitio esté sirviendo V2
RC-2  un `ROLLED_BACK` exige el motivo con código (§11), no una descripción
RC-3  un `ABORTED` registra qué comprobación impidió abrir
RC-4  el recibo se conserva con los hashes; es la única prueba de lo servido
```

---

## §11 · D · ABORT CONDITIONS

Nueve condiciones. Cada una tiene **un desenlace fijo** y una forma de detección.
No hay interpretación.

| ID | CONDICIÓN | CÓMO SE DETECTA | DESENLACE |
|---|---|---|---|
| `AB-01` | `HASH_CHANGED` | un hash de `CHANGESET_ID` no coincide con el autorizado | `DO_NOT_SWITCH` · `AUTHORIZATION_INVALID` |
| `AB-02` | `DEPLOYMENT_CHANGED` | el deployment servido no es el autorizado | `DO_NOT_SWITCH` (+ `ROLLBACK` si ya se sirvió otro) |
| `AB-03` | `HEALTH_NOT_READY` | `health/ready` ≠ 200 antes de abrir | `DO_NOT_SWITCH` |
| `AB-04` | `PRE_SWITCH_GATE_OPEN` | cualquiera de `PS-01…PS-08` o `E-1…E-9` abierto | `DO_NOT_SWITCH` |
| `AB-05` | `ROLLBACK_PLAN_NOT_VERIFIED` | no hay recibo de HG-07 para `rollback_plan_sha256` | `DO_NOT_SWITCH` |
| `AB-06` | `OWNER_AUTHORIZATION_MISSING` | la frase no existe, está incompleta o le falta la firma | `DO_NOT_SWITCH` |
| `AB-07` | `WINDOW_EXPIRED` | `WINDOW_DEADLINE` alcanzado sin recibo | `ABORTED` (si ya se sirvió V2 → `ROLLBACK`) |
| `AB-08` | `TARGET_MISMATCH` | `T-1`…`T-5` en rojo, o `indexable_flag` ≠ el del build | `DO_NOT_SWITCH` |
| `AB-09` | `POST_DEPLOY_CRITICAL_FAILURE` | cualquier `PV-*` crítico en rojo dentro de la ventana | `ROLLBACK` |

```
AB-01, AB-02, AB-03, AB-04, AB-05, AB-06, AB-08  → DO_NOT_SWITCH  (nada se sirvió)
AB-09                                            → ROLLBACK        (ya se sirve: hay que volver)
AB-07                                            → según haya servido o no
```

**La asimetría, explícita:** las condiciones de antes de abrir **impiden**; la de
después de servir **revierte**. Nunca al revés: no se «abre para comprobar».

---

## §12 · E · MATRIZ DE UMBRALES

Siete clases. `ESTADO` es lo que decide si el conjunto puede usarse el día.

Las siete son las del gate —FRONTEND, DOMAIN, AUTH, DATABASE, PHOTO, HEALTH,
ERROR_RATE— desplegadas en 19 umbrales medibles.

| ID | CRITERIO MEDIBLE | MEDICIÓN | ESTADO HOY |
|---|---|---|---|
| `RT-F-01` | `/` o cualquiera de las 9 URLs ≠ 200 en 2 sondas separadas 30 s | sonda HTTP | `READY` |
| `RT-F-02` | `build_sha256` servido ≠ el autorizado | huella del artefacto | `READY` |
| `RT-F-03` | excepción no atrapada en cliente, cualquier ocurrencia en la ventana | captura de cliente | `DEPENDENCY_PENDING` → **HG-01A** |
| `RT-D-01` | apex sirve V1 después del corte | marcador de build | `READY` |
| `RT-D-02` | `www` no responde 301 al apex | sonda HTTP | `READY` |
| `RT-D-03` | error TLS en apex | sonda TLS | `READY` |
| `RT-D-04` | propagación DNS < 100 % a los 30 min | resolución desde ≥3 resolvers | `DEPENDENCY_PENDING` → `UN-04` (TTL) |
| `RT-A-01` | cualquier 5xx en las 4 rutas de auth | sonda HTTP | `READY` |
| `RT-A-02` | tasa de `AUTH_FAILURES` anómala vs línea base pre-switch | log de servidor | `DEPENDENCY_PENDING` → **HG-01B** |
| `RT-A-03` | el token se emite contra otro ref | `health/ready` (`url_mismatch`) | `DEPENDENCY_PENDING` → **HG-05** |
| `RT-DB-01` | `health/ready` devuelve `db_unreachable` | `health/ready` | `DEPENDENCY_PENDING` → **HG-05** |
| `RT-DB-02` | error 5xx en una ruta de escritura del producto | sonda + log | `DEPENDENCY_PENDING` → **HG-01B** |
| `RT-P-01` | `photo.readBlurred` o `photo.readOriginal` ≠ 200 | sonda HTTP | `READY` |
| `RT-P-02` | foto en `processing` > 10 min | consumidor + estado | `DEPENDENCY_PENDING` → **R-02** |
| `RT-P-03` | `service_role` rechazada | `health/ready` | `DEPENDENCY_PENDING` → **HG-05** |
| `RT-H-01` | `health/live` ≠ 200 en 2 sondas | sonda HTTP | `DEPENDENCY_PENDING` → **HG-05** |
| `RT-H-02` | `health/ready` ≠ 200 | sonda HTTP | `DEPENDENCY_PENDING` → **HG-05** |
| `RT-E-01` | 5xx de servidor > 10 en 5 min | log de servidor | `DEPENDENCY_PENDING` → **HG-01B** |
| `RT-E-02` | una clase de error nueva que no existía antes del switch | log de servidor | `DEPENDENCY_PENDING` → **HG-01B** |

```
UMBRALES_READY               = 7 / 19
UMBRALES_DEPENDENCY_PENDING  = 12 / 19
```

**Consecuencia dura:** un conjunto con 12 de 19 en `DEPENDENCY_PENDING` **no puede
usarse** (§8.1). Hoy la ventana no podría abrirse aunque todo lo demás estuviera
listo — y eso es el protocolo funcionando, no fallando.

---

## §13 · F · SIMULACIÓN `EXAMPLE_ONLY`

Todo lo que sigue es **ficticio**. Ningún valor es un deployment, un hash ni una
autorización. Ningún ID real se usa como si lo fuera.

```
=== VALORES DE EJEMPLO (NO REALES) ===
SW-ID                    SW-2026-EXAMPLE-01
target_domain            EXAMPLE.chactivo.invalid
target_project           EXAMPLE_VERCEL_PROJECT
deployment_id            EXAMPLE_DEPLOYMENT
build_sha256             EXAMPLE_HASH
changeset_sha            EXAMPLE_GIT_SHA
legacy_manifest_sha256   EXAMPLE_LEGACY_MANIFEST_HASH
rollback_plan_sha256     EXAMPLE_ROLLBACK_PLAN_HASH
indexable_flag           false
window                   90m
rollback_threshold       SW-RT-EXAMPLE-01
```

### §13.1 · SIM-1 · la simulación realista (lo que pasaría hoy)

| PIEZA | RECORRIDO | RESULTADO |
|---|---|---|
| 1 `PRE_SWITCH_CHECK` | se leen `PS-01…PS-08`: 0/8 cerrados | **`PRE_SWITCH_GATE_OPEN`** (`AB-04`) |
| 2 `OWNER_AUTHORIZATION_PHRASE` | no se emite: no hay nada que autorizar | — |
| 3 `EXACT_TARGET` | `EXAMPLE_DEPLOYMENT` no existe | `AB-08` |
| 4 `START_TIMESTAMP` | `WINDOW_OPEN` nunca se escribe | — |
| 5 `CHANGESET_ID` | los cinco `EXAMPLE_*` no son verificables | `AB-01` |
| 6 `ROLLBACK_THRESHOLD` | 12/19 `DEPENDENCY_PENDING` | conjunto inválido |
| 7 `POST_SWITCH_VERIFY` | no aplica | — |
| 8 `CLOSE_WINDOW` | `RESULTADO = ABORTED`, motivo `PRE_SWITCH_GATE_OPEN` | recibo emitido |

```
SIM-1 → DO_NOT_SWITCH · WINDOW_DOES_NOT_OPEN · ABORTED(PRE_SWITCH_GATE_OPEN)
```

**Este es el resultado honesto de hoy.** La simulación realista no llega a abrir.

### §13.2 · SIM-2 · el camino completo, ficticio y declarado como tal

Para demostrar que las ocho piezas encajan, se recorre el camino feliz **con
valores inventados**. Que esto pase **no** afirma que el switch esté listo.

| PIEZA | RECORRIDO | RESULTADO |
|---|---|---|
| 1 | `PS-01…PS-08` declarados cerrados **en la ficción** | `PASS` |
| 2 | frase emitida con los `EXAMPLE_*` | `PASS` |
| 3 | `T-1…T-5` verificados en la ficción | `PASS` |
| 4 | `WINDOW_OPEN = 2026-01-01T00:00:00Z` · `DEADLINE = 01:30:00Z` · `CLOSED = 00:47:00Z` | `PASS` |
| 5 | los cinco hashes coinciden (ficción) | `PASS` |
| 6 | conjunto de umbrales completo (ficción) | `PASS` |
| 7 | `PV-01…PV-19` en verde (ficción) | `PASS` |
| 8 | recibo `SWITCH_SUCCESS` | `PASS` |

```
SIM-2 → SWITCH_SUCCESS · WINDOW_CLOSED en +47 min · 0 umbrales disparados
```

### §13.3 · SIM-3 · el hash cambia (la regla que más importa)

```
1. Se emite la frase con build_sha256 = EXAMPLE_HASH
2. Antes de WINDOW_OPEN, el build se reconstruye: EXAMPLE_HASH_2
3. Comprobación al abrir: EXAMPLE_HASH_2 ≠ EXAMPLE_HASH
```

```
SIM-3 → AUTHORIZATION_INVALID · WINDOW_DOES_NOT_OPEN · ABORTED(HASH_CHANGED)
         no se re-emite automáticamente: exige frase nueva del owner
```

```
SIMULATED_WINDOW = PASS   (8/8 piezas recorridas · 3 ramas · 0 ejecuciones)
```

---

## §14 · G · RECIBO DE CIERRE (formato, vacío)

```
================================================================
RECIBO DE VENTANA — SW-2026-EXAMPLE-01            [EJEMPLO]
================================================================
RESULTADO                ABORTED
WINDOW_OPEN              —
WINDOW_DEADLINE          —
WINDOW_CLOSED            2026-01-01T00:00:00Z
DEPLOYMENT SERVIDO       ninguno
DOMINIO                  sin cambio
INDEXABLE_FLAG           false
CHANGESET_ID             EXAMPLE_ONLY
PV-01…PV-19              no evaluados
UMBRALES DISPARADOS      ninguno
ROLLBACK_EJECUTADO       NO
MOTIVO                   PRE_SWITCH_GATE_OPEN (AB-04)
ESTADO FINAL SERVIDO     V1 (sin cambio)
CONFIRMACIÓN DEL OWNER   —
================================================================
```

---

## §15 · H · MATRIZ DE DEPENDENCIAS PENDIENTES

Doce dependencias abiertas. Ninguna se cierra en este gate.

| ID | DEPENDENCIA | TIPO | BLOQUEA | GATE / DUEÑO |
|---|---|---|---|---|
| `DEP-01` | deployment V2 en proyecto Vercel + cabeceras | técnica | `EXACT_TARGET`, `CHANGESET_ID` | **HG-03** · AGENTE_1_CIAN |
| `DEP-02` | 21 redirects y 7 cabeceras medidos en deployment real | verificación | `PS-03`, `PS-04`, `PV-12`, `PV-13` | **HG-04** · AGENTE_4_VERDE |
| `DEP-03` | `health/live` + `health/ready` | técnica | `PS-06`, `E-3`, `PV-14`, `PV-15`, `RT-H-*`, `RT-DB-01`, `RT-A-03` | **HG-05** · AGENTE_2_MORADO |
| `DEP-04` | observabilidad de servidor (5 clases) | técnica | `RT-A-02`, `RT-DB-02`, `RT-E-01`, `RT-E-02`, `PV-16` | **HG-01B** · AGENTE_2_MORADO |
| `DEP-05` | observabilidad de cliente | técnica | `RT-F-03` | **HG-01A** · AGENTE_1_CIAN |
| `DEP-06` | backup con marca temporal (`AB-1…AB-5`) | operativa | `E-5` | **HG-02** · AGENTE_2_MORADO + owner |
| `DEP-07` | ensayo de rollback `R-1…R-5` | operativa | `PS-07`, `E-6`, `AB-05` | **HG-07** · AGENTE_4_VERDE |
| `DEP-08` | **diseño de `IDENTITY_ROLLBACK`** | diseño | **bloquea el switch entero** | sin gate · AGENTE_2_MORADO + owner |
| `DEP-09` | legal: 5 preguntas `LEGAL_P0_BLOCKER` + 4 textos | jurídica | `PS-01` | **counsel** |
| `DEP-10` | aceptación UX: 14 bloqueantes | producto | `PS-02` | AGENTE_3_NARANJA |
| `DEP-11` | SEO verificado + decisión de analítica | mixta | `PS-03`, `PS-05` | HG-03/04 + counsel (`Q-05`) |
| `DEP-12` | `deployment_id` anterior y TTL del DNS | operativa | `AB-02`, `RT-D-04` | owner (`UN-03`, `UN-04`) |

```
OPEN_DEPENDENCIES = 12
```

### §15.1 · `IDENTITY_ROLLBACK` y el veredicto del switch

```
IDENTITY_ROLLBACK_STATUS = NOT_DESIGNED
```

No es una nota al pie. El switch público **implica** el acto de identidad: V2
autentica contra Supabase (`runtime-environment.ts`, adaptador de sesión), y
Producción hoy corre Firebase con `supabaseAuthMounted: false` (`R-13`). Sin
`M-04`, V2 publicado **no deja entrar a nadie**. Con `M-04`, el corte no tiene
vuelta atrás diseñada (`RB-07` no existe).

Las dos ramas son malas, y por eso:

```
PUBLIC_SWITCH_BLOCKED = YES
motivo: la ventana, tal como el producto la necesita, incluye un acto de
        identidad irreversible y sin estrategia certificada (DEP-08).
        No se inventa rollback de identidad para desbloquear.
```

`DEP-08` es la única dependencia que **no tiene gate asignado**. Es el hallazgo
que este protocolo deja señalado: el switch no se bloquea por SEO ni por cabeceras;
se bloquea porque nadie ha diseñado cómo volver de un cambio de identidad.

---

## §16 · Salida

```
GATE                                 = V2_PUBLIC_SWITCH_WINDOW_PROTOCOL_R1

PROTOCOL_SECTIONS                    = 17

PRE_SWITCH_CHECK_DEFINED             = YES
OWNER_AUTHORIZATION_TEMPLATE_DEFINED = YES
EXACT_TARGET_DEFINED                 = YES
START_TIMESTAMP_DEFINED              = YES
CHANGESET_ID_DEFINED                 = YES
ROLLBACK_THRESHOLD_DEFINED           = YES
POST_SWITCH_VERIFY_DEFINED           = YES
CLOSE_WINDOW_DEFINED                 = YES

ABORT_CONDITIONS_DEFINED             = 9
ROLLBACK_THRESHOLD_CLASSES           = 7
ROLLBACK_THRESHOLDS_TOTAL            = 19
POST_SWITCH_CHECKS                   = 19
PRE_SWITCH_PREREQUISITES             = 8   (PS-01 … PS-08)
PRE_SWITCH_EVIDENCE                  = 9   (E-1 … E-9)

UMBRALES_READY                       = 7 / 19
UMBRALES_DEPENDENCY_PENDING          = 12 / 19

SIMULATED_WINDOW                     = PASS   (8/8 piezas · SIM-1 ABORTED · SIM-2 ficticio · SIM-3 HASH_CHANGED)

REAL_PUBLIC_SWITCH_EXECUTED          = NO
OWNER_SIGNATURE_USED                 = NO
FUTURE_VALUES_FILLED                 = 0

OPEN_DEPENDENCIES                    = 12
IDENTITY_ROLLBACK_STATUS             = NOT_DESIGNED
PUBLIC_SWITCH_BLOCKED                = YES   (DEP-08)

PRODUCTION_CHANGED                   = NO
VERCEL_CHANGED                       = NO
DNS_CHANGED                          = NO
SQL_EXECUTED                         = NO
APPROVED_CHANGED                     = NO
DEPLOY                               = NO
```

### §16.1 · Lo que este protocolo deja dicho

**Dicho:** la ventana tiene ocho piezas, nueve condiciones de aborto con desenlace
fijo, diecinueve comprobaciones y un recibo obligatorio en los tres desenlaces.
La autorización nombra los hashes y muere si uno cambia. **La ventana no
construye**: sirve un artefacto que ya existe y ya fue verificado.

**Dicho también, y es lo incómodo:** hoy la simulación realista **no abre**. Ocho
prerrequisitos sin cerrar, doce de diecinueve umbrales sin medición disponible, y
un acto de identidad irreversible que nadie ha diseñado cómo deshacer.

**No dicho, a propósito:** ningún valor futuro. No hay deployment, no hay hash, no
hay firma y no hay fecha. La plantilla de §1 se entrega vacía y así debe quedarse
hasta el día.

```
VEREDICTO: V2_PUBLIC_SWITCH_WINDOW_PROTOCOL_READY
```

**STOP.**
