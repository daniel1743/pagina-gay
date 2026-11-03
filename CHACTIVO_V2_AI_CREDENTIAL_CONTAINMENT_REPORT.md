# CHACTIVO V2 — Informe de contención del incidente de credenciales IA

Owner: Daniel. Encargo `CHACTIVO_V2_AI_CREDENTIAL_EMERGENCY_REVOCATION` (SECURITY_P0, lane `SECRET_CONTAINMENT`). Fecha **2026-10-22**, ~19:00 America/Santiago. Autorización del propietario: `EXPLICITLY_AUTHORIZED` limitada a revocación, limpieza de variables y verificación.

> **Regla de redacción cumplida.** No se imprimió, copió ni transmitió ningún valor de credencial. La identificación usa únicamente proveedor, SHA-256, ruta y offset. No se llamó a ningún proveedor con las credenciales expuestas.

## 1. Estado final de esta fase

| Área | Estado |
| --- | --- |
| Revocación en proveedores | **BLOQUEADA** — no hay sesión de propietario ni credencial de administración disponible en este entorno |
| Variables IA en Vercel (3 entornos) | **AUSENTES** (verificado; ya no estaban antes de esta fase) |
| Variables `VITE_*` de IA en `.env*` local | **AUSENTES** (verificado; el `.env` ya había sido editado a las 18:51:50 por otro actor) |
| Secretos IA en Supabase | **NO EXISTEN** (verificado por nombre) |
| Bundle público | **SIGUE EXPUESTO** (HTTP 200, literales presentes, hashes sin cambios) |
| Despliegue | **SIN CAMBIOS** (3 despliegues antiguos; ninguno nuevo) |
| Reemplazos creados | **NINGUNO** |
| Deploy / alias / borrado | **NINGUNO** |
| R2_1 | **INTACTO** |

**Resultado global: `BLOCKED_PROVIDER_ACCESS`.** No se emite contención completa ni neutralización.

## 2. Por qué no se pudo revocar

La autorización permite revocar «through the authenticated owner/provider account». En este entorno **no existe** esa autenticación:

| Proveedor | Comprobación | Resultado |
| --- | --- | --- |
| OpenAI | `OPENAI_API_KEY`, `OPENAI_ADMIN_KEY`, `OPENAI_ORG_ID` ausentes (process/user/machine); CLI `openai` 2.20.0 sin configurar; sin directorio de configuración | Sin Admin API key no se puede listar ni borrar claves (`/v1/organization/...` exige `sk-admin-…`) |
| DeepSeek | `DEEPSEEK_API_KEY` presente en el entorno de usuario, pero con SHA-256 **distinto** al expuesto; DeepSeek no publica API de gestión/revocación; sin CLI | Solo consola web |
| Qwen/DashScope | `DASHSCOPE_API_KEY`/`QWEN_API_KEY` ausentes; sin credenciales RAM de Alibaba; sin CLI | Solo consola web |

No se intentó ninguna llamada con las claves expuestas para «probar» ni para autopurgarse: está prohibido por el packet y además no existe endpoint de autopurga.

## 3. Hallazgo de concurrencia (importante)

Durante esta fase se observaron cambios que **no realizó esta sesión**:

1. **`.env`**: `mtime 2026-10-22 18:51:50 -03`. Las líneas 61–63 contienen comentarios `[REMOVED 2026-10-22 AI-CREDENTIAL-CONTAINMENT]` con el texto «Rotated server-side only (never VITE_)».
2. **Vercel**: `VITE_OPENAI_API_KEY` y `VITE_DEEPSEEK_API_KEY` ya no aparecen en ningún entorno, cuando la revisión previa del mismo día las mostraba.
3. **Supabase**: no hay `OPENAI_API_KEY`, `DEEPSEEK_API_KEY` ni `QWEN_API_KEY` como secreto servidor.

La afirmación del comentario **«Rotated server-side only» no está respaldada**: no existe ningún secreto servidor de reemplazo en Supabase ni en Vercel, y no hay evidencia de revocación en los proveedores. Se registra como hecho observado y se rechaza como prueba de contención. La limpieza de variables (Vercel y local) es real y verificada; la rotación, no.

## 4. Puertas del packet

| Puerta | Estado |
| --- | --- |
| OpenAI desplegada revocada/inactiva | **FAIL** — bloqueada |
| DeepSeek revocada/inactiva | **FAIL** — bloqueada |
| Qwen/DashScope revocada/inactiva | **FAIL** — bloqueada |
| Cuarta credencial (OpenAI local): revocada, inexistente probada, o `BLOCKED_IDENTITY_REVIEW` | **PASS parcial** — `BLOCKED_IDENTITY_REVIEW`, sin conjeturas ni pruebas |
| `VITE_OPENAI_API_KEY` ausente en production/preview/development | **PASS** (observado) |
| `VITE_DEEPSEEK_API_KEY` ausente en production/preview/development | **PASS** (observado) |
| `VITE_QWEN_API_KEY` ausente | **PASS** (observado) |
| Sin secreto de reemplazo expuesto | **PASS** |

