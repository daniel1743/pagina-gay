# CHACTIVO V2 — Diff del candidato de despliegue limpio

Base: `4634076a`. **Este es el delta completo** del candidato; no hay otros cambios.
Los valores de credencial nunca aparecen. Los hashes permiten verificación independiente.

## 1. Resumen

| Archivo | Tipo | + | − | SHA-256 base | SHA-256 candidato |
| --- | --- | --- | --- | --- | --- |
| `src/services/moderationAIService.js` | modificado | 111 | 14 | `f094978e…c9dc43fe` | `d4459397…467fd5b2` |
| `src/config/supabase.js` | modificado | 17 | 0 | `880bfa78…03038916` | `40c395d5…be5a89a0` |
| `src/pages/ChatPage.jsx` | modificado | 9 | 1 | `35611c07…b49454` | `62a1f399…7afef` |
| `package.json` | modificado | 4 | 3 | `a6abb47b…0944778` | `035af078…c55f2d` |
| `supabase/functions/ai-moderate/core.ts` | nuevo | 12.094 B | — | — | `9ecce9b7…4f8775` |
| `supabase/functions/ai-moderate/index.ts` | nuevo | 3.512 B | — | — | `e4d41c86…fdffc7` |
| `supabase/functions/ai-moderate/rate_limit.sql` | nuevo (DRAFT) | 2.584 B | — | — | `7965d9cf…5fdc0` |
| `supabase/functions/ai-moderate/README.md` | nuevo | 2.735 B | — | — | `5db6b43b…3f9da1` |
| `scripts/verify-no-secrets.mjs` | nuevo | 4.114 B | — | — | `93ef1296…a5eebb` |
| `tests/ai-server-adapter.local.test.js` | nuevo | 9.388 B | — | — | `ef5ad3a2…7ab0a7` |

Hashes completos en `AI_BUILD_SECURITY_GATE_RESULTS.json` (sección `assets`) y en el manifiesto de evidencia.

## 2. `src/services/moderationAIService.js`

```diff
+import { getSupabaseAccessToken, getSupabaseUrl, getSupabaseAnonKey } from '@/config/supabase';
+
+const AI_ENDPOINT_PATH = '/functions/v1/ai-moderate';
+const AI_REQUEST_TIMEOUT_MS = 6000;
+const AI_RETRY_MESSAGE = 'No pudimos revisar tu mensaje en este momento. Inténtalo de nuevo en unos segundos.';
+const REASON_LABELS = { sexual_minor, violence, hate, drugs, external_contact, coercion, harassment, spam, other };
+
+async function requestServerModeration(message, contextType = 'public_chat') {
+  const token = await getSupabaseAccessToken();
+  if (!token) return { status: 'no_session', reasonCode: 'no_session' };
+  ... fetch(`${url}/functions/v1/ai-moderate`, { Authorization: `Bearer ${token}`, apikey: anonKey, ... })
+  // 429 -> rate_limited; otros !ok -> unavailable; cuerpo sin decision -> malformed
+}
@@ evaluateMessage, banda ambigua
-    // 4. Las señales ambiguas no se envían fuera del navegador.
-    return { safe: true, detectedBy: 'local', reviewDeferred: true, ... };
-  } catch (err) {
-    return { safe: true }; // Fail-open siempre
+    const serverResult = await requestServerModeration(message, 'public_chat');
+    if (serverResult.status !== 'ok') return degradedResult(serverResult.reasonCode);
+    if (verdict.decision === 'allow') return { safe: true, detectedBy: 'ai', providerUsed: ... };
+    if (verdict.decision === 'block') return await applyEscalation(... detectedBy: 'ai' ...);
+    return degradedResult(verdict.reason_code || 'review_required', !!verdict.degraded);
+  } catch (err) {
+    // Fail-closed: un error técnico no convierte contenido ambiguo en seguro.
+    return { safe: false, action: 'retry_later', reasonCode: 'internal_error', noStrike: true, ... };
```

Sin cambios: spam local, `analyzeLocalRisk`, `directBlock`, `applyEscalation`, `checkAIMute`, `formatMuteRemaining`, estado en Firestore y logs de moderación.

## 3. `src/config/supabase.js`

```diff
 export const isSupabaseEnabled = () => supabaseEnabledByFlag;
+
+// Acceso acotado para llamadas a Edge Functions propias (ai-moderate).
+export const getSupabaseUrl = () => supabaseConfig.url;
+export const getSupabaseAnonKey = () => supabaseConfig.anonKey;
+export const getSupabaseAccessToken = async () => { /* supabase.auth.getSession() -> access_token ?? null */ };
```

Solo expone URL y anon key (públicas por diseño) y el token del usuario. Ninguna clave privada.

## 4. `src/pages/ChatPage.jsx`

```diff
                 // Mostrar feedback según acción
+                if (modResult.action === 'retry_later') {
+                  toast({ title: "Mensaje no enviado",
+                          description: modResult.reason || 'No pudimos revisar tu mensaje. Inténtalo de nuevo.',
+                          duration: 6000 });
+                } else if (modResult.action === 'warning') {
```

La eliminación del mensaje ya existía para cualquier `safe:false`; no se añadió lógica de strike.

## 5. `package.json`

```diff
-    "build": "vite build",
-    "postbuild": "node scripts/generate-static-seo-pages.mjs",
+    "build": "node scripts/verify-no-secrets.mjs && vite build",
+    "postbuild": "node scripts/generate-static-seo-pages.mjs && node scripts/verify-no-secrets.mjs",
+    "security:scan-secrets": "node scripts/verify-no-secrets.mjs",
```

## 6. Archivos nuevos del servidor

- `core.ts`: validación estricta, limitador, clientes DeepSeek/OpenAI, normalización, orquestación, handler.
- `index.ts`: `Deno.serve`, CORS con allowlist, autenticación Supabase, secretos desde entorno.
- `rate_limit.sql`: limitador estricto **DRAFT no aplicado**.
- `README.md`: contrato, despliegue, límites y prerrequisitos.

## 7. Entorno del candidato

`.env` del candidato contiene **solo** `VITE_*` públicos: Firebase web (7), `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ENABLE_SUPABASE`, flags de backend, `VITE_APP_URL`.
**Ausentes por diseño:** cualquier `VITE_*` de proveedor IA y cualquier `service_role`.

## 8. Verificación de que no hay nada más

- `git diff 4634076a c6cbad65 -- src` → **vacío** (base alineada con `origin/main`).
- El candidato se generó con `git archive 4634076a`, por lo que no arrastra los cambios del directorio de trabajo.
- Se listaron y verificaron por hash todos los archivos añadidos; no hay archivos extra.
