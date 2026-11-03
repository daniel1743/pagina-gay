# CHACTIVO V2 — Plan de remediación de secretos IA en cliente

Owner: Daniel. Derivado de `CHACTIVO_V2_DEPLOYED_AI_CREDENTIAL_CONTAINMENT_REVIEW`. **Este documento es un plan: no se aplicó ningún cambio, no se desplegó nada y no se rotó ninguna clave.** Requiere autorización explícita separada.

## 1. Arquitectura objetivo

```
Navegador  ──(texto acotado + JWT de usuario)──▶  Chactivo servidor/Edge
                                                    ├─ valida usuario y límites
                                                    ├─ llama al proveedor con secreto servidor
                                                    └─ devuelve { safe, reason, action } saneado
Proveedor  ◀──(Authorization: Bearer <secreto servidor>)──  Servidor
```

- Claves privadas de proveedor: **nunca** en el navegador, **nunca** con prefijo `VITE_`, **nunca** en `dist/`.
- El navegador no construye `Authorization` de proveedor ni conoce URLs de proveedor.
- Un solo punto de salida de red por proveedor, con allowlist de modelo, timeout, tamaño máximo y registro sin contenido sensible.

## 2. Patch de código requerido (mínimo y exacto)

### 2.1 Eliminar el uso cliente de credenciales

| Acción | Ficheros (rama local `main`, que coincide con el artefacto desplegado) |
| --- | --- |
| Eliminar el módulo de IA cliente | `src/services/openAIBotService.js` (borrar) |
| Eliminar cadena `dv(url, key, model)` y constantes de proveedor | `src/services/moderationAIService.js`, `src/services/multiProviderAIConversation.js`, `src/services/chactivoAssistantService.js`, `src/services/nicoBot.js`, `src/services/moderationService.js`, `src/services/companionAIService.js` |
| Sustituir por llamada al endpoint propio | nueva función `requestModeration(text)` → `POST ${VITE_SUPABASE_URL}/functions/v1/ai-moderate` con `Authorization: Bearer <JWT de sesión Supabase>` |
| Mantener comportamiento si el endpoint falla | degradar a las reglas locales ya existentes (`moderationAIService.js` actuales, sin red) |

Regla de aceptación: `grep -R "api.openai.com\|api.deepseek.com\|dashscope\|sk-proj-\|VITE_.*API_KEY" src/ dist/` ⇒ **0 resultados**.

### 2.2 Retirar variables de entorno de cliente

- Borrar de `.env`, `.env.local`, `.env.qa.local` y de **todos** los entornos de Vercel: `VITE_OPENAI_API_KEY`, `VITE_DEEPSEEK_API_KEY`, `VITE_QWEN_API_KEY`.
- Estado verificado en Vercel (solo nombres): `VITE_OPENAI_API_KEY` está en Production, Preview y Development; `VITE_DEEPSEEK_API_KEY` en Development, Preview y Production; `VITE_QWEN_API_KEY` **no existe** allí. Comandos exactos por entorno (requieren autorización, no ejecutados):

  ```bash
  vercel env rm VITE_OPENAI_API_KEY production --yes
  vercel env rm VITE_OPENAI_API_KEY preview --yes
  vercel env rm VITE_OPENAI_API_KEY development --yes
  vercel env rm VITE_DEEPSEEK_API_KEY production --yes
  vercel env rm VITE_DEEPSEEK_API_KEY preview --yes
  vercel env rm VITE_DEEPSEEK_API_KEY development --yes
  vercel env ls            # verificación: 0 filas VITE_*AI*API_KEY
  ```

