# V2 · HUECOS CRÍTICOS SIN DUEÑO — PROPIEDAD Y HANDOFF (R1)

**Gate:** `V2_PRODUCTION_RELEASE_UNOWNED_CRITICAL_GAPS_OWNERSHIP_AND_HANDOFF_R1`
**Agente:** AGENTE 3 NARANJA — PRODUCT GOVERNANCE / RELEASE ARCHITECTURE / HANDOFF
**Modo:** `READ_ONLY DESIGN_AND_OWNERSHIP_CLOSURE` · **Fecha:** 2026-10-30 · HEAD `f2d9d7d1`
**Autoridad:** `V2_PRODUCTION_LAUNCH_OPERATIONAL_RUNBOOK_R1.md`

```
NO se implementó nada. NO se cambió Production. NO se tocó Vercel.
NO SQL. NO deploy. NO se tocó v2-integration/approved/. NO Git.
```

---

## §0 · Método: buscar dueño antes de declarar huérfano

La regla del gate es la correcta y este documento la aplicó al pie de la letra:
**antes de escribir `UNOWNED`, buscar evidencia de propiedad anterior.** El
resultado es incómodo y hay que decirlo primero.

### §0.1 · Corrección al documento que este gate toma como autoridad

El runbook declaró siete huecos «sin dueño» mirando **el registro de riesgos y
el runbook**, no el repositorio. Al mirar el repositorio, **dos de los siete ya
tenían dueño y estaban resueltos**:

| HUECO | LO QUE DECÍA EL RUNBOOK | LO QUE DICE LA EVIDENCIA | EFECTO |
|---|---|---|---|
| **Host de V2** | `UN-05` «host definitivo de V2: `UNKNOWN`» · §4.2 «elegir host es una decisión abierta» | `DEC-INFRA-01 = RESOLVED_VERCEL` — **decidido por el owner el 2026-10-27**. Destino: **Vercel** con runtime de servidor. `V2_VERCEL_DEPLOYMENT_DIVERGENCE_R1.md` §2 | el host **no** es una decisión pendiente. Lo pendiente es una **tarea**: `VERCEL_BUILD_MIGRATION_NOT_APPLIED` |
| **21 redirects legacy** | `S-10` «0 implementados en V2» · `BLOCKED` | **Los 21 están implementados en código** (`src/v2/legacy-routes.json`, `src/v2/legacy-routes.ts`, `src/server.ts:57-81`) **y probados** (`src/test/seo-redirect-preservation.test.ts`, 325 líneas) | `S-10` del runbook es **falso** y queda retirado |

**Por qué el runbook se equivocó, para no repetirlo:** buscó los redirects en
`vercel.json` (donde están en V1) y en `src/routes` (donde no están en ninguno de
los dos), y no en `src/v2/**`, que es donde V2 los puso porque un CDN no puede
emitir `410` ni excluir las rutas reales de V2. Buscó el host en los documentos de
lanzamiento y no en el registro de decisiones del asistente, que es donde se tomó.

**Consecuencia sobre este documento:** el runbook sigue siendo la autoridad de
**secuencia**; deja de serlo en `UN-05`, `S-10` y §4.2, que este gate supersede
con medida.

### §0.2 · Vocabulario de propiedad

| CLASIFICACIÓN | SIGNIFICADO |
|---|---|
| `TRULY_UNOWNED` | no hay artefacto, ni dueño, ni norma previa |
| `ALREADY_OWNED` | existe dueño **y** artefacto verificado; el hueco era del runbook, no del proyecto |
| `PARTIALLY_OWNED` | existe parte (norma, módulo o ensayo) y falta lo que la vuelve operativa |
| `SUPERSEDED` | el hueco dejó de aplicar |
| `NOT_ACTUALLY_REQUIRED` | se creía necesario y no lo es |
| `BLOCKED` | hay diseño y el efecto está bloqueado por un tercero nombrado |

---

## §1 · Veredicto de propiedad de los siete

| # | HUECO | CLASIFICACIÓN | EVIDENCIA DE PROPIEDAD PREVIA | QUÉ FALTA |
|---|---|---|---|---|
| 1 | Monitorización de errores | `PARTIALLY_OWNED` | `src/lib/error-capture.ts` (captura + expansión de stack) · `src/server/assistant/observability.ts` (catálogo cerrado, allowlist, sink) · `ASSISTANT_OBSERVABILITY_PRIVACY_SPEC_R1.md` (política de PII) | dueño del **sitio entero**, sink, alertas, retención, y dos políticas de PII que hoy se contradicen |
| 2 | Backup probado | `PARTIALLY_OWNED` | `CH01_A5_2_AUTHORIZED_STEP2_PREFLIGHT_REPORT.md:299-317` §12 `NOT_READY` + `STEP2_PREFLIGHT_BACKUP_NOT_READY` + acción del owner escrita | mecanismo conocido, marca temporal, procedimiento y **un** restore medido |
| 3 | Host de V2 | **`ALREADY_OWNED`** | `DEC-INFRA-01 = RESOLVED_VERCEL` (2026-10-27) · `V2_VERCEL_DEPLOYMENT_DIVERGENCE_R1.md` C-1…C-6 + T-1…T-5 | nada que decidir: queda ejecutar la migración de build |
| 4 | 21 redirects legacy | **`ALREADY_OWNED`** | `src/v2/legacy-routes.json` (41 reglas) · `legacy-routes.ts` · `server.ts:57-81` · `seo-redirect-preservation.test.ts` (20 pruebas, incluye «ningún destino cae en 404») | residuo distinto: **7 reglas de cabecera** que nunca estuvieron en código |
| 5 | Health endpoint | `TRULY_UNOWNED` | `grep -r "health\|readiness"` en `src/`: **0** rutas, 0 specs | todo: contrato, ruta, alerta |
| 6 | Ventana / firma del switch | `PARTIALLY_OWNED` | `CH01_A5_2_WINDOW_ARTIFACT_UPDATE_F1.md:82-96` — protocolo real con `project_ref`, `migration_sha256`, `rollback_sha256`, `window`, `deadline` y la regla «si el hash cambia, la ventana no se abre» | una instancia para el **switch público**, con target y umbral de rollback |
| 7 | Ensayo de rollback | `PARTIALLY_OWNED` | `R2_1_QA_ROLLBACK_RESULTS.json` → `result: PASS_LOCAL_ISOLATED_ROLLBACK_EQUIVALENT` (2026-10-22) · `CH01_A5_2_…:288` §11 `NOT_PERFORMED` | frontend y dominio sin ensayo; **identidad sin diseño**; nada ensayado en el target |

