# V2 · REGISTRO MAESTRO DE DECISIONES Y AUTORIZACIONES DEL OWNER (R1)

**Gate:** `V2_OWNER_DECISION_AND_AUTHORIZATION_MASTER_REGISTER_R1`
**Agente:** AGENTE 3 NARANJA — PRODUCT GOVERNANCE / RELEASE ARCHITECTURE
**Modo:** `DOCUMENTATION_ONLY / DECISION_RECONCILIATION` · **Fecha:** 2026-10-30 · HEAD `f2d9d7d1`
**Naturaleza:** registro. **No decide nada. No atribuye ninguna decisión sin evidencia documental.**

```
NO ejecutar nada. Ninguna decisión se toma en nombre del owner.
```

---

## §0 · Método y reglas de este registro

### §0.1 · Qué resuelve

Dos errores simétricos, que hasta ahora se corregían a mano:

1. **Subir al owner lo que es de ingeniería** — «¿Sharp o X?», «¿polling o
   `pg_notify`?», «¿qué sintaxis SQL?». Cada uno de esos ya tiene respuesta técnica
   válida y no cambia ninguna promesa al usuario.
2. **Ejecutar sin autorización exacta** — Firebase, Supabase, Vercel, Production, el
   `PUBLIC_SWITCH`. Una autorización cubre **una** operación contra **un** target con
   **un** hash; no se hereda ni se generaliza.

El registro separa ambas cosas y las cuenta.

### §0.2 · Regla de atribución

```
ATR-1  una decisión sólo es DECIDED_OWNER si existe un acto del owner identificable
       (documento con su respuesta, frase transcrita, o registro de decisión).
ATR-2  una recomendación de agente NO es una decisión, aunque el código ya la aplique.
       Se registra su clasificación real.
ATR-3  una suposición de ingeniería («asumimos P-02 = A») NO cierra nada.
ATR-4  lo que ya está decidido no se vuelve a preguntar; se registra y se cierra.
```

### §0.3 · Las ocho clases, y dos matices obligatorios

`DECIDED_OWNER` · `PENDING_OWNER_DECISION` · `TECHNICAL_VALIDATION_REQUIRED_FIRST` ·
`OWNER_EXECUTION_AUTHORIZATION_LATER` · `COUNSEL_DECISION_REQUIRED` ·
`ENGINEERING_DECISION` · `SUPERSEDED` · `NOT_ACTUALLY_A_DECISION`

Dos matices que la taxonomía no cubre y que este registro resuelve **declarándolos**,
no inventando clases nuevas:

| Matiz | Cómo se registra |
|---|---|
| **Un dato del owner no es una decisión** (`OI-01..03`: teléfono, DPO, RUT) | Clase `NOT_ACTUALLY_A_DECISION` con `STATUS = OWNER_INFORMATION_REQUIRED`. El owner debe responder, pero no elige: informa |
| **Trabajo de ingeniería sin elección abierta** (`R-02`, `R-04A`: hay que construirlo, no elegir) | Clase `ENGINEERING_DECISION` con `STATUS = WORK_REQUIRED`. Se registra para que no se confunda con un olvido, no porque exista una alternativa |

### §0.4 · Fuentes reconciliadas

`V2_PUBLIC_SWITCH_WINDOW_PROTOCOL_R1` · `V2_IDENTITY_CUTOVER_ROLLBACK_AND_NO_RETURN_DECISION_FRAMEWORK_R1` ·
`V2_PRODUCTION_RELEASE_UNOWNED_CRITICAL_GAPS_OWNERSHIP_AND_HANDOFF_R1` · `V2_PRODUCTION_LAUNCH_OPERATIONAL_RUNBOOK_R1` ·
`V2_PRODUCTION_IDENTITY_PREFLIGHT_RESULT_INTERPRETATION_PACKET_R1` · `V2_PRODUCTION_IDENTITY_CUTOVER_CANDIDATE_DESIGN_R1` ·
`V2_PRODUCTION_IDENTITY_OWNER_DECISIONS_RECONCILIATION_R1` · `V2_OWNER_PENDING_DECISIONS_CONSOLIDATED_PACKET_R1` ·
`V2_OWNER_REAL_PENDING_DECISIONS_COMPACT_R1` · `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1` ·
`V2_ACCOUNT_DELETION_PRIVACY_OWNER_DECISIONS_APPLIED_R1` · `V1_FIREBASE_HOSTING_AI_CREDENTIAL_EXPOSURE_CONTAINMENT_PREFLIGHT_R1` ·
`AI_INCIDENT_FINAL_STATUS.json` · `AI_CREDENTIAL_REVOCATION_STATUS.json` · documentos de foto, moderación y release.

### §0.5 · Columnas de la matriz

`DECIDE` = quién decide · `PREPARES` = quién produce evidencia · `PREREQ` = qué falta antes ·
`WHEN` = cuándo se pregunta · `QUESTION` = pregunta exacta o `OWNER_QUESTION_NOT_READY` ·
`BP` = bloquea Production · `BS` = bloquea `PUBLIC_SWITCH`.

---

## §1 · INFRAESTRUCTURA Y RELEASE (10)

