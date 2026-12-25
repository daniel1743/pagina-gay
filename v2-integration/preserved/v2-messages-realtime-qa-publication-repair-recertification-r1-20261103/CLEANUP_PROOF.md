# CLEANUP PROOF — fixtures sintéticos y residuales

**Gate:** `V2_MESSAGES_REALTIME_QA_PUBLICATION_REPAIR_AND_RECERTIFICATION_R1`
**Target:** `lbabocnkvdxjuddbaarn` (QA)
**Corrida certificada:** `rtrecert-20261103-fdbc94` (2 mensajes)
**Corrida diagnóstica:** `rtrecert-20261103-5926a5` (2 mensajes)

---

## 1. Inventario — corrida certificada (contrato filtrado)

| Tipo | Id | Origen |
|---|---|---|
| Mensaje `msg1` | `45ff77dd-5be1-433f-ad3c-7a4d916068ba` | INSERT canónico (actor A) |
| Mensaje `msg2` | `56184ce1-cd8e-425a-a5a5-93473c3584cd` | INSERT canónico (actor A) |
| Usuario B (listener) | `e79b3d2f-a2db-4fc7-a207-a73950ad34ca` | Auth admin |
| Usuario A (sender) | `4c24880c-ae5d-48de-9300-223fe2625d62` | Auth admin |
| Profile A | `4c24880c-ae5d-48de-9300-223fe2625d62` | REST (soporte de elegibilidad) |
| Photo version A | `1d01814e-c4ef-4429-bb78-8d884e7d9b30` | REST (soporte de elegibilidad) |
| Onboarding A | `4c24880c-ae5d-48de-9300-223fe2625d62` | REST (soporte de elegibilidad) |
| Policy receipt A | `4c24880c-ae5d-48de-9300-223fe2625d62` | REST (soporte de elegibilidad) |

Total mensajes sintéticos en la corrida certificada: **2** (límite: 2).

## 2. Inventario — corrida diagnóstica sin filtro

| Tipo | Id |
|---|---|
| Mensaje `msg1` | `b9680a7d-2785-4911-bcdd-e46e36f056a8` |
| Mensaje `msg2` | `41a27e40-68db-4f4e-b3fe-1c8c9dce6df8` |
| Usuario B | `d5423bd4-2487-4f41-8167-9838ca2c72ab` |
| Usuario A | `6d00576e-8453-47f0-af2b-b5e50122aefb` |
| Photo version A | `280daa85-827b-4af7-8b7b-b54ab2ed2923` |

## 3. Probes de diagnóstico (usuarios temporales)

Cada corrida de `qa-filter-auth-probe.mjs` creó **un** usuario y lo eliminó:

| Usuario | Eliminación | Relectura |
|---|---|---|
| `a3c29559-daaa-45cb-939d-59148de991e4` | `200` | `404` |
| `04ff1c1a-3941-4e82-80c9-3d8e9711efb8` | `200` | `404` |
| `e7bb9572-da28-4491-a486-511130d8242b` | `200` | `404` |

Los probes anónimos (`qa-filter-probe.mjs`, `qa-filter-control-probe.mjs`) no
crean usuarios ni filas.

## 4. Eliminación por id exacto

| Objeto | Operación | Resultado |
|---|---|---|
| `messages id in (msg1, msg2)` (certificada) | `DELETE … return=representation` | `200`, `deleted = 2` |
| `messages id in (msg1, msg2)` (diagnóstica) | `DELETE … return=representation` | `200`, `deleted = 2` |
| Usuarios A y B (ambas corridas) | `auth/v1/admin/users/<id>` DELETE | `200` cada uno |
| Profile A | `profiles?id=eq.<id>` DELETE | ejecutado (REST) |
| Photo version A | `profile_photo_versions?id=eq.<id>` DELETE | ejecutado (REST) |
| Onboarding A | `onboarding_completions?user_id=in.(…)` DELETE | ejecutado (REST) |
| Policy receipt A | `onboarding_policy_receipts?user_id=eq.<id>` DELETE | ejecutado (REST) |

## 5. Verificación independiente posterior (read-only)

Consulta directa a QA después de las corridas:

```text
messages?select=id&id=in.(4 fixtures)                    -> []
profile_photo_versions?select=id&id=in.(2 photos)        -> []
profiles?select=id&id=in.(4 users)                       -> []
onboarding_completions?select=user_id&user_id=in.(users) -> []
onboarding_policy_receipts?select=user_id&…              -> []
auth admin GET usuario B (certificada)                   -> 404
auth admin GET usuario A (certificada)                   -> 404
auth admin GET 3 usuarios de probes                      -> 404 / 404 / 404
```

Resultado del harness, además:

```text
cleanup.messages_delete      = { status: 200, deleted: 2 }   (certificada)
cleanup.messages_delete      = { status: 200, deleted: 2 }   (diagnóstica)
cleanup.messages_remaining   = 0
cleanup.profiles_remaining   = 0
cleanup.onboarding_remaining = 0
```

## 6. Residuales

```text
FIXTURE_MESSAGES_REMAINING = 0
FIXTURE_USERS_REMAINING    = 0
FIXTURE_SUPPORT_REMAINING  = 0
DOWNLOADED_ARTIFACTS       = 0
```

## 7. Conclusión

```text
CLEANUP = PASS
```

No queda ningún rastro sintético. Los snapshots before/after confirman delta 0
en todas las tablas observadas (ver `PRINCIPAL500_PROTECTION.md`).
