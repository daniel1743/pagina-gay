# PHOTO RPC RECON

```
medición: 2026-11-03T13:40:28Z
fuente:   OpenAPI PostgREST, claves de /rpc/* (service_role)
```

Inventario de funciones expuestas por PostgREST. No se invocó ninguna RPC.

## 1. Totales

| Métrica | QA | Production |
|---|---:|---:|
| RPC totales | 53 | 25 |
| RPC del set Photo (19) | **19** | **0** |
| RPC del set Photo ausentes | 0 | 19 |

Production expone 25 RPC, todas ajenas a Photo (`advisor_session_*`,
`private_*`, `notification*`, `r25_safe_*`, `opin*`, conversaciones).
`DO_NOT_TOUCH`.

## 2. Set Photo certificado

| # | RPC | QA | Production | Capa | Owner |
|---:|---|---|---|---|---|
| 1 | `photo_get_rules` | ✓ | ✗ | P1 | SCOTTX |
| 2 | `photo_rules` | ✓ | ✗ | P1 | SCOTTX |
| 3 | `photo_begin_upload` | ✓ | ✗ | P1 | SCOTTX |
| 4 | `photo_activate` | ✓ | ✗ | P1 | SCOTTX |
| 5 | `photo_cancel` | ✓ | ✗ | P1 | SCOTTX |
| 6 | `photo_get_operation` | ✓ | ✗ | P1 | SCOTTX |
| 7 | `photo_operation_vm` | ✓ | ✗ | P1 | SCOTTX |
| 8 | `photo_set_derivative` | ✓ | ✗ | P1 (servicio) | SCOTTX |
| 9 | `photo_fail` | ✓ | ✗ | P1 (servicio) | SCOTTX |
| 10 | `photo_authorize_original` | ✓ | ✗ | P2 | MORADO (dependencia) |
| 11 | `photo_request_reveal` | ✓ | ✗ | P2 | MORADO (dependencia) |
| 12 | `photo_respond_reveal` | ✓ | ✗ | P2 | MORADO (dependencia) |
| 13 | `photo_cancel_reveal` | ✓ | ✗ | P2 | MORADO (dependencia) |
| 14 | `photo_revoke_reveal` | ✓ | ✗ | P2 | MORADO (dependencia) |
| 15 | `photo_list_reveal_requests` | ✓ | ✗ | P2 | MORADO (dependencia) |
| 16 | `is_eligible` | ✓ | ✗ | P2 | MORADO |
| 17 | `person_card` | ✓ | ✗ | P2 | MORADO |
| 18 | `current_policy_version` | ✓ | ✗ | P2 | MORADO |
| 19 | `app_get_rules` | ✓ | ✗ | P2 | MORADO |

## 3. RPC observadas en QA fuera del set certificado (no se inventan)

QA expone además, y **no** forman parte del contrato Photo certificado:

```
photo_reveal_vm
current_age_rule_version
onboarding_accept_policy_age, onboarding_complete, onboarding_get_state,
onboarding_requirement_state
presence_heartbeat, presence_join, presence_leave
safety_block, safety_blocked_between, safety_list_blocked, safety_report,
safety_report_status, safety_unblock
requests_send, requests_list, requests_cancel, requests_respond, requests_vm
private_chat_*
```

`photo_reveal_vm` existe en QA pero no está en el set de 19. Se registra como
observación; no se promueve sin una certificación propia.

## 4. Firma y contrato del núcleo P1

Tomado del candidato **no aplicado**
`preserved/v2-photo-production-promotion-preflight-r1-20261102/PHOTO_CORE_PRODUCTION_CANDIDATE.sql`
(SHA `82b3c036…9fc2`):

| RPC | Firma | Ejecuta |
|---|---|---|
| `photo_get_rules()` | sin args | `authenticated`, `service_role` |
| `photo_rules()` | sin args | `authenticated`, `service_role` |
| `photo_begin_upload(integer, text)` | bytes, mime | `authenticated`, `service_role` |
| `photo_activate(uuid, uuid, text)` | op, mutation id, mime? | `authenticated`, `service_role` |
| `photo_cancel(uuid, text)` | op, razón | `authenticated`, `service_role` |
| `photo_get_operation(uuid)` | op id | `authenticated`, `service_role` |
| `photo_operation_vm(public.profile_photo_versions)` | composite | nadie (interna) |
| `photo_set_derivative(uuid, text, integer)` | op, path, bytes | sólo `service_role` |
| `photo_fail(uuid, text)` | op, razón | sólo `service_role` |

`public`, `anon` y — donde corresponde — `authenticated` tienen `revoke all`
explícito sobre estas funciones.

## 5. Consecuencia de promover sólo P1

Sin las RPC P2:

- `photo_begin_upload` → `photo_activate` → worker → `photo_set_derivative`
  funcionan contra los buckets nuevos;
- `photo_get_operation` devuelve estado propio (`pending_upload` /
  `processing` / `ready` / `failed` / `retired`);
- `photo_authorize_original` **no existe** → ningún tercero recibe grant;
- `/api/photo/blur` cae en `403 ONBOARDING_REQUIRED` porque `is_eligible` no
  existe;
- reveal: `404` de función ausente.

Es decir: **subida y procesamiento sí; exhibición a terceros no**.

## 6. Contaminación

Las 25 RPC de Production y las 34 RPC de QA fuera del set Photo son
`DO_NOT_TOUCH`. En particular `rooms`, `messages`, `advisor_*`, `private_*`,
`requests_*`, `safety_*`, `presence_*` y `onboarding_*` pertenecen a otros
frentes (MORADO / Principal / Chat) y no se modifican ni se reutilizan.