```
UNOWNED_CRITICAL_ITEMS_BEFORE = 7
TRULY_UNOWNED_AFTER           = 1
ALREADY_OWNED                 = 2
PARTIALLY_OWNED               = 4
SUPERSEDED                    = 0
BLOCKED                       = 0
                             ---
                               7
```

**Y el número que de verdad importa:** tras esta asignación,
`ITEMS_WITHOUT_OWNER = 0`. La categoría desaparece porque cada hueco tiene ahora
dueño y gate — no porque se haya maquillado la clasificación.

---

## §2 · GAP 1 · MONITORIZACIÓN DE ERRORES

### §2.1 · Reconstrucción: qué hay hoy

| PLANO | QUÉ EXISTE (medido) | QUÉ NO |
|---|---|---|
| Proveedor de observabilidad | **ninguno** — 0 coincidencias de Sentry / Datadog / LogRocket | cualquier sink externo o alerta |
| Captura de errores de cliente | `src/lib/error-capture.ts:65-70` — `error` y `unhandledrejection` se registran **en memoria**, TTL 5 s | persistencia: el error se pierde si nada lo consume |
| Serialización de error | `describeError` expande stack + cadena de `cause` hasta **5 niveles** y **8.000 caracteres** (`error-capture.ts:15-32`) | política de PII para esa salida |
| Errores de servidor | `console.error` en `server.ts:35` (h3 tragado), `server.ts:130` (catch general), `start.ts:12` (middleware), `__root.tsx:44` | destino: «el log del host» — y el host todavía no existe |
| Error boundary | `__root.tsx:43-54,98` — `errorComponent` en español, sin traza al usuario | reporte del error al servidor desde el boundary |
| Log del endpoint de foto | `handler.ts:65` → `deps.log ?? (() => {})`; `server.ts:123` llama **sin** `log` | **en producción no emite ni un evento** |
| Log del asistente | `observability.ts` — 13 eventos, allowlist por tipo, JSON por línea | (el asistente está **apagado**) |
| Logs de Vercel / Supabase | disponibles en sus paneles, retención no verificada | acceso programático y retención documentada |
| **Dos políticas de PII en conflicto** | spec del asistente: *«No se registran stack traces»*, sólo `errorFingerprint` (`ASSISTANT_OBSERVABILITY_PRIVACY_SPEC_R1.md:109-110`) | `error-capture.ts` hace **exactamente lo contrario** en todo el sitio |

**El hallazgo que ordena este gap:** el código tiene **dos reglas incompatibles**
para el mismo registro. Una dice «hash del stack, nunca el stack»; la otra expande
hasta 8.000 caracteres de stack con rutas absolutas. Ninguna de las dos es del
sitio entero. Eso es lo que hay que resolver, no «instalar Sentry».

### §2.2 · Requisitos mínimos P0 (cinco clases, sin proveedor de pago)

| CLASE | QUÉ ES | HOY | DÓNDE SE ENGANCHA |
|---|---|---|---|
| `FRONTEND_RUNTIME_ERRORS` | excepción no atrapada en el navegador | capturada, **sin salida** | `error-capture.ts:65-70` |
| `SERVER_ERRORS` | 5xx del render o del servidor | `console.error` con stack expandido | `server.ts:35,130` · `start.ts:12` |
| `AUTH_FAILURES` | rechazo de sesión o token | **no instrumentado** | adaptador de sesión |
| `PHOTO_PROCESSING_FAILURES` | foto que no llega a `ready` | **no instrumentado en producción** (`log` es no-op) | `handler.ts:65` + `server.ts:123` |
| `CRITICAL_BACKEND_FAILURES` | `BACKEND_NOT_READY`, gate cerrado | el estado **existe** en el manifiesto; no se emite | `src/v2/capability.ts` |

### §2.3 · Qué alerta, qué sólo registra, qué nunca entra

```
ALERTA (despierta a una persona)
  A1  5xx > umbral en ventana corta
  A2  tasa de AUTH_FAILURES anómala (posible corte de sesión global)
  A3  > N fotos en `processing` más de T (es el síntoma de R-02)
  A4  un gate de capacidad pasa a cerrado (BACKEND_NOT_READY)
  A5  aparece en un log algo con forma de secreto (sk-, service_role, JWT)

SÓLO REGISTRA
  4xx de validación · rate limit · duraciones · requestId · photo_served ·
  clasificación de error (no el mensaje) · estado del contrato

NUNCA ENTRA EN UN LOG
  contenido de mensajes o de chat · correo · tokens/JWT · cookies · contraseñas
  IP cruda · URLs firmadas u originales de foto · nombre, RUT o teléfono ·
  contenido de pregunta del asistente · stack con rutas absolutas del disco
```

**La decisión que este gap necesita y no puede tomar solo:** ¿se adopta la
política estricta del asistente (`errorFingerprint`, sin stack) para **todo** el
sitio, o se mantiene el stack expandido para SSR porque sin él no se depura? Ambas
son defendibles; son incompatibles. Va como `AS-03` en el handoff.

### §2.4 · Ficha

```
OWNER              AGENTE_4_VERDE  (política y verificación)
                   escritores: AGENTE_1_CIAN (cliente) · AGENTE_2_MORADO (servidor)
GATE_ID            HG-01A / HG-01B
SCOPE              las cinco clases P0; política de PII única; sink = log del host
DEPENDENCIES       HG-03 (proyecto Vercel existe) para el destino; NO para el código
ACCEPTANCE         las 5 clases emiten; A1–A5 definidas con umbral numérico;
                   una sola política de PII aplicada a los dos caminos;
                   ninguna clave ni contenido de usuario en una muestra de log real
MUTATION_CLASS     código (cliente + servidor). No muta Production
AUTHORIZATION      ninguna para escribir código; OWNER_MANUAL para el panel de alertas
ROLLBACK           revertir el commit: la instrumentación es aditiva
PRODUCTION_IMPACT  indirecto: sin esto, `POST_DEPLOY_VERIFIED` no es verificable
PUBLIC_SWITCH_IMPACT  `PS-06` y `PS-07` dependen de esto
```

---

## §3 · GAP 2 · BACKUP PROBADO

### §3.1 · Cinco planos, tres niveles

`BACKUP_EXISTS` ≠ `RESTORE_PROCEDURE_EXISTS` ≠ `RESTORE_TESTED`. Nada se declara
`TESTED` sin una medición.

