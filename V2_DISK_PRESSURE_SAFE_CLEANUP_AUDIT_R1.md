# V2_DISK_PRESSURE_SAFE_CLEANUP_AUDIT_R1

**Modo:** `READ_ONLY / NO_DELETE / NO_MOVE / NO_MUTATION`.
**Fecha:** 2026-10-28, mediciones `15:4x–16:0xZ` (barrido completo de `%TEMP%`, directorio padre, `node_modules`, caches de usuario y perfiles).
**Veredicto:** `V2_SAFE_DISK_CLEANUP_PLAN_READY`

> Nada se ha borrado, movido ni comprimido. Este documento sólo mide y clasifica. Los comandos del §7 son para que los ejecute el owner.

---

## 0. Situación

| Métrica | Valor |
|---|---|
| Libre en `C:` | **0,69 GiB** |
| `%TEMP%` total | 10,68 GiB (284 dirs / 310 archivos sueltos) |
| `%TEMP%\chactivo-*` | **6,75 GiB** en 145 directorios |
| Directorio padre de proyectos | 23,2 GiB (38 dirs) |
| Repo `gay chat` | 1,25 GiB (116.212 archivos) |
| Recuperable de forma segura | **≈ 24,6 GiB** (de los cuales 6,89 GiB son estrictamente Chactivo) |

Con 0,69 GiB cualquier build de `approved/` (que necesita ~1,5 GiB para `node_modules` + `.output`) es una moneda al aire: si falla a mitad, deja el árbol en un estado que hay que diagnosticar. **Esto sí es un blocker operativo.**

Método: tamaños por enumeración .NET (sin seguir junctions); unicidad por **SHA-256 de cada archivo comparado contra los manifiestos de COPY_1 (3.044 hashes) y COPY_2 (421)**, es decir «¿existe este contenido exacto en algún respaldo?», no «¿existe esta ruta?».

---

## 1. `SAFE_DELETE_CANDIDATE` — 24,6 GiB

Todo lo de esta tabla se regenera desde un lockfile, un instalador o la red. `COVERED_BY_RECOVERY_COPY` se refiere a si el *contenido* está en COPY_1/COPY_2; en esta clase da igual, porque no aporta información única.

### 1.1 Caches globales (no son de Chactivo)

| # | PATH | SIZE | REGENERABLE | COVERED | UNIQUE | DELETE_RISK | SAFE | GAIN |
|---|---|---|---|---|---|---|---|---|
| 1 | `%LOCALAPPDATA%\npm-cache` | 13.150,9 MB | sí (`npm cache clean --force`; se repuebla al instalar) | n/a | no | bajo: el siguiente `npm ci` descarga de red | **SÍ** | 12,84 GiB |
| 2 | `%LOCALAPPDATA%\ms-playwright` | 2.409,2 MB | sí (`npx playwright install`) | n/a | no | bajo: sin navegadores hasta reinstalar | **SÍ** | 2,35 GiB |
| 3 | `%LOCALAPPDATA%\Yarn` | 1.169,5 MB | sí (cache de Yarn) | n/a | no | bajo | **SÍ** | 1,14 GiB |
| 4 | `%LOCALAPPDATA%\pnpm` | 385,3 MB | sí | n/a | no | bajo | **SÍ** | 0,38 GiB |
| 5 | `%USERPROFILE%\.bun\install` | 306,0 MB | sí (cache de `bun install`) | n/a | no | bajo | **SÍ** | 0,30 GiB |
| 6 | Chrome `Default\Cache` + `Code Cache` + `Service Worker` + shaders | 323,0 MB | sí | n/a | no | bajo (se repuebla al navegar) | **SÍ** | 0,32 GiB |
| 7 | Edge `Default\Cache` | 210,4 MB | sí | n/a | no | bajo | **SÍ** | 0,21 GiB |

### 1.2 Node modules y artefactos de build — Chactivo

