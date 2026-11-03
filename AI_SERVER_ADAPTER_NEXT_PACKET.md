# CHACTIVO V2 — AI_SERVER_ADAPTER · siguiente packet

Owner: Daniel. **Estado: `CHACTIVO_V2_AI_SERVER_ADAPTER` = NEXT_PACKET_AFTER_CONTAINMENT. No iniciado.** Prerrequisito bloqueante: confirmación de revocación de las tres credenciales (`AI_EXPOSED_CREDENTIALS_REVOKED`) y decisión sobre el hotfix de cliente.

## 1. Objetivo del packet

Mover toda autenticación de proveedor IA al servidor, sin secretos en el navegador y sin fail-open silencioso, conservando el comportamiento funcional de moderación.

## 2. Arquitectura objetivo

```
Navegador ──(texto ≤ 2000 chars + JWT de sesión)──▶ POST /functions/v1/ai-moderate
                                                        ├─ valida usuario (auth.getUser)
                                                        ├─ rate limit por usuario/IP
                                                        ├─ allowlist de modelo y timeout
                                                        ├─ proveedor con secreto SERVIDOR
                                                        └─ respuesta saneada {safe, action, reason}
```

- Navegador: **cero** claves de proveedor, **cero** URLs de proveedor, **cero** `Authorization` de proveedor.
- Servidor: secretos en `supabase secrets` (Edge) o `firebase functions:secrets` (Functions), nunca con prefijo `VITE_`.
- Si el proveedor falla: respuesta explícita de **degradación segura** (banda ambigua ⇒ `review_required`, nunca permiso silencioso).

## 3. Requisitos funcionales mínimos

| Requisito | Criterio |
| --- | --- |
| Autenticación | sin JWT ⇒ 401; usuario inválido ⇒ 401 |
| Límites | 20 req/min y 500/día por usuario; 429 al exceder |
| Payload | ≤ 2000 caracteres; rechazar campos extra; sin adjuntos |
| Proveedores | DeepSeek primario, OpenAI respaldo, allowlist `deepseek-chat` / `gpt-4o-mini` |
| Timeout | 8 s total; sin reintentos en cascada |
| Respuesta | `{safe, action, reason, provider}`; nunca prompt, error crudo ni cabeceras |
| Logs | sin contenido de usuario, sin claves; sólo user hash, longitud, latencia, resultado |
| CORS | sólo `https://chactivo.com` |
| Fallo | banda ambigua ⇒ `review_required` (no permitir en silencio) |

## 4. Secretos (crear SOLO en este packet, nunca antes)

| Nombre | Ámbito | Prefijo prohibido |
| --- | --- | --- |
| `OPENAI_API_KEY` | servidor | `VITE_OPENAI_API_KEY` |
| `DEEPSEEK_API_KEY` | servidor | `VITE_DEEPSEEK_API_KEY` |
| `QWEN_API_KEY` | servidor (sólo si se mantiene el respaldo) | `VITE_QWEN_API_KEY` |

Configuración: `supabase secrets set OPENAI_API_KEY=... DEEPSEEK_API_KEY=...` (o Firebase Secrets). **Nunca** en `.env` de cliente, `dist/`, Vercel `VITE_*` ni repositorio.

## 5. Plan de trabajo propuesto

1. Edge Function `ai-moderate` (`verify_jwt: true`) con validación, límites y adaptador de proveedor.
2. Cliente: una única función `requestModeration(text)` que llama al endpoint; eliminar módulos legacy y sus `VITE_*`.
3. Modo degradado: si el endpoint falla ⇒ `review_required` (fail-closed en banda ambigua) con mensaje neutro.
4. Pruebas: 401/429/200, timeout, proveedor caído, payload sobredimensionado, contenido sintético.
5. Observabilidad: métricas sin contenido; alerta si la tasa de `review_required` supera umbral.
6. Guardas: `verify-no-secrets` en build y CI; escaneo post-deploy del asset público por hash.

## 6. Criterios de entrada y salida

**Entrada:** tres credenciales revocadas y confirmadas · decisiones sobre hotfix (aplicar/descartar) · autorización explícita del packet.

**Salida:** `AI_SERVER_ADAPTER_DEPLOYED`, `AI_CLIENT_SECRET_PATH_REMOVED`, `AI_MODERATION_FAIL_CLOSED_AMBIGUOUS_TIER`, `READY_FOR_NEXT_R2_SECURITY_GATE`. Sin `PRODUCTION_READY` ni `R2_COMPLETE`.

## 7. Riesgos y decisiones abiertas para Daniel

- **Coste y límites**: fijar presupuesto mensual por proveedor y alertas de gasto.
- **Privacidad**: la moderación envía texto de usuario a un tercero; decidir retención, base legal y aviso.
- **Respaldo Qwen**: decidir si se conserva (una dependencia menos es preferible).
- **Hotfix inmediato vs espera**: si se prioriza cerrar el fail-open antes del adaptador, la Opción A del informe de moderación es la vía más pequeña.
