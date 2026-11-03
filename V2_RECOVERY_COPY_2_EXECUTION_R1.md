# V2_RECOVERY_COPY_2_EXECUTION_R1

**Modo:** `EXECUTE_RECOVERY_COPY_2_INCREMENTAL = YES` (autorizado por el owner). Respaldo físico + preservación de estado Git local. Sin operaciones Git sobre el repositorio.
**Fecha:** 2026-10-28. Ventana de copia: `15:17:53Z` → `15:19:59Z`. Sellado: `15:22:47Z`.
**Veredicto:** `V2_RECOVERY_COPY_2_VERIFIED`

---

## 1. Destino y relación con RECOVERY_COPY_1

| Campo | Valor |
|---|---|
| Copia | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\CHACTIVO_RECOVERY_INCREMENTAL_2026-10-28` |
| Relación con `CHACTIVO_RECOVERY_SNAPSHOT_2026-10-28` | **complementaria**, no sustitutiva: contiene sólo los `TRUE_GAPS` fuera del repo + el estado Git no publicado |
| RECOVERY_COPY_1 | **intacto**: sello `3852F6BF037C48F8D4EB9F10EEAC1149D5DDC7DA0C4E64DFBBC6C11D88B6E31B` reverificado read-only, sin cambios |
| `nested .git` | `0`; el directorio padre tampoco es repositorio |
| Es un árbol de trabajo | **no** (lo declara `README.md`) |
| HEAD del origen durante la copia | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc`, rama `integrar-cambios` |

## 2. Contadores obligatorios

```json
{
  "SOURCE_FILE_COUNT": 421,
  "SOURCE_BYTES": 30217544,
  "COPY_2_FILE_COUNT": 421,
  "COPY_2_BYTES": 30217544,
  "HASH_MATCH_COUNT": 421,
  "HASH_MISMATCH_COUNT": 0,
  "MISSING_IN_COPY_2": 0,
  "EXTRA_IN_COPY_2": 0,
  "SECRET_FILES_FOUND_IN_COPY_2": 0,
  "COPY_ERRORS": 0,
  "GIT_BUNDLE_VERIFY": "PASS",
  "STASH_STILL_PRESENT": true,
  "REFS_CHANGED": 0
}
```

Manifiestos **idénticos** byte a byte:

```
8008904B241539A17F49B61458BE6BA3F08A1210CD18E897200E7CA72AEA2A53  _RECOVERY_COPY_2_MANIFEST_SOURCE.csv
8008904B241539A17F49B61458BE6BA3F08A1210CD18E897200E7CA72AEA2A53  _RECOVERY_COPY_2_MANIFEST_SNAPSHOT.csv
```

En disco: **431 archivos / 108.314.408 B** = 421 del corpus + 2 manifiestos + exclusiones + `README.md` + sello + sumas + 4 artefactos Git (bundle de 77,9 MB incluido).

## 3. Gaps cubiertos (los 11 de la reconciliación)