| ID | ITEM | CLASS | STATUS | DECIDE | PREPARES | PREREQ | WHEN | QUESTION | RISK | BP | BS | EVIDENCE |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `DEC-INFRA-01` | Producción = **Vercel**, proyecto V2 nuevo (root `v2-integration/approved`, Nitro `vercel`) | `DECIDED_OWNER` | DECIDED 2026-10-27 | — | — | — | NUNCA | — | — | N | N | `V2_OWNER_DECISION_REGISTER`, `ASSISTANT_OWNER_DECISION_REGISTER_R1` |
| `REL-01` | `PUBLIC_SWITCH` es el **último** paso | `DECIDED_OWNER` | DECIDED | — | — | — | NUNCA | — | — | N | N | autoridad del protocolo R1 |
| `REL-02` | V1 sigue disponible **antes** del cutover; su deployment es el rollback | `DECIDED_OWNER` | DECIDED | — | — | — | NUNCA | — | — | N | N | `DEC-INFRA-01` |
| `ENG-VERCEL-PRESET` | Preset Nitro, `outputDirectory`, C-1…C-6 | `ENGINEERING_DECISION` | NOT_APPLIED | ingeniería | CIAN | — | NUNCA | — | romper el build | N | Y | `V2_VERCEL_DEPLOYMENT_DIVERGENCE_R1` |
| `ENG-INDEX` | `VITE_PUBLIC_INDEXABLE` es **de build**, no de runtime | `ENGINEERING_DECISION` | DECIDED (medido) | ingeniería | CIAN | — | NUNCA | — | servir noindex con autorización indexable | N | Y | `src/v2/seo.ts:73` |
| `AUTH-VERCEL-PROJ` | **Crear** el proyecto V2 en Vercel | `OWNER_EXECUTION_AUTHORIZATION_LATER` | NOT_STARTED | owner | CIAN | `ENG-VERCEL-PRESET` | tras preset listo | «¿Autorizas crear el proyecto X con root Y bajo el gate Z?» | crear sobre el proyecto de V1 | Y | Y | `DEC-INFRA-01` §3 |
| `AUTH-DOMAIN` | Asignar `chactivo.com` al proyecto V2 | `OWNER_EXECUTION_AUTHORIZATION_LATER` | NOT_STARTED | owner | operación | `VAL-UN03`, `VAL-UN04` | en la ventana | «¿Autorizas asignar el apex exactamente al deployment X?» | perder el rollback | Y | Y | protocolo R1 §5 |
| `AUTH-PUBSWITCH` | Abrir la ventana del `PUBLIC_SWITCH` | `OWNER_EXECUTION_AUTHORIZATION_LATER` | NOT_STARTED | owner | NARANJA (protocolo) | ventana cerrada de `PS-01…PS-08` | al final | plantilla de 10 campos del protocolo | irreversible en identidad | Y | Y | `V2_PUBLIC_SWITCH_WINDOW_PROTOCOL_R1` §1 |
| `VAL-UN03` | Identificar el **deployment anterior** de V1 (rollback) | `TECHNICAL_VALIDATION_REQUIRED_FIRST` | UNKNOWN | operación | operación | acceso al panel | antes de `AUTH-DOMAIN` | `OWNER_QUESTION_NOT_READY` (no es pregunta: es capturar el dato) | rollback sin destino | Y | Y | protocolo R1 §15 `UN-03` |
| `VAL-UN04` | TTL del DNS de `chactivo.com` | `TECHNICAL_VALIDATION_REQUIRED_FIRST` | UNKNOWN | operación | operación | consulta DNS | antes de `AUTH-DOMAIN` | `OWNER_QUESTION_NOT_READY` (dato, no decisión) | rollback con retardo no acotado | N | Y | protocolo R1 §15 `UN-04` |

---

## §2 · IDENTIDAD (12)

| ID | ITEM | CLASS | STATUS | DECIDE | PREPARES | PREREQ | WHEN | QUESTION | RISK | BP | BS | EVIDENCE |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `D-IDENTITY-PROVIDER` | V2 = **Supabase** como autoridad de identidad | `DECIDED_OWNER` | DECIDED | — | — | — | NUNCA | — | — | N | N | `OWNER_DECIDED_SUPABASE` |
| `RE_REGISTER` | Estrategia legacy: **re-registro**, sin migrar identidades | `DECIDED_OWNER` | DECIDED | — | — | — | NUNCA | — | — | N | N | congelado en el candidato |
| `ID-PASS` | `password_migration: FORBIDDEN` | `DECIDED_OWNER` | DECIDED | — | — | — | NUNCA | — | — | N | N | idem |
| `O-02` | Identidad en el **proyecto canónico** (`uvgg…`), no en un slot nuevo | `DECIDED_OWNER` | DECIDED | — | — | — | NUNCA | — | — | N | N | `V2_SUPABASE_SINGLE_PRODUCTION_SINGLE_QA_NORMALIZATION_R1` |
| `O-03` | **No** participación anónima activa en V2 | `DECIDED_OWNER` | DECIDED | — | — | — | NUNCA | — | — | N | N | `NO_ACTIVE_ANONYMOUS_PARTICIPATION`; normas y términos |
| `O-01` | Las **4 cuentas** de `auth.users` de Production quedan `PRESERVE_UNTOUCHED` | `PENDING_OWNER_DECISION` | OPEN — binaria | owner | MORADO | — | **lista, no urgente** | «¿Alguna de las 4 cuentas de `auth.users` de Production es tuya, y aceptas que las 4 queden intocables y sin uso, con error genérico (`INVALID_INPUT`) en caso de colisión?» | colisión silenciosa; `S-01` sin existir | N | N | `…OWNER_DECISIONS_RECONCILIATION_R1` §2 |
| `O-04` | Altas durante la ventana: normal · freeze autorizado · por etapas | `ENGINEERING_DECISION` | DECIDED (operacional) | ingeniería | operación | — | NUNCA | — | confundirlo con decisión del owner | N | N | reconciliación §5 |
| `ID-MODEL` | **Modelo de cutover**: A coexistencia · B sin retorno · C compensación | `TECHNICAL_VALIDATION_REQUIRED_FIRST` | OPEN — `MODEL_C` recomendado **CONDICIONAL** | owner (cuando se pueda preguntar) | MORADO (`M-ID-01`) | `M-M1`, `M-M4`, `M-M5` | tras factibilidad | `OWNER_QUESTION_NOT_READY` | elegir A sin factibilidad demostrada | N | Y | `…NO_RETURN_DECISION_FRAMEWORK_R1` §B/§L |
| `ID-MARKER-DESIGN` | Diseño del `IDENTITY_NO_RETURN_MARKER` (campos, fuente de `new_identity_count`, integridad) | `TECHNICAL_VALIDATION_REQUIRED_FIRST` | DEFINED conceptualmente | ingeniería | MORADO (`M-M8`) | — | NUNCA | — (no es pregunta del owner) | marcador falso | N | Y | framework §H |
| `ID-MARKER-USE` | **Usar** el marcador el día del corte | `OWNER_EXECUTION_AUTHORIZATION_LATER` | NOT_STARTED | owner | operación | `ID-MARKER-DESIGN` **y** `ID-MODEL` resuelto | en la ventana | «¿Autorizas escribir el marcador de no retorno para el deployment X antes de abrir altas públicas?» | declarar no-retorno sin haberlo decidido | N | Y | framework §H/§I |
| `AUTH-M04` | Montar Supabase Auth en Production (`M-04`) | `OWNER_EXECUTION_AUTHORIZATION_LATER` | NOT_STARTED | owner | MORADO | `AUTH-PREFLIGHT`, `AUTH-SQL-EXEC` | tras SQL aplicado | «¿Autorizas `M-04` contra `uvgg…` bajo el gate X?» | la mutación menos reversible | Y | Y | runbook §4.2 `M-04` |
| `ID-RECOVERY` | Recuperación de acceso (`requestRecovery`/`completeRecovery`) **sin cablear** | `ENGINEERING_DECISION` | WORK_REQUIRED | ingeniería | CIAN | SMTP + allowlist (C-06) | NUNCA | — | cuenta perdida = cuenta perdida | N | Y | candidato `C-06` |

