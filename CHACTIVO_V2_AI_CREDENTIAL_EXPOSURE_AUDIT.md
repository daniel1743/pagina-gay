# CHACTIVO V2 — Auditoría de exposición de credenciales IA en el despliegue público

Owner: Daniel. Encargo `CHACTIVO_V2_DEPLOYED_AI_CREDENTIAL_CONTAINMENT_REVIEW`. Fase **SECURITY_P0**, lane **DEPLOYED_SECRET_CONTAINMENT**, modo **READ_ONLY_EXPOSURE_REVIEW_AND_REMEDIATION_DESIGN**. Fecha **22-10-2026, America/Santiago**. Proyecto **uvggszuvxdrdbaaedqyr**. R2_1 permanece cerrado (`R2_1_APPLIED`, `R2_1_POSTSTATE_PASS`, `NOTIFICATIONS_CLIENT_INSERT_LOCKED_DOWN`).

> **Regla de redacción cumplida.** Este informe no contiene ningún valor de credencial. Solo se publican nombre de proveedor, ruta/URL, desplazamiento, longitud y **SHA-256 del valor**. No se llamó a ningún proveedor, no se consultaron saldos, no se ejecutó ninguna petición facturable y no se probó la validez de ninguna clave.

## 1. Veredicto

**AI_CREDENTIAL_EXPOSURE_REVIEW_COMPLETE; AI_CREDENTIAL_PUBLIC_EXPOSURE_CONFIRMED; ROTATION_AND_CLIENT_SECRET_REMOVAL_REQUIRED; READY_FOR_EXPLICIT_AI_CREDENTIAL_CONTAINMENT_AUTHORIZATION.**

Dos credenciales privadas de proveedor IA (OpenAI y DeepSeek) están **hoy descargables sin autenticación** dentro del JavaScript público de `https://chactivo.com`. Ambas coinciden **exactamente por SHA-256** con las variables `VITE_OPENAI_API_KEY` y `VITE_DEEPSEEK_API_KEY` del `.env` local. El código del navegador las usa para llamar a los proveedores directamente; no existe proxy servidor. La validez actual es **UNKNOWN_NOT_TESTED** por diseño, y aun así la rotación es **obligatoria**. Se añaden dos credenciales adyacentes fuera del alcance original: Qwen (literal en el historial de un repositorio público, verificada descargable) y una segunda clave OpenAI en un objeto Git local no alcanzable.

## 2. Método y límites

- Descarga no autenticada del HTML, del entry chunk y de los chunks referenciados; hash SHA-256 de cada respuesta; escaneo en memoria con patrón estructural; el valor se descarta y solo se persiste su hash y un contexto sanitizado (`[REDACTED]`).
- Inspección de `.env*` limitada a nombres, longitudes y hashes de valor.
- Trazado estático en el repositorio, ramas locales/remotas e historia Git (717 commits y 22.180 blobs, alcanzables y colgantes) con comparación por hash.
- Sin ejecución de navegador, sin llamadas a proveedores, sin cambios de entorno, sin despliegue, sin commit, sin mutación en Supabase.
- Límites: la revisión es estática (la minificación puede ocultar rutas indirectas) y la enumeración de bundles antiguos en archivo web falló (HTTP 503). Sí se consultó el proyecto Vercel en **modo lectura** (`vercel env ls`, `vercel inspect`, `vercel list`): se obtuvieron nombres de variables y metadatos del despliegue, nunca valores. La rama exacta de compilación sigue sin poder probarse porque el despliegue no tiene metadatos Git.

## 3. Exposición pública actual (verificada)

| Propiedad | Valor observado |
| --- | --- |
| URL | `https://chactivo.com/assets/index-bc764c90.js` |
| HTTP sin autenticación | **200** |
| Bytes | **1.668.196** |
| SHA-256 del asset | `4504e61582c49df87d7839b5bbda3ecd9cc3c2a0069990dc133e80450fab47be` |
| Cache-Control | `public, max-age=31536000, immutable` |
| X-Vercel-Cache | `HIT` |
| Last-Modified | `Thu, 22 Oct 2026 14:01:26 GMT` |
| Source maps | **no expuestos** (`.map` → 403/404; sin `sourceMappingURL`) |
| `version.json` público | `buildDate 2026-08-28T03:34:50.782Z`, `gitHash unknown` |

