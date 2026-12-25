# V2_PRINCIPAL500_OPIN_CANONICAL_ADAPTER_CERTIFICATION_R1

Fecha: **2026-11-02**
Modo: **OFFLINE / LOCAL-ONLY / FROZEN EXPORTS**
Veredicto: **PARTIAL / NAMED_CONTRACT_GAPS**

Certificación determinista y auditable del adaptador
`CANONICAL EXPORT → RUNNER INPUT` para los dos corpus canónicos de la
migración V2:

| Dataset | Origen congelado | Filas |
|---|---|---:|
| Principal (últimos 500) | `principal500_export.json` | 500 |
| OPIN posts | `opin_historical_export_sanitized.json` | 256 |
| OPIN comments | `opin_historical_export_sanitized.json` | 427 |
| **Total** | | **1183** |

No se volvió a extraer nada. No se leyó Firestore. No se tocó QA ni
Production. No se ejecutó SQL. No se modificó ningún export canónico.

---

## 1 · Resultado en una tabla

| Comprobación | Resultado |
|---|---|
| Adaptador auditado | `CANONICAL_TO_RUNNER_ADAPTER.mjs` (SHA `f536bf9c…3384918d`) |
| Red / SDK / SQL / secretos | **NO** (auditoría estática + suite) |
| Mutación remota | **NO** (el runner escribe sólo recibos locales) |
| `--validate` | **MECHANICAL PASS** |
| `--dry-run` | **MECHANICAL PASS** |
| `--plan` | **MECHANICAL PASS** |
| Semántica (status, identidad, PII, IDs) | **PASS con gaps nombrados** |
| Filas fuente | **1183** |
| Filas importables | **1182** |
| Filas en cuarentena | **1** (`opin_post`, ref segura `f66b8720e796b243`, `pausado`) |
| Duplicados RUN 1 | **0** |
| NEW_INSERT RUN 2 | **0** |
| DUPLICATES RUN 2 | **0** |
| Cuentas falsas / UUID inventados | **0** |
| `contact_value` emitido | **NO** (falso positivo PII eliminado) |
| PII findings del runner | **0** |
| Comentarios con ID propio ≠ ID padre | **427/427** |
| Respuestas resueltas | **33/33** |
| `--execute` contra QA/Production | **NO EJECUTADO** |

Reproduce exactamente el preliminar del gate anterior:
**1183 filas / 1182 importables / 1 cuarentena / 0 duplicados.**

---

## 2 · Archivos del paquete

Obligatorios:

| Archivo | Contenido |
|---|---|
| `README.md` | este documento |
| `SOURCE_CONTRACT.md` | contrato de los exports congelados |
| `TARGET_RUNNER_CONTRACT.md` | contrato exacto del runner R2 |
| `FIELD_MAPPING_MATRIX.md` | campo canónico → campo runner → campo del plan |
| `STATUS_MAPPING.md` | tabla explícita status → status → acción |
| `ADAPTER_AUDIT.md` | auditoría del adaptador concurrente y del candidato |
| `CANONICAL_TO_RUNNER_ADAPTER.mjs` | adaptador certificado (CLI local) |
| `ADAPTER_TESTS.mjs` | suite offline (26 pruebas, 26 PASS) |
| `IDEMPOTENCY_EVIDENCE.md` | RUN 1 / RUN 2 con números y hashes |
| `MIGRATION_SOURCE_MANIFEST_CANDIDATE.json` | manifiesto candidato (no sobrescribe el canónico) |
| `QA_IMPORT_PREREQUISITES.md` | condiciones previas antes de importar a QA |
| `STATUS.json` | estado máquina-legible |
| `SHA256SUMS.txt` | hashes de todos los archivos del paquete |

Adicionales (evidencia de la carrera de escritura, ver §5):

| Archivo | Motivo |
|---|---|
| `CANONICAL_TO_RUNNER_ADAPTER_CANDIDATE_R1.mjs` | copia versionada inmutable del adaptador certificado (mismo SHA que el oficial) |
| `EXTERNAL_ADAPTER_SNAPSHOT.mjs` | snapshot del artefacto concurrente auditado y rechazado |
| `EXTERNAL_ADAPTER_TESTS_SNAPSHOT.mjs` | snapshot de su primera suite |
| `EXTERNAL_ADAPTER_TESTS_SNAPSHOT_R2.mjs` | snapshot de su última suite (SHA `eaa340ba…`) |

---

## 3 · Cómo reproducir (offline, sin red)

