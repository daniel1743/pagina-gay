# CHACTIVO V2 — Arquitectura del límite servidor de IA

Owner: Daniel. Fase **SECURITY_P0_REMEDIATION**. Implementación y validación **locales**; nada desplegado.

## 1. Principio

El navegador nunca posee una credencial de proveedor ni construye una petición autenticada a un proveedor. Toda decisión de IA sobre contenido de usuario pasa por un endpoint propio que autentica, acota, limita y normaliza.

```
┌──────────── Navegador (no confiable) ────────────┐
│ ChatPage → evaluateMessage                        │
│   1. spam local                                   │
│   2. reglas duras locales  ── bloqueo directo ──► retira + escalación
│   3. banda ambigua ──► POST /functions/v1/ai-moderate (Bearer de sesión)
└───────────────────────────┬───────────────────────┘
                            │ HTTPS + JWT Supabase
┌───────────────────────────▼───────────────────────┐
│ Edge Function ai-moderate (confiable)             │
│   authenticate → validate → rate limit →          │
│   DeepSeek (primario) → OpenAI (respaldo) →       │
│   normalizar → decidir degradación                │
│   secretos: DEEPSEEK_API_KEY / OPENAI_API_KEY     │
└───────────────────────────┬───────────────────────┘
                            │ Authorization: Bearer <secreto servidor>
                     Proveedores externos
```

## 2. Componentes implementados

| Archivo | Rol |
| --- | --- |
| `supabase/functions/ai-moderate/index.ts` | Entrada Deno: CORS con allowlist, `Deno.serve`, autenticación con Supabase, inyección de dependencias y secretos de entorno |
| `supabase/functions/ai-moderate/core.ts` | Núcleo puro: validación, limitador, clientes de proveedor, normalización, orquestación y respuesta |
| `supabase/functions/ai-moderate/rate_limit.sql` | Limitador estricto opcional (DRAFT, **no aplicado**) |
| `supabase/functions/ai-moderate/README.md` | Contrato, despliegue, secretos y limitaciones |
| `tests/ai-server-adapter.local.test.js` | 15 pruebas locales con `fetch` simulado |
| `src/services/moderationAIService.js` | Cliente: banda dura local + llamada al endpoint + degradación fail-closed |
| `src/pages/ChatPage.jsx` | Aviso neutro de reintento (sin strike) |
| `src/config/supabase.js` | Acceso acotado a URL/anon key/access token (sin secretos privados) |
| `scripts/verify-no-secrets.mjs` | Guarda de build ampliada (endpoints, `service_role`, chunks) |

## 3. Fronteras de confianza

| Frontera | Control |
| --- | --- |
| Navegador → endpoint | JWT de Supabase verificado con `auth.getUser()`; CORS limitado a `https://chactivo.com` |
| Endpoint → proveedor | Secreto leído de variables de entorno del runtime; nunca enviado al cliente ni registrado |
| Endpoint → logs | Solo metadatos; sin texto, sin credenciales, sin cuerpos de proveedor |
| Build → bundle | Guarda estática que falla ante claves, `VITE_*` de IA, endpoints de proveedor o JWT `service_role` |

## 4. Decisiones de diseño

1. **Autenticación en código, no `verify_jwt` de plataforma**: permite devolver `401` JSON uniforme en lugar de un error de plataforma y mantiene el mismo contrato para todos los fallos.
2. **Núcleo puro e inyectable**: `authenticate`, `rateLimit`, `callProvider`, `now`, `log` y `requestId` se inyectan; por eso el contrato es verificable sin Deno ni red.
3. **Dos proveedores como máximo**: DeepSeek primario y OpenAI respaldo. Qwen **no** se reintroduce (regla del packet).
4. **Sin streaming ni herramientas**: el proveedor solo clasifica; `temperature:0`, `max_tokens:40`, `response_format: json_object`.
5. **Normalización estricta**: `decision` debe ser `allow|block`; `reason_code` se valida contra una allowlist y cualquier otro valor colapsa a `other`.
6. **Degradación explícita**: `review_required` es un estado de primera clase, no un `allow` disfrazado.

## 5. Requisitos de despliegue (no ejecutados)

| Requisito | Estado |
| --- | --- |
| `supabase functions deploy ai-moderate --no-verify-jwt --project-ref uvggszuvxdrdbaaedqyr` | pendiente de autorización |
| `DEEPSEEK_API_KEY`, `OPENAI_API_KEY` como secretos de servidor | **no creados** (prohibido en este packet) |
| Sesión Supabase en el cliente (o puente de identidad) | **prerrequisito de producto**; sin ella la banda ambigua queda fail-closed |
| Limitador estricto entre instancias (`rate_limit.sql`) | opcional; requiere autorización de mutación Supabase |
| Despliegue limpio del frontend | candidato preparado, **no desplegado** |

## 6. Riesgos y límites conocidos

- **Cobertura del limitador**: en memoria por instancia; con varias instancias el límite efectivo se multiplica. Mitigación documentada.
- **Privacidad**: el texto (≤ 2000 caracteres) sale hacia DeepSeek/OpenAI; requiere decisión de retención/base legal antes de producción.
- **Prompt injection**: el clasificador recibe texto de usuario; se mitiga con prompt fijo, JSON obligatorio, allowlist de códigos, `temperature 0` y respuesta acotada, no con confianza en el modelo.
- **Latencia post-envío**: la moderación ocurre tras el envío; la llamada remota añade hasta 6 s antes de retirar un mensaje ambiguo.
- **Asistentes**: companion/admin/bots **no** se enrutan por este endpoint; necesitarán endpoints propios.
- **Sin verificación en runtime real**: Deno no se ejecutó aquí; el núcleo sí está probado. El despliegue exigirá una prueba en preview con un usuario real.

## 7. No objetivos de este packet

No se creó ninguna credencial · no se desplegó · no se modificó Supabase · no se tocó R2_1 · no se inició R2_2 · no se migró producción a V2 canónico · no se reescribió historia Git.
