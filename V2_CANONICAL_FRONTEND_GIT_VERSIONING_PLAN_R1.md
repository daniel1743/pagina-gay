# V2 · PLAN DE VERSIONADO EN GIT DEL FRONTEND CANÓNICO — R1

**Gate:** `V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_R1`
**Rol:** Agente 4 Verde — Auditor / Repo Governance / Recovery
**Modo:** `READ_ONLY / PLAN ONLY`
**Fecha de medición:** 2026-10-29 · `23:40–23:50 UTC`
**Rama:** `integrar-cambios` · **HEAD:** `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc`
**Frontend canónico:** `v2-integration/approved`
**Estado del repo (raíz, medido):** `26` archivos rastreados modificados · `854` entradas sin rastrear

> **Nada de este documento se ha ejecutado.** El delta de `.gitignore` (§E) y la secuencia de primer commit (§F) son **propuestas**. Se han validado en un repositorio desechable fuera del repo real, nunca en éste.
>
> **Prohibiciones respetadas:** `NO git add` · `NO git commit` · `NO modificar .gitignore` · `NO mover archivos` · `NO borrar archivos` · `NO deploy` · `NO Production` · `NO SQL`.

---

## 0 · Resumen ejecutivo

| Medida | Valor |
|---|---|
| Archivos rastreados bajo `v2-integration/` | **0** |
| Archivos sin rastrear y **no** ignorados bajo `v2-integration/` | **4 552** |
| Entradas ignoradas bajo `v2-integration/` | **38 842** (node_modules y derivados) |
| Regla exacta que bloquea el frontend canónico | `v2-integration/.gitignore:7 → approved/*` |
| Archivos de `approved/` fuera de `node_modules` | **709** |
| **Canónico que SÍ debe versionarse (§D, obligatorio)** | **352 archivos · 2 307 849 B (2,20 MiB)** |
| Canónico opcional (§D, evidencia textual) | 50 archivos · 450 258 B |
| Excluido: imágenes de evidencia | 305 archivos · 59 620 845 B (56,9 MiB) |
| Excluido: temporales / generados | 2 logs + 38 062 archivos de `node_modules` y derivados |
| Secretos en el árbol canónico `approved/` | **NO** |
| Secretos fuera del canónico, pero **sin ignorar** | **SÍ** — 21 JWT en 9 archivos dentro de `preserved/` |

**Hallazgo crítico de gobierno (§A.4):** `preserved/` y `reference/` **no están ignorados**. Hoy, un `git add -A` en la raíz del repo metería 4 485 archivos de `preserved/` — incluidos 21 JWT de sesión de QA — y el ZIP del prototipo Magic de 1,99 MB. El plan de §F coloca un cortafuegos **antes** de cualquier `git add`.

---

## A · MEDIR ESTADO ACTUAL

### A.1 · Comandos y salidas