```bash
# 1) adaptador: exports congelados -> input del runner
node CANONICAL_TO_RUNNER_ADAPTER.mjs \
  --chat  <...>/chactivo_legacy_exports_R1/principal500_export.json \
  --opin  <...>/chactivo_legacy_exports_R1/opin_historical_export_sanitized.json \
  --out-dir <dir fuera de Git>

# 2) validación mecánica
node scripts/v2-chat-opin-migration-runner.mjs --validate \
  --chat <dir>/runner-input.chat.principal500.json \
  --opin <dir>/runner-input.opin.sanitized.json

node scripts/v2-chat-opin-migration-runner.mjs --dry-run  ...   # idem
node scripts/v2-chat-opin-migration-runner.mjs --plan     --out <run1>
node scripts/v2-chat-opin-migration-runner.mjs --plan     --out <run2> \
  --existing-state <run1>/migration-plan.json

# 3) suite del adaptador (fixtures sintéticos, no lee los exports)
node ADAPTER_TESTS.mjs
```

Salidas verificadas de este gate (fuera de Git, en
`chactivo_legacy_exports_R1/adapter_certification_r1/`):

```text
runner-input.chat.principal500.json   302256 B  sha256 1ef47991b786e91f…
runner-input.opin.sanitized.json      375839 B  sha256 0ceb234bbc80ad28…
adapter-transform-report.json           1799 B
run1/migration-plan.json             1441929 B  sha256 c29018b515e94fd7…
run2/migration-plan.json             1441932 B  sha256 b06ea1c679b9368d…
```

---

## 4 · Qué NO se hizo

- No se volvió a extraer Principal500 ni OPIN.
- No se sobrescribió ningún export canónico.
- No se "arreglaron" los exports para satisfacer al runner.
- No se creó ninguna cuenta ni UUID de usuario.
- No se restauró PII ni se borraron marcadores de redacción.
- No se ejecutó `--execute` contra QA ni Production.
- No se ejecutó SQL ni DDL.
- No se tocó la fundación remota de QA.
- No se imprimió contenido, nombre, UID ni PII en ningún informe.

---

## 5 · Carrera de escritura concurrente

Mientras este gate trabajaba, otro proceso reescribió dos veces
`CANONICAL_TO_RUNNER_ADAPTER.mjs` y `ADAPTER_TESTS.mjs` dentro de este
directorio. Se actuó así:

1. Se auditó el artefacto concurrente y **se rechazó** para certificación
   (motivos en `ADAPTER_AUDIT.md`).
2. Se preservaron snapshots con SHA propio antes de cualquier reemplazo.
3. Se construyó un candidato versionado limpio, con nombre distinto, para no
   competir por el nombre durante la auditoría.
4. Sólo al final, y con el artefacto concurrente ya snapshoteado, se instaló el
   adaptador certificado en el nombre obligatorio y se verificó su SHA de
   inmediato.
5. El artefacto concurrente **original fuera del paquete**
   (`chactivo_legacy_exports_R1/canonical_to_runner_adapter.mjs`, SHA
   `b7bf00d5…`) **no fue modificado**.

Si el archivo `CANONICAL_TO_RUNNER_ADAPTER.mjs` de este paquete cambiara de SHA
después de la entrega, el artefacto autoritativo es
`CANONICAL_TO_RUNNER_ADAPTER_CANDIDATE_R1.mjs` (mismo contenido, SHA
`f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d`).

---

## 6 · Gaps nombrados (runner, no adaptador)

1. **`pausado` bloqueado por el enum del runner.** El esquema destino admite
   `pausado` (migración `202608270038`), pero el runner R2 no lo incluye en
   `normalizeOpinPosts`, así que 1 post queda en cuarentena.
2. **`status` ausente (107 posts) cae al default del contrato** (`buscando`,
   también default de la columna destino). No es invención del adaptador, pero
   debe aceptarse explícitamente.
3. **`type` ausente (244 posts) cae al default** (`crush`, default de la
   columna destino). Mismo criterio.
4. **El plan del runner no emite** `expires_at`, `state`, `is_active`,
   `is_stable`, `contact_method`, tipo/tamaño de media, tombstone ni avatar.
   El futuro ejecutor debe tomarlos del output del adaptador, emparejando por
   `legacy_*_id`.
5. **`author_id` nulo en las 1183 filas** (no hay mapa autoritativo). El
   esquema de fundación lo admite junto con `historical_author`; el ejecutor
   debe escribir `legacy_source`, `is_historical` e `historical_author`.
6. **Resolución de FKs por el ejecutor**: `reply_to_id` (33) y
   `opin_comments.post_id` (427) requieren traducción legacy → UUID destino.

Detalle completo en `STATUS_MAPPING.md` y `FIELD_MAPPING_MATRIX.md`.

---

## 7 · Estado remoto

```text
REMOTE_QA_FOUNDATION      = LOCAL_REPAIRED_CLEAN / REMOTE_QA_REPAIR_PENDING
QA_CHANGED                = NO
PRODUCTION_CHANGED        = NO
FIREBASE_READS_EXECUTED   = NO
SQL_CHANGED               = NO
DEPLOY                    = NO
```

La importación a QA **no** se ejecutó y **no** debe ejecutarse hasta cumplir
`QA_IMPORT_PREREQUISITES.md`.