| Segundo asset público | Valor observado |
| --- | --- |
| URL | `https://chactivo.com/assets/AdminPage-4fc558c7.js` |
| HTTP sin autenticación | **200** |
| Bytes | **686.905** |
| SHA-256 del asset | `f5ca3350a3fc0d04a749dcd7ea6deca13aa08601cc5a1f0220374f8aa379fb4b` |
| Cache-Control | `public, max-age=31536000, immutable` |
| Ocurrencia | DeepSeek, offset de byte **590.922** |

El asset `index-bc764c90.js` es **byte-idéntico** al observado en el preflight de R2_1 (`4504e615…`), por lo que no cambió entre ambas revisiones.

### 3.1 Despliegue de producción observado

| Propiedad | Valor |
| --- | --- |
| Proyecto Vercel | `pagina-gay.` (`prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk`, team `daniels-projects-29fb139e`) |
| Deployment | `dpl_Bco8wHbMJrLudAuQTf6UVUm8w95Z` |
| URL del deployment | `https://pagina-gay-m4yfu5uz6-daniels-projects-29fb139e.vercel.app` |
| Creado | `2026-08-28T03:34:38.938Z` (`Thu Aug 27 2026 23:34:38 GMT-0400`) |
| Target | `production` |
| Alias | `chactivo.com`, `www.chactivo.com`, `pagina-gay.vercel.app`, `pagina-gay-daniels-projects-29fb139e.vercel.app` |
| Metadatos Git | ausentes; creado por CLI (`jesslol1743-8242`) |
| Despliegues recientes | 3 en total, todos de 56–57 días al momento de la revisión |

El despliegue se creó **después** de los commits de limpieza del 2026-08-27 y, sin embargo, sirve el bundle con la IA cliente anterior a esa limpieza. La limpieza existe en el repositorio, pero **nunca llegó a producción**.

## 4. Hallazgos

Los offsets son **offsets de byte** dentro del asset servido.

| Proveedor | Forma / longitud | SHA-256 del valor | Offset de byte | En despliegue | En código actual | En historial alcanzable | Uso directo navegador | Validez | Rotación |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **OpenAI** | prefijo tipo `sk-proj`, 164 | `8615730898c04a90aa7dfb01ba345636a01c78bb14721fa8e1662c72d70a2392` | 1.377.813 (`index-bc764c90.js`) | **SÍ** | NO | NO | SÍ | `UNKNOWN_NOT_TESTED` | **REQUIRED** |
| **DeepSeek** | `sk-` + 32 hex, 35 | `4e6094ff85dc8f858358164c39354ce7c04d669d9083418b1e4dc5e3bd1ba841` | 1.385.389 (`index-bc764c90.js`) y 590.922 (`AdminPage-4fc558c7.js`) | **SÍ** (2 assets) | NO | NO | SÍ | `UNKNOWN_NOT_TESTED` | **REQUIRED** |
| **Qwen / DashScope** (adyacente, fuera de alcance) | `sk-` + 32 hex, 35 | `cc5e7b6dd588e68ea48634644da5bf82e4b4ceea847c7eafcc40f04f09f8605a` | — | NO (constante vacía en build) | NO | **SÍ** (blob `b3dd9538`, doc de CORS; repo público) | SÍ (código) | `UNKNOWN_NOT_TESTED` | **REQUIRED** |

Duplicados semánticos locales (ficheros **no versionados**): `.env` línea 61 (`VITE_OPENAI_API_KEY`), línea 62 (`VITE_DEEPSEEK_API_KEY`), línea 63 (`VITE_QWEN_API_KEY`). Los tres hashes coinciden con los anteriores.

### 4.1 Hallazgo adicional en objetos Git locales

Barrido completo de los **22.180 blobs** del repositorio (alcanzables y no alcanzables) buscando patrones `sk-` y comparando por SHA-256:

| Hallazgo | Detalle |
| --- | --- |
| Literal tipo OpenAI, 164 caracteres | SHA-256 `7fc743a265fe0c71f0f3edb49fac1c46892ade1c5b0b3b2fef751c25e3a9542b` — **distinto** de la clave OpenAI desplegada |
| Blob | `b786736775ae7066df52e2c46939fb5cf9a8c1cf`, 11.267 bytes |
| Ubicación | `MIGRACION-OPENAI-2025-12-22.md`, en el commit `ce599908` (2025-12-22, «chatgpt habla con usuarios reales») |
| Alcanzabilidad | **Ninguna**: no aparece en ningún ref, ni siquiera en el reflog; es un objeto colgante |
| ¿Público en GitHub? | **No** — `GET /repos/daniel1743/pagina-gay/git/blobs/b786736775…` devuelve **404**; el commit devuelve **422** |
| Clasificación | `LOCAL_DANGLING_OBJECT_NOT_PUBLIC`, validez `UNKNOWN_NOT_TESTED` |

No se pudo demostrar que este valor haya estado alguna vez en un ref publicado, pero tampoco lo contrario: si en el pasado se empujó y luego se reescribió, GitHub podría conservarlo hasta su recolección. Debe incluirse en la revisión de rotación como cuarta credencial candidata (segunda clave OpenAI distinta), sin tratarla como equivalente a la desplegada.

También se confirmó por API pública que el blob de Qwen **sí** es descargable: `GET /repos/daniel1743/pagina-gay/git/blobs/b3dd95383d12…` devuelve **200**. Los cuatro hallazgos de `esbuild.exe` (binario en `node_modules`, versionado) son falsos positivos.

Claves públicas por diseño, sin alarma: Firebase Web API key (`b834d9d3…`, offsets 45.952 y 105.634) y JWT anon de Supabase (`40b39895…`). **No** hay `service_role` en ningún asset público (el JWT del bundle es la clave anon; los `SUPABASE_SERVICE_ROLE_KEY` viven solo en `.env.local`, `.env.qa.local`, `functions/.env`, no versionados).

## 5. Cómo se usan las claves (evidencia sanitizada)

Cadena de moderación en el bundle público, con las claves inyectadas como literales en el momento del build por Vite (`import.meta.env.VITE_*`):

1. `dv("https://api.deepseek.com/v1/chat/completions", <clave DeepSeek>, "deepseek-chat", mensajes)`
2. si falla → `dv("https://api.openai.com/v1/chat/completions", <clave OpenAI>, "gpt-4o-mini", mensajes)`
3. si falla → `dv("https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions", Xg, "qwen2.5-7b-instruct", mensajes)` con `Xg = {} .VITE_QWEN_API_KEY` **vacío** en el build desplegado.

El header `Authorization: Bearer …` se construye **en el navegador** (1 construcción detectada). Recuentos en el bundle `index-bc764c90.js`: `api.openai.com`=1, `api.deepseek.com`=1, `dashscope`=1, `chat/completions`=3, `Authorization`=3, `Bearer`=2, `functions/v1`=0, `supabase.co/functions`=0.

**Segunda ruta, en otro chunk público.** `AdminPage-4fc558c7.js` contiene una copia independiente de la clave DeepSeek (mismo SHA-256, offset de byte 590.922) y su propio cliente de asistente: clave y URL del proveedor como literales de módulo (`YD`), modelo (`XD`) y `fetch` con `Authorization: Bearer ${…}` hacia `api.deepseek.com`. No reutiliza el código del entry: la fuga está duplicada en dos artefactos con caché inmutable de un año, de modo que purgar solo el entry no basta.

Clasificación: **OpenAI = CLIENT_DIRECT_WITH_SECRET; DeepSeek = CLIENT_DIRECT_WITH_SECRET (en 2 assets); Qwen = CLIENT_DIRECT_WITH_SECRET (muerto en el build, credencial en historial); no existe ruta servidor.**

## 6. Trazado del origen

