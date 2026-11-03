# V2 · RIESGOS ABIERTOS ANTES DEL LANZAMIENTO — REGISTRO ÚNICO (R1)

**Gate:** `V2_PRELAUNCH_OPEN_RISKS_CONSOLIDATION_R1`
**Rol:** AGENTE 3 NARANJA — PRODUCT / GOVERNANCE / RELEASE READINESS
**Modo:** `READ_ONLY / DOCUMENTATION ONLY` · **Fecha:** 2026-10-29 · HEAD `f2d9d7d1`

```
NO SQL. NO backend. NO Production. NO deploy. NADA IMPLEMENTADO.
NINGUNA DECISIÓN DEL OWNER REABIERTA. NINGUNA DEUDA POST-LAUNCH CONVERTIDA EN P0.
SIN PORCENTAJE GLOBAL: 16 riesgos contados, cada uno con evidencia.
```

---

## §0 · Qué NO se reabre

Estas están **cerradas** y no aparecen como riesgo en este registro:

`D-LAUNCH-01` (re-registro, no migración de cuentas) · `D-LAUNCH-02` (sin modo
invitado) · `D-LAUNCH-03` (el switch es el último paso) · `D-LAUNCH-04` (ruta que no
puede cumplir no se anuncia) · `D-IDENTITY-PROVIDER = OWNER_DECIDED_SUPABASE` ·
`LEG-PREM-01` y `LEG-HET-01` (`DEFER`) · `O10` (`REPLACE`) · `D-ACCDEL-03` y
`D-PHOTO-DERIV-01` (de ingeniería) · `D-07 = B`, `D-LEG-01`, `D-LEG-02 = B`,
`D-LEG-04`, `D-LEG-05 = B` · las 67 decisiones de `§A` del registro canónico.

**Medido hoy, no por memoria:** `capabilities.json` tiene **102** operaciones —
**2 `CERTIFIED_AVAILABLE`** (`photo.readBlurred`, `photo.readOriginal`),
53 `AVAILABLE_AFTER_BOUNDED_FIX`, 32 `NOT_IMPLEMENTED_YET`, 15 `NOT_NEEDED_V2`,
`remoteCertification: false`.

**Cómo se cuentan las clases.** Cada riesgo lleva **una** clase primaria —la que lo
define— y las demás sólo si además bloquean algo distinto. La tabla de §3 muestra el
cruce para que nada quede escondido. `P0_BLOCKER` = impide declarar V2 lista para el
switch. `PRODUCTION_BLOCKER` = el artefacto no puede operar en producción sin riesgo de
datos, legales o servicio. Un bloqueo de proceso (versionado, deriva de contrato) es P0
pero **no** de producción.

---

## §1 · Los riesgos, uno por uno

### `R-01` · AUTH_REMOTE_QA

```
DESCRIPTION      No existe identidad de prueba en QA ni ejecución remota del flujo de
                 sesión. El adaptador de sesión está escrito; lo que falta es autorización
                 para crear usuarios y un QA alcanzable.
OWNER            Ingeniería (adaptador) + owner (autorización `createUser` con service_role)
CURRENT_STATUS   BLOCKED_PENDING_AUTHORIZATION · 0 llamadas remotas ejecutadas
BLOCKER_CLASS    QA_BLOCKER
DEPENDENCY       AUTH-QA-CREATEUSER · canal SQL de QA (se pega a mano)
NEXT_GATE        V2_AUTH_SESSION_QA_EXECUTION_R1
P0_BLOCKER       YES
PRODUCTION_BLOCKER NO   (la parte de producción de auth es R-13)
EVIDENCE         V2_AUTH_SESSION_QA_EXECUTION_PLAN_R1.md §Veredicto (4 motivos medidos) ·
                 V2_AUTH_ONBOARDING_ELIGIBILITY_QA_INTEGRATION_PREFLIGHT_R1.md
                 (AUTH_SESSION_QA_CERTIFIABLE = NO) · V2_OWNER_REAL_PENDING_DECISIONS_COMPACT_R1.md §5
```

### `R-02` · PHOTO_PROCESSOR

