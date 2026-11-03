# V2_CANONICAL_FRONTEND_GIT_CANDIDATE_PREPARATION_R1

**Gate:** preparación del candidate set del primer commit canónico de V2.
**Rol:** AGENTE 1 CIAN — frontend repo / version control preparation.
**Modo:** `PRECOMMIT PREPARATION ONLY`.
**Fecha de medición:** 2026-10-30T01:41Z · **HEAD:** `f2d9d7d1` · **rama:** `integrar-cambios`.
**Restricciones cumplidas:** NO commit · NO push · NO deploy · NO Production · NO SQL.

El verificador de VERDE (`V2_PRECOMMIT_VERIFIER/verify-precommit.mjs`) se ha ejecutado tal cual. No se ha tocado `expected.json`. Nada se ha añadido al índice (`git diff --cached` = 0).

---

## 1 · Cortafuegos `.gitignore` — APLICADO

Fichero modificado: `v2-integration/.gitignore` (8 → 43 líneas, **sólo adiciones**).

```
$ diff -u gitignore-before.txt v2-integration/.gitignore | grep -c '^-[^-]'
0
$ ... | grep -c '^+[^+]'
33
```

Texto añadido (el delta §E.2 auditado del plan, sin una sola línea alterada):

```gitignore
# --- V2 canónico: frontend versionado (V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_R1) ---
!approved/src/ · !approved/public/ · !approved/scripts/ · !approved/docs/ · !approved/delivery/
!approved/package.json · bun.lock · bunfig.toml · components.json · eslint.config.js
!approved/tsconfig.json · vite.config.ts · vitest.config.ts · .prettierrc · .prettierignore · .gitignore
!approved/AGENTS.md · README.md · roadmap.md · V2_*.md
# --- lo que sigue fuera, explícitamente ---
approved/evidence/ · approved/delivery/evidence/ · approved/.dev-server-*.log* · approved/**/node_modules/
# --- Cortafuegos: zonas que NUNCA se versionan ---
preserved/ · reference/ · incoming/*
```

**No se ha abierto `v2-integration/` indiscriminadamente:** `approved/*` sigue excluyendo todo por defecto y sólo se re-incluye lo listado. Las reglas previas (`node_modules/`, `.build/`, `.env`, `.env.local`, `incoming/*`) quedan intactas.

### 1.1 · Efecto medido

| Consulta | Antes | Después |
|---|---:|---:|
| `git ls-files --others --exclude-standard -- v2-integration/preserved` | **4501** | **0** |
| `... -- v2-integration/reference` | **2** | **0** |
| `... -- v2-integration/incoming` | **1** | **0** |
| `... -- v2-integration/approved/evidence` | miles | **0** |
| `... -- v2-integration/approved/delivery/evidence` | — | **0** |
| `... -- v2-integration/approved/node_modules` | — | **0** |
| `... -- v2-integration` \| grep `.env` | `.env.example` | `.env.example` (autorizado) |
| `... -- v2-integration/approved` \| grep `dev-server` | `.log`, `.log.err` | **0** |

Esto cierra el `C5 = GAP` que reportó VERDE: la guarda de los 21 JWT pasa de «añadibles 9/9» a **«añadibles 0/9»**.

---

## 2 · Candidate set autosuficiente (opción A) — RECALCULADO

`git add --dry-run` con **pathspecs explícitos** (nunca `git add -A`, nunca `git add .`):

```
v2-integration/approved
v2-integration/capabilities.json
v2-integration/environment-manifest.json
v2-integration/package.json
v2-integration/package-lock.json
v2-integration/tsconfig.json
v2-integration/.env.example
v2-integration/.gitignore
v2-integration/README.md
v2-integration/src
v2-integration/tests
v2-integration/seo/route-transition.json
```

| Métrica | Valor |
|---|---:|
| **CANDIDATE_FILE_COUNT** | **372** |
| CANDIDATE_TOTAL_SIZE | **2 525 099 B** (≈ 2,41 MiB) |
| approved | 358 ficheros / 2 401 991 B |
| sueltos | 14 ficheros |

**Desglose por nivel superior** (`v2-integration/approved/…`):

| top | ficheros | bytes |
|---|---:|---:|
| `src` | 304 | 1 658 746 |
| `<root>` | 21 | 246 804 |
| `delivery` | 16 | 169 756 |
| `public` | 10 | 306 605 |
| `docs` | 4 | 10 193 |
| `scripts` | 3 | 9 887 |
| sueltos de `v2-integration/` | 14 | — |

Los 14 sueltos = los 8 autorizados (`capabilities.json`, `environment-manifest.json`, `package.json`, `package-lock.json`, `tsconfig.json`, `.env.example`, `.gitignore`, `README.md`) + **`src/` (3) + `tests/` (2) + `seo/route-transition.json` (1)**.

### 2.1 · DELTA_FROM_FROZEN_360 = **+12**, desglosado