**Sobre `ID-MODEL`, textualmente:** `MODEL_C = CONDITIONAL PRODUCT RECOMMENDATION`.
**No es `DECIDED_OWNER`.** `D1 coexistence = TECHNICAL_VALIDATION_REQUIRED_FIRST`.
El marcador está **definido como concepto**; su **uso** exige validación técnica
*primero* y autorización de ejecución *después*. Son dos casillas, no una.

---

## §3 · FOTO (5)

| ID | ITEM | CLASS | STATUS | DECIDE | PREPARES | PREREQ | WHEN | QUESTION | RISK | BP | BS | EVIDENCE |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `PH-PROMISE` | El blur se sirve desde el servidor; el original exige autorización; `invalidated ≠ revoked`; bloquear es `safety_block` | `NOT_ACTUALLY_A_DECISION` | RULE CLOSED | — | — | — | NUNCA | — | — | N | N | contrato + `photo.readBlurred/readOriginal` `CERTIFIED_AVAILABLE`; conducta del reveal certificada |
| `ENG-PHOTO-ENGINE` | **Sharp vs alternativa** · motor de derivado | `ENGINEERING_DECISION` | OPEN (técnica) | ingeniería | MORADO | — | NUNCA | — | — | N | N | `V2_PHOTO_DERIVATIVE_PROCESSOR…R1:43` (`sharp` **no** es dependencia) |
| `ENG-BLUR-V1` | Receta `blur-v1`: ¿se adopta tal cual? | `ENGINEERING_DECISION` | `PROPOSED_ONLY` | ingeniería | MORADO | motor elegido | NUNCA | — | prometer un desenfoque no reproducible | N | N | `NITRO_SHARP_DESIGN.md:37-48` («propuestos») |
| `ENG-R02` | Productor que escuche `pg_notify('photo_processing')` | `ENGINEERING_DECISION` | WORK_REQUIRED (`R-02`, P0) | ingeniería | MORADO | — | NUNCA | — | `processing` terminal ⇒ nadie llega a `eligible` | Y | Y | 0 consumidores medidos |
| `ENG-SERVICE-ROLE` | `SUPABASE_SERVICE_ROLE_KEY` en el runtime de servidor | `ENGINEERING_DECISION` | WORK_REQUIRED | ingeniería | CIAN | alcance de Vercel | NUNCA | — | `/api/photo/*` deniega | Y | Y | candidato `E5`/`F4` |

**Respuesta a la pregunta del gate sobre `blur-v1`:** si `blur-v1` sigue
`PROPOSED_ONLY`, **la parte del owner es 0**. Lo que falta es trabajo de MORADO
(elegir motor y fijar la receta) — no una decisión de producto. Lo único que sí es
de producto es la **promesa** (blur servido por el servidor), y esa ya está cerrada
y no tiene alternativa viva.

**La distinción que el gate pide, explícita:**

```
PRODUCTO   · cómo debe verse y comportarse el blur desde privacidad  → cerrado (PH-PROMISE)
INGENIERÍA · librería, motor, runtime concreto                        → abierto (ENG-*)
```

`Sharp vs alternativa` **no se pregunta al owner**. Sólo subiría si apareciera una
consecuencia real de producto o de coste (p. ej. licencia incompatible), y hoy no
aparece en ninguna fuente.

---

## §4 · OBSERVABILIDAD (3)

| ID | ITEM | CLASS | STATUS | DECIDE | PREPARES | PREREQ | WHEN | QUESTION | RISK | BP | BS | EVIDENCE |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `OBS-01` | **Conflicto de política de PII**: `error-capture.ts` expande stack + `cause` hasta 8.000 caracteres; `ASSISTANT_OBSERVABILITY_PRIVACY_SPEC_R1:109-110` prohíbe stack y mensaje | `TECHNICAL_VALIDATION_REQUIRED_FIRST` | OPEN | (ver abajo) | MORADO + VERDE | inventario de sumideros | tras medición | `OWNER_QUESTION_NOT_READY` | dos políticas en un repo | N | Y | gate de huecos §1; `error-capture.ts:20-40` |
| `AS-03` | Store del **cupo de turnos** del asistente | `ENGINEERING_DECISION` | OPEN (ingeniería) | ingeniería | MORADO | — | NUNCA | — | — | N | N | `ASSISTANT_TURN_RATE_STORE_DECISION_R1`; reclasificado en el packet consolidado §F.2 |
| `AUTH_ENV_QA_OVERRIDE` | Doble llave DEV+flag para QA | `ENGINEERING_DECISION` | IMPLEMENTED | ingeniería | CIAN | — | NUNCA | — | — | N | N | `…AUTH_ENV_QA_OVERRIDE_R1` |

