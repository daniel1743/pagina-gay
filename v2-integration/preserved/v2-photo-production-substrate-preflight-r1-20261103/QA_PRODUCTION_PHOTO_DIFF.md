# QA → PRODUCTION PHOTO DIFF

```
medición:  2026-11-03T13:40:28Z
método:    PostgREST + Storage API, GET/HEAD únicamente
QA:        lbabocnkvdxjuddbaarn
Production: uvggszuvxdrdbaaedqyr
```

## 1. Resumen

| Dimensión | QA certificado | Production | Match |
|---|---|---|---|
| Buckets de Photo | 2, privados, con límites | 0 | **NO** |
| Tablas de Photo | 9 presentes | 9 ausentes | **NO** |
| RPC de Photo | 19 presentes | 0 presentes | **NO** |
| Columnas de elegibilidad en `profiles` | presentes | ausentes | **NO** |
| `blocks` | `blocker_id`, `blocked_id` | igual | **SÍ** |
| API de Storage | operativa | operativa | **SÍ** |
| Worker de Photo | operativo en QA | host no asignado | **NO** |

## 2. Delta por objeto

| Objeto | QA | Production | Clase |
|---|---|---|---|
| bucket `profile-original` | privado, 10 MB, jpeg/png/webp | ausente (`404 Bucket not found`) | `NEEDS_STORAGE_CONFIGURATION` |
| bucket `profile-blurred` | privado, 4 MB, webp/jpeg | ausente (`404 Bucket not found`) | `NEEDS_STORAGE_CONFIGURATION` |
| `profile_photo_versions` | 67 filas | ausente | `NEEDS_PROMOTION` |
| `photo_reveal_requests` | 28 filas | ausente | `NEEDS_CANONICAL_MIGRATION` (P2) |
| `photo_reveal_events` | 125 filas | ausente | `NEEDS_CANONICAL_MIGRATION` (P2) |
| `platform_settings` (`photo_rules`) | 3 filas | ausente | `NEEDS_PROMOTION` |
| `product_rules` | 1 fila | ausente | `NEEDS_CANONICAL_MIGRATION` (MORADO) |
| `profile_privacy` | 2 filas | ausente | `NEEDS_CANONICAL_MIGRATION` (MORADO) |
| `presence_leases` | 2 filas | ausente | `NEEDS_CANONICAL_MIGRATION` (MORADO) |
| `onboarding_policy_receipts` | 32 filas | ausente | `NEEDS_CANONICAL_MIGRATION` (MORADO) |
| `onboarding_completions` | 31 filas | ausente | `NEEDS_CANONICAL_MIGRATION` (MORADO) |
| `profiles.email`, `access_restricted`, `age`, `community_policy_*` | presentes | ausentes | `NEEDS_CANONICAL_MIGRATION` (MORADO) |
| `blocks` | `blocker_id`, `blocked_id`, `reason` | idéntico | `ALREADY_PRESENT` |
| `profiles` base | `id`, `username`, `display_name`, `profile_visible` | idéntico | `ALREADY_PRESENT` |

## 3. RPC

Presentes en QA y **todas ausentes** en Production:

```
photo_get_rules            photo_rules               photo_begin_upload
photo_activate             photo_cancel              photo_get_operation
photo_operation_vm         photo_set_derivative      photo_fail
photo_authorize_original   photo_request_reveal      photo_respond_reveal
photo_cancel_reveal        photo_revoke_reveal       photo_list_reveal_requests
is_eligible                person_card               current_policy_version
app_get_rules
```

`photo_get_rules`, `photo_rules`, `photo_begin_upload`, `photo_activate`,
`photo_cancel`, `photo_get_operation` pertenecen al núcleo P1.
`photo_set_derivative` y `photo_fail` son de servicio.
`photo_authorize_original` y las RPC `*_reveal` dependen del sustrato P2
(elegibilidad / persona), que es de MORADO.

## 4. Consecuencia

Promover sólo P1 deja:

- subida privada a `profile-original`: **funciona**;
- worker: `processing → ready` con derivado en `profile-blurred`: **funciona**;
- reemplazo/retiro de versión anterior: **funciona**;
- `/api/photo/blur` para terceros: **403 `ONBOARDING_REQUIRED`** (falta
  `is_eligible`);
- original ajeno y reveal: **denegado** (faltan `photo_authorize_original` y
  `person_card`).

Por eso el veredicto es `PARTIAL`, no `READY`: el sustrato Photo no es
autosuficiente sin P2.

## 5. Contaminación y objetos ajenos

Production contiene objetos ajenos a Photo: `advisor_sessions`, `tarot_cards`,
`media_objects`, `conversations`, `private_messages`, `opin_*`, `rooms`,
`messages`, entre otros. Se clasifican `DO_NOT_TOUCH`.

QA contiene además `qa_r1_policy_backup`, `qa_r1_room_state`, `import_ledger` y
una tabla llamada `baul_cards` (no Photo). También `DO_NOT_TOUCH`; no se
investigó su origen porque queda fuera del alcance.