| Componente | Δ | Origen |
|---|---:|---|
| Crecimiento del árbol desde el freeze | **+6** | 6 ficheros nuevos en `approved/src/` desde `2026-10-29T20:51:00Z` |
| Opción A (proyecto suelto reconstruible) | **+6** | `src/` 3 + `tests/` 2 + `seo/route-transition.json` 1 |

Nota importante para el re-freeze: VERDE midió **363** (src 301, Δ+3). Hoy `src` mide **304** (Δ+6). Los 3 ficheros de diferencia son `src/components/v2/chat-room-mark.tsx`, `src/components/v2/ChatRoomInfo.tsx` y `src/test/chat-magic-fidelity-recovery.test.tsx`, todos con `mtime` posterior a la medición de VERDE (`00:34Z`).

---

## 3 · Dry run — lo que entra y lo que no

Salida íntegra: `V2_CANDIDATE_SET_R1/dryrun.txt` (372 líneas `add '…'`).

**PROHIBIDAS EN EL CANDIDATE = 0**

```
grep -cE "v2-integration/(preserved|reference|incoming)/"  ->  0
grep -E "node_modules|\.output/|dist/|coverage/|\.log"     ->  0
```

La única línea que coincide con `.env` es `v2-integration/.env.example`, que `expected.json` lista en `authorized_loose` y es un placeholder (`REPLACE_WITH_APPROVED_PUBLIC_ANON_KEY`).

Excluidos explícitamente y verificados: `preserved/` (167 MB, 21 JWT), `reference/` (ZIP de 1,99 MB), `incoming/`, `approved/evidence/` (305 PNG, 56,9 MiB), `approved/delivery/evidence/`, `approved/.dev-server-*.log*`, `node_modules/`, `.output/`, `.tanstack/`, `.wrangler/`, `.lovable/`, `.build/`, `.env`/`.env.local`.

---

## 4 · Verificador de VERDE sobre el candidate

Ejecutado con `--from-dry-run=V2_CANDIDATE_SET_R1/dryrun.txt` (sin staging):

```
C1_COUNT_EXACT                FAIL   total 372 ≠ 360 (Δ 12) · approved 358 ≠ 352 (Δ 6) · src 304 ≠ 298 (Δ 6)
C2_FORBIDDEN_PATHS            PASS   ninguna ruta prohibida
C3_CANONICAL_COMPLETENESS     PASS   40 rutas requeridas presentes
C3b_LOOSE_PROJECT_COHERENCE   PASS   proyecto suelto reconstruible
C4_SECRET_SCAN                PASS   NOT_FOUND en 372 archivos (fixtures JWT no materiales: 1)
C5_PRESERVED_JWT_GUARD        PASS   en_candidate=0 · añadibles=0/9
C6_DEPLOY_DRIFT               PRESENT
C7_CONTRACT_DRIFT             KNOWN_BASELINE_DEBT
```

El **único FAIL es `C1`**, y es exactamente el que debía fallar: el `EXPECTED` de VERDE está congelado en 360 y este candidate mide 372. **No se ha tocado `expected.json`.** El re-freeze es un acto humano: hay que reescribir las cifras tras aprobar la opción A.

Como contraste, `--phase=pre` (los pathspecs de `expected.json`, sin opción A) da **366** con `C3b = FAIL` — es la prueba de que la opción A no es cosmética: sin `src/` y `tests/` el `package.json` versionado no puede ejecutar su propio `npm test`.

---

## 5 · SECRET_SCAN = **PASS**

`C4_SECRET_SCAN`: `NOT_FOUND` en los 372 ficheros. Un único fichero contiene literales con forma de JWT y su payload decodifica a ≤ 1 claim de identidad: es un fixture sintético de test, no material. **No se imprime ningún token.**

---

## 6 · SELF_CONTAINMENT = **YES**

`V2_CANDIDATE_SET_R1/self-containment.mjs` (sólo lectura, sin checkout destructivo):

```
PASS  NO_DUPLICATES                 372 entradas, 372 únicas
PASS  SCOPE_ONLY_V2_INTEGRATION
PASS  LOOSE_PROJECT_PRESENT         package.json, package-lock.json, tsconfig.json, src ×3, tests ×2, seo ×1, capabilities, environment-manifest
PASS  LOOSE_PKG_TEST_SCRIPT         tsc -p tsconfig.json && node --test tests/*.test.mjs
PASS  LOOSE_TSCONFIG_INCLUDE_COVERED include=["src/**/*.ts","tests/**/*.ts"]
PASS  LOOSE_IMPORTS_RESOLVE         sin imports relativos rotos
PASS  APP_BASELINE_PRESENT          package.json, bun.lock, tsconfig, vite/vitest, start, router, routeTree, contracts
PASS  APP_TESTS_PRESENT
PASS  NO_GENERATED_PATHS
```