**`OBS-01` — quién produce evidencia primero, y por qué no es del owner todavía:**

La pregunta no es «¿qué política prefieres?». Antes hay un **hecho** que nadie ha
medido: *¿qué línea de log se persiste, dónde, con qué retención y quién la puede
leer?* `error-capture.ts` corre en el navegador (memoria, TTL 5 s), pero
`normalizeCatastrophicSsrResponse` llama `console.error` **en el servidor**, y el
host sí retiene eso. Sin ese inventario, elegir política es elegir a ciegas.

```
PASO 1  MORADO/VERDE: inventario de sumideros (qué persiste, dónde, cuánto, quién lee)
PASO 2  si NO persiste nada con PII  → OBS-01 = ENGINEERING_DECISION (cerrar el conflicto)
        si persiste con PII          → la elección es de ingeniería bajo D-PRIV-01,
                                       salvo que toque plazos de retención → COUNSEL
```

Hoy: `TECHNICAL_VALIDATION_REQUIRED_FIRST`. No se decide.

---

## §5 · SEGURIDAD — FIREBASE (2)

| ID | ITEM | CLASS | STATUS | DECIDE | PREPARES | PREREQ | WHEN | QUESTION | RISK | BP | BS | EVIDENCE |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `SEC-FB-01` | Sitio Firebase `chat-gay-3016f` sirve el deployment del 2026-04-28 con las **3 claves IA** | `TECHNICAL_VALIDATION_REQUIRED_FIRST` | EXPOSURE LIVE, keys **revocadas** | owner (después) | VERDE | 3 dependencias `UNKNOWN` | cuando VERDE cierre | `OWNER_QUESTION_NOT_READY` | tombstone rompe `/__/auth/*` o enlaces de email | N | N | `V1_FIREBASE_HOSTING_…_PREFLIGHT_R1` |
| `SEC-FB-02` | Revocaciones de OpenAI / DeepSeek / DashScope: `owner_reported: OWNER_REVOKED`, **`independently_verified: false`** | `TECHNICAL_VALIDATION_REQUIRED_FIRST` | OPEN — verificación | VERDE | VERDE | acceso de lectura a proveedor | ya | — (el owner **ya actuó**; no se le pregunta) | confiar en una revocación no verificada | N | N | `AI_INCIDENT_FINAL_STATUS.json` |

**Corrección de premisa, dicha sin rodeos:** el gate describe la exposición de
Firebase como «en proceso de preflight por VERDE». **VERDE ya entregó** su preflight
(2026-10-30, 15:00–15:20Z) con recomendación `Option C — tombstone mínimo` y un
verificador probado en negativo. Lo que queda abierto no es el análisis: son **tres
dependencias `UNKNOWN`** que sólo se resuelven con consola (enlaces de acción de
email, usuarios legacy, indexación SEO).

**Y el matiz que cambia la urgencia:** las **cadenas** de las claves siguen públicas
en ese bundle; las **credenciales** están revocadas según el owner
(`PUBLIC_EXPOSURE_CONTAINED`). La exposición viva es de llaves muertas. Por eso no se
le pide al owner «¿deshabilitar o redeploy?» hoy: la pregunta correcta —una sola
operación exacta— todavía no se puede formular.

```
SEC-FB-01   hoy  TECHNICAL_VALIDATION_REQUIRED_FIRST
            después OWNER_EXECUTION_AUTHORIZATION_LATER, para UNA operación:
            «¿Autorizas desplegar el tombstone del manifiesto H al site X bajo el gate Y?»
```

---

## §6 · SUPABASE · SQL · BACKUP (7)

| ID | ITEM | CLASS | STATUS | DECIDE | PREPARES | PREREQ | WHEN | QUESTION | RISK | BP | BS | EVIDENCE |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `ENG-SQL-A1A8` | **Contenido** del candidato: 8 artefactos, índices, RLS, firmas | `ENGINEERING_DECISION` | WRITTEN, NOT_EXECUTED | ingeniería | MORADO | — | NUNCA | — | sobrecarga silenciosa; default ACL | N | N | `…CUTOVER_CANDIDATE_DESIGN_R1` §3.3 |
| `AUTH-PREFLIGHT` | Ejecutar el preflight **read-only** sellado (`86cfe2e6…`) en Production | `OWNER_EXECUTION_AUTHORIZATION_LATER` | SEALED, NOT_EXECUTED | owner | NARANJA (paquete) | frase con ref + hash + ventana + rol | primero de la cola | «¿Autorizas ejecutar el bloque `86cfe2e6…` contra `uvgg…` en modo lectura, en la ventana V, como rol R?» | lectura de datos | Y | Y | `…PREFLIGHT_RESULT_INTERPRETATION_PACKET_R1` §0 |
| `AUTH-SQL-EXEC` | Aplicar A1–A8 en Production | `OWNER_EXECUTION_AUTHORIZATION_LATER` | NOT_STARTED | owner | MORADO | `AUTH-PREFLIGHT` + validación local en negativo | tras preflight | «¿Autorizas aplicar A1–A8 (hash H) contra `uvgg…` bajo el gate G?» | irreversible sin `DATABASE_ROLLBACK` | Y | Y | candidato §9 paso 6 |
| `ENG-HG02` | Procedimiento de backup y restore probado | `ENGINEERING_DECISION` | WORK_REQUIRED | ingeniería | MORADO | `SUPABASE_ACCESS_TOKEN` | NUNCA | — | no hay restore probado | Y | Y | runbook §4.2 `M-02` |
| `AUTH-HG02-EXEC` | Crear destino desechable / abrir panel | `OWNER_EXECUTION_AUTHORIZATION_LATER` | NOT_STARTED | owner | operación | `ENG-HG02` | antes de `AUTH-SQL-EXEC` | «¿Autorizas abrir el destino desechable X y ejecutar el restore de prueba?» | gasto / nuevo proyecto | N | Y | runbook §4.3 |
| `AUTH-HG02-PROD` | **Restore real** en Production | `OWNER_EXECUTION_AUTHORIZATION_LATER` | NOT_STARTED | owner | MORADO | `AUTH-HG02-EXEC` con recibo | sólo si hay incidente | «¿Autorizas restaurar `uvgg…` desde la copia T hasta el punto P?» | pérdida de escrituras posteriores | Y | Y | runbook §8 |
| `ENG-C01` | Canal DDL manual (el owner pega el script) | `ENGINEERING_DECISION` | WORK_REQUIRED | ingeniería | NARANJA | — | NUNCA | — | nadie puede aplicar hotfix en la ventana | Y | Y | `CH01_B01_RLS_HOTFIX_APPLY_BLOCKED_NO_DDL_CHANNEL` |

