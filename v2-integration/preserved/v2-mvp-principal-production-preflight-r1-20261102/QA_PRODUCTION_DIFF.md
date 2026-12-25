# QA → PRODUCTION DIFF

Medición: 2026-11-02T22:48Z. `GET` únicamente. Sin SQL, sin mutaciones.

## Resumen ejecutivo

| Dimensión | QA certificado | Production | Match |
|---|---|---|---|
| Tabla `rooms` | existe | existe | sí |
| Columnas de contrato en `rooms` | `id,name,is_active,is_public` | `id,name,is_active`; **falta `is_public`** | **NO** |
| Sala `principal` | existe, activa y pública | existe, activa; publicidad no medible | parcial |
| Salas activas | 1 (`principal`) | **10** | **NO** |
| Salas públicas activas | 1 | no medible (`is_public` ausente) | **NO** |
| Tabla `messages` | existe | existe | sí |
| Filas en `messages` | 20 | **0** | no comparable |
| Columnas de contrato en `messages` | todas | faltan `legacy_source` y `historical_author` | **NO** |
| Columna legacy obligatoria `username` | no existe | existe y OpenAPI la marca required | **NO** |
| PK de idempotencia (`id`) | UUID PK | UUID PK (artefacto); catálogo no leído | `ARTIFACT_BACKED` |
| FKs `room_id`/`author_id` | verificadas | embeds PostgREST 200 | sí (superficie) |
| `is_eligible` | existe y certificado | **ausente** de la superficie RPC | **NO** |
| Onboarding | tablas y RPC presentes | **ausentes** | **NO** |
| `profiles.access_restricted` | presente | **ausente** | **NO** |
| `profiles.email` | presente | **ausente** | **NO** |
| `product_rules` | presente y seed | **ausente** | **NO** |
| `person_card` | presente | **ausente** | **NO** |
| `platform_settings` | presente | **ausente** | **NO** |
| Foto (`profile_photo_versions`) | presente | **ausente** | **NO** |
| RLS comportamiento anon | denegado 401/42501 | denegado 401/42501 | sí |
| Políticas RLS | certificadas en QA | **no legibles**; dependencias ausentes | **NO / UNPROVEN** |
| Grants authenticated | certificados en QA | **no legibles** | **UNKNOWN** |

## Conteos medidos

| Métrica | QA `lbab…` | Production `uvgg…` |
|---|---:|---:|
| `rooms` total | 7 | 10 |
| `rooms` activas | 1 | 10 |
| `rooms` públicas activas | 1 | no medible |
| `messages` total | 20 | 0 |
| `messages` en `principal` | 20 | 0 |
| `profiles` | 38 | 4 |
| Filas `product_rules` | 1 | tabla ausente |
| Tablas expuestas por OpenAPI | 27 | 31 |
| RPC expuestas por OpenAPI | 51 | 25 |

## Diferencias que bloquean el contrato

1. **`rooms.is_public` no existe en Production.** El adaptador hace
   `select=id,name,is_active,is_public&is_public=eq.true`; PostgREST responde
   `42703 column rooms.is_public does not exist`. `rooms.list`,
   `rooms.listMessages` y `rooms.send` fallan antes de tocar datos.
2. **`messages.username` es required en Production.** El cuerpo de
   `rooms.send` no envía `username`; si la columna sigue siendo `NOT NULL` sin
   default, el INSERT falla. La medición OpenAPI la marca required. Hay que
   verificarlo en catálogo y, si procede, retirar la obligación legacy.
3. **Faltan `messages.legacy_source` y `messages.historical_author`.** El
   `MESSAGE_SELECT` del adaptador las incluye; sin ellas toda lectura falla.
   Production tiene snapshots legacy con otros nombres (`username_snapshot`,
   `avatar_url_snapshot`, `city_snapshot`) que el contrato no lee.
4. **No hay elegibilidad.** Sin `is_eligible` ni onboarding, el gate
   `ONBOARDING_REQUIRED` no se puede evaluar y `rooms.list/listMessages/send`
   no tienen audiencia certificada.
5. **No hay `person_card`.** Sin esa RPC, el adaptador no puede construir el
   autor canónico; devolvería `NOT_CONFIRMED`.
6. **No hay `product_rules` ni `platform_settings`.** El runtime de reglas y
   las versiones legales no existen en Production.
7. **Hay 10 salas activas.** Aunque se añada `is_public`, un default `true`
   expondría las 10. La migración canónica debe dejar pública sólo
   `principal` (o el owner debe decidir otra cosa); no se puede reutilizar el
   estado QA con fixtures.

## Lo que sí coincide

- `rooms` y `messages` existen; `principal` existe y está activa.
- `messages` es un UUID con PK `id` según el artefacto de migración.
- Los embeds `messages.room_id → rooms` y `messages.author_id → profiles`
  responden 200 en PostgREST.
- `messages` ya tiene `reply_to_id`, `deleted_at`, `media_path`,
  `created_at`, `message_type`, `author_id` y el índice único legacy
  `(room_id, author_id, client_id)`.
- `anon` está denegado en ambas superficies (`42501`), coherente con el
  hardening; `service_role` lee en ambas.

## Diferencia de nombres

`principal` se llama `Principal` en QA y `Chat Principal` en Production. El
contrato usa el nombre como título de sala. No es un bloqueo funcional; es una
diferencia cosmética que el owner puede decidir mantener o normalizar. No se
modifica en esta preflight.
