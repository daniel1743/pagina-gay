# PRECHECK — precondiciones antes de mutar QA

```
gate:  V2_PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFICATION_R1
modo:  READ-ONLY (qa_preflight_readonly.mjs)
at:    2026-11-03T16:11:27Z
verdict: PRECHECK_PASS
raw:   PRECHECK_RAW.json
```

## 1. Las seis precondiciones del gate

| # | Precondición | Comprobación | Valor observado | Estado |
|---:|---|---|---|---|
| 1 | `TARGET_REF = lbabocnkvdxjuddbaarn` | host de `VITE_SUPABASE_URL` y `ref` de las claves | `lbabocnkvdxjuddbaarn.supabase.co`; service_role y anon con `ref=lbabocnkvdxjuddbaarn` | **PASS** |
| 2 | `PRODUCTION_REF != TARGET_REF` | comparación literal | `uvggszuvxdrdbaaedqyr != lbabocnkvdxjuddbaarn` | **PASS** |
| 3 | `profile-original = PRIVATE` | `GET /storage/v1/bucket/profile-original` | `public: false` | **PASS** |
| 4 | `profile-blurred = PRIVATE` | `GET /storage/v1/bucket/profile-blurred` | `public: false` | **PASS** |
| 5 | `PHOTO_PIPELINE_READY = YES` | `profile_photo_versions?state=eq.ready` | 32 filas `ready` | **PASS** |
| 6 | `BLOCK/RPC CONTRACT = YES` y `GRANT CONTRACT = YES` | OpenAPI `/rest/v1/` + `photo_get_rules()` | 53 RPC; todos los necesarios presentes | **PASS** |

Si cualquiera hubiera diferido: `STOP_BEFORE_WRITE`. No ocurrió.

## 2. Inventario de RPC (OpenAPI, sin ejecutar)

Presentes y requeridos por el gate:

```
photo_begin_upload            photo_activate
photo_get_operation           photo_set_derivative
photo_request_reveal          photo_respond_reveal
photo_cancel_reveal           photo_revoke_reveal
photo_list_reveal_requests    photo_authorize_original
safety_block                  safety_unblock
is_eligible                   onboarding_accept_policy_age
onboarding_complete           current_policy_version
current_age_rule_version
```

`photo_get_rules()` → 200:

```json
{"mimeTypes":["image/jpeg","image/png","image/webp"],
 "maxBytes":10485760,"maxPixels":40000000}
```

## 3. Versiones legales vigentes

| Función | Valor |
|---|---|
| `current_policy_version()` | `2026-10-28` |
| `current_age_rule_version()` | `18_PLUS_V1` |

Usadas por `onboarding_accept_policy_age` para hacer elegibles a A/B/C.

## 4. Baseline de datos (antes de escribir)

| Tabla | Filas |
|---|---:|
| `profiles` | 36 |
| `profile_photo_versions` | 66 |
| `photo_reveal_requests` | 28 |
| `photo_reveal_events` | 125 |
| `blocks` | 0 |
| `onboarding_policy_receipts` | 32 |
| `onboarding_completions` | 30 |
| `notifications` | 23 |
| `private_requests` | 36 |
| `reports` | 2 |
| `conversations` | 6 |
| `private_messages` | 11 |

Estos valores son la referencia de la auditoría de datos ajenos
(`UNRELATED_DATA_AUDIT.md`). El run canónico terminó exactamente en los mismos
totales.

## 5. Hallazgo posterior al preflight: subida del cliente

El preflight no incluía la política de INSERT de Storage. Al ejecutar el
pipeline real se comprobó:

```
authenticated PUT profile-original/<uid>/<uuid>/original.jpg
  → 400 AccessDenied "new row violates row-level security policy"
service_role PUT misma ruta
  → 200
```

`profile_original_owner_insert` no está efectiva en QA. Se registra como
`CLIENT_UPLOAD_RLS_ABSENT_IN_QA` y se trata como desviación nombrada: la foto
se sembró con `service_role`, el resto del pipeline (processing, derivado,
`ready`) siguió el camino de producción.

No se aplicó SQL correctivo: este gate certifica, no modifica contratos.