| Comando | Salida |
|---|---|
| `git branch --show-current` | `integrar-cambios` |
| `git rev-parse HEAD` | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` |
| `git ls-files v2-integration` | **0 líneas** |
| `git status --porcelain -uall v2-integration` | `4 552` entradas, **todas `??`** |
| `git status --porcelain --ignored -uall v2-integration` | `38 842` `!!` + `4 552` `??` |
| `git status --porcelain` (raíz) | `26 M` + `854 ??` |
| `du -sm approved` (sin node_modules) | 65 MB (bloques) ≈ 62,4 MB reales |

### A.2 · Qué ignora cada zona, y con qué regla

Test **autoritativo** = `git ls-files --others --exclude-standard -- <ruta>`, que es exactamente el predicado que usa `git add`. Una ruta que devuelve `0` está ignorada; `1` significa que `git add` **la añadiría**.

| Zona | Archivos en disco | Sin rastrear y **no** ignorados | Regla que la excluye |
|---|---|---|---|
| `v2-integration/approved/` | 38 771 | **1** (`approved/.gitkeep`) | `v2-integration/.gitignore:7` → `approved/*` |
| `v2-integration/preserved/` | 4 557 | **4 485** | **ninguna** |
| `v2-integration/reference/` | 2 | **2** | **ninguna** |
| `v2-integration/push-architecture/` | 49 | 49 | ninguna |
| `v2-integration/src/` | 3 | 3 | ninguna |
| `v2-integration/tests/` | 2 | 2 | ninguna |
| `v2-integration/seo/` | 1 | 1 | ninguna |
| `v2-integration/incoming/` | 1 | 1 (`incoming/.gitkeep`) | `incoming/*` + negación `!incoming/.gitkeep` |
| Sueltos en `v2-integration/` | 8 | 8 | ninguna |
| **Total** | **43 394** | **4 552** | — |

Archivos sueltos no ignorados en la raíz de `v2-integration/`:

```
v2-integration/.env.example
v2-integration/.gitignore
v2-integration/README.md
v2-integration/capabilities.json
v2-integration/environment-manifest.json
v2-integration/package-lock.json
v2-integration/package.json
v2-integration/tsconfig.json
```

### A.3 · La regla, literal

`v2-integration/.gitignore` (8 líneas, `cat -n`):

```
     1  node_modules/
     2  .build/
     3  .env
     4  .env.local
     5  incoming/*
     6  !incoming/.gitkeep
     7  approved/*
     8  !approved/.gitkeep
```

**Es la línea 7 la que excluye el frontend canónico entero.** La línea 8 sólo rescata el `.gitkeep`. No hay ninguna otra regla en el repo que afecte a `v2-integration/`: `grep -n "v2" .gitignore` en la raíz devuelve **0 líneas** (el `.gitignore` raíz tiene 97 líneas y no menciona `v2-integration` en ninguna).

`v2-integration/approved/.gitignore` (32 líneas) excluye `logs`, `*.log`, `node_modules`, `dist`, `dist-ssr`, `.output`, `.vinxi`, `.tanstack/**`, `.nitro`, `*.local`, `.wrangler/`, `.dev.vars` y ficheros de editor. **No** excluye `evidence/` ni `delivery/evidence/`, y **no** excluye `*.log.err`.

### A.4 · Corrección de método: `git check-ignore` miente aquí

`git check-ignore -v` reportó, para rutas de **directorio**, una coincidencia en `.gitignore:93` con **patrón vacío** (la línea 93 del `.gitignore` raíz está en blanco). Reportó como ignoradas `v2-integration/reference/` y `v2-integration/preserved/` — y **es falso**:

```
$ git ls-files --others --exclude-standard -- v2-integration/reference/magic-approved.zip      → 1
$ git ls-files --others --exclude-standard -- v2-integration/preserved/…/SHA256SUMS.txt         → 1
$ git status --porcelain -uall v2-integration/preserved | wc -l                                 → 4 485
```

> **Regla para el próximo auditor:** en este repo, la fuente de verdad sobre "¿se versionaría?" es `git ls-files --others --exclude-standard` + `git status -uall`, nunca `git check-ignore` sobre rutas de directorio.

### A.5 · Prueba del cortafuegos ausente

En un repo desechable (`%LOCALAPPDATA%/Temp/gi-probe`) con el mismo `.gitignore` y una réplica de la estructura, un `git add -A --dry-run` **antes** de cualquier delta da:

```
add 'v2-integration/.gitignore'
add 'v2-integration/approved/.gitkeep'
add 'v2-integration/preserved/keep/token.json'      ← el fichero con JWT entra sin avisar
```

Eso es exactamente lo que pasaría hoy en el repo real, a escala 4 485.

### A.6 · El árbol se mueve

| Evidencia | Medición |
|---|---|
| `approved/vite.config.ts` | mtime **20:23** del 2026-10-29 |
| `src/server/photo/route.ts`, `src/shared/runtime-environment.ts`, `src/test/runtime-environment.test.ts` | modificados a las **20:07:05** durante la auditoría de reconciliación |
| Consecuencia medida | una corrida de tests falló 5/769 y la siguiente pasó 770/770 **sin cambios de código entre medias** |

Cualquier hash de baseline (§G) debe tomarse con el árbol quieto y anotarse con hora.

---

## B · CLASIFICAR CONTENIDO

Regla de la que se parte: **no meter por defecto todo `v2-integration/`.** Cada zona recibe una clase.

### B.1 · Taxonomía

| Clase | Qué es | ¿Se versiona? |
|---|---|---|
| `CANONICAL_SOURCE` | código, assets, configuración que produce el build | **SÍ (obligatorio)** |
| `CANONICAL_RECEIPT` | recibos de integridad y contrato (`.sha256`, `.json` de estado) | **SÍ (obligatorio)** |
| `CANONICAL_DOC` | documentación del propio frontend canónico | **SÍ (obligatorio)** |
| `EVIDENCE_TEXT` | arneses y transcripciones reproducibles (`.mjs`, `.json`, `.txt`) | **opcional** (Tier 2) |
| `EVIDENCE_IMAGE` | capturas PNG de revisión visual | **NO** |
| `GENERATED` | `node_modules`, `.output`, `.tanstack`, `.nitro`, `dist`, `.wrangler` | **NO** |
| `TEMPORARY` | logs de servidor de desarrollo, `.log.err` | **NO** |
| `PRESERVED_BACKUP` | paquetes sellados con manifiesto y SHA-256 | **NO en este repo** (ver §D.5) |
| `MAGIC_REFERENCE` | ZIP del prototipo y su manifiesto | **NO** (referencia externa, ver §D.4) |
| `SECRETS_OR_ENV` | `.env*` con valores, JWT, claves | **NO — jamás** |
| `DO_NOT_VERSION` | artefactos sueltos de un solo uso, `package-lock.json` derivado | **NO** |

### B.2 · `approved/` — los 709 archivos fuera de `node_modules`

| Clase | Archivos | Bytes | Rutas |
|---|---:|---:|---|
| `CANONICAL_SOURCE` | **298** | 1 564 556 | `src/**` (components 112, routes 50, server 11, contracts 5, v2 16, proposals 7, review 13, qa 4, lib 4, hooks 2, shared 2, forensics 1, test 66) |
| `CANONICAL_SOURCE` (assets) | **10** | 329 657 | `public/**` (2 iconos PNG, `apple-touch-icon.png`, `hero.jpg`, `favicon-chactivo.svg`, `manifest.webmanifest`, `robots.txt`, `sitemap.xml`, 2 × `fonts/inter-*.woff2`) |
| `CANONICAL_SOURCE` (scripts) | **3** | 9 939 | `scripts/**` (`prepare-public-sitemap.mjs`, `verify-release-indexability.mjs`, …) |
| `CANONICAL_DOC` | **4** | 10 240 | `docs/**` |
| `CANONICAL_SOURCE` (config, raíz) | **10** | 187 828 | `package.json`, `bun.lock` (172 240 B), `bunfig.toml`, `components.json`, `eslint.config.js`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `.prettierrc`, `.prettierignore` |
| `CANONICAL_DOC` (raíz) | **11** | 71 392 | `AGENTS.md`, `README.md`, `roadmap.md`, `V2_FRONTEND_*.md` ×5, `V2_QA_ENVIRONMENT_PIN_DECISION_R1.md`, `.gitignore`, `.gitkeep` |
| `CANONICAL_RECEIPT` | **16** | 165 000 | `delivery/` 14 archivos de primer nivel (`CONTRACTS.sha256`, `FROZEN_FILES.sha256`, `FROZEN_FILES_REV6.sha256`, `PENDING_CAPABILITIES.json`, `SOURCE_DIFF.json`, `SOURCE_DIFF_REV6.json` + 8 `.md`) + `delivery/licenses/` ×2 |
| **Subtotal versionable** | **352** | **2 307 849** | — |
| `EVIDENCE_TEXT` | **34** | 325 400 | `evidence/**`: 24 `.mjs`, 9 `.json`, 1 `.txt` (capturas CDP, sondas, resultados) |
| `EVIDENCE_TEXT` | **16** | 124 858 | `delivery/evidence/**`: transcripciones de build/test/typecheck, scripts `.py`, JSON de resultados |
| `EVIDENCE_IMAGE` | **305** | 59 620 845 | `evidence/**/*.png` (193) + `delivery/evidence/**/*.png` (112) |
| `TEMPORARY` | **2** | 375 | `.dev-server-5173.log`, `.dev-server-5173.log.err` |
| **Subtotal excluido** | **357** | **60 071 478** | — |

**Un total de 38 062 archivos** bajo `approved/` son `GENERATED` (`node_modules` ≈ 400 MB, y `.output`/`.tanstack`/`.nitro` si existen).

### B.3 · Hermanos de `v2-integration/`

| Zona | Archivos | Tamaño | Clase | Observación |
|---|---:|---:|---|---|
| `preserved/` | 4 557 | 167 MB | `PRESERVED_BACKUP` + `SECRETS_OR_ENV` | 4 485 sin ignorar, **21 JWT** |
| `reference/` | 2 | 2 MB | `MAGIC_REFERENCE` | `magic-approved.zip` 1,99 MB + `prototype-manifest.json` |
| `push-architecture/` | 49 | 1 MB | sin clasificar | fuera del alcance de este gate |
| `src/` | 3 | 1 MB | sin clasificar | no es el `src` del frontend; 3 archivos sueltos |
| `tests/` | 2 | 1 MB | sin clasificar | ídem |
| `seo/` | 1 | 1 MB | sin clasificar | ídem |
| `incoming/` | 1 | — | `DO_NOT_VERSION` salvo `.gitkeep` | ya resuelto por su `.gitignore` |
| `capabilities.json` | 1 | 69 KB | `CANONICAL_RECEIPT` | SHA-256 `677f2ee8…` — **el contrato canónico** |
| `environment-manifest.json` | 1 | — | `CANONICAL_RECEIPT` | SHA-256 `b3bcc555…` — **no** coincide con el fijado |
| `.env.example` | 1 | — | `CANONICAL_DOC` | sólo un placeholder; ver §C.4 |
| `README.md`, `package.json`, `tsconfig.json`, `.gitignore` | 4 | — | `CANONICAL_DOC` | — |
| `package-lock.json` | 1 | — | `GENERATED` | derivado de `package.json`; el build real usa `bun.lock` |

---

## C · SEGURIDAD

Método: `grep -rlE` sobre el árbol, con las clases de patrón `eyJhbGciOi…` (JWT), `sb_secret_`/`sb_publishable_`, `sk-…`, `AIza…`, `ghp_…`, y `find -name ".env*"`. **No se imprime ningún secreto.** Sólo `FOUND / NOT_FOUND`, ruta y tipo.

### C.1 · Resultado por zona

| Zona | `.env*` | JWT | `sb_secret_` / `sb_publishable_` | `sk-` / `AIza` / `ghp_` | Veredicto |
|---|---|---|---|---|---|
| `approved/` (sin `node_modules`) | **NOT_FOUND** (0) | **NOT_FOUND** (0) | **NOT_FOUND** (0) | **NOT_FOUND** (0) | **LIMPIO** |
| `approved/src/` | NOT_FOUND | NOT_FOUND (0 literales) | NOT_FOUND | NOT_FOUND | LIMPIO |
| `preserved/` | NOT_FOUND | **FOUND — 21 JWT en 9 archivos** | NOT_FOUND como literal (3 archivos, sólo prosa) | NOT_FOUND | **NO VERSIONAR** |
| `reference/`, `push-architecture/`, `src/`, `tests/`, `seo/` | NOT_FOUND | NOT_FOUND | NOT_FOUND | NOT_FOUND | LIMPIO |

### C.2 · `SECRETS_FOUND_IN_CANONICAL_TREE = NO`

`approved/` no contiene ni un `.env`, ni un literal con forma de clave, ni un JWT en `src/`. Los únicos ficheros con el nombre `SUPABASE_SERVICE_ROLE_KEY` lo mencionan como **identificador** en 6 archivos (manifiestos de entorno y su test), no como valor.

### C.3 · Los 21 JWT de `preserved/` — hallazgo que bloquea el `git add -A`

Nueve archivos contienen literales JWT:

```
preserved/p0-c06-private-request-notifications-r1/C06_PREFERENCE_CATEGORIES.json
preserved/p0-c06-private-request-notifications-r1/C06_PREFERENCE_E2E.json
preserved/p0-c06-private-request-notifications-r1/C06_PREFERENCE_PROBE.json
preserved/p0-c06-private-request-notifications-r1/C06_RECERT_RUN.json
preserved/p0-photo-privacy-reveal-qa-r1-20261029/evidence-behavioral/fixtures_state.json
preserved/p0-qa-functional-r1/FUNCTIONAL_RUN.json
preserved/p0-qa-requests-recert-r1/CONCURRENCY_RUN.json
preserved/p0-qa-requests-recert-r1/REQUESTS_RECERT_RUN.json
preserved/p0-qa-requests-recert-r1/REQUESTS_RECERT_RUN_pass1_20261028225144.json
```

Caracterización de los **21 tokens distintos** (payload decodificado localmente; el token no se imprime):

| Campo | Valor |
|---|---|
| `role` | `authenticated` en los 21 — **ninguno es `service_role`** |
| `aud` | `authenticated` |
| `iss` | `https://lbabocnkvdxjuddbaarn.supabase.co` — **QA**, no Production |
| Longitud | 822–955 caracteres |
| `exp` más tardío | `2026-10-29T16:25:27Z` |
| Hora de medición | `2026-10-29T23:48:18Z` |
| **Estado** | **Los 21 están caducados** (7 h 23 min de margen en el peor caso) |

