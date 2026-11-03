# V2_SAFE_RECOVERY_POINT_PREP_R1

**Modo:** `READ_ONLY_PLANNING + FILE_INVENTORY`
**Fecha:** 2026-10-28
**Estado del bloqueador:** `P0_OPERATIONAL_BLOCKER / RECOVERY_POINT_REQUIRED` — aceptado. No se avanza con features hasta cerrar preservación.
**Precedente:** `V2_WORKTREE_PERSISTENCE_RECOVERY_AUDIT_READY`

> **Nada de esto se ejecutó.** No hay `git add`, `commit`, `push`, `init`, `stash`, `reset` ni `checkout`; no se modificó `.gitignore`; no se movió ni borró ningún archivo; no se tocó Supabase, Vercel ni Production. Los comandos de §4 son propuestas.
>
> **Contabilidad:** este informe es el único archivo creado (untracked 1272 → 1273).

---

## 0. El estado se mueve mientras auditamos

Entre la auditoría de las 11:03 y este inventario aparecieron **dos archivos nuevos** que no creó esta sesión:

```
V2_NOTIFICATIONS_R6_42P01_EXACT_ROOT_CAUSE_R1.md     (28 645 B, 11:20)
V2_NOTIFICATIONS_R6_42P01_PINPOINT_DIAGNOSTIC_R1.sql (51 486 B, 11:15)
```

Lo que confirma el diagnóstico y fija una regla para todo el plan: **el snapshot debe tomarse en un instante congelado y verificarse por hash**, no "cuando se pueda". Si otro agente sigue escribiendo, la copia y los manifiestos no coincidirán.

Recuento vigente en este momento: **1272 untracked**, **24 tracked modificados**, **195 entradas ignoradas**, HEAD `f2d9d7d1`.

---

## 1. Clasificación del corpus

### Grupo A — `V2 CANONICAL FRONTEND`

`v2-integration/approved/**` — **IGNORADO entero** por `v2-integration/.gitignore` (`approved/*`). Sin `.git` anidado.

| Métrica | Valor |
| --- | --- |
| Archivos (excl. `node_modules`, `.output`, `.wrangler`, `.dev-server-*`) | **523** |
| Tamaño | **46 MB** |
| `src/` | 240 archivos |
| `evidence/` | 103 archivos (6,0 MB) |
| Archivos sueltos en la raíz de `approved/` | 23 |
| Composición `src/` | `contracts` 5 · `proposals` 7 · `components/v2` 57 · `routes` 32 · `test` 51 · `v2` 8 · `styles.css` |
| Recuperable desde Git | **NO** |

### Grupo B — `ROOT PROJECT ARTIFACTS`

| Subgrupo | Archivos | Tamaño | Estado Git |
| --- | --- | --- | --- |
| Ráiz sueltos (todos los informes y paquetes) | **602** (297 `.md`, 69 `.sql`, 211 `.json`, 25 otros) | **13 MB** | UNTRACKED |
| `tests/` | 36 untracked + 19 tracked | 516 KB | mixto |
| `scripts/` | 17 untracked + 7 tracked | 300 KB | mixto |
| `supabase/` | 6 untracked + 42 tracked | 441 KB | mixto |
| `v2-integration/preserved/` | **503** en 26 bundles | 6,0 MB | UNTRACKED |
| Resto de `v2-integration/` (`push-architecture`, `reference`, `src`, `tests`, `seo`, configs) | 66 | 2,9 MB | UNTRACKED |
| `R2_EVIDENCE/` · `R2_PUBLIC_USERS_EVIDENCE/` · `R2_3_F1_EVIDENCE/` | 32 · 14 · 10 | 1,4 MB | UNTRACKED / IGNORED (mixto) |
| `_bak/`, `_auditoria_opin_firebase_supabase/`, `documentacion_md/`, `docs/` | 11 untracked (+ 19 ignorados) | < 1 MB | mixto |

Familias dentro de los 602 sueltos: `R2_*` 337 · `CHACTIVO_*` 52 · `V2_*` 64 · `CH01_*` 40 · `AI_*` 26 · `ASSISTANT_*` 14 · `CHAT2_*` 14 · `PUBLIC_USERS_*` 13.

### Grupo C — `LEGACY MODIFIED TRACKED`

