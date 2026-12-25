# PRECHECK — READ ONLY

**Gate:** `V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1`
**Fecha:** 2026-11-03
**Destino:** `lbabocnkvdxjuddbaarn`

---

## 1. Guard de destino

| Comprobación | Valor | OK |
|---|---|---|
| `VITE_SUPABASE_URL` (`.env.qa-temp.local`) | `https://lbabocnkvdxjuddbaarn.supabase.co` | ✔ |
| Claim `ref` de `VITE_SUPABASE_ANON_KEY` | `lbabocnkvdxjuddbaarn` | ✔ |
| Claim `ref` de `SUPABASE_SERVICE_ROLE_KEY` | `lbabocnkvdxjuddbaarn` | ✔ |
| Claim `role` del service key | `service_role` | ✔ |
| Production ref en URL | **NO** | ✔ |
| Production ref usada como constante de rechazo | `uvggszuvxdrdbaaedqyr` | ✔ |

Harness con guard duro: aborta si la URL o cualquier JWT no apunta a la ref QA
o si aparece la ref de Production (`tools/qa-precheck-readonly.mjs`,
`tools/qa-snapshot.mjs`, `tools/qa-realtime-cert.mjs`).

## 2. Existencia y foundation

| Comprobación | Resultado |
|---|---|
| `public.messages` existe | YES (PostgREST OpenAPI 200) |
| Sala `principal` existe | YES, `is_active=true`, `is_public=true` |
| Salas totales | 7 (1 activa: principal; 6 legacy QA inactivas) |
| Principal operational gate | `V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1` = PASS 63/63 |
| `messages` count | 500 |
| `profiles` count | 36 |
| `rooms` count | 7 |
| `import_ledger` count | 500 |
| `profile_photo_versions` count | 66 |
| `onboarding_completions` count | 30 |
| `onboarding_policy_receipts` count | 32 |
| `notifications` count | 23 |
| `private_messages` count | 11 |
| `reports` count | 2 |
| `opin_posts` / `opin_comments` | 0 / 0 |

## 3. Principal500 histórico (read-only)

| Métrica | Valor |
|---|---|
| Filas totales | 500 |
| Filas en `principal` | 500 |
| Filas con `import_batch` | 500 |
| `import_batch` | `principal500-qa-retry-r1-20261103-1210` |
| Replies (`reply_to_id`) | 33 |
| Duplicados `legacy_message_id` | 0 |
| Filas marcadas como fixture realtime | 0 |

## 4. Estado de publication (captura)

| Campo | Resultado |
|---|---|
| Método directo (`pg_publication_tables`) | **NO DISPONIBLE** |
| Razón | No hay `SUPABASE_DB_PASSWORD` de QA ni PAT con acceso al proyecto; el CLI está autenticado en otra cuenta. Precedente: `V2_QA_CHAT_OPIN_MIGRATION_FOUNDATION_REMOTE_REPAIR_R1` §5. |
| Método usado | Sonda funcional Realtime `postgres_changes` + control positivo (`notifications`) |
| `messages` en `supabase_realtime` | **NO** (`PUBLICATION_MATRIX.json`) |
| Publication existe y funciona | YES (control `notifications` aceptado) |

> El `phx_join` responde `ok` antes de validar; la validación real es el frame
> `system` posterior. Se registró ambos.

## 5. Estado de RLS (captura)

Sin acceso directo a `pg_policies`. Captura funcional y por fuente aplicada:

| Comprobación | Resultado |
|---|---|
| SELECT autenticado sobre `messages` (actor sintético) | HTTP 200, 1 fila |
| INSERT anónimo | HTTP 401 (denegado) |
| Policy SELECT aplicada (`messages_select_public`) | `to authenticated`, `deleted_at is null`, room `is_active and is_public` (foundation owner one-paste §RLS) |
| Policy INSERT aplicada (`messages_insert_author`) | `to authenticated`, `author_id = auth.uid()`, `legacy_source is null`, `historical_author is null`, `is_eligible(auth.uid())`, room activa/pública |

## 6. Salida del precheck

```text
TARGET_REF                    = lbabocnkvdxjuddbaarn
public.messages EXISTS        = YES
Principal room EXISTS         = YES
Principal operational gate    = CERTIFIED
messages publication state    = CAPTURED (NOT MEMBER)
messages RLS state            = CAPTURED (functional + source)
profiles count                = 36
messages count                = 500
Principal500 historical batch = PRESERVED
MESSAGES_PUBLICATION_PRESENT  = NO
ACTION                        = STOP (no add in this gate)
```
