# LIFECYCLE PRODUCTION TRUTH

```
fuente: contrato canónico P1 + QA certificado 2026-11-03
regla:  Production NO hereda supuestos. Sólo hereda contrato.
```

Este documento fija lo que Production **puede** y **no puede** asumir sobre la
vida de una foto. Cada afirmación está respaldada por SQL/trigger del candidato
canónico y por comportamiento medido en QA.

## 1. Estados

```
pending_upload ──► processing ──► ready ──► retired
       │                │
       └──► failed ◄────┘
```

| Estado | Significado | Presentable | Autorizable (original) |
|---|---|---|---|
| `pending_upload` | fila creada, objeto aún no subido | NO | NO |
| `processing` | original subido, derivado pendiente | NO | NO |
| `ready` | derivado escrito y fila promovida | **SÍ** | **SÍ** (con grant) |
| `failed` | error de procesamiento; no publica original | NO | NO |
| `retired` | dejó de ser la foto activa | NO | NO |

Invariantes:
- `profile_photo_one_ready` — índice único parcial: **una sola** versión `ready`
  por perfil.
- `profile_photo_one_inflight` — una sola versión en vuelo por perfil.
- `ready` exige `blurred_path` (no existe `ready` sin derivado).

## 2. Reemplazo — contrato real

Secuencia exacta (una sola sentencia en `photo_set_derivative`, ejecutada por el
worker con `service_role`):

```
1. nueva versión llega a processing
2. worker escribe el derivado en profile-blurred
3. photo_set_derivative(v_new, blurred_path, bytes):
     a. retira la versión ready anterior  → state='retired', retired_at=now()
     b. promueve la nueva                  → state='ready', ready_at=now()
   en la MISMA sentencia
```

Consecuencias inmediatas (no diferidas):

| Hecho | Efecto | Momento |
|---|---|---|
| Versión anterior `retired` | `retired_at` seteado | inmediato |
| Grants de la versión anterior | `state='invalidated'`, `invalidated_reason='photo_replaced'`, `decided_at=now()`, `revision+1` (trigger `photo_invalidate_on_version_retire`) | inmediato |
| `photo_authorize_original` sobre la anterior | `NOT_AUTHORIZED` (exige `state='ready'` + grant `granted` vigente + sin bloqueo + viewer elegible) | inmediato |
| `/api/photo/original` ajeno sobre la anterior | 403, **0 firmas** | inmediato |
| `/api/photo/blur` sobre la anterior | 404 (`row.state !== 'ready'`) | inmediato |
| `person_card` / `photo_operation_vm` | presentan únicamente la versión `ready` | inmediato |
| Request nuevo sobre la anterior | `PHOTO_VERSION_CHANGED` | inmediato |
| Grant nuevo | **no se hereda**: cada request está atado a `photo_version_id` | por diseño |

## 3. Lo que Production NO puede asumir

| Supuesto prohibido | Realidad certificada |
|---|---|
| "La versión antigua expira sola" | **NO existe expiración de versiones.** No hay columna de TTL, ni job, ni RPC. `retired` es terminal hasta acción del operador. |
| "El sistema purga versiones retiradas" | **NO.** La única purga física es `--purge-retired`, opt-in del operador, con `--profile`. |
| "El derivado borroso se borra al retirar" | **NO.** El derivado se **conserva siempre**; el planner no lo planifica nunca. |
| "La URL firmada se revoca al reemplazar/bloquear" | **NO.** Una URL firmada emitida antes sigue válida hasta su TTL (`PHOTO_SIGN_TTL_SECONDS = 30 s`). Es una capacidad de Storage, no un grant revocable. |
| "El borrado en Storage es inmediato" | **NO.** Visibilidad eventual: en QA, tras un DELETE 200, un GET siguió devolviendo bytes ~37 s. El retiro en DB es inmediato. |
| "El grant caducado pasa a `expired` solo" | **NO.** `expires_at` se aplica de forma **perezosa** en la autorización; no hay writer del estado `expired`. |
| "La foto nueva hereda el grant de la anterior" | **NO.** Certificado: `NEW_PHOTO_GRANT_INHERITED = NO`. |

## 4. Bloqueo — contrato real

Certificado en QA (`PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFIED`, 20/20):

| Caso | Resultado |
|---|---|
| Baseline sin grant | DENY |
| Con grant vigente | ALLOW |
| Dueño bloquea al viewer | grant invalidado; acceso denegado |
| Viewer bloquea al dueño | grant invalidado; acceso denegado |
| Desbloquear | **no resucita** el grant |
| Grant nuevo tras desbloquear | permitido |
| Actor no relacionado | aislado |

Ventana residual nombrada: una URL firmada emitida **antes** del bloqueo puede
servir bytes hasta su TTL (≤ 30 s). Después: 400. No se cambió el contrato.

## 5. Ciclo de autorización (por qué el original antiguo no se sirve)

`photo_authorize_original` exige simultáneamente:

1. versión `state = 'ready'` (una versión `retired` falla aquí);
2. request del viewer para **esa** versión con `state = 'granted'`;
3. no expirado (`expires_at > now()`; TTL por defecto 7 días);
4. sin bloqueo entre dueño y viewer;
5. viewer elegible (`is_eligible`).

El servidor firma con `service_role` **sólo después** de que la autorización
devuelve ok. Por eso un grant viejo no produce nuevas firmas.

## 6. Lectura correcta para operaciones

- **Retirar una foto no borra bytes.** Retirar = dejar de autorizar/presentar.
- **Borrar bytes no cambia la autorización.** La autorización ya está denegada
  por estado; el borrado es higiene de Storage.
- **No hay "esperar a que caduque".** No hay caducidad de versión: si se quiere
  liberar espacio, es una decisión operativa explícita.
- **El usuario que ve una foto en el momento exacto del reemplazo** puede
  conservar los bytes ya entregados (su navegador) o una URL firmada ≤ 30 s.
  Ningún sistema con URLs firmadas puede revocar eso sin invalidar el objeto.

## 7. Verificación en Production (diseño)

Ver `PRODUCTION_VERIFICATION_PLAN.md`. La lifecycle truth se comprueba con:
`retired` + `retired_at`, una sola `ready`, grant `invalidated`/`photo_replaced`,
authorize `NOT_AUTHORIZED`, blur 404, y **ventana residual ≤ 30 s medida y
documentada**, no "fallo".