**La separación que el gate exige, explícita:**

```
el owner NO decide   sintaxis de índices · RLS implementation · detalle de query  → ENGINEERING
el owner SÍ autoriza una mutación exacta de Production, con target + hash + gate → OWNER_EXECUTION_AUTHORIZATION_LATER
```

---

## §7 · LEGAL (9)

| ID | ITEM | CLASS | STATUS | DECIDE | PREPARES | PREREQ | WHEN | QUESTION | RISK | BP | BS | EVIDENCE |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `LC-01` | Plazos de retención de **17 categorías** (`D-07 = B`) | `COUNSEL_DECISION_REQUIRED` | OPEN | counsel | NARANJA | mecanismo de purga (`RETENTION_PURGE = MISSING`) | ya | — (no es del owner) | plazo sin mecanismo | N | Y | packet consolidado §H.4 |
| `LC-02` | Menor confirmado: alcance del borrado más allá de la cuenta | `COUNSEL_DECISION_REQUIRED` | OPEN | counsel | NARANJA | — | ya | — | borrado incompleto | N | Y | `D-LEG-05` |
| `LC-03` | Licitud de conservar un marcador pseudonimizado tras la baja | `COUNSEL_DECISION_REQUIRED` | OPEN | counsel | NARANJA | — | ya | — | atribución sin base | N | Y | retención 24/12 |
| `LC-04` | Revisión final de los **tres textos** antes de publicar | `COUNSEL_DECISION_REQUIRED` | OPEN — **bloquea publicación** | counsel | NARANJA | `OI-01..03` + `AS-02` si hay proveedor | ya | — | publicar sin revisión | N | Y | `LEGAL_COUNSEL_REVIEW_REQUIRED_BEFORE_PRODUCTION = YES` |
| `LC-05` | Qué obligaciones son «estrictamente necesarias» para que `legal_hold` prevalezca | `COUNSEL_DECISION_REQUIRED` | OPEN | counsel | MORADO | — | ya | — | regla no ejecutable (`reason_code` texto libre) | N | Y | añadido por `D-LEG-05` |
| `OI-01` | Teléfono de contacto · DPO · RUT del responsable | `NOT_ACTUALLY_A_DECISION` | `OWNER_INFORMATION_REQUIRED` | owner (informa) | — | — | cuando `LC-04` lo pida | «¿Qué teléfono, DPO y RUT figuran en los textos legales?» | datos inventados | N | Y | `…OI_01_03` packet |
| `OI-02` | Lista real de proveedores y terceros | `NOT_ACTUALLY_A_DECISION` | `OWNER_INFORMATION_REQUIRED` | owner (informa) | NARANJA | 8 proveedores medidos | idem | «¿Confirmas los 8 proveedores medidos, incluido GA4 vivo en V1?» | contradicción «0 cookies» vs GA4 | N | Y | `…TECNICO_R2` |
| `OI-03` | Correo/buzón de contacto real | `NOT_ACTUALLY_A_DECISION` | `OWNER_INFORMATION_REQUIRED` | owner (informa) | — | — | idem | «¿Cuál es el buzón real?» | buzón inexistente publicado | N | Y | packet |
| `ENG-LEGAL-IMPL` | Implementación posterior al consejo: `R-09` (borrado de foto), `AMD-13` (2 FK), `legal_holds.reason_code` | `ENGINEERING_DECISION` | WORK_REQUIRED | ingeniería | MORADO | `LC-01`, `LC-03`, `LC-05` | NUNCA | — | prometer un borrado que falla por FK | Y | Y | packets legales |

**La separación que el gate exige:**

```
COUNSEL_DECISION_REQUIRED        LC-01…LC-05      lo decide una norma, no una preferencia
OWNER_INFORMATION_REQUIRED       OI-01…OI-03      el owner informa; no elige
ENGINEERING_IMPLEMENTATION_AFTER_COUNSEL  ENG-LEGAL-IMPL  se construye cuando el consejo responda
```

Al owner **no se le pide interpretar una norma**.

---

## §8 · PRODUCTO — DECISIONES DEL OWNER (7 · una cerrada el 2026-10-30)

Las siete decisiones reales del paquete compacto (2026-10-29). **`S-01` se cerró el
2026-10-30 con la opción `A`** (§8.1); las otras seis siguen igual.

