# V2_RECOVERY_SNAPSHOT_EXECUTION_R1

**Modo:** `EXECUTE_RECOVERY_SNAPSHOT` (fase de snapshot físico únicamente). Sin operaciones Git.
**Fecha:** 2026-10-28. Ventana final de copia: `14:52:08Z` → `14:53:06Z`. Sellado: `14:55:31Z`.
**Veredicto:** `V2_RECOVERY_SNAPSHOT_VERIFIED`

---

## 1. Destino

| Campo | Valor |
|---|---|
| Snapshot | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\CHACTIVO_RECOVERY_SNAPSHOT_2026-10-28` |
| Origen | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` |
| Relación con Git | ninguna: no hay `.git` dentro, el directorio padre **no** es un repositorio (`git rev-parse --is-inside-work-tree` → falla) |
| `nested .git` (dir o file) | `0` |
| HEAD del origen al sellar | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` |
| Rama | `integrar-cambios` (`origin/integrar-cambios` en el mismo commit) |

## 2. Contadores obligatorios

```json
{
  "start_utc": "2026-10-28T14:52:08.7578639Z",
  "end_utc":   "2026-10-28T14:53:06.1660614Z",
  "SOURCE_FILE_COUNT":      3044,
  "SOURCE_BYTES":           92967980,
  "SNAPSHOT_FILE_COUNT":    3044,
  "SNAPSHOT_BYTES":         92967980,
  "HASH_MATCH_COUNT":       3044,
  "HASH_MISMATCH_COUNT":    0,
  "MISSING_IN_SNAPSHOT":    0,
  "EXTRA_IN_SNAPSHOT":      0,
  "SECRET_FILES_FOUND_IN_SNAPSHOT": 0,
  "COPY_ERRORS":            0,
  "TOUCHED_DURING_WINDOW":  0,
  "RECONCILED_PASS_TOTAL":  0
}
```

Los dos manifiestos (`origen` y `snapshot`) tienen **el mismo SHA-256**, lo que prueba igualdad byte a byte del conjunto completo:

```
9A7A4F75AE9A8D4E1B698A17E3EB457DDD0172601F3DBAEDB08395684D3F398B  _SNAPSHOT_MANIFEST_SOURCE.csv
9A7A4F75AE9A8D4E1B698A17E3EB457DDD0172601F3DBAEDB08395684D3F398B  _SNAPSHOT_MANIFEST_SNAPSHOT.csv
```

En disco: **3.050 archivos / 93.799.852 bytes** = 3.044 del corpus + 6 de metadatos del sello.

## 3. Sello

| Artefacto | SHA-256 |
|---|---|
| `_SNAPSHOT_MANIFEST_SOURCE.csv` | `9A7A4F75…5027DF` |
| `_SNAPSHOT_MANIFEST_SNAPSHOT.csv` | `9A7A4F75…5027DF` |
| `_SNAPSHOT_SEAL.json` | `3852F6BF…B6E31B` |
| `_SNAPSHOT_EXCLUSIONS.txt` | `70CDDC18…25D8E03` |
| `README.md` | `4E428762…27BB2E` |

`_SNAPSHOT_SEAL.json` contiene `sealed_utc`, HEAD, rama, upstream, conteos y hashes de manifiesto. `_SNAPSHOT_SHA256SUMS.txt` fija los cinco hashes con la marca de tiempo. `README.md` declara explícitamente que es un **RECOVERY SNAPSHOT, no un working tree**.

## 4. Cobertura

Distribución por área de primer nivel (3.044 archivos):

| Área | Archivos |
|---|---|
| `v2-integration/` (frontend V2 completo, incluido `approved/`) | 1.093 |
| raíz del repo (informes `AI_*`, `V2_*`, `R*`, SQL suelto, config) | 684 |
| `documentacion_md/` | 377 |
| `src/` (legacy V1) | 368 |
| `nuevo estilo magic patterns/` | 128 |
| `supabase/` | 55 |
| `tests/` | 55 |
| `R2_EVIDENCE/`, `R2_PUBLIC_USERS_EVIDENCE/`, `R2_3_F1_EVIDENCE/` | 49 + 31 + 15 |
| `public/` | 48 |
| `scripts/` | 24 |
| 10 bundles `CHACTIVO_*_EVIDENCE/` y `CHACTIVO_*` | 87 |
| `_bak/`, `_auditoria_opin_firebase_supabase/`, `docs/`, `functions/`, `plugins/`, `tools/`, `.claude/` | 24 |
| `plan estrategico crecimiento/` | 6 |

Contraste con Git (`coverage.ps1`, read-only):
- `git ls-files --others --exclude-standard` no cubierto → **`REAL_GAP = 0`**
- `git diff --name-only` (24 archivos modificados sin commit) ausentes del snapshot → **`MISSING_MODIFIED = 0`**

## 5. Archivos que cambiaron durante la ventana

`TOUCHED_DURING_WINDOW = 0` en la pasada final: ningún archivo tenía `LastWriteTimeUtc` posterior al inicio de la ventana. Comprobación independiente con `LastWriteTimeUtc > 2026-10-28T14:40:00Z` sobre todo el árbol (excluyendo `node_modules/.git/.build/.output/dist/.wrangler`): **0 archivos**. No hubo drift que reconciliar; no se descartó nada por"cambió mientras copiábamos".

## 6. Iteraciones hasta el conjunto final

El primer conjunto verificado no era el bueno; el cross-check contra Git y el inventario de exclusiones fueron abriendo huecos. Todas las pasadas dieron `HASH_MISMATCH = 0` para su propio conjunto — el fallo era de **alcance**, no de integridad:

| Pasada | Archivos | Hueco que la cerró |
|---|---|---|
| 1 | 2.563 | conjunto inicial de `dirRoots` |
| 2 | 2.590 | `_bak/` (4 archivos sueltos de V1) |
| 3 | 2.636 | archivos sueltos de la raíz (`.mjs`, `.sha256`) → cierra los 3 `REAL_GAP` |
| 4 | 2.692 | `.err`/`.log` dentro de `v2-integration/preserved/` (evidencia de gates) |
| 5 | 2.832 | `plugins/`, `tools/`, `.claude/`, `plan estrategico crecimiento/`, `nuevo estilo magic patterns/` |
| 6 | 2.910 | `.log`/`.err` de la raíz y de los bundles `CHACTIVO_*_EVIDENCE` |
| 7 | **3.044** | 11 directorios de primer nivel que no estaban en ninguna lista + `public/` completo |

Lección operativa: una lista de inclusión escrita a mano **siempre** deja fuera algo; el conjunto final se construye recorriendo *todos* los directorios de primer nivel menos los excluidos, no una enumeración.

## 7. Exclusiones (21 entradas, `_SNAPSHOT_EXCLUSIONS.txt`)

| Categoría | N | Detalle |
|---|---|---|
| `SECRET` | 6 | `.env`, `.env.local`, `.env.qa.local`, `.env.qa-temp.local`, `functions\.env`, `qa-gay-page-firebase-adminsdk.json` |
| `BUILD_OR_CLI` | 12 | `.git`, `node_modules`, `dist`, `.vercel`, `.firebase`, `v2-integration/.build`, `approved/{.output,.wrangler,.lovable,node_modules}`, `nuevo estilo magic patterns/node_modules`, `functions/node_modules` |
| `DEVICE_ARTIFACT` | 2 | `nul`, `public\nul` (rutas de dispositivo de Windows, no archivos) |
| `FLAGGED_CONTENT` | 1 | `documentacion_md\03-implementaciones-cambios\RESUMEN_IMPLEMENTACION.md` |

### `SECRETS_EXIST_AND_REQUIRE_SECURE_BACKUP`

Los seis archivos de la fila `SECRET` **siguen en su ubicación original, intactos**: no se copiaron, no se movieron y no se borraron. No se ha impreso ningún valor; sólo se verificó su existencia y nombre. Requieren un respaldo propio en un gestor de secretos, no un snapshot que pueda acabar relacionado con Git.

### Escaneo de contenido (sin imprimir valores)

- 165 `.log`/`.err` escaneados antes de incluirlos: 6 coinciden con la palabra `service_role` (nombre de rol SQL en `GRANT`/`REVOKE`), 0 con clave privada, JWT, URL de Postgres con contraseña o clave de Google.
- 2.726 archivos de texto del snapshot escaneados: 2 coincidencias con forma de JWT, ambas en fixtures de test (`tests/e2e/ch01-a5/debug-realtime-supabase.mjs`, `fixture-selftest.mjs`), ambas `role=anon`. La clave **anon** de Supabase es pública por diseño (viaja al navegador); no es un secreto que requiera respaldo seguro.

## 8. Lo que el owner debe saber

1. **Esto es un respaldo, no una decisión.** No hay repositorio, ni commit, ni remoto, ni `.gitignore` tocado. El árbol de trabajo original está exactamente como estaba.
2. **`nuevo estilo magic patterns/` se copió sólo como respaldo.** No es la autoridad visual; la autoridad sigue siendo `magic-approved.zip`.
3. **`.vercel/` y `.firebase/` no se copiaron** (estado de vinculación de CLI, 14 KB). Se regeneran con `vercel link` / `firebase use`. Si el owner quiere cero excepciones, se añaden en una pasada de seguimiento.
4. **`.git/` no se copió**, así que el snapshot no puede restaurar historial de commits. El historial vive en `origin` (HEAD `f2d9d7d1` está empujado).
5. El snapshot **no crece solo**: cualquier trabajo posterior a `14:55:31Z` no está dentro. Un segundo sello requiere otra ejecución.

## 9. Estado de autorizaciones

Ejecutado y permitido: copia física, hash de origen y destino, manifiestos, sello, inventario de exclusiones, README, escaneo de secretos read-only.

**No ejecutado (sigue sin autorizar):** `git add`, `git commit`, `git push`, `git init`, modificar `.gitignore`, `stash`, `reset`, `clean`, `checkout`, borrar temporales, borrar duplicados, tocar Supabase, Vercel o Producción.

---

**`V2_RECOVERY_SNAPSHOT_VERIFIED`** — 3.044/3.044 hashes coinciden, 0 faltantes, 0 extra, 0 secretos dentro. El paso siguiente (arquitectura de preservación en Git: Opción A vs Opción B de `V2_SAFE_RECOVERY_POINT_PREP_R1`) **no** se inicia sin autorización explícita del owner.