| # | PATH | SIZE | REGENERABLE | COVERED | UNIQUE | DELETE_RISK | SAFE | GAIN |
|---|---|---|---|---|---|---|---|---|
| 8 | `gay chat\node_modules` | 511,0 MB | sí (`package-lock`) | n/a | no | bajo; requiere red | **SÍ** | 0,50 GiB |
| 9 | `gay chat\v2-integration\approved\node_modules` | 355,8 MB | sí (`bun.lock`) | n/a | no | bajo | **SÍ** | 0,35 GiB |
| 10 | `gay chat\nuevo estilo magic patterns\node_modules` | 143,0 MB | sí | n/a | no | bajo | **SÍ** | 0,14 GiB |
| 11 | `gay chat\functions\node_modules` | 46,4 MB | sí | n/a | no | bajo | **SÍ** | 0,05 GiB |
| 12 | `gay chat\dist` + `approved\.output` + `approved\node_modules\.vite` | 24,5 MB | sí (`npm run build`) | **sí**, el build desplegado está en COPY_2 (`certified-dist-4634076a`) | no | bajo | **SÍ** | 0,02 GiB |
| 13 | `chactivo-clean-build-4634076a\node_modules` + `dist` | 449,8 MB | sí | n/a (build estático sí está en COPY_2) | no | bajo | **SÍ** | 0,44 GiB |
| 14 | `chactivo-v2-agent2-contracts-20261025\node_modules` | 347,8 MB | sí | n/a | no | bajo | **SÍ** | 0,34 GiB |
| 15 | `chactivo-v2-agent3-social-onboarding-20261025\node_modules` | 355,7 MB | sí | n/a | no | bajo | **SÍ** | 0,35 GiB |

### 1.3 Workspaces temporales de Chactivo (`%TEMP%`)

Los 8 workspaces grandes son copias instaladas del frontend V2. Su **código** ocupa 37,9 MB cada uno y sólo difiere del canónico en **0,3 MB** (por probe: `routeTree.gen.ts`, `server.ts`, `styles.css`, `proposal.ts`, `runtime.tsx`, `seo.ts`, tests). Lo que pesa es `node_modules`, que es idéntico y regenerable.

| # | PATH | SIZE | REGENERABLE | COVERED | UNIQUE | DELETE_RISK | SAFE | GAIN |
|---|---|---|---|---|---|---|---|---|
| 16 | `%TEMP%\chactivo-v2-*\node_modules` (8 dirs: build, chat02, r7-0b, r7-0c-162859, r7-0c-163111, review, uplift01, vercel) | **2.778,6 MB** | sí (lockfile dentro de cada workspace) | n/a | no | bajo: borrar **sólo** `node_modules`, nunca el workspace | **SÍ** | 2,71 GiB |
| 17 | `%TEMP%\chactivo-v2-r0-tls-20261022\clean-artifact` | 388,6 MB | sí (árbol instalado del artifact exacto) | n/a | no | bajo | **SÍ** | 0,38 GiB |
| 18 | `%TEMP%\chactivo-cdp-support-closure` + `chactivo-cdp-support1` + `agent3-cdp-toast-1792943709` (perfiles Chrome de CDP) | 425,6 MB | sí (perfil de navegador desechable) | n/a | sí, pero sin valor: cache/cookies | bajo | **SÍ** | 0,42 GiB |
| 19 | `%TEMP%\r3s2` + `r3s3` (data dirs de Postgres de prueba) | 306,5 MB | sí: los `.sql` de fixture siguen en el propio directorio | n/a | no | bajo (no borrar los `.sql`) | **SÍ** | 0,30 GiB |
| 20 | `%TEMP%\node-compile-cache` | 108,0 MB | sí | n/a | no | bajo | **SÍ** | 0,11 GiB |
| 21 | `%TEMP%\vscode-stable-user-x64` (instalador de actualización de VS Code) | 237,3 MB | sí | n/a | no | bajo | **SÍ** | 0,23 GiB |

### 1.4 Perfiles de navegador de QA (directorio padre)

| # | PATH | SIZE | REGENERABLE | COVERED | UNIQUE | DELETE_RISK | SAFE | GAIN |
|---|---|---|---|---|---|---|---|---|
| 22 | `chrome-v2-profile`, `chrome-cdp-profile`, `chrome-profile-clean`, `chrome-profile-chat` | 810,2 MB | sí (perfil nuevo; se pierden sesiones QA) | n/a | sí, cache/cookies | bajo-medio: obliga a rehacer login en QA | **SÍ** | 0,79 GiB |

**Total clase SAFE: 25.243,1 MB ≈ 24,6 GiB.** De eso, estrictamente Chactivo: **7.051,5 MB ≈ 6,9 GiB**.

---

## 2. `REVIEW_REQUIRED` — 4,8 GiB medidos (4,3 GiB de ganancia potencial)

Contenido único (no está en COPY_1 ni COPY_2) o que rompe herramientas si desaparece.