| ID | ITEM | CLASS | STATUS | DECIDE | PREPARES | PREREQ | WHEN | QUESTION | RISK | BP | BS | EVIDENCE |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `S-01` → **`SUP-NOLOGIN-01`** | ¿Se lanza **sin canal** para quien no puede iniciar sesión? | **`DECIDED_OWNER`** | DECIDED 2026-10-30 — **A** | — | — | — | CERRADA | **A**: no se abre canal público sin login; ayuda honesta y `/faq` mientras `auth.requestRecovery` siga `BACKEND_NOT_READY`; B = `DEFERRED_NOT_SELECTED` | — | N | N | `V2_SUP_NOLOGIN_01_OWNER_DECISION_RECORD_AND_IMPLEMENTATION_HANDOFF_R1` §0 |
| `P-02` | Presencia: ¿global agregada o estricta por sala? | `PENDING_OWNER_DECISION` | OPEN | owner | NARANJA | — | post-lanzamiento | «¿«Disponible» significa estar en cualquier sala (A, ya en código) o sólo en la mía (B, reescribe 3 reglas)?» | B convierte `/ahora` en otro producto | N | N | ídem §1 |
| `P-01` | ¿Vuelve la «disponibilidad» escrita por la persona? | `PENDING_OWNER_DECISION` | OPEN | owner | NARANJA | — | post-lanzamiento | «¿Se recupera el campo de texto libre (B, exige moderación y plazo), un vocabulario cerrado (C) o no se recupera (A)?» | C = directorio de intenciones | N | N | ídem §1 |
| `P-03` | ¿La ciudad se sigue viendo en el panel de `/ahora`? | `PENDING_OWNER_DECISION` | OPEN | owner | NARANJA | — | post-lanzamiento | «¿Mantener la ciudad ahí (A), quitarla sólo del panel (B, cero backend) o quitarla en todas partes (C)?» | A es la más expositiva | N | N | ídem §1 |
| `PW-01` | PWA: ¿`apple-mobile-web-app-capable` en iOS? | `PENDING_OWNER_DECISION` | OPEN | owner | NARANJA | — | post-lanzamiento | «¿Añadir el meta (A), dejarlo (B) o retirar `display:standalone` (C, afecta Android)?» | A cambia la navegación instalada | N | N | ídem §3 |
| `AS-01` | Asistente: ¿el modelo devuelve texto o id? | `PENDING_OWNER_DECISION` | OPEN | owner | NARANJA | — | post-lanzamiento | «¿Anclaje literal actual (A-texto), id compuesto por el servidor (A-id, recomendado) o piezas combinatorias (B)?» | pedirle al modelo copiar un párrafo | N | N | ídem §4 |
| `AS-02` | Asistente: ¿qué proveedor y con qué retención? | `PENDING_OWNER_DECISION` | OPEN | owner | NARANJA | — | post-lanzamiento | «¿Proveedor 1, 2 o 3, con qué cláusula de retención?» | proveedor sin retención declarada | N | N (vía `LC-04`) | ídem §4 |

---

### §8.1 · `SUP-NOLOGIN-01` — decisión registrada

```
OWNER_DECISION  = A
STATUS          = DECIDED_OWNER
DATE            = 2026-10-30
ALIAS           = S-01
OPTION_B        = DEFERRED_NOT_SELECTED
```

No se abre canal público sin login. Quien no puede iniciar sesión recibe ayuda
honesta y `/faq`; la recuperación de contraseña **sólo** se presenta como funcional
cuando `auth.requestRecovery` deje de estar `BACKEND_NOT_READY`.

Cierra el único `OWNER_ACTIONS_REQUIRED_NOW` que tenía el registro. Todo lo demás de
la decisión —superficies, copy, handoffs— vive en
`V2_SUP_NOLOGIN_01_OWNER_DECISION_RECORD_AND_IMPLEMENTATION_HANDOFF_R1.md`.

---

## §9 · MODERACIÓN, PRIVACIDAD Y RETENCIÓN — DECIDIDAS (10)

`D-MOD-01…07 = B/B/B/B/A/B/A`, aplicadas. `D-LEG-05 = B`, aplicada el 2026-10-29.

| ID | CONTENIDO (decisión ya tomada) | CLASS | EVIDENCE |
|---|---|---|---|
| `D-MOD-01` | Owner único que delega en `admin` | `DECIDED_OWNER` | `…OWNER_DECISIONS_APPLIED_R1` |
| `D-MOD-02` | Escalón de sanciones | `DECIDED_OWNER` | idem |
| `D-MOD-03` | Apelación | `DECIDED_OWNER` | idem |
| `D-MOD-04` | Notificaciones | `DECIDED_OWNER` | idem |
| `D-MOD-05` | Automatización sólo pre-publicación; decide una persona | `DECIDED_OWNER` | idem |
| `D-MOD-06` | Retención de moderación **24 / 12 meses** | `DECIDED_OWNER` | idem |
| `D-MOD-07` | Original sólo `owner` | `DECIDED_OWNER` | idem |
| `D-LEG-05` | Menor confirmado: confirma owner/admin, no quien abrió | `DECIDED_OWNER` | `V2_D_LEG_05_OWNER_DECISION_APPLIED_R1` |
| `D-PRIV-01` | `ESSENTIAL_ONLY`: 0 cookies, 0 `localStorage`; sesión por pestaña | `DECIDED_OWNER` | `…COOKIES_RETENTION…R1` |
| `D-07` | Retención: un plazo sólo se publica con revisión jurídica y mecanismo | `DECIDED_OWNER` | packet legal |

**Ninguna se reabre.** `CLOSED_DECISIONS_REOPENED = 0`.

---

## §10 · VISUAL / MAGIC (2)

| ID | ITEM | CLASS | STATUS | DECIDE | PREREQ | QUESTION | EVIDENCE |
|---|---|---|---|---|---|---|---|
| `VIS-OPIN` | **OPIN legacy y Esencias no se activan sin certificación** | `DECIDED_OWNER` | DECIDED | — | certificación | — | 13 decisiones `OWNER_APPROVED`; `baul_cards` = `SUPERSEDED` |
| `VIS-FIDELITY` | Fidelidad visual ordinaria (padding, radius, grid, CSS, descomposición de componentes) | `NOT_ACTUALLY_A_DECISION` | — | CODEX / CIAN | — | — | no aparece como decisión en ninguna fuente; es trabajo de implementación |

**Regla que este registro hace explícita:** sólo se registra una decisión visual
cuando cambia **producto** —mostrar u ocultar una función, conservar o retirar una
capacidad, cambiar una conducta de privacidad—. Padding, radios y rejilla **no
suben al owner**.

---

## §11 · `SUPERSEDED` (4)

| ID | QUÉ ERA | POR QUÉ YA NO ES DECISIÓN |
|---|---|---|
| `SUP-BLK-DEPLOY-02` | `BLK-DEPLOY-02` en el registro maestro de blockers | Superada por implementación |
| `SUP-R13-LABEL` | `NEXT_GATE = V2_PRODUCTION_IDENTITY_MIGRATION_R1` | Etiqueta desactualizada: la supera el gate de diseño del candidato |
| `SUP-MODQA-MARKER` | `BLOCKED_BY_OWNER_DECISION` en el plan R2 de moderación (`:268`) | Era `D-LEG-05`, resuelta el 2026-10-29 (`B`) |
| `SUP-CHAT2-SEAL` | Sello `OWNER_APPROVAL_REQUIRED` de los paquetes archivados del 2026-10-20 | Sello histórico de un paquete archivado; no es decisión vigente |

