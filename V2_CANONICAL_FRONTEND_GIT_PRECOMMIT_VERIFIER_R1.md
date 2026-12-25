# V2 · VERIFICADOR INDEPENDIENTE DE PRECOMMIT — R1

**Gate:** `V2_CANONICAL_FRONTEND_GIT_PRECOMMIT_INDEPENDENT_VERIFIER_R1`
**Rol:** Agente 4 Verde — Auditor independiente / Repo Governance / Security
**Modo:** `READ_ONLY / PRECOMMIT VERIFICATION ONLY`
**Fecha:** 2026-10-29 · `20:30–21:45 local` (`23:30–00:40 UTC`)

> `NO git add` · `NO git commit` · `NO modificar .gitignore` · `NO mover archivos` · `NO borrar archivos` · `NO deploy` · `NO Production` · `NO SQL`.
>
> **Nada del plan de versionado se ha ejecutado.** `git ls-files v2-integration` sigue en **0**.

**Entregables**

| Fichero | Qué es |
|---|---|
| `V2_CANONICAL_FRONTEND_GIT_PRECOMMIT_VERIFIER_R1.md` | este documento |
| `V2_PRECOMMIT_VERIFIER/verify-precommit.mjs` | verificador, Node ESM, cero dependencias, sólo lectura |
| `V2_PRECOMMIT_VERIFIER/expected.json` | cifras **congeladas** y reglas declaradas |
| `V2_PRECOMMIT_VERIFIER/README.md` | uso, códigos de salida, significado de cada check |

Viven **fuera** del conjunto candidato (raíz del repo, no bajo `v2-integration/`), para que no puedan entrar por accidente en el commit que verifican.

---

## A · FREEZE EXPECTATIONS

### A.1 · Cifras registradas como EXPECTED (no recalculadas)

| Campo | Valor congelado | Origen |
|---|---:|---|
| `EXPECTED_SAFE_FILES` | **360** | `V2_CANONICAL_FRONTEND_GIT_VERSIONING_PLAN_R1` §D / OUTPUT |
| `EXPECTED_APPROVED_SOURCE_FILES` | **352** | ídem, desglose por directorio |
| `EXPECTED_LOOSE_CONTRACT_FILES` | **8** | ídem |
| `EXPECTED_APPROVED_BYTES` | 2 307 849 | ídem |
| `src` | 298 | ídem |
| `public` | 10 | ídem |
| `scripts` | 3 | ídem |
| `docs` | 4 | ídem |
| `delivery` (sin `delivery/evidence/`) | 16 | ídem |
| raíz de `approved/` (sin `.dev-server*`) | 21 | ídem |
| Tolerancia | **CERO** | «cualquier desviación = el árbol cambió» |

### A.2 · Exclusiones esperadas, y quién las garantiza

| Excluido | Cómo se impide |
|---|---|
| `preserved/` | regla `C2` (fail closed) **y** línea `preserved/` del delta §E.2 |
| `reference/` | regla `C2` **y** línea `reference/` del delta |
| `incoming/` | regla `C2` **y** `incoming/*` existente |
| `.env`, `.env.local` | regla `C2` **y** reglas 3–4 existentes de `v2-integration/.gitignore` |
| `node_modules/` | regla `C2` **y** regla 1 existente + regla 10 de `approved/.gitignore` |
| `.output/`, `dist/`, `.tanstack/`, `.nitro/`, `.wrangler/`, `.vinxi/`, `coverage/`, `.lovable/`, `.nuxt/` | regla `C2` **y** reglas 11–20 de `approved/.gitignore` |
| 305 PNG de evidencia | regla `C2` (`EVIDENCE_IMAGE`, con excepción explícita para `approved/public/`) |
| logs de servidor de desarrollo | regla `C2` (`PHP0_LOG`, cubre `.log` **y** `.log.err` — este último no lo casa `*.log`) |
| artefactos generados y basura de SO/editor | regla `C2` (`GENERATED`, `OS_JUNK`) |

