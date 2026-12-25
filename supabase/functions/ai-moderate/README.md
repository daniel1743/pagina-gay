# ai-moderate (Supabase Edge Function) — Chactivo

Endpoint servidor que sustituye toda llamada directa del navegador a proveedores de IA.
**No contiene ni acepta credenciales de proveedor desde el cliente.**

## Contrato

| Elemento | Valor |
| --- | --- |
| Método | `POST` (OPTIONS para CORS) |
| Ruta | `/functions/v1/ai-moderate` |
| Autenticación | `Authorization: Bearer <access_token de Supabase>` obligatorio → si falta o es inválido, **401** |
| Cuerpo | `{ "text": string, "context_type"?: "public_chat"\|"private_chat"\|"profile", "client_request_id"?: string }` |
| Campos extra | rechazados (`400 unknown_field`) |
| Tamaño | texto ≤ **2000** caracteres; cuerpo ≤ **8192** bytes (`413` si se excede) |
| Límite de tasa | **20/min** y **300/día** por usuario (`429` + `Retry-After`) |
| Respuesta | `{ decision, confidence_band, reason_code, provider_used, degraded }` |
| Errores | `{ error, reason_code? }`, sin cuerpos de proveedor ni trazas |

`decision`: `allow` | `block` | `review_required`.
`review_required` = degradación segura (proveedor no disponible); el cliente **no** la trata como permitida.

## Secretos (solo servidor)

```
supabase secrets set DEEPSEEK_API_KEY=... OPENAI_API_KEY=...
```

- Nunca `VITE_DEEPSEEK_API_KEY`, `VITE_OPENAI_API_KEY` ni `VITE_QWEN_API_KEY`.
- El endpoint arranca sin secretos: en ese caso responde `review_required` (fail-closed) y **no** llama a ningún proveedor.

## Despliegue (no ejecutado en esta fase)

```
supabase functions deploy ai-moderate --no-verify-jwt --project-ref uvggszuvxdrdbaaedqyr
supabase secrets set --project-ref uvggszuvxdrdbaaedqyr DEEPSEEK_API_KEY=... OPENAI_API_KEY=...
```

`--no-verify-jwt` es deliberado: la autenticación se valida dentro del handler con `auth.getUser()`, para devolver un `401` JSON controlado en lugar de un error de plataforma.

## Límite de tasa

La implementación incluida es **en memoria por instancia** (apropiada para preflight y para cargas moderadas).
Para garantía estricta entre instancias, aplicar `rate_limit.sql` (DRAFT, **no aplicado**) y sustituir el limitador por el RPC.

## Registro

Se registra únicamente: `request_id`, `user_id`, `provider`, `latency_ms`, `result`, `reason_code`, `error_class`.
Nunca el texto del usuario, credenciales, cabeceras ni cuerpos de proveedor.

## Prerrequisito de producto

El cliente debe disponer de **sesión Supabase** para invocar el endpoint. Mientras la identidad activa sea Firebase sin puente, la banda ambigua responderá `review_required` (fail-closed) en lugar de permitir en silencio. Habilitar el puente o cambiar el proveedor de identidad es una decisión separada (R2_3, no iniciada).