| Hecho | Evidencia |
| --- | --- |
| Código de IA cliente añadido | `0d62d394` (2026-02-15) |
| Limpieza previa de bots/servicios | `a5f70786` (2026-08-27T03:58Z) |
| Eliminación de `chat/completions` y `VITE_*_API_KEY` en `src/services/moderationAIService.js` | `66256f3b` (2026-08-27T07:25Z) |
| HEAD del repo | `4634076a` — **sin** llamadas a proveedores IA |
| `origin/main` | `c6cbad65` — **sin** llamadas a proveedores IA |
| Rama local `main` | `a7f1c9e0` (2026-09-27) — **conserva** IA cliente en 7 ficheros (`moderationAIService.js`, `openAIBotService.js`, `chactivoAssistantService.js`, `companionAIService.js`, `multiProviderAIConversation.js`, `nicoBot.js`, `moderationService.js`) |
| Origen del chunk `AdminPage` | `src/services/chactivoAssistantService.js` en `66256f3b^`: clave (línea 3), URL (4), modelo (5), `fetch` (228), `Authorization: Bearer ${DEEPSEEK_API_KEY}` (232) |
| Marca del build desplegado | `version.json` → `2026-08-28T03:34:50.782Z`, `gitHash unknown` |
| Despliegue que sirve el bundle | `dpl_Bco8wHbMJrLudAuQTf6UVUm8w95Z`, creado `2026-08-28T03:34:38.938Z`, sin metadatos Git (ver §3.1) |
| Variables Vercel (solo nombres) | `VITE_OPENAI_API_KEY` (Production/Preview/Development), `VITE_DEEPSEEK_API_KEY` (Development/Preview/Production), ambas con ~300 días de antigüedad; **no existe** `VITE_QWEN_API_KEY` en Vercel |
| `v2-integration/approved/` (canónico) | **0** referencias a proveedores IA |
| Build local actual (`dist/`) | **sin** literales IA ni `service_role` |

**Conclusión de procedencia:** el artefacto público corresponde a código **anterior a la limpieza** (coincide con la rama local `main`), no con HEAD ni con `origin/main`. La producción está **desactualizada** respecto del árbol limpio ya existente en el repositorio. Además, las variables `VITE_*` privadas siguen **configuradas en Vercel** en los tres entornos, por lo que cualquier build futuro desde una rama con IA cliente volvería a inyectarlas aunque se limpie el código.

## 7. Chequeo del código canónico y actual (obligatorio)

| Superficie | Literales IA privadas | Llamadas directas a proveedor | Resultado |
| --- | --- | --- | --- |
| `v2-integration/approved/` | 0 | 0 | LIMPIO |
| `src/` (HEAD actual) | 0 | 0 | LIMPIO (moderación local, sin red) |
| `public/` | 0 | 0 | LIMPIO |
| `.env.example` versionado | 0 (sin variables IA) | 0 | LIMPIO |
| `dist/` actual (build local) | 0 | 0 | LIMPIO |
| `v2-integration/environment-manifest.json` | política `privilegedKeysAllowedInClient: false` | — | CORRECTO |
| **Bundle público desplegado** | **3 ocurrencias** (2 claves únicas; DeepSeek repetida en 2 assets) | **3 endpoints** | **EXPUESTO** |

Clasificación: **LEGACY_DEPLOYMENT_ONLY** para el código con secretos (el árbol actual ya no lo contiene), y **CURRENT_SOURCE_EXPOSURE = NO**.

## 8. Exposición histórica

