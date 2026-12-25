# PHOTO WORKER — GIT COVERAGE

**Ruta auditada:** `v2-integration/approved/tools/photo-worker/**`
**Clasificación:** `CANONICAL_PRODUCT / MUST_BE_VERSIONED`
**Modo:** lectura. El worker **no** se modificó, **no** se ejecutó, **no** se movió.

---

## 1 · Contenido real (6 archivos de producto + `node_modules`)

| Archivo | Bytes | Rol |
|---|---:|---|
| `worker.ts` | 8 567 | proceso de derivado real (sharp/libvips). Consume `state='processing'`, aplica `blur-v1`, sube derivado y llama `photo_set_derivative`. Modos `--once`, `--sweep [--apply --profile <uuid>]` |
| `e2e.ts` | 27 890 | E2E del pipeline de foto contra QA (`RUNTIME_TARGET=qa`, `QA_ALLOWED_REF=lbabocnkvdxjuddbaarn`) |
| `secret-scan.ts` | 5 831 | verificador de fuga de material `service_role` (`EXPLOITABLE_SERVICE_ROLE_MATERIAL`) |
| `package.json` | 368 | `@chactivo/photo-worker` · `start/once/sweep` → `bun worker.ts` · dep `sharp ^0.35.5` |
| `bun.lock` | 8 534 | lock del worker |
| `PRODUCTION_CANDIDATE.md` | 6 135 | contrato de promoción a producción; sólo placeholders (`SUPABASE_SERVICE_ROLE_KEY=<SECRETO DE SERVIDOR>`) |
| `node_modules/` | — | `GENERATED`, nunca se versiona |

**Total de producto:** 6 archivos · 57 325 B.

---

## 2 · Por qué es producto y no herramienta local

`worker.ts` importa código del árbol canónico:

```text
import { resolveRuntimeEnvironment, decodeJwtPayload, QA_ALLOWED_REF }
  from '../../src/shared/runtime-environment.ts'
import { pollProcessingJobs } from '../../src/server/photo/derivative/processor.ts'
import { createSharpEngine }     from '../../src/server/photo/derivative/engine.ts'
```

Es decir: **depende one-way de `approved/src/**`**. Si `src/` entra en Git y `tools/` no, el
repositorio queda con el consumidor del contrato de foto ausente y **el pipeline de foto deja de
ser reconstruible** desde el checkpoint: mismo efecto práctico que perder `src/server/photo/**`.
Además `package.json` declara los scripts operativos (`start/once/sweep`) que el runbook de
release invoca — no es documentación, es ejecutable.

---

## 3 · Estado actual (medido, no supuesto)

```text
$ git ls-files --others --exclude-standard -- approved/tools
→ 0 líneas

$ git check-ignore -v approved/tools/photo-worker/worker.ts
→ v2-integration/.gitignore:7:approved/*   approved/tools/photo-worker/worker.ts

$ git check-ignore -v approved/tools/photo-worker/package.json
→ v2-integration/.gitignore:7:approved/*   approved/tools/photo-worker/package.json
```

`PHOTO_WORKER_CURRENTLY_INCLUDED = NO (0/6)` — **exclusión accidental**: ningún documento ni
decisión excluye `tools/`; simplemente no figura en el bloque de re-inclusión del plan R1
(líneas 12-31 de `v2-integration/.gitignore`). El gate anterior ya lo había anotado como
`not_covered_by_git_plan: ["approved/tools/**", …]`.

---

## 4 · Estado tras el candidato (simulado en repo desechable)

Regla añadida: `!approved/tools/` (una línea, negación de **directorio**, que es la única forma
de que Git vuelva a descender — ver `CURRENT_IGNORE_ANALYSIS.md` §2).

```text
$ git ls-files --others --exclude-standard | grep tools/photo-worker
v2-integration/approved/tools/photo-worker/PRODUCTION_CANDIDATE.md
v2-integration/approved/tools/photo-worker/bun.lock
v2-integration/approved/tools/photo-worker/e2e.ts
v2-integration/approved/tools/photo-worker/package.json
v2-integration/approved/tools/photo-worker/secret-scan.ts
v2-integration/approved/tools/photo-worker/worker.ts
```

```text
PHOTO_WORKER_CANDIDATE_INCLUDED = YES (6/6)
```

Y lo que **sigue** fuera después del candidato (probado en la misma simulación):

| Ruta del worker | Estado tras candidato | Regla que lo protege |
|---|---|---|
| `approved/tools/photo-worker/node_modules/dep/index.js` | IGNORED | `approved/.gitignore:10` → `node_modules` |
| `approved/tools/photo-worker/.env` | IGNORED | `v2-integration/.gitignore:3` → `.env` |
| `approved/tools/photo-worker/.dev.vars` | IGNORED | `approved/.gitignore:21` → `.dev.vars` |
| `approved/tools/photo-worker/dist/out.js` | IGNORED | `approved/.gitignore:11` → `dist` |

El `node_modules` real del worker tiene **125 archivos en 18 directorios**: hoy no se recorren
(el directorio `tools/` está excluido de raíz); tras el candidato Git sí entra en `tools/` y los
125 siguen ignorados por `approved/.gitignore:10` — probado en la simulación.

---

## 5 · Auditoría de secretos del worker (gate §3)

Búsqueda de literales en los 6 archivos (`eyJ…` JWT, `service_role`, `BEGIN … PRIVATE KEY`,
`sb_secret`, `sk-…`, `SUPABASE_SERVICE_ROLE_KEY=<valor>`):

| Archivo | Coincidencias | Naturaleza |
|---|---:|---|
| `worker.ts` | 4 | referencias de código: `process.env['SUPABASE_SERVICE_ROLE_KEY']`, validación `payload.role !== 'service_role'`, comentario |
| `e2e.ts` | 2 | `process.env['SUPABASE_SERVICE_ROLE_KEY'] ?? ''` y validación de rol/ref |
| `secret-scan.ts` | 12 | **son los patrones del propio escáner** (`/service_role/g`, `/serviceRoleKey/g`) |
| `PRODUCTION_CANDIDATE.md` | 5 | placeholders (`<SECRETO DE SERVIDOR>`) y descripción del contrato |

```text
SECRET_LITERALS_IN_PHOTO_WORKER = 0
SECRET_BEARING_FILES_IN_PHOTO_WORKER = 0   (no hay .env, .dev.vars ni *.local)
```

El worker **lee** la clave de servicio del entorno y valida `role`/`ref` antes de usarla; no la
almacena. Por tanto `MUST_BE_VERSIONED` no introduce material sensible en Git.

---

## 6 · Lo que este gate NO hace

- No aplica `!approved/tools/` al `.gitignore` real.
- No ejecuta `bun worker.ts`, ni `--once`, ni `--sweep` (ni con ni sin `--apply`).
- No toca `node_modules` del worker, ni `bun install`, ni mueve el worker a otra ruta.
- No cambia la clasificación de PHOTO QA (`PHOTO_QA = CERTIFIED`; promoción a producción sigue
  siendo decisión de otro gate).
