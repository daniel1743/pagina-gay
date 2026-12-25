# V2_PRINCIPAL500_QA_IMPORT_FINAL_RUNBOOK_R2

Fecha: **2026-11-03**
Modo: **OFFLINE / LOCAL-ONLY / FROZEN EXPORTS / NO EJECUCIÓN**
Veredicto: **PRINCIPAL500_QA_IMPORT_RUNBOOK_READY**

Runbook final para importar **únicamente Principal500** a QA cuando MORADO
certifique la fundación remota. Este paquete **no ejecuta** la importación, no
abre el adaptador, no resuelve OPIN y no toca la base remota.

---

## 1 · Estado en una tabla

| Campo | Valor |
|---|---|
| `GATE` | `V2_PRINCIPAL500_QA_IMPORT_FINAL_RUNBOOK_R2` |
| `AUTHORITATIVE_ADAPTER_SHA` | `f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d` |
| `PRINCIPAL_ROWS_READY` | **500** |
| `PRINCIPAL_QUARANTINE` | **0** |
| `AUTHOR_MAP_REQUIRED` | **NO** |
| `UNMAPPED_POLICY` | `HISTORICAL_SNAPSHOT_NONCLICKABLE` |
| `QA_FOUNDATION_STATUS` | `LOCAL_REPAIRED_CLEAN / REMOTE_QA_REPAIR_PENDING` |
| `QA_IMPORT_COMMAND_READY` | `YES_SPEC_GUARDED / NO_REMOTE_EXECUTOR` |
| `POST_IMPORT_VERIFIER_READY` | **YES** (SQL read-only preparado, no ejecutado) |
| `IDEMPOTENCY_RUN2_READY` | **YES** (0 inserts / 0 duplicados, probado offline) |
| `ROLLBACK_READY` | **YES** (plan preparado; ejecuta owner/MORADO) |
| `OPIN_DEFERRED` | **YES** |
| `QA_CHANGED` | **NO** |
| `PRODUCTION_CHANGED` | **NO** |
| `SQL_EXECUTED` | **NO** |
| `DEPLOY` | **NO** |
| `BLOCKED_BY` | `REMOTE_QA_FOUNDATION_NOT_CERTIFIED` |
| `FINAL_VERDICT` | `PRINCIPAL500_QA_IMPORT_RUNBOOK_READY` |

---

## 2 · Corpus de este runbook

| Dataset | Filas | Estado |
|---|---:|---|
| Mensajes Principal500 | **500** | importables |
| Respuestas usables | **33** | resueltas dentro del corpus, 0 sin resolver |
| Duplicados | **0** | claves de idempotencia únicas 500/500 |
| Cuarentena | **0** | — |
| OPIN posts | 0 | **fuera del runbook** (`V2.1 / POST-LAUNCH / NOT_LAUNCH_BLOCKER`) |
| OPIN comments | 0 | **fuera del runbook** |
| Sala | `principal` | las 500 filas |
| Autores registrados | **0** | 500 filas `LEGACY_UNOWNED` |
| Autores legacy distintos | 201 | sólo snapshot histórico |
| PII findings | **0** | — |
| Cuentas creadas / UUID fabricados | **0 / 0** | — |

Los 500 mensajes ya estaban transformados en el output certificado del
adaptador (SHA `1ef47991…`), idéntico al de la certificación R1.

---

## 3 · Archivos del paquete (13)

| Archivo | Contenido |
|---|---|
| `README.md` | este documento |
| `AUTHORITATIVE_INPUTS.md` | hashes y rutas de todas las entradas autoritativas |
| `AUTHOR_MAPPING_POLICY.md` | política de autoría: `author_id = null`, snapshot no clickeable |
| `TRANSFORM_PRINCIPAL_ONLY.md` | transformación exacta y la trampa del OPIN vacío |
| `VALIDATE_PRINCIPAL_ONLY.md` | `--validate` y evidencia 500/500/0/0 |
| `DRY_RUN_PRINCIPAL_ONLY.md` | `--dry-run` y evidencia |
| `PLAN_PRINCIPAL_ONLY.md` | `--plan` RUN 1, estructura y hashes |
| `QA_IMPORT_COMMAND_CANDIDATE.md` | guard de destino y especificación del comando futuro |
| `QA_POST_IMPORT_VERIFIER.md` | verificador read-only preparado (no ejecutado) |
| `IDEMPOTENCY_SECOND_RUN.md` | RUN 2: 0 inserts / 0 duplicados |
| `ROLLBACK_CLEANUP_PLAN.md` | borrado selectivo por `import_batch` |
| `STATUS.json` | estado máquina-legible |
| `SHA256SUMS.txt` | hashes de los 12 archivos anteriores |