### A.3 · Medición de hoy: el EXPECTED está desfasado en +3

```
$ node V2_PRECOMMIT_VERIFIER/verify-precommit.mjs --predict
C1_COUNT_EXACT   FAIL   total 363 ≠ 360 (Δ 3) · approved 355 ≠ 352 (Δ 3) · src 301 ≠ 298 (Δ 3)
```

| | Congelado | Medido `2026-10-30T00:34:15Z` | Δ |
|---|---:|---:|---:|
| total | 360 | **363** | **+3** |
| approved | 352 | **355** | **+3** |
| sueltos | 8 | 8 | 0 |
| `src` | 298 | **301** | **+3** |
| bytes de `approved` | 2 307 849 | **2 362 501** | +54 652 |
| `public` / `scripts` / `docs` / `delivery` / raíz | 10 / 3 / 4 / 16 / 21 | 10 / 3 / 4 / 16 / 21 | 0 |

**El verificador no se ha autoajustado.** Ésa es la respuesta correcta: falla y pide un re-freeze explícito.

**26 archivos** tienen `mtime` posterior al freeze (`2026-10-29T20:51:00Z`). Los últimos, a `2026-10-30T00:28:48Z`, pertenecen a una tanda nueva del asistente que se estaba escribiendo **mientras se ejecutaba este gate**:

```
00:25:10  src/proposals/assistantContract.ts
00:25:40  src/proposals/assistantKb.ts
00:25:44  src/server/assistant/productTruth.ts
00:25:51  src/test/fixtures/assistant-eval-corpus.ts
00:25:56  src/test/assistant-g3-kb.test.ts
00:26:03  src/test/assistant-conformance.test.ts
00:26:03  src/test/assistant-endpoint-fuzz.test.ts
00:28:48  src/test/assistant-kb-v2-patch.test.ts
```

La lista completa sale con `--predict --refreeze` (campo `files_after_freeze`).

> **No puedo decir cuáles son los 3 archivos nuevos.** Nada bajo `v2-integration/` está versionado, así que no existe ningún objeto contra el que diferenciar: sólo hay fechas de modificación. Ésa es, literalmente, la consecuencia de `P0-03` — y el argumento más fuerte a favor del primer commit, porque hasta que exista no hay forma de saber qué cambió.

### A.4 · Re-freeze: cómo se hace y qué no hace el verificador

`--refreeze` **sólo imprime** las cifras medidas. No reescribe `expected.json`. El re-freeze es un acto humano: se editan a mano las 6 cifras de `expected.json`, se anota el `measured_at`, y a partir de ahí el verificador vuelve a ser estricto. Un verificador que se recalcula solo no verifica nada.

---

## B · SECRET SCAN VERIFIER

### B.1 · Clases que busca

| Clase | Patrón / regla | ¿Bloquea? |
|---|---|---|
| `JWT_MATERIAL` | literal `eyJhbGciOi…` cuyo payload decodifica a **≥ 2 claims de identidad** (`iss`, `exp`, `role`, `aud`, `ref`) | **SÍ** |
| `SERVICE_ROLE_JWT` | JWT material + `"role": "service_role"` | **SÍ** |
| `SERVICE_ROLE_ASSIGNED` | `SUPABASE_SERVICE_ROLE_KEY` con valor real (no `REPLACE`, `YOUR_`, `<…>`, `${…}`) | **SÍ** |
| `PRIVATE_KEY` | `-----BEGIN … PRIVATE KEY-----` | **SÍ** |
| `API_KEY_LITERAL` | `sk-…`, `AIza…`, `ghp_…`, `xox[baprs]-…`, `sb_secret_…` con longitud de clave | **SÍ** |
| `OAUTH_TOKEN_VALUE` | `access_token` / `refresh_token` con valor ≥ 40 caracteres | **SÍ** |
| `ENV_FILE` | cualquier `.env*` salvo `.env.example` | **SÍ** (regla `C2`) |
| `JWT_SHAPED_FIXTURE` | JWT sintético de test (payload mínimo) | **NO** — se lista aparte |