| PLANO | `BACKUP_EXISTS` | `RESTORE_PROCEDURE_EXISTS` | `RESTORE_TESTED` | EVIDENCIA |
|---|---|---|---|---|
| **Base de datos Supabase** | `UNKNOWN` | `NO` | `NO` | Management API sin token; PITR/plan `desconocido` (`CH01…:301-303`) |
| **Storage** | `UNKNOWN` | `NO` | `NO` | no hay copia documentada; `RB-05` (borrar bucket) **pierde objetos** |
| **Frontend Vercel** | `YES` por construcción (deployments inmutables) | `YES` (volver a un deployment) | `UNKNOWN` | nunca ejercido con un proyecto V2, que aún no existe |
| **Git / fuente** | `YES` para el repo · **`NO` para `approved/`** | `YES` para el repo | — | `approved/` sigue con 0 archivos versionados (`R-07`) |
| **Configuración crítica** | `NO` | `NO` | `NO` | variables del host, DNS, cabeceras y redirects: `P1-10` es `UNKNOWN` |

### §3.2 · Aceptación mínima para Production

```
AB-1  mecanismo identificado (backup diario o PITR) y punto de recuperación
      más reciente con marca temporal < 24 h
AB-2  procedimiento escrito: pasos exactos, quién lo ejecuta, cuánto tarda,
      qué se pierde entre el incidente y el punto de recuperación
AB-3  un restore ejecutado en un destino desechable, con los conteos de fila
      comparados contra el origen
AB-4  ventana de retención declarada, y si es menor que la retención legal
      pendiente (`D-MOD-06` 24/12 meses), queda escrito como riesgo abierto
AB-5  backup manual inmediatamente antes de cualquier paquete SQL de M-05
```

`AB-3` es el único que distingue «hay backup» de «se puede volver». Sin `AB-3`,
`RESTORE_TESTED = NO` y el runbook no puede prometer `RB-04`.

### §3.3 · Ficha

```
OWNER              AGENTE_2_MORADO  (procedimiento y verificación)
                   OWNER_MANUAL      (paneles: es el único con acceso)
GATE_ID            HG-02
SCOPE              los cinco planos; AB-1…AB-5
DEPENDENCIES       credencial de panel del owner; `SUPABASE_ACCESS_TOKEN` (hoy ausente)
ACCEPTANCE         AB-1…AB-5 con marca temporal y conteos; `RESTORE_TESTED` pasa a YES
                   sólo con AB-3 medido
MUTATION_CLASS     lectura + un restore en destino desechable. **No** en Production
AUTHORIZATION      OWNER_MANUAL para leer paneles; gate propio para el restore de prueba
ROLLBACK           no aplica (no se muta Production)
PRODUCTION_IMPACT  habilita `M-05` y `RB-04`
PUBLIC_SWITCH_IMPACT  sin esto, ningún rollback de datos es prometible
```

**Lo que no se hace aquí:** no se ejecuta backup ni restore.

---

## §4 · GAP 3 · HOST DE V2

### §4.1 · Reconciliación de los cinco artefactos

| ARTEFACTO | QUÉ ES | QUÉ MANDA |
|---|---|---|
| `vercel.json` (raíz) | SPA de V1: `outputDirectory: dist`, rewrite a `/index.html` | describe **V1**, no V2 |
| `v2-integration/approved/` | build SSR de V2; **sin** `vercel.json`, **sin** `firebase.json` | describe V2 y no declara host |
| proyecto Vercel actual | `pagina-gay.` → `prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk`, sirve la raíz | sirve **V1** hoy |
| salida de build V1 | `dist/` (SPA estático) | V1 |
| salida de build V2 | `.output/` con `wrangler.json` (`cloudflare-module`) | V2 **divergente** del destino decidido |
| decisión del owner | `DEC-INFRA-01 = RESOLVED_VERCEL` (2026-10-27) | **manda sobre los cinco anteriores** |

### §4.2 · Las tres arquitecturas, sin elegir (ya elegido)

| OPCIÓN | PROS | RIESGOS | REDIRECTS | CABECERAS | ENV | ROLLBACK | CUTOVER |
|---|---|---|---|---|---|---|---|
| **A · mismo proyecto Vercel** | un solo proyecto; cero provisioning | publica V2 sobre el dominio legacy **al desplegar**; pierde V1 en el acto; mezcla `dist` y build output | los 21 quedan **duplicados**: `vercel.json` (V1) + código (V2) | hereda las 7 | mismas variables para dos apps | vuelta al deployment anterior, pero el dominio ya cambió | **no hay cutover**: el deploy *es* el switch |
| **B · proyecto Vercel nuevo con root `approved/`** ← **DECIDIDO** | V1 intacto; preview paralelo; cutover = asignar dominio; rollback = reasignar dominio | hay que fijar preset `nitro: vercel`; crear proyecto; instalar Bun o equivalente (C-3) | los 21 viven **sólo** en código — no hay doble fuente | **hay que declararlas**: `approved/` no tiene `vercel.json` | variables propias de V2 | limpio: volver a V1 = reasignar dominio | es un acto explícito, no un efecto colateral |
| **C · otra plataforma (Cloudflare…)** | el artefacto **ya existe** tal cual | modelo de secretos, límites y KV distintos; contradice `DEC-INFRA-01` | igual que B (código) | `_headers` en vez de `vercel.json` | bindings, no variables | depende del host | depende del host |

```
HOST_DECISION_REQUIRED = NO
```
`DEC-INFRA-01 = RESOLVED_VERCEL` cerró la decisión. Lo que queda es
`VERCEL_BUILD_MIGRATION_NOT_APPLIED`, y sus cambios ya están enumerados y **no
ejecutados** (`V2_VERCEL_DEPLOYMENT_DIVERGENCE_R1.md` §3).

**Un cambio que el documento de divergencia no recoge y este gate añade:** en la
opción B, `approved/` **debe declarar las 7 reglas de cabecera** en su propio
`vercel.json`. Hoy no las declara porque el artefacto es de Cloudflare
(`.output/public/_headers`), que deja de producirse con el preset `vercel` (C-5).
Sin eso, el sitio pierde `X-Frame-Options`, `X-Content-Type-Options`,
`Referrer-Policy`, `X-XSS-Protection` y el CORS que V1 sí tiene.

### §4.3 · Ficha

