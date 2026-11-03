# V2 · AUDITORÍA INDEPENDIENTE DE PUNTOS CIEGOS DE PÉRDIDA DE DATOS

**Modo:** `READ_ONLY / INDEPENDENT_AUDIT / NO_MUTATION`
**Fecha:** 2026-10-28 · HEAD `f2d9d7d1` · rama `integrar-cambios`
**Prioridad del owner:** `PROTECT_ALL_WORK / ZERO_ACCEPTABLE_DATA_LOSS`
**Comparado contra:** `V2_SAFE_RECOVERY_POINT_PREP_R1.md` → **no existe** (`AGENT1_PLAN_NOT_YET_AVAILABLE`)

> Esta auditoría **no ha copiado, movido, borrado ni versionado nada**. Todo lo que sigue es lectura. No se ejecutó ninguna recomendación.

---

# 0 · Resumen

| | |
|---|---|
| Archivos versionados | **886** |
| Archivos sin versionar (no ignorados) | **1.272** |
| Entradas ignoradas por Git | **195** |
| Artefactos en la raíz sin versionar | **603** |
| `v2-integration/` versionado | **0 archivos** |
| Copias independientes del frontend canónico | **0** |
| `V2_SAFE_RECOVERY_POINT_PREP_R1.md` | **AUSENTE** |
| Riesgo estructural dominante | Git **no protege** el frontend V2 canónico |

**Lectura en una línea:** el repositorio parece protegido porque hay 886 archivos versionados, pero **el frontend canónico de V2 (`v2-integration/approved`, 240 archivos de código) no está en Git, no está en ninguna copia, y está explícitamente excluido por regla**. Si se pierde el árbol de trabajo, se pierde el producto.

**Caveat de método, declarado:** `git ls-remote` falló (`SSL certificate … unable to get local issuer certificate`). El estado del remoto se reporta desde las **referencias locales de seguimiento**, que son la última foto conocida y pueden estar desactualizadas. No se reintentó, por ser una operación de red sobre un repositorio que la tarea no autoriza tocar.

---

# 1 · `CRITICAL_UNPROTECTED`

Trabajo crítico que hoy depende de **una sola copia en un solo disco**.

| # | Qué | Dónde | Por qué es crítico | Respaldo |
|---|---|---|---|---|
| 1 | **Frontend V2 canónico** | `v2-integration/approved/` | Es el producto. 240 archivos en `src/`, contratos, evidencia de gates | **Ninguno** |
| 2 | **`capabilities.json`** | `v2-integration/capabilities.json` | Fuente única de verdad del fail-closed | **Ninguno** |
| 3 | **`environment-manifest.json`** | `v2-integration/` | Manifiesto de entorno del contrato | **Ninguno** |
| 4 | **Autoridad visual** | `v2-integration/reference/magic-approved.zip` (1.991.281 B, 2026-10-20) | El owner declaró el ZIP como autoridad del diseño | **Ninguno** (el `.zip` de `CHACTIVO_RESCATE` es otro prototipo) |
| 5 | **Evidencia de gates** | `approved/evidence/` (6,0 M, 9 gates) | Prueba de que los gates se ejecutaron y pasaron | **Ninguno** |
| 6 | **Manifiestos de integridad** | `approved/delivery/CONTRACTS.sha256`, `FROZEN_FILES.sha256`, `SOURCE_DIFF.json` | Sin ellos no se puede demostrar que lo desplegado es lo certificado | **Ninguno** |
| 7 | **603 artefactos de decisión en la raíz** | `R2_*` (435), `V2_*` (66), `CHACTIVO_*` (53), `CH01_*` (40), `AI_*` (26), `CHAT2_*` (14), `ASSISTANT_*` (14), `PUBLIC_*` (13) | Son la memoria de producto: decisiones, auditorías, paquetes de gates | **Ninguno** |
| 8 | **26 paquetes de agentes** | `v2-integration/preserved/` (6,0 M) | Entrega física y SHA-256 de Agent 1, 2 y 3 | **Ninguno** |
| 9 | **Historia Git no publicada** | `integrar-cambios` +3 commits, `main` +2 commits únicos | Ver §2 | **Ninguno** |
| 10 | **Migraciones Supabase** | `supabase/` (42 versionadas, 6 sin versionar) | El sustrato de todo V2 | Parcial |

**El hecho central:** `git ls-files v2-integration` devuelve **0**. No es que falte un archivo; es que **la carpeta entera del V2 está fuera del control de versiones**, y su subcarpeta principal está además *ignorada* (§3).

---

# 2 · `UNIQUE_CRITICAL_FILES`

