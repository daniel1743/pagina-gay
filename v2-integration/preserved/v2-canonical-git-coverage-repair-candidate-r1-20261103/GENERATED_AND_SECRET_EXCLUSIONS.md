# GENERATED & SECRET EXCLUSIONS — lo que debe seguir fuera

**Regla de trabajo del gate §4:** mantener fuera lo que ya estaba fuera; **no** agregar
exclusiones arbitrarias. El candidato **sólo añade negaciones de inclusión** (una crítica y tres
generalizaciones) y **cero** líneas de exclusión.

---

## 1 · Generados que NO deben entrar (medido)

| Patrón | Dónde se aplica | Regla vigente | Archivos ignorados hoy |
|---|---|---|---:|
| `node_modules` | cualquier nivel | A:10 `node_modules` + V:36 `approved/**/node_modules/` | 37 833 (`approved/node_modules`) |
| `node_modules` anidado | `approved/tools/photo-worker/` | hoy V:7 (dir no atravesado) · tras candidato A:10 | 125 |
| `.output` | raíz de `approved/` | A:13 `.output` | 246 |
| `.wrangler/` | raíz de `approved/` | A:20 `.wrangler/` | 1 |
| `.tanstack/**` | raíz de `approved/` | A:15 `.tanstack/**` | 0 |
| `.vinxi`, `.nitro` | raíz de `approved/` | A:14, A:16 | 0 |
| `dist`, `dist-ssr`, `build/`, `coverage/` | cualquier nivel | A:11-12 + R:16-21 | 0 (no generados hoy) |
| `*.log`, `logs` | cualquier nivel | A:2-3 + R:2-3 | 1 (`.dev-server-5173.log`) |
| `approved/.dev-server-*.log*` | raíz de `approved/` | V:35 | 1 (`.dev-server-5173.log.err`) |
| `.vercel`, `.firebase/`, `.vite/` | cualquier nivel | R:38, R:80, R:86 | n/a |
| `.lovable/**` | raíz de `approved/` | V:7 (sin negación) | 1 |

```text
IGNORADOS_TOTALES_BAJO_approved = 38 686
  = 38 680 generados/evidencia legitimos
  + 6 archivos de producto de tools/photo-worker mal ignorados (objeto de este gate)

GENERATED_PATHS_PROTECTED = 38 680
  (approved/node_modules 37 833 · tools/photo-worker/node_modules 125 · evidence 344
   · delivery/evidence 128 · .output 246 · .wrangler 1 · .lovable 1 · logs dev 2)
GENERATED_PATHS_PROTECTED_AFTER_CANDIDATE = 38 680  (sin cambio — probado en simulacion)
```

`.tanstack/**` figura con 0 archivos hoy: el directorio existe vacío. La regla se mantiene.

---

## 2 · Secretos que NO deben entrar (medido)

| Patrón | Regla | Archivos en `approved/` |
|---|---|---:|
| `.env`, `.env.local` | V:3-4 | **0** |
| `.env.production`, `.env.*.local`, `.env*LEGACY_QA_DO_NOT_USE` | R:24-35 | **0** |
| `.dev.vars` | A:21 | **0** |
| `*.local` | A:17 + R:39 | **0** |
| `secrets.json`, `credentials.json`, `config.local.js`, `cors.json` | R:62-64, R:71 | **0** |
| `qa-gay-page-firebase-adminsdk.json` | R:92 | **0** |
| `*MIGRACION*.md`, `*RESUMEN*.md`, `CONFIGURAR-*.md`, `VERIFICAR-*.md` (docs con credenciales) | R:67-70 | **0** |

```text
SECRET_FILES_IN_CANONICAL_TREE = 0
SECRET_RULES_UNCHANGED_BY_CANDIDATE = YES
```

Barrido de literales (JWT `eyJ…`, claves de servicio, claves privadas) sobre las 6 superficies de
producto (`src public scripts docs delivery tools`, sin `node_modules`): **0 literales**.
En `tools/photo-worker/` las apariciones de `service_role` son código/documentación, no material
(ver `PHOTO_WORKER_GIT_COVERAGE.md` §5).

**Fuera del canónico, sigue habiendo material histórico sensible en `preserved/`** (JWT de
sesión de QA caducados, detectados por el plan R1). Ese riesgo **ya está cerrado** por el
cortafuegos V:41 `preserved/` — hoy 4 866 archivos ignorados. Este gate **no cambia su
ownership** ni lo re-incluye.

---

## 3 · Separación exigida por el gate §5

`approved/evidence/**` y `preserved/**` **no** se convierten en producto versionado.

| Clase | Qué es | ¿Se versiona? | Volumen hoy |
|---|---|---|---:|
| `PRODUCT_REQUIRED` | código, assets, config y recibos que producen el build | **SÍ** | 402 → 408 con el candidato |
| `RELEASE_EVIDENCE` | pruebas visuales, capturas, runners de verificación de release | **NO** — decisión explícita (V:33, V:34) | 472 f (evidence 344 + delivery/evidence 128) |
| `LOCAL_PRESERVED` | paquetes de gate, certificaciones, material histórico con posible material sensible | **NO** — cortafuegos V:41-42 | 4 868 f (preserved 4 866 + reference 2) |
| `REGENERABLE` | `node_modules`, `.output`, `.wrangler`, `.tanstack`, logs, `incoming/` | **NO** | 38 080 f |

Detalle de `RELEASE_EVIDENCE` que **sí** importa operativamente:

| Archivo | Estado | Decisión de este gate |
|---|---|---|
| `approved/evidence/e2e-runner-r1/e2e-runner.mjs` (39 624 B) | `E2E_RUNNER_AVAILABLE = YES`, no ejecutado | Se mantiene **fuera de Git** (`RELEASE_EVIDENCE`, V:33). Si el owner quiere el runner reconstruible desde el repositorio, debe moverse a ruta de producto (`approved/tools/e2e-runner/`) en otro gate — **aquí no se mueve nada** (`GAP-1`). |
| `approved/evidence/photo-runtime-boundary-r1/**` | evidencia de frontera de foto | fuera |
| `approved/delivery/evidence/rev5|rev6/**` | capturas de revisión | fuera |

> Este mismo paquete vive en `preserved/`, es decir **dentro de una zona ignorada**. Es
> intencional: es `LOCAL_PRESERVED`, no producto. No se altera el ownership histórico de
> `preserved/`.

---

## 4 · Lo que el candidato NO toca

- No re-incluye `approved/evidence/**` ni `approved/delivery/evidence/**`.
- No re-incluye `preserved/`, `reference/` ni `incoming/*`.
- No relaja `.env`, `.dev.vars`, `*.local`, `node_modules`, `.output`, `.wrangler`, `.tanstack`.
- No añade ninguna exclusión nueva (ni por nombre, ni por extensión).