```
OWNER              AGENTE_1_CIAN   (build: `vite.config.ts`, `package.json`)
                   OWNER_MANUAL    (crear el proyecto Vercel — C-2)
GATE_ID            HG-03
SCOPE              preset `nitro: vercel`, salida `.vercel/output`, `approved/vercel.json`
                   con las 7 cabeceras, instalación de Bun (C-3)
DEPENDENCIES       ninguna externa para el build; cuenta Vercel del owner para C-2
ACCEPTANCE         T-1…T-5 del documento de divergencia en verde **más**
                   `.vercel/output/config.json` existe y `wrangler.json` no;
                   una preview sirve `/` con 200 y `X-Frame-Options` presente
MUTATION_CLASS     código + configuración de despliegue. No muta Production
AUTHORIZATION      OWNER_MANUAL sólo para crear el proyecto
ROLLBACK           revertir el commit; el artefacto Cloudflare se regenera
PRODUCTION_IMPACT  none hasta que exista un deploy; después, es el vehículo
PUBLIC_SWITCH_IMPACT  es el prerrequisito material del switch
```

---

## §5 · GAP 4 · LOS 21 REDIRECTS LEGACY

### §5.1 · Inventario exacto (21/21) y cobertura en V2

Los 21 son **permanentes (301)** en `vercel.json` (raíz). La columna «en V2» dice
dónde se resuelve **hoy**, en código.

| # | SOURCE | DESTINATION (V1) | ESTADO | RAZÓN SEO | ¿SIGUE? | DESTINO EXISTE EN V2 | EN V2 | ACCIÓN |
|---|---|---|---|---|---|---|---|---|
| 1 | `www.chactivo.com/*` (host) | `chactivo.com/*` | 301 | canónica de host | **SÍ** | sí | `legacyHostRedirect` (`legacy-routes.ts:77-83`) | `KEEP` |
| 2 | `/chat/hablar-primero` | `/chat/principal` | 301 | URL con enlaces entrantes | SÍ | **no** `/chat/principal` · sí `/chat/salas` | → `/chat/salas` | `CHANGE_TARGET` (ya cambiado en V2) |
| 3 | `/chat/hablar-primero/` | `/chat/principal` | 301 | idem | SÍ | idem | normaliza la barra final | `KEEP` |
| 4 | `/chat/mas-30` | `/mas-30` | 301 | segmento con tráfico | SÍ | sí | `mas-30` | `KEEP` |
| 5 | `/chat/mas-30/` | `/mas-30` | 301 | idem | SÍ | sí | normaliza | `KEEP` |
| 6 | `/chat/santiago` | `/santiago` | 301 | geo | SÍ | sí | `santiago` | `KEEP` |
| 7 | `/chat/santiago/` | `/santiago` | 301 | idem | SÍ | sí | normaliza | `KEEP` |
| 8 | `/chat/es-main` | `/es` | 301 | regional | SÍ | sí | `/es` | `KEEP` |
| 9 | `/chat/es-main/` | `/es` | 301 | idem | SÍ | sí | normaliza | `KEEP` |
| 10 | `/chat/br-main` | `/br` | 301 | regional | SÍ | sí | `/br` | `KEEP` |
| 11 | `/chat/br-main/` | `/br` | 301 | idem | SÍ | sí | normaliza | `KEEP` |
| 12 | `/chat/mx-main` | `/mx` | 301 | regional | SÍ | sí | `/mx` | `KEEP` |
| 13 | `/chat/mx-main/` | `/mx` | 301 | idem | SÍ | sí | normaliza | `KEEP` |
| 14 | `/chat/ar-main` | `/ar` | 301 | regional | SÍ | sí | `/ar` | `KEEP` |
| 15 | `/chat/ar-main/` | `/ar` | 301 | idem | SÍ | sí | normaliza | `KEEP` |
| 16 | `/chat-gay-santiago-centro` | `/santiago` | 301 | slug histórico indexado | SÍ | sí | `/santiago` | `KEEP` |
| 17 | `/chat-gay-santiago-centro/` | `/santiago` | 301 | idem | SÍ | sí | normaliza | `KEEP` |
| 18 | `/anonymous-forum` | `/chat/principal` | 301 | foro retirado | SÍ | **no** `/chat/principal` | → `/chat/salas` | `CHANGE_TARGET` (ya cambiado) |
| 19 | `/anonymous-forum/` | `/chat/principal` | 301 | idem | SÍ | idem | normaliza | `KEEP` |
| 20 | `/foro-gay` | `/chat/principal` | 301 | slug con enlaces | SÍ | **no** `/chat/principal` | → `/chat/salas` | `CHANGE_TARGET` (ya cambiado) |
| 21 | `/foro-gay/` | `/chat/principal` | 301 | idem | SÍ | idem | normaliza | `KEEP` |

```
REDIRECTS_INVENTORIED = 21/21
KEEP 18 · CHANGE_TARGET 3 (2, 18, 20 — todos ya resueltos en V2 a /chat/salas)
RETIRE 0 · UNKNOWN 0
SOURCES_COVERED_IN_V2_CODE = 21/21
```

**El único destino roto del mapa de V1 era `/chat/principal`**, una ruta que V2
no tiene. V2 la resolvió por partida doble: redirige los tres orígenes a
`/chat/salas` **y** añade `/chat/principal → /chat/salas` como regla propia.

### §5.2 · El residuo real: no son redirects, son cabeceras

Las **7 reglas de cabecera** de V1 no están en código y no viajan solas:

| REGLA V1 | QUÉ PROTEGE | EN V2 HOY |
|---|---|---|
| `/(.*)` → `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `X-XSS-Protection`, CORS | clickjacking, sniffing, referer | **ausente** (sólo el endpoint de foto pone `nosniff`, `handler.ts:162`) |
| `/assets/(.*)` y `/static/(.*)` → `Cache-Control` | caché de estáticos | depende del host |
| `/sitemap.xml`, `/robots.txt` → `Content-Type`, `Cache-Control` | crawlers | depende del host |
| `/anonymous-chat` → `X-Robots-Tag` | noindex de una ruta retirada | cubierto por el mapa (`/anonymous-chat → /entrar`) |

Se pliegan en `HG-03` (mismo recurso: configuración de despliegue) para no tener
dos escritores sobre la misma superficie.

### §5.3 · Ficha

```
OWNER              AGENTE_4_VERDE  (verificación independiente)
                   escritura de cabeceras: AGENTE_1_CIAN dentro de HG-03