No hay aquí un secreto vivo de Production. **Sí hay tokens de sesión de usuario QA caducados**, que no deben entrar nunca al historial de Git: un token caducado sigue siendo un identificador de sujeto y de emisor, y el fichero que los rodea contiene referencias de fixtures.

### C.4 · `sb_secret_` / `sb_publishable_`

Los 3 archivos que los mencionan (`QA_ONBOARDING_PLAN.md`, `V2_AUTH_ENV_QA_OVERRIDE_IMPLEMENTATION_R1.md`, `V2_RUNTIME_ENV_QA_OVERRIDE_DESIGN_R1.md`) los usan como **prosa y patrón de formato** ("`secret` | JWT o `sb_secret_…`"), sin valor detrás. No es una fuga; es documentación de la forma de la clave.

### C.5 · `.env.example`

```
VITE_SUPABASE_URL=https://uvggszuvxdrdbaaedqyr.supabase.co
VITE_SUPABASE_ANON_KEY=REPLACE_WITH_APPROVED_PUBLIC_ANON_KEY
```

La URL apunta a **Production** (`uvggszuvxdrdbaaedqyr`). El *project ref* de Supabase es un identificador público —aparece en cualquier petición del navegador— y la clave es un placeholder. **Clasificación: versionable.** Aun así, conviene una nota: el `.env.example` de un frontend que hoy corre contra Firebase nombrando Production como Supabase es, en sí, una pista del `MIGRATION_GAP` de identidad; no es un secreto.

