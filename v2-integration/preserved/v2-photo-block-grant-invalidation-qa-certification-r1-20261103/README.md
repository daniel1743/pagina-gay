# V2_PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFICATION_R1

```
gate:      V2_PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFICATION_R1
modo:      QA EXECUTION (sólo QA lbabocnkvdxjuddbaarn)
fecha:     2026-11-03
run:       20261103162900 (16:29:00Z → 16:30:12Z)
verdict:   PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFIED
```

## 1. Qué certifica este gate

Un bloqueo invalida el acceso **ya autorizado** a una foto original privada.

- El original vive en `profile-original` (privado). Ningún cliente tiene SELECT.
- El acceso sólo existe como URL firmada de corta vida emitida por el servidor
  tras `photo_authorize_original()`, que exige un grant vivo y ausencia de
  bloqueo en cualquiera de los dos sentidos.
- Al insertar el bloqueo, el trigger `photo_invalidate_on_block_trg` pasa a
  `invalidated/blocked` todas las solicitudes `pending|granted` de la pareja.
- Desbloquear **no** resucita nada: `invalidated` es terminal y no hay trigger
  en `DELETE`.

No se toca el frontend de Reveal. La decisión V2.1 sigue `DEFERRED`.

## 2. Resultado por caso (sin ocultar fallos tras un total)

| Caso | Resultado | Evidencia clave |
|---|---|---|
| 1 `BASELINE_DENY` | **PASS** | Sin grant: `authorize_original` → 400 `NOT_AUTHORIZED`; B directo a Storage → 400, 0 bytes de imagen |
| 2 `GRANT_ALLOW` | **PASS** | Request → grant → authorize 1 fila; URL firmada 200, **458 386 bytes**, SHA-256 == fixture |
| 3 `OWNER_BLOCK_INVALIDATES` | **PASS** (ventana residual nombrada) | A bloquea B → authorize **inmediato** 400 `NOT_AUTHORIZED`; fila `invalidated/blocked`, revisión 3; evento `invalidate`; URL previa caduca a los 30 s |
| 4 `VIEWER_BLOCK_INVALIDATES` | **PASS** | B (viewer) bloquea A → grant invalidado igualmente; authorize 400 |
| 5 `UNBLOCK_DOES_NOT_RESURRECT_GRANT` | **PASS** | Tras desbloquear: authorize 400; fila sigue `invalidated/blocked`, revisión 3 |
| 6 `NEW_GRANT_AFTER_UNBLOCK` | **PASS** | Nuevo grant explícito → authorize 200; URL firmada 200, 458 386 bytes, hash correcto |
| 7 `UNRELATED_ACTOR_ISOLATED` | **PASS** | C denegado en los 3 checkpoints y en Storage directo; 0 bloqueos que lo afecten |
| `CLEANUP` | **PASS** | 0 filas, 0 objetos, 0 usuarios; datos no relacionados sin cambios |

Checks ejecutados: **20 / 20 PASS**.

## 3. Ventana residual de la URL firmada (explícita, no oculta)

Medición real del run:

| Momento | Estado | Bytes |
|---|---|---|
| URL firmada emitida | — | TTL `30 s` (`PHOTO_SIGN_TTL_SECONDS`) |
| Bloqueo insertado | — | **+2 051 ms** después de firmar |
| GET con la URL previa, **+494 ms tras el bloqueo** | **200** | 458 386 (hash correcto) |
| GET con la misma URL, **+30 207 ms tras el bloqueo** | **400** | 0 de imagen (cuerpo de error) |

Lectura honesta: una URL firmada es una capacidad bearer **stateless** de
Storage. No se puede revocar antes de su propio TTL. Por tanto, tras un
bloqueo:

- **no** se emite ninguna URL nueva (`photo_authorize_original` deniega de
  inmediato), y
- una URL ya emitida sigue sirviendo bytes **como máximo hasta 30 s**.

No es una caché CDN ni una ventana silenciosa: es el TTL del contrato, medido y
acotado. Reducir el TTL reduce la ventana; aumentarlo la amplía.

## 4. Desviación nombrada: `CLIENT_UPLOAD_RLS_ABSENT_IN_QA`

Durante la ejecución se comprobó el camino real de subida del cliente:

```
A (authenticated)  PUT profile-original/<A>/<uuid>/original.jpg
                   → 400 {"statusCode":403,"message":"new row violates row-level security policy"}
service_role       PUT misma ruta
                   → 200
```