| PATH | WHY_CRITICAL | ONLY_COPY | BACKUP_PRIORITY |
|---|---|---|---|
| `v2-integration/approved/src/**` (240 archivos, 1,7 M) | Frontend V2 canónico completo | **YES** | **P0** |
| `v2-integration/approved/src/contracts/**` | Contratos `2.0.0-design.2`, `ErrorCode`, `Result<T>` | **YES** | **P0** |
| `v2-integration/capabilities.json` | Fuente única de verdad del fail-closed | **YES** | **P0** |
| `v2-integration/environment-manifest.json` | Manifiesto de entorno | **YES** | **P0** |
| `v2-integration/reference/magic-approved.zip` + `prototype-manifest.json` | Autoridad visual del owner | **YES** | **P0** |
| `v2-integration/approved/evidence/**` (9 gates) | Prueba de certificación | **YES** | **P0** |
| `v2-integration/approved/delivery/*.sha256`, `SOURCE_DIFF*.json` | Manifiestos de integridad | **YES** | **P0** |
| `v2-integration/preserved/**` (26 paquetes, 20 `SHA256SUMS.txt`, 12 tar.gz) | Entregas físicas de los tres agentes | **YES** | **P0** |
| `v2-integration/approved/.gitignore`, `.prettierrc`, `components.json`, `bunfig.toml`, `bun.lock`, `package.json` | Configuración reproducible del build | **YES** | **P1** |
| `v2-integration/approved/AGENTS.md`, `roadmap.md`, `README.md` | Reglas del workspace canónico | **YES** | **P1** |
| 603 archivos de la raíz (`R2_*`, `V2_*`, `CHACTIVO_*`, `AI_*`, `CH01_*`…) | Decisiones y auditorías | **YES** | **P1** |
| `src/services/botCoordinator.js.backup` | Única copia del coordinador de bots legacy | **YES** | **P1** |
| `src/services/multiProviderAIConversation.js.backup` | Única copia del servicio multi-proveedor AI | **YES** | **P2** |
| `src/services/presenceService.js.disabled` | Variante desactivada; no ignorada, pero sin versionar | **YES** | **P2** |
| `scripts/verify-no-secrets.mjs` (worktree `chactivo-clean-build-4634076a`) | Único archivo sin commitear del worktree limpio | **YES** | **P1** |
| `qa-gay-page-firebase-adminsdk.json` | Clave de servicio Firebase (ver §6) | **YES** | **P0 (fuera de Git)** |
| `C:\…\gay chat` › `cdp-check.mjs`, `cdp-click.mjs`, `cdp-private.mjs`, `prod-verify.mjs`, `jwt-roles.mjs`, `base-lock-4634076a.json` | Arnés de verificación real; **viven fuera del repo** | **YES** | **P1** |

**Historia Git única, no publicada** (también `ONLY_COPY`):

| Ref | Commits únicos | Fecha | Riesgo |
|---|---|---|---|
| `integrar-cambios` | `4634076a`, `8796d7fb`, `f2d9d7d1` (3) | — | No están en `origin/main` (`c6cbad65`) |
| `main` (local) | `6bedcb3d` *persistencia de la página* · `a7f1c9e0` *cambios de apariencia* (2) | 2026-09-24 / 2026-09-27 | **Reachables sólo desde `main` y `backup-local-antes-de-merge`. No fusionados en `integrar-cambios`** |
| `stash@{0}` | `public/version.json` | — | Menor; reconstruible |

`git diff main integrar-cambios` = **978 archivos, +43.869 / −148.053 líneas**. No son la misma línea de trabajo: `main` es una línea divergente que sólo existe en este disco.

---

# 3 · `DANGEROUSLY_IGNORED`

Reglas del `.gitignore` que **esconden trabajo real**. Clasificación pedida: `SAFE_TO_IGNORE` · `IMPORTANT_BUT_UNVERSIONED` · `SECRET_EXPECTED_IGNORE` · `DANGEROUSLY_IGNORED`.

## 3.1 `DANGEROUSLY_IGNORED`

| Regla | Archivo:línea | Qué esconde | Por qué es peligroso |
|---|---|---|---|
| `approved/*` (`!approved/.gitkeep`) | `v2-integration/.gitignore:7` | **Todo `v2-integration/approved/`**: 240 archivos de `src`, `evidence/`, `delivery/`, docs, configuración | Una sola regla deja **el producto entero** fuera de Git. `git add -A` **no lo rescata**: sigue ignorado |
| `*.backup` | `.gitignore:69` | `src/services/botCoordinator.js.backup`, `presenceService.js.backup`, `multiProviderAIConversation.js.backup`, `src/pages/LobbyPage.jsx.backup` | Cuatro archivos cuyo **único contenido vivo es el `.backup`** (el original ya no existe). Nunca estuvieron en ningún commit |
| `*RESUMEN*.md` | `.gitignore` raíz | 7 documentos en `documentacion_md/` **y la totalidad de `documentacion_md/08-bots-ia/`** (sus dos archivos son `RESUMEN-…`) | Un patrón de nombre vacía una carpeta entera de documentación funcional |
| `*MIGRACION*.md` | `.gitignore` raíz | `documentacion_md/07-firebase-supabase-db/ESTADO_REAL_MIGRACION_SUPABASE_2026-03-29.md`, `MIGRACION-OPENAI-2025-12-22.md`, `PLAN_PROPUESTO_SIN_ACTIVAR_MIGRACION_…md` | El registro del estado real de la migración queda fuera de Git |
| `*.log` | `.gitignore` | Los `evidence/*.log` de los paquetes de Agent 2 en `preserved/` (`agent2-tests.log`, `gate3-typecheck.log`, `ENGINE_VALIDATION_R5/*.log`…) | **Contradicción de integridad:** los `SHA256SUMS.txt` inventarían archivos que Git no llevaría. Un clon verificaría en falso |

**Nota sobre `approved/*`:** es la única regla del inventario que, por sí sola, anula el propósito de tener un repositorio. Las otras cuatro esconden piezas. Esta esconde el producto.

