# BLOCK_GRANT TEST MATRIX — caso → esperado → observado

```
run: 20261103162900
foto: f3405324-1ed4-4c69-852a-6df8fd3e9ba8
```

## 1. Matriz

| # | Caso | Acción canónica | Esperado | Observado | Veredicto |
|---:|---|---|---|---|---|
| 1 | `BASELINE_DENY` | `photo_authorize_original(foto, B)` con service_role; B intenta leer Storage | Denegado, bytes 0 | 400 `NOT_AUTHORIZED`; Storage directo 400 (`application/json`, 88 B de sobre de error, 0 B de imagen) | **PASS** |
| 2 | `GRANT_ALLOW` | B `photo_request_reveal` → A `photo_respond_reveal(grant)` → authorize → firmar | Grant vivo autoriza; URL sirve el original | Request 200 `pending`; grant 200 `granted` (`expires_at` +7 d); authorize 200, 1 fila; URL firmada 200, **458 386 B**, hash == fixture | **PASS** |
| 3 | `OWNER_BLOCK_INVALIDATES` | A `safety_block(B)` | Authorize denegado de inmediato; fila invalidada; sin resurrección | authorize 400 `NOT_AUTHORIZED`; fila `invalidated` / `blocked`, rev. 3; evento `invalidate` (rev. 3); URL previa sirve hasta TTL y luego 400 | **PASS** (ventana residual nombrada) |
| 4 | `VIEWER_BLOCK_INVALIDATES` | grant nuevo; B `safety_block(A)` | La semántica canónica invalida en ambos sentidos | authorize previo 200; tras bloquear, 400; fila `invalidated/blocked`, rev. 3 | **PASS** |
| 5 | `UNBLOCK_DOES_NOT_RESURRECT_GRANT` | A `safety_unblock(B)` | El grant invalidado no revive | authorize 400; fila sigue `invalidated/blocked`, rev. 3 (sin cambio) | **PASS** |
| 6 | `NEW_GRANT_AFTER_UNBLOCK` | B pide de nuevo; A concede | Un grant **nuevo y explícito** sí autoriza | request 200 `pending`; grant 200 `granted`; authorize 200; URL 200, 458 386 B, hash correcto | **PASS** |
| 7 | `UNRELATED_ACTOR_ISOLATED` | C authorize en 3 checkpoints + Storage directo | C siempre denegado; sin bloqueos | 400 en los 3 checkpoints; Storage 400; `blocks` de C = 0 | **PASS** |

## 2. Contrato de bloqueo observado

El trigger `photo_invalidate_on_block_trg` (after insert on `blocks`) ejecuta:

```sql
update photo_reveal_requests
   set state = 'invalidated',
       invalidated_reason = 'blocked',
       decided_at = now(),
       revision = revision + 1
 where state in ('pending','granted')
   and ((owner_profile_id = new.blocker_id and viewer_profile_id = new.blocked_id)
     or (owner_profile_id = new.blocked_id and viewer_profile_id = new.blocker_id));
```

Es decir: **ambos sentidos**, tal como exige el caso 4. No hubo
`NAMED_CONTRACT_GAP`: la semántica canónica cubre viewer→owner.

## 3. Contrato de autorización observado

`photo_authorize_original(foto, viewer)` exige simultáneamente:

1. `auth.role() = service_role` (el cliente no puede llamarla);
2. versión en `ready`;
3. grant `granted` y no expirado para ese viewer;
4. **ningún bloqueo** en ninguno de los dos sentidos;
5. viewer `is_eligible`.

Cumplidos 1–5, inserta `read_original` y devuelve
`(owner_profile_id, original_bucket, original_path, request_id)`. El endpoint
del servidor firma entonces una URL de `PHOTO_SIGN_TTL_SECONDS = 30`.

## 4. Estados y revisiones

| Grant | rev. tras grant | rev. tras bloqueo | `invalidated_reason` |
|---|---:|---:|---|
| Caso 2 (`90c9a220…`) | 2 | 3 | `blocked` |
| Caso 4 (`3c46fc49…`) | 2 | 3 | `blocked` |
| Caso 6 (`d025b2fd…`) | 2 | — (no se bloquea) | — |

`decided_at` del bloqueo es posterior al `expires_at` original del grant, pero
el estado terminal `invalidated` manda: la expiry no lo revive.

## 5. Eventos de auditoría

Secuencia del grant del caso 2:

```
request   (B, rev 1)
grant     (A, rev 2)
read_original (B, rev 2)
invalidate (A, rev 3)   ← trigger de bloqueo
```

No se observaron eventos para C ni escrituras de auditoría de actores ajenos.
