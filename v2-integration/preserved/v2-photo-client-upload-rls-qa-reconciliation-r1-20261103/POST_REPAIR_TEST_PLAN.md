# POST-REPAIR TEST PLAN

```
disparador: (a) corregir qa_block_grant_invalidation.mjs, o
            (b) cualquier cambio futuro en policies de storage
alcance:    QA lbabocnkvdxjuddbaarn únicamente
```

Este plan no reabre `PHOTO_BLOCK_GRANT_INVALIDATION_QA_CERTIFIED`. Sólo define
cómo re-verificar el camino de subida del cliente cuando se toque algo que
pueda afectarlo, y cómo corregir el harness anterior.

## 1 · Corrección previa del harness

En `preserved/v2-photo-block-grant-invalidation-qa-certification-r1-20261103/qa_block_grant_invalidation.mjs:188-193`,
eliminar `'x-upsert': 'true'` de `uploadObject()`.

Opcionalmente, ejecutar una vez más el gate de block/grant con el upload real
del cliente para que su anotación `UPLOAD_PATH` pase de
`service_role_after_client_rls_denied` a `client`. **La certificación de
block/grant no cambia**: se midió con los bytes ya presentes en Storage y
service_role sólo se usó para el PUT inicial.

## 2 · Matriz de aceptación

Actor sintético QA `OWNER_A`, segundo actor `VIEWER_B`, foto sintética
`960×720` JPEG. Ejecutar en orden.

| # | Prueba | Petición | Esperado |
|---|---|---|---|
| 1 | authenticated owner upload | `POST /storage/v1/object/profile-original/<A>/<uuid>/original.jpg` sin `x-upsert`, apikey anon + bearer A | **2xx**; objeto creado |
| 2 | anon upload | misma ruta, bearer = anon key | **4xx** AccessDenied |
| 3 | B sube a path de A | `POST …/profile-original/<A>/<nuevo-uuid>/original.jpg`, bearer B | **4xx** AccessDenied |
| 4 | B sobrescribe objeto de A | misma ruta del objeto ya creado, bearer B | **4xx** AccessDenied |
| 5 | owner activa | `photo_activate(operationId, null, clientMutationId)` con A | **200**, estado `processing` |
| 6 | processor crea derivado | `processPhotoJob(versionId)` real (sharp) | `profile-blurred/<A>/<uuid>/blurred.webp` creado; `photo_set_derivative` aplicado |
| 7 | ready | `photo_get_operation` con A | `state = ready`, `presentation.kind = blurred` |
| 8 | cleanup | borrar por ID/path con service_role | profiles 0 · versions 0 · objects 0 · auth 0 |

Controles adicionales que deben seguir en verde:

| Control | Esperado |
|---|---|
| `profile-original` directo GET como dueño | 4xx, 0 bytes |
| `profile-blurred` directo GET como dueño | 4xx, 0 bytes |
| upsert (UPDATE) sobre objeto existente | 4xx AccessDenied |
| reintento idéntico sin upsert | 409 `KeyAlreadyExists` (idempotencia) |
| A escribe en `profile-blurred` | 4xx AccessDenied |
| buckets `public` | `false` |

## 3 · Criterio de aceptación

```
UPLOAD_OWNER        = PASS (2xx)
UPLOAD_ANON         = PASS (denegado)
UPLOAD_FOREIGN      = PASS (denegado)
OVERWRITE_FOREIGN   = PASS (denegado)
ACTIVATE            = PASS
BLUR_DERIVATIVE     = PASS
READY               = PASS
CLEANUP             = PASS (0 leftovers)
UNRELATED_DATA      = UNCHANGED
```

Cualquier desviación → `PARTIAL / NAMED_PHOTO_UPLOAD_POLICY_GAPS` y parar.

## 4 · Lo que este plan no hace

- No aplica SQL.
- No toca Production.
- No cambia el contrato de Reveal V2.1 ni la ventana de ≤ 30 s de una URL
  firmada ya emitida.
- No autoriza reintroducir UPDATE/DELETE de cliente "para que el upsert
  funcione": el producto no hace upsert.