### C.6 · Reglas que el delta de §E **no** debe desbloquear

| Nunca puede quedar versionable | Está protegido por |
|---|---|
| `.env`, `.env.local` | `v2-integration/.gitignore:3,4` — **se conservan intactas** |
| `node_modules` (~400 MB) | `v2-integration/.gitignore:1` y la regla 10 de `approved/.gitignore` |
| `.output`, `.tanstack`, `.nitro`, `dist`, `.wrangler` | reglas 11–20 de `approved/.gitignore` |
| `preserved/` (167 MB, 21 JWT) | **hoy: nada** → lo cubre el cortafuegos de §F |
| `reference/magic-approved.zip` (1,99 MB) | **hoy: nada** → ídem |
| 305 PNG de evidencia (56,9 MiB) | **hoy: nada** → lo cubre el delta de §E |
| `.dev-server-*.log.err` | **hoy: nada** (`*.log` no casa `.log.err`) → ídem |

---

## D · CANONICAL MINIMUM

### D.1 · Qué hace falta para que V2 sea reconstruible

**Tier 1 — obligatorio (352 archivos · 2,20 MiB):**

| Bloque | Archivos | Por qué es imprescindible |
|---|---:|---|
| `src/**` | 298 | es el frontend |
| `public/**` | 10 | assets, PWA manifest, `robots.txt`, `sitemap.xml`, tipografía Inter auto-hospedada (sin ella el build pierde el `@font-face` y la app vuelve a pedir tipografía a un tercero) |
| `scripts/**` | 3 | `bun run build` ejecuta `scripts/prepare-public-sitemap.mjs` **antes** de `vite build`; sin él el build falla |
| `package.json` + `bun.lock` | 2 | reproducibilidad exacta de dependencias (172 240 B de lock) |
| resto de configs (`tsconfig`, `vite`, `vitest`, `eslint`, `prettier`, `bunfig`, `components.json`) | 8 | tests y build no arrancan sin `vitest.config.ts` / `vite.config.ts` |
| `docs/**` + docs de raíz (`AGENTS.md`, `README.md`, `roadmap.md`, `V2_FRONTEND_*`, `V2_QA_ENVIRONMENT_PIN_DECISION_R1.md`) | 15 | el contrato de trabajo del frontend y las decisiones de pin de QA |
| `delivery/` recibos (14) + `delivery/licenses/` (2) | 16 | `CONTRACTS.sha256` es el ancla de integridad contractual; las licencias son obligación legal de distribución |
| `.gitignore`, `.gitkeep` | 2 | — |

**Cifra final: 352 archivos, 2 307 849 B.**

### D.2 · Que los tests corran