**Salida por hallazgo: `path` + `secret_class` + `FOUND`/`NOT_FOUND`. Nunca el contenido.**

### B.2 · Distinguir material de fixture: un falso positivo que corregí en este mismo gate

Mi primera pasada marcó **`src/test/assistant-server-truth-guards.test.ts`** como `JWT_MATERIAL`. Falso positivo. El fichero contiene dos tokens **sintéticos** construidos para probar que el endpoint rechaza cargas con forma de JWT:

```
len=41  payload={"sub":…}   sin role/aud/exp/iss
len=49  payload={"sub":…}   sin role/aud/exp/iss
```

Los JWT reales de `preserved/` miden **822–955** caracteres y traen `iss`, `aud`, `role` y `exp`. La regla se corrigió a «material sólo con ≥ 2 claims de identidad»; el verificador ahora los clasifica como fixture y no bloquea el commit.

> Dejarlo como estaba habría bloqueado un commit legítimo por un token de juguete. Lo digo porque es exactamente el tipo de falso positivo que, sin revisión, se convierte en «el verificador no deja commitear» y se acaba desactivando.

### B.3 · Resultado medido sobre los 363 archivos

```
C4_SECRET_SCAN   PASS   NOT_FOUND en 363 archivos (fixtures JWT no materiales: 1)
```

**`SECRETS_FOUND_IN_CANONICAL_TREE = NO`** — confirmado con el clasificador corregido. Cero `.env`, cero claves con forma de literal, cero claves privadas, cero tokens OAuth, y un único literal con forma de JWT que es un fixture de test.

### B.4 · Los 21 JWT de `preserved/` siguen fuera — y hay que vigilarlo

`C5_PRESERVED_JWT_GUARD` comprueba, para los 9 ficheros conocidos, tres condiciones a la vez:

1. **existen en disco** (nada se ha borrado),
2. **no están en el candidate set** (aunque alguien añada `preserved/` al pathspec),
3. **no son añadibles por git** (`git ls-files --others --exclude-standard` = 0).

```
C5_PRESERVED_JWT_GUARD   GAP   en_candidate=0 · añadibles=9/9
```

**Estado partido, y es importante no confundirlo:**

| Capa | Estado |
|---|---|
| Verificador (rechaza cualquier ruta de `preserved/`, siempre) | **READY** — probado, 2 casos de selftest |
| `.gitignore` (impidiendo que `git add` las vea) | **GAP** — `preserved/` no está ignorado; las 9 son añadibles |

El GAP se cierra con **una línea** del delta §E.2 (`preserved/`). El verificador **no** puede cerrarlo: tiene que reportarlo.

Prueba de que la capa del verificador es real — con una lista de `git add --dry-run` fabricada que **intenta** colar un fichero de `preserved/`:

```
C2_FORBIDDEN_PATHS  FAIL  …/.env.local [ENV_FILE] · …/evidence/x/shot.png [EVIDENCE_IMAGE] · preserved/…/FUNCTIONAL_RUN.json [PRESERVED]
C4_SECRET_SCAN      FAIL  preserved/…/FUNCTIONAL_RUN.json [OAUTH_TOKEN_VALUE] · [JWT_MATERIAL]
```

Las tres rutas ilegales se detienen por dos vías independientes.

---

## C · CANDIDATE FILESET VERIFIER

### C.1 · Cómo obtiene el conjunto

Cuatro fuentes, todas de sólo lectura:

| Modo | Comando | Cuándo |
|---|---|---|
| `--predict` | recorrido del sistema de ficheros aplicando las reglas del delta §E.2 | **antes** de aplicar el delta |
| `--phase=pre` (defecto) | `git ls-files --others --exclude-standard -z -- <pathspecs>` | después del delta, antes del commit |
| `--phase=post --rev=<rev>` | `git ls-tree -r -z --name-only <rev> -- <pathspecs>` | después del commit, independiente del working tree |
| `--from-dry-run=<fichero>` | parsea `add 'ruta'` de la salida de `git add --dry-run` | alternativa pedida por el gate |

