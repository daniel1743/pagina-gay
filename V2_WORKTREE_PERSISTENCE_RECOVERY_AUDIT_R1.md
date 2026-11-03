# V2_WORKTREE_PERSISTENCE_RECOVERY_AUDIT_R1

**Modo:** `READ_ONLY_REPO_AUDIT / NO_MUTATION`
**Fecha:** 2026-10-28
**Alcance:** existe físicamente el trabajo reciente de los agentes, y qué parte no tiene punto de recuperación Git.

> No se modificó ningún archivo, no se hizo `add`, `commit`, `stash`, `reset`, `checkout`, `branch`, `push` ni `fetch`. No se tocó Supabase, Vercel ni Production. Todos los comandos ejecutados fueron de lectura.

**Nota de contabilidad:** este informe es el **único** archivo creado por la auditoría. Añade **1 archivo untracked** más al recuento (650 → 651 entradas de `git status`, 1269 → 1270 archivos). No altera código ni producto, así que se creó; queda declarado aquí y en §6.

---

## 1. Ubicación

| Dato | Valor |
| --- | --- |
| Ruta física | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat` |
| Branch actual | `integrar-cambios` |
| HEAD | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` |
| Fecha del commit | 2026-10-25 00:01:11 -0300 (`fix(seo): restore visible hero and legacy-route text`) |
| Remote | `origin` → `https://github.com/daniel1743/pagina-gay.git` (fetch y push) |
| `origin/integrar-cambios` | `f2d9d7d1` — **idéntico a HEAD**: el commit está empujado |
| Relación con `origin/main` | **3 commits por delante** (el branch sigue a `origin/main`, no a su propio remoto) |
| Archivos tracked | 886 |

**Worktrees:**

| Worktree | HEAD | Branch | ¿En remoto? |
| --- | --- | --- | --- |
| `.../gay chat` | `f2d9d7d1` | `integrar-cambios` | Sí (`origin/integrar-cambios`) |
| `C:\Users\Lenovo\Desktop\proyectos desplegados importante\chactivo-clean-build-4634076a` | `4634076a` | `security/clean-build-4634076a` | **No**: no existe `origin/security/clean-build-4634076a` |

El segundo worktree tiene además **2 archivos modificados** (`package.json`, `public/version.json`) y **1 untracked** (`scripts/verify-no-secrets.mjs`) — también sin respaldo.

---

## 2. Git status completo

Comandos: `git status --short`, `--branch`, `git diff --stat`, `git diff --name-status`, `git ls-files --others --exclude-standard`.

### Resumen

| Categoría | Cantidad |
| --- | --- |
| `MODIFIED_TRACKED` | **24** archivos (0 staged, 0 deleted) |
| `NEW_UNTRACKED` | **1269 archivos** en **650 entradas** de `status` (610 directorios colapsados) |
| `IGNORED` | **195 entradas** (`!!`) |
| `OUTSIDE_REPO` | 2 worktrees-directorio en escritorio + ~180 directorios en `%TEMP%` (§4) |
| `CLEAN` | el resto de los 886 tracked, sin diferencias |
| Diff total | **24 archivos, +119 / −119** |

### `MODIFIED_TRACKED` (24)

Todos en el frontend legacy de la raíz (`src/`), no en V2. La naturaleza del cambio es **paleta**: componentes que pintaban `purple` pasan a los azules de marca (`#0D47B8`, `#1560EF`), p. ej. `OpinDiscoveryBanner.jsx` línea 54. No es churn de fin de línea: `git diff --ignore-all-space` da el mismo stat.

```
public/version.json
src/components/PerformanceDashboard.jsx
src/components/admin/ChangeIdentityModal.jsx
src/components/chat/CompanionWidget.jsx
src/components/chat/GuestBanner.jsx
src/components/chat/LoginGate.jsx
src/components/chat/PrivateChatWindow.jsx
src/components/chat/PrivateChatsQuickAccess.jsx
src/components/chat/TarjetaPromoBanner.jsx
src/components/eventos/EventReminderPopup.jsx
src/components/eventos/EventoBanner.jsx
src/components/landing/LandingCaptureToast.jsx
src/components/landing/NotificationPrompt.jsx
src/components/landing/PremiumCTA.jsx
src/components/landing/PremiumLandingHero.jsx
src/components/lobby/RoomCard.jsx
src/components/lobby/RoomPreviewCard.jsx
src/components/notifications/NotificationInterestsMenu.jsx
src/components/opin/OpinDiscoveryBanner.jsx
src/pages/AnonymousForumPage.jsx
src/pages/GamingLandingPage.jsx
src/pages/LandingPage.jsx
src/pages/LobbyPage.new.jsx
src/pages/SpainLandingPage.jsx
```