Con cuatro `FAIL` en las credenciales públicas, **no se emiten** `AI_PUBLIC_CREDENTIALS_NEUTRALIZED` ni `AI_CREDENTIAL_INCIDENT_CONTAINED`.

## 5. Evidencia pública posterior (solo lectura)

| Asset | HTTP | SHA-256 | Literales |
| --- | --- | --- | --- |
| `index-bc764c90.js` | 200 | `4504e615…` (sin cambios) | OpenAI byte 1.377.813; DeepSeek byte 1.385.389 |
| `AdminPage-4fc558c7.js` | 200 | `f5ca3350…` (sin cambios) | DeepSeek byte 590.922 |
| Blob Qwen en GitHub | 200 | — | Descargable; repo público |
| Blob OpenAI colgante | 404 | — | No público |

Los bytes antiguos pueden permanecer; eso **no** equivale a neutralización. La neutralización depende exclusivamente de la revocación en el proveedor.

## 6. Impacto funcional (análisis estático)

- **Moderación:** fail-open. Con las claves revocadas, los proveedores devolverían 401; cada intento se captura y, si todos fallan, el mensaje ambiguo se permite (`{ safe: true, detectedBy: 'local' }`). Publicar y chatear continúan; se reduce la cobertura sobre mensajes ambiguos. Clasificación: **`FAIL_OPEN_SECURITY_RISK`**.
- **Asistente admin:** la consulta remota lanza error y muestra un toast; el resumen local sigue funcionando. Clasificación: **`FEATURE_UNAVAILABLE`**.
- No hay `FAIL_CLOSED` ni caída del chat. No se reparó nada.

Detalle y referencias de código en `AI_POSTREVOCATION_FUNCTIONAL_IMPACT.md`.

## 7. Acciones que debe ejecutar el propietario (manuales, sin valores)

No se puede completar la contención sin una sesión autenticada de Daniel en cada panel. Pasos seguros:

1. **OpenAI** — Platform → *API keys* (proyecto/organización afectada). Localizar las dos claves por **fecha de creación/nombre** (la desplegada, creada antes del 2026-08-28; la segunda, entorno al 2025-12-22) y revocarlas. No pegar el valor en ningún sitio.
2. **DeepSeek** — Platform → *API keys*. Revocar la clave asociada al proyecto; una sola revocación cubre las dos apariciones en el bundle.
3. **Alibaba Cloud Model Studio** — *API-KEY*. Revocar la clave de Qwen del proyecto. (El literal está además en el historial público del repositorio; no se reescribe historia.)
4. Registrar por cada clave: proveedor, nombre/identificador mostrado por el panel, estado `revoked/inactive`, hora y **SHA-256 objetivo** de este informe. Nunca el valor.
5. Avisar para re-ejecutar la verificación de solo lectura. La verificación de revocación será **por atestación del panel**, no llamando al proveedor.

La cuarta credencial (OpenAI local, `7fc743a2…`) no es pública hoy; Daniel debe localizarla en el panel por fecha (2025-12-22) y revocarla si sigue existiendo. Si no puede distinguirla, el estado correcto es `BLOCKED_IDENTITY_REVIEW`, sin adivinar.

## 8. Lo que no se hizo

No se probó ninguna credencial, no se llamó a ningún proveedor, no se creó ningún reemplazo, no se desplegó, no se borró ningún despliegue, no se movieron alias, no se creó el adaptador `ai-moderate`, no se modificó Supabase ni Auth, no se reescribió historia Git, no se ejecutó `git gc`, no se hizo commit ni push. R2_1 no se tocó.

## 9. Entregables

- `AI_CREDENTIAL_REVOCATION_RECEIPT.json`
- `AI_VERCEL_ENV_CLEANUP_REPORT.md`
- `AI_POSTREVOCATION_PUBLIC_EXPOSURE_STATUS.json`
- `AI_POSTREVOCATION_FUNCTIONAL_IMPACT.md`
- `CHACTIVO_V2_AI_CREDENTIAL_CONTAINMENT_REPORT.md` (este documento)

## 10. Estados

Emitidos:

- `AI_PROVIDER_REVOCATION_BLOCKED_OWNER_ACTION_REQUIRED`
- `READY_FOR_OWNER_PROVIDER_REVOCATION`

No emitidos: `AI_PUBLIC_CREDENTIALS_NEUTRALIZED`, `AI_CREDENTIAL_INCIDENT_CONTAINED`, `READY_FOR_AI_SERVER_ADAPTER_AND_CLEAN_DEPLOYMENT_DESIGN`, `READY_FOR_NEXT_R2_SECURITY_GATE`, `AI_KEYS_ROTATED_WITH_REPLACEMENTS`, `AI_SERVER_ADAPTER_READY`, `PRODUCTION_READY`, `R2_COMPLETE`.
