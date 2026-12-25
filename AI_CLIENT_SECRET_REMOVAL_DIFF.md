# CHACTIVO V2 — Diferencias aplicadas y hotfix preparado (no desplegado)

Todo valor de credencial aparece como `<REDACTED sha256=…>`. Ningún secreto se imprime en este documento.

## 1. Aplicado — `.env` (no versionado, usado para builds de cliente)

```diff
@@ línea 61 @@
-VITE_OPENAI_API_KEY=<REDACTED sha256=86157308…d70a2392>
+# [REMOVED 2026-10-22 AI-CREDENTIAL-CONTAINMENT] VITE_OPENAI_API_KEY deleted; value was publicly exposed. Rotated server-side only (never VITE_).

@@ línea 62 @@
-VITE_DEEPSEEK_API_KEY=<REDACTED sha256=4e6094ff…3bd1ba841>
+# [REMOVED 2026-10-22 AI-CREDENTIAL-CONTAINMENT] VITE_DEEPSEEK_API_KEY deleted; value was publicly exposed. Rotated server-side only (never VITE_).

@@ línea 63 @@
-VITE_QWEN_API_KEY=<REDACTED sha256=cc5e7b6d…09f8605a>
+# [REMOVED 2026-10-22 AI-CREDENTIAL-CONTAINMENT] VITE_QWEN_API_KEY deleted; value was publicly exposed. Rotated server-side only (never VITE_).
```

- Sustitución **en la misma línea** para conservar numeración y vecinos; `lines_total_before == lines_total_after`.
- Verificación posterior: `.env` → 0 patrones `sk-*`; `.env.local`, `.env.qa.local`, `functions/.env` → 0 patrones `sk-*` (no modificados).
- Preservados sin cambios: `VITE_FIREBASE_*`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ENABLE_SUPABASE`, y las variables de servidor (service role) que **no** forman parte de este incidente.

## 2. Aplicado — Vercel (producción)

| Variable | Antes | Después |
| --- | --- | --- |
| `VITE_OPENAI_API_KEY` | Production, Preview, Development | **eliminada** |
| `VITE_DEEPSEEK_API_KEY` | Development, Preview, Production | **eliminada** |
| `VITE_QWEN_API_KEY` | no existía | no existía |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ENABLE_SUPABASE`, `VITE_FIREBASE_*` | presentes | **preservadas** |

Comprobación: `vercel env ls` ya no lista ninguna variable `VITE_*` de proveedor IA. No se creó ninguna variable de reemplazo.

## 3. Aplicado — guarda de build/CI

Nuevo `scripts/verify-no-secrets.mjs` (completo en el repositorio): recorre `dist`, `public`, `src`, `v2-integration/approved/src` y el entorno del proceso; falla con código 1 si encuentra:

- `sk-(proj|svcacct|admin)-…`, `sk-[A-Za-z0-9]{32,}`, `sk-[a-f0-9]{32}`, `sk-ant-…`;
- cualquier asignación `VITE_*OPENAI*|DEEPSEEK*|QWEN*|DASHSCOPE* =`;
- cualquier variable de entorno `VITE_*` de proveedor definida en tiempo de build.

Nunca imprime el valor: solo ruta, línea y prefijo SHA-256.

```diff
# package.json (aplicado)
-    "build": "vite build",
-    "postbuild": "node scripts/generate-static-seo-pages.mjs",
+    "build": "node scripts/verify-no-secrets.mjs && vite build",
+    "postbuild": "node scripts/generate-static-seo-pages.mjs && node scripts/verify-no-secrets.mjs",
+    "security:scan-secrets": "node scripts/verify-no-secrets.mjs",
```

Resultado actual: `[secret-guard] PASS` con exit 0.

## 4. NO aplicado — hotfix mínimo de producción (bloqueado por identidad)

> Bloqueado por `BLOCKED_DEPLOYMENT_SOURCE_IDENTITY`. Se documenta el delta exacto para cuando exista una fuente desplegable probada. **No se ha modificado ningún fichero de producción.**

### 4.1 `src/services/openAIBotService.js` (rama legacy)

```diff
-import OpenAI from 'openai';
-const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY;
-const client = new OpenAI({ apiKey: OPENAI_API_KEY, dangerouslyAllowBrowser: true });
-...
-  headers: { Authorization: `Bearer ${OPENAI_API_KEY}` }
+// Eliminado en contención AI: sin credenciales ni llamadas a proveedor desde el navegador.
+export const isOpenAIAvailable = false;
+export async function requestOpenAI() { throw new Error('AI_CLIENT_PATH_REMOVED'); }
```

### 4.2 `src/services/moderationAIService.js` (rama legacy)

```diff
-const DEEPSEEK_API_KEY = import.meta.env.VITE_DEEPSEEK_API_KEY;
-const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY;
-const QWEN_API_KEY = import.meta.env.VITE_QWEN_API_KEY;
-...
-async function callProvider(url, key, model, messages) { ... Authorization: `Bearer ${key}` ... }
-const a = await callProvider('https://api.deepseek.com/v1/chat/completions', DEEPSEEK_API_KEY, 'deepseek-chat', e)
-     || await callProvider('https://api.openai.com/v1/chat/completions', OPENAI_API_KEY, 'gpt-4o-mini', e)
-     || await callProvider('https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', QWEN_API_KEY, 'qwen2.5-7b-instruct', e);
+// Señales ambiguas: sin red y sin credenciales. Se delega al criterio local seguro.
+const aiResult = null;
```

### 4.3 Mismos cambios en el resto de módulos con ruta cliente

`src/services/multiProviderAIConversation.js`, `src/services/chativoAssistantService.js`, `src/services/nicoBot.js`, `src/services/moderationService.js`, `src/services/companionAIService.js`: retirar constantes `VITE_*` de proveedor, helper `Authorization: Bearer` y URLs de proveedor; conservar el resto del comportamiento (respuestas de reserva locales).

### 4.4 Criterio de aceptación del hotfix

- `grep -R "api.openai.com\|api.deepseek.com\|dashscope\|Authorization.*Bearer" src/ dist/` → 0;
- guarda `verify-no-secrets` → PASS;
- diff acotado exclusivamente a los seis módulos IA + `package.json` de guardas;
- sin cambios en UI, rutas, contratos, Supabase ni V2 canónico.