GATE_ID            HG-04
SCOPE              los 21 redirects + las 7 cabeceras, medidos sobre un deployment real
DEPENDENCIES       HG-03 (que exista un deployment V2)
ACCEPTANCE         los 21 devuelven 301 al destino de la tabla §5.1;
                   las 7 cabeceras presentes en una respuesta real;
                   ningún destino del mapa responde 404
MUTATION_CLASS     ninguno (verificación). Las cabeceras se escriben en HG-03
AUTHORIZATION      ninguna: es lectura contra una preview
ROLLBACK           no aplica
PRODUCTION_IMPACT  none
PUBLIC_SWITCH_IMPACT  `PS-04`; un 301 perdido es pérdida permanente de posiciones
```

---

## §6 · GAP 5 · HEALTH / READINESS ENDPOINT

### §6.1 · Contrato mínimo

Dos rutas, dos preguntas distintas. Nunca una sola.

```
GET /api/health/live    → 200 siempre que el proceso responda
                          { status: "ok", build, version, uptimeSeconds }
                          NO consulta ninguna dependencia. Sirve para uptime.

GET /api/health/ready   → 200 si V2 puede servir producto; 503 si no
                          { status: "ready" | "not_ready", checks: {...} }
                          Sí consulta dependencias, con presupuesto de tiempo acotado.
```

### §6.2 · Qué comprueba `ready`, y qué no puede hacer

| DEPENDENCIA | COMPROBACIÓN | SI FALLA |
|---|---|---|
| configuración de entorno | `resolveRuntimeEnvironment` con `target = production` (`runtime-environment.ts:80-110`) | `env_not_resolved` |
| URL de Supabase | la URL es **exactamente** la del ref de Production | `url_mismatch` |
| clave `service_role` | validación local del JWT (rol y `ref`), **sin red** (`photo/route.ts:73-79`) | `service_role_invalid` |
| Supabase PostgREST | una lectura de salud acotada, sin datos de usuario | `db_unreachable` |
| Storage | los 4 buckets del cliente existen (`avatars`, `card-media`, `chat-public`, `chat-private`) | `buckets_missing` |
| contrato | `capabilities.json` carga y es coherente con `contractVersion` | `contract_invalid` |

```
PROHIBIDO EN EL ENDPOINT
  consultar datos privados · crear registros · mutar nada · aceptar escritura
  devolver la clave, su prefijo, su hash o su longitud
  devolver el stack, el mensaje del error del upstream o la URL firmada
  cachearse (siempre `cache-control: no-store`)
  indexarse (`/api/` ya está en `Disallow` del robots generado)
```

**Presupuesto y forma:** cada comprobación con timeout propio; el conjunto
responde en un tiempo acotado y declara `checks` como booleanos. Un `ready` que
tarda más que el timeout no es un `ready`: es `503`.

### §6.3 · Por qué esto no es cosmético

`PS-06` del runbook pide «alguien sabe en < 5 min si está caído» y `S-11` quedó
`UNKNOWN`. Sin `/api/health/live` no hay uptime monitoring posible; sin
`/api/health/ready` **el switch público no tiene criterio de verde**: se estaría
indexando sin poder afirmar que el backend responde.

### §6.4 · Ficha

```
OWNER              AGENTE_2_MORADO
GATE_ID            HG-05
SCOPE              `src/server/health/**` + la línea de despacho en `src/server.ts`
DEPENDENCIES       HG-01B (misma línea de `src/server.ts` — **serializado**)
ACCEPTANCE         live responde 200 sin dependencias; ready responde 503 con
                   `service_role` ausente y 200 con todo; ninguna respuesta
                   contiene un secreto ni se cachea; `/api/health/*` no aparece
                   en el sitemap
MUTATION_CLASS     código
AUTHORIZATION      ninguna
ROLLBACK           revertir el commit
PRODUCTION_IMPACT  ninguna directa; habilita `PS-06`
PUBLIC_SWITCH_IMPACT  criterio de verde del switch
```

---

## §7 · GAP 6 · VENTANA Y FIRMA DEL `PUBLIC_SWITCH`

### §7.1 · El protocolo, calcado de uno que ya se usó

`CH01_A5_2_WINDOW_ARTIFACT_UPDATE_F1.md:71-96` estableció la forma correcta para
una ventana de SQL: la autorización **nombra el hash**, y si el hash cambia, la
ventana **no se abre**. Eso mismo se aplica al switch, con otro target.

### §7.2 · Plantilla exacta

```
AUTORIZO V2 PUBLIC_SWITCH — WINDOW <SW-YYYYMMDD-N>
target_domain         = chactivo.com
target_project        = <proyecto Vercel de V2>
deployment_id         = <id del deployment que se va a servir>
build_sha256          = <hash del artefacto construido>
changeset_sha         = <git sha del árbol canónico>
legacy_manifest_sha256= <sha256 de src/v2/legacy-routes.json>
rollback_plan_sha256  = <sha256 del plan de vuelta>
indexable_flag        = true
window                = <duración máxima>
rollback_threshold    = RT-01..RT-07 (runbook §6.1)
```

**Regla de validez, sin excepciones:**

```
1. La frase vale SÓLO para ese deployment_id y esos hashes.
2. Si un hash cambia, la ventana no se abre y hay que re-emitirla.
3. Una frase histórica no autoriza un switch futuro. Ni ésta, ni la de CH-01.
4. La frase no autoriza nada más: ni SQL, ni migración de identidad, ni publicación legal.
```

### §7.3 · Las ocho piezas del protocolo

| PIEZA | CONTENIDO |
|---|---|
| `PRE_SWITCH_CHECK` | `PS-01…PS-08` cerrados con evidencia; `health/ready` en 200; `verify:release` en verde sobre la preview; backup con marca temporal |
| `OWNER_AUTHORIZATION_PHRASE` | la plantilla de §7.2, firmada por el owner |
| `EXACT_TARGET` | dominio + proyecto + `deployment_id` |
| `START_TIMESTAMP` | hora de inicio en UTC y ventana máxima |
| `CHANGESET_ID` | `changeset_sha` + hash del build + hashes de los manifiestos |
| `ROLLBACK_THRESHOLD` | los siete `RT-*`; se dispara con **uno** |
| `POST_SWITCH_VERIFY` | 9 URLs del sitemap en 200 e indexables; privadas en `noindex`; 21 redirects vivos; `health/ready` en 200; cero errores nuevos |
| `CLOSE_WINDOW` | estado final escrito: qué quedó servido, qué se revirtió, quién firma el cierre |

```
PUBLIC_SWITCH_SIGUE_SIENDO_EL_ULTIMO_PASO = SÍ (D-LAUNCH-03)
```

### §7.4 · Ficha

```
OWNER              AGENTE_3_NARANJA  (autoría del protocolo)
                   OWNER_MANUAL      (firma)
