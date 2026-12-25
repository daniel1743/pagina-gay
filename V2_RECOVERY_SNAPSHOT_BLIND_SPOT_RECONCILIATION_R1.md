# V2 · RECONCILIACIÓN DE PUNTOS CIEGOS CONTRA RECOVERY_COPY_1

**Modo:** `READ_ONLY_COMPARISON / NO_MUTATION`
**Fecha:** 2026-10-28 · HEAD `f2d9d7d1` · rama `integrar-cambios`
**Comparado:** `V2_INDEPENDENT_DATA_LOSS_BLIND_SPOT_AUDIT_R1.md` (Agent 3, mtime `14:38:29Z`) **contra el manifiesto real** de `CHACTIVO_RECOVERY_SNAPSHOT_2026-10-28` (`_SNAPSHOT_MANIFEST_SNAPSHOT.csv`, 3.044 entradas, sellado `14:55:31Z`)

> Universo de comparación: **el manifiesto del snapshot**, no el repo. Ninguna afirmación de "está cubierto" se apoya en que el archivo exista hoy en el árbol de trabajo, que sigue cambiando. **No se copió, movió ni borró nada.** RECOVERY_COPY_1 no se ha tocado.

---

# 0 · Resumen

| | |
|---|---|
| Hallazgos de Agent 3 revisados | **17 grupos** |
| `IN_RECOVERY_COPY_1` | **10 grupos** (todo el bloque de producto y evidencia del repo) |
| `NOT_IN_COPY_AND_UNIQUE` | **8 elementos** → agrupados en 10 gaps |
| `NOT_IN_COPY_BUT_DUPLICATED_ELSEWHERE` | **2 workspaces** de agentes (estados superados) |
| `REGENERABLE / DO_NOT_BACKUP` | **1 zip de `%TEMP%`** + perfiles de navegador |
| `SECRET` | **6 en el repo + 7 en otras ubicaciones** = **13**, ninguno copiado |
| Falsos positivos / afirmaciones desfasadas de Agent 3 | **7** (§3) |
| **TRUE_GAPS** | **10 de archivo + 1 de estado Git = 11** |
| **Tamaño total de gaps de archivo** | **419 archivos / 30.196.359 B (~28,8 MiB)** |
| **Veredicto** | **`RECOVERY_COPY_2_INCREMENTAL_REQUIRED`** |

**Lectura en una línea:** todo lo del repositorio que Agent 3 señaló como crítico **está dentro** de RECOVERY_COPY_1 —incluido `approved/` completo, `magic-approved.zip`, los 26 paquetes de agentes y los `.log` de evidencia— pero la copia **no incluye nada fuera de `…\gay chat`**, y ahí hay 30 MB de material único (build certificado, auditoría Magic→real, arnés CDP, memoria operativa) más **2 commits de Git que no existen en ningún remoto**.

---

# 1 · Método

1. Se cargó `_SNAPSHOT_MANIFEST_SNAPSHOT.csv` (3.044 rutas relativas + bytes + SHA-256) como universo.
2. Cada elemento citado por Agent 3 se buscó por ruta exacta, por prefijo de directorio y por nombre. Los grupos se contaron sobre el manifiesto, no sobre el disco.
3. Para lo que está fuera del repo, se midió el sistema de archivos y se comparó **por hash** contra el manifiesto cuando la ruta podía mapearse (`CHACTIVO_RESCATE`, workspaces de agentes, worktree limpio).
4. Estado de Git leído en local (`branch -vv`, `stash list`, `log --branches --not --remotes`). **No se usó red**: `git ls-remote` no se ejecutó, igual que en la auditoría de Agent 3.
5. Ningún valor de secreto fue leído, impreso ni copiado.

---

# 2 · Verificación por grupo

## 2.1 Dentro del repo — `IN_RECOVERY_COPY_1`