```
DESCRIPTION      Entre `photo_activate` y `photo_set_derivative` no hay nadie: 0
                 consumidores de `pg_notify`. La foto puede quedarse en `processing` para
                 siempre; sin foto `ready` no hay elegibilidad, y sin elegibilidad no hay
                 onboarding completo.
OWNER            Ingeniería
CURRENT_STATUS   BLOCKED · productor medido y listo, sin puente
BLOCKER_CLASS    ENGINEERING_BLOCKER
DEPENDENCY       R-13 (backend vivo) · R-01 (sesión)
NEXT_GATE        V2_PHOTO_PRODUCER_IMPLEMENTATION_R1
P0_BLOCKER       YES
PRODUCTION_BLOCKER YES
EVIDENCE         V2_PHOTO_UPLOAD_PRODUCER_BACKEND_PREFLIGHT_R1.md §Veredicto
                 («entre photo_activate y photo_set_derivative no hay nadie») ·
                 V2_AUTH_ONBOARDING_ELIGIBILITY_QA_INTEGRATION_PREFLIGHT_R1.md (ONBOARDING_GATE = GAP)
```

### `R-03` · ACCOUNT_DELETION_AMD13

```
DESCRIPTION      Dos claves ajenas impiden el efecto de la decisión `D-LEG-05 = B` sobre
                 la cuenta de un menor confirmado. `AMD-13` debe hacer `profile_id`
                 nullable y ajustar las dos FK. El diseño está aprobado; la enmienda no.
OWNER            Ingeniería
CURRENT_STATUS   ENGINEERING_PENDING (derivado) · diseño READY
BLOCKER_CLASS    ENGINEERING_BLOCKER
DEPENDENCY       R-13 · `R-09` (borrado físico de la foto)
NEXT_GATE        V2_AMD_13_FK_ENMIENDA_R1
P0_BLOCKER       NO     (la baja de cuenta no está en el camino del primer switch)
PRODUCTION_BLOCKER NO
EVIDENCE         V2_D_LEG_05_OWNER_DECISION_APPLIED_R1.md:247,254,257,280
                 («AMD-13 — dos FKs que impiden el efecto»)
```

### `R-04` · MODERATION_QA

```
DESCRIPTION      El runbook R2 de moderación está listo y su suite local dio 91/91, pero
                 no se ha ejecutado nada en remoto: faltan P1 (QA correcto), P2
                 (autorización de `createUser`), P3 (texto legal) y P4 (ventana sin uso).
OWNER            Ingeniería + owner (P2)
CURRENT_STATUS   READY_NOT_EXECUTED · 0 ejecuciones remotas
BLOCKER_CLASS    QA_BLOCKER
DEPENDENCY       R-01 (identidades) · R-10/R-11 (texto legal de aceptación)
NEXT_GATE        V2_MODERATION_R2_QA_EXECUTION_R1
P0_BLOCKER       NO     (se necesita para operar, no para abrir)
PRODUCTION_BLOCKER NO   (sin superficie de moderación publicada)
EVIDENCE         V2_MODERATION_R2_QA_EXECUTION_RUNBOOK_R1.md §10 (P1–P4 pendientes) y §11
```

### `R-05` · CHAT_MAGIC_FIDELITY

```
DESCRIPTION      La fidelidad visual con el prototipo está verificada con capturas y 820
                 pruebas en verde, pero es PARTIAL: participantes, contadores y algún
                 estado dependen de datos que el contrato `2.0.0-design.2` no expone.
                 Lo que falta es contrato, no diseño.
OWNER            Producto + ingeniería
CURRENT_STATUS   PARTIAL
BLOCKER_CLASS    PRODUCT_BLOCKER
DEPENDENCY       operaciones de `rooms.*` / `people.*` (R-14)
NEXT_GATE        V2_CHAT_CONTRACT_EXPOSURE_R1
P0_BLOCKER       NO
PRODUCTION_BLOCKER NO
EVIDENCE         V2_CHAT_MAGIC_PATTERNS_FIDELITY_RECOVERY_R1.md §7-§8 (estado final PARTIAL)
```

### `R-06` · ASSISTANT_PRODUCT_TRUTH_ALIGNMENT

