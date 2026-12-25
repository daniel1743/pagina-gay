# CANONICAL_TREE_INVENTORY

Inventario medido de `v2-integration/approved` el **2026-11-03 13:08 UTC**.
Todo lo de este documento es `PRE_FREEZE_NON_AUTHORITATIVE`.

---

## §1 · Cifras

```
CANONICAL_TREE_FOUND = YES   (v2-integration/approved, HEAD del repo f2d9d7d1)

TOTAL_FILES          = 1130   (excluye node_modules de cualquier nivel)
TRACKED_FILES        = 0
UNTRACKED_FILES      = 402    (los que git consideraría nuevos: `git status -uall`)
IGNORED_FILES        = 728    (por diferencia: 1130 − 402)
MODIFIED_TRACKED     = 0      (no hay archivos trackeados que puedan estar modificados)
```

Cómo se obtiene cada número, para que sea reproducible:

```powershell
# TRACKED: la verdad de git
(git ls-files 'v2-integration/approved' | Measure-Object -Line).Lines      # 0

# UNTRACKED: lo que git ve como nuevo, archivo por archivo
git --no-pager status --porcelain -uall -- 'v2-integration/approved' | Measure-Object -Line

# TOTAL: suma de archivos por carpeta, excluyendo cualquier node_modules
# (no recorrer node_modules: son ~300 MB de dependencias, no contenido)

# IGNORED: diferencia entre los dos anteriores
```

## §2 · Composición del árbol (1130 archivos)

| carpeta | archivos | qué es | ¿entra en Git? |
|---|---|---|---|
| `src/` | 343 | **producto** | sí (re-incluido por el plan) |
| `evidence/` | 344 | evidencia de gates | **no** (`approved/evidence/`) |
| `.output/` | 246 | artefacto de build (Cloudflare) | **no** (`.output`) |
| `delivery/` | 144 | entregables; 128 de ellos son `delivery/evidence/` (capturas) | parcial: 16 sí, 128 no |
| `public/` | 10 | estáticos versionables | sí |
| `scripts/` | 6 | harnesses y generadores | sí |
| `docs/` | 4 | documentación | sí |
| `tools/` | 6 | **worker de foto** (herramienta de producción) | **no** (`approved/*` sin re-inclusión) |
| raíz de `approved/` | 25 | configuración + 8 informes `V2_*.md` + logs | 14 sí / 11 no |
| `.lovable/` | 1 | metadato del proyecto | **no** |
| `.wrangler/` | 1 | artefacto de Cloudflare | **no** |

Excluidos del conteo por ser dependencias, no contenido: `approved/node_modules/` (336 paquetes de
primer nivel) y `approved/tools/photo-worker/node_modules/` (~125 archivos vendidos por npm).

**Producto real** (`src/ + public/ + scripts/ + tools/`) = **365 archivos**.

## §3 · El hallazgo del inventario: el plan de versionado existe y no se ejecutó

`v2-integration/.gitignore` ya contiene el bloque `V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_R1`:

```gitignore
approved/*
!approved/.gitkeep
!approved/src/
!approved/public/
!approved/scripts/
!approved/docs/
!approved/delivery/
!approved/package.json
!approved/bun.lock
!approved/bunfig.toml
!approved/components.json
!approved/eslint.config.js
!approved/tsconfig.json
!approved/vite.config.ts
!approved/vitest.config.ts
!approved/.prettierrc
!approved/.prettierignore
!approved/.gitignore
!approved/AGENTS.md
!approved/README.md
!approved/roadmap.md
!approved/V2_*.md
# --- lo que sigue fuera, explícitamente ---
approved/evidence/
approved/delivery/evidence/
approved/.dev-server-*.log*
approved/**/node_modules/
```

Comprobación puntual, uno por uno:

```
!approved/package.json         → v2-integration/.gitignore:17   (re-incluido)
!approved/vite.config.ts       → v2-integration/.gitignore:23   (re-incluido)
approved/*                     → v2-integration/.gitignore:7    (tools/photo-worker/worker.ts IGNORADO)
approved/evidence/             → v2-integration/.gitignore:33   (IGNORADO)
approved/delivery/evidence/    → v2-integration/.gitignore:34   (IGNORADO)
```