| Grupo de Agent 3 | Medido en el manifiesto | Veredicto |
|---|---|---|
| `v2-integration/approved/**` | **524 archivos / 46.238.916 B** | `IN_RECOVERY_COPY_1` |
| ├ `approved/src/**` (Agent 3: 240) | **240 archivos / 1.131.387 B** — coincide exacto | `IN_RECOVERY_COPY_1` |
| ├ `approved/evidence/**` (6,0 M) | **103 archivos / 6.000.980 B** | `IN_RECOVERY_COPY_1` |
| ├ `approved/delivery/**` | **144 archivos / 38.676.901 B** (incluye `CONTRACTS.sha256`, `FROZEN_FILES.sha256`, `SOURCE_DIFF.json`) | `IN_RECOVERY_COPY_1` |
| └ `approved/.gitignore`, `AGENTS.md`, `roadmap.md`, `README.md`, `package.json`, `bun.lock`, `bunfig.toml`, `components.json`, `.prettierrc` | 9/9 presentes, hash verificado | `IN_RECOVERY_COPY_1` |
| `v2-integration/capabilities.json` | 44.616 B | `IN_RECOVERY_COPY_1` |
| `v2-integration/environment-manifest.json` | 751 B | `IN_RECOVERY_COPY_1` |
| `v2-integration/reference/magic-approved.zip` + `prototype-manifest.json` | 1.991.281 B + 5.596 B | `IN_RECOVERY_COPY_1` |
| Paquetes Agent 1/2/3 (`preserved/`) | **26 paquetes / 503 archivos / 5.029.781 B**, con **15 `*.tar.gz`** y **27 `SHA256SUMS.txt`** | `IN_RECOVERY_COPY_1` |
| Evidence `.log/.err` de `preserved/` | **56 archivos incluidos** a propósito (los `SHA256SUMS.txt` de los paquetes verifican en el snapshot) | `IN_RECOVERY_COPY_1` |
| Artefactos raíz `R2_`/`V2_`/`CHACTIVO_`/`CH01_`/`AI_`/`CHAT2_`/`ASSISTANT_`/`PUBLIC_` | **334 / 67 / 53 / 40 / 26 / 14 / 14 / 13** = 561; raíz completa: **690 archivos, 684 en la copia** | `IN_RECOVERY_COPY_1` |
| `*.backup` de copy única (`botCoordinator.js.backup`, `presenceService.js.backup`, `multiProviderAIConversation.js.backup`, `LobbyPage.jsx.backup`) | 4/4 presentes (16.775 / 20.420 / 194.916 / 106.704 B) | `IN_RECOVERY_COPY_1` |
| `presenceService.js.disabled` | 2.062 B | `IN_RECOVERY_COPY_1` |
| `documentacion_md/08-bots-ia/` (vaciada por `*RESUMEN*.md`) | 2/2 presentes | `IN_RECOVERY_COPY_1` |
| `documentacion_md/07-…/ESTADO_REAL_MIGRACION_SUPABASE_2026-03-29.md` | 10.450 B | `IN_RECOVERY_COPY_1` |
| `_auditoria_opin_firebase_supabase/`, `_bak/`, `R2_*_EVIDENCE/`, `CHACTIVO_*_EVIDENCE/` | 8 / 4 / 95 / 87 archivos | `IN_RECOVERY_COPY_1` |
| `supabase/` (55), `scripts/` (24), `tests/` (55), `v2-integration/{src,tests,seo,push-architecture}` (3/2/1/49) | todos presentes | `IN_RECOVERY_COPY_1` |
| `public/version.json`, `functions/*` (3) | presentes | `IN_RECOVERY_COPY_1` |
| Los 6 secretos del repo | **0 en la copia** — excluidos por nombre, intactos en origen | `SECRET` |

**El hallazgo principal de Agent 3 quedó cubierto.** Su frase «el frontend canónico no está en Git, no está en ninguna copia» era cierta **antes** de `14:52Z`; desde el sello es falsa: `approved/` está íntegro en RECOVERY_COPY_1 con hash por archivo. La causa (la regla `approved/*`) sigue intacta, y eso es una decisión de Git que no se ha tomado.

## 2.2 Fuera del repo — verificado explícitamente, no asumido

