# CHACTIVO V2 — Candidato de despliegue del adaptador IA

Owner: Daniel. **Estado: preflight PASS. Nada desplegado. Sin credenciales nuevas.**

## 1. Qué queda listo

| Pieza | Estado | Verificación |
| --- | --- | --- |
| Endpoint `ai-moderate` (núcleo + entrada Deno) | Implementado localmente | 15/15 pruebas con proveedores simulados |
| Contrato (auth, límites, esquema, degradación) | Definido | [`AI_MODERATION_CONTRACT.json`](AI_MODERATION_CONTRACT.json) |
| Cliente sin credenciales ni llamadas directas | Implementado | Build escaneado: 0 secretos privados, 0 endpoints de proveedor |
| Degradación fail-closed de la banda ambigua | Implementada | `retry_later`, sin strike; aviso neutro |
| Banda dura local | Intacta | Reglas y escalación sin cambios |
| Guarda de build/CI | Ampliada y en PASS | `AI_BUILD_SECURITY_GATE_RESULTS.json` |
| Fuente limpia reproducible | `4634076a` + parche de 10 archivos | `AI_CLEAN_DEPLOYMENT_SOURCE_REPORT.md` |
| Build del candidato | **PASS** (2m51s, 74 chunks, entrada `index-4f3303f1.js`) | `AI_BUILD_SECURITY_GATE_RESULTS.json` |

## 2. Secuencia exacta de despliegue (NO ejecutada)

### 2.1 Autorización necesaria antes de tocar nada

Daniel debe autorizar explícitamente: (a) crear los secretos `DEEPSEEK_API_KEY` y `OPENAI_API_KEY` en Supabase; (b) desplegar la función `ai-moderate`; (c) publicar el candidato de frontend; (d) decidir qué hacer con la identidad Supabase en producción.

### 2.2 Orden propuesto

1. **Preview de Supabase** (opcional pero recomendado): desplegar la función a un proyecto de QA y ejecutar las pruebas de contrato con un usuario real.
2. `supabase secrets set --project-ref <ref> DEEPSEEK_API_KEY=… OPENAI_API_KEY=…` (valores nuevos del panel; **nunca** los revocados).
3. `supabase functions deploy ai-moderate --no-verify-jwt --project-ref <ref>`.
4. Verificar 401 sin token, 200 con token de QA, 429 al exceder, y `review_required` si se retiran temporalmente los secretos.
5. Construir el frontend desde el candidato (`npm ci && npm run build`) con **solo** variables públicas.
6. Verificar el `dist/` local con `node scripts/verify-no-secrets.mjs dist` (debe ser PASS) y comparar el manifiesto de assets.
7. Publicar en **preview** de Vercel (no producción) y ejecutar la matriz de verificación del punto 4.
8. Solo entonces, promover a producción con autorización separada.

## 3. Verificación posterior obligatoria (cuando se despliegue)

| Comprobación | Criterio |
| --- | --- |
| Asset nuevo | `sha256` distinto de `4504e615…`; entrada nueva en `index.html` |
| Secretos en bundle | 0 patrones `sk-*`; 0 `api.openai.com` / `api.deepseek.com` / `dashscope` |
| `service_role` | 0 JWT con claim `service_role` (decodificado) |
| Endpoint | 401 sin JWT · 200 con usuario · 429 al exceder · `review_required` degradado |
| Logs | sin texto de usuario ni credenciales |
| Moderación | banda dura bloquea; banda ambigua sin IA ⇒ mensaje retirado + aviso, sin strike |
| Compatibilidad | companion/admin siguen funcionando (no pasan por `ai-moderate`) |

## 4. Bloqueadores y decisiones pendientes de Daniel

1. **Identidad Supabase en producción**: sin sesión Supabase, la banda ambigua quedará fail-closed (mensajes retirados con aviso). Hay que habilitar el puente (`exchange-firebase-token` ya existe) o aceptar la degradación temporal.
2. **¿Se publica el candidato sin los 399 cambios locales?** Recomendado para el incidente: candidato mínimo y reproducible. El trabajo de UI pendiente debe ir en un segundo candidato revisado.
3. **Limitador estricto**: decidir si se aplica `rate_limit.sql` (mutación Supabase) o se acepta el límite por instancia.
4. **Privacidad**: definir retención/base legal del texto enviado a proveedores.
5. **Cuarto candidato OpenAI** (`7fc743a2…`): sigue `IDENTITY_UNRESOLVED`; no bloquea este despliegue pero bloquea el cierre formal del incidente.

## 5. Rollback

- **Frontend**: volver al despliegue anterior (los assets son inmutables y el despliegue previo se conserva; no se borra).
- **Función**: `supabase functions delete ai-moderate` o redeploy de la versión previa; el cliente degrada a `retry_later` si el endpoint desaparece (fail-closed, no fail-open).
- **Secretos**: eliminarlos del proyecto; el endpoint responde `review_required` sin llamar a proveedores.
- **Moderación**: si el fail-closed resultara inaceptable en producción, la reversión segura es desactivar la moderación remota **y** documentarlo explícitamente; nunca reintroducir claves en el navegador.

## 6. Criterios de aceptación del packet (cumplidos localmente)

- Sin secretos de proveedor en el navegador ✔
- Sin llamadas directas a proveedores desde el navegador ✔
- Contrato servidor implementado y probado ✔
- Autenticación y límites modelados y probados ✔
- Fallos de proveedor tratados sin filtrar ni permitir ✔
- Degradación ambigua definida explícitamente (`fail_closed_with_retry_message`) ✔
- Fuente limpia reproducible identificada ✔
- Todos los chunks pasan el escaneo ✔
- Ninguna credencial real creada o usada ✔
- Ningún despliegue de producción ✔