La política documentada `profile_original_owner_insert`
(`authenticated`, `folder[1] = auth.uid()`) **no está efectiva en esta QA**.
Consecuencia:

- La imagen sintética **sí** recorrió el pipeline real:
  objeto privado → `photo_activate` → `processing` → `processPhotoJob` real
  (sharp `blur-v1`) → `blurred.webp` en `profile-blurred` → `ready`.
- Pero el PUT inicial se hizo con `service_role`, no con el token de A.
- Por tanto, **el camino de subida del cliente NO queda certificado aquí**.
  Es un hallazgo separado, no un fallo de la invalidación por bloqueo.

Recomendación: gate aparte para aplicar/verificar `profile_original_owner_insert`
en QA antes de cualquier certificación que incluya la subida del cliente.

## 5. Datos sintéticos y limpieza

| Elemento | Valor |
|---|---|
| Actores | 3 (`PHOTO_OWNER_A`, `PHOTO_VIEWER_B`, `UNRELATED_C`) |
| Foto | 1 JPEG 960×720, 458 386 B, SHA-256 `c272c01b…2c58b6` |
| Grants/solicitudes | 3 solicitudes sintéticas (casos 2, 4, 6) |
| Bloqueos | 2 insertados y 2 eliminados por `safety_unblock` |
| Filas restantes | **0** |
| Objetos restantes | **0** |
| Usuarios auth restantes | **0** (404 en los 3) |
| Datos no relacionados | **sin cambios** (hash por tabla idéntico) |

La limpieza es **selectiva por id sintético**; no hay borrado genérico ni
`TRUNCATE`.

## 6. Límites

- Sólo QA `lbabocnkvdxjuddbaarn`. Production no se contactó.
- La subida del cliente no está certificada (ver §4).
- No se prueba concurrencia, carga, ni carreras entre grant y bloqueo.
- No se toca el frontend de Reveal ni se cambia la decisión V2.1.
- El TTL residual es de 30 s por contrato del servidor; no se propone cambiarlo
  aquí.

## 7. Artefactos

| Archivo | Contenido |
|---|---|
| `PRECHECK.md` / `PRECHECK_RAW.json` | precondiciones y baseline |
| `ACTOR_MATRIX.md` | actores, elegibilidad, fotos |
| `BLOCK_GRANT_TEST_MATRIX.md` | matriz caso → esperado → observado |
| `EXECUTION_RESULTS.md` | cronología y estados |
| `STORAGE_ACCESS_RESULTS.md` | accesos a Storage y ventana residual |
| `UNBLOCK_REGRANT_AUDIT.md` | casos 5 y 6 en detalle |
| `UNRELATED_DATA_AUDIT.md` | auditoría de datos ajenos |
| `CLEANUP_PROOF.md` | prueba de limpieza |
| `BLOCK_GRANT_RUN.json` | evidencia cruda del run |
| `qa_preflight_readonly.mjs` | preflight ejecutable (read-only) |
| `qa_block_grant_invalidation.mjs` | harness ejecutable |
| `photo_job_runner.ts` | procesa **una sola** versión (no drena cola) |
| `synthetic_input.jpg` | fixture determinista |

## 8. Bloque de salida

```
GATE                             = V2_PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFICATION_R1
TARGET                           = QA lbabocnkvdxjuddbaarn
SYNTHETIC_ACTORS                 = 3 (A owner, B viewer, C unrelated)
SYNTHETIC_PHOTO                  = 1 (pipeline real; PUT inicial con service_role)
BASELINE_DENY                    = PASS
GRANT_ALLOW                      = PASS
OWNER_BLOCK_INVALIDATES          = PASS (ventana residual <= 30 s documentada)
VIEWER_BLOCK_INVALIDATES         = PASS
UNBLOCK_DOES_NOT_RESURRECT_GRANT = PASS
NEW_GRANT_AFTER_UNBLOCK          = PASS
UNRELATED_ACTOR_ISOLATED         = PASS
CLEANUP                          = PASS
SYNTHETIC_ROWS_REMAINING         = 0
SYNTHETIC_STORAGE_REMAINING      = 0
REAL_USER_DATA_CHANGED           = NO
UNRELATED_DATA_CHANGED           = NO
QA_CHANGED                       = YES (synthetic only, reverted)
PRODUCTION_CHANGED               = NO
DEPLOY                           = NO
PUSH                             = NO
BLOCKED_BY                       = NONE
FINAL_VERDICT                    = PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFIED
NAMED_LIMITATION                 = CLIENT_UPLOAD_RLS_ABSENT_IN_QA (client upload path not certified)
```