| Elemento | Medido | Clasificación |
|---|---|---|
| `certified-dist-4634076a` | 125 archivos / 14.494.980 B | `NOT_IN_COPY_AND_UNIQUE` → **GAP-01** |
| `CHACTIVO_RESCATE_20261007_223005` | 3.014 archivos / 111.287.084 B; por hash: **942 idénticos, 166 versiones distintas, 77 únicos** (+ `.git` 1.818 archivos) | `NOT_IN_COPY_AND_UNIQUE` (parcial) → **GAP-02** |
| `CHATACTIVO_CHAT2_AUDIT_2026-10-19` + `.zip` + 2 `.md` | 21 archivos / 2.011.798 B | `NOT_IN_COPY_AND_UNIQUE` → **GAP-03** |
| `magic-source-inspection` (Desktop) | 105 archivos / 2.404.346 B | `NOT_IN_COPY_AND_UNIQUE` → **GAP-04** |
| Arnés CDP y verificación (raíz del padre) | 12 archivos / 537.440 B | `NOT_IN_COPY_AND_UNIQUE` → **GAP-05** |
| Capturas `clean-/shot-/review-/v2-*.png` + `dom-clean.html`, `preview-check.html` | 27 archivos / 6.768.260 B | `NOT_IN_COPY_AND_UNIQUE` → **GAP-06** |
| `CHACTIVO_MIGRACION_VISUAL_{PLAN_V1,ESTADO_V2,ESTADO_V3}.md`, `AI_CLEAN_BUILD_GATE_4634076a.md`, `HOTFIX-…from-worktree.js` | 5 archivos / 76.259 B | `NOT_IN_COPY_AND_UNIQUE` → **GAP-07** |
| `.claude/projects/…-gay-chat/memory` | 43 archivos / 166.116 B | `NOT_IN_COPY_AND_UNIQUE` → **GAP-08** |
| Historial Git no publicado | 2 commits + 1 stash | `NOT_IN_COPY_AND_UNIQUE` → **GAP-09** |
| Worktree `chactivo-clean-build-4634076a` (3 cambios) | 8.627 B, contenido distinto al de la copia | `NOT_IN_COPY_AND_UNIQUE` → **GAP-10** |
| `V2_RECOVERY_SNAPSHOT_EXECUTION_R1.md` (posterior al sello) | 8.144 B | `NOT_IN_COPY_AND_UNIQUE` → **GAP-11** |
| `chactivo-v2-agent2-contracts-20261025` | 471 archivos no-`node_modules`: 289 idénticos a `approved/`, 61 versiones superadas, 121 ausentes (107 por nombre sí existen en la copia) | `NOT_IN_COPY_BUT_DUPLICATED_ELSEWHERE` (estado de 10-25, superado) |
| `chactivo-v2-agent3-social-onboarding-20261025` | 382 archivos: 288 idénticos, 62 superados, 32 ausentes (22 por nombre en la copia) | `NOT_IN_COPY_BUT_DUPLICATED_ELSEWHERE` (estado de 10-25, superado) |
| `%TEMP%\chactivo-candidate.zip` | 906 entradas / 11.902.976 B — árbol V1 del 2026-10-22 | `REGENERABLE / DO_NOT_BACKUP` |
| Perfiles Chrome (`chrome-*`), `%TEMP%\chactivo-v2-*` (5,9 G) | perfiles y workspaces | `REGENERABLE / DO_NOT_BACKUP` |

---

# 3 · Falsos positivos y afirmaciones desfasadas de Agent 3

Ninguna cambia su tesis, pero siete números o estados no coinciden con lo medido. Se corrigen aquí para que el owner decida con datos, no con la auditoría anterior:

| # | Agent 3 dijo | Medido | Efecto |
|---|---|---|---|
| 1 | `V2_SAFE_RECOVERY_POINT_PREP_R1.md` **no existe** → `AGENT1_PLAN_NOT_YET_AVAILABLE` | **Existe**, 20.927 B, mtime `14:23:51Z`, y está **dentro** de la copia | Su §8 («lo que el plan debe cubrir») quedó parcialmente respondido 15 min antes de que escribiera |
| 2 | `integrar-cambios` con 3 commits «que ningún remoto tiene» | `origin/integrar-cambios` = `f2d9d7d1`: **está publicado**. Sólo **2 commits** (`a7f1c9e0`, `6bedcb3d`) no están en ningún remoto | Reduce el riesgo de historial, no lo elimina |
| 3 | 159 transcripciones / `.claude/projects` 768 M | **11 JSONL / 226.323.968 B** en este proyecto; los 4 proyectos suman ~806 MB | El respaldo de transcripciones es 3× más pequeño de lo que dijo |
| 4 | 603 artefactos raíz | **690 archivos en la raíz, 684 en la copia** | No hay 603 sueltos: están cubiertos |
| 5 | `R2_*` = 435 | **334** en la raíz (todos en la copia) | — |
| 6 | 12 `tar.gz` / 20 `SHA256SUMS.txt` | **15 / 27** en 26 paquetes | La copia es más completa |
| 7 | `git ls-remote` falló por certificado | Se reprodujo la limitación y **no se reintentó** | La afirmación sobre remotos sigue siendo inferida de refs locales; aquí `origin/integrar-cambios` sí existe localmente |