```
DESCRIPTION      KB v2 aplicada (35 entradas) y política alineada con la KB; el endpoint
                 está implementado y APAGADO, falla cerrado. Siguen abiertas `AS-01`
                 (anclaje texto vs id) y `AS-02` (proveedor), y el proveedor no está
                 integrado. No hay promesa publicada que el asistente incumpla.
OWNER            Owner (AS-01, AS-02) · ingeniería (integración)
CURRENT_STATUS   READY / FEATURE OFF
BLOCKER_CLASS    PRODUCT_BLOCKER
DEPENDENCY       AS-01, AS-02
NEXT_GATE        ASSISTANT_PROVIDER_INTEGRATION_R1 (post-lanzamiento)
P0_BLOCKER       NO
PRODUCTION_BLOCKER NO
EVIDENCE         V2_LANDING_ASSISTANT_PRODUCT_TRUTH_CAPABILITY_ALIGNMENT_R1.md §Veredicto
                 (CAPABILITIES_CERTIFIED = 2, MANIFEST_CHANGED = NO) ·
                 V2_LANDING_ASSISTANT_POLICY_KB_V2_ALIGNMENT_R1.md
```

### `R-07` · GIT_CANONICAL_VERSIONING

```
DESCRIPTION      `v2-integration/approved/` sigue con 0 archivos versionados: un clon del
                 repositorio parece completo y no lo es. Hay un candidato preparado (+12:
                 6 del árbol, 6 de la opción A) sin commit, y un escritor concurrente
                 activo en `approved/`.
OWNER            Ingeniería (decisión de re-freeze) + humano antes del commit
CURRENT_STATUS   CANDIDATE_PREPARED · COMMIT_CREATED = NO
BLOCKER_CLASS    GOVERNANCE_BLOCKER
DEPENDENCY       aprobación del re-freeze a 372 · árbol estable
NEXT_GATE        V2_CANONICAL_FRONTEND_GIT_COMMIT_R1
P0_BLOCKER       YES    (criterio de salida 7)
PRODUCTION_BLOCKER NO
EVIDENCE         V2_CANONICAL_FRONTEND_GIT_CANDIDATE_PREPARATION_R1.md §Salida
                 (COMMIT_CREATED = NO, PUSH = NO) · [[approved/ no está en Git]]
```

### `R-08` · CONTRACT_DRIFT

```
DESCRIPTION      `delivery/CONTRACTS.sha256` no reconoce las operaciones que `approved`
                 certifica. Certificar más sobre un contrato desalineado multiplica el
                 error. Es el único paso que no depende de backend.
OWNER            Ingeniería
CURRENT_STATUS   KNOWN_OPEN
BLOCKER_CLASS    GOVERNANCE_BLOCKER
DEPENDENCY       ninguna externa
NEXT_GATE        V2_CONTRACT_FREEZE_REALIGN_R1
P0_BLOCKER       YES    (criterio de salida 4)
PRODUCTION_BLOCKER NO
EVIDENCE         V2_CANONICAL_FRONTEND_GIT_CANDIDATE_PREPARATION_R1.md §Salida
                 (CONTRACT_DRIFT = KNOWN_OPEN) · V2_PRELAUNCH_CRITICAL_PATH_R1.md P0-02
```

### `R-09` · DEPLOY_DRIFT

```
DESCRIPTION      `approved` no tiene pipeline de despliegue; lo que se despliega desde
                 este repositorio es la build V1 (`vercel.json` → `dist`). El baseline de
                 Producción y los paquetes aplicados no se reconcilian solos, y no se puede
                 verificar sin red qué build sirve hoy chactivo.com.
OWNER            Ingeniería
CURRENT_STATUS   NOT_VERIFIABLE_OFFLINE · pipeline de V2 inexistente
BLOCKER_CLASS    DEPLOY_BLOCKER
DEPENDENCY       R-07, R-08, R-14
NEXT_GATE        V2_CANONICAL_DEPLOY_PIPELINE_R1
P0_BLOCKER       YES    (criterio de salida 7)
PRODUCTION_BLOCKER NO
EVIDENCE         V2_PRELAUNCH_CRITICAL_PATH_R1.md P0-21 («approved no tiene pipeline») ·
                 V2_LEGAL_OWNER_DATA_TECHNICAL_RECONCILIATION_R2.md §5 (LIVE_BUILD = NOT_VERIFIABLE_OFFLINE)
```

### `R-10` · LEGAL_OWNER_DATA