Medido en el código, no supuesto:

- `vitest.config.ts` (396 B) define el proyecto; `src/test/` son **66 archivos** que importan de `src/`.
- `src/test/runtime-environment.test.ts:28` calcula `const ROOT = join(__dirname, '..', '..')` → `approved/`. Recorre el árbol real del proyecto para auditar import-protection: **necesita la estructura de directorios completa**, no sólo los archivos que testea. De ahí que `src/**` no se pueda recortar.
- Línea base de test medida hoy: **60 archivos · 770 tests · 0 FAIL** (segunda corrida, árbol quieto). La primera dio 5 fallos por el movimiento de §A.6.

### D.3 · Que el build sea reproducible

`package.json` → `"build": "bun scripts/prepare-public-sitemap.mjs && vite build"`, y `"verify:release": "node scripts/verify-release-indexability.mjs"`. Ambos scripts viven en `scripts/**`; `prepare-public-sitemap.mjs` lee `public/` y escribe el `sitemap.xml` que después consume el build. `vite.config.ts` fija el preset Nitro/cloudflare y la inyección de `VITE_*`. Todo eso es Tier 1.

### D.4 · Que Magic sea sólo referencia

`reference/magic-approved.zip` (1,99 MB) + `prototype-manifest.json`. **No se versiona el ZIP**: es un binario de 2 MB cuya autoridad es su SHA-256, no su contenido, y ya existe copia en `RECOVERY_COPY_1/2`. Lo que sí debe quedar versionado es **una línea** con su hash y la ruta de la copia, dentro de `delivery/` o del futuro `V2_REFERENCE_LOCK.json` (§H). Así el repo dice "la referencia es ésta" sin cargar 2 MB.

> Ver memoria `chactivo-autoridad-visual-magic-zip`: el ZIP manda; la carpeta "nuevo estilo" es otro prototipo. Versionar el hash preserva la autoridad sin versionar el binario.

### D.5 · Que `preserved/` no engorde el repo

`preserved/` son **4 557 archivos / 167 MB** de paquetes sellados, cada uno con `manifest.json` + `SHA256SUMS.txt` + `receipt.json`. Ya están preservados fuera de Git por `RECOVERY_COPY_1` (3 044 archivos, sellado e inmutable) y `RECOVERY_COPY_2` (421 archivos + bundle de 119 refs). Su sitio **no** es el historial de Git: es un archivo externo con verificación por hash.

Propuesta: versionar únicamente un índice — `v2-integration/preserved/INDEX.sha256` — con una línea por paquete (`sha256  nombre/manifest.json`), ordenada por ruta. Eso da trazabilidad sin mover 167 MB.

### D.6 · Que las auditorías tengan commit hash

Hoy **no pueden**: no existe ningún commit que contenga `approved/`. Toda auditoría de las últimas sesiones cita rutas y hashes de fichero, nunca un commit. Tras el primer commit (§F), `V2_CANONICAL_BASELINE_R1` (§G) fija la correspondencia `commit ↔ árbol ↔ hashes`, y desde ese momento cada auditoría puede anclarse.

### D.7 · Tier 2 — opcional, en un gate aparte

Los 50 archivos de evidencia textual (`.mjs` de captura CDP, JSON de resultados, transcripciones de build) **sí tienen valor de reproducibilidad**. Pero meterlos en el primer commit introduce reglas de re-inclusión frágiles dentro de un directorio excluido (§E.3) y duplica lo que `preserved/` ya sella. **Recomendación: primer commit = Tier 1 sólo.** Tier 2 va en `V2_EVIDENCE_ARCHIVE_PLAN_R1`, con su propio árbol (p. ej. `v2-integration/evidence-index/`), y las imágenes nunca.

---

## E · `.GITIGNORE` DELTA

> **No aplicado.** Texto propuesto, validado en repo desechable.

### E.1 · Principio

`v2-integration/.gitignore` se queda **como está** salvo por un bloque **añadido al final**. No se borra ninguna línea, no se toca `.env`, `.env.local` ni `node_modules/`. La estrategia es *lista blanca sobre lista negra*: `approved/*` sigue excluyendo todo, y se re-incluye explícitamente sólo lo que §D declara Tier 1.

### E.2 · Delta propuesto (añadir al final de `v2-integration/.gitignore`)

```gitignore
# --- V2 canónico: frontend versionado (V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_R1) ---
# approved/* sigue excluyendo por defecto; esto re-incluye SÓLO el mínimo canónico.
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

# --- Cortafuegos: zonas que NUNCA se versionan ---
preserved/
reference/
incoming/*
```

Las tres últimas líneas son el cambio más importante del gate: hoy **no existen** y son las que impiden que `git add -A` arrastre 167 MB y 21 JWT.

### E.3 · Trampa documentada (git)

> **No se puede re-incluir un archivo si su directorio padre está excluido.** Por eso `approved/evidence/` mata todo lo que hay debajo, y `!approved/evidence/**/*.mjs` **no** lo rescata. Verificado en el probe: con esa forma, `evidence/capture.mjs` seguía fuera.

Si algún día se quiere Tier 2, la forma que **sí** funciona es re-incluir primero el directorio y excluir después por extensión:

```gitignore
!approved/evidence/
approved/evidence/**/*.png
approved/evidence/**/*.jpg
```

Verificado: con esa forma, `evidence/capture.mjs` entra y los PNG no. **No se incluye en el delta de hoy** porque Tier 2 es opcional (§D.7).