`--phase=pre` usa **el mismo predicado que `git add`** (untracked + no ignorado). `--phase=post` no mira el disco: lee el árbol commiteado, así que un cambio posterior en el working tree no puede falsear el resultado.

### C.2 · Comprobaciones

| Check | Regla | Estado |
|---|---|---|
| `C1_COUNT_EXACT` | total / approved / sueltos / por dirección, contra EXPECTED, tolerancia CERO | **FAIL** hoy (Δ +3, §A.3) |
| `C2_FORBIDDEN_PATHS` | 9 familias de reglas; cualquier coincidencia = **FAIL CLOSED** | PASS hoy |
| `C3_CANONICAL_COMPLETENESS` | 40 rutas imprescindibles presentes | PASS hoy |
| `C3b_LOOSE_PROJECT_COHERENCE` | si entra `v2-integration/package.json`, entran también `tsconfig.json`, `src/**` y `tests/**` | **FAIL** hoy (§D.3) |
| `C4_SECRET_SCAN` | contenido de los 363 | PASS hoy |

Cualquier ruta inesperada **no** produce una advertencia: produce `exit 1`.

### C.3 · Por qué también hay `--predict`

Sin él, el verificador sólo podría ejecutarse **después** de modificar `.gitignore` — y este gate prohíbe modificarlo. `--predict` aplica las reglas del delta en JavaScript puro sobre el árbol real, así que la misma comprobación se puede hacer hoy, sin tocar git y sin tocar el `.gitignore`, y da el mismo número que dará después (363 hoy, y 366 si se resuelve §D.3).

---

## D · CANONICAL PATH VERIFIER

### D.1 · Qué tiene que estar, porqué

`expected.json → required_paths` (40 rutas). No es una lista de deseos: cada entrada tiene un motivo verificable.

| Grupo | Rutas | Por qué |
|---|---|---|
| Entradas | `src/start.ts`, `src/router.tsx`, `src/server.ts`, `src/routeTree.gen.ts`, `src/routes/__root.tsx`, `src/styles.css` | sin ellas no hay app |
| Contratos | `src/contracts/{capabilities.json,environment-manifest.json,models.ts,ports.ts,runtime.ts}` | son el contrato que el build consume |
| Config de build | `package.json`, `bun.lock`, `vite.config.ts`, `vitest.config.ts`, `tsconfig.json`, `eslint.config.js`, `bunfig.toml`, `components.json` | `bun run build`, `bun run test`, `bun run typecheck` |
| Scripts de build | `scripts/prepare-public-sitemap.mjs`, `scripts/verify-release-indexability.mjs` | `build` los invoca; `verify:release` es el guard de indexabilidad |
| Assets críticos | `public/manifest.webmanifest`, `robots.txt`, `sitemap.xml`, `fonts/inter-latin-var.woff2`, `fonts/inter-latin-ext-var.woff2` | sin las fuentes vuelve a pedir tipografía a un tercero |
| Recibos | `delivery/CONTRACTS.sha256`, `FROZEN_FILES.sha256`, `PENDING_CAPABILITIES.json` | integridad contractual |
| Sueltos | `capabilities.json`, `environment-manifest.json`, `package.json`, `package-lock.json`, `tsconfig.json`, `.env.example`, `.gitignore`, `README.md` | contrato fuente + proyecto suelto |

`routeTree.gen.ts` es un fichero **generado**. Se versiona a propósito (es la convención del router de TanStack) y el verificador **no** lo trata como violación: la regla `GENERATED` se aplica a directorios, no a este fichero.

### D.2 · Resultado

```
C3_CANONICAL_COMPLETENESS   PASS   40 rutas requeridas presentes
```

### D.3 · `C3b` — el commit de 360 NO reconstruye el proyecto suelto

Hallazgo nuevo de este gate, y contradice el plan anterior:

```
v2-integration/package.json
  "scripts": { "test": "tsc -p tsconfig.json && node --test tests/*.test.mjs" }

v2-integration/tsconfig.json
  "include": ["src/**/*.ts", "tests/**/*.ts"]
```

`v2-integration/` **no es una carpeta de documentos**: es un proyecto Node real (`@chactivo/v2-integration-contract`) con su propio `src/` (3 archivos), `tests/` (2) y `package-lock.json`. El mínimo de 360 incluye `package.json`, `tsconfig.json` y el lockfile… **pero deja fuera `src/` y `tests/`**, que son justo lo que ese `tsconfig` compila.

Consecuencia: el árbol commiteado tendría un `package.json` cuyo `npm test` **no puede ejecutarse**. No es un commit parcial de V2: es un commit que contiene un proyecto que no se tipa a sí mismo.

```
C3b_LOOSE_PROJECT_COHERENCE   FAIL   faltan: v2-integration/src/** · v2-integration/tests/**
```

Dos salidas, ninguna ejecutada:

| Opción | Qué entra | Sobre la base congelada (360) | Sobre el árbol de hoy (363) |
|---|---|---:|---:|
| **A (recomendada)** | + `v2-integration/src/` (3) + `tests/` (2) + `seo/route-transition.json` (1) | **366** | **369** |
| **B** | se excluyen también `package.json`, `tsconfig.json` y `package-lock.json` del primer commit | **357** | **360** |

La opción A es la única que deja el contrato fuente versionado junto a su proyecto; la B deja `capabilities.json` colgando sin nada que lo compile. Con A, el primer commit es autosuficiente.

### D.4 · Corrección al plan anterior: `package-lock.json` sí se versiona

En el gate anterior clasifiqué `v2-integration/package-lock.json` como `GENERATED` «derivado». **Error.** Un lockfile no es un artefacto de build: es la entrada de reproducibilidad que `npm ci` necesita, y los 8 sueltos de 360 lo incluían. El reparto correcto es el de `expected.json`, y por eso 360 = 352 + 8 sigue siendo internamente consistente. Lo que estaba mal era la lista de pathspecs de §F paso 4, que sólo tenía 7 sueltos.

---

## E · BUILD REPRODUCIBILITY

> **No ejecutado** (prohibido en este gate). Esto es el protocolo para la fase post-commit.

### E.1 · Checkout limpio sin tocar el working tree

```bash
git worktree add ../v2-baseline-verify <COMMIT>     # no destructivo, no altera integrar-cambios
cd ../v2-baseline-verify/v2-integration/approved
```

`git worktree` es la forma segura: materializa el árbol commiteado en otro directorio, sin `checkout` destructivo y sin `stash`. Al terminar: `git worktree remove ../v2-baseline-verify`.

### E.2 · Secuencia de aceptación

| Paso | Comando | Criterio |
|---|---|---|
| 1 | `bun install --frozen-lockfile` | exit 0; `bun.lock` sin cambios (`git status --porcelain` vacío en `approved/`) |
| 2 | `bun run typecheck` | exit 0 |
| 3 | `bun run test` | **ver §E.3**: el número de referencia está desfasado |
| 4 | `bun run build` | exit 0, produce `.output/` y `public/sitemap.xml` regenerado |
| 5 | `git status --porcelain` tras el build | vacío salvo lo que `approved/.gitignore` excluye |
| 6 | `node V2_PRECOMMIT_VERIFIER/verify-precommit.mjs --phase=post --rev=<COMMIT>` | `PRECOMMIT_VERIFIER_PASS` |
| 7 | `bun run verify:release` | exit 0 con `VITE_PUBLIC_INDEXABLE` en el valor de producción |

El paso 5 es el que detecta el fallo clásico: un build que reescribe un fichero versionado (`sitemap.xml`, `routeTree.gen.ts`). Si eso ocurre, hay que decidir si el generado se versiona o no, **antes** del commit.

