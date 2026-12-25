# NAMED GAPS — V2 PRODUCTION PROMOTION

```text
GATE = V2_PRODUCTION_PROMOTION_MASTER_BUNDLE_PREP_R1
REGLA = registrar, no resolver
ESTADO DE TODOS LOS GAPS DE ESTE DOCUMENTO = ABIERTO / REGISTRADO
```

Ningún gap de este documento fue corregido, ejecutado ni autorizado en este
gate. Cada uno tiene un dueño y un paso que desbloquea.

## 1. Gaps requeridos por el gate

### PRODUCTION_CATALOG_CAPTURE_PENDING

| Campo | Contenido |
|---|---|
| Estado | `REGISTERED_NOT_RESOLVED` |
| Impacto | Sin catálogo real no se confirma que M01–M04 y P1A sean aditivos, ni se conocen grants/policies/publication de Production |
| Bloquea | P00, y por transitividad P01–P03 |
| Dueño | Owner / operador de la ventana |
| Resolución | Ejecutar PRE-01 read-only en Production y comparar con PRE-05 |
| Evidencia actual | `V2_MVP_PRINCIPAL_PRODUCTION_PREFLIGHT_R1` midió baseline el 2026-11-02; no sustituye la captura completa |

### PHOTO_WORKER_HOST_NOT_ASSIGNED

| Campo | Contenido |
|---|---|
| Estado | `REGISTERED_NOT_RESOLVED` |
| Impacto | El paquete de runtime (PHOTO-06…20) no se puede instalar ni arrancar |
| Bloquea | P02E, P02F, P02G |
| Dueño | Owner / infraestructura |
| Resolución | Asignar host, sistema operativo, usuario, ruta y gestor de secretos |
| Nota | El paquete está listo (`READY_NOT_INSTALLED`); no se inventó un host |

### PRODUCTION_AUTHORIZATION_PENDING

| Campo | Contenido |
|---|---|
| Estado | `REGISTERED_NOT_RESOLVED` |
| Impacto | Ningún paso puede ejecutarse aunque el bundle esté completo |
| Bloquea | Todos los pasos |
| Dueño | Owner |
| Resolución | Autorización escrita por paso o por ventana, con rollback aceptado |
| Nota | Este gate es local/read-only y no constituye autorización |

### NORMS_OWNER_DECISION_PENDING

| Campo | Contenido |
|---|---|
| Estado | `REGISTERED_NOT_RESOLVED` |
| Impacto | Norms/legal/copy no tienen decisión de Owner; no son SQL de Production |
| Bloquea | Ningún paso técnico de este bundle; bloquea el cierre de producto |
| Dueño | Owner |
| Resolución | Decisión documentada fuera de este bundle |
| Nota | No se incluyó ningún draft legal ni copy público en la secuencia |

### EMAIL_CONFIRMATION_CONFIG_PENDING

| Campo | Contenido |
|---|---|
| Estado | `REGISTERED_NOT_RESOLVED` |
| Impacto | `profiles.email` (M03) y el trigger de alta (AUTH-03) pueden quedar sin flujo de confirmación operativo |
| Bloquea | P03G en su vertiente funcional; no el DDL de M03 |
| Dueño | Owner / Auth |
| Resolución | Definir proveedor, plantilla, redirect y política de confirmación |
| Nota | No se tocó configuración de Auth en este gate |

## 2. Gaps adicionales detectados

### PRODUCTION_RLS_GRANTS_CANDIDATE_MISSING

| Campo | Contenido |
|---|---|
| Estado | `REGISTERED_NOT_RESOLVED` |
| Impacto | Sin policies/grants de `rooms`, `messages`, `profiles` y onboarding no hay exposición segura |
| Bloquea | P04 y, por dependencia, P05/P06 |
| Dueño | Pendiente de asignar |
| Resolución | Crear un candidato con su propio preflight/verifier/rollback; no se inventó aquí |
| Evidencia | `PRODUCTION_ORDER.md` lo deja `BLOCKED_BY_CATALOG_CAPTURE` |

### REALTIME_PUBLICATION_CANDIDATE_MISSING