### E.4 · Validación en repo desechable

Réplica de la estructura en `%LOCALAPPDATA%/Temp/gi-probe` (nada tocado en el repo real):

| Escenario | `git add -A --dry-run` |
|---|---|
| Sin delta | `approved/.gitkeep` + **`preserved/keep/token.json`** |
| Con delta §E.2 | `.gitignore` de `approved`, `.gitkeep`, `delivery/CONTRACTS.sha256`, `public/icon.png`, `src/a.ts` |
| Fuera, correctamente | `approved/evidence/shot.png`, `approved/delivery/evidence/big.png`, `approved/node_modules/x/i.js`, **`approved/.dev-server-5173.log` y `.log.err`** (ambos) |

El delta funciona tal cual está escrito.

### E.5 · Lo que el delta **no** puede hacer por sí solo

Sigue siendo posible meter `preserved/` añadiéndolo con `-f`. La garantía real no es el `.gitignore`: es que la secuencia de §F **nunca usa `git add -A` ni `git add .`**, sino pathspecs explícitos. El `.gitignore` es la red; el pathspec es el cinturón.

---

## F · FIRST COMMIT PLAN

> **No ejecutado.** Secuencia propuesta. Ocho pasos, con puerta de salida en cada uno.

### Paso 1 · `PRECHECK`

```bash
git branch --show-current                  # debe ser integrar-cambios (o una rama dedicada)
git rev-parse HEAD                         # anotar como BASE_COMMIT
git status --porcelain | wc -l             # anotar; hoy: 26 M + 854 ??
git ls-files v2-integration | wc -l        # debe ser 0
```
**Puerta:** árbol estable (§A.6). Si `vite.config.ts` o cualquier archivo de `src/` cambió en los últimos 10 minutos, **parar** y esperar.

### Paso 2 · `UNIGNORE`

Aplicar el delta de §E.2 al final de `v2-integration/.gitignore`.
**Puerta:** `git diff --stat v2-integration/.gitignore` debe mostrar **sólo adiciones** (ninguna línea `-`). Si aparece un `-`, revertir.

### Paso 3 · `SECURITY_SCAN`

```bash
git status --porcelain -uall -- v2-integration | wc -l                      # 0 (nada rastreado aún)
git check-ignore -v v2-integration/preserved; echo "exit=$?"                # exit=1 (ignorado)
git ls-files --others --exclude-standard -- v2-integration/preserved | wc -l # 0
git ls-files --others --exclude-standard -- v2-integration/reference | wc -l # 0
grep -rlE 'eyJhbGciOi|sb_secret_[A-Za-z0-9]|sk-[A-Za-z0-9]{20,}' v2-integration/approved --exclude-dir=node_modules | wc -l   # 0
find v2-integration/approved -name '.env*' -not -path '*/node_modules/*' | wc -l  # 0
```
**Puerta:** **los cinco recuentos a cero.** Si cualquiera es > 0 → **abortar el commit entero**, no "excluir después".

### Paso 4 · `GIT_ADD_DRY_RUN`

```bash
git add --dry-run -A -- v2-integration/approved \
                          v2-integration/capabilities.json \
                          v2-integration/environment-manifest.json \
                          v2-integration/.env.example \
                          v2-integration/.gitignore \
                          v2-integration/README.md \
                          v2-integration/package.json \
                          v2-integration/tsconfig.json
```
Pathspecs explícitos: **nada de `-A` sin rutas, nada de `git add .`**.
**Puerta:** la lista no contiene ninguna ruta de `preserved/`, `reference/`, `evidence/`, ni ningún `.png`, ni `.dev-server*`, ni `node_modules`. Contar las líneas: debe salir **360** (352 de `approved/` + 8 sueltos de §B.3).

### Paso 5 · `FILE_COUNT`

```bash
git add -N -- <los mismos pathspecs>          # intención, sin contenido todavía
git diff --cached --name-only | wc -l         # debe ser 360
git diff --cached --name-only | awk -F/ '{print $3}' | sort | uniq -c   # reparto por zona de approved
```
**Puerta:** 360 exactos. Si sale 359 o 361, localizar la diferencia **antes** de seguir. (Este paso es el que convierte el delta de §E en aritmética verificable.)

### Paso 6 · `SIZE`

```bash
git diff --cached --stat | tail -1
git ls-files -s -- <paths> | wc -l
du -sh v2-integration/approved --exclude=node_modules     # ~62 MB en disco, pero del índice sale ~2,2 MiB
```
**Puerta:** tamaño del contenido a añadir **< 5 MiB**. Si supera 5 MiB, hay evidencia que se coló.

### Paso 7 · `HASH_SNAPSHOT`

```bash
# manifiesto ordenado por ruta (ver §G.2 sobre el orden)
git ls-files -s -- v2-integration | awk '{print $2, $4}' | sort -k2 > V2_CANONICAL_BASELINE_R1.files
sha256sum V2_CANONICAL_BASELINE_R1.files
```
**Puerta:** anotar `MANIFEST_SHA256`. Éste es el valor que irá en el registro de §G.

### Paso 8 · `COMMIT`

Una sola confirmación, mensaje que se explica solo:

```
chore(v2): versionar el frontend canónico V2 (baseline R1)

approved/ estaba fuera de Git: v2-integration/.gitignore:7 (approved/*)
excluía el árbol entero. Este commit añade el mínimo canónico:
src/, public/, scripts/, docs/, delivery/ (recibos y licencias),
configs y documentación de approved/, más los contratos sueltos
de v2-integration/.

Fuera, por diseño: node_modules, .output, 305 PNG de evidencia,
logs de dev, preserved/ (167 MB, 21 JWT caducados) y el ZIP de
Magic. Ver V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_R1.md.
```