El proyecto suelto `@chactivo/v2-integration-contract` queda **reconstruible**: su `tsconfig` compila `src/**` y `tests/**`, ambos presentes, y sus imports relativos (`./models.js` → `models.ts`) resuelven dentro del conjunto.

---

## 7 · Deudas que este gate NO toca

| Deuda | Estado | Qué significa |
|---|---|---|
| `DEPLOY_DRIFT` | **PRESENT** | `vercel.json` y `firebase.json` de la raíz compilan a `dist`; `approved/` no tiene configuración de despliegue (0 candidatas). El commit canónico **no** cambia de dónde se despliega nada. |
| `CONTRACT_DRIFT` | **KNOWN_OPEN** | `delivery/CONTRACTS.sha256` fija `capabilities.json` en `677f2ee8…`; el fichero consumido mide `aead91a5…`. Mismos 102 features, mismo `2.0.0-design.2`. |

No se ha intentado arreglar ninguna. **`PRODUCTION_READY` y `CONTRACT_CLEAN` quedan prohibidas.**

---

## 8 · Aviso de estabilidad del árbol — para VERDE

El candidate se ha medido dos veces con 3 minutos de diferencia: **la lista de rutas es idéntica** (`LIST_STABLE = YES`), pero **el contenido cambió**: `src/routes/_app/chat/salas/$threadId.tsx` tiene `mtime 2026-10-30T01:39:19Z`, posterior al primer dry run. Hay además `approved/evidence/codex-magic-chat-r1/` (build 22:32, suite 22:39, mediciones de navegador 22:40) que **no produce este gate**.

Conclusión honesta: **otro agente está escribiendo en `approved/` en este momento**. El candidate set está preparado; el *árbol* no está congelado. El paso 1 del plan (`PRECHECK`: «árbol estable; si algo cambió en los últimos 10 minutos, parar») **hoy no se cumpliría**. No es un defecto de este gate: es la razón por la que existe el primer commit.

Para que la deriva sea detectable, el manifiesto incluye un `sha256` por fichero y un **digest agregado**:

```
aggregate_sha256 = ef145dbdbf17e33a2e8ca9a4fa356a11bf2a6478f8a68862afc9ccab88f3317b
measured_at      = 2026-10-30T01:41Z
file_count       = 372   total_bytes = 2525099
```

Si VERDE recalcula ese digest y no coincide, el árbol se movió; no hay re-freeze silencioso posible.

---

## 9 · Handoff a VERDE — artefactos

| Artefacto | Ruta |
|---|---|
| Manifiesto del candidate (372 × sha256 + agregado) | `V2_CANDIDATE_SET_R1/candidate-manifest.json` |
| Dry run íntegro | `V2_CANDIDATE_SET_R1/dryrun.txt` |
| Métricas (por nivel, bytes) | `V2_CANDIDATE_SET_R1/metrics.json` |
| Salida del verificador sobre el candidate | `V2_CANDIDATE_SET_R1/verifier-on-candidate.txt` |
| Comprobación de autosuficiencia | `V2_CANDIDATE_SET_R1/self-containment.txt` |
| Diff del cortafuegos | `V2_CANDIDATE_SET_R1/gitignore-delta.diff` |
| `.gitignore` anterior (para reproducir el diff) | `V2_CANDIDATE_SET_R1/gitignore-before.txt` |

Comando exacto para reproducir el candidate (sin staging):

```
git add --dry-run -- v2-integration/approved \
  v2-integration/{capabilities.json,environment-manifest.json,package.json,package-lock.json,tsconfig.json,.env.example,.gitignore,README.md} \
  v2-integration/src v2-integration/tests v2-integration/seo/route-transition.json
```

---

## OUTPUT

```
GITIGNORE_FIREWALL_APPLIED = YES
PRESERVED_EXCLUDED         = YES   (4501 → 0 añadibles)
REFERENCE_EXCLUDED         = YES   (2 → 0)
INCOMING_EXCLUDED          = YES   (1 → 0)

CANDIDATE_FILE_COUNT       = 372
DELTA_FROM_FROZEN_360      = +12   (+6 árbol desde el freeze · +6 opción A)

CANDIDATE_SELF_CONTAINED   = YES
SECRET_SCAN                = PASS  (NOT_FOUND en 372)
FORBIDDEN_PATHS_IN_CANDIDATE = 0

DEPLOY_DRIFT               = PRESENT
CONTRACT_DRIFT             = KNOWN_OPEN

COMMIT_CREATED             = NO
PUSH                       = NO
DEPLOY                     = NO
```

**Pendiente humano antes del commit:** (1) aprobar el re-freeze a **372** y reescribir `expected.json` a mano; (2) confirmar que el árbol deja de moverse — hoy hay un escritor concurrente activo en `approved/`.

VEREDICTO:

`V2_CANONICAL_FRONTEND_GIT_CANDIDATE_PREPARED`

STOP.