## 3.2 `IMPORTANT_BUT_UNVERSIONED`

No los oculta una regla: simplemente **nunca se añadieron**. `git clean -fdx` los borra, y un clon no los trae.

| PATH | Tamaño | Estado |
|---|---|---|
| `v2-integration/preserved/` (26 dirs) | 6,0 M | Sin versionar, no ignorado |
| `v2-integration/capabilities.json`, `environment-manifest.json` | — | Sin versionar, no ignorado |
| `v2-integration/reference/` (`magic-approved.zip`) | 2,0 M | Sin versionar, no ignorado |
| `v2-integration/src`, `tests`, `seo`, `push-architecture` | ~2,9 M | Sin versionar, no ignorado |
| 603 artefactos de la raíz | — | Sin versionar, no ignorado |
| `_auditoria_opin_firebase_supabase/` (1,9 M), `_bak/`, `CHACTIVO_*_EVIDENCE/`, `R2_*_EVIDENCE/` | ~3,4 M | Sin versionar, no ignorado |
| `scripts/` (17 archivos), `tests/` (36), `supabase/` (6) | — | Sin versionar, no ignorado |

## 3.3 `SAFE_TO_IGNORE`

| Regla | Motivo |
|---|---|
| `node_modules/` (raíz, `functions/`, `v2-integration/approved/`) | Regenerable. `approved/node_modules` solo pesa 400 M de los ~446 M de `approved` |
| `dist/` (14 M) | Regenerable; además existe `certified-dist-4634076a` fuera del repo |
| `.output/` (3,6 M), `.tanstack/`, `.wrangler/`, `supabase/.temp` | Artefactos de build |
| `*.log` de servidores de desarrollo (`.dev-server-5173.log`, `vite-dev-*.log`, `preview.log`) | Efímeros |
| `nul`, `public/nul` | Basura del shell de Windows |
| `.firebase/hosting.ZGlzdA.cache` | Caché regenerable |
| `chrome-profile-*`, `chrome-cdp-profile`, `chrome-v2-profile` (833 M, fuera del repo) | Perfiles de navegador para capturas |

**Excepción dentro de `SAFE_TO_IGNORE`:** los `*.log` que **están inventariados en un `SHA256SUMS.txt`** dejan de ser seguros. Ver §3.1, última fila.

## 3.4 `SECRET_EXPECTED_IGNORE`

Ver §6. Son seis rutas y **están correctamente excluidas**.

---

# 4 · `OUTSIDE_REPO`

Directorios fuera del repositorio que contienen trabajo de Chactivo. **Nada copiado, movido ni borrado.**

