# V2 · PHOTO WORKER HOST PROVISIONING & OPERATIONS PREP R1

```
gate:        V2_PHOTO_WORKER_HOST_PROVISIONING_AND_OPERATIONS_PREP_R1
fecha:       2026-11-03
modo:        LOCAL / DOCUMENTATION + SCRIPTS CANDIDATE ONLY
veredicto:   PHOTO_WORKER_HOST_OPERATIONS_PACKAGE_READY
```

## 1. Objetivo

Dejar preparado, sin tocar ningún host, todo lo necesario para instalar y operar
el Photo Worker en el host Linux que el Owner asigne:

- requisitos reales de host, dimensionados con evidencia medida (no inventada);
- contrato de directorios **coherente** con
  `V2_PHOTO_WORKER_PRODUCTION_HOST_READINESS_R1` (sin segundo contrato);
- unidad systemd candidate con endurecimiento;
- plantilla de env sólo con nombres y clasificación;
- preflight de arranque fail-closed;
- contrato de salud/smoke, logging, fallos y rollback operativo;
- checklist de handoff de release.

## 2. Coherencia con el contrato vigente

Este paquete **no sustituye** ni reinterpreta el contrato anterior. Lo extiende
en tres puntos concretos, marcados como `NEW` en cada archivo:

| Punto | Contrato previo | Extensión R1 | Motivo |
|---|---|---|---|
| Preflight | `precheck.sh` exige el patch **no** aplicado (pre-instalación) | `ExecStartPre` exige el patch **aplicado** (post-instalación) | Son momentos distintos: `precheck.sh` valida antes de aplicar; el preflight valida el release ya promovido. Un release sin P1D no debe arrancar en Production (guard QA). |
| Entorno del servicio | unidad sin `TZ`/`HOME` | `TZ=UTC`, `HOME=/tmp` | `ProtectSystem=strict` + `ProtectHome=true` dejan el home de sólo lectura; `PrivateTmp` da `/tmp` escribible. UTC elimina ambigüedad en logs. |
| Ubicación de operaciones | `Documentation=file:/opt/chactivo/runtime-package/RUNBOOK.md` (implícita) | `/opt/chactivo/runtime-package/` formalizado | La unidad ya apuntaba ahí; se define su contenido para no inventar otra ruta. |

Todo lo demás (rutas, usuario, unit base, env, procesos, rollback, journald) se
mantiene idéntico. Ver `DIRECTORY_CONTRACT.md` §5.

## 3. Decisión sobre logs en disco

**No se crea `/opt/chactivo/logs`.** La unidad es journald-only
(`StandardOutput=journal`, `StandardError=journal`) y `/opt/chactivo` es
`ReadOnlyPaths` bajo `ProtectSystem=strict`. El contrato previo ya define
journald como fuente de logs (`RUNBOOK.md`, `health-check.sh`). Crear un
directorio de logs sería un segundo mecanismo incompatible y además fallaría al
escribir. La rotación se resuelve con la configuración persistente de journald
(documentada, no creada por este paquete).

## 4. Archivos del paquete

```
README.md
HOST_REQUIREMENTS.md
DIRECTORY_CONTRACT.md
chactivo-photo-worker.service
.env.photo-worker.production.example
WORKER_STARTUP_PREFLIGHT.sh
HEALTH_AND_SMOKE_PLAN.md
LOGGING_AND_FAILURES.md
ROLLBACK_RUNBOOK.md
PRODUCTION_HANDOFF_CHECKLIST.md
STATUS.json
SHA256SUMS.txt
```

## 5. Validación local realizada

| Chequeo | Resultado |
|---|---|
| `bash -n WORKER_STARTUP_PREFLIGHT.sh` | PASS |
| `WORKER_STARTUP_PREFLIGHT.sh --self-test` | PASS (JWT, URL, claves QA, target) |
| Unidad: directivas requeridas presentes | 30/30 |
| Unidad: secretos literales / ref QA | 0 / 0 |
| Env template: líneas activas con valor | 0 (sólo nombres) |
| Env template: `QA_ALLOWED_REF` activa | NO |

`systemd-analyze verify` **no se ejecutó**: requiere Linux+systemd. Se incluye en
`PRODUCTION_HANDOFF_CHECKLIST.md` como paso obligatorio en el host.

## 6. Lo que NO se hizo

| Acción | Estado |
|---|---|
| Conexión a host | NO |
| Provision de Production | NO |
| Acceso a Supabase (QA o Production) | NO |
| Secretos reales | NO |
| Deploy / push / commit | NO |
| Arranque del worker | NO |
| Cambios SQL, schema, bucket, RLS | NO |
| Promoción de backend / reorden de migraciones | NO (fuera de este gate; MORADO) |
| Sistema de observabilidad nuevo | NO (journald existente) |

## 7. Límites

- Todo es **candidate**: no hay evidencia de ejecución en host real.
- El preflight está probado sólo en su lógica pura (`--self-test`); sus
  comprobaciones Linux (`stat`, `getent`, `sharp`, Bun) no se ejecutaron.
- `MemoryMax=1G` es techo, no mínimo. La RAM recomendada se deriva de una
  medición local de `sharp`, no de carga real de Production.
- El smoke end-to-end requiere un artefacto de prueba autorizado
  (`HOST_SMOKE_REQUIRES_SYNTHETIC_QA/PROD TEST ARTIFACT`).

## 8. Salida

```
GATE                               = V2_PHOTO_WORKER_HOST_PROVISIONING_AND_OPERATIONS_PREP_R1
HOST_ASSIGNED                      = NO
HOST_CONTACTED                     = NO
REAL_SECRETS_INCLUDED              = NO
QA_CHANGED                         = NO
PRODUCTION_CHANGED                 = NO
HOST_CHANGED                       = NO
DEPLOY                             = NO
PUSH                               = NO

FILES_IN_PACKAGE                   = 12
UNIT_REQUIRED_DIRECTIVES           = 30/30
PREFLIGHT_SYNTAX                   = PASS
PREFLIGHT_SELFTEST                 = PASS
ENV_TEMPLATE_NAMES_ONLY            = YES
QA_VARS_FORBIDDEN                  = YES

FINAL_VERDICT                      = PHOTO_WORKER_HOST_OPERATIONS_PACKAGE_READY
BLOCKED_BY                         = HOST_NOT_ASSIGNED / PRODUCTION_AUTHORIZATION
```