- **OpenAI y DeepSeek:** *nunca* se cometieron a un ref publicable (0 coincidencias de hash en los blobs alcanzables desde `--all`). Vivieron solo en `.env` no versionado y se inyectaron en el build.
- **Qwen:** sí está en el historial, en un único blob (`b3dd9538…`) del documento `documentacion_md/04-auth-usuarios/fix-login-cors-errors.md`, alcanzable desde numerosos commits. La copia actual del documento ya no contiene el literal, pero **el historial sí**. Verificado: el blob contiene exactamente un literal `sk-` y su hash es el de Qwen. La API pública de GitHub devuelve **200** para ese blob: es descargable hoy.
- **El repositorio es público.** `https://github.com/daniel1743/pagina-gay` responde `private=false`, `visibility=public`. Por tanto el literal de Qwen en el historial no es solo un registro interno: es descargable por cualquiera que clone el repositorio o consulte sus blobs. La exposición de Qwen es **pública histórica**, y la rotación es obligatoria aunque la clave no llegue a ningún build.
- **Objeto colgante local:** el commit no alcanzable `ce599908` contiene una **segunda** clave con formato OpenAI (`7fc743a2…`, distinta de la desplegada) en `MIGRACION-OPENAI-2025-12-22.md`. Hoy no es pública (404 en la API de GitHub), pero sigue en el almacén local de objetos; se documenta como cuarta credencial candidata a rotación/verificación.
- **Asset público:** con `Cache-Control: immutable` de un año y `X-Vercel-Cache: HIT`, la URL seguirá sirviendo el mismo contenido mientras exista el despliegue. Retirar la clave del código **no** invalida la credencial ni borra copias ya distribuidas.
- La enumeración de bundles antiguos vía archivo web no fue posible (HTTP 503); no se puede afirmar ni negar la existencia de otros artefactos históricos accesibles.

## 9. Riesgo

- Cualquier visitante puede extraer las dos claves desplegadas del bundle (descarga directa, sin cuenta), y la clave DeepSeek aparece en **dos** assets independientes.
- El código filtra además contenido de usuario a proveedores externos (moderación), con implicaciones de privacidad ya detectadas en R2.
- Coste/facturación y abuso quedan a cargo del titular de las claves; la exposición lleva vigente al menos desde el build de **2026-08-28**, es decir **~56 días** a la fecha de esta revisión, sin que exista un mecanismo de revocación automática.
- La clave Qwen, aunque no está en el build, está en un repositorio **público**; su exposición debe tratarse como la de una credencial comprometida.
- Sin prueba de uso indebido: no se consultaron paneles ni métricas del proveedor (no autorizado y además requeriría la clave).
- Riesgo residual si solo se limpia el código: las variables `VITE_*` privadas siguen en Vercel (3 entornos) y el despliegue antiguo sigue sirviendo el bundle inmutable; ambos deben tratarse.

## 10. Estados y siguiente paso

Emitidos: **AI_CREDENTIAL_EXPOSURE_REVIEW_COMPLETE**, **AI_CREDENTIAL_PUBLIC_EXPOSURE_CONFIRMED**, **ROTATION_AND_CLIENT_SECRET_REMOVAL_REQUIRED**, **READY_FOR_EXPLICIT_AI_CREDENTIAL_CONTAINMENT_AUTHORIZATION**.

No se emite `AI_CREDENTIAL_CONTAINED`, `AI_KEYS_ROTATED` ni `PRODUCTION_READY`. **No se avanza a R2_2.**

Entregables relacionados: [`AI_CREDENTIAL_EXPOSURE_MATRIX.json`](AI_CREDENTIAL_EXPOSURE_MATRIX.json), [`AI_CLIENT_SERVER_CALL_GRAPH.json`](AI_CLIENT_SERVER_CALL_GRAPH.json), [`AI_SECRET_REMEDIATION_PLAN.md`](AI_SECRET_REMEDIATION_PLAN.md), [`AI_CREDENTIAL_ROTATION_RUNBOOK.md`](AI_CREDENTIAL_ROTATION_RUNBOOK.md).

Evidencia privada (solo hashes y contexto sanitizado): `C:\Users\Lenovo\AppData\Local\Temp\chactivo-v2-ai-credential-review-20261022\` — `public-exposure.json`, `bundle-analysis.json`, `env-inventory.json`, `scan-repo.json`, `usage-trace.json`, `git-history-scan.json`, `public-landing.redacted.html`, `evidence-manifest.json`, `out/public_full_scan.json` (enumeración de los 72 chunks públicos), `out/workspace_hash_trace.json` (coincidencia exacta por SHA-256 con `.env`), `out/workspace_secret_scan.json` (falsos positivos descartados), `out/git_all_blobs_scan.json` (barrido de todos los blobs).