Raíz común: `C:\Users\Lenovo\Desktop\proyectos desplegados importante\`

| PATH | SIZE | PURPOSE | UNIQUE_CONTENT | RECOVERABLE_ELSEWHERE | DATA_LOSS_RISK |
|---|---|---|---|---|---|
| `chactivo-clean-build-4634076a` | 596 M | Worktree Git en `security/clean-build-4634076a` (commit `4634076a`, alcanzable desde `integrar-cambios`) | **YES** — `scripts/verify-no-secrets.mjs` sin commitear; `package.json` y `public/version.json` modificados | Parcial: el commit sí; los 3 cambios locales no | **MEDIO** |
| `chactivo-v2-agent2-contracts-20261025` | 468 M | Workspace de Agent 2 + **34 entregables** en `agent2/` | Código sí; **los 34 `.md` están duplicados** en `v2-integration/preserved/` | **YES** (documentos) | **BAJO** |
| `chactivo-v2-agent3-social-onboarding-20261025` | 474 M | Workspace de Agent 3 (190 archivos en `src`) | Snapshot del frontend de 2026-10-25; **no incluye** chat FASE 1–3, soporte, gates posteriores | **NO** como copia de hoy: está desfasado | **MEDIO** |
| `certified-dist-4634076a` | 15 M | Build certificado de Producción | **YES** — artefacto exacto desplegado, con sus assets y modelos | **NO** | **ALTO** |
| `CHACTIVO_RESCATE_20261007_223005` | 114 M | Rescate de 2026-10-07, con `.git` propio (248 entradas sucias) | **YES** — evidencias de reskin (light/dark, magic parity, color audit) no presentes en el repo | **NO** | **ALTO** |
| `BACKUPS GENERADOS` | 2,9 M | `FUXION_v2.0.0_2026-01-18` | Otro producto | — | NULO |
| `CHATACTIVO_CHAT2_AUDIT_2026-10-19` (Desktop) + `.zip` | **1,1 M** | Auditoría Magic→real: 8 mapas (rutas, contratos de datos, interacción, componentes), `evidence/`, 2 briefs | **YES** | **NO** | **ALTO** |
| `CHATACTIVO_CHAT2_CONTEXTO_COMPLETO_PARA_CHATGPT.md`, `CHATACTIVO_CHAT2_MACROCONTEXTO_…2026-10-20.md` | Desktop | Macrocontexto del proyecto | **YES** | **NO** | **MEDIO** |
| `magic-source-inspection` | 2,6 M | Fuente Vite del prototipo visual inspeccionado | **YES** | Parcial (`magic-approved.zip` contiene el aprobado, no la inspección) | **MEDIO** |
| Arnés CDP y verificación (en la raíz del padre): `cdp-check.mjs`, `cdp-click.mjs`, `cdp-private.mjs`, `prod-verify.mjs`, `qa-inventory-probe.mjs`, `qa-service-inventory.mjs`, `qa-table-probe.mjs`, `qa-temp-env-check.mjs`, `jwt-roles.mjs`, `dist-identity.mjs`, `manifest-build1.txt`, `base-lock-4634076a.json` (495 K) | ~600 K | Herramientas con las que se obtiene la evidencia visual y de estado | **YES** | **NO** | **ALTO** |
| Capturas `clean-*.png`, `shot-*.png`, `review-*.png`, `v2-*.png`, `dom-*.html`, `preview-check.html` | no medido por archivo | Evidencia visual de QA | **YES** | Parcial | **MEDIO** |
| `.claude/projects/C--…-gay-chat` | 768 M (total `.claude/projects`) | **159 transcripciones** de sesión + `memory/` (252 K, 42 archivos) | **YES** — contiene decisiones que no están en ningún `.md` | **NO** | **ALTO** |
| `%TEMP%\chactivo-*` (**157 entradas, 5,9 G**) | 5,9 G | Perfiles CDP, candidatos, logs de servidor | Mayoritariamente no; ver §5 | Perfiles: sí (se regeneran). Candidatos: no | **BAJO–MEDIO** |
| `visual-qa`, `worktrees` (**7,7 G**), `conv04-canary` (3,9 M), `node_modules.partial…` (381 M), `nexopin`, `pagina gay hecha por cursor`, `Chat Gay Tiempo Real`, `generador de QR*`, `cripqer-*` | varios GB | **Otros proyectos** (QR/CRIPQER/FuXion), no Chactivo | — | — | FUERA DE ALCANCE |
| `para clasificar` (Desktop) — **7,1 G** | 7,1 G | Clasificación personal del owner, ajena a Chactivo | — | — | **FUERA DE ALCANCE, con una salvedad** — contiene una carpeta `claves importantes` (2,0 K, 2 entradas). No se abrió, por estar fuera del alcance y por no exponer secretos. **Se menciona sólo para que conste que existe fuera de cualquier respaldo de Chactivo** |
| `proyectos_desplegados_importante` (Desktop, sin espacios) | **0** | Casi homónimo del proyecto real; contiene sólo `horoscopo/temp_images`, vacío | NO | — | NULO como dato, **pero es una trampa de ruta**: es fácil abrir o respaldar el equivocado |

**Lo que más importa de esta tabla:** las tres carpetas `certified-dist-4634076a`, `CHACTIVO_RESCATE_20261007_223005` y `CHACTIVO_CHAT2_AUDIT_2026-10-19` contienen material que **no existe en ningún otro sitio**, y ninguna de las tres está mencionada en ninguna memoria del proyecto como pieza a preservar.

---

# 5 · `TEMP_ONLY`

Trabajo cuya **única copia está en una carpeta temporal**, con borrado automático por el sistema.

| PATH | Qué | Riesgo |
|---|---|---|
| `%TEMP%\chactivo-candidate.zip` (11,9 M, 2026-10-22) | Candidato de build empaquetado | **MEDIO** — si es el único empaquetado de ese estado, desaparece solo |
| `%TEMP%\chactivo-ai-clean-candidate-20261022` | Candidato del árbol limpio | **MEDIO** |
| `%TEMP%\chactivo-b-PCVqqp`, `chactivo-dark-*`, `chactivo-cdp-*` (×6), `chactivo-cdp-phase1/2/3`, `chactivo-cdp-support-closure` | Perfiles y capturas de sesiones de QA | **BAJO** — evidencia reproducible, pero no reproducida |
| `%TEMP%\chactivo-chat02-dev.log` y demás logs | Logs de servidor | **BAJO** |
| `%TEMP%\codex-index-*` (5 dirs) | Índices de Codex | **BAJO** |
| `%TEMP%\claude\…\tasks\*.output` | Salidas de tareas de esta misma sesión | **BAJO** |

**Volumen medido:** **157 entradas, 5,9 G** en `%TEMP%\chactivo-*`. Casi todo el peso son perfiles de Chrome para las capturas CDP —regenerables—; lo que no se regenera es cualquier `.zip` de candidato cuya fuente ya cambió.

**No hay ningún entregable de agente cuyo único hogar sea `%TEMP%`.** Los 26 paquetes están en `v2-integration/preserved/`. Esto es una buena noticia y conviene decirlo: la disciplina de preservar se cumplió para los agentes, y falló para el producto.

**Sobre el respaldo:** 5,9 G de temporales es la razón por la que un respaldo «de todo el disco» falla o se vuelve inmanejable. Excluir `%TEMP%` del respaldo es correcto — siempre que los `.zip` de candidato que importen se hayan sacado antes a un lugar estable.

---

# 6 · `SECRETS_TO_PRESERVE_OUTSIDE_GIT`

**No se ha impreso ni leído ningún valor.** Sólo rutas, tipos y estado.

| PATH | SECRET_TYPE | EXCLUDE_FROM_GIT | PRESERVAR FUERA DE GIT |
|---|---|---|---|
| `.env` (3.264 B) | Variables de entorno de aplicación (Firebase/Supabase) | **YES** — regla `.gitignore:24` | **YES** — es la configuración operativa; sin ella no se levanta el entorno |
| `.env.local` (651 B) | Overrides locales | **YES** — `*.local` | **YES** |
| `.env.qa.local` (2.116 B) | Credenciales del proyecto QA | **YES** — `*.local` | **YES** — habilita la única QA viva |
| `.env.qa-temp.local` (537 B) | Credenciales de QA temporal (`lbabocnkvdxjuddbaarn`) | **YES** — `*.local` | **YES** |
| `functions/.env` | Entorno de Cloud Functions | **YES** — `.env` | **YES** |
| `qa-gay-page-firebase-adminsdk.json` (2.386 B) | **Clave de cuenta de servicio Firebase** | **YES** — regla explícita `.gitignore:87` | **YES — criticidad máxima** |
| `.vercel/project.json` | Identificador de proyecto Vercel (no secreto de firma) | **YES** — `.vercel` | Recomendable, reconstruible |
| `.firebase/hosting.ZGlzdA.cache` | Caché de despliegue | **YES** | No |
| `.env.example`, `v2-integration/.env.example` | Plantillas sin valores | NO (versionables) | — |

## 6.1 La distinción que importa

La tarea pedía separar dos cosas que suelen confundirse:

**Secretos que hay que excluir de Git.** Los nueve primeros. Están correctamente excluidos y **no deben añadirse nunca**. Ese trabajo está bien hecho.

**Secretos que hay que preservar en un almacén seguro fuera de Git.** Sólo dos lo exigen de verdad: `.env.qa.local` / `.env.qa-temp.local` (no se pueden reconstruir sin el panel de Supabase) y `qa-gay-page-firebase-adminsdk.json`.

**Advertencia sobre la clave de servicio:** según la memoria del proyecto, **la revocación de claves sigue pendiente**. Es decir, la clave que hay en disco **puede seguir siendo válida**. Eso la convierte a la vez en (a) un secreto que hay que respaldar en un almacén seguro y (b) una credencial que hay que revocar. Las dos conclusiones no se contradicen: revocar no es borrar el archivo; primero se rota, después se guarda el registro de la rotación.

**Lo que no hay que hacer:** meter ninguno de estos archivos en Git «para no perderlos». Eso convertiría una pérdida recuperable en una fuga permanente — y el histórico de Git es exactamente el problema que ya ocurrió una vez en este proyecto.

---

# 7 · `MISSING_AGENT_DELIVERABLES`

Verificación física en disco, no declarativa.

| Agente | Entrega esperada | Estado | Evidencia |
|---|---|---|---|
| **Agent 1** — auth/perfil/foto | Paquete preservado con docs, drafts de migración, SDK y tests | **PRESENT** | `v2-integration/preserved/agent1-auth-profile-photo-20261025/` — 27 archivos: 5 docs, `migrations/drafts/` (001–003 + rollback), `sdk/binding.ts`, `src/test/agent1-adapter-contract.test.ts`, `manifest.json`, `receipt.json`, `SHA256SUMS.txt` |
| **Agent 1** — QA temporal certificada | Certificación del proyecto QA | **PRESENT** | `preserved/agent2-stage2-qa-temp-certification-20261027/` → `QA_TEMPORARY_CERTIFICATION.{json,md}` + `SHA256SUMS.txt` + `receipt.json` |
| **Agent 2** — 16 gates de backend | Paquetes con SQL, diffs y evidencia | **PRESENT** | 20 directorios `preserved/agent2-*`, con **12 `*.tar.gz`** y **20 `SHA256SUMS.txt`**. Ej.: `agent2-stage1-ready-for-owner-auth-r5-20261026/` incluye `ENGINE_VALIDATION_R5/` y `35` |
| **Agent 2** — Stage 2 sin mutación | Gates 5–16 `DESIGN_ONLY`, S2-A `ENGINE_VERIFIED`, S2-B `KEEP` | **PRESENT** | `preserved/agent2-stage2-p0-gates-20261027/`, `agent2-stage2-s2a-global-default-fix-20261026/`, `agent2-stage2-s2f-storage-design-20261027/`, `agent2-backend-blockers-20261027/`, `agent2-contractual-blockers-20261027/` |
| **Agent 2** — default ACL | Análisis de privilegios por defecto | **PRESENT** | `preserved/agent2-stage1-ready-for-owner-auth-r5-20261026/agent2/20_DEFAULT_FUNCTION_PRIVILEGES.md` |
| **Agent 3** — bienvenida / onboarding social | Reporte, verdict del owner, certificación de workspace, evidencia | **PRESENT** | `preserved/agent3-social-onboarding-20261025/` — 45 archivos: `AGENT3_REPORT.md`, `OWNER_VERDICT.md`, `WORKSPACE_CERTIFICATION.md`, `ROUTE_DELTA.md`, `evidence/` (5), 2 handoffs a Agent 1 y Agent 2 |
| **Chat batch 02** | Delta preservado con patch, tar y hash | **PRESENT** | `preserved/chat-batch-02-20261025/` — `chat-batch-02.patch`, `.tar.gz`, `SHA256SUMS.txt`, `receipt.json` |
| **Agent 3** — código implementado de la bienvenida | Los 39 archivos aplicados | **DUPLICATED** | Vive en `v2-integration/approved/src` (**ignorado por Git**) y sólo queda descrito en `ROUTE_DELTA.md`. No hay tar del código aplicado |
| **Agent 1** — código aplicado (perfil/foto) | Implementación en el frontend | **ONLY_TEMP** (en el sentido de §3) | Los drafts y el SDK están preservados; los archivos aplicados a `approved/src` **sólo existen ahí** |
| **Agent 2** — logs de `ENGINE_VALIDATION` | Evidencia de ejecución de motor | **PRESENT en disco / MISSING para Git** | Los `.log` existen, pero `*.log` los excluye: los `SHA256SUMS.txt` no se podrían verificar desde un clon |

**Conclusión:** **no falta ninguna entrega de agente.** Lo que falta es que esas entregas estén *fuera de un solo disco* y que el **código resultante** (que vive en `approved/`) esté protegido. La disciplina documental de los agentes es mejor que la protección del producto.

---

# 8 · `MISSED_BY_AGENT1`

**`V2_SAFE_RECOVERY_POINT_PREP_R1.md` no existe en disco.** Declaración formal: **`AGENT1_PLAN_NOT_YET_AVAILABLE`**.

La auditoría se hace igual, y esto es lo que el plan de Agent 1 **tiene** que cubrir para no dejar fuera nada de lo anterior:

| # | Debe cubrir | Si falta |
|---|---|---|
| 1 | `v2-integration/approved/` completo, **incluido `node_modules` o excluido a propósito y documentado** | Plan inválido: protege lo accesorio y no el producto |
| 2 | `v2-integration/capabilities.json` y `environment-manifest.json` | Se pierde la fuente de verdad del fail-closed |
| 3 | `v2-integration/reference/magic-approved.zip` | Se pierde la autoridad visual |
| 4 | `v2-integration/preserved/` **con sus `.log`**, o con los `SHA256SUMS.txt` regenerados | Manifiestos que verifican en falso |
| 5 | Los **603 artefactos de la raíz** | Se pierde la memoria de decisiones |
| 6 | Las **ramas locales no publicadas** (`main` +2, `integrar-cambios` +3) y `stash@{0}` | Se pierde historia que ningún remoto tiene |
| 7 | Los 3 cambios sin commitear del worktree `chactivo-clean-build-4634076a` | Se pierde `scripts/verify-no-secrets.mjs` |
| 8 | `certified-dist-4634076a` | Se pierde el artefacto exacto desplegado |
| 9 | `CHACTIVO_RESCATE_20261007_223005` y `CHATACTIVO_CHAT2_AUDIT_2026-10-19` | Se pierde evidencia de reskin y auditoría Magic→real que no está en el repo |
| 10 | El arnés CDP de la raíz del padre | Se pierde la capacidad de reproducir la evidencia visual |
| 11 | Los archivos con `.backup` único (§3.1) | Se pierde el código legacy que ninguna otra copia tiene |
| 12 | Los seis `.env*` y la clave de servicio **en almacén cifrado, no en Git** | O se pierden o se filtran: las dos salidas son malas |

**Discrepancia que conviene registrar por adelantado:** si el plan de Agent 1 se apoya en «ya está en Git», es falso para `v2-integration` (§1, §2). Si se apoya en «ya está en disco», es falso para todo lo de §3–§6. Ninguna de las dos frases es una protección.

---

# 9 · `TOP_10_DATA_LOSS_RISKS`

| # | Riesgo | Probabilidad | Impacto | Severidad |
|---|---|---|---|---|
| 1 | **Pérdida de `v2-integration/approved/`** (disco, `git clean -fdx`, reinstalación) | Media | Catastrófico: se pierde el producto V2 | **CRÍTICA** |
| 2 | **Un clon del repo en otra máquina se considera «el respaldo»** y no lo es: trae 886 archivos y **cero** de V2 | Alta | Falsa sensación de seguridad hasta el día del incidente | **CRÍTICA** |
| 3 | **`git clean -fdx`** borra 1.272 archivos sin versionar, incluidos `preserved/`, `capabilities.json`, `magic-approved.zip` y 603 artefactos | Media | Catastrófico y silencioso: Git dirá que todo está limpio | **CRÍTICA** |
| 4 | **Pérdida de las ramas locales no publicadas** (`main` +2 divergentes, `integrar-cambios` +3) | Media | Se pierde historia que ningún remoto tiene; `main` es una línea entera distinta | **ALTA** |
| 5 | **La regla `approved/*` sobrevive al plan de respaldo** porque nadie la mira: el respaldo se hace «con Git» | Alta | Idéntico al riesgo 1, pero con causa identificable y evitable | **ALTA** |
| 6 | **Pérdida de `magic-approved.zip`**: no está en Git, no está en `preserved/`, no tiene copia | Media | Se pierde la autoridad visual del owner; el diseño deja de tener referencia | **ALTA** |
| 7 | **Pérdida del directorio `.claude/projects/`** (768 M, 159 transcripciones, 40 memorias) al cambiar de máquina o limpiar | Alta | Decisiones de producto que no están en ningún documento versionado | **ALTA** |
| 8 | **Pérdida de `certified-dist-4634076a`** | Media | Sin el artefacto exacto, «qué se desplegó» pasa a ser una declaración en lugar de un hecho | **ALTA** |
| 9 | **Código legacy cuya única copia es un `*.backup` ignorado** (`botCoordinator.js`, `multiProviderAIConversation.js`, `presenceService.js`, `LobbyPage.jsx`) | Alta | Se pierde la referencia de lo que V1 hacía; afecta a `D-07` y a la arqueología de V1 | **MEDIA-ALTA** |
| 10 | **Fuga de secretos al intentar respaldarlos en Git** | Media | Convierte un problema de disponibilidad en uno de seguridad, permanente e irreversible | **ALTA** |

**Riesgo transversal que no entra en el top 10 porque no es un evento:** el proyecto tiene **cuatro definiciones distintas de «está guardado»** — versionado (886), sin versionar (1.272), ignorado (195) y fuera del repo (varios GB) — y ninguna de ellas, por separado, significa «protegido». El único criterio válido es: **existe una copia íntegra, en otro medio, verificada por hash, y se sabe restaurar.**

---

# 10 · `ZERO_DATA_LOSS_RECOMMENDATION`

**No se ejecutó ninguna de estas recomendaciones.** Van ordenadas por lo que evita más pérdida con menos esfuerzo.

## 10.1 Antes de cualquier otra cosa (bloqueantes)

| # | Acción | Por qué primero |
|---|---|---|
| 1 | **Respaldar `v2-integration/approved/` como árbol de archivos** (tar/zip con hash), fuera del disco y fuera de Git | Es el único punto del inventario donde la pérdida es total e irreversible |
| 2 | **Respaldar `capabilities.json`, `environment-manifest.json` y `reference/magic-approved.zip` juntos**, en el mismo paquete que (1) | Son el contrato y la autoridad visual: sin ellos el frontend no significa nada |
| 3 | **Publicar las ramas locales** (`main`, `integrar-cambios`, `security/clean-build-4634076a`) o, si publicar no está autorizado, **exportarlas como bundle**: `git bundle create respaldo.bundle --all` | 5 commits existen sólo aquí. Un bundle no toca el remoto |
| 4 | **Incluir el `stash@{0}` y los 3 cambios del worktree** en ese bundle o en un parche aparte | Son 4 archivos pequeños con contenido único |
| 5 | **Respaldar los seis `.env*` y `qa-gay-page-firebase-adminsdk.json` en un almacén cifrado**, nunca en Git ni en un `.zip` sin cifrar | §6. Son a la vez lo más necesario y lo más peligroso de respaldar mal |

## 10.2 Corregir el defecto de raíz

| # | Acción | Nota |
|---|---|---|
| 6 | **Revisar `v2-integration/.gitignore:7` (`approved/*`)** | Es la causa del riesgo 1. La tarea prohíbe modificar `.gitignore`; por eso esto es una recomendación, no un cambio. Mientras no se decida, **la regla sigue ahí** |
| 7 | **Decidir si `approved/` debe versionarse** (probablemente sí, con `node_modules/`, `.output/`, `.tanstack/`, `.wrangler/` excluidos por las reglas que ya existen en `approved/.gitignore`) | Versionar el código no es versionar el build: las exclusiones internas ya están bien puestas |
| 8 | **Añadir `v2-integration/` (cuando menos `preserved/`, `capabilities.json`, `environment-manifest.json`, `reference/`) al control de versiones** | Hoy: 0 archivos versionados bajo `v2-integration` |
| 9 | **Revisar los patrones por nombre**: `*RESUMEN*.md`, `*MIGRACION*.md`, `*.backup`, `*.log` | Los dos primeros vaciaron una carpeta de documentación. El tercero esconde el único código vivo de cuatro servicios. El cuarto invalida manifiestos de integridad |

## 10.3 Cerrar los huecos de fuera del repo

| # | Acción |
|---|---|
| 10 | Respaldar **`certified-dist-4634076a`**, **`CHACTIVO_RESCATE_20261007_223005`** y **`CHATACTIVO_CHAT2_AUDIT_2026-10-19`** con el mismo criterio que (1): contenido único, sin otra copia |
| 11 | Conservar el **arnés CDP** (`cdp-*.mjs`, `prod-verify.mjs`, `qa-*.mjs`, `jwt-roles.mjs`, `base-lock-4634076a.json`): sin él no se reproduce ninguna evidencia visual |
| 12 | Respaldar el **directorio de memoria y transcripciones** (`.claude/projects/…-gay-chat`): 159 sesiones y 40 memorias que contienen decisiones no escritas en otro sitio |
| 13 | **No respaldar** los perfiles de Chrome (833 M) ni `node_modules` (regenerables): incluirlos solo infla el respaldo y hace que falle por tamaño |

## 10.4 Verificación — la parte que casi siempre se omite

| # | Acción |
|---|---|
| 14 | **Restaurar en un directorio vacío y verificar con hash.** Un respaldo no verificado es una hipótesis. Especialmente: los `SHA256SUMS.txt` de `preserved/` **hoy verificarían en falso** si el respaldo se hace desde un clon, por los `*.log` ignorados |
| 15 | **Probar el escenario G** (§Anexo): clonar en otra ruta y comprobar explícitamente que **`v2-integration/approved` no aparece**. Si aparece, alguien cambió `.gitignore` sin saberlo; si no aparece, la conclusión queda demostrada |

## 10.5 Lo que el respaldo **no** debe hacer

- No meter secretos en Git, «temporalmente» ni en un commit que luego se borre: el histórico los conserva.
- No usar `git add -A` como estrategia de respaldo: **no rescata `approved/`** (está ignorado) y sí arrastra 1.272 archivos de golpe, incluyendo cualquier `.env` que en el futuro no esté excluido.
- No considerar `dist/` ni un clon reciente como copia del producto: son artefactos derivados y conjuntos de archivos versionados, respectivamente.
- No borrar `_bak/`, `.backup`, `_auditoria_opin_firebase_supabase/` ni `CHACTIVO_RESCATE_*` «porque parecen viejos»: son precisamente las rutas con contenido único (§3.2, §4).

---

# Anexo · Escenarios de pérdida (A–H)

Escalera de ocho escenarios, del más visible al más silencioso. **A** y **H** son los enunciados en el encargo; **B–G** son los intermedios que los separan, elegidos para cubrir cada mecanismo real de pérdida que existe en este repositorio.

| # | Escenario | `WHAT_IS_LOST` | `RECOVERABLE` | `SEVERITY` |
|---|---|---|---|---|
| **A** | Se borra el árbol de trabajo (el repo entero en disco) | 886 versionados + 1.272 sin versionar + 195 ignorados. **Se pierde el frontend V2 completo**, `capabilities.json`, `magic-approved.zip`, `preserved/`, 603 artefactos y las ramas locales no publicadas | **NO** (los 886 versionados, sólo si el remoto los tiene: hoy le faltan 5 commits) | **CATASTRÓFICA** |
| **B** | Se borra sólo `.git` | Todo el historial y las 8 ramas; el árbol de archivos sobrevive | **NO** | **CATASTRÓFICA** |
| **C** | Falla el disco | Todo lo de §1, §3, §4, §5, §6 | **NO** | **CATASTRÓFICA** |
| **D** | `git clean -fdx` | 1.272 archivos sin versionar **y** los 195 ignorados: `approved/`, `preserved/`, `capabilities.json`, `magic-approved.zip`, 603 artefactos, `_bak`, evidencias | **NO**. `git status` quedará limpio: la pérdida es silenciosa | **CATASTRÓFICA** |
| **E** | `git reset --hard` / `git checkout -- .` | Los cambios locales sin commitear: 25 archivos modificados de la raíz, los 3 del worktree limpio | **NO** | **ALTA** |
| **F** | Se borra una rama local (`main`, `integrar-cambios`, `security/clean-build-…`) | Los 5 commits que ningún remoto tiene; en el caso de `main`, una línea divergente de **978 archivos** | **NO** (salvo que exista `reflog` y no expire: 90 días por defecto, y se pierde antes si se hace `gc`) | **ALTA** |
| **G** | Se clona el repo en otra máquina y se da por respaldado | **Todo `v2-integration` (0 archivos), los 603 artefactos, `preserved/`, `capabilities.json`, `magic-approved.zip`**. Y los 5 commits no publicados | **NO** — y lo grave es que el clon **parece** completo: build, `src/`, `package.json` | **CRÍTICA (por engañosa)** |
| **H** | Una exclusión mal puesta en `.gitignore` | Hoy: `approved/*` (producto entero), `*.backup` (4 archivos con copia única), `*RESUMEN*.md` (una carpeta de documentación), `*.log` (evidencia inventariada). Una regla nueva con un patrón amplio puede repetir el daño sin que nadie lo note | **NO**, y **no deja rastro**: el archivo simplemente deja de aparecer en `git status` | **ALTA** |

**Nota sobre D y H:** son los dos escenarios en que el sistema *miente*. En D, Git informa un árbol limpio. En H, Git informa que no hay nada nuevo. En ambos el trabajo está perdido y la herramienta dice que todo está en orden. Por eso la auditoría insiste en un criterio que no dependa de Git: **copia íntegra, en otro medio, verificada por hash, restauración probada.**

---

# Veredicto

`V2_INDEPENDENT_DATA_LOSS_BLIND_SPOT_AUDIT_READY`

**Hallazgo principal:** `v2-integration/approved/` —el frontend canónico de V2, 240 archivos de código más su evidencia y sus manifiestos de integridad— **no está versionado (0 archivos bajo `v2-integration`), está excluido por una regla explícita (`v2-integration/.gitignore:7`, `approved/*`) y no tiene ninguna copia en ningún otro lugar del sistema**. Un clon del repositorio reproduce el build, los tests y el `package.json`… sin el producto.

**Hallazgos secundarios de peso:** 603 artefactos de decisión en la raíz sin versionar; `capabilities.json` y `magic-approved.zip` sin copia; 5 commits que ningún remoto tiene, dos de ellos en una línea `main` divergente de 978 archivos; cuatro servicios legacy cuya única copia es un `*.backup` ignorado; y un criterio de «respaldo» que en §Anexo-G produce un clon que parece completo y no lo está.

**Estado de Agent 1:** `AGENT1_PLAN_NOT_YET_AVAILABLE` — `V2_SAFE_RECOVERY_POINT_PREP_R1.md` no existe. §8 enumera los doce puntos que su plan debe cubrir para no heredar estos huecos.

**No se ejecutó ninguna recomendación.** No se copió, movió ni borró ningún archivo; no se modificó `.gitignore`; no se tocó Git, Supabase, Vercel ni Producción.