### `NEW_UNTRACKED` (1269 archivos)

**599 loose en la raíz del repo** — 295 `.md`, 68 `.sql`, 211 `.json`, 25 otros (`_w.cjs`, `_win.err`, `a52_*.sql`, `safe-adapter.mjs`, …).

**670 anidados:**

| Ruta | Archivos |
| --- | --- |
| `v2-integration/` | **527** (de ellos 460 en `preserved/`, 49 en `push-architecture/`) |
| `tests/` | 36 |
| `R2_EVIDENCE/` | 32 |
| `src/` (runtime chat2) | 17 |
| `scripts/` | 17 |
| `R2_PUBLIC_USERS_EVIDENCE/` | 14 |
| `R2_3_F1_EVIDENCE/` | 10 |
| `supabase/` | 6 |
| `_bak/`, `_auditoria_opin_firebase_supabase/`, `documentacion_md/`, `docs/` | 11 |

**Dato que domina la auditoría: `v2-integration/` tiene 0 archivos tracked.** Su `.gitignore` dice literalmente:

```
node_modules/
.build/
.env
.env.local
incoming/*
!incoming/.gitkeep
approved/*
!approved/.gitkeep
```

Es decir: **todo el frontend V2 canónico (`approved/`, 525 archivos y 46 MB sin `node_modules`) está excluido de Git por diseño.** No hay `.git` anidado en `approved/` (ni directorio ni archivo), así que tampoco es un repo independiente: es un directorio del filesystem y nada más desde el punto de vista de Git.

### `IGNORED` (195 entradas)

| Grupo | Ejemplos |
| --- | --- |
| V2 (76) | `v2-integration/approved/*` completo, `.output/`, `.wrangler/`, `.lovable/` |
| Evidencia y logs del repo legacy | `R2_EVIDENCE/`, `R2_PUBLIC_USERS_EVIDENCE/`, `CHACTIVO_*_EVIDENCE/`, `*.log`, `dev*.log` |
| Secretos y configuración | `.env`, `.env.local`, `.env.qa.local`, `qa-gay-page-firebase-adminsdk.json`, `.vercel/`, `.firebase/` |
| Material de diseño | `nuevo estilo magic patterns/` |
| Builds | `dist/`, `node_modules/` |

**Importante y correcto:** los secretos están ignorados. Cualquier estrategia de respaldo debe respetar esa lista — **no** barrer `.env*` ni `qa-gay-page-firebase-adminsdk.json` al añadir archivos.

---

## 3. Artefactos críticos recientes

`RECOVERABLE_FROM_GIT` = «¿existe una copia en el historial que se pueda sacar hoy?». Para untracked e ignorados la respuesta es **NO** aunque el archivo exista en disco.