**24 archivos** en el frontend legacy de la raíz, +119 / −119: migración de paleta `purple` → azul de marca. En Git sólo existe la versión **anterior**; los cambios están únicamente en disco.

`public/version.json` + 23 en `src/components/**` y `src/pages/**` (lista completa en `V2_WORKTREE_PERSISTENCE_RECOVERY_AUDIT_R1.md` §2).

### Grupo D — `SECRETS / NEVER_PRESERVE_IN_GIT`

Seis archivos con material sensible real (§2). Todos ya están ignorados por Git; el riesgo es que un respaldo los arrastre.

### Grupo E — `TEMPORARY / DUPLICATE / DO_NOT_USE_AS_SOURCE_OF_TRUTH`

| Fuente | Volumen | Naturaleza |
| --- | --- | --- |
| `%TEMP%\chactivo-v2-chat02-20261025` | 473 MB | copia del workspace, **sin `.env`** |
| `%TEMP%\chactivo-v2-build-20261025` | 434 MB | copia del workspace |
| `%TEMP%\chactivo-v2-backup-20261025` | 37 MB | `canonical-source-2026-10-25.tar.gz` + `.sha256` |
| `%TEMP%\chactivo-evidence` | 285 MB | capturas antiguas, **no están en el repo** |
| `%TEMP%\chactivo-cdp-*` (~12) | 40–68 MB c/u | perfiles de Chrome para CDP, desechables |
| `chactivo-v2-agent2-contracts-20261025/` (escritorio) | 468 MB | variante Agent 2, sin `.git` |
| `chactivo-v2-agent3-social-onboarding-20261025/` (escritorio) | 474 MB | variante Agent 3, sin `.git` |
| `certified-dist-4634076a/` (escritorio) | 15 MB | dist certificado, sin `.git` |
| Basura local en raíz | 30 archivos, 433 KB | `_*.cjs`, `_*.err`, `_*.txt`, `_post_now*.sql/json`, `_z.txt` |

**Ninguna de estas fuentes puede ser la fuente de verdad del snapshot.** Se incluyen sólo como redundancia posterior, y `%TEMP%` se considera volátil por definición.

### Totales del corpus a preservar (A + B + C)

| Grupo | Archivos | Tamaño |
| --- | --- | --- |
| A · `approved/` | 523 | 46 MB |
| B · artefactos de raíz + trabajo | ~1 320 | ~24 MB |
| C · legacy modificado | 24 (de 347 en `src/`) | ~5,5 MB (el `src/` entero) |
| **Total snapshot** | **~1 900** | **≈ 76 MB** |

---

## 2. Secretos detectados

Barrido en **modo lectura** por nombre de archivo y por patrón de contenido (`rg -c`, sólo rutas y recuentos). **No se volcó, copió ni transcribió ningún valor.** Los patrones son heurísticos (JWT, `AIza…`, `sk-…`, `-----BEGIN PRIVATE KEY`, `service_role`, cadenas `postgres://user:pass@`, `sbp_`, `ghp_`, `xox…`).

| `PATH` | `TYPE` | `RISK` | `ACTION` |
| --- | --- | --- | --- |
| `.env` (3 264 B) | 2 JWT (claves Supabase) + 2 `AIza…` | **CRÍTICA** | **EXCLUDE** |
| `.env.local` (651 B) | 1 JWT | **ALTA** | **EXCLUDE** |
| `.env.qa.local` (2 116 B) | 2 JWT + 1 `AIza…` | **CRÍTICA** | **EXCLUDE** |
| `.env.qa-temp.local` (537 B) | 2 JWT | **ALTA** | **EXCLUDE** |
| `functions/.env` (283 B) | 1 JWT | **ALTA** | **EXCLUDE** |
| `qa-gay-page-firebase-adminsdk.json` (2 386 B) | **Firebase service account con bloque `PRIVATE KEY`** | **CRÍTICA** | **EXCLUDE** |
| `.vercel/` | config de CLI (projectId/orgId) | BAJA | **EXCLUDE** |
| `.firebase/` | config de CLI | BAJA | **EXCLUDE** |
| `documentacion_md/03-implementaciones-cambios/RESUMEN_IMPLEMENTACION.md` | cadena con forma `AIza…` (30 car.) | **MEDIA** | **EXCLUDE** (o redactar) |
| `tests/e2e/ch01-a5/fixture-selftest.mjs` y `debug-realtime-supabase.mjs` | cadenas con forma JWT (36 y 118 car., **1 segmento**) | BAJA | INCLUDE (verificado: no son JWT reales) |
| `v2-integration/approved/bun.lock` | coincidencia `eyJ…` de 30 car., **1 segmento** | BAJA | INCLUDE (falso positivo) |
| `a52_freeze_snapshot.json` | 241 menciones de `service_role` como **nombre de rol**, sin credenciales | BAJA | INCLUDE (revisar) |
| `AI_CREDENTIAL_EXPOSURE_MATRIX.json`, `AI_CREDENTIAL_CONTAINMENT_REPORT.md`, `AI_SECRET_REMEDIATION_PLAN.md` | informes de exposición; pueden contener fragmentos de claves | **MEDIA** | **REVISAR antes de commitear** |

