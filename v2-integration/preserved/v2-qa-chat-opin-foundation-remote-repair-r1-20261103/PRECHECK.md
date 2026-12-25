# PRECHECK — V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_REMOTE_REPAIR_R1

- **Fecha:** 2026-11-03
- **Naturaleza:** solo lectura. El agente no ejecutó ninguna mutación.

## 1. Verificación del artefacto

| Campo | Valor |
|---|---|
| Archivo | `preserved/qa-chat-opin-migration-foundation-r1-20261031/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql` |
| SHA-256 esperado | `e9f42067f4897679b959837e9f91c5630f639f63547a3e052893c18e9c11ac22` |
| SHA-256 calculado (`sha256sum`) | `e9f42067f4897679b959837e9f91c5630f639f63547a3e052893c18e9c11ac22` |
| Resultado | **MATCH** |
| Tamaño / líneas | 77.886 bytes / 1.710 líneas |

No se reconstruyó el SQL, no se creó una variante y no se cambió el hash.

## 2. Identidad del destino

| Comprobación | Resultado |
|---|---|
| URL QA (`VITE_SUPABASE_URL`) | `https://lbabocnkvdxjuddbaarn.supabase.co` |
| Claim `ref` del JWT (`service_role`) | `lbabocnkvdxjuddbaarn` |
| Claim `role` | `service_role` |
| Production ref | `uvggszuvxdrdbaaedqyr` |
| `TARGET_PROJECT != PRODUCTION_PROJECT` | **YES** |

## 3. Estado residual previo (PostgREST, read-only)

| Tabla | Filtro | Conteo |
|---|---|---|
| `messages` | `import_batch = fixtures-r1-messages` | 20 |
| `opin_posts` | `import_batch = fixtures-r1-opin` | 10 |
| `opin_comments` | `import_batch = fixtures-r1-comments` | 2 |
| `import_ledger` | `import_batch like fixtures-r1%` | 32 |
| `onboarding_policy_receipts` | `user_id in (U1, U2)` | 0 |

Estado residual: **20 / 10 / 2 / 32 / 0**, exactamente el que exige la etapa 0
del artefacto.

## 4. Guardas de la etapa 0 (contrato del repair)

| Guarda | Estado |
|---|---|
| `public.onboarding_completions` existe | YES |
| `public.auth_identity_links` ausente (marca de Production) | YES — PostgREST `PGRST205` / HTTP 404 |
| `public.onboarding_policy_receipts` existe | YES |
| `messages` columnas legacy (`legacy_source`, `legacy_message_id`, `historical_author`, `reply_to_id`) | 4/4 |
| `opin_posts` columnas legacy (`legacy_source`, `legacy_post_id`, `is_historical`, `expires_at`) | 4/4 |
| `import_ledger` existe | YES |
| `opin_comments` existe | YES |

## 5. Canal SQL

| Canal | Estado |
|---|---|
| `psql` con DB password de QA | **UNAVAILABLE** — no existe `SUPABASE_DB_PASSWORD` de QA |
| PAT con acceso al proyecto QA | **UNAVAILABLE** — `SUPABASE_ACCESS_TOKEN` ausente; CLI autenticado en otra cuenta |
| SQL Editor (Owner) | **DISPONIBLE** — camino elegido (Opción 2) |

El único `SUPABASE_DB_PASSWORD` presente en el repo pertenece al QA retirado
`tjigzcyoogmvdkivypym` y está marcado `DO_NOT_USE`; no se usó.

## 6. Mutaciones del agente

```text
QA_CHANGED        = NO (antes de la ejecución del Owner)
PRODUCTION_CHANGED = NO
REPAIR_EXECUTED   = NO (por el agente)
```