GATE_ID            HG-06
SCOPE              el protocolo escrito y su plantilla; nada más
DEPENDENCIES       `PS-01…PS-08`; HG-05 para el criterio de verde; HG-07 para el ensayo
ACCEPTANCE         la plantilla existe, con la regla de hash y las ocho piezas;
                   una ventana simulada (sin ejecutar) recorre las ocho
MUTATION_CLASS     documentación
AUTHORIZATION      ninguna para escribir; la firma es del owner, en el gate del switch
ROLLBACK           no aplica
PRODUCTION_IMPACT  none
PUBLIC_SWITCH_IMPACT  es el acto mismo
```

---

## §8 · GAP 7 · ENSAYO DE ROLLBACK

### §8.1 · Cinco rollbacks, siete estados

| TIPO | `DESIGNED` | `TESTABLE` | `TESTED` | `UNSAFE_AFTER_USER_CREATION` | ESTADO |
|---|---|---|---|---|---|
| **FRONTEND** | SÍ (volver a un deployment) | SÍ | **NO** — no hay proyecto V2 | NO | `DESIGNED_NOT_TESTED` |
| **DOMAIN** | PARCIAL (reasignar dominio; TTL `UNKNOWN`) | SÍ, en un hostname no productivo | NO | NO | `DESIGNED_NOT_TESTED` |
| **BACKEND** | SÍ (`R2_*_ROLLBACK.sql` por paquete) | SÍ | **local aislado** | NO | `TESTED_LOCAL_ONLY` |
| **DATABASE** | SÍ | SÍ | `PASS_LOCAL_ISOLATED_ROLLBACK_EQUIVALENT` (2026-10-22) | NO | `TESTED_LOCAL_ONLY` |
| **IDENTITY** | **NO** | `UNKNOWN` | NO | **SÍ** | **`NOT_DESIGNED`** |

Dos precisiones que evitan falsas esperanzas:

1. **`TESTED_LOCAL_ONLY` no es `TESTED`.** El ensayo de `R2_1` corrió en un
   PostgreSQL 17.11 desechable, sobre un clon, con `production_connections: 0`, y
   su propio recibo limita la afirmación: `claim_limit: "SQL/RLS/privilege proof
   only"`. Prueba que el rollback **es correcto**; no que **funcione en Production**.
2. **`CH01_A5_2_…:285-292` §11 dice `NOT_PERFORMED`** para el rollback de ese
   paquete: no había plan que ejecutar. Es el precedente exacto de lo que pasa
   cuando se ensaya tarde.

### §8.2 · `IDENTITY_ROLLBACK` no puede declararse imposible

```
IDENTITY_ROLLBACK_STATUS = NOT_DESIGNED
```
No es `NOT_AVAILABLE`. La diferencia importa: `NOT_DESIGNED` es un estado del
trabajo; `NOT_AVAILABLE` sería una afirmación sobre el mundo, y **no hay evidencia
para hacerla**. Lo que se sabe:

- Producción **hoy** corre Firebase con `supabaseAuthMounted: false` (`R-13`).
- Volver atrás después de `M-04` exige que las identidades creadas en Supabase
  tengan camino de vuelta, o que exista una ventana declarada de no retorno.
- Ninguna fuente mide el volumen de identidades a migrar (`UN-06`).

**Lo que hay que diseñar, y es diseño, no implementación:**

```
D-1  coexistencia: ¿pueden convivir Firebase y Supabase durante la ventana?
D-2  si no: ¿dónde está la marca de «después de este instante no hay vuelta»?
D-3  qué pasa con una identidad creada en Supabase durante la ventana si se revierte
D-4  qué se hace con sus datos asociados (fotos, perfiles, mensajes)
D-5  quién decide revertir, y con qué evidencia
```

### §8.3 · Qué debe ensayarse antes del switch

| # | ENSAYO | DÓNDE | CRITERIO |
|---|---|---|---|
| `R-1` | despliegue canario de V2 y vuelta al anterior | preview | el rollback tarda menos que la ventana declarada |
| `R-2` | repuntar un hostname **no productivo** al deployment anterior | DNS de prueba | el TTL real coincide con el declarado |
| `R-3` | apagar el consumidor de foto y volver a encenderlo | preview + QA | la cola no pierde eventos |
| `R-4` | ejecutar un `R2_*_ROLLBACK.sql` en un clon desechable | local | hash del post-estado igual al pre-estado |
| `R-5` | **diseñar** `IDENTITY_ROLLBACK` y ensayarlo con 3 cuentas | proyecto Supabase desechable | las 3 cuentas sobreviven al viaje de ida y vuelta |

### §8.4 · Ficha

```
OWNER              AGENTE_4_VERDE  (diseño del ensayo y evidencia)
                   OWNER_MANUAL      (entornos desechables y paneles)
GATE_ID            HG-07
SCOPE              R-1…R-5; el diseño de `IDENTITY_ROLLBACK` (D-1…D-5)
DEPENDENCIES       HG-03 (para R-1), HG-02 (para R-4 con backup), diseño de identidad
ACCEPTANCE         cinco ensayos con resultado escrito; `IDENTITY_ROLLBACK_STATUS`
                   pasa de `NOT_DESIGNED` a `DESIGNED_NOT_TESTED` como mínimo
MUTATION_CLASS     sólo entornos desechables y previews. **Cero** Production
AUTHORIZATION      OWNER_MANUAL para crear los entornos desechables
ROLLBACK           no aplica: el ensayo es el rollback
PRODUCTION_IMPACT  none; es lo que impide improvisar en un incidente
PUBLIC_SWITCH_IMPACT  `PS-07` y `PS-08` dependen de esto
```

---

## §9 · Asignación de propiedad

### §9.1 · Un dueño por hueco

