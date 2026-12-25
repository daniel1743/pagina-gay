# BACKUP_PROTECTION_REQUIREMENTS

Regla permanente y qué hay que proteger **antes** de congelar. Este documento **no ejecuta** ningún
backup, no borra nada y no decide push.

---

## §0 · La regla

```
BACKUP_FIRST_100

NO borrar worktrees.
NO borrar backups.
NO borrar temporales de trabajo.
NO borrar archivos untracked.
```

Un árbol que sólo existe en un disco no está congelado: está en riesgo. El freeze sin copia no es un
freeze, es una apuesta.

## §1 · El riesgo concreto de hoy, medido

```
TRACKED_FILES      = 0
UNTRACKED_FILES    = 402   (los que git consideraría nuevos)
IGNORED_FILES      = 728
COPIA_REMOTA       = ninguna
```

Traducción: **1.130 archivos, 0 en Git, 0 en remoto.** Si este disco falla entre hoy y `G0`, se pierde
el árbol canónico completo. No hay una segunda copia de la que tirar.

Y hay una asimetría que importa: de esos 1.130, sólo **402** entrarían en Git con `git add -A`. Los
otros 728 —incluida la evidencia de los gates y el worker de foto— **no** los recuperaría ni un
`git clone`.

## §2 · `WHAT_MUST_BE_PROTECTED_BEFORE_FREEZE`

| # | qué | por qué | ¿lo cubre un `git add`? | riesgo si se pierde |
|---|---|---|---|---|
| P-1 | `approved/src/` (343) | **el producto** | sí | total: no hay release |
| P-2 | `approved/public/` (10) | estáticos, robots, sitemap, iconos | sí | release sin assets |
| P-3 | `approved/scripts/` (6) | build, sitemap, harnesses QA | sí | build no reproducible |
| P-4 | `approved/package.json`, `bun.lock`, `bunfig.toml`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`, `components.json`, `.prettierrc`, `.prettierignore` | reproducibilidad del build | sí | build no reproducible |
| P-5 | `approved/tools/photo-worker/` (6) | worker de foto + candidato de producción | **NO** | se pierde la herramienta y su documento de producción |
| P-6 | `approved/evidence/` (344) | prueba de cada gate (QA, legal, norms, principal…) | **NO** | sin evidencia, los cierres no son auditables |
| P-7 | `approved/delivery/` (144; 16 re-incluidos) | entregables y capturas visuales | parcial | se pierde la prueba visual |
| P-8 | `approved/docs/` (4) + `*.md` de la raíz (8 `V2_*` + README/AGENTS/roadmap) | criterio y contratos del proyecto | sí | se pierde el porqué |
| P-9 | `v2-integration/preserved/**` (fuera de `approved`) | los paquetes de gate: G1, HG-03, certificaciones, ledger | **NO** (cortafuegos `preserved/`) | se pierde la cadena de custodia del release |
| P-10 | `.env.qa-temp.local`, `.env.local` (raíz del repo) | entorno QA local | **NO** (regla de secretos) | se pierden credenciales locales; **no** deben copiarse al paquete ni a un repo |

P-5, P-6, P-7 y P-9 son los que más duelen, porque son exactamente los que un `git push` no salvaría.

## §3 · Opciones de protección (el owner decide; este gate no ejecuta ninguna)

| opción | cubre | coste | comentario |
|---|---|---|---|
| **A · `git add` de la ruta canónica + commit local** | P-1…P-4, P-8 | bajo | no protege contra fallo de disco hasta que haya push o clon; deja `tools/`, `evidence/`, `preserved/` fuera |
| **B · commit local + push a un remoto** | todo lo re-incluido | medio | exige la decisión de ruta B que G1 dejó abierta; **no** se hace en este gate |
| **C · copia física a otro volumen** (`robocopy /MIR`) | **todo** | bajo | la más simple y la única que cubre P-5, P-6, P-7 y P-9 sin tocar Git |
| **D · archivo comprimido fechado** (`Compress-Archive`) | todo | bajo | sirve además como evidencia de "qué había en el momento del freeze" |
| **E · ampliar `.gitignore` para incluir `tools/`** | P-5 | bajo | decisión de política; hoy `approved/*` lo excluye |

Recomendación mínima para `G0` (no ejecutada): **C + D antes de hashear**, y decidir A/B/E por
separado. La copia física no requiere ninguna decisión de producto y elimina el escenario de "un solo
disco".

## §4 · Prohibiciones explícitas

```
PROHIBIDO borrar worktrees
PROHIBIDO borrar backups existentes
PROHIBIDO borrar temporales de trabajo
PROHIBIDO borrar archivos untracked
PROHIBIDO `git clean` (cualquier variante)
PROHIBIDO `git checkout -- .`, `git reset --hard`
PROHIBIDO mover o renombrar directorios del árbol para "ordenarlo"
```

Nada de esto lo ha hecho este gate, y nada de esto debe hacerlo el ejecutor de `G0`. Si alguien
necesita limpiar, primero copia (C o D) y después decide — con el árbol ya protegido.

## §5 · Verificación de que la protección existe (antes de la firma de freeze)

```powershell
# 1 · ¿hay segunda copia? (ejemplo de comprobación, no de ejecución)
Test-Path 'D:\backup\chactivo-v2-approved-YYYYMMDD'      # True = hay copia
(Get-ChildItem 'D:\backup\chactivo-v2-approved-YYYYMMDD' -Recurse -File | Measure-Object).Count

# 2 · ¿la copia coincide? (mismo manifest, mismo tree_hash)
node GENERATE_G0_TREE_MANIFEST.mjs --root '<ruta-de-la-copia>/approved' --out "$env:TEMP\g0copy"
# tree_hash debe ser idéntico al del árbol vivo

# 3 · ¿cuántos archivos quedarían fuera de Git?
(git --no-pager status --porcelain -uall -- 'v2-integration/approved' | Measure-Object -Line).Lines
```

Criterio de `BACKUP_PROTECTION_CONFIRMED = YES`:

```
existe al menos una copia fuera del disco principal
Y su tree_hash es idéntico al del árbol vivo
Y se sabe qué archivos no están en Git (para no confundir "protegido" con "versionado")
```

## §6 · Estado

```
BACKUP_PROTECTION_CONFIRMED  = NO
COPIES_OUTSIDE_PRIMARY_DISK  = 0
FILES_NOT_IN_GIT             = 728
FILES_NOT_RECOVERABLE_BY_CLONE = 728 + (preserved/, que no se versiona)
```

```
BACKUP_PROTECTION_PLAN_READY = YES   (este documento)
BACKUP_EXECUTED              = NO
```