Reglas que salen de esto, para todo el plan:

1. `EXCLUDE` incondicional en snapshot y en Git: `.env`, `.env.*` (salvo `.env.example`), `qa-gay-page-firebase-adminsdk.json`, `.vercel/`, `.firebase/`.
2. Los `.env.example` **sí** pueden incluirse: no contienen valores.
3. `documentacion_md/…/RESUMEN_IMPLEMENTACION.md` y los tres informes de credenciales se revisan **antes** de añadirse a cualquier commit.
4. Ningún `git add -A` / `git add .` en este repositorio, en ninguna fase.

**Límite honesto:** es un barrido por patrones, no un escáner de entropía. Un secreto con formato no reconocible no habría aparecido. Si el owner quiere certeza, el paso siguiente es `gitleaks detect` sobre el snapshot (herramienta aparte, no instalada aquí).

---

## 3. Dos estrategias

### OPTION A — `single_repo / des-ignorar approved selectivamente`

Cambiar `v2-integration/.gitignore` de `approved/*` a ignorar sólo dependencias y build, y versionar el fuente de `approved/` en el repo principal.

| Dimensión | Evaluación |
| --- | --- |
| Ventajas | Un solo historial y un solo `git clone` recupera todo; commits atómicos entre contrato y su UI; sin repos anidados; sin segunda credencial/remoto. |
| Riesgos | **+46 MB y 523 archivos** en un repo que ya pesa; el historial es permanente (un secreto colado exige reescribir historia, **prohibido por AGENTS.md**); mezcla dos codebases con ciclos de vida distintos (legacy en raíz, V2 en `v2-integration/`); más ruido en cada `git status`. |
| Lovable | **Alto**: los pushes al branch conectado sincronizan a Lovable. Un subárbol de 500 archivos ajeno a la app raíz es ruido que puede confundir su sincronización. Mitigable si se usa un branch **no conectado**. |
| Vercel | **Nulo funcional**: `vercel.json` construye desde la raíz (`npm run build` → `dist`) y no toca `v2-integration/`. Sólo crece el tamaño del clon. |
| CI | **Ninguno**: no existe `.github/workflows`. |
| Rutas relativas | **Ninguno**: los archivos no se mueven. |
| Repo anidado | No aplica. |
| Facilidad de recuperación | **Alta**: una sola operación. |

### OPTION B — `separate_private_repo_for_approved`

`git init` dentro de `v2-integration/approved/`, `.gitignore` propio, remoto privado aparte.

| Dimensión | Evaluación |
| --- | --- |
| Ventajas | Cero fricción con el repo/Lovable principal; historial del frontend V2 independiente y limpio; puede ser **privado aunque el repo principal sea público**; políticas de secretos aisladas; el snapshot de preservación es natural (es el mismo directorio). |
| Riesgos | Dos repos que respaldar y dos remotos que recordar; **riesgo de repo anidado**: en el repo externo `approved/` sigue ignorado, pero un `git add -A` mal lanzado podría registrarlo como gitlink; y sobre todo **confusión operativa**: desde `approved/` cualquier comando git resuelve al repo interno, no al externo (le pasó a esta misma sesión al principio). |
| Lovable | **Ninguno** sobre el proyecto principal. Precaución: `approved/` contiene `.lovable/`; si Lovable ya gestiona ese directorio por su propio canal, un segundo `.git` podría chocar. **Requiere confirmar el vínculo antes de ejecutar.** |
| Vercel | **Nulo**: el deploy es del proyecto raíz. |
| CI | **Ninguno**. |
| Rutas relativas | **Ninguno**: los archivos no se mueven. |
| Repo anidado | **Medio**, mitigable con una regla explícita: «ningún comando git desde `approved/` sin saber qué repo es» y `git -C` siempre con ruta explícita. |
| Facilidad de recuperación | **Alta**, con dos clones en lugar de uno. |