### E.3 · La cifra de 770 tests ya no sirve

La medición del gate anterior (`60 archivos · 770 tests · 0 FAIL`) es de las 20:05–20:30. Desde entonces han aparecido, como mínimo, **siete** ficheros de test nuevos:

```
src/test/auth-session-adapter.test.ts
src/test/assistant-server-truth-guards.test.ts
src/test/chat-magic-fidelity-recovery.test.tsx
src/test/assistant-g3-kb.test.ts
src/test/assistant-conformance.test.ts
src/test/assistant-endpoint-fuzz.test.ts
src/test/assistant-kb-v2-patch.test.ts
```

El número real **no se puede certificar sin correr la suite**, y correrla no corresponde a este gate. La aceptación post-commit debe ser *«el número medido en ese momento, con 0 FAIL»*, no «770». Si se quiere un número de referencia, hay que medirlo con el árbol quieto e inmediatamente antes del commit.

### E.4 · Lo que el verificador **no** prueba

`C1–C7` verifican **qué entra en el commit**, no que el resultado funcione. Un árbol completo puede no compilar. Esa separación es deliberada: un verificador de precommit que intentara además ejecutar el build tardaría minutos, dependería de la red (`bun install`) y fallaría por motivos ajenos al conjunto de archivos. Build y tests son el paso siguiente, no este.

---

## F · DRIFT GUARD

### F.1 · Las tres rutas, medidas hoy

| Rol | Valor medido |
|---|---|
| `CANONICAL_SOURCE_PATH` | `v2-integration/approved` |
| `BUILD_SOURCE_PATH` | `v2-integration/approved` (`bun run build` → Nitro/cloudflare) |
| `DEPLOY_SOURCE_PATH` | `vercel.json` → `outputDirectory: "dist"` · `firebase.json` → `hosting.public: "dist"` |
| Configuración de despliegue dentro de `approved/` | **0** (ni `vercel.json`, ni `wrangler.toml`, ni `wrangler.jsonc`, ni `nitro.config.ts`) |

```
C6_DEPLOY_DRIFT   PRESENT   vercel.json→dist · firebase.json→dist · configs de approved=0
```

**`CURRENT_DEPLOY_DRIFT = PRESENT`.** Canónico y build coinciden; **el despliegue no**. El repo despliega V1 desde la raíz. `firebase.json` además exige `dist` con rewrites a `/index.html` — un SPA estático — mientras que `approved` produce un servidor Nitro. No son intercambiables.

### F.2 · La prueba que fallará cuando llegue el gate de despliegue

`verify-precommit.mjs` ya implementa el lado que se puede implementar hoy: leer `vercel.json`, leer `firebase.json`, comprobar si existe configuración de despliegue en `approved/`, y decidir. Hoy da `PRESENT`.

El guard completo, para `V2_DEPLOY_GATE`:

| # | Condición | Veredicto |
|---|---|---|
| 1 | `hash_tree(BUILD_SOURCE_PATH) ≠ hash_tree(CANONICAL_SOURCE_PATH)` | FAIL |
| 2 | `hash_tree(DEPLOY_SOURCE_PATH) ≠ hash_tree(CANONICAL_SOURCE_PATH)` **y** el baseline no declara `deploy_of_v2: false` | FAIL |
| 3 | `DEPLOY_SOURCE_PATH` sin configuración declarada en el repo | FAIL |
| 4 | El baseline declara `deploy_of_v2: false` (hoy sería el caso) | PASS informativo con `DEPLOY_DRIFT=PRESENT` |

La condición 2 es la que evita el fallo que importa: **auditar `approved` y desplegar otra cosa**. La excepción de la condición 4 tiene que estar escrita en el baseline, no inferida — una divergencia silenciosa es indistinguible de un error.

**No se ha modificado ninguna configuración de despliegue.** Cambiar `vercel.json` para apuntar a `approved` es una decisión de despliegue, no de versionado, y pertenece al gate de despliegue.

---

## G · CONTRACT DRIFT