| # | PATH | SIZE | UNIQUE (probe) | QUÉ ES | POR QUÉ NO ES SAFE | GAIN POTENCIAL |
|---|---|---|---|---|---|---|
| 23 | `%TEMP%\chactivo-evidence` | 279,2 MB | **277,5 MB** (2.488 f) | capturas y DOM de QA | evidencia de estados que ya no se reproducen igual | 0,27 GiB |
| 24 | `%TEMP%\chactivo-v2-visual-final-20261022` | 187,3 MB | **149,8 MB** (76 f) | capturas finales + `toolchain` (`bun-windows-x64.zip` 39,1 MB) | evidencia visual; el zip es redescargable | 0,18 GiB |
| 25 | `%TEMP%\chactivo-v2-r0-tls-20261022` (sin `clean-artifact`) | 74,3 MB | **74,3 MB** | `approved-exact.zip`, `CHACTIVO_V2_R0_BOUNDED_FIXES_SOURCE.zip`, logs de TLS | snapshots de fuente únicos; no están en ninguna copia | 0,07 GiB |
| 26 | `%TEMP%\chactivo-candidate.zip` | 11,4 MB | 11,4 MB | candidato de despliegue antiguo | duplica `approved` por dentro, pero no verificable sin abrirlo | 0,01 GiB |
| 27 | `%TEMP%\chactivo-v2-*` (código, no `node_modules`) | 304,0 MB | ≈ 2,5 MB | 8 copias del árbol con deltas de 0,3 MB | los deltas no están en COPY_1 por hash (sí en `v2-integration\preserved\` como parches) | 0 (dejar el código) |
| 28 | `chactivo-clean-build-4634076a` (worktree completo) | 482,7 MB | 4,26 MB (359 f: dotfiles, logs, `.env`) | worktree Git en `4634076a` | retirarlo es una operación Git (`worktree remove`); `.env` es secreto y COPY_2 sólo guardó 3 archivos | 0,47 GiB |
| 29 | `%APPDATA%\npm` | **3.156,5 MB** | no | paquetes globales: `vercel`, `supabase`, `firebase`, `pm2`, `claude`, `codex`, `lighthouse`, `yarn` | **borrarlo desinstala el CLI de Claude Code y el de Vercel** | 3,08 GiB |
| 30 | `%TEMP%\su_data` | 137,6 MB | sí | caché de un instalador de Windows | sin dueño identificado | 0,13 GiB |
| 31 | `%TEMP%\.opera` | 129,4 MB | sí | perfil/cache de Opera | estado de navegador ajeno a Chactivo | 0,13 GiB |

---

## 3. `DO_NOT_DELETE` — 0,94 GiB propios + ≈ 16 GiB de proyectos ajenos

| PATH | SIZE | Motivo |
|---|---|---|
| `gay chat` — fuentes, `supabase/`, `documentacion_md/`, informes, `src/` V1 | ≈ 570 MB | trabajo único; Git no lo versiona (`approved/*` ignorado) |
| `gay chat\.git` | 88,5 MB | historial; contiene los 2 commits no publicados. `git gc` recuperaría ~36 MB de objetos sueltos, pero **es una operación Git** y aquí está prohibida |
| `CHACTIVO_RECOVERY_SNAPSHOT_2026-10-28` (COPY_1) | 93,8 MB | sellado e inmutable |
| `CHACTIVO_RECOVERY_INCREMENTAL_2026-10-28` (COPY_2) | 103,3 MB | sellado, incluye el bundle de 77,9 MB |
| `CHACTIVO_RESCATE_20261007_223005` (contenido) | 106,1 MB | matrices de paridad y evidencias; su `.git` interno (80,8 MB) tampoco se toca |
| Proyectos ajenos del padre (QR 6,6 GB, `de daniel falcon` 2,0 GB, CREOVISION 1,1 GB, `horoscopo`, `chat mascotas`, FUXION…) | ≈ 16 GiB | **fuera de alcance**: no son Chactivo y no se auditan para borrado |

---

## 4. `UNKNOWN`

**0.** Todo lo ≥ 100 MB se abrió y se identificó por estructura y nombre; lo dudoso (`su_data`, `.opera`) quedó en `REVIEW_REQUIRED`, no en `UNKNOWN`.

---

## 5. `TOP_SAFE_SPACE_RECOVERY_SEQUENCE`

### Ruta A — un solo paso, cumple el objetivo 9,5 veces

| Paso | Acción | Ganancia | Acumulado |
|---|---|---|---|
| **A1** | `npm cache clean --force` | **12,84 GiB** | **12,84 GiB** |

Es la mejor relación ganancia/riesgo de todo el sistema: una caché que no contiene nada irrepetible y que se repuebla sola. *Coste:* el siguiente `npm ci` tarda más y necesita red.

### Ruta B — sólo Chactivo, sin tocar caches globales de paquetes

| Paso | Acción | Ganancia | Acumulado |
|---|---|---|---|
| B1 | Borrar `node_modules` de los 8 `%TEMP%\chactivo-v2-*` (conservar el resto) | 2,71 GiB | 2,71 |
| B2 | Borrar `%TEMP%\chactivo-v2-r0-tls-20261022\clean-artifact` | 0,38 GiB | 3,09 |
| B3 | Borrar `node_modules` del repo (4 rutas) + `dist`/`.output`/`.vite` | 1,05 GiB | 4,14 |
| B4 | Borrar `node_modules`+`dist` del worktree limpio y de los workspaces agent2/agent3 | 1,13 GiB | 5,27 |
| B5 | Borrar los 4 perfiles Chrome de QA y los 3 perfiles CDP de `%TEMP%` | 1,21 GiB | 6,48 |
| B6 | Borrar `r3s2`/`r3s3` (data dirs, conservar `.sql`) y `node-compile-cache` | 0,40 GiB | 6,89 GiB |
| — | *objetivo 10 GiB no alcanzado con B1–B6* | | |
| B7 | `%LOCALAPPDATA%\ms-playwright` (si no hay e2e a la vista) | 2,35 GiB | 9,24 |
| B8 | `%LOCALAPPDATA%\Yarn` (cache) | 1,14 GiB | **10,38 GiB** |

### Ruta C — recomendada (mixta, mínimo riesgo, orden por seguridad)

1. **A1** npm cache → 12,84 GiB.
2. **B1–B4** node_modules del repo, workspaces y worktree → +5,27 GiB (total 18,1).
3. **B5–B6** perfiles y data dirs de prueba → +1,61 GiB (total 19,7).
4. Dejar `ms-playwright`, `Yarn`, `pnpm`, `.bun` y `%APPDATA%\npm` **intactos** hasta que haga falta.
5. `REVIEW_REQUIRED` (evidencia, zips únicos) **no se toca** sin decisión del owner.

Con **A1 + B1** ya hay 15,5 GiB y el blocker desaparece; el resto es margen.

---

## 6. Lo que NO se propone (y por qué)

- **`%APPDATA%\npm` (3,08 GiB)**: contiene los binarios de `claude`, `codex`, `vercel`, `supabase`, `firebase`. Borrarlo es desinstalar el arsenal de trabajo. Sólo tendría sentido con un plan de reinstalación explícito.
- **`git gc` en el repo**: recuperaría ~36 MB de 3.659 objetos sueltos, pero es una operación Git y además exigiría reescribir packs. Ganancia irrelevante para el problema.
- **Borrar workspaces completos** (`%TEMP%\chactivo-v2-*`, agent2/agent3): cada uno guarda 0,3–0,5 MB de deltas de código que no están en COPY_1 por hash. Borrar sólo `node_modules` da el 99 % del ahorro sin esa pérdida. La eliminación completa queda para después de revisar los deltas.
- **Proyectos ajenos** (QR, CREOVISION, FUXION…): 16 GiB que resolverían el problema de golpe, pero no son Chactivo y no hay autorización ni contexto para evaluarlos.

## 7. Comandos para el owner (NO ejecutados)

```powershell
# A1 — la caché de npm (la mayor ganancia, riesgo mínimo)
npm cache clean --force
# verificación
(Get-ChildItem "$env:LOCALAPPDATA\npm-cache" -Recurse -File -Force -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum / 1GB

# B1 — node_modules de los workspaces temporales (deja el código intacto)
Get-ChildItem "$env:TEMP" -Directory -Filter 'chactivo-v2-*' | ForEach-Object {
  $nm = Join-Path $_.FullName 'node_modules'
  if (Test-Path $nm) { Remove-Item -LiteralPath $nm -Recurse -Force }
}
Remove-Item -LiteralPath "$env:TEMP\chactivo-v2-r0-tls-20261022\clean-artifact" -Recurse -Force

# B3 — node_modules del repo
foreach ($p in @(
  'node_modules',
  'v2-integration\approved\node_modules',
  'functions\node_modules',
  'nuevo estilo magic patterns\node_modules'
)) { $full = Join-Path 'C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat' $p
     if (Test-Path $full) { Remove-Item -LiteralPath $full -Recurse -Force } }
```

Cada paso es reversible en el sentido correcto: se vuelve a instalar. Ninguno toca COPY_1, COPY_2, el bundle, el stash ni el historial.

## 8. Estado de autorizaciones

Ejecutado: medición, hashing de unicidad, lectura de manifiestos.
**No ejecutado:** borrar, mover, comprimir, `git clean`, `git gc`, ni tocar COPY_1, COPY_2, Git, Supabase, Vercel o Producción.

---

**`V2_SAFE_DISK_CLEANUP_PLAN_READY`** — hay **24,6 GiB** recuperables sin pérdida de información, de los cuales **12,84 GiB en un solo comando** y **6,9 GiB estrictamente Chactivo**. La secuencia recomendada (A1 + B1–B6) libera **≈ 19,7 GiB** y deja intactos los respaldos, el historial y el trabajo único.