| Campo | Contenido |
|---|---|
| Estado | `REGISTERED_NOT_RESOLVED` |
| Impacto | No hay publicación Realtime certificada |
| Bloquea | P05 |
| Dueño | Pendiente de asignar |
| Resolución | Candidato SQL certificado + verifier de publication |
| Evidencia | Ledger: Realtime `NOT_CERTIFIED` |

### P0_SUBSTRATES_DESIGN_ONLY

| Campo | Contenido |
|---|---|
| Estado | `REGISTERED_NOT_RESOLVED` |
| Impacto | ART01, ART02, ART04, ART05 y ART06 están marcados `DESIGN_ONLY_NOT_EXECUTED`; no tienen certificación QA equivalente a la de Profile/Safety |
| Bloquea | P03A–P03E hasta que el Owner acepte el riesgo o se certifiquen |
| Dueño | Owner / QA |
| Resolución | Certificar en QA o autorizar explícitamente su promoción como diseño validado localmente |
| Nota | No se ejecutaron en QA ni en Production en este gate |

### AUTH_PROFILE_TRIGGER_QA_EVIDENCE_MISSING

| Campo | Contenido |
|---|---|
| Estado | `REGISTERED_NOT_RESOLVED` |
| Impacto | El candidato `PRODUCTION_CANDIDATE_PROFILE_TRIGGER.sql` no tiene evidencia QA de ejecución del trigger |
| Bloquea | P03G |
| Dueño | QA / Owner |
| Resolución | Ejecutar el trigger en QA con un alta de prueba y registrar el resultado |
| Nota | El manifiesto de auth marca el runtime 37/37, pero sin evidencia específica del trigger |

### PHOTO_BLOCK_INVALIDATION_NOT_CERTIFIED

| Campo | Contenido |
|---|---|
| Estado | `REGISTERED_NOT_RESOLVED` |
| Impacto | `BLOCK_INVALIDATION_CERTIFIED=NO`; no se puede declarar Photo “completa” |
| Bloquea | Cierre de P02C/P02G, no el schema P1A |
| Dueño | QA |
| Resolución | Ejecutar el plan PHOTO-24 y registrar evidencia |
| Nota | No se ejecutó en este gate |

### WORKER_TYPE_SAFETY_APPLIED_LOCAL_ONLY

| Campo | Contenido |
|---|---|
| Estado | `REGISTERED_NOT_RESOLVED` |
| Impacto | PHOTO-05 está aplicado en el workspace local, no commiteado; el parche de Production parte del release aprobado |
| Bloquea | P02D si el release no incluye el cambio |
| Dueño | Owner / release |
| Resolución | Incorporar el cambio al release autorizado o aplicar ambos parches en orden conocido |
| Nota | No se hizo commit ni push en este gate |

### MASTER_LEDGER_STALE

| Campo | Contenido |
|---|---|
| Estado | `REGISTERED_NOT_RESOLVED` |
| Impacto | El ledger histórico referencia `PHOTO_CORE_PRODUCTION_CANDIDATE.sql` y el parche viejo; no refleja P1 |
| Bloquea | Trazabilidad, no la ejecución |
| Dueño | Owner |
| Resolución | Actualizar el ledger cuando se autorice la promoción; este bundle no lo reescribe |
| Nota | Los artefactos vigentes son PHOTO-01 y PHOTO-04 |

### R2_VERIFIER_CONTRACT_DRIFT

| Campo | Contenido |
|---|---|
| Estado | `OPEN_OWNED_BY_CIAN` (heredado, fuera de este bundle) |
| Impacto | El verifier R2 consulta `messages.is_historical`, columna que no existe ni debe existir |
| Bloquea | El rerun del import Principal500 en QA, no la promoción de schema |
| Dueño | CIAN |
| Resolución | Corregir el verifier R2; **no** añadir la columna |
| Evidencia | `preserved/v2-qa-messages-schema-principal500-reconciliation-r1-20261103/STATUS.json` |

## 3. Resumen

```text
REQUIRED_GAPS = 5
ADDITIONAL_GAPS = 8
TOTAL_GAPS = 13
RESOLVED_IN_THIS_GATE = 0
```

Los cinco gaps requeridos por el gate siguen abiertos. El bundle queda
`PARTIAL / NAMED_PRODUCTION_BUNDLE_GAPS` por diseño: prefiere un inventario
honesto con huecos nombrados a una secuencia que parezca completa y no lo sea.
