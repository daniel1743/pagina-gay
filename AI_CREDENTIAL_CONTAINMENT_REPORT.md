# CHACTIVO V2 — Informe de contención de credenciales IA

Owner: Daniel. Encargo `CHACTIVO_V2_AI_CREDENTIAL_EMERGENCY_CONTAINMENT`. Fase **SECURITY_P0**, modo **AUTHORIZED_EMERGENCY_CONTAINMENT**, estrategia **REVOCATION_FIRST**. Fecha **22-10-2026**. R2_1 permanece cerrado y no se inicia R2_2.

## 1. Resultado ejecutivo

**La contención NO está completa.** Se ejecutó toda la parte que no requiere paneles de proveedor; la **revocación de las tres credenciales sigue pendiente y es exclusivamente accionable por Daniel**, porque en este contexto no existe sesión autenticada de OpenAI, DeepSeek ni Alibaba DashScope. No se usó ninguna credencial expuesta, no se llamó a ningún proveedor y no se creó ninguna credencial de reemplazo.

| Estado | Resultado |
| --- | --- |
| Referencias locales a secretos IA | **ELIMINADAS** (`.env`, 3 asignaciones) |
| Variables Vercel `VITE_*` de IA | **ELIMINADAS** (`VITE_OPENAI_API_KEY`, `VITE_DEEPSEEK_API_KEY`; `VITE_QWEN_*` nunca existió) |
| Guarda de build/CI | **ACTIVADA** (`scripts/verify-no-secrets.mjs`, PASS) |
| Revocación OpenAI | **PENDIENTE — acción del owner** |
| Revocación DeepSeek | **PENDIENTE — acción del owner** |
| Revocación Qwen | **PENDIENTE — acción del owner** |
| Hotfix de cliente desplegado | **NO — bloqueado** (`BLOCKED_DEPLOYMENT_SOURCE_IDENTITY`) |
| Ruta de secreto cliente eliminada | **NO** (requiere el hotfix bloqueado) |
| Incidente contenido | **NO** |

Estados emitidos: `AI_LOCAL_AND_DEPLOYMENT_SECRET_REFERENCES_REMOVED`, `AI_BUILD_SECRET_GUARD_ENABLED`, `BLOCKED_PROVIDER_REVOCATION_OWNER_ACTION_REQUIRED`, `BLOCKED_DEPLOYMENT_SOURCE_IDENTITY`, `AI_MODERATION_FAIL_OPEN_TIER_CONFIRMED`, `AI_CREDENTIAL_INCIDENT_NOT_CONTAINED_PENDING_REVOCATION`.

No se emiten `AI_EXPOSED_CREDENTIALS_REVOKED`, `AI_CREDENTIAL_INCIDENT_CONTAINED`, `AI_CLIENT_SECRET_PATH_REMOVED`, `READY_FOR_AI_SERVER_ADAPTER`, `PRODUCTION_READY`, `R2_COMPLETE` ni `PRIVATE_CHAT_READY`.

## 2. Acceso a cuentas de proveedor (por qué está bloqueado)

| Proveedor | Acceso disponible | Resultado |
| --- | --- | --- |
| OpenAI | Ninguna sesión de panel; el CLI `openai.exe` requiere una clave de cuenta que no existe aquí y su uso está restringido por el packet | **STOP** |
| DeepSeek | Ninguna sesión de panel. Existe en el entorno una `DEEPSEEK_API_KEY` distinta (35 caracteres, SHA-256 `a0cdad79…`), **no** igual a la expuesta; no se usó, no se imprimió, no se transmitió. DeepSeek no ofrece un endpoint de revocación de claves utilizable | **STOP** |
| Qwen / DashScope | Ninguna sesión de consola | **STOP** |

No se intentó revocar por API con credenciales expuestas: prohibido por el packet y técnicamente inviable para estos tres proveedores.

## 3. Acción exacta requerida de Daniel (bloqueante)

1. **OpenAI** — `platform.openai.com` → *API keys* del proyecto emisor → localizar la clave cuyo SHA-256 sea `8615730898c04a90…d70a2392` → **Revoke**. Registrar nombre/id y hora UTC. No crear reemplazo todavía.
2. **DeepSeek** — `platform.deepseek.com` → *API keys* → clave con SHA-256 `4e6094ff85dc8f85…3bd1ba841` → **Delete/Revoke**. Registrar id y hora.
3. **Qwen / DashScope** — Alibaba Cloud Model Studio → *API-KEY* → clave con SHA-256 `cc5e7b6dd588e68e…09f8605a` → **Delete**. (Expuesta en historial Git, no en el bundle.)