### Recomendación

**OPTION B**, por una razón concreta y no estética: el repo principal está conectado a Lovable y su historia es irreversible; el valor del frontend V2 (523 archivos, 46 MB, en evolución diaria) merece un historial propio que no ensucie ni arriesgue el de la app legacy.

Condiciones antes de ejecutarla, que el owner debe resolver:

1. **Visibilidad del repo `daniel1743/pagina-gay`**: si es público, el repo de `approved/` debe ser **privado** obligatoriamente (contiene evidencia, SQL y decisiones de producto).
2. **Vínculo Lovable de `approved/`**: confirmar si `.lovable/` implica que Lovable ya sincroniza ese directorio por otro canal. Si es así, no inicializar git allí: usar **OPTION A restringida a un branch dedicado no conectado** como respaldo inmediato.
3. **Si hay prisa**: un branch huérfano (`--orphan preservation/v2-2026-10-28`) con una **copia** de `approved/` en el repo actual preserva el estado sin tocar `.gitignore`, al coste de duplicar los archivos. Es el camino más rápido a un `git clone` recuperable, y es reversible (se borra la rama y ya).

---

## 4. Snapshot local previo a Git (`NO EJECUTADO`)

Objetivo: una copia física independiente de todo el corpus crítico, **sin secretos**, con manifiesto de hashes, antes de tocar `.gitignore`, commits o repos.

