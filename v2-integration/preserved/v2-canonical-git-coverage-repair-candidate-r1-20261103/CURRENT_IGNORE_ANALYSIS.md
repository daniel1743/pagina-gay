# CURRENT IGNORE ANALYSIS — reglas vigentes

**Medido:** 2026-11-03 · rama `integrar-cambios` · HEAD `f2d9d7d1`
**Árbol auditado:** `v2-integration/approved`
**Modo:** lectura. No se modificó ningún `.gitignore`.

---

## 1 · Precedencia de reglas que aplican aquí

Git evalúa, de menor a mayor prioridad: `.git/info/exclude` → `core.excludesFile` →
`.gitignore` de directorios ancestros → `.gitignore` del directorio. **El nivel más profundo
gana**. Por eso hay **tres** archivos que afectan a `approved/`:

| # | Archivo | Líneas | Rol |
|---|---|---:|---|
| R | `.gitignore` (raíz del repo) | 97 | patrones genéricos globales (logs, node_modules, dist, `.env*`, secretos, `*RESUMEN*.md`…) |
| V | `v2-integration/.gitignore` | 43 | **el plan R1**: excluye `approved/*` y re-incluye el mínimo canónico |
| A | `v2-integration/approved/.gitignore` | 32 | reglas del proyecto V2 (logs, `node_modules`, `dist`, `.output`, `.tanstack/**`, `.wrangler/`, `.dev.vars`…) |

Verificado: no hay `.gitattributes` en el repo (`Test-Path .gitattributes` → `False`) y
`core.autocrlf = true` (global + local).

---

## 2 · `v2-integration/.gitignore` (literal, 43 líneas)

```text
 1  node_modules/
 2  .build/
 3  .env
 4  .env.local
 5  incoming/*
 6  !incoming/.gitkeep
 7  approved/*                       ← excluye TODO approved/, un nivel
 8  !approved/.gitkeep
 9
10  # --- V2 canónico: frontend versionado (V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_R1) ---
11  # approved/* sigue excluyendo por defecto; esto re-incluye SÓLO el mínimo canónico.
12  !approved/src/
13  !approved/public/
14  !approved/scripts/
15  !approved/docs/
16  !approved/delivery/
17  !approved/package.json
18  !approved/bun.lock
19  !approved/bunfig.toml
20  !approved/components.json
21  !approved/eslint.config.js
22  !approved/tsconfig.json
23  !approved/vite.config.ts
24  !approved/vitest.config.ts
25  !approved/.prettierrc
26  !approved/.prettierignore
27  !approved/.gitignore
28  !approved/AGENTS.md
29  !approved/README.md
30  !approved/roadmap.md
31  !approved/V2_*.md
32  # --- lo que sigue fuera, explícitamente ---
33  approved/evidence/
34  approved/delivery/evidence/
35  approved/.dev-server-*.log*
36  approved/**/node_modules/
37
38  # --- Cortafuegos: zonas que NUNCA se versionan ---
39  # (rutas relativas a v2-integration/: v2-integration/preserved/,
40  #  v2-integration/reference/, v2-integration/incoming/)
41  preserved/
42  reference/
43  incoming/*
```

**Semántica clave (por qué `!approved/src/` sí funciona y `!approved/evidence/**/*.mjs` no):**
`approved/*` sólo alcanza a los hijos directos de `approved/`. Al excluir el **directorio**
`approved/tools` (o `approved/src`), Git deja de descender en él y ninguna negación sobre rutas
internas puede rescatar nada. Para volver a descender hay que negar **el directorio**, no sus
archivos. Esto ya estaba documentado en `V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_R1` §I
(`!approved/evidence/**/*.mjs` no rescata nada).

**Consecuencia medida:** `approved/tools/` es el único directorio de producto que **no** figura
en el bloque de re-inclusión → queda fuera.

---

## 3 · `v2-integration/approved/.gitignore` (literal, resumen)

```text
 1  # Logs
 2  logs
 3  *.log
 4  npm-debug.log*  5 yarn-debug.log*  6 yarn-error.log*  7 pnpm-debug.log*  8 lerna-debug.log*
10  node_modules
11  dist
12  dist-ssr
13  .output
14  .vinxi
15  .tanstack/**
16  .nitro
17  *.local
19  # Wrangler / Cloudflare
20  .wrangler/
21  .dev.vars
23  # Editor
24  .vscode/*   26 .idea   27 .DS_Store   28 *.suo   29 *.ntvs*   30 *.njsproj   31 *.sln   32 *.sw?
```

Estas reglas **no** excluyen `evidence/` ni `delivery/evidence/` (lo hace V:33-34) y **no**
excluyen `*.log.err` (lo hace V:35). Verificado: `.dev-server-5173.log.err` está ignorado por
`v2-integration/.gitignore:35`, no por `approved/.gitignore:3`.

---

## 4 · `.gitignore` raíz — patrones que pueden tocar `approved/`

