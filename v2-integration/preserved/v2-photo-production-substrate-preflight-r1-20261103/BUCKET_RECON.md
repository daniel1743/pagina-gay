# BUCKET RECON — Photo

```
medición: 2026-11-03T13:40:28Z
fuente:   GET /storage/v1/bucket (service_role)
```

No se enumeraron objetos, no se descargaron fotos y no se subió nada.

## 1. QA — lbabocnkvdxjuddbaarn

| Bucket | Público | Límite | MIME permitidos | Clasificación |
|---|---|---:|---|---|
| `profile-original` | **no** | 10 485 760 B | `image/jpeg`, `image/png`, `image/webp` | `PHOTO_CERTIFIED` |
| `profile-blurred` | **no** | 4 194 304 B | `image/webp`, `image/jpeg` | `PHOTO_CERTIFIED` |
| `card-media` | no | 5 242 880 B | jpeg/png/webp | `DO_NOT_TOUCH` |
| `chat-public` | no | 143 360 B | jpeg/png/webp | `DO_NOT_TOUCH` |
| `chat-private` | no | 143 360 B | jpeg/png/webp | `DO_NOT_TOUCH` |

`GET /storage/v1/bucket/profile-original` y `.../profile-blurred` → **200**.

Los dos buckets de Photo son privados y tienen límites explícitos. Eso coincide
con el paquete certificado `V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1`.

## 2. Production — uvggszuvxdrdbaaedqyr

| Bucket | Público | Límite | MIME | Clasificación |
|---|---|---:|---|---|
| `user-media` | no | sin límite | sin restricción | `DO_NOT_TOUCH` / ajeno |

`GET /storage/v1/bucket/profile-original` → **404 `Bucket not found`**.
`GET /storage/v1/bucket/profile-blurred` → **404 `Bucket not found`**.

No existe ningún bucket de Photo en Production.

## 3. Policies de Storage

`storage.objects` no se expone por PostgREST y no hay canal SQL en este
entorno. Por tanto:

- policies reales de `storage.objects` en QA y Production: **UNREADABLE**;
- grants de `storage.objects`: **UNREADABLE**.

Lo que sí está certificado es el **comportamiento** en QA, medido por
`V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1`:

| Prueba | Resultado QA |
|---|---|
| `ORIGINAL_PRIVATE` | dueño=400, anon=400, ajeno=400 |
| `OWNER_ORIGINAL_AUTHORIZED_PATH` | dueño=200, anon=401 |
| `UNRELATED_ORIGINAL_DENIED` | `NOT_AUTHORIZED` |
| `VIEWER_ORIGINAL_WITH_GRANT` | 200 sólo con grant vigente |
| `OLD_GRANT_NOT_INHERITED` | authorize `NOT_AUTHORIZED`, endpoint 403 |

En Production ese comportamiento **no es aplicable** hasta que existan los
buckets y el núcleo.

## 4. Configuración requerida en la futura promoción

| Bucket | Público | Límite | MIME |
|---|---|---:|---|
| `profile-original` | `false` | `10485760` | `image/jpeg`, `image/png`, `image/webp` |
| `profile-blurred` | `false` | `4194304` | `image/webp`, `image/jpeg` |

La creación de buckets y la policy `profile_original_owner_insert` forman parte
del candidato P1 ya existente en
`preserved/v2-photo-production-promotion-preflight-r1-20261102/PHOTO_CORE_PRODUCTION_CANDIDATE.sql`
(SHA `82b3c036…9fc2`, **no aplicado**).

## 5. Regla de seguridad

- Ningún bucket de Photo puede ser público.
- El cliente sólo puede **INSERT** en su propia carpeta de `profile-original`;
  no SELECT, no UPDATE, no DELETE.
- `profile-blurred` lo escribe únicamente el worker con `service_role`.
- `user-media` es ajeno a Photo y no se toca.