| Parámetro | Valor propuesto |
| --- | --- |
| Destino | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\CHACTIVO_RECOVERY_SNAPSHOT_2026-10-28\` |
| Estructura | `v2-integration/` · `root/` · `legacy/src/` · `tests/` · `scripts/` · `supabase/` · `MANIFEST_SNAPSHOT.csv` · `SHA256SUMS.txt` |
| Archivos | ≈ **1 900** |
| Tamaño estimado | ≈ **76 MB** (46 V2 + 12,6 raíz + 6 preserved + 5,5 legacy + 3 resto + 1,3 tests/scripts/supabase) |
| Duración estimada | 1–3 min en disco local |
| Destructivo | **No**: sólo crea una carpeta nueva; no toca el origen |

**Inclusión:** `v2-integration/approved/**` (fuente y evidencia, sin dependencias ni build) · `v2-integration/{preserved,push-architecture,reference,src,tests,seo}` y sus configs (`capabilities.json`, `environment-manifest.json`, `package.json`, `.gitignore`, `.env.example`) · los 602 archivos sueltos de raíz **salvo basura `_*`** · `src/` legacy (para conservar los 24 modificados) · `public/version.json` · `tests/` · `scripts/` · `supabase/`.

**Exclusión:** `.env`, `.env.local`, `.env.qa.local`, `.env.qa-temp.local`, `functions/.env`, `qa-gay-page-firebase-adminsdk.json`, `.vercel/`, `.firebase/`, `node_modules/`, `.output/`, `.wrangler/`, `.build/`, `.lovable/`, `dist/`, `.git/`, `*.log`, `*.err`, `_*.cjs`, `_*.js`, `_*.txt`, `_post_now*`, `_post_close*`, `_z.txt`, `documentacion_md/03-implementaciones-cambios/RESUMEN_IMPLEMENTACION.md`.

**Comando exacto propuesto (PowerShell 7):**

```powershell
$Src = 'C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat'
$Dst = 'C:\Users\Lenovo\Desktop\proyectos desplegados importante\CHACTIVO_RECOVERY_SNAPSHOT_2026-10-28'
$NoDirs  = @('node_modules','.output','.wrangler','.build','.lovable','.vercel','.firebase','dist','.git')
$NoFiles = @('.env','.env.local','.env.qa.local','.env.qa-temp.local',
             'qa-gay-page-firebase-adminsdk.json','*.log','*.err')
New-Item -ItemType Directory -Path $Dst -Force | Out-Null

# 1 · Frontend V2 canónico
robocopy "$Src\v2-integration\approved" "$Dst\v2-integration\approved" /E /XD $NoDirs /XF $NoFiles /R:1 /W:1 /NFL /NDL /NJH /NJS /NP

# 2 · Resto de v2-integration (incluye preserved)
robocopy "$Src\v2-integration" "$Dst\v2-integration" /E /XD approved node_modules .build .output .wrangler /XF $NoFiles /R:1 /W:1 /NFL /NDL /NJH /NJS /NP

# 3 · Artefactos sueltos de la raíz
New-Item -ItemType Directory -Path "$Dst\root" -Force | Out-Null
Get-ChildItem -Path $Src -File | Where-Object {
  $_.Extension -in '.md','.sql','.json' -and
  $_.Name -notmatch '^_' -and
  $_.Name -notin @('.env','.env.local','.env.qa.local','.env.qa-temp.local','qa-gay-page-firebase-adminsdk.json')
} | Copy-Item -Destination "$Dst\root" -Force

# 4 · Legacy afectado y directorios de trabajo
robocopy "$Src\src"      "$Dst\legacy\src" /E /XF $NoFiles /R:1 /W:1 /NFL /NDL /NJH /NJS /NP
robocopy "$Src\tests"    "$Dst\tests"      /E /XD node_modules /R:1 /W:1 /NFL /NDL /NJH /NJS /NP
robocopy "$Src\scripts"  "$Dst\scripts"    /E /XD node_modules /R:1 /W:1 /NFL /NDL /NJH /NJS /NP
robocopy "$Src\supabase" "$Dst\supabase"   /E /R:1 /W:1 /NFL /NDL /NJH /NJS /NP
Copy-Item "$Src\public\version.json" "$Dst\legacy\public-version.json" -Force
```

**Verificación por hash y conteo:**

```powershell
# 5 · Manifiesto del snapshot
Get-ChildItem -Path $Dst -Recurse -File |
  Where-Object { $_.Name -notin @('MANIFEST_SNAPSHOT.csv','SHA256SUMS.txt') } |
  ForEach-Object {
    [pscustomobject]@{
      Rel    = $_.FullName.Substring($Dst.Length + 1)
      Bytes  = $_.Length
      SHA256 = (Get-FileHash $_.FullName -Algorithm SHA256).Hash
    }
  } | Sort-Object Rel |
  Export-Csv "$Dst\MANIFEST_SNAPSHOT.csv" -NoTypeInformation -Encoding UTF8

$all = Get-ChildItem -Path $Dst -Recurse -File
"archivos = $($all.Count)"
"bytes    = $(($all | Measure-Object Length -Sum).Sum)"

# 6 · Suma de integridad del propio manifiesto + sello de tiempo
(Get-FileHash "$Dst\MANIFEST_SNAPSHOT.csv" -Algorithm SHA256).Hash | Set-Content "$Dst\SHA256SUMS.txt"
Get-Date -Format o | Add-Content "$Dst\SHA256SUMS.txt"

# 7 · Comparación origen↔snapshot: repetir el paso 5 con los mismos filtros sobre $Src
#     y comparar ambos CSV. Criterio de aceptación: cero diferencias de SHA256 para toda
#     ruta incluida, y cero archivos EXCLUDE presentes en el snapshot.

# 8 · Proteger la copia
Get-ChildItem "$Dst" -Recurse -File | ForEach-Object { $_.IsReadOnly = $true }
```

**Criterio de aceptación:** `archivos` y `bytes` dentro de ±2 % de la estimación; ninguna ruta de la lista de exclusión dentro del snapshot; cero discrepancias de SHA-256 entre origen y copia; manifiesto sellado con su propio hash.

**Por qué esto antes de tocar Git:** deja una copia física independiente del historial. Si un commit sale mal, o si `approved/` se inicializa y algo se descarta, el snapshot sigue ahí. Y el snapshot coincide exactamente con lo que después se versiona, así que sirve de referencia para verificar que ningún archivo se quedó fuera.

---

## 5. Plan de commits (derivado del estado real, `NO EJECUTADO`)

Regla transversal: **rutas explícitas siempre**, nunca `-A`. Cada commit excluye `.env*`, el service account de Firebase, `.vercel/`, `.firebase/`, `_*`, `*.err`, `*.log`.

| # | Commit | Contenido | Archivos | Depende de |
| --- | --- | --- | --- | --- |
| 1 | `docs(governance): paquetes de auditoría y decisiones` | `V2_*.md` (48) · `ASSISTANT_*.md` (14) · `AI_*.md` (19) · `CHATIVO/V1→V2` informes sueltos | ~90 | snapshot hecho |
| 2 | `docs(security): auditoría de credenciales y contención` | `AI_CREDENTIAL_*`, `AI_SECRET_*`, `AI_POSTREVOCATION_*`, `AI_PUBLIC_ASSET_*` | ~20 | revisar fragmentos de claves (§2) |
| 3 | `sql(backend): paquetes R2 / CH01 / notificaciones` | 69 `.sql` de raíz + `supabase/migrations/` (6 nuevos) + `supabase/preflight/` | ~75 | — |
| 4 | `chore(preserved): bundles de Agent 1/2/3` | `v2-integration/preserved/**` (503) | 503 | — |
| 5 | `test(harness): arneses A5 / CH01 / chat2` | `tests/**` (36 nuevos) + `scripts/**` (17 nuevos) | ~53 | — |
| 6 | `style(legacy): migración de paleta a azul de marca` | los 24 modificados (Grupo C) | 24 | — |
| 7 | `docs(reports): informes de producto y migración` | `CHACTIVO_*`, `R2_*`, `CH01_*`, `CHAT2_*`, `PUBLIC_USERS_*` restantes | ~430 | — |
| 8+ | **V2 (sólo si OPTION A / branch huérfano)** | 8a `contracts+proposals` (12) · 8b `shell+routes` (89) · 8c `chat` · 8d `support` · 8e `evidence` (103) · 8f `docs AGENTS/README` (23) | 523 | opción decidida |

Orden elegido por dos criterios: **primero lo que no puede romper nada** (documentos, SQL, bundles), y **las piezas de código se separan por dominio** para que un `git revert` sobre chat no arrastre soporte. El commit del legacy va solo y aislado porque es el único que modifica código en producción.

Notas:

- El grupo 8 no puede entrar en este repo sin tocar `.gitignore`. Si se elige OPTION B, esos commits van al repo nuevo, en ese mismo orden interno.
- Un `git status` limpio después del plan debe dejar visibles **sólo** los grupos D (secretos) y E (basura/temporales), que es exactamente el estado deseado.
- La limpieza de basura (`_*.cjs`, `_*.err`) y de `_bak/` es un commit aparte y posterior, y **requiere autorización**: el brief prohíbe borrar.

---

## 6. Qué requiere autorización explícita del owner

| Acción | Por qué |
| --- | --- |
| Ejecutar el snapshot de §4 | Escribe ~76 MB fuera del repo (no destructivo, pero crea estado) |
| Cualquier `git add` / `git commit` / `git push` | Prohibido en este brief |
| Elegir OPTION A / OPTION B / branch huérfano | Decide arquitectura Git y remotos |
| `git init` dentro de `approved/` | Crea repo anidado |
| Modificar `v2-integration/.gitignore` | Cambia qué es versionable en todo V2 |
| Push de `security/clean-build-4634076a` | Rama sólo local; su push publica 2 cambios sin certificar |
| Borrar o mover basura y `_bak/` | Prohibido en este brief |
| Commitear `documentacion_md/…/RESUMEN_IMPLEMENTACION.md` o los informes `AI_CREDENTIAL_*` | Pueden contener material sensible (§2) |

---

## 7. Límites de este documento

1. **No se ejecutó nada.** Los comandos son propuestas no validadas contra el filesystem real; el recuento de archivos del snapshot es una estimación a partir de los inventarios de §1.
2. **La cifra de tamaño (≈76 MB) es calculada**, no medida: `du` da tamaños de disco con bloque, no bytes reales; el `bytes` exacto saldrá de §4 paso 5.
3. **El barrido de secretos es heurístico** por patrones de nombre y contenido; no detecta un secreto con formato arbitrario.
4. **No se verificó el estado de GitHub** más allá de las refs locales (`origin/integrar-cambios` = `f2d9d7d1`); no se ejecutó `fetch`.
5. **El working tree sigue moviéndose** (§0). Todo el plan asume una ventana de congelación acordada con el owner antes de ejecutar el snapshot.

---

**`V2_SAFE_RECOVERY_POINT_PREP_READY`**

Me detengo aquí. No se ejecutó ningún cambio; no hago commit ni push sin autorización explícita.