| HUECO | DUEÑO PRINCIPAL | ESCRIBEN | VERIFICA |
|---|---|---|---|
| 1 · Monitorización | `AGENTE_4_VERDE` | `AGENTE_1_CIAN` (cliente) · `AGENTE_2_MORADO` (servidor) | `AGENTE_4_VERDE` |
| 2 · Backup | `AGENTE_2_MORADO` | `AGENTE_2_MORADO` | `OWNER_MANUAL` (acceso) |
| 3 · Host | `AGENTE_1_CIAN` | `AGENTE_1_CIAN` | `AGENTE_4_VERDE` |
| 4 · Redirects | `AGENTE_4_VERDE` | — (ya escrito) | `AGENTE_4_VERDE` |
| 5 · Health | `AGENTE_2_MORADO` | `AGENTE_2_MORADO` | `AGENTE_4_VERDE` |
| 6 · Ventana | `AGENTE_3_NARANJA` | `AGENTE_3_NARANJA` | `OWNER_MANUAL` (firma) |
| 7 · Ensayo | `AGENTE_4_VERDE` | `AGENTE_4_VERDE` | `OWNER_MANUAL` |

### §9.2 · Exclusividad de escritura (regla dura)

Hay **un recurso compartido**: `src/server.ts`. Lo tocan dos gates.

| RECURSO | GATES QUE LO TOCAN | ORDEN OBLIGATORIO |
|---|---|---|
| `src/server.ts` | `HG-01B` (log de servidor) · `HG-05` (despacho de health) | **HG-01B → HG-05**; nunca simultáneos |
| `src/server/photo/handler.ts` | `HG-01B` | único |
| `src/lib/error-capture.ts` | `HG-01A` | único |
| `vite.config.ts` · `package.json` | `HG-03` | único |
| `v2-integration/approved/vercel.json` | `HG-03` (crea) · `HG-04` (verifica, no escribe) | — |
| `src/contracts/**` | **ninguno** | sigue siendo de ingeniería |

**Ningún gate de este documento escribe en `src/contracts/**`, ni en
`v2-integration/approved/` fuera de los archivos nombrados.**

### §9.3 · Prioridad y arranque

| HUECO | PRIORIDAD | ARRANQUE | BLOQUEO |
|---|---|---|---|
| 1 · Monitorización | `P0_PRODUCTION` | `CAN_RUN_NOW` | — |
| 2 · Backup | `P0_PRODUCTION` | `CAN_RUN_NOW` (procedimiento) | `OWNER_AUTH_REQUIRED` para paneles y restore |
| 3 · Host | `P0_PRODUCTION` | `CAN_RUN_NOW` | — |
| 4 · Redirects | `P0_PUBLIC_SWITCH` | `CAN_RUN_NOW` (verificación) | depende de HG-03 para medir |
| 5 · Health | `P0_PUBLIC_SWITCH` | `CAN_RUN_NOW` | serializado tras HG-01B |
| 6 · Ventana | `P0_PUBLIC_SWITCH` | `CAN_RUN_NOW` (autoría) | `OWNER_AUTH_REQUIRED` para ejecutar |
| 7 · Ensayo | `P0_PUBLIC_SWITCH` | `CAN_RUN_NOW` (frontend/dominio) | `OWNER_AUTH_REQUIRED` para identidad |

```
P0_PRODUCTION_GAPS     = 3   (1, 2, 3)
P0_PUBLIC_SWITCH_GAPS  = 4   (4, 5, 6, 7)
P1_GAPS                = 0
POST_LAUNCH            = 0

CAN_RUN_NOW            = 6
DEPENDENCY_BLOCKED     = 1   (2, en su parte de restore/paneles)
OWNER_AUTH_REQUIRED    = 3   (2, 6, 7 en su parte ejecutable)
COUNSEL_REQUIRED       = 0   ninguno de los siete es jurídico
```

---

## §10 · Handoffs listos (no ejecutados)

Ocho gates. **Ninguno se ejecuta aquí.**

### `HG-01A` · Captura de errores en cliente

```
GATE_ID     V2_OBSERVABILITY_CLIENT_CAPTURE_R1
AGENT       AGENTE_1_CIAN
MODE        BOUNDED_IMPLEMENTATION
OWNED       src/lib/error-capture.ts · src/routes/__root.tsx (sólo el wiring)
FORBIDDEN   src/contracts/** · src/server/** · elegir proveedor · desplegar
INPUT       este §2 · ASSISTANT_OBSERVABILITY_PRIVACY_SPEC_R1.md §4-§6
ACCEPTANCE  las 5 clases existen; `FRONTEND_RUNTIME_ERRORS` sale del navegador;
            una sola política de PII (decisión `AS-03`); ninguna PII en la muestra
STOP        si `AS-03` no está decidida, se detiene en el spec y no se instrumenta
```

### `HG-01B` · Captura de errores en servidor + log del endpoint de foto

```
GATE_ID     V2_OBSERVABILITY_SERVER_CAPTURE_R1
AGENT       AGENTE_2_MORADO
MODE        BOUNDED_IMPLEMENTATION
OWNED       src/server.ts · src/server/photo/handler.ts · src/server/photo/route.ts
FORBIDDEN   src/contracts/** · src/lib/error-capture.ts · desplegar
INPUT       este §2.1-§2.3
ACCEPTANCE  `PHOTO_PROCESSING_FAILURES` deja de ser no-op en producción;
            `SERVER_ERRORS` y `CRITICAL_BACKEND_FAILURES` salen al log;
            A1-A5 con umbral numérico escrito
STOP        si el sink exige un proveedor de pago: se detiene y se pide decisión
```

### `HG-02` · Evidencia de backup y restauración

```
GATE_ID     V2_BACKUP_RESTORE_EVIDENCE_R1
AGENT       AGENTE_2_MORADO
MODE        READ_ONLY + DISPOSABLE_RESTORE
OWNED       el procedimiento y el recibo; entornos desechables
FORBIDDEN   Production · cambiar retención · cambiar plan · ejecutar en el sitio vivo
INPUT       CH01_A5_2_AUTHORIZED_STEP2_PREFLIGHT_REPORT.md §12 · este §3
ACCEPTANCE  AB-1…AB-5; `RESTORE_TESTED` sólo pasa a `YES` con AB-3 medido
STOP        sin credencial de panel del owner: se detiene en AB-1 como `UNKNOWN`
```

### `HG-03` · Migración del build a Vercel + cabeceras