---

## §12 · `NOT_ACTUALLY_A_DECISION` — el resto (2 ya contados arriba)

| ID | QUÉ ES | CLASE REAL |
|---|---|---|
| `OI-01` / `OI-02` / `OI-03` | Datos que sólo el owner tiene | `OWNER_INFORMATION_REQUIRED` (contados en §7) |
| `PH-PROMISE` | Regla de contrato ya cerrada | Contado en §3 |
| `VIS-FIDELITY` | Trabajo de implementación visual | Contado en §10 |
| `GUARD-AMEND` | Enmienda de la guarda sellada que prohíbe **cualquier** cliente de Supabase en el bundle, incluido el `public-client-key` que el manifiesto congela | **Firma de ingeniería**, no del owner: no cambia ninguna promesa al usuario y la propiedad de seguridad se mantiene |

---

## §13 · `OWNER_ACTIONS_REQUIRED_NOW`

```
OWNER_ACTIONS_REQUIRED_NOW = 0
```

| # | ID | ESTADO | QUÉ PASÓ |
|---|---|---|---|
| ~~1~~ | `SUP-NOLOGIN-01` (`S-01`) | **CERRADA el 2026-10-30** | El owner respondió **A**: no se abre canal público sin login; ayuda honesta y `/faq` mientras la recuperación no sea una capacidad real. Ya no es trabajo suyo |

**Y nada más.** Se revisó explícitamente si algo más califica:

| Candidato | Por qué NO va ahora |
|---|---|
| `O-01` (4 cuentas) | Lista y binaria, pero **no bloquea nada hoy**: `PRESERVE_UNTOUCHED` ya es el comportamiento, y el corte de identidad está parado. Cola, no ahora |
| `P-01`/`P-02`/`P-03`, `PW-01`, `AS-01`, `AS-02` | `CAN_WAIT = YES` en su propio paquete; el asistente está apagado y la presencia no se promete |
| `SEC-FB-01` | La pregunta exacta no se puede formular todavía (3 `UNKNOWN`), y las credenciales ya están revocadas |
| `LC-01…05` | No son del owner: son del consejo |
| `OI-01…03` | Datos, y `LC-04` todavía no los pide |

---

## §14 · `OWNER_AUTHORIZATION_QUEUE`

Ordenada por **dependencia**, no por el ejemplo del gate. Cada fila es una operación
exacta contra un target exacto.

| # | ID | OPERACIÓN EXACTA | POR QUÉ ESTE ORDEN |
|---|---|---|---|
| — | `SEC-FB-01` | Tombstone en el site `chat-gay-3016f` | **Fuera de la cola hoy** (`TVRF`), pero entra en cabeza cuando cierre: es seguridad, no lanza nada |
| 1 | `AUTH-QA-CREATEUSER` | Crear 2 identidades de QA bajo un gate e inventario cerrado | Sin identidad de QA no hay certificación de nada; evidencia ya existe para **un** gate, no en general |
| 2 | `AUTH-QA-PHOTO-C1C2` | Fixtures de foto para batch C1/C2 | Depende de 1 |
| 3 | `AUTH-PREFLIGHT` | Bloque read-only `86cfe2e6…` contra `uvgg…` | Es la única lectura que desbloquea el diff real; todo lo demás se decide con datos que todavía no existen |
| 4 | `AUTH-HG02-EXEC` | Destino desechable + restore de prueba | Independiente de Production; debe estar probado **antes** de tocar esquema |
| 5 | `AUTH-VERCEL-PROJ` | Crear el proyecto V2 (root `v2-integration/approved`) | No toca Production; habilita el despliegue privado |
| 6 | `AUTH-SQL-EXEC` | A1–A8 contra `uvgg…` | Necesita 3 y 4; es la primera mutación de esquema |
| 7 | `AUTH-M04` | Montar Supabase Auth | Necesita 6; es la mutación menos reversible |
| 8 | `AUTH-HG02-PROD` | Restore real | Sólo si hay incidente; debe estar disponible antes del switch |
| 9 | `AUTH-DOMAIN` | Asignar el apex al deployment V2 | Necesita 5, 6, 7 verificados en privado |
| 10 | `ID-MARKER-USE` | Escribir el marcador de no retorno | Justo antes del switch; cambia la promesa |
| 11 | `AUTH-PUBSWITCH` | Abrir la ventana del `PUBLIC_SWITCH` | Último, por decisión `REL-01` |

```
OWNER_AUTHORIZATION_QUEUE_ITEMS = 11
PENDING_OUTSIDE_QUEUE           = 1   (SEC-FB-01, esperando validación)
```

---

## §15 · `ENGINEERING_DECISIONS_NOT_TO_ESCALATE`

Sólo los que **aparecen en fuentes vigentes**. Todos tienen respuesta técnica válida
o la tendrán sin cambiar ninguna promesa al usuario.

| # | TEMA | POR QUÉ NO SUBE AL OWNER |
|---|---|---|
| 1 | Sintaxis SQL exacta, nombres de índices, predicados parciales | No cambia comportamiento visible |
| 2 | Implementación de RLS y `search_path` | Idem |
| 3 | `Sharp` vs alternativa | Es motor, no promesa |
| 4 | Receta `blur-v1` | Idem (la promesa ya está cerrada en `PH-PROMISE`) |
| 5 | Preset Nitro de Vercel y `outputDirectory` | Configuración |
| 6 | `indexable_flag` como valor de build | Consecuencia técnica del contrato |
| 7 | Store del cupo de turnos (`AS-03`) | Fail-closed ya fijado; no decidir todavía es racional |
| 8 | `AUTH_ENV_QA_OVERRIDE` | Doble llave; no cambia Production |
| 9 | Descomposición de componentes React | Arquitectura interna |
| 10 | Valores CSS, radios, rejilla, `padding` | Fidelidad visual (`VIS-FIDELITY`) |
| 11 | Framework y detalle de tests | Idem |
| 12 | `polling` vs `pg_notify` y detalles del productor de foto | Implementación del consumidor; el requisito es «la foto llega a `ready`» |
| 13 | Enmienda de la guarda del cliente Supabase (`GUARD-AMEND`) | Firma de ingeniería; no cambia la propiedad de seguridad |

