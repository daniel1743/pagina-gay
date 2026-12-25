# Agent 3 · Preservación de la Bienvenida activa (P0) y handoff

**Checkpoint:** `CHACTIVO_V2_AGENT3_SOCIAL_ONBOARDING_FINAL_PRESERVATION`
**Rol:** `AGENT_3_CHAT_SOCIAL_ACTIVATION` · **Fecha:** 2026-10-25
**Veredicto del owner:** `APPROVED_CONTINUE` · `P0_SOCIAL_ONBOARDING_WELCOME`
`toast_fix: ACCEPTED` · `further_visual_changes: FORBIDDEN`
**Estado final:** `AGENT3_SOCIAL_ONBOARDING_APPROVED_AND_PRESERVED`

---

## 1. Destino y contenido preservado

**Destino:** `v2-integration/preserved/agent3-social-onboarding-20261025/`
**Origen:** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\chactivo-v2-agent3-social-onboarding-20261025`
**Creado (UTC):** `2026-10-25T16:36:18.177Z` · **Revisión:** 2

| Métrica | Valor |
|---|---|
| Archivos preservados (payload) | **41** |
| Archivos totales en disco (payload + 4 metadatos) | **45** |
| Copiados de un origen (byte a byte) | **39** (37 del workspace + 2 informes de la raíz canónica) |
| Redactados dentro del paquete | **2** (`README.md`, `ROUTE_DELTA.md`) |
| **PRODUCTION_INTENDED** | **7** (`production` 6 + `route-delta` 1) |
| **REVIEW_ONLY** | **16** |
| TEST_ONLY | 4 |
| DOCUMENTATION | 9 (`docs` 5 + `reports` 2 + `package-docs` 2) |
| EVIDENCE | 5 |

**Metadatos del paquete:** `SHA256SUMS.txt`, `manifest.json`, `SOURCE_MAP.json`, `receipt.json`.

### 1.1 Identidades (no se mezclan)

| Identidad | Valor |
|---|---|
| **`PACKAGE_MANIFEST_SHA256`** (= SHA-256 de `SHA256SUMS.txt`) | `75eda3728fe9f79dfa4c5f719b0a80c124c7996b2ad3636e2d3fd3d325e90a5d` |
| `SHA256SUMS.txt` (SHA-256 del archivo) | `75eda3728fe9f79dfa4c5f719b0a80c124c7996b2ad3636e2d3fd3d325e90a5d` |
| `manifest.json` (SHA-256 del archivo) | `8392ce5a1bdecb83eab4ac58b14e25a598f2cb0c07501b33eee7838e6c94635f` |
| `SOURCE_MAP.json` (SHA-256 del archivo) | `00cd4389212a09a42f03ad52e8b9d1462c82ba379b84fd52386cfbf79dfedc00` |
| `receipt.json` (SHA-256 del archivo) | `7c0995bed3b31c5c372a11f3ac94d533eca2f4652bc22bd0ee3e4950a1705db0` |
| **`SOURCE_351_MANIFEST_SHA256`** (canónico, distinto) | `dc610821194b09e1754f921f27794e03ced6ffb1a4438e85e360b88ac0154b23` |

Definición del hash del paquete: SHA-256 sobre la concatenación de
`<sha256-del-archivo>  <ruta-relativa>\n` ordenada por ruta (41 líneas).
**No** es el manifiesto canónico: son identidades distintas y no se sustituyen.

### 1.2 Verificación byte a byte

| Comprobación | Resultado |
|---|---|
| Archivos comparados contra su origen (`Buffer`/SHA-256) | **39/39 idénticos** |
| Fallos | **0** (`receipt.verification.failures = []`) |
| `SHA256SUMS.txt` recalculado archivo por archivo | **41/41 OK** |
| `manifest.json` vs contenido real | **41/41** huellas y tamaños coinciden |
| `SOURCE_MAP.json` | 41 entradas, 0 rutas sin origen, 0 rutas fuera del paquete |
| `byteForByteVerified` | **`true`** |

### 1.3 Contenido por categoría

| Categoría | N.º | Contenido |
|---|---|---|
| `production` | 6 | `src/v2/social/{model,eligibility,events,activation}.ts(x)`, `src/components/v2/social/{SocialWelcomeLayer,WelcomeCards}.tsx` |
| `route-delta` | 1 | `src/routes/_app/chat/salas/$threadId.tsx` (montaje social **+** layout de Batch 02; delta mínimo en `ROUTE_DELTA.md`) |
| `review-only` | 16 | `src/review/**` (13), `scripts/review-harness-plugin.ts`, `scripts/agent3-ephemeral-confirmation-check.mjs`, `vite.config.ts` — **DEV_REVIEW_ONLY** |
| `test-only` | 4 | `social-welcome-model.test.ts`, `social-welcome-ui.test.tsx`, `social-review-fixtures.test.ts`, `render-settled.tsx` |
| `docs` | 5 | handoff Agent 1, handoff Agent 2, `AGENT3_REPORT.md`, `WORKSPACE_CERTIFICATION.md`, `OWNER_VERDICT.md` |
| `evidence` | 5 | `vitest-full.log`, `typecheck.log`, `cdp-audit.json`, `cdp-console-overflow.log`, `ephemeral-confirmation-check.json` |
| `reports` | 2 | corrección del toast efímero y reconciliación del manifiesto canónico |
| `package-docs` | 2 | `README.md`, `ROUTE_DELTA.md` |

**Separación explícita:** sólo los 7 archivos `PRODUCTION_INTENDED` son código de
producto; los 16 `REVIEW_ONLY` son harness y fixtures (`DEV_REVIEW_ONLY`) y **nunca**
deben llegar a producción; los 4 `TEST_ONLY` no se despliegan.

### 1.4 Dependencia Chat Batch 02

| Referencia | Valor |
|---|---|
| Paquete | `v2-integration/preserved/chat-batch-02-20261025/` (4 archivos) |
| `SHA256SUMS.txt` | `8c27317f120b797e1cda330d4888cb411b0525187c85427b7a6993ba002b09f2` |
| `receipt.json` | `7d08af0216ab3809314ede9091c92b5727cf24928bd6cff1a9ee5f7227d4d4ff` |

La ruta de sala preservada arrastra el layout de Batch 02; el delta social propio
son **2 líneas** (`import` + `<SocialWelcomeLayer …/>`). Registrado en
`manifest.json` → `dependencies.chatBatch02`, en `receipt.json` y en `ROUTE_DELTA.md`.

---

## 2. Handoff exacto a Agent 2 (backend)

**Archivo:** `v2-integration/preserved/agent3-social-onboarding-20261025/docs/agent3/AGENT3_AGENT2_BACKEND_REQUIREMENTS.md`
(revisión 2, `DOCUMENT_ONLY`; SHA-256 en `manifest.json`)

Cubre, uno por uno, los doce requisitos exigidos por el checkpoint:

| # | Requisito exigido | Sección del documento |
|---|---|---|
| 1 | Señal de entrada elegible del recién llegado | §1 |
| 2 | Selección de candidatos saludadores | §2 |
| 3 | Exclusión de pares bloqueados | §3 |
| 4 | Ciclo de vida de la oportunidad | §4 |
| 5 | Acción real de saludo (explícita) | §5 |
| 6 | Agregación de saludos | §6 |
| 7 | Acuse del recién llegado y respuesta rápida | §7 |
| 8 | Evento de primera interacción social | §8 |
| 9 | Deduplicación y cooldown / rate limiting | §9 |
| 10 | Idempotencia | §10 |
| 11 | Autorización | §11 |
| 12 | Semántica de fallo del backend | §12 |

**Reglas duras registradas en §0 (no negociables):** `presence_state` **no** es
participación · los pares bloqueados no pueden saludarse · el recién llegado debe ser
elegible · el saludador debe ser elegible · ningún actor humano sintético · ningún
saludo falso · ningún estado de participación autoritativo en cliente · un error del
backend **nunca** se convierte en éxito.

## 3. Handoff exacto a Agent 1 (elegibilidad)

**Archivo:** `v2-integration/preserved/agent3-social-onboarding-20261025/docs/agent3/AGENT3_AGENT1_ELIGIBILITY_DEPENDENCY.md`
(revisión 2, `DOCUMENT_ONLY`; SHA-256 en `manifest.json`)

**Estados consumidos (lista cerrada):** `authenticated`, `onboarding_incomplete`,
`eligible`, `restricted`.

**Regla literal:** Agent 3 **consume** la elegibilidad de Agent 1 y **nunca duplica
`is_eligible` ni persiste su propia interpretación de autorización**. `restricted`
sólo puede llegar inyectado; sin estado publicado (`pending`/`unknown`) la capa
social no se renderiza.

## 4. Integridad del sistema

| Comprobación | Resultado |
|---|---|
| `SOURCE_351_MANIFEST_SHA256` recalculado (`sort -k2`) | `dc610821194b09e1754f921f27794e03ced6ffb1a4438e85e360b88ac0154b23` — **coincide** |
| Archivos fuente del canónico | **351** (excluye `node_modules/`, `.output/`, `.wrangler/`) |
| Archivos totales del árbol | **38321** |
| mtime más reciente del código fuente | `2026-10-22T19:45:35.908Z` — **0 archivos modificados hoy** |
| **Canónico** | **Intacto**; nada integrado dentro de `approved/` |
| **Agent 1** (`v2-integration/preserved/agent1-auth-profile-photo-20261025/`) | **No tocado por Agent 3** (0 escrituras). Su paquete muestra actividad de su propio pipeline (`2026-10-25T13:28:48Z`), ajena a este gate; SQL sigue `DESIGN_ONLY_NOT_EXECUTED` |
| **Agent 2** (`chactivo-v2-agent2-contracts-20261025`) | **No tocado por Agent 3** (0 escrituras). Verificado que **no** contiene `src/v2/social` ni `src/components/v2/social`; su actividad es de su propio pipeline |
| Capacidades / contratos | Sin cambios (`capabilities.json` = `2.0.0-design.2`) |
| Backend / SQL / RPC / Supabase | Nada implementado, nada ejecutado, nada mutado |
| Commit / push / deploy | **Ninguno** |

## 5. Garantías registradas en `receipt.json`

`sqlExecuted`, `supabaseTouched`, `rpcExecuted`, `capabilityActivated`,
`backendImplemented`, `canonicalV2Modified`, `canonicalIntegrated`, `agent1Modified`,
`agent2Modified`, `productionTouched`, `committed`, `pushed`, `deployed`,
`furtherToastChanges`, `furtherVisualChanges` → **todos `false`**.
`fixturesMarkedReviewOnly: true` y `byteForByteVerified: true`.

## 6. Cómo verificar el paquete

```bash
cd v2-integration/preserved/agent3-social-onboarding-20261025
sha256sum -c SHA256SUMS.txt          # 41/41 OK
node -e "console.log(require('./manifest.json').PACKAGE_MANIFEST_SHA256)"
# 75eda3728fe9f79dfa4c5f719b0a80c124c7996b2ad3636e2d3fd3d325e90a5d
node -e "console.log(require('./receipt.json').verification.byteForByteVerified)"   # true
```

`SOURCE_MAP.json` contiene el mapeo exacto origen → destino de los 41 archivos, con
`category` y `classification` (`PRODUCTION_INTENDED` / `REVIEW_ONLY` / …).

**Evidencia funcional preservada:** `vitest-full.log` (22 archivos · **242 pruebas**
OK), `typecheck.log` (`EXIT:0`), `ephemeral-confirmation-check.json`
(`"ok": true`: aviso inmediato, `aria-live="polite"`, retirada automática, 0 px
residuales, saludo todavía registrado, 0 errores de consola).

---

**Parada.** No se integra en el canónico, no se implementa backend, no se ejecuta
SQL y no hay commit/push/deploy. La función `P0_SOCIAL_ONBOARDING_WELCOME` queda
**aprobada, preservada y documentada**; encenderla exige un gate posterior con
backend certificado por Agent 2.