**Después del commit, y sólo después:**

```bash
cd v2-integration/approved && bun install --frozen-lockfile && bun run typecheck && bun run test && bun run build
```
Criterio de aceptación: `60 archivos / 770 tests / 0 FAIL` y `build PASS`. Si el estado del árbol cambió desde la medición, comparar contra el número real del momento y anotar la diferencia en el baseline.

### F.1 · Rollback

Si algo va mal en el paso 6 o 7: `git reset` (sin `--hard`) para vaciar el índice. **Nunca** `git reset --hard` — hay 26 archivos rastreados modificados sin confirmar en la raíz que no son de este trabajo.

---

## G · BASELINE

### G.1 · Registro `V2_CANONICAL_BASELINE_R1`

Fichero propuesto: `v2-integration/V2_CANONICAL_BASELINE_R1.json`, versionado en el mismo commit.

| Campo | Valor / cómo se obtiene |
|---|---|
| `baseline_id` | `V2_CANONICAL_BASELINE_R1` |
| `recorded_at` | ISO-8601 UTC del momento del commit |
| `commit` | `git rev-parse HEAD` tras el commit |
| `parent_commit` | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` (HEAD medido hoy) |
| `branch` | `integrar-cambios` (o la rama dedicada) |
| `canonical_path` | `v2-integration/approved` |
| `tracked_files` | **360** (352 + 8) |
| `tracked_bytes` | **~2,76 MiB** (2 307 849 + sueltos) |
| `manifest_sha256` | `sha256sum` del listado `blob  ruta` ordenado por ruta (§G.2) |
| `contract_pin` | `delivery/CONTRACTS.sha256` — **hoy 4/5 coinciden, `capabilities.json` no** (§G.3) |
| `test_result` | `60 archivos / 770 tests / 0 FAIL` (re-verificar en el commit) |
| `build_result` | `PASS` (re-verificar en el commit) |
| `excluded` | 305 PNG · 2 logs · 38 062 generados · `preserved/` · `reference/` |
| `known_divergence` | §G.3, §H.2 |

### G.2 · Definición exacta del `manifest_sha256`

```
sha256( sort-by-path( "<blob-hash>  <ruta-relativa-al-repo>" ) )
```

**Ordenar por ruta, no por hash.** Ordenar por hash produce un digest distinto para el mismo árbol (`3b1eb340…` en el caso ya registrado) y convierte el manifiesto en un dato inestable. Ver memoria `chactivo-manifiesto-orden-por-ruta`.

### G.3 · Divergencias de contrato que el baseline debe declarar, no ocultar

Medido hoy, `sha256sum` de los 5 archivos contra `delivery/CONTRACTS.sha256`:

| Archivo | Pinned | Real | |
|---|---|---|---|
| `src/contracts/capabilities.json` | `677f2ee8…` | **`aead91a5…`** | ❌ |
| `src/contracts/environment-manifest.json` | `207f73e8…` | `207f73e8…` | ✅ |
| `src/contracts/models.ts` | `807b0105…` | `807b0105…` | ✅ |
| `src/contracts/ports.ts` | `393e1e9a…` | `393e1e9a…` | ✅ |
| `src/contracts/runtime.ts` | `9caa97d1…` | `9caa97d1…` | ✅ |

Y el espejo hermano `v2-integration/environment-manifest.json` es **`b3bcc555…`**, que no coincide con el `207f73e8…` fijado. Es decir: el baseline debe registrar **tres** hechos incómodos, no uno:

1. `approved/src/contracts/capabilities.json` certifica 2 operaciones que el recibo no reconoce (el defecto `P0-02`).
2. El espejo `v2-integration/capabilities.json` **sí** es el canónico `677f2ee8…`; el divergente es el que se compila.
3. El espejo `v2-integration/environment-manifest.json` está desincronizado del fijado.

Versionar el árbol **congela el defecto en un commit**, que es exactamente lo que se quiere: a partir de ahí `P0-02` tiene una referencia inmutable contra la que comparar. No es motivo para retrasar el commit; es motivo para escribirlo en el registro.

---

## H · DRIFT PROTECTION

### H.1 · Las tres rutas, medidas hoy

| Rol | Ruta | Estado |
|---|---|---|
| `CANONICAL_SOURCE_PATH` | `v2-integration/approved` | no versionado, sin commit |
| `BUILD_SOURCE_PATH` | `v2-integration/approved` (`bun run build` → Nitro/cloudflare, `.output`) | igual que el canónico **hoy** |
| `DEPLOY_SOURCE_PATH` | `vercel.json` raíz → `"buildCommand": "npm run build"`, `"outputDirectory": "dist"`, `"framework": "vite"` | **V1**, no `approved` |
| | `firebase.json` raíz → `"hosting.public": "dist"` | **V1**, no `approved` |

`v2-integration/approved` **no tiene** `vercel.json`, ni `wrangler.toml`, ni `wrangler.jsonc`, ni `nitro.config.ts`. Su build produce un target Cloudflare Nitro; su despliegue no está definido en el repo.

### H.2 · La divergencia que el guard debe detectar (y que hoy existe)

```
CANONICAL_SOURCE_PATH = v2-integration/approved
BUILD_SOURCE_PATH     = v2-integration/approved        ✔ coinciden
DEPLOY_SOURCE_PATH    = raíz del repo → dist (V1)      ✘ divergen
```

Hoy desplegar produce **V1**, no V2. La frase "se audita `approved` pero se despliega otra cosa" no es un riesgo hipotético: es el estado medido. Un guard que sólo compare las dos primeras rutas daría verde y sería inútil.

### H.3 · Guard propuesto — `scripts/verify-canonical-source.mjs`

Se ejecuta en local **y** en el pipeline de despliegue; **falla** (exit 1) si:

1. `canonical_source_path` del baseline no existe.
2. `git ls-files -- v2-integration/approved | wc -l` ≠ `tracked_files` del baseline → el árbol cambió sin re-baselinar.
3. `sha256` recalculado del manifiesto por ruta ≠ `manifest_sha256` del baseline.
4. `hash_tree(BUILD_SOURCE_PATH) !== hash_tree(CANONICAL_SOURCE_PATH)`.
5. `hash_tree(DEPLOY_SOURCE_PATH) !== hash_tree(CANONICAL_SOURCE_PATH)` — **salvo** que el baseline declare explícitamente un despliegue de V1 con `deploy_of_v2: false`. La excepción tiene que estar escrita, no inferida.
6. Cualquier ruta de `preserved/` o `reference/` aparece en `git ls-files`.
7. Un `.env` con valor, un JWT o una clave con forma de literal aparece en el índice (`git grep --cached`).

### H.4 · Anti-drift del propio árbol

El episodio de §A.6 costó una corrida de tests falsa (5 fallos que no existían) porque dos agentes tocaron `src/` durante una auditoría de sólo lectura. Propuesta:

- Toda auditoría abre su registro con `prereq` del baseline: `commit` + `manifest_sha256`.
- Si al cerrar el manifiesto no coincide → el veredicto se marca `AUDIT_TARGET_STABILITY = MOVING` y las mediciones se repiten contra el árbol quieto antes de publicarlo.
- El guard del paso 3 de §F es la versión barata de esto: si el índice no cuadra con el manifiesto, el commit no sale.

### H.5 · Dónde vive el registro

`v2-integration/V2_CANONICAL_BASELINE_R1.json` — junto al frontend canónico, versionado, con el `manifest_sha256` del propio baseline como primera línea del PR. El guard lo lee de ahí y no de un documento suelto en la raíz: un baseline que vive fuera del árbol que describe se desincroniza el primer día.

---

## I · ENTREGABLE

`V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_R1.md` — este documento, en la raíz del repo.

**Contenido verificado contra el repo, no contra documentos previos:**

| Afirmación | Prueba |
|---|---|
| 0 archivos rastreados en `v2-integration/` | `git ls-files v2-integration` → 0 |
| La regla que lo causa es `approved/*` | `git ls-files --others --exclude-standard` + lectura literal del `.gitignore` |
| `preserved/` no está ignorado | 4 485 archivos `??` en `git status -uall` |
| 21 JWT, todos caducados, todos de QA | payload decodificado: `role=authenticated`, `iss=lbabocnkvdxjuddbaarn`, `exp ≤ 2026-10-29T16:25:27Z` |
| `approved/` limpio de secretos | 0 `.env`, 0 JWT, 0 literales de clave |
| Tier 1 = 352 archivos / 2 307 849 B | `Get-ChildItem -Recurse` clasificado por extensión y zona |
| El delta de `.gitignore` funciona | probe en repo desechable, `git add -A --dry-run` antes/después |
| La re-inclusión dentro de directorio excluido no funciona | probe: `!approved/evidence/**/*.mjs` no rescata nada |
| El despliegue apunta a V1 | `vercel.json` → `dist`; `firebase.json` → `dist`; `approved` sin config de despliegue |
| El contrato `capabilities.json` diverge | `sha256sum` → `aead91a5…` vs `677f2ee8…` fijado |

---

## REQUIRED OUTPUT

```
CURRENT_V2_TRACKED_FILES             = 0
IGNORE_RULE_IDENTIFIED               = YES  (v2-integration/.gitignore:7 → approved/*)
SECRETS_FOUND_IN_CANONICAL_TREE      = NO   (approved/: 0 .env, 0 JWT, 0 literales de clave)
SECRETS_FOUND_OUTSIDE_CANONICAL_TREE = YES  (preserved/: 21 JWT de sesión QA, exp ≤ 2026-10-29T16:25:27Z,
                                              hoy 2026-10-29T23:48Z → todos caducados; 9 archivos;
                                              /preserved NO está ignorado hoy)
CANONICAL_FILES_SAFE_TO_VERSION      = 352  (approved/) + 8 (contratos y docs sueltos) = 360
                                       2 307 849 B obligatorios · 450 258 B opcionales (Tier 2)
FILES_EXCLUDED_FROM_VERSIONING       = 305 PNG evidencia · 2 logs dev · 38 062 generados
                                       · preserved/ 4 557 · reference/ 2 · package-lock.json derivado
GITIGNORE_DELTA_READY                = YES  (propuesta §E.2 — NO aplicada; validada en repo desechable)
FIRST_COMMIT_PLAN_READY              = YES  (8 pasos §F con puerta en cada uno — NO ejecutado)
DRIFT_GUARD_PLAN_READY               = YES  (§H: verificar-canonical-source.mjs, 7 comprobaciones)
MUTATIONS_PERFORMED                  = NO

VEREDICTO: V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_READY
STOP.
```