| `PATH` | `EXISTS` | `GIT_STATE` | `TRACKED` | `RECOVERABLE_FROM_GIT` |
| --- | --- | --- | --- | --- |
| `V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PHASE1_R1.md` | SÍ (13 244 B) | UNTRACKED | No | **No** |
| `V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PHASE2_R1.md` | SÍ (16 893 B) | UNTRACKED | No | **No** |
| `V2_CHAT_MAGIC_FRONTEND_INTEGRATION_PHASE3_R1.md` | SÍ (18 063 B) | UNTRACKED | No | **No** |
| `v2-integration/approved/evidence/chat-phase3/` | SÍ (9 archivos) | IGNORED | No | **No** |
| `V2_SUPPORT_TICKETS_FRONTEND_PHASE1_R1.md` | SÍ (25 240 B) | UNTRACKED | No | **No** |
| `V2_SUPPORT_TICKETS_FRONTEND_CLOSURE_R1.md` | SÍ (14 836 B) | UNTRACKED | No | **No** |
| `v2-integration/approved/evidence/support-phase1/` | SÍ (24 archivos) | IGNORED | No | **No** |
| `v2-integration/approved/evidence/support-closure/` | SÍ (10 archivos) | IGNORED | No | **No** |
| `V2_ADMIN_PANEL_V1_TO_V2_CAPABILITY_AUDIT_R1.md` | SÍ (13 379 B) | UNTRACKED | No | **No** |
| `V2_ADMIN_PANEL_V1_CAPABILITY_INVENTORY_R1.md` | SÍ (20 960 B) | UNTRACKED | No | **No** |
| `V2_ADMIN_PANEL_V2_MODULE_PROPOSAL_R1.md` | SÍ (8 552 B) | UNTRACKED | No | **No** |
| `V2_ADMIN_PANEL_OWNER_DECISION_PACKAGE_R1.md` | SÍ (31 860 B) | UNTRACKED | No | **No** |
| `V2_ADMIN_PANEL_OWNER_DECISIONS_RESOLVED_R1.md` | SÍ (11 095 B) | UNTRACKED | No | **No** |
| `V2_ADMIN_PANEL_P0_REQUIREMENTS_R1.md` | SÍ (22 353 B) | UNTRACKED | No | **No** |
| `V2_PRODUCTION_PROMOTION_MANIFEST_R1.md` | SÍ (15 030 B) | UNTRACKED | No | **No** |
| `V2_NOTIFICATIONS_QA_RECONCILIATION_AFTER_PROD_ACCIDENT_R1.md` | SÍ (25 608 B) | UNTRACKED | No | **No** |
| `V2_NOTIFICATIONS_QA_RECONCILIATION_EXECUTABLE_R1.sql` | SÍ (43 779 B) | UNTRACKED | No | **No** |
| `V2_NOTIFICATIONS_QA_RECONCILIATION_PREFLIGHT_R1.sql` / `.md` | SÍ (25 923 / 15 506 B) | UNTRACKED | No | **No** |
| `V2_NOTIFICATIONS_QA_PREFLIGHT_QUERY_A_R1.sql` | SÍ (23 804 B) | UNTRACKED | No | **No** |
| `V2_NOTIFICATIONS_PRODUCTION_PREFLIGHT_QUERY_B_R1.sql` | SÍ (6 418 B) | UNTRACKED | No | **No** |
| `V2_NOTIFICATIONS_USER_PREFERENCES_QA_SUBSTRATE_R1.sql` / `.md` | SÍ (14 268 / 20 811 B) | UNTRACKED | No | **No** |
| `V2_NOTIFICATIONS_P0_SUBSTRATE_NORMALIZATION_VERIFIER_R6.sql` | SÍ (38 301 B) | UNTRACKED | No | **No** |
| `V2_NOTIFICATIONS_PRODUCTION_USER_PREFERENCES_READONLY_R1.sql` | SÍ (10 016 B) | UNTRACKED | No | **No** |
| `v2-integration/preserved/` (26 bundles, 460 archivos) | SÍ (6 MB) | UNTRACKED | No | **No** |
| `v2-integration/approved/src/proposals/support.ts` | SÍ | IGNORED | No | **No** |
| `v2-integration/approved/src/components/v2/layout/AppShell.tsx` | SÍ | IGNORED | No | **No** |
| `v2-integration/approved/src/routes/_app/soporte/` (3 rutas) | SÍ | IGNORED | No | **No** |
| SQL reciente (192 `.sql` untracked: 68 raíz + 124 anidados) | SÍ | UNTRACKED | No | **No** |
| 24 archivos legacy modificados (§2) | SÍ | MODIFIED | Sí | **Parcial** — sólo la versión de HEAD; los cambios de paleta se pierden |

Ningún artefacto crítico de los últimos días está versionado. **Cero de ellos es recuperable desde Git.**

---

## 4. Temporales

`%TEMP%` (`C:\Users\Lenovo\AppData\Local\Temp`) contiene ~180 entradas `chactivo*`. Tres clases:

| Clase | Ejemplos | Tamaño | ¿Único? |
| --- | --- | --- | --- |
| Perfiles de Chrome para CDP | `chactivo-cdp-*`, `chactivo-cdp-support-closure`, `chactivo-cdp-phase{1,2,3}` | 40–68 MB cada uno | Desechables |
| Copias completas del workspace V2 | `chactivo-v2-chat02-20261025` (473 MB), `chactivo-v2-build-20261025` (434 MB), `chactivo-v2-agent1-20261025`, `chactivo-v2-backup-20261025` (37 MB, incluye `canonical-source-2026-10-25.tar.gz` + `.sha256`) | ~1,4 GB | **Duplican** `approved/`, no son únicos |
| Evidencia y capturas sueltas | `chactivo-evidence/` (285 MB de PNG), `chactivo-v2-vercel-harness-20261025/` (19 MB, scripts `capture-*.mjs`) | ~300 MB | **No están en el repo**: sólo allí |
| Salidas de tareas y logs | `...\claude\...\tasks\*.output`, `chactivo-chat02-dev.log`, `chactivo-status.txt` | KB | Desechables |

**Lo que sólo existe en temporal y podría perderse:** las capturas antiguas de `chactivo-evidence/` y los scripts de captura de `chactivo-v2-vercel-harness-20261025/` (las versiones vigentes de captura sí viven en `approved/evidence/*/capture.mjs`). Todo lo demás son copias o perfiles desechables.

**Advertencia clave:** `%TEMP%` **no es un punto de recuperación**. Windows y los limpiadores lo vacían sin aviso. Que existan copias de 434–473 MB en Temp da una falsa sensación de respaldo.

Fuera del repo, además, hay tres directorios de escritorio sin `.git`:

| Directorio | Tamaño | `.git` | Contenido |
| --- | --- | --- | --- |
| `chactivo-v2-agent2-contracts-20261025/` | 468 MB | No | Copia del workspace con la variante de contratos de Agent 2 |
| `chactivo-v2-agent3-social-onboarding-20261025/` | 474 MB | No | Copia con la variante de Agent 3 |
| `certified-dist-4634076a/` | 15 MB | No | Dist certificado de `4634076a` |

Son snapshots por variante, no copias idénticas: si se pierden, se pierde esa variante concreta (el contenido base está en `approved/`, también sin Git).

---

## 5. Punto de recuperación

| Pregunta | Respuesta |
| --- | --- |
| Último commit | `f2d9d7d1` — 2026-10-25 00:01 -0300 |
| ¿Está en remoto? | **Sí** (`origin/integrar-cambios` = HEAD) |
| Distancia HEAD ↔ working tree | 0 commits, **3 días** de trabajo sin commitear: 24 modificados + 1269 untracked + 195 ignorados |
| ¿Existe un commit con las fases recientes? | **No.** Chat FASE 1/2/3, soporte FASE 1 + cierre, auditoría Admin, manifest de Production, reconciliación/preflight de notificaciones y 192 SQL: nada está en ningún commit |
| ¿Qué se perdería si el working tree desapareciera hoy? | **Prácticamente todo el trabajo reciente**: los 1269 untracked (295 informes `.md`, 192 `.sql`, `v2-integration/` completo con `approved/` y `preserved/`, runtime chat2, `tests/`, `scripts/`, migraciones) y los 24 cambios de paleta del legacy. Recuperable: sólo el árbol de `f2d9d7d1`. |

Composición del riesgo, en una línea: **el repo versiona 886 archivos; el trabajo de los últimos tres días son 1293 archivos que Git no conoce.**

### `SAFE_RECOVERY_POINT_RECOMMENDATION`

Propuesta, **no ejecutada**. Tres fases independientes, de menor a mayor riesgo:

**Fase A — corpus documental y SQL (riesgo bajo, ~5 min).**
Crear una rama nueva (p. ej. `audit/corpus-2026-10-28`) y commitear **por rutas explícitas**, nunca `git add -A`:
`V2_*.md`, `V2_*.sql`, `CHACTIVO_*.md`, `ASSISTANT_*.md`, `AI_*.md/.json`, `R2_*.md/.json/.sql`, `CH01_*.md/.sql/.json`, `tests/`, `scripts/`, `supabase/`, `v2-integration/preserved/`.
Excluir explícitamente: `.env*`, `qa-gay-page-firebase-adminsdk.json`, `_win*.err`, los `.json` que contengan volcados con datos reales (`a52_freeze_snapshot.json`, `pre_prod.json`, `R2_FINDINGS_MATRIX_FRESH_PSQL.json` — revisar antes).