Al confirmar los tres estados podrá emitirse `AI_EXPOSED_CREDENTIALS_REVOKED` y, con el resto verificado, `AI_CREDENTIAL_INCIDENT_CONTAINED`. Ninguna de esas confirmaciones se presume aquí.

## 4. Limpieza local y de configuración (ejecutada)

- `.env` líneas 61–63: las tres asignaciones `VITE_OPENAI_API_KEY`, `VITE_DEEPSEEK_API_KEY`, `VITE_QWEN_API_KEY` se sustituyeron **en su sitio** por una marca de retirada; los hashes calculados antes de borrar coincidían exactamente con los valores expuestos. Ninguna otra variable se tocó (`.env` conserva Firebase público, anon key y claves de servidor intactas).
- `.env.local`, `.env.qa.local`, `functions/.env`: sin literales `sk-`; no modificados.
- **Vercel** (`daniels-projects-29fb139e/pagina-gay.`): eliminadas `VITE_OPENAI_API_KEY` y `VITE_DEEPSEEK_API_KEY`; verificado que ya no aparecen. Se preservaron `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ENABLE_SUPABASE` y `VITE_FIREBASE_*`.
- Efecto: cualquier build **futuro** ya no puede incorporar esas credenciales al bundle. El asset actualmente servido no cambia (es inmutable y previo a esta limpieza).

## 5. Fase 3 — hotfix de producción: BLOQUEADO

Evidencia de identidad del despliegue (Vercel, lectura):

| Dato | Valor |
| --- | --- |
| Deployment | `dpl_Bco8wHbMJrLudAuQTf6UVUm8w95Z` |
| Creado | **2026-08-28T03:34:38Z** (27-08-2026 23:34:38 −04:00) |
| Alias | `chactivo.com`, `www.chactivo.com`, `pagina-gay.vercel.app` |
| Build | `.` con **0 ms** → artefacto **prebuilt** subido por CLI |
| Metadatos Git | **ausentes** (sin repositorio, rama ni commit) |
| `version.json` | `buildDate 2026-08-28T03:34:50Z`, `gitHash unknown` |

No existe revisión de origen verificable ⇒ no se puede demostrar el origen exacto ni un delta mínimo seguro ⇒ por guarda del packet: **no se despliega**. No se sustituyó producción por V2, no se desplegó `origin/main` a ciegas y no se incluyó ningún cambio ajeno.

## 6. Error de moderación detectado (resumen)

El bundle desplegado **y también el código actual** son explícitamente **fail-open** en la banda ambigua: si la IA falla (o no existe), el mensaje ambiguo se **permite en silencio** (`safe:!0`), mientras la banda dura (`score ≥ 6` con ruta `block`) sí se bloquea localmente. Tras la revocación, esa banda ambigua quedará permanentemente en fail-open. Detalle y diseño mínimo temporal en [`AI_MODERATION_FAILURE_MODE_REPORT.md`](AI_MODERATION_FAILURE_MODE_REPORT.md). **No se implementó** ninguna arquitectura nueva.

## 7. Qué NO se hizo

Revocar por API con credenciales expuestas · probar validez · consultar saldos · crear credenciales nuevas · modificar producción · desplegar · commit/push · reescribir historia Git · mutar Supabase · tocar `service_role` · iniciar R2_2 · migrar a V2.

## 8. Evidencia

Privada: `%TEMP%\chactivo-v2-ai-credential-review-20261022\` — `env-sanitize-applied.json`, `moderation-review.json`, `postcontainment.stdout.log`, `evidence-manifest.json`, más los artefactos de la revisión previa. Entregables: [`AI_CREDENTIAL_REVOCATION_STATUS.json`](AI_CREDENTIAL_REVOCATION_STATUS.json), [`AI_CLIENT_SECRET_REMOVAL_DIFF.md`](AI_CLIENT_SECRET_REMOVAL_DIFF.md), [`AI_PUBLIC_ASSET_POSTCONTAINMENT_SCAN.json`](AI_PUBLIC_ASSET_POSTCONTAINMENT_SCAN.json), [`AI_MODERATION_FAILURE_MODE_REPORT.md`](AI_MODERATION_FAILURE_MODE_REPORT.md), [`AI_SERVER_ADAPTER_NEXT_PACKET.md`](AI_SERVER_ADAPTER_NEXT_PACKET.md).