- Mantener únicamente variables públicas por diseño (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_FIREBASE_*`).
- `.env.example` **no** debe reintroducir variables IA con prefijo `VITE_`.

### 2.3 Guardas de build (evitan reincidencia)

1. **Plugin Vite** (`vite.config.js`): abortar el build si existe cualquier variable `VITE_(OPENAI|DEEPSEEK|QWEN)_API_KEY` o `VITE_.*_SECRET`.
2. **Escáner postbuild** (`scripts/verify-no-secrets.mjs`): tras `vite build`, recorrer `dist/**` y fallar si aparece `sk-(proj|svcacct|admin)-`, `sk-[a-f0-9]{32}`, `AIza[0-9A-Za-z_-]{35}` fuera de la config Firebase pública permitida, o cualquier JWT con claim `role=service_role`.
3. **CI**: ejecutar el escáner también sobre el árbol fuente y sobre los assets descargados del dominio de producción tras cada despliegue.
4. **Pre-commit**: hook que rechace `.env*` y patrones `sk-` en cualquier fichero versionado (incluida documentación).

## 3. Adaptador servidor requerido

### 3.1 Opción recomendada: Supabase Edge Function `ai-moderate`

Justificación: el proyecto ya tiene Edge Functions activas (`exchange-firebase-token`, `verify_jwt=true`), secretos gestionados por la plataforma y el cliente ya está autenticado con Supabase.

Contrato mínimo:

- `POST /functions/v1/ai-moderate`, `verify_jwt: true`.
- Entrada: `{ text: string (≤ 2000 caracteres), context?: "public_chat" | "private_chat" }`; rechazar campos extra.
- Autenticación: `auth.getUser()` obligatorio; 401 si no hay usuario.
- Límites: rate limit por `user_id` (p. ej. 20 req/min y 500/día) y por IP; timeout 8 s; un solo reintento interno como máximo.
- Proveedor: DeepSeek como primario y OpenAI como respaldo, **ambos con secreto servidor**; allowlist de modelos (`deepseek-chat`, `gpt-4o-mini`).
- Secretos: `supabase secrets set OPENAI_API_KEY=... DEEPSEEK_API_KEY=...` (sin prefijo `VITE_`), disponibles solo en runtime de la función.
- Respuesta: `{ safe: boolean, reason: string, action: "allow"|"warn"|"mute", provider: string }`; nunca devolver el prompt, el error crudo del proveedor, cabeceras ni fragmentos de la clave.
- Logs: sin contenido del usuario, sin claves, sin cuerpos de proveedor; solo `user_id` hash, longitud, latencia, código de resultado.
- CORS: permitir únicamente `https://chactivo.com`.

### 3.2 Alternativa: Firebase Functions (`functions/index.js`)

Ya existe un bundle de Functions desplegado. Sería aceptable si se prefiere mantener la infraestructura actual: añadir `moderateMessage` con `onCall`/`onRequest`, `process.env.OPENAI_API_KEY` / `process.env.DEEPSEEK_API_KEY` configuradas con `firebase functions:secrets:set`, verificación de ID token y los mismos límites. No se deben usar `functions.config()` para secretos nuevos.

### 3.3 Nombres de variables (servidor)

| Variable | Ámbito | Uso |
| --- | --- | --- |
| `OPENAI_API_KEY` | servidor | adaptador Edge/Functions |
| `DEEPSEEK_API_KEY` | servidor | adaptador Edge/Functions |
| `AI_RATE_LIMIT_PER_MINUTE`, `AI_RATE_LIMIT_PER_DAY` | servidor | límites |
| `AI_ALLOWED_ORIGINS` | servidor | CORS |

Ninguna de ellas puede llevar prefijo `VITE_`, `NEXT_PUBLIC_` o similar.

## 4. Secuencia de despliegue (tras autorización explícita)

1. **Confirmar la rama de producción de Vercel** (`pagina-gay.`, projectId `prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk`): debe ser una rama que contenga la limpieza (`origin/main` `c6cbad65` o HEAD `4634076a`), nunca la rama local `main` `a7f1c9e0`. El despliegue actual `dpl_Bco8wHbMJrLudAuQTf6UVUm8w95Z` **no tiene metadatos Git**: su origen exacto es indeterminado, y ese hecho debe corregirse fijando una rama en el proyecto o desplegando con metadatos.
2. Crear el secreto servidor y desplegar el adaptador **antes** de tocar el cliente (permite que el nuevo camino funcione sin ventana de caída).
3. Aplicar el patch cliente (sección 2) y eliminar las variables `VITE_*` del entorno de build.
4. Ejecutar el escáner postbuild; el pipeline debe fallar si aparece cualquier credencial.
5. Desplegar a producción (nueva build ⇒ nuevo hash de asset).
6. Verificar la nueva build (sección 5) y solo entonces rotar/revocar (ver runbook).
7. Purga de caché del CDN para `/assets/*` del despliegue anterior si la plataforma lo permite.
8. **Retirar el despliegue antiguo** una vez que el nuevo esté verificado: reasignar los alias (`chactivo.com`, `www.chactivo.com`) al nuevo deployment y eliminar `dpl_Bco8wHbMJrLudAuQTf6UVUm8w95Z`. Mientras exista, su URL de deployment seguirá sirviendo `index-bc764c90.js` y `AdminPage-4fc558c7.js` con las claves dentro. Comprobación posterior: la URL del deployment antiguo debe devolver 404/410, y tanto `/assets/index-bc764c90.js` como `/assets/AdminPage-4fc558c7.js` deben dejar de responder 200 desde los alias.

## 5. Verificación posterior (obligatoria y reproducible)

1. `GET https://chactivo.com/` sin autenticación → extraer el nuevo `index-*.js` y enumerar **todos** los chunks JS referenciados (el incidente actual incluye un segundo asset, `AdminPage-*.js`).
2. Comprobar `sha256` de cada asset y que **difieren** de `4504e61582c49df87d7839b5bbda3ecd9cc3c2a0069990dc133e80450fab47be` (entry) y `f5ca3350a3fc0d04a749dcd7ea6deca13aa08601cc5a1f0220374f8aa379fb4b` (AdminPage).
3. Escanear los bytes descargados de **todos** los assets y exigir 0 coincidencias de:
   - `sk-(proj|svcacct|admin)-[A-Za-z0-9_-]{20,}`
   - `sk-[a-f0-9]{32}`
   - `api.openai.com`, `api.deepseek.com`, `dashscope.aliyuncs.com`
   - `functions/v1` **debe** aparecer (nuevo camino servidor), junto con `ai-moderate`.
4. Recalcular el SHA-256 de los valores antiguos y confirmar que **no** aparecen en ningún asset sirviendo 200.
5. Probar el endpoint servidor con un usuario de QA real y texto sintético; verificar 401 sin JWT, 429 al exceder límites y `200` con decisión saneada.
6. Comprobar que `.map` sigue devolviendo 404.
7. Registrar: URL del nuevo asset, sha256, recuento de patrones = 0, códigos de respuesta del endpoint, ventana temporal.

## 6. Riesgo residual y notas

- El asset antiguo (`index-bc764c90.js`) y el segundo (`AdminPage-4fc558c7.js`) permanecen accesibles mientras exista el despliegue y en cachés intermedias (`immutable`, 1 año). **La única mitigación real es revocar las claves**; borrar los ficheros no elimina copias ya descargadas por terceros. La caché inmutable de un año implica que, aun retirando el deployment, copias en CDN/proxies de terceros pueden sobrevivir.
- El repositorio `https://github.com/daniel1743/pagina-gay` es **público**. El historial conserva un literal Qwen en documentación (`documentacion_md/04-auth-usuarios/fix-login-cors-errors.md`, blob `b3dd9538…`, descargable hoy con HTTP 200 desde la API de GitHub); la rotación cubre ese caso sin necesidad de reescribir historia (no autorizado y además rompería la sincronización con Lovable).
- Existe además una **segunda clave OpenAI distinta** (`7fc743a2…`) en un commit local no alcanzable (`ce599908`, fichero `MIGRACION-OPENAI-2025-12-22.md`). No es pública hoy, pero debe verificarse y revocarse. El escáner de documentación (sección 2.3, punto 4) debe cubrir `.md` además de `.env*`.
- `.env` local contiene las claves en claro: tras rotar, sustituir por valores nuevos **solo servidor** y no volver a crear variables `VITE_*` de IA.
- `dist/` local y `v2-integration/approved/` no contienen secretos; si se despliega desde otro árbol, repetir el escaneo sobre ese árbol antes del deploy.
- Si se opta por desactivar temporalmente la moderación IA en vez de crear el proxy, el cliente debe usar solo reglas locales; el resultado debe documentarse como degradación aceptada, no como contención.
- La limpieza de código ya existe en `HEAD`/`origin/main` pero **nunca llegó a producción**: el despliegue se reconstruyó el 2026-08-28 desde un árbol que aún tenía los módulos legacy. Por tanto el paso crítico no es "escribir la limpieza", sino **desplegarla** desde la rama correcta.

## 7. Criterio de cierre de la remediación

- Nuevo asset público sin credenciales (hash distinto y escaneo 0 coincidencias) **en todos los chunks**, no solo el entry.
- Despliegue antiguo `dpl_Bco8wHbMJrLudAuQTf6UVUm8w95Z` eliminado y sus alias reasignados; `/assets/index-bc764c90.js` y `/assets/AdminPage-4fc558c7.js` ya no responden 200.
- Endpoint servidor operativo con las tres pruebas de la sección 5.5.
- Variables `VITE_*` de IA eliminadas de todos los entornos y de Vercel (verificado con `vercel env ls`).
- Claves antiguas revocadas (OpenAI desplegada, DeepSeek, Qwen y la segunda OpenAI del objeto colgante) y nuevas activas solo en servidor.
- Evidencia archivada con hashes (nunca valores).

Solo entonces podría emitirse `AI_CREDENTIAL_CONTAINED` / `AI_KEYS_ROTATED`, que **no** se emiten en esta tarea.
