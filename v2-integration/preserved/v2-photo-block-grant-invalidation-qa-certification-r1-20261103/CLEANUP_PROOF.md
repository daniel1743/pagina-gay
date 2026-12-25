# CLEANUP PROOF — limpieza selectiva y verificación

```
run: 20261103162900
modo: borrado sólo por IDs sintéticos; sin TRUNCATE, sin borrado genérico
```

## 1. Orden ejecutado

| # | Paso | Filtro | HTTP | Filas |
|---:|---|---|---:|---:|
| 1 | `photo_reveal_events` | `request_id in (3 sintéticas)` | 200 | 11 |
| 2 | `photo_reveal_events` | `actor_profile_id in (A,B,C)` | 200 | 0 (ya cubiertos) |
| 3 | `photo_reveal_requests` | owner o viewer en (A,B,C) | 200 | 3 |
| 4 | `blocks` | blocker o blocked en (A,B,C) | 200 | 0 (los quitó unblock) |
| 5 | Storage `profile-original` | path exacto de A | 200 | 1 objeto |
| 6 | Storage `profile-blurred` | path exacto del derivado | 200 | 1 objeto |
| 7 | `onboarding_completions` | `user_id in (A,B,C)` | 200 | 3 |
| 8 | `onboarding_policy_receipts` | `user_id in (A,B,C)` | 200 | 3 |
| 9 | `notifications` | `user_id` o `actor_id` en (A,B,C) | 200 | 0 |
| 10 | `profile_photo_versions` | `profile_id in (A,B,C)` | 200 | 3 |
| 11 | `profiles` | `id in (A,B,C)` | 200 | 3 |
| 12 | `auth.users` | DELETE por id, uno a uno | 200 ×3 | 3 |

El orden respeta FKs: eventos → solicitudes → bloques → Storage → onboarding →
versiones → perfiles → auth.

## 2. Verificación posterior

| Comprobación | Resultado |
|---|---|
| `profiles` sintéticos | **0** |
| `profile_photo_versions` sintéticas | **0** |
| `photo_reveal_requests` sintéticas | **0** |
| `photo_reveal_events` sintéticos | **0** |
| `blocks` sintéticos | **0** |
| `onboarding_policy_receipts` sintéticas | **0** |
| `onboarding_completions` sintéticas | **0** |
| `notifications` sintéticas | **0** |
| Objetos en `profile-original` bajo el prefijo de A | **0** |
| Objetos en `profile-blurred` bajo el prefijo de A | **0** |
| `GET /auth/v1/admin/users/<A,B,C>` | **404 / 404 / 404** |

```
SYNTHETIC_DB_ROWS           = 0
SYNTHETIC_STORAGE_OBJECTS   = 0
SYNTHETIC_GRANTS            = 0
SYNTHETIC_BLOCKS            = 0
AUTH_USERS_REMAINING        = 0
CLEANUP                     = PASS
```

## 3. Datos ajenos

La auditoría por hash (`UNRELATED_DATA_AUDIT.md`) confirma que las 8 tablas
relevantes y el listado de Storage están idénticos antes y después. No se tocó
ningún fixture previo: los 36 perfiles y 66 versiones preexistentes siguen
exactamente igual.

## 4. Incidencias de limpieza durante la fase de ejecución

Transparencia sobre las pasadas previas al run canónico:

- La primera pasada abortó en el PUT del cliente (RLS ausente). El `finally`
  borró sus 3 usuarios, 3 perfiles y 1 versión; no había objetos todavía.
- Una segunda pasada llegó a procesar el derivado, pero un bug de lectura del
  harness dejó sin borrar `blurred.webp`. Ese objeto se eliminó manualmente,
  se verificó el prefijo vacío y se corrigió el harness.
- El run canónico usa el harness corregido y deja 0 filas y 0 objetos.

No se usó ningún borrado masivo para "arreglar" el estado: cada eliminación fue
por path o por ID sintético.