---

## 4 · Cómo reproducir (offline, sin red)

```bash
# 1) transformación (exports congelados -> input del runner)
node CANONICAL_TO_RUNNER_ADAPTER.mjs \
  --chat <...>/chactivo_legacy_exports_R1/principal500_export.json \
  --opin <...>/chactivo_legacy_exports_R1/opin_historical_export_sanitized.json \
  --out-dir <...>/principal_only_runbook_r2/final

# 2) OPIN vacío como array raíz (NO usar el output OPIN completo)
printf '[]\n' > <...>/final/runner-input.opin.empty.json

# 3) validación
node scripts/v2-chat-opin-migration-runner.mjs --validate \
  --chat <...>/final/runner-input.chat.principal500.json \
  --opin <...>/final/runner-input.opin.empty.json

# 4) dry-run
node scripts/v2-chat-opin-migration-runner.mjs --dry-run  ...   # mismos inputs

# 5) RUN 1
node scripts/v2-chat-opin-migration-runner.mjs --plan \
  --chat ... --opin ... --out <...>/run1

# 6) RUN 2 contra el existing-state del RUN 1
node scripts/v2-chat-opin-migration-runner.mjs --plan \
  --chat ... --opin ... \
  --existing-state <...>/run1/migration-plan.json \
  --out <...>/run2
```

El runner **sólo** escribe planes y recibos locales. No tiene red, SDK, SQL ni
mutación remota. `--execute` del runner tampoco importa a QA: escribe un recibo
local. La importación remota requiere un ejecutor aprobado que **hoy no
existe** (ver `QA_IMPORT_COMMAND_CANDIDATE.md`).

---

## 5 · Trampa importante: el OPIN vacío

El input OPIN de este runbook es un **array JSON raíz**:

```json
[]
```

No es `{"posts": [], "comments": []}`. El runner R2 (`collectRows`) devuelve
`[value]` cuando un objeto no contiene ningún array reconocido no vacío, así que
el objeto vacío se convierte en **una fila fantasma** y produce
`501 source / 1 quarantine`. Con `[]` el runner obtiene 0 posts y 0 comentarios,
y el resultado es exacto: `500 / 500 / 0 / 0`.

El output OPIN completo del adaptador
(`runner-input.opin.sanitized.json`, SHA `0ceb234b…`) **existe pero no se usa en
este gate**, porque importaría OPIN.

Detalle en `TRANSFORM_PRINCIPAL_ONLY.md`.

---

## 6 · Qué NO se hizo

- No se ejecutó la importación a QA.
- No se volvió a extraer Principal500 ni OPIN. No se leyó Firestore.
- No se modificó el adaptador certificado ni sus tests.
- No se usaron el adaptador externo `b7bf…`, el snapshot `d39d…` ni las suites
  concurrentes; ninguno fue borrado.
- No se ejecutó SQL ni DDL. No se tocó la fundación remota de QA.
- No se resolvió ni importó OPIN.
- No se resolvió `pausado` ni `NO_EXPIRY`.
- No se creó ninguna cuenta ni UUID de usuario.
- No se imprimió contenido, nombre, UID ni PII en este paquete.
- No se tocó Production. No hubo deploy.

---

## 7 · Precondición de desbloqueo

```text
BLOCKED_BY = REMOTE_QA_FOUNDATION_NOT_CERTIFIED

RESUME_WHEN:
  1. MORADO / Agente 2 ejecutó y verificó
     QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql en QA
     (ref lbabocnkvdxjuddbaarn) y devolvió RESULTADO_REPARACION.
  2. La fundación remota queda en CERTIFIED_CLEAN.
  3. El owner autoriza explícitamente el import de Principal500.
  4. Existe un ejecutor remoto aprobado (gate separado).

CIAN no ejecuta el SQL de reparación. El SQL es propiedad de MORADO / Agente 2.
```

**STOP.** Runbook listo. Nada importado. Nada cambiado en QA ni Production.