```
DESCRIPTION      Los tres datos del responsable: `OI-01` llegó completo pero PROVISIONAL
                 (persona natural, Santiago, sin sociedad); identificación fiscal y
                 domicilio publicable quedan `LEGAL_COUNSEL_PENDING`. `OI-02` está
                 PARTIAL (8 proveedores, región verificable en 2). Ocho bloques
                 `BLOCKED_BY_OWNER_DATA` en tres borradores.
OWNER            Owner (datos) + abogado (publicabilidad)
CURRENT_STATUS   OI-01 COMPLETE_PROVISIONAL · OI-02 PARTIAL · OI-03 ver R-12
BLOCKER_CLASS    LEGAL_BLOCKER
DEPENDENCY       R-11
NEXT_GATE        V2_LEGAL_DRAFT_REDACTION_WITH_DATA_R1
P0_BLOCKER       YES
PRODUCTION_BLOCKER YES   (no se publica con bloques legales abiertos)
EVIDENCE         V2_LEGAL_OWNER_DATA_OI_01_03_COMPACT_PACKET_R1.md §0-§4 ·
                 V2_LEGAL_OWNER_DATA_TECHNICAL_RECONCILIATION_R2.md §1-§3
```

### `R-11` · LEGAL_COUNSEL

```
DESCRIPTION      Cinco marcas `[[LEGAL_REVIEW]]` abiertas en B1/B2 (identificación del
                 prestador, del responsable, encargados y transferencias, ejercicio de
                 derechos, canal). El dato alimenta el texto; no lo aprueba.
                 `LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES`.
OWNER            Owner (abogacía)
CURRENT_STATUS   OPEN · 0 de 5 revisiones
BLOCKER_CLASS    LEGAL_BLOCKER
DEPENDENCY       R-10
NEXT_GATE        V2_LEGAL_COUNSEL_REVIEW_R1
P0_BLOCKER       YES
PRODUCTION_BLOCKER YES
EVIDENCE         V2_LEGAL_OWNER_DATA_OI_01_03_COMPACT_PACKET_R1.md §5 ·
                 V2_LEGAL_PACKAGE_CONSOLIDATED_R2.md §G
```

### `R-12` · LEGAL_PRIVACY_CHANNEL

```
DESCRIPTION      Responsable humano resuelto (Daniel Falcón atiende), pero no existe el
                 buzón concreto. `D-SUP-02` prohíbe publicar un correo sin buzón
                 verificado y monitoreado. Bloquea los cuatro apartados de contacto.
OWNER            Owner
CURRENT_STATUS   PENDING_SETUP
BLOCKER_CLASS    LEGAL_BLOCKER
DEPENDENCY       ninguna técnica
NEXT_GATE        V2_SUPPORT_CHANNEL_SETUP_R1
P0_BLOCKER       YES
PRODUCTION_BLOCKER YES
EVIDENCE         V2_LEGAL_OWNER_DATA_OI_01_03_COMPACT_PACKET_R1.md §2, §4 ·
                 V2_TERMS_OF_USE_DRAFT_R1.md:362,364
```

### `R-13` · PRODUCTION_SUPABASE_MIGRATION

```
DESCRIPTION      Producción corre **Firebase** (`supabaseAuthMounted = false`) y todo el
                 contrato V2 supone identidad Supabase. La decisión está tomada
                 (`D-IDENTITY-PROVIDER`); falta la migración. Sin ella, certificar
                 operaciones es trabajo a deshacer.
OWNER            Ingeniería (+ ejecución manual del owner sobre Production)
CURRENT_STATUS   MIGRATION_GAP · V2_LIVE_BACKEND_AVAILABLE = NO
BLOCKER_CLASS    ENGINEERING_BLOCKER
DEPENDENCY       canal SQL manual · R-01
NEXT_GATE        V2_PRODUCTION_IDENTITY_MIGRATION_R1
P0_BLOCKER       YES
PRODUCTION_BLOCKER YES
EVIDENCE         CH01_B01_FINAL_END_TO_END_CERTIFICATION.json:67 (`supabaseAuthMounted: false`,
                 `configuredProvider: "firebase"`) · V2_MASTER_IMPLEMENTATION_COVERAGE_AUDIT_R1.md:106,111
```