```
GATE_ID     V2_VERCEL_BUILD_MIGRATION_R1
AGENT       AGENTE_1_CIAN
MODE        BOUNDED_IMPLEMENTATION
OWNED       vite.config.ts · package.json · v2-integration/approved/vercel.json (nuevo)
FORBIDDEN   src/contracts/** · crear el proyecto Vercel (es OWNER_MANUAL) ·
            asignar el dominio · tocar el vercel.json de la raíz
INPUT       V2_VERCEL_DEPLOYMENT_DIVERGENCE_R1.md C-1…C-6, T-1…T-5 · este §4
ACCEPTANCE  T-1…T-5 verde · `.vercel/output/config.json` existe y `wrangler.json`
            no · las 7 cabeceras declaradas · una preview sirve `/` con 200
STOP        si cambia el contenido de `.output` más allá de las rutas previstas
```

### `HG-04` · Verificación de redirects y cabeceras sobre un deployment real

```
GATE_ID     V2_LEGACY_REDIRECT_HEADERS_VERIFICATION_R1
AGENT       AGENTE_4_VERDE
MODE        READ_ONLY_REMOTE (preview)
OWNED       el recibo de verificación
FORBIDDEN   escribir código · tocar DNS · tocar el dominio de producción
INPUT       este §5 (tabla 21/21) · seo-redirect-preservation.test.ts
ACCEPTANCE  21/21 devuelven 301 al destino de la tabla; 7/7 cabeceras presentes;
            0 destinos en 404
STOP        cualquier 301 perdido: se detiene y no se abre el switch
```

### `HG-05` · Endpoint de health / readiness

```
GATE_ID     V2_HEALTH_READINESS_ENDPOINT_R1
AGENT       AGENTE_2_MORADO
MODE        BOUNDED_IMPLEMENTATION
OWNED       src/server/health/** · la línea de despacho en src/server.ts
FORBIDDEN   src/contracts/** · consultar datos privados · crear registros
INPUT       este §6
ACCEPTANCE  live 200 sin dependencias; ready 503 y 200 según el estado real;
            ninguna respuesta con secreto; no cacheable; fuera del sitemap
STOP        si el contrato no permite validar `service_role` sin red
```

### `HG-06` · Protocolo de la ventana del switch público

```
GATE_ID     V2_PUBLIC_SWITCH_WINDOW_PROTOCOL_R1
AGENT       AGENTE_3_NARANJA
MODE        DOCUMENTATION_ONLY
OWNED       el protocolo y la plantilla
FORBIDDEN   ejecutar el switch · firmar por el owner · tocar dominio o DNS
INPUT       CH01_A5_2_WINDOW_ARTIFACT_UPDATE_F1.md:82-96 · este §7
ACCEPTANCE  las 8 piezas escritas; la regla de hash vinculante; una ventana
            simulada (sin ejecutar) recorre las ocho
STOP        si `PS-01…PS-08` no están cerrados: se escribe la plantilla y no se abre nada
```

### `HG-07` · Ensayo de rollback

```
GATE_ID     V2_ROLLBACK_REHEARSAL_R1
AGENT       AGENTE_4_VERDE
MODE        DISPOSABLE_ENVIRONMENTS_ONLY
OWNED       el recibo de los cinco ensayos y el diseño de `IDENTITY_ROLLBACK`
FORBIDDEN   Production · QA con datos reales · cambiar configuración del sitio vivo
INPUT       R2_1_QA_ROLLBACK_RESULTS.json · CH01_A5_2_…:285-292 · este §8
ACCEPTANCE  R-1…R-5 con resultado escrito; `IDENTITY_ROLLBACK_STATUS` ≥
            `DESIGNED_NOT_TESTED`; D-1…D-5 respondidas por escrito
STOP        `IDENTITY_ROLLBACK` no puede cerrarse como «imposible»: si no hay
            diseño, se detiene como `NOT_DESIGNED`, no como `NOT_AVAILABLE`
```

---

## §11 · Salida

```
GATE                                = V2_PRODUCTION_RELEASE_UNOWNED_CRITICAL_GAPS_OWNERSHIP_AND_HANDOFF_R1

UNOWNED_CRITICAL_ITEMS_BEFORE       = 7

TRULY_UNOWNED_AFTER                 = 1    (health endpoint)
ALREADY_OWNED                       = 2    (host · redirects)
PARTIALLY_OWNED                     = 4    (monitorización · backup · ventana · ensayo)
BLOCKED                             = 0
SUPERSEDED                          = 0
ITEMS_WITHOUT_OWNER_AFTER_ASSIGNMENT = 0

GATES_DESIGNED                      = 8    (HG-01A, HG-01B, HG-02 … HG-07)

P0_PRODUCTION_GAPS                  = 3
P0_PUBLIC_SWITCH_GAPS               = 4
P1_GAPS                             = 0

CAN_RUN_NOW                         = 6
DEPENDENCY_BLOCKED                  = 1
OWNER_AUTH_REQUIRED                 = 3
COUNSEL_REQUIRED                    = 0

IDENTITY_ROLLBACK_STATUS            = NOT_DESIGNED

HOST_DECISION_REQUIRED              = NO   (DEC-INFRA-01 = RESOLVED_VERCEL, 2026-10-27)
REDIRECTS_INVENTORIED                = 21/21
SOURCES_COVERED_IN_V2_CODE           = 21/21
RESIDUAL_GAP                         = 7 reglas de cabecera (plegadas en HG-03)

RUNBOOK_CORRECTIONS                 = 2   (UN-05 host · S-10 redirects)

PRODUCTION_CHANGED                  = NO
VERCEL_CHANGED                      = NO
SQL_EXECUTED                        = NO
APPROVED_CHANGED                    = NO
GIT_CHANGED                         = NO
DEPLOY                              = NO
```

### §11.1 · Lo que este gate deja dicho

**Dicho:** la categoría `UNOWNED_CRITICAL_ITEMS` desaparece, y desaparece con
dueño, gate, aceptación y stop por hueco. Dos de los siete nunca fueron huérfanos:
el host estaba **decidido** desde el 2026-10-27 y los 21 redirects estaban
**escritos y probados**. El único hueco que de verdad no tenía nada es el endpoint
de salud.

**Dicho también:** el hallazgo que ningún registro tenía — el sitio tiene **dos
políticas de PII incompatibles** en el mismo registro (`error-capture.ts` expande
stack; la spec del asistente lo prohíbe), y el endpoint de foto **no emite un solo
evento en producción** porque su `log` es un no-op en el host.

**No dicho, a propósito:** fechas. Y no se elige proveedor de pago, no se ejecuta
backup, no se ensaya nada y no se firma ninguna ventana.

```
VEREDICTO: V2_PRODUCTION_RELEASE_UNOWNED_CRITICAL_GAPS_OWNERSHIP_AND_HANDOFF_READY
```

**STOP.**
