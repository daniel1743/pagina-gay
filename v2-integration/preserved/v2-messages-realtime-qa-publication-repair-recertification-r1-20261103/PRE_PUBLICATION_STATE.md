# PRE_PUBLICATION_STATE — captura previa a la mutación

**Gate:** `V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1`
**Target:** `lbabocnkvdxjuddbaarn`
**Captura:** 2026-11-03, antes de cualquier ejecución
**Fuente:** `PRE_PUBLICATION_CENSUS.json` (read-only), `PRECHECK_CAPTURE.json` del gate anterior

---

## 1. Respuestas exigidas por OBJETIVO A

| Campo | Resultado | Evidencia |
|---|---|---|
| `PUBLICATION_EXISTS` | **YES** | `notifications` aceptada por el servidor Realtime; una publication inexistente no aceptaría ninguna suscripción |
| `PUBLICATION_FOR_ALL_TABLES` | **FALSE** | Si fuera `FOR ALL TABLES`, toda tabla sería miembro; `messages` y otras 25 tablas fueron rechazadas |
| `MESSAGES_ALREADY_MEMBER` | **FALSE** | `messages` rechazada en `INSERT` sin filtro, con filtro `room_id=eq.principal`, `event: '*'` y `UPDATE` |
| `EXISTING_MEMBERS` (funcional) | **`{public.notifications}`** | Única tabla aceptada entre las 27 sondeadas |

## 2. Método y límite de evidencia

No existe canal SQL de catálogo hacia QA (ver §4). La captura usa el servidor
Realtime como oráculo de pertenencia: una suscripción `postgres_changes` se
acepta sólo si la tabla es miembro de la publication consumida por Realtime.
El frame autoritativo es el `system` posterior al `phx_join` (el join responde
`ok` de forma optimista).

Las 26 tablas rechazadas devuelven **exactamente un mismo shape de error**:

```text
Unable to subscribe to changes with given parameters. Please check Realtime is
enabled for the given connect parameters: [event: INSERT, schema: public,
table: <t>, filters: [], select: nil]
```

No se observaron errores distintos (p. ej. de primary key), por lo que el
rechazo es de pertenencia a publication, no de forma de tabla.

## 3. Censo de 27 tablas (read-only)

| Tabla | Miembro funcional |
|---|---|
| `notifications` (control) | **YES** |
| `messages` | **NO** |
| `baul_cards` | NO |
| `blocks` | NO |
| `conversation_members` | NO |
| `conversations` | NO |
| `import_ledger` | NO |
| `onboarding_completions` | NO |
| `onboarding_policy_receipts` | NO |
| `opin_comments` | NO |
| `opin_posts` | NO |
| `photo_reveal_events` | NO |
| `photo_reveal_requests` | NO |
| `platform_settings` | NO |
| `presence_leases` | NO |
| `private_message_receipts` | NO |
| `private_messages` | NO |
| `private_requests` | NO |
| `product_rules` | NO |
| `profile_photo_versions` | NO |
| `profile_privacy` | NO |
| `profiles` | NO |
| `qa_r1_policy_backup` | NO |
| `qa_r1_room_state` | NO |
| `reports` | NO |
| `rooms` | NO |
| `user_preferences` | NO |

`notifications` se mantiene únicamente como control positivo read-only; no se
modifica.

## 4. Canal de ejecución disponible

| Canal | Estado | Por qué no sirve |
|---|---|---|
| PostgREST (`/rest/v1`) | disponible | sólo DML/RPC; no ejecuta DDL (`service_role` tampoco) |
| Management API (`/v1/projects/{ref}/database/query`) | **sin credencial** | requiere PAT; no hay `SUPABASE_ACCESS_TOKEN` en el entorno ni en `.env.qa-temp.local` |
| `psql` directo | **sin credencial** | no hay contraseña de base de QA. `SUPABASE_DB_PASSWORD` sólo existe en `.env.qa.local.LEGACY_QA_DO_NOT_USE` (proyecto legacy `tjigzcyoogmvdkivypym`, prohibido) |
| Supabase CLI | autenticado, pero **sin acceso a QA** | `supabase projects list` devuelve 3 proyectos de otra cuenta; `lbabocnkvdxjuddbaarn` no aparece. `db push` es migraciones y no está autorizado |
| SQL Editor del proyecto QA | **disponible para el Owner** | canal usado en el precedente `V2_QA_CHAT_OPIN_FOUNDATION_REMOTE_REPAIR_R1` y en `CH01_B01` |

**Conclusión:** el preflight lógico pasa, pero el agente no dispone de canal
DDL hacia QA. No se intentó ningún workaround (no se probaron contraseñas, no
se extrajeron credenciales, no se usó `db push`, no se creó migración).

## 5. Invariantes QA antes de la mutación

| Métrica | Valor |
|---|---|
| `messages` total | 500 |
| `messages` en `principal` | 500 |
| `import_batch` | `principal500-qa-retry-r1-20261103-1210` |
| Replies | 33 |
| Duplicados `legacy_message_id` | 0 |
| `rooms` | 7 (`principal` única activa/pública) |
| `profiles` | 36 |
| `notifications` | 23 |
| `profile_photo_versions` | 66 |
| `private_messages` | 11 |
| `reports` | 2 |
| `opin_posts` / `opin_comments` | 0 / 0 |

## 6. Decisión

```text
PUBLICATION_EXISTS             = YES
PUBLICATION_FOR_ALL_TABLES     = FALSE
MESSAGES_ALREADY_MEMBER        = FALSE
EXISTING_MEMBERS_FUNCTIONAL    = [public.notifications]
PREFLIGHT_GATE                 = PASS
EXECUTION_CHANNEL              = OWNER_SQL_EDITOR (agent has no DDL channel)
PUBLICATION_WRITE              = NOT_YET_PERFORMED
```