### `R-14` · PUBLIC_SWITCH

```
DESCRIPTION      El switch no se puede declarar listo: 2 de 102 operaciones certificadas,
                 `remoteCertification: false`, ningún recorrido completo contra backend
                 real, y el contrato de aceptación UX mantiene bloqueantes de copy abiertos.
                 Por decisión `D-LAUNCH-03` es además el último paso, no el primero.
OWNER            Agent 3 (aceptación) + ingeniería
CURRENT_STATUS   NOT_READY
BLOCKER_CLASS    DEPLOY_BLOCKER
DEPENDENCY       R-01 … R-13
NEXT_GATE        V2_PUBLIC_SWITCH_ACCEPTANCE_R1
P0_BLOCKER       YES
PRODUCTION_BLOCKER YES
EVIDENCE         v2-integration/approved/src/contracts/capabilities.json (medido hoy:
                 2 CERTIFIED_AVAILABLE de 102, remoteCertification: false) ·
                 V2_PRELAUNCH_CRITICAL_PATH_R1.md §5 (8 criterios de salida) ·
                 V2_PUBLIC_LAUNCH_UX_ACCEPTANCE_CONTRACT_R1.md
```

### `R-15` · PRODUCTION_STORAGE_BUCKETS *(`AÑADIDO` — defecto activo hoy)*

```
DESCRIPTION      El cliente pide `avatars`, `card-media`, `chat-public` y `chat-private`.
                 En el backend vivo sólo existe `user-media`: las cuatro dan 404
                 `NoSuchBucket`. Las subidas de imagen de chat y de avatar fallan hoy,
                 en V1, antes de cualquier switch.
OWNER            Ingeniería (+ ejecución manual del owner)
CURRENT_STATUS   ACTIVE_DEFECT · 4/4 ausentes
BLOCKER_CLASS    ENGINEERING_BLOCKER
DEPENDENCY       R-13 (misma ventana de ejecución)
NEXT_GATE        V2_PRODUCTION_STORAGE_BUCKETS_R1
P0_BLOCKER       YES
PRODUCTION_BLOCKER YES
EVIDENCE         CH01_B01_FINAL_END_TO_END_CERTIFICATION.json:197,207,283-285
                 (R12: «200 · solo user-media» · R13: «404 NoSuchBucket (4/4)»)
```

### `R-16` · AI_CREDENTIAL_REVOCATION *(`AÑADIDO` — seguridad)*

```
DESCRIPTION      Tres claves de IA estuvieron expuestas en el cliente
                 (OpenAI, DeepSeek, DashScope). Se retiraron del repositorio y del
                 bundle, pero la revocación en el proveedor sigue sin hacerse:
                 `incident_contained: false`. La contención no equivale a revocación.
OWNER            Owner (paneles de los tres proveedores)
CURRENT_STATUS   CONTAINED / NOT_REVOKED
BLOCKER_CLASS    GOVERNANCE_BLOCKER
DEPENDENCY       acceso autenticado del owner a tres dashboards
NEXT_GATE        V2_AI_CREDENTIAL_REVOCATION_VERIFICATION_R1
P0_BLOCKER       YES
PRODUCTION_BLOCKER YES
EVIDENCE         AI_CREDENTIAL_REVOCATION_STATUS.json (`"incident_contained": false`,
                 motivo: revocación del lado del proveedor exige sesión del owner)
```

---

## §2 · Lo que **no** es un riesgo de este registro

No se infla la lista con deuda planificada ni con lo ya decidido:

| ELEMENTO | POR QUÉ NO ENTRA |
|---|---|
| OPIN | `HIDE_UNTIL_READY` por decisión; su ausencia no impide el switch |
| Esencias | Propuesta fuera del contrato |
| Push / VAPID | PWA manifest-only por decisión |
| Álbum / Pase | Propuesta (`socialAlbum = NOT_IMPLEMENTED_YET`) |
| Asistente | Apagado y fail-closed (R-06 sólo registra su alineación) |
| Presencia «Disponibles ahora» | `P-01/P-02/P-03` son `POST_LAUNCH_SAFE` |
| Locales y FAQ | Abierto, pero no bloquea B1–B9 |
| `/hetero`, foro y chat anónimo, Premium, publicidad | `DEFER`/`REPLACE` decididos el 2026-10-29 |