**Nota de método sobre el original:** el informe de Agent 3 tiene mtime `14:38:29Z`, **anterior** al sello (`14:55:31Z`), y por tanto **está dentro de RECOVERY_COPY_1** (34.824 B, hash en el manifiesto). Es la única auditoría del proyecto cuyo documento y evidencia están en el mismo snapshot.

---

# 4 · `.claude` / transcripciones

Medido en `C:\Users\Lenovo\.claude\projects\C--…-gay-chat`:

| Componente | Medida | Clasificación | ¿Respaldo? |
|---|---|---|---|
| `memory/` (incluye `MEMORY.md`, 42 memorias) | 43 archivos / 166.116 B | **memoria única y operativa**; indexa decisiones que no están en ningún `.md` del repo | **SÍ — GAP-08** |
| 11 transcripciones `.jsonl` | 226.323.968 B | **contenido conversacional**; sus decisiones ya están materializadas en `V2_*`/`AI_*`/`R*` (que sí están en la copia) | **NO por defecto** |
| `tool-results/` de las sesiones | 33 archivos (el mayor 7,5 MB) | salidas de herramientas, ya resumidas en informes | **NO** |
| `subagents/*.meta.json` | 12 archivos | metadatos de agentes efímeros | **NO** |
| `auto-mode-classifier-error.txt` | 2 archivos / 460 KB | registro de errores del arnés | **NO** |

**Subconjunto mínimo para continuidad: `memory/` (166 KB).** Con eso se conserva el índice de decisiones y la ruta a cada informe del repo. Las transcripciones son arqueología: 226 MB para recuperar razonamientos ya escritos. Si el owner quiere poder reconstruir la cadena de la recuperación, el único añadido razonable es la transcripción de **esta** sesión (`9650f8f4…`, 54,7 MB) — se propone como opcional, no como gap.

---

# 5 · `%TEMP%`

No se respaldan 5,9 GB. Lo que hay:

- **Un solo archivo comprimido en todo `%TEMP%`:** `chactivo-candidate.zip` (11,9 MB, 906 entradas). Contenido: el árbol **V1** (`documentacion_md` 379, `src` 368, `supabase` 40, `public` 39…) del **2026-10-22**. Es un candidato de limpieza ya superado por el estado actual, que está en la copia. → `REGENERABLE / DO_NOT_BACKUP`.
- El resto son **directorios** (`chactivo-v2-*`, `chactivo-cdp-*`, `chactivo-e2e-*`, ~38.000 archivos cada uno) dominados por `node_modules` y perfiles de Chrome. → `REGENERABLE`.
- **No hay ningún entregable de agente cuyo único hogar sea `%TEMP%`**: los 26 paquetes están en `preserved/` y en la copia.

---

# 6 · `RECOVERY_COPY_1_TRUE_GAPS`

Criterio aplicado a cada fila: importante para Chactivo · **no** está en RECOVERY_COPY_1 · **no** está versionado · **no** tiene otra copia estable verificada · **no** es regenerable.