**Fase B — `approved/` (riesgo medio, decisión del owner).**
`approved/` está ignorado a propósito y `v2-integration/.gitignore` lo declara. Dos opciones:
1. *(recomendada)* `git init` **dentro** de `approved/` con su propio `.gitignore` (`node_modules/`, `.output/`, `.wrangler/`, `.env*`, `.dev-server-*`) y empujar a un **repositorio privado** aparte. Aísla 525 archivos / 46 MB del repo de Lovable y no toca su historial.
2. Cambiar `v2-integration/.gitignore` para trackear el fuente de `approved/` ignorando sólo dependencias y build. Infla el repo principal y mezcla el frontend V2 con el legacy en el mismo historial que sincroniza con Lovable — no recomendado sin decisión explícita.

**Fase C — ramas locales sin remoto (riesgo bajo).**
`security/clean-build-4634076a` (worktree `chactivo-clean-build-4634076a`) no existe en `origin`. Empujar la rama, y decidir qué hacer con sus 2 modificados + 1 untracked.

Ninguna de las tres se ejecutó. **No hago commit ni push sin autorización explícita del owner.**

---

## 6. Cosas que NO deben perderse

1. `v2-integration/approved/` completo — 525 archivos, 46 MB: el frontend V2 canónico (31 rutas, shell, chat, soporte, propuestas, `src/contracts/`, harness `__review`, AGENTS.md).
2. `v2-integration/approved/evidence/` — 103 archivos: `chat-phase1/2/3`, `support-phase1`, `support-closure`, `gate5`, `gate7`, `gate8`, `gate9`, `gate10`.
3. `v2-integration/preserved/` — 26 bundles, 460 archivos: deltas de Agent 1/2/3 con patch, tar y SHA-256.
4. Los 295 informes `.md` de la raíz (chat, soporte, admin, notificaciones, asistente, credenciales, migración V1→V2, R2/R2.5).
5. Los 192 `.sql` (68 en raíz + 124 anidados): reconciliación y preflight de notificaciones, sustrato `user_preferences`, verifier R5/R6, migraciones `supabase/migrations/2026*`, ejecutables/rollbacks de R2.x.
6. `src/adapters/chat2/`, `src/bridges/chat2/`, `src/contracts/chat2/`, `src/controllers/chat2/`, `src/integration/chat2/`, `src/viewmodels/chat2/` — 17 archivos del runtime chat2 real, untracked.
7. `tests/` (36) y `scripts/` (17): arneses A5/CH01, certificación chat2, manifest y delta de reconciliación.
8. Los 24 archivos legacy con la migración de paleta (`purple` → azul de marca) — cambios reales, no churn.
9. `V2_WORKTREE_PERSISTENCE_RECOVERY_AUDIT_R1.md` (este informe) — también queda untracked al nacer; se contabiliza en §0.

**Lo que NO debe respaldarse por error:** `.env`, `.env.local`, `.env.qa.local`, `qa-gay-page-firebase-adminsdk.json`, `.vercel/`, `.firebase/`. El `.gitignore` ya los excluye; cualquier script de respaldo debe respetarlo.

---

## 7. Límites de esta auditoría

1. **Sólo lectura.** No se verificó que los archivos sean válidos, completos ni coherentes entre sí; se comprobó existencia, tamaño y estado Git.
2. **No hay verificación remota completa.** No se ejecutó `fetch`. `origin/integrar-cambios` se leyó de las refs locales; podría estar desactualizada respecto de GitHub.
3. **No se auditó el contenido de los 211 `.json` de raíz** más allá del nombre: algunos pueden contener volcados con datos de usuarios y merecen revisión antes de versionarse.
4. **No se abrió Supabase, Vercel ni Production.** Ninguna afirmación de este informe dice nada sobre el estado remoto de esos sistemas.
5. **Las copias en `%TEMP%` y en los directorios de escritorio se contaron y clasificaron por tamaño y estructura**, no archivo por archivo: no se puede afirmar al 100 % que no haya un archivo único dentro de una copia de 470 MB.

---

**`V2_WORKTREE_PERSISTENCE_RECOVERY_AUDIT_READY`**