---

## §3 · Cruce de clases (para que nada quede escondido)

| CLASE | RIESGOS | N |
|---|---|---|
| `ENGINEERING_BLOCKER` | R-02, R-03, R-13, R-15 | **4** |
| `QA_BLOCKER` | R-01, R-04 | **2** |
| `LEGAL_BLOCKER` | R-10, R-11, R-12 | **3** |
| `GOVERNANCE_BLOCKER` | R-07, R-08, R-16 | **3** |
| `DEPLOY_BLOCKER` | R-09, R-14 | **2** |
| `PRODUCT_BLOCKER` | R-05, R-06 | **2** |
| **TOTAL** | | **16** |

Cruce que no es clase primaria pero importa: **R-05 depende de contrato** (producto
atascado por ingeniería), **R-04 depende de autorización** (QA atascado por el owner) y
**R-03 depende de R-13** (baja de cuenta atascada por la migración).

**De los 16, cuatro no son P0** — `R-03`, `R-04`, `R-05`, `R-06` — y **ocho son
bloqueos de producción**: los cinco de datos y legales (`R-10`, `R-11`, `R-12`, `R-13`,
`R-15`), más `R-02`, `R-14` y `R-16`. Los demás son P0 de **proceso de release**, no de
operación.

---

## §4 · Quién desatasca qué (sin fechas inventadas)

| ACTOR | RIESGOS QUE SÓLO ÉL PUEDE CERRAR |
|---|---|
| **Owner** | `R-12` (buzón) · `R-16` (revocación) · `R-11` (abogacía) · datos de `R-10` · autorización `createUser` de `R-01` y `R-04` · canal SQL y ejecución manual de `R-13`/`R-15` |
| **Ingeniería** | `R-02` · `R-07` · `R-08` · `R-09` · `R-13` · `R-15` · `R-03` |
| **Abogado** | `R-11` y la publicabilidad de `R-10` |
| **Agent 3** | `R-14` (aceptación) y re-ejecución de `R-01`/`R-04` cuando exista identidad |

**Ninguno de los 16 lo cierra un documento.** Se reparten así: **7 de código** (`R-02`,
`R-03`, `R-07`, `R-08`, `R-09`, `R-13`, `R-15`), **3 sólo del owner** (`R-11`, `R-12`,
`R-16`), **1 de datos + abogado** (`R-10`), **3 de QA y aceptación** (`R-01`, `R-04`,
`R-14`) y **2 de producto** (`R-05`, `R-06`).

---

## §5 · Salida

```
TOTAL_OPEN_RISKS        = 16
P0_BLOCKERS             = 12      (todos menos R-03, R-04, R-05, R-06)
PRODUCTION_BLOCKERS     = 8       (R-02, R-10, R-11, R-12, R-13, R-14, R-15, R-16)
LEGAL_BLOCKERS          = 3       (R-10, R-11, R-12)
QA_BLOCKERS             = 2       (R-01, R-04)
GOVERNANCE_BLOCKERS     = 3       (R-07, R-08, R-16)
ENGINEERING_BLOCKERS    = 4       (R-02, R-03, R-13, R-15)
DEPLOY_BLOCKERS         = 2       (R-09, R-14)
PRODUCT_BLOCKERS        = 2       (R-05, R-06)

OWNER_DECISIONS_PENDING = 0       (P0: ninguna decisión del owner bloquea el lanzamiento)
OWNER_PENDING_TOTAL     = 7       (1 PRE_LAUNCH_USEFUL = S-01 · 6 POST_LAUNCH_SAFE)
OWNER_ACTIONS_REQUIRED  = 6       (buzón · revocación · abogacía · datos · createUser · SQL manual)

CAPABILITIES_CERTIFIED  = 2 / 102 · remoteCertification = false
PUBLIC_SWITCH_READY     = NO
LEGAL_READY             = NO
PRODUCTION_READY        = NO

SQL_EXECUTED = NO · PRODUCTION_CHANGED = NO · DEPLOY = NO · OWNER_DECISIONS_REOPENED = 0

VEREDICTO: V2_PRELAUNCH_OPEN_RISKS_CONSOLIDATION_READY
```

**STOP.**