| Gap | Origen | Archivos | Bytes | Destino |
|---|---|---|---|---|
| GAP-01 | `certified-dist-4634076a` (build exacto desplegado) | 125 | 14.494.980 | `parent\certified-dist-4634076a\` |
| GAP-02 | únicos de `CHACTIVO_RESCATE_20261007_223005` ausentes de COPY_1 | 78 | 3.720.573 | `parent\rescate\` |
| GAP-03 | `CHATACTIVO_CHAT2_AUDIT_2026-10-19` + zip + 2 `.md` | 21 | 2.011.798 | `desktop\...` |
| GAP-04 | `magic-source-inspection` | 105 | 2.404.346 | `desktop\magic-source-inspection\` |
| GAP-05 | arnés CDP y sondas del padre | 12 | 537.440 | `parent\harness\` |
| GAP-06 | capturas PNG y DOM de referencia | 27 | 6.768.260 | `parent\captures\` |
| GAP-07 | documentos sueltos del padre | 5 | 76.259 | `parent\docs\` |
| GAP-08 | `.claude\...\memory` (sólo memoria, sin transcripciones) | 43 | 167.923 | `claude\memory\` |
| GAP-09 | estado Git no publicado | — | — | `git\` (§4) |
| GAP-10 | worktree limpio (`package.json`, `public\version.json`, `scripts\verify-no-secrets.mjs`) | 3 | 8.627 | `worktree\` |
| GAP-11 | informes de snapshot y reconciliación | 2 | 27.338 | `reports\` |

`parent\rescate\` sólo contiene lo que **no** estaba en COPY_1: los 1.108 archivos restantes son idénticos por ruta y ya están sellados allí.

## 4. Estado Git no publicado (prioridad máxima)

| Artefacto | Ruta | Bytes | SHA-256 |
|---|---|---|---|
| Bundle de preservación | `git\chactivo-preservation.bundle` | 77.920.293 | `ED556F812B00DD3A0BD9391E562BA756087AEA8CB6542F0ED3A9BBC925BD5837` |
| Export legible del stash | `git\stash.patch` | 469 | `8873FEE8B5A9AD9F844E10ED0BF38B4672E5CCCF5705168F46CE29B83B01A366` |
| Refs antes | `git\git-refs-before.txt` | 1.516 | `8DEBF2C584A3837B445CEE471A1DACDEE93B745475551DEF9A0F67BF89E46224` |
| Refs después | `git\git-refs-after.txt` | 1.516 | `8DEBF2C584A3837B445CEE471A1DACDEE93B745475551DEF9A0F67BF89E46224` |

**Los dos ficheros de refs son idénticos** (mismo hash): 13 refs antes, 13 después, `REFS_CHANGED = 0`.

### Bundle

`git bundle create … --all refs/stash` → **119 refs**, historia **completa** (`The bundle records a complete history`), sha1.

```
$ git bundle verify chactivo-preservation.bundle a7f1c9e0 6bedcb3d
The bundle contains these 119 refs:
  a7f1c9e0bc3ff0e7c1b162b936189fb10f9723ba refs/heads/main
  a7f1c9e0bc3ff0e7c1b162b936189fb10f9723ba refs/heads/backup-local-antes-merge
  f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc refs/heads/integrar-cambios
  f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc refs/remotes/origin/integrar-cambios
  a0bce2b6b74ba7e99ba6570184db94b7b77f1c0b refs/stash
  … + refs/remotes/origin/*, 4 ramas de respaldo y 113 refs de checkpoints de CLI
The bundle records a complete history.
… is okay
```

`git bundle verify` con los dos commits como revisión solicitada → **exit 0**: el bundle puede servirlos.

### Commits recuperables

| Commit | Asunto | Fecha | Dónde vive |
|---|---|---|---|
| `a7f1c9e0bc3ff0e7c1b162b936189fb10f9723ba` | «cambios de aparencia» | 2026-09-27 | `main` = `backup-local-antes-merge` |
| `6bedcb3d4248398da85cdfaa0a2c148423f1f38a` | «cambios en persistencia d la pagina» | 2026-09-24 | ancestro de `a7f1c9e0` (`merge-base --is-ancestor` = 0) |

`origin/integrar-cambios = f2d9d7d1`; `git rev-list --count origin/integrar-cambios..main` = **2**: exactamente estos dos commits, ninguno más, ninguno menos.

### Stash

- `stash@{0}` = `a0bce2b6b74ba7e99ba6570184db94b7b77f1c0b`, mensaje `On main: temp-version-json-antes-integracion`.
- **Sigue existiendo** después de la operación (`git rev-parse stash@{0}` devuelve el mismo objeto; `git stash list` = 1 entrada).
- El `stash.patch` es el contenido legible; **no** reconstruye el commit de stash.

## 5. Secretos excluidos — 13, ninguno copiado

`_RECOVERY_COPY_2_EXCLUSIONS.txt` registra **rutas y tipos, sin valores**. `SECRET_FILES_FOUND_IN_COPY_2 = 0`.

| Categoría | N | Rutas |
|---|---|---|
| `REPO` | 6 | `.env`, `.env.local`, `.env.qa.local`, `.env.qa-temp.local`, `functions\.env`, `qa-gay-page-firebase-adminsdk.json` |
| `RESCATE` | 5 | `.env`, `.env.local`, `.env.qa.local`, `functions\.env`, `qa-gay-page-firebase-adminsdk.json` |
| `WORKTREE` | 2 | `.env`, `.vercel\.env.production.local` |

Los 13 **siguen intactos en su ubicación original**; no se copiaron, movieron ni borraron. Ningún valor fue impreso ni escrito en este informe. `functions\.env.example` (184 B) **sí** se copió: es una plantilla sin valores, y la reconciliación lo había contado como `.env*`.

Resto de exclusiones: 11 transcripciones JSONL (226 MB), `%TEMP%` general, `.git` interno de `CHACTIVO_RESCATE` (84,8 MB) y los dos workspaces de agentes superados.

## 6. Sello e integridad

| Artefacto | SHA-256 |
|---|---|
| `_RECOVERY_COPY_2_SEAL.json` | `36A59C47BD9A6AC585D605E6022CFD267B986BCEED877C1790E62FADEC5BF4AF` |
| `_RECOVERY_COPY_2_SHA256SUMS.txt` (430 líneas) | `66851903109AC850AB14CF4388BB8A55EAEDEE1F9093DB2E82A4BE0AA6BF2CBF` |
| `_RECOVERY_COPY_2_EXCLUSIONS.txt` | `BEDFF18B1A775212EAFE8CD7EF4FFE3A3CA7780A26A9292C7E7E48DDD6E12529` |
| `README.md` | `B89C784D26EB29514C9BBB7EB2B70E8B5F1BEBB6E2088E1DB4BDF7CF3D829B08` |

## 7. Reconciliación con el pronóstico

La reconciliación pronosticó **419 archivos / 30.196.359 B**; se copiaron **421 / 30.217.544 B** (+2 archivos, +21.185 B). Las tres diferencias están explicadas y ninguna es material omitido:

| Delta | Bytes | Motivo |
|---|---|---|
| `reports\V2_RECOVERY_SNAPSHOT_BLIND_SPOT_RECONCILIATION_R1.md` | +19.194 | el propio informe de reconciliación no estaba dentro de sus gaps |
| `parent\rescate\functions\.env.example` | +184 | la reconciliación lo contó como `.env*`; es plantilla |
| `claude\memory` | +1.807 (mismos 43 archivos) | `MEMORY.md` y la memoria de recuperación se actualizaron a las `15:14Z`, después de la foto de la reconciliación |

## 8. Verificaciones de no-mutación

- **RECOVERY_COPY_1**: sello `3852F6BF…` idéntico al de su aceptación → no se modificó, no se le añadió `.vercel/` ni `.firebase/`.
- **Repositorio**: HEAD `f2d9d7d1` antes y después; 13 refs antes y después, mismas por hash de objeto y asunto.
- **Git operaciones ejecutadas**: sólo lectura (`rev-parse`, `merge-base`, `bundle create/verify/list-heads`, `stash show -p`, `for-each-ref`, `stash list`).
- **No ejecutado**: `git add`, `commit`, `push`, `checkout`, `reset`, `clean`, `stash pop/apply/drop`, cambios en `.gitignore`, Supabase, Vercel, Producción.

`bundle create` lee el repositorio y escribe en el destino; no altera refs, índice ni árbol de trabajo — confirmado por la igualdad de los dos inventarios de refs y por el `stash` intacto.

## 9. Lo que el owner debe saber

1. **El bundle pesa 77,9 MB porque incluye 113 refs de checkpoints de CLIs** (`refs/cline/*`, `refs/codex/*`) arrastradas por `--all`. Son historia real del repo, no ruido: se preservaron a propósito.
2. **Recuperar los commits no requiere tocar este repo**: `git clone` del bundle a un directorio vacío restaura `main`, `backup-local-antes-merge` e `integrar-cambios` con historia completa. El `stash` sólo se recupera aplicando `stash.patch` — decisión aparte.
3. **El disco está al límite** (≈0,68 GB libres tras esta copia). Un tercer respaldo incremental no cabe sin liberar espacio; conviene mover COPY_1/COPY_2 a un disco externo antes de cualquier trabajo que genere artefactos grandes.
4. **Ninguna de las dos copias es un lugar de trabajo**: sirven para restaurar, no para abrir el proyecto.
5. Las copias **no crecen solas**: todo lo posterior a `2026-10-28T15:22:47Z` queda fuera.
6. **Este informe no está dentro de COPY_2**, por la misma razón que el de COPY_1 no estaba en COPY_1: un fichero no puede contener el hash del conjunto que lo incluye. Vive en la raíz del repo y es el primer candidato de la próxima pasada incremental. Lo mismo vale para `V2_RECOVERY_SNAPSHOT_EXECUTION_R1.md` (que COPY_2 sí recogió, porque ya existía) — de ahí que GAP-11 reaparezca de forma estructural, no accidental.

---

**`V2_RECOVERY_COPY_2_VERIFIED`** — 421/421 hashes coinciden, 0 faltantes, 0 extra, 0 secretos dentro, `GIT_BUNDLE_VERIFY = PASS` con los dos commits no publicados cubiertos, `stash@{0}` intacto y HEAD/ramas sin cambios. RECOVERY_COPY_1 permanece sellado e inmutable. No se inicia ninguna operación Git sobre el repositorio sin autorización explícita.
