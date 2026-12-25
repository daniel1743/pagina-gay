# PHOTO SCHEMA RECON

```
medición: 2026-11-03T13:40:28Z
fuente:   OpenAPI PostgREST + HEAD count=exact (service_role)
```

No se leyó el contenido de ninguna fila. Sólo existencia, columnas y conteos.

## 1. Tablas del pipeline

| Tabla | QA | Production | QA filas | Clase |
|---|---|---|---:|---|
| `profile_photo_versions` | presente | **ausente** | 67 | `NEEDS_PROMOTION` |
| `photo_reveal_requests` | presente | **ausente** | 28 | `NEEDS_CANONICAL_MIGRATION` (P2) |
| `photo_reveal_events` | presente | **ausente** | 125 | `NEEDS_CANONICAL_MIGRATION` (P2) |
| `platform_settings` | presente | **ausente** | 3 | `NEEDS_PROMOTION` |
| `product_rules` | presente | **ausente** | 1 | `NEEDS_CANONICAL_MIGRATION` (MORADO) |
| `profile_privacy` | presente | **ausente** | 2 | `NEEDS_CANONICAL_MIGRATION` (MORADO) |
| `presence_leases` | presente | **ausente** | 2 | `NEEDS_CANONICAL_MIGRATION` (MORADO) |
| `onboarding_policy_receipts` | presente | **ausente** | 32 | `NEEDS_CANONICAL_MIGRATION` (MORADO) |
| `onboarding_completions` | presente | **ausente** | 31 | `NEEDS_CANONICAL_MIGRATION` (MORADO) |
| `profiles` | presente | presente | 38 | ver §3 |
| `blocks` | presente | presente | 0 | `ALREADY_PRESENT` |

## 2. `profile_photo_versions` (QA)

Columnas observadas:

```
id, profile_id, version_no, state,
original_bucket, original_path, original_mime, original_bytes,
blurred_bucket, blurred_path, blurred_bytes,
created_at, ready_at, retired_at, process_error
```

Cubre lo que el pipeline certificado necesita:

| Requisito | Columna / invariante |
|---|---|
| registro del original | `original_bucket`, `original_path`, `original_mime`, `original_bytes` |
| registro del derivado | `blurred_bucket`, `blurred_path`, `blurred_bytes` |
| estado de procesamiento | `state` (`pending_upload` → `processing` → `ready` / `failed` / `retired`) |
| reemplazo / retiro | `retired_at`, `version_no` |
| error de procesamiento | `process_error` |
| autorización del dueño | `profile_id` + RPC + policy de bucket |

Invariantes certificadas en QA (paquete `V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1`):

- `ready_requires_derivative`: no existe `ready` sin `blurred_path`.
- `profile_photo_one_ready`: una sola versión `ready` por perfil.
- `profile_photo_one_inflight`: una sola versión en vuelo por perfil.
- reemplazo retira la versión anterior y invalida sus grants.
- `failed` no publica original.

## 3. `profiles` — delta de columnas

QA:

```
access_restricted, age, age_rule_version, bio, city,
community_policy_accepted_at, community_policy_version,
created_at, display_name, email, id, is_guest,
profile_visible, updated_at, username
```

Production:

```
age_range, availability, avatar_url, bio, city, comuna, created_at,
display_name, id, intention, interests, is_active, is_guest, is_premium,
last_seen_at, profile_role, profile_visible, pronouns, role, updated_at,
username, verified, verified_state
```

Faltan en Production y son dependencias de Photo/eligibility:

```
email, access_restricted, age, age_rule_version,
community_policy_accepted_at, community_policy_version
```

Columnas de Production que **no** son de Photo (`age_range`, `comuna`,
`intention`, `interests`, `is_premium`, `pronouns`, `verified*`, …) se clasifican
`DO_NOT_TOUCH`.

## 4. `blocks`

Mismas columnas en ambos:

```
blocker_id, blocked_id, created_at, reason
```

`ALREADY_PRESENT`. La invalidación de grants por bloqueo puede apoyarse en esta
tabla cuando P2 esté promovido; no requiere migración de esquema.

## 5. `platform_settings` / `photo_rules`

QA tiene `platform_settings` con 3 filas y columnas `key`, `value`,
`updated_at`. El paquete P1 siembra `photo_rules` con revisión `2026-10-28`
(7 campos), que es lo que el pipeline certificado usa.

Production no tiene `platform_settings`.

## 6. Contaminación

Production tiene 31 tablas, de las cuales 20 son ajenas a Photo
(`advisor_sessions`, `tarot_cards`, `media_objects`, chat, OPIN, etc.).
`DO_NOT_TOUCH`.

QA tiene 27 tablas; además de las de Photo aparecen `qa_r1_policy_backup`,
`qa_r1_room_state`, `import_ledger` y `baul_cards`. Ninguna se toca.