| Regla raíz | Efecto dentro de `approved/` | ¿Víctima hoy? |
|---|---|---|
| `logs`, `*.log` | ningún log de producto entra | logs dev: sí, por diseño |
| `node_modules` | refuerza `node_modules` en cualquier nivel | n/a |
| `coverage/`, `dist/`, `build/`, `dist-ssr/` | salidas de test/build fuera | n/a (no existen hoy) |
| `.env`, `.env.local`, `.env.production`, `.env.*.local`, `.env*LEGACY_QA_DO_NOT_USE` | bloquea entornos reales en cualquier nivel | 0 archivos `.env*` en `approved/` |
| `.vite/`, `*.local` | cachés y overrides locales | n/a |
| `config.local.js`, `secrets.json`, `credentials.json`, `cors.json` | material sensible por nombre | 0 coincidencias |
| `*MIGRACION*.md`, `*RESUMEN*.md`, `CONFIGURAR-*.md`, `VERIFICAR-*.md` | **puede excluir documentación de producto por nombre** | **0 coincidencias** (medido sobre `src public scripts docs delivery tools`) |
| `*.backup`, `*.bak`, `*.tmp`, `*.temp` | backups temporales | 0 coincidencias |
| `.vercel`, `.firebase/`, `src/nul`, `nul` | fuera | n/a |

⚠ `GAP-2`: las cuatro reglas de documentación por nombre son un **vector de exclusión
accidental** que ninguna auditoría de `.gitignore` de `v2-integration` detecta, porque viven en
la raíz. Hoy el árbol está limpio (0 coincidencias), pero el guard de G0 debe compararlo.

---

## 5 · Clasificación de las zonas de `approved/`

| Zona | Archivos en disco | Incluibles hoy | Clase | Regla |
|---|---:|---:|---|---|
| `approved/src/**` | 343 | 343 | `INCLUDED` | V:12 |
| `approved/public/**` | 10 | 10 | `INCLUDED` | V:13 |
| `approved/scripts/**` | 6 | 6 | `INCLUDED` | V:14 |
| `approved/docs/**` | 4 | 4 | `INCLUDED` | V:15 |
| `approved/delivery/**` (sin `evidence/`) | 16 | 16 | `INCLUDED` | V:16 |
| `approved/tools/**` | 6 | **0** | **`ACCIDENTALLY_EXCLUDED`** | V:7 (sin negación) |
| `approved/evidence/**` | 344 | 0 | `EXCLUDED` (evidencia de release) | V:33 |
| `approved/delivery/evidence/**` | 128 | 0 | `EXCLUDED` (evidencia de release) | V:34 |
| raíz de `approved/` (configs + docs) | 23 | 23 | `INCLUDED` | V:8, V:17-31 |
| `approved/.dev-server-5173.log` + `.log.err` | 2 | 0 | `GENERATED` | A:3 · V:35 |
| `approved/node_modules/**` | 37 833 | 0 | `GENERATED` | A:10 · V:36 |
| `approved/tools/photo-worker/node_modules/**` | 125 | 0 | `GENERATED` | hoy V:7 (dir no atravesado); tras el candidato A:10 `node_modules` |
| `approved/.output/**` | 246 | 0 | `GENERATED` | A:13 |
| `approved/.wrangler/**` | 1 | 0 | `GENERATED` | A:20 |
| `approved/.lovable/**` | 1 | 0 | `GENERATED` (estado de herramienta) | V:7 (sin negación) |
| `approved/.tanstack/**` | 0 | 0 | `GENERATED` | A:15 |
| **Total** | **39 088** | **402** | | |

Reparto de los 402 incluibles: `src` 343 · `delivery` 16 · `public` 10 · `scripts` 6 · `docs` 4
· raíz 23 (incluye `.gitkeep`). Los 6 de `tools/` son los **únicos** que faltan.

Cuadre: 39 088 = 402 incluibles + 38 686 ignorados, y esos 38 686 = 38 680 generados/evidencia
legítimos + **6 archivos de producto de `tools/photo-worker`** mal ignorados. Tras el candidato:
408 incluibles + 38 680 ignorados = 39 088 (sin mover un solo archivo).

---

## 6 · Método y comandos usados (todos de sólo lectura)

`git check-ignore` **no es la fuente de verdad** en este repo para rutas de directorio
(y reporta coincidencias de patrones negados como si fueran exclusiones). El predicado
autoritativo — el mismo que usa `git add` — es:

```text
git ls-files --others --exclude-standard -- <ruta>     # 1 línea  = se versionaría
                                                       # 0 líneas = está ignorada
```

Comandos ejecutados:

| Comando | Resultado |
|---|---|
| `git rev-parse HEAD` | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` |
| `git diff-tree -r --name-only <empty-tree> HEAD` (count) | **886** archivos rastreados en HEAD |
| idem, filtrado por `v2-integration` | **0** |
| `git ls-files --others --exclude-standard -- approved` | **402** |
| `git ls-files --others --exclude-standard -- approved/tools` | **0** ← gap |
| `git ls-files --others --ignored --exclude-standard -- approved/node_modules` | 37 833 |
| `git ls-files --others --ignored --exclude-standard -- approved/evidence` | 344 |
| `git ls-files --others --ignored --exclude-standard -- approved/delivery/evidence` | 128 |
| `git ls-files --others --ignored --exclude-standard -- approved/.output` | 246 |
| `git ls-files --others --ignored --exclude-standard -- preserved` | 4 866 |
| `git check-ignore -v approved/tools/photo-worker/worker.ts` | `v2-integration/.gitignore:7:approved/*` |
| `git status --porcelain` (raíz) | 26 `M` + 1 018 `??` — índice intacto |
| `git apply --check <candidato>` | falla por EOL (`core.autocrlf=true`) y **pasa** con `--ignore-whitespace` / `core.autocrlf=input` |

> Nota de toolchain: en este shell `git ls-files --cached` y `git ls-tree` no emiten salida
> (anomalía local del entorno, exit 0). Los conteos rastreados se obtuvieron con
> `git diff-tree -r --name-only <empty-tree> HEAD`, que devuelve el mismo conjunto de archivos.