| ID | PATH | SIZE | WHY_CRITICAL | UNIQUE | RECOMMENDED_INCREMENTAL_BACKUP |
|---|---|---|---|---|---|
| **GAP-01** | `…\certified-dist-4634076a` | 125 f / 14.494.980 B | Es el artefacto **exacto** desplegado en Producción (`4634076a`). Sin él, «qué se desplegó» pasa a ser una declaración | SÍ | Copiar tal cual a `RECOVERY_COPY_2` |
| **GAP-02** | `…\CHACTIVO_RESCATE_20261007_223005` (sin `.git`, sin secretos) | 77 f únicos / 3.720.389 B | Evidencia de reskin 2026-10-07, matrices de paridad Magic (`CHAT_/HOME_/PROFILE_MAGIC_DIFF_MATRIX.md`, `MAGIC_PARITY_CHECKLIST.csv`, `ROUTE_SURFACE_EQUIVALENCE.md`, `WHY_MAGIC_PARITY_IS_NOT_REACHED.md`), `CHACTIVO_CHAT_RUNTIME_EVIDENCE` (15 archivos que la copia no tiene), `CHACTIVO_MAGIC_PORT_EVIDENCE`, `docs/` (33) | SÍ (942 archivos idénticos ya están en la copia; estos 77 no) | Copiar sólo los 77; **excluir** `.git` y los 5 secretos |
| **GAP-03** | `C:\Users\Lenovo\Desktop\CHATACTIVO_CHAT2_AUDIT_2026-10-19` + `.zip` + 2 `.md` | 21 f / 2.011.798 B | Auditoría Magic→real completa: mapas de rutas, contratos de datos, interacción, componentes, macrocontexto | SÍ | Copiar los 4 objetos |
| **GAP-04** | `C:\Users\Lenovo\Desktop\magic-source-inspection` | 105 f / 2.404.346 B | Fuente Vite del prototipo **inspeccionado** (distinto del aprobado que sí está en la copia) | SÍ (parcialmente distinto de `magic-approved.zip`) | Copiar |
| **GAP-05** | Arnés CDP de la raíz del padre: `cdp-check.mjs`, `cdp-click.mjs`, `cdp-private.mjs`, `prod-verify.mjs`, `jwt-roles.mjs`, `dist-identity.mjs`, `qa-inventory-probe.mjs`, `qa-service-inventory.mjs`, `qa-table-probe.mjs`, `qa-temp-env-check.mjs`, `base-lock-4634076a.json`, `manifest-build1.txt` | 12 f / 537.440 B | Sin esto **no se reproduce** ninguna evidencia visual ni el lock de base | SÍ | Copiar |
| **GAP-06** | Capturas de la raíz del padre: 24 `clean-/shot-/review-/v2-*.png` + `dom-clean.html`, `preview-check.html`, `dom_chat_principal.html` | 27 f / 6.768.260 B | Evidencia visual de QA de Producción y del candidato limpio | SÍ | Copiar (opcional: las dos mayores, `v2-*.png` de 0,75–0,84 MB, son duplicados visuales entre sí) |
| **GAP-07** | `CHACTIVO_MIGRACION_VISUAL_{PLAN_V1,ESTADO_V2,ESTADO_V3}.md`, `AI_CLEAN_BUILD_GATE_4634076a.md`, `HOTFIX-EMERGENCY-FIREBASE-LOOPS.from-worktree.js` | 5 f / 76.259 B | Plan y estado de la migración visual; compuerta del build limpio; parche de emergencia que sólo existe aquí | SÍ | Copiar |
| **GAP-08** | `.claude\projects\C--…-gay-chat\memory\` | 43 f / 166.116 B | Memoria operativa: índice de decisiones y enlaces a cada informe | SÍ | Copiar |
| **GAP-09** | Estado Git no publicado: commits `a7f1c9e0`, `6bedcb3d` + `stash@{0}` | 3 objetos, tamaño por medir | Es una **línea de trabajo divergente** (978 archivos) que ningún remoto tiene; no está en ningún archivo del disco | SÍ | `git bundle create … --all` (**no ejecutado**) + `stash show -p > stash.patch` |
| **GAP-10** | Worktree `chactivo-clean-build-4634076a`: `package.json`, `public/version.json`, `scripts/verify-no-secrets.mjs` | 3 f / 8.627 B | Variantes locales distintas a las de la copia (hash distinto en los tres) | SÍ | Copiar los 3 |
| **GAP-11** | `V2_RECOVERY_SNAPSHOT_EXECUTION_R1.md` | 1 f / 8.144 B | Informe de ejecución del propio sello: creado a las `14:56Z`, nueve minutos después del sello | SÍ | Copiar |

## 6.1 Tamaño total

```
GAPS DE ARCHIVO:  419 archivos / 30.196.359 B  (~28,8 MiB)
GAP-09 (Git):     3 objetos — tamaño a medir en la ejecución
OPCIONAL:         CHACTIVO_RESCATE\.git  1.818 f / 84.765.221 B
```

Desglose: GAP-01 14,5 MB · GAP-06 6,8 MB · GAP-02 3,7 MB · GAP-04 2,4 MB · GAP-03 2,0 MB · GAP-05 0,54 MB · GAP-08 0,17 MB · GAP-07 0,08 MB · GAP-10 0,009 MB · GAP-11 0,008 MB.

Para escala: RECOVERY_COPY_1 son 3.044 archivos / 92,97 MB. La copia 2 sería **+419 archivos / +30,2 MB**, un 32 % del tamaño de la primera.

## 6.2 Secretos encontrados fuera del repo (`SECRETS_EXIST_AND_REQUIRE_SECURE_BACKUP`)

Ningún valor leído ni impreso. **No copiar a `RECOVERY_COPY_2` sin cifrado.**

| Ubicación | Archivos |
|---|---|
| Repo `…\gay chat` (ya inventariados) | `.env`, `.env.local`, `.env.qa.local`, `.env.qa-temp.local`, `functions\.env`, `qa-gay-page-firebase-adminsdk.json` |
| `CHACTIVO_RESCATE_20261007_223005` | `.env` (3.035 B), `.env.local`, `.env.qa.local`, `functions\.env`, `qa-gay-page-firebase-adminsdk.json` — **5 más, valores potencialmente distintos** |
| Worktree `chactivo-clean-build-4634076a` | `.env` (1.018 B), `.vercel\.env.production.local` — **2 más** |

Total en disco: **13**. Los `*.env.example` no son secretos y sí son copiables. La revocación de claves sigue pendiente (memoria `chactivo-produccion-clean-build-4634076a`): estos 13 archivos son a la vez material a preservar y credenciales a rotar.

---

# 7 · Plan propuesto `RECOVERY_COPY_2_INCREMENTAL_REQUIRED`

**No ejecutado.** Se entrega para autorización.

1. **Destino nuevo, inmutable e independiente:** `CHACTIVO_RECOVERY_COPY_2_INCREMENTAL_2026-10-28`. No se escribe **nada** dentro de RECOVERY_COPY_1.
2. **Alcance:** los 419 archivos de §6 (10 gaps de archivo) + `GAP-09` como bundle/parche en el mismo paquete.
3. **Exclusiones obligatorias:** los 13 secretos (sólo se registran por nombre), `CHACTIVO_RESCATE\.git` (opcional, decisión del owner), transcripciones, perfiles de Chrome, `node_modules`, `%TEMP%`.
4. **Estructura:** preservar la ruta absoluta de origen como primer nivel (`parent\`, `desktop\`, `claude\`, `git\`), para que nada colisione con el árbol de la copia 1.
5. **Verificación:** mismo criterio que la copia 1 — manifiesto origen/destino con SHA-256, `HASH_MISMATCH = 0`, `MISSING = 0`, `SECRET_FILES_FOUND = 0`, y recuento independiente de archivos.
6. **Sello:** `_SNAPSHOT_SEAL.json` propio + `README.md` que declare que **complementa** (no sustituye) a RECOVERY_COPY_1 y que ninguna de las dos es un working tree.
7. **Orden sugerido:** GAP-09 (bundle Git) primero —es el único que puede perderse sin que ningún archivo cambie—, luego GAP-01 (build certificado), luego el resto.

---

# 8 · Veredicto

`RECOVERY_COPY_2_INCREMENTAL_REQUIRED`

- **Agent 3 tenía razón en el fondo y la copia 1 ya cerró su hallazgo principal:** `approved/` (524 archivos), `capabilities.json`, `environment-manifest.json`, `magic-approved.zip`, los 26 paquetes y los `.log` de evidencia están **dentro** de RECOVERY_COPY_1, con hash verificado.
- **Pero RECOVERY_COPY_1 sólo mira `…\gay chat`.** Fuera de esa raíz quedan **419 archivos / 30,2 MB** de material único —build certificado, auditoría Magic→real, arnés CDP, fuente del prototipo inspeccionado, memoria operativa— y **2 commits de Git** que no existen en ningún remoto.
- **Ninguna cifra de este informe procede del informe de Agent 3**: todas se midieron sobre el manifiesto o sobre el sistema de archivos.

**RECOVERY_COPY_1 sigue sellado e inmutable. No se ha copiado, movido ni borrado nada. No se tocó Git, Supabase, Vercel ni Producción.**
