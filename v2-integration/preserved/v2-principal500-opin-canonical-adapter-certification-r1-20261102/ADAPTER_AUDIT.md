# ADAPTER_AUDIT — auditoría del adaptador concurrente y del candidato

Fecha: 2026-11-02
Alcance: **estático + funcional offline**. Sin red, sin QA, sin Firebase, sin
SQL.

---

## 1 · Artefactos encontrados

### 1.1 Original concurrente, fuera de Git

```text
RUTA      = chactivo_legacy_exports_R1/canonical_to_runner_adapter.mjs
SHA-256   = b7bf00d5441e6be78e9164c05c3024795c10e7f0514cc0b8d33facd4b45dd828
BYTES     = 2 467
MTIME     = 2026-11-02 19:19:09 -0300
ESTADO    = NO MODIFICADO por este gate
```

Auditoría estática: importa sólo `node:fs` y `node:path`; no hay red, ni SDK,
ni SQL, ni mutación. Es un transformador local legítimo **pero incompleto**
(ver §2).

### 1.2 Artefactos del proceso concurrente dentro del paquete

El proceso concurrente escribió y reescribió archivos en este mismo directorio
mientras se auditaba. Snapshots preservados **antes** de cualquier reemplazo:

| Snapshot | SHA-256 | Bytes | Qué es |
|---|---|---:|---|
| `EXTERNAL_ADAPTER_SNAPSHOT.mjs` | `d39d3c8a473c3534553491bfc7841eb9edb71b4658e431f65547f3aa1d3500b2` | 11 528 | adaptador concurrente (versión final) |
| `EXTERNAL_ADAPTER_TESTS_SNAPSHOT.mjs` | `3e141a0b60d6dc56a794b754268d8bfc57813a4c235bcb3084833393b60f2068` | 10 833 | primera suite concurrente |
| `EXTERNAL_ADAPTER_TESTS_SNAPSHOT_R2.mjs` | `eaa340baa34aab90ff27a4248254db6ac89cdc62aea6274979c20cacc92ad84d` | 11 128 | última suite concurrente |

```text
ADAPTER_VERSION observado = CANONICAL_TO_RUNNER_ADAPTER_R1
Imports = node:fs, node:crypto, node:path, node:url
Red / SDK / SQL = NO
Mutación remota = NO
Suite propia = 22/22 PASS (versión R2)
```

---

## 2 · Veredicto sobre el adaptador concurrente

```text
EXTERNAL_ADAPTER_REJECTED_FOR_CERTIFICATION
```

No se usa, no se modifica y no se promueve. Corre como transformador local, pero
**no cumple** los requisitos de certificación de este gate:

| # | Hallazgo | Evidencia | Impacto real |
|---:|---|---|---|
| 1 | **Promueve `state` a `status`** | `STATE_MAP = { EXPIRED: 'expired', ACTIVE: 'active' }`; `resolveStatus()` consulta `state` cuando falta `status` | 104 posts sin status pasan como `expired`; 3 `NO_EXPIRY` a cuarentena; no reproduce 1182/1 |
| 2 | **Política `NO_EXPIRY` por defecto = cuarentena** | `if (rawState === 'NO_EXPIRY') … status:'no_expiry'` | 3 filas extra en cuarentena por una decisión no aprobada |
| 3 | **No emite `mediaReference`** | emite `legacy_media` (array); el runner lee `mediaReference/media_reference/mediaPath/...` | la referencia de media se pierde en el plan (en este corpus hay 0, pero el contrato está mal) |
| 4 | **Descarta `contact_method`** incluso como procedencia | comentario “deliberately NOT copied” y no hay `legacy_contact_method` | se pierden los 12 valores canónicos de canal |
| 5 | **`reply_to` incondicional** | `reply_to: m.reply && m.reply.message_id ? … : null` | enlazaría respuestas `usable=false`; en este corpus las 33 son usables, pero el contrato no distingue |
| 6 | **Procedencia incompleta en OPIN** | no emite `legacy_author_type` ni `legacy_profile_clickable`/`legacy_author_snapshot_only` en posts/comentarios | el futuro ejecutor no puede reconstruir autoría histórica completa desde el output |
| 7 | **No reproduce el baseline** | combinación de #1 y #2 | 1183 filas → 1179 importables / 4 cuarentena, no 1182 / 1 |

La suite concurrente R2 corrigió el falso positivo de T19 (antes prohibía el
token `supabase`, que aparecía en el nombre de un campo de datos); ese punto ya
no es un hallazgo. Los hallazgos 1–7 siguen vigentes.