Consecuencias medidas (no interpretadas):

1. **`TRACKED_FILES = 0`.** El plan está escrito; el `git add` nunca ocurrió. Por eso hoy el árbol
   canónico vive en **una sola copia local**.
2. **`approved/tools/**` no está re-incluido.** El worker de foto (incluido
   `tools/photo-worker/PRODUCTION_CANDIDATE.md`) **no entraría en Git** ni con `git add -A`. Si el
   freeze se apoyara sólo en Git, la herramienta de producción quedaría fuera.
3. **`approved/evidence/**` y `approved/delivery/evidence/**` quedan fuera por decisión**, y está
   documentado en el propio `.gitignore`. El freeze debe respetarlo, pero el hash **sí** los cubre
   (ver `FREEZE_HASH_PLAN.md` §3).

## §4 · Qué significa «modificado» aquí

`MODIFIED_TRACKED = 0` **no** significa «el árbol está limpio»: significa que no hay nada trackeado,
así que la categoría `M` no puede existir. La lectura correcta es:

```
el árbol no está limpio ni sucio: no está versionado
```

Por eso el freeze no puede basarse en `git status`. Se basa en el manifiesto de hashes
(`FREEZE_HASH_PLAN.md`), que no depende de Git.

## §5 · Muestra de hashes del estado actual (`PRE_FREEZE_NON_AUTHORITATIVE`)

Doce archivos representativos, hasheados hoy con el método que usará el manifiesto. **No** es un
manifiesto de release: es una muestra para dejar constancia del método y del estado. Los valores
cambiarán si un escritor toca el archivo antes de `G0`.

| archivo | SHA-256 (16 primeros) | bytes | mtime UTC |
|---|---|---|---|
| `src/server.ts` | `b6564893fddcf04f` | 7.372 | 2026-11-02 19:31 |
| `vite.config.ts` | `96fc6ea4223bc418` | 3.818 | 2026-11-02 17:41 |
| `src/shared/runtime-environment.ts` | `f0b163766cc70154` | 6.835 | 2026-10-29 23:22 |
| `src/contracts/capabilities.json` | `aa97172fd2ca504a` | 49.673 | 2026-11-02 21:33 |
| `public/robots.txt` | `ec68b5016a408675` | 292 | 2026-11-02 18:39 |
| `package.json` | `a8ae4284c81463c4` | 3.451 | 2026-10-28 17:44 |
| `tools/photo-worker/worker.ts` | `94b62c64b544c287` | 8.567 | 2026-11-02 18:01 |
| `scripts/qa-v2-principal.ts` | `0648d534c350f5e3` | 31.438 | 2026-11-02 21:18 |
| `delivery/CONTRACTS.sha256` | `21a6fd3d177749ea` | 474 | 2026-10-22 19:45 |
| `evidence/principal500-and-opin-migration-continuation-r1/STATUS.json` | `864bc21fb26524ca` | 4.225 | 2026-11-02 22:22 |
| `src/routes/_app/perfil.tsx` | `5ed0bd66675c1272` | 12.939 | 2026-11-02 22:09 |
| `src/test/rooms-ports.test.ts` | `81c350374cda4937` | 12.622 | 2026-11-02 21:38 |

Observación útil que sale de la muestra: `delivery/CONTRACTS.sha256` es de **2026-10-22**, diez días
antes que el resto. Es un checksum de contratos congelado en su momento; **no** cubre los archivos
de producto que cambiaron después (`src/server.ts` 11-02, `perfil.tsx` 11-02…). No sirve como hash
del árbol y no debe confundirse con el manifiesto de `G0`.

## §6 · Lo que el inventario no decide

- No decide si `approved` entra en Git (decisión del owner; rutas A/B de G1).
- No decide si `tools/` debe versionarse (hoy no lo está; ver §3).
- No borra, no limpia, no mueve, no agrega nada a Git.
- No fija el total definitivo: `TOTAL_FILES` cambiará si un escritor toca un archivo.
- No sustituye al manifiesto de `G0`: describe el estado, no lo congela.