---

## §16 · Colisiones de identificadores — hallazgo de este registro

Un registro maestro sólo sirve si un ID significa una cosa. Hoy **no** es así. Se
declaran, se resuelven sin borrar nada, y se propone convención.

| ID | Significado A | Significado B | Resolución |
|---|---|---|---|
| `AS-03` | **Store del cupo de turnos** (`ASSISTANT_TURN_RATE_STORE_DECISION_R1`) | **Política de PII** (stack expandido vs fingerprint), en el gate de huecos | El store conserva `AS-03`. La política de PII pasa a **`OBS-01`**, con alias `AS-03(PII)` en documentos previos |
| `S-01` | **Decisión de soporte** pendiente del owner | **Humo 1** del runbook (`S-01…S-12`) | El runbook mantiene `S-`; el owner usa `S-01` sólo en el registro. **Riesgo alto de confusión**: se recomienda renombrar los humos a `SM-01…` |
| `P-01…P-03` | **Decisiones de presencia** pendientes | **Bloqueantes `P-01…P-08`** del candidato (`MUST_FIX_BEFORE_PUBLIC_SWITCH`) | Dominios distintos con el mismo prefijo. Se recomienda `PB-01…` para los bloqueantes |
| `AB-1…AB-5` | Criterios de **backup listo** (HG-02) | **`AB-01…AB-09`** condiciones de aborto del protocolo | Se recomienda `BK-1…BK-5` para los de backup |
| `D-07` | Retención legal (packet legal) | `D-MOD-07` original sólo `owner` | Distinguibles por el prefijo, pero **a un carácter**: se recomienda no abreviar `D-07` |
| `O-01…O-04` | Decisiones de **identidad** | `OI-01…OI-03` **datos** del owner | El espacio `O-` y `OI-` coexisten con significados distintos; se mantiene y se documenta |

**Y una parte que corresponde a esta propia serie.** Tres de las colisiones las
introdujo el trabajo reciente de NARANJA: `AS-03` usado para PII en el gate de
huecos, los humos `S-01…S-12` del runbook, y `AB-1…AB-5` de backup. Se reconoce
aquí en lugar de atribuirlo a documentos ajenos.

```
ID_COLLISIONS_FOUND      = 6
ID_COLLISIONS_RESOLVED   = 1   (AS-03 → OBS-01, no destructivo)
ID_COLLISIONS_RECOMMENDED = 4  (S- / P- / AB-1 / D-07)
NAMESPACE_RULE_PROPOSED  = prefijar por dominio: OBS- · SM- · PB- · BK- · LC- · OI- · D-MOD- · ID-
```

---

## §17 · Salida

```
GATE                                  = V2_OWNER_DECISION_AND_AUTHORIZATION_MASTER_REGISTER_R1

TOTAL_DECISION_ITEMS                  = 74

DECIDED_OWNER                         = 20
PENDING_OWNER_DECISION                = 7
TECHNICAL_VALIDATION_REQUIRED_FIRST   = 7
OWNER_EXECUTION_AUTHORIZATION_LATER   = 11
COUNSEL_DECISION_REQUIRED             = 5
ENGINEERING_DECISION                  = 14
SUPERSEDED                            = 4
NOT_ACTUALLY_A_DECISION               = 6

OWNER_ACTIONS_REQUIRED_NOW            = 0    (SUP-NOLOGIN-01 cerrada el 2026-10-30)
OWNER_AUTHORIZATION_QUEUE_ITEMS       = 11
OWNER_QUESTIONS_NOT_READY             = 3    (ID-MODEL · SEC-FB-01 · OBS-01, condicional)

UNCLASSIFIED_ITEMS                    = 0
ID_COLLISIONS_FOUND                   = 6
CLOSED_DECISIONS_REOPENED             = 0
DECISIONS_TAKEN_BY_AGENT              = 0
DECISIONS_ATTRIBUTED_WITHOUT_EVIDENCE = 0

CODE_CHANGED                          = NO
APPROVED_CHANGED                      = NO
FIREBASE_CHANGED                      = NO
SUPABASE_CHANGED                      = NO
VERCEL_CHANGED                        = NO
PRODUCTION_CHANGED                    = NO
SQL_EXECUTED                          = NO
DEPLOY                                = NO
```

### §17.1 · Lo que este registro deja dicho

**Dicho:** el owner **ya no tiene nada que hacer hoy**. Cerró `SUP-NOLOGIN-01` con la
opción `A` el 2026-10-30: no se abre canal público sin login, y la ayuda honesta
sustituye a la promesa. Le quedan **siete** decisiones pendientes que pueden esperar,
ocho preguntas que **no se le pueden hacer todavía**
porque el hecho que las haría contestables no está medido, y once autorizaciones que
llegarán en un orden que depende de esas mediciones, no del calendario.

**Dicho también:** trece asuntos que en documentos previos aparecían como
«pendientes del owner» no lo son. Unos son de ingeniería (trece de ellos), otros son
datos que sólo él tiene, uno es una firma técnica, y cuatro están simplemente
superados.

**Y una corrección incómoda, por si alguien lee sólo esta línea:** el registro
encontró seis identificadores con dos significados cada uno, y tres los introdujo el
trabajo reciente de este mismo agente. Un registro maestro que no dice eso no sirve
de nada.

```
VEREDICTO: V2_OWNER_DECISION_AND_AUTHORIZATION_MASTER_REGISTER_READY
```

**STOP.**
