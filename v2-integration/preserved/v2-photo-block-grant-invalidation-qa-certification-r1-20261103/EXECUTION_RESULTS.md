# EXECUTION RESULTS — cronología del run canónico

```
run:        20261103162900
inicio:     2026-11-03T16:29:00.096Z
fin:        2026-11-03T16:30:12.265Z
target:     QA lbabocnkvdxjuddbaarn
checks:     20 / 20 PASS
evidencia:  BLOCK_GRANT_RUN.json
```

## 1. Setup

| Hora (UTC) | Paso | Resultado |
|---|---|---|
| 16:29:00 | 3 usuarios auth + 3 perfiles sintéticos | 200 |
| 16:29:0x | `photo_begin_upload` (458 386 B, `image/jpeg`) | 200; `pending_upload` |
| 16:29:0x | PUT del cliente a `profile-original` | **400 RLS** → desviación nombrada |
| 16:29:0x | PUT con `service_role` a la misma ruta | 200 |
| 16:29:0x | `photo_activate` | 200; `processing` |
| 16:29:0x | `processPhotoJob(version)` real (sharp `blur-v1`) | `activated`; `blurred.webp` 1 974 B |
| 16:29:0x | `photo_set_derivative` (dentro del procesador) | `ready` |
| 16:29:0x | onboarding A/B/C + `is_eligible` | `true/true/true` |

## 2. Casos

| Hora (UTC) | Caso | Llamada | Estado |
|---|---|---|---|
| 16:29:2x | 1 | authorize(B) sin grant | 400 `NOT_AUTHORIZED` |
| 16:29:2x | 1 | B GET directo al original | 400, 0 B de imagen |
| 16:29:24.068 | 2 | A concede; `expires_at` del grant | 200 `granted` |
| 16:29:2x | 2 | authorize(B) | 200, 1 fila |
| 16:29:2x | 2 | URL firmada + GET | 200, **458 386 B**, hash == fixture |
| 16:29:24.4 (aprox.) | 3 | URL firmada emitida (referencia) | TTL 30 s |
| 16:29:26.512 | 3 | A `safety_block(B)`; fila invalidada | 200; `invalidated/blocked`, rev. 3 |
| +494 ms tras el bloqueo | 3 | GET con la URL previa | **200**, 458 386 B (ventana residual) |
| +30 207 ms tras el bloqueo | 3 | GET con la misma URL | 400 (TTL agotado) |
| 16:29:5x | 5 | A `safety_unblock(B)` → authorize(B) | 400; fila sigue `invalidated/blocked` |
| 16:29:58.517 | 4 | nuevo grant A→B | 200 `granted` |
| 16:29:58.933 | 4 | B `safety_block(A)`; authorize(B) | 200 de bloqueo; authorize **400**; fila invalidada |
| 16:29:5x | 4 | B `safety_unblock(A)`; authorize | 400; fila sigue invalidada |
| 16:29:5x | 6 | B pide de nuevo; A concede | 200 `pending` → 200 `granted` |
| 16:29:5x | 6 | authorize + URL firmada | 200, 458 386 B, hash correcto |
| 16:29:5x | 7 | C authorize (3 checkpoints) + Storage | 400 / 400 / 400 / 400 |
| 16:30:0x | cleanup | borrado selectivo + verificación | 0 filas, 0 objetos, 0 usuarios |
| 16:30:12 | fin | snapshot de datos ajenos | idéntico al baseline |

## 3. Checks ejecutados (20/20)

```
SETUP   pipeline real: pending_upload -> processing -> ready            PASS
SETUP   derivado borroso existe en bucket privado                       PASS
SETUP   A/B/C elegibles                                                 PASS
1       sin grant, authorize_original deniega                           PASS
1       sin grant, B no obtiene bytes                                   PASS
2       B solicita y A concede                                          PASS
2       authorize devuelve 1 fila con bucket/path                       PASS
2       URL firmada entrega bytes > 0 y hash == fixture                 PASS
2       B sigue sin SELECT directo en Storage                           PASS
7       C sin grant denegado con G1 activo                              PASS
3       A bloquea B y authorize deniega de inmediato                    PASS
3       la fila pasa a invalidated/blocked                              PASS
3       evento invalidate registrado                                    PASS
3       URL firmada previa caduca en <= TTL y luego es rechazada        PASS
5       desbloquear no resucita el grant invalidado                     PASS
4       B (viewer) bloquea A; grant invalidado en ambos sentidos        PASS
4       desbloqueo posterior sigue denegando                            PASS
7       C sigue denegado durante/tras los bloqueos                      PASS
6       nuevo grant explícito tras desbloquear autoriza de nuevo       PASS
7       C nunca autorizado y sin bloqueos que lo afecten               PASS
```

## 4. Nota de ejecución

Se hicieron dos pasadas intermedias además de la canónica. En ellas se observó
actividad **externa concurrente** en QA (un perfil y una versión ajenos
aparecieron y desaparecieron durante la ventana, IDs `ef99b2ca…` y
`989f1dad…`). No pertenecen a este harness: sus IDs no están entre los
sintéticos y las filas sintéticas quedaron a 0 en todas las pasadas. El run
canónico 16:29:00 se ejecutó con QA estable y su auditoría de datos ajenos es
idéntica antes/después. Ver `UNRELATED_DATA_AUDIT.md`.