---

## 3 · Candidato certificado

```text
ARCHIVO   = CANONICAL_TO_RUNNER_ADAPTER.mjs
SHA-256   = f536bf9c47e92d2c0987c5665a2588420b69aeeab8e3c2a3a1a0cc803384918d
BYTES     = 13 484
COPIA     = CANONICAL_TO_RUNNER_ADAPTER_CANDIDATE_R1.mjs (mismo SHA)
```

### 3.1 Auditoría estática

| Comprobación | Resultado |
|---|---|
| Imports | `node:fs`, `node:path`, `node:crypto` — **sólo** |
| `fetch(` / `axios` / `node:http(s)` / `node:net` / `node:tls` / `node:dns` | ausentes |
| `child_process` | ausente |
| `@supabase` / `supabase.from` / `supabase.auth` / `createClient` | ausentes |
| `@firebase` / `firebase-admin` / `initializeApp` | ausentes |
| `postgres` / `pg://` / `insert into` / `service_role` | ausentes |
| `process.env` / `dotenv` / `.env` | ausentes |
| `http://` / `https://` | ausentes |
| Escrituras | sólo 3 JSON dentro de `--out-dir` |
| Lecturas | sólo los 2 archivos indicados por `--chat` / `--opin` |
| `link_to_supabase_user` | **campo de datos leído**, renombrado a `legacy_identity_link_status`; no es una dependencia |
| Verificación de hashes de entrada | obligatoria (salvo `--skip-sha-check`, usado sólo con fixtures sintéticos) |
| Salida por stdout | sólo conteos, tabla de status y refs hasheadas; nunca contenido, nombres, UIDs ni PII |

### 3.2 Auditoría funcional

`ADAPTER_TESTS.mjs` — **26/26 PASS** (SHA `204859f65ba2560f2b94814bc42a07dbf0746b99d4daee6a8c6eda53a741466d`):

```text
A01 imports permitidos                     A02 sin red/SQL/secretos
A03 rechaza SHA distinto                   A04 reporte local-only
B01 room principal explícita               B02 id/timestamp/content/nombre
B03 reply usable vs no usable              B04 media reference
B05 tombstone                              B06 autoría sin inventar identidad
B07 avatar + order index                   C01 legacy_doc_id -> legacy_post_id
C02 text -> content                        C03 sin contact_value/contact_method
C04 status verbatim                        C05 status ausente omitido
C06 state no promovido                     C07 title/type/color/timestamps
D01 ID comentario ≠ ID padre               D02 cuerpo del comentario
E01 determinismo byte a byte               E02 stdout sin fugas
F01 runner --validate                      F02 runner --plan + --plan (idempotencia)
F03 IDs de comentario en el plan            F04 sin autores fabricados
```

Prueba end-to-end real (no sintética), fuera de Git:

```text
adaptador sobre exports congelados -> 1183 filas
runner --validate                 -> 1182 insert / 1 quarantined / 0 duplicates
runner --dry-run                  -> idéntico
runner --plan (RUN 1)             -> 1182 insert / 1 quarantined / 0 duplicates
runner --plan (RUN 2, existing)   -> 0 insert / 1182 update / 0 duplicates
```

Salidas byte-idénticas entre la copia candidata y el archivo oficial:

```text
chat  sha256 1ef47991b786e91f5388d9ebf904a3a639caf619f965f3f050aa90c7ae832368
opin  sha256 0ceb234bbc80ad28b0ca338c2fb676f834740ac51f053b2e2b709ee898ccbfc0
```

---

## 4 · Manejo de la carrera de escritura

| Momento | Acción |
|---|---|
| Detección | el artefacto concurrente cambió de contenido/hash dentro del paquete |
| Antes de reemplazar | snapshots con SHA propio (§1.2) |
| Durante la auditoría | el candidato limpio se creó con nombre versionado distinto |
| Instalación final | copia del candidato al nombre obligatorio y verificación inmediata de SHA |
| Original fuera de Git | **intacto** (`b7bf00d5…`) |
| Si reaparece la carrera | el artefacto autoritativo es `CANONICAL_TO_RUNNER_ADAPTER_CANDIDATE_R1.mjs` |

```text
CONCURRENT_WRITER_DETECTED = YES
EXTERNAL_ARTIFACT_MODIFIED = NO (fuera del paquete)
SNAPSHOTS_TAKEN            = YES
CERTIFIED_SHA_VERIFIED     = YES
```