### G.1 · Medición de los 5 hashes

| Archivo (bajo `approved/`) | Fijado en `CONTRACTS.sha256` | Medido | |
|---|---|---|---|
| `src/contracts/capabilities.json` | `677f2ee8…` | **`aead91a5…`** | ❌ |
| `src/contracts/environment-manifest.json` | `207f73e8…` | `207f73e8…` | ✅ |
| `src/contracts/models.ts` | `807b0105…` | `807b0105…` | ✅ |
| `src/contracts/ports.ts` | `393e1e9a…` | `393e1e9a…` | ✅ |
| `src/contracts/runtime.ts` | `9caa97d1…` | `9caa97d1…` | ✅ |

### G.2 · La caracterización precisa: el pin apunta al artefacto equivocado en un solo archivo

Hay dos copias del contrato, y no son iguales:

| | `v2-integration/` (fuente) | `approved/src/contracts/` (consumida) | Pin |
|---|---|---|---|
| `capabilities.json` | `677f2ee8` · **0** `CERTIFIED_AVAILABLE` | `aead91a5` · **2** `CERTIFIED_AVAILABLE` | `677f2ee8` → apunta a la **fuente** |
| `environment-manifest.json` | `b3bcc555` | `207f73e8` | `207f73e8` → apunta a la **consumida** |
| `models.ts` | `e3c4fcca` | `807b0105` | `807b0105` → consumida |
| `ports.ts` | `68289deb` | `393e1e9a` | `393e1e9a` → consumida |
| `runtime.ts` | `d5d27b3e` | `9caa97d1` | `9caa97d1` → consumida |

Cuatro líneas del recibo apuntan a la copia que se compila; **una** — la del manifiesto de capacidades, la que importa — apunta a la copia del repositorio contrato. Ambas copias declaran el mismo `contractVersion` (`2.0.0-design.2`) y los mismos **102** features; difieren exactamente en la certificación: 0 frente a 2.

Es decir: no es que el fichero se haya corrompido, es que **la copia consumida certificó dos operaciones y el recibo nunca se actualizó**. Y esas 2 certificaciones no están respaldadas por ninguna certificación remota (`remoteCertification: false`).

### G.3 · Registro como deuda conocida

```
C7_CONTRACT_DRIFT   KNOWN_BASELINE_DEBT   src/contracts/capabilities.json: aead91a5… ≠ 677f2ee8…
```

La deuda **no bloquea** el primer commit. Bloquearlo sería contraproducente: sin commit no hay referencia inmutable contra la que comparar, y `P0-02` seguiría sin ancla. Congelar el árbol en un commit es lo que convierte «hay un drift» en «hay un drift medido entre dos puntos conocidos».

### G.4 · Lo que el verificador impide etiquetar

El bloque `labels` del JSON, y las dos últimas líneas de la salida humana, son calculadas, no opinadas:

```
CONTRACT_CLEAN    = FORBIDDEN
PRODUCTION_READY  = FORBIDDEN
```

- **`CONTRACT_CLEAN`** se emite `ALLOWED` sólo si los 5 hashes coinciden con el pin. Mientras `capabilities.json` difiera → `FORBIDDEN`.
- **`PRODUCTION_READY`** está **fijo** en `FORBIDDEN`. No depende de ningún cálculo: mientras existan `DEPLOY_DRIFT = PRESENT`, `KNOWN_BASELINE_DEBT`, `C5 = GAP` y 0 operaciones certificadas con evidencia remota, ninguna etiqueta de producción puede emitirse. Si algún día el resto se limpia, se cambia esta constante con su propio gate y su propia evidencia, no por conveniencia.

Ésa es la parte del gate que sobrevive al commit: un commit se puede etiquetar mil cosas; el verificador decide cuáles son verdad.

---

## H · ENTREGABLE

### H.1 · Ficheros

| Fichero | Tamaño | Qué es |
|---|---:|---|
| `V2_CANONICAL_FRONTEND_GIT_PRECOMMIT_VERIFIER_R1.md` | este | el informe |
| `V2_PRECOMMIT_VERIFIER/verify-precommit.mjs` | — | verificador (Node ESM, cero dependencias) |
| `V2_PRECOMMIT_VERIFIER/expected.json` | — | EXPECTED congelado + reglas + guardas |
| `V2_PRECOMMIT_VERIFIER/README.md` | — | uso y semántica |

### H.2 · Prueba de que el verificador funciona

`--selftest`: **23/23 ok**, sin tocar git ni el disco del repo. Cubre las 9 familias de rutas prohibidas, las 2 excepciones legítimas (iconos y `hero.jpg` de `public/`, `.env.example`), la regla de JWT material vs fixture, y la coherencia aritmética del EXPECTED.

Modos ejercitados en este gate:

| Modo | Resultado |
|---|---|
| `--selftest` | 23/23 ok, exit 0 |
| `--predict` | corre, exit 1, FAIL true positive (`C1` +3, `C3b`) |
| `--predict --refreeze` | imprime las cifras medidas y los 26 ficheros posteriores al freeze |
| `--from-dry-run=<fichero>` | parsea y detecta las 3 rutas ilegales de una lista fabricada |
| `--phase=post` | corre contra `HEAD` (0 candidatos) y falla correctamente |

### H.3 · Estado final del repo

```
git ls-files v2-integration      → 0
git status --porcelain           → sólo las 4 rutas nuevas de este gate
V2_PRECOMMIT_VERIFIER/           → fuera del conjunto candidato (raíz, no v2-integration/)
```

**`MUTATIONS_PERFORMED = NO`**: no hay `git add`, ni commit, ni `.gitignore` tocado, ni un archivo movido o borrado.

---

## Lo que este gate cambia del plan anterior

| # | Cambio | Consecuencia |
|---|---|---|
| 1 | **EXPECTED 360 está desfasado: el árbol tiene 363** | re-freeze humano antes del commit; el verificador falla hasta entonces |
| 2 | **`C3b`: 360 no reconstruye el proyecto suelto** | el mínimo debe ser **366** (A) o **357** (B) sobre la base congelada — 369/360 sobre el árbol de hoy; recomiendo A |
| 3 | `package-lock.json` sí se versiona | corrige la clasificación `GENERATED` del gate anterior |
| 4 | El clasificador de JWT necesitaba distinguir material de fixture | falso positivo detectado y corregido dentro de este gate |
| 5 | `preserved/` sigue sin ignorar | `C5 = GAP` hasta aplicar la línea de §E.2 |
| 6 | No se puede diferenciar qué cambió: nada está versionado | argumento directo a favor del primer commit |

---

## REQUIRED OUTPUT

```
EXPECTED_SAFE_FILES              = 360   (congelado; medido hoy 363 → C1 FAIL, Δ +3)
PRESERVED_JWT_EXCLUSION_GUARD    = READY (verificador, probado)
PRESERVED_JWT_EXCLUSION_STATE    = GAP   (preserved/ no ignorado: 9/9 añadibles)
SECRET_SCAN_VERIFIER             = READY (NOT_FOUND en 363 archivos; 1 fixture JWT no material)
DRY_RUN_FILESET_VERIFIER         = READY (4 modos; cualquier ruta inesperada = FAIL CLOSED)
CANONICAL_COMPLETENESS_VERIFIER  = READY (40 rutas presentes; C3b detecta 1 hueco de coherencia)
BUILD_REPRO_VERIFIER             = READY (protocolo §E; no ejecutado)
DEPLOY_DRIFT_GUARD               = READY (C6 implementado; modo completo para el gate de despliegue)
CURRENT_DEPLOY_DRIFT             = PRESENT
CONTRACT_DRIFT                   = KNOWN_OPEN
MUTATIONS_PERFORMED              = NO

VEREDICTO: V2_CANONICAL_FRONTEND_GIT_PRECOMMIT_VERIFIER_READY
STOP.
```
