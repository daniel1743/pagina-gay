# CLIENT UPLOAD REPRODUCTION

```
run: 20261103164356
target: QA lbabocnkvdxjuddbaarn
harness: recon_client_upload.mjs
evidencia: CLIENT_UPLOAD_REPRO.json
```

## 1 · Actores sintéticos

| Actor | UID | JWT role | Perfil | Onboarding |
|---|---|---|---|---|
| A (owner) | `64b114a4-aeb3-439e-be3e-6e46d3535d1f` | `authenticated` | sí | no requerido por `photo_begin_upload` |
| B (foreign) | `e889cc22-1c99-4861-8827-4e81e4f4e3f6` | `authenticated` | sí | no requerido |

Sin usuarios reales, sin fotos reales. Email `qa-rlsrecon-<run>-<role>@example.invalid`.
El token nunca se imprime; sólo se decodifica `role` y se descarta.

## 2 · Operación emitida por el servidor

```
rpc photo_begin_upload { p_byte_size: 458386, p_mime: "image/jpeg" }
→ 200
operationId  d4e68c72-c558-45be-aaac-7aa849364a43
uploadBucket profile-original
uploadPath   64b114a4-aeb3-439e-be3e-6e46d3535d1f/7357ba73-8424-4a9d-bb92-bbab5f4dfdc2/original.jpg
state        pending_upload
```

Forma: `<auth.uid()>/<uuid>/original.jpg` (3 segmentos). El primer segmento es
exactamente `auth.uid()` del actor A.

## 3 · Aislamiento de la variable

Las dos peticiones son idénticas salvo una cabecera:

```
POST /storage/v1/object/profile-original/<A>/<uuid>/original.jpg

apikey:        <anon>
authorization: Bearer <jwt de A>
content-type:  image/jpeg
cache-control: max-age=0
x-upsert:      true   ← R1 (harness anterior) | ausente ← R2 (cliente real)
body:          458 386 bytes (synthetic_input.jpg)
```

| Prueba | Cabecera | HTTP | Cuerpo |
|---|---|---:|---|
| R1 | `x-upsert: true` | **400** | `{"statusCode":"403","error":"Unauthorized","message":"new row violates row-level security policy","code":"AccessDenied"}` |
| R2 | sin `x-upsert` | **200** | `{"Key":"profile-original/64b114a4-…/7357ba73-…/original.jpg","Id":"b9ca1f0e-368d-4401-9625-95f478269e21"}` |

R1 y R2 ocurren sobre la **misma ruta vacía** (R1 no llegó a escribir), con el
**mismo token**, el **mismo cuerpo** y el **mismo bucket**. La única variable
es `x-upsert`. Por tanto la denegación no es "el dueño no puede subir": es
"el dueño no puede hacer upsert".

## 4 · Contratos negativos

| Prueba | Petición | HTTP | Cuerpo |
|---|---|---:|---|
| R3 | A repite POST sin upsert sobre la ruta ya escrita | 400 | `{"statusCode":"409","error":"Duplicate","code":"KeyAlreadyExists"}` → idempotencia, no overwrite |
| R4 | A hace upsert sobre el objeto ya escrito | 400 | `403 AccessDenied` → UPDATE no concedido |
| R5 | B POST sin upsert a `<A>/<nuevo-uuid>/original.jpg` | 400 | `403 AccessDenied` |
| R6 | B POST sin upsert sobre la ruta exacta de A | 400 | `403 AccessDenied` |
| R7 | anon (bearer = anon key, role=anon) a `<A>/<nuevo-uuid>/original.jpg` | 400 | `403 AccessDenied` |
| R8 | A POST a `profile-blurred/<A>/<uuid>/blurred.webp` | 400 | `403 AccessDenied` |
| R9 | A GET directo de su propio original | 400 | 0 bytes de imagen |

Nota: Storage exige cabecera `authorization` incluso para anónimos; R7 usa la
anon key como bearer, igual que `supabase-js`. Sin esa cabecera el rechazo es
`400 InvalidRequest` antes de llegar a RLS, y no probaría nada.

## 5 · Buckets

```
GET /storage/v1/bucket/profile-original → 200
  public=false  file_size_limit=10485760  mime=[jpeg,png,webp]
GET /storage/v1/bucket/profile-blurred  → 200
  public=false  file_size_limit=4194304   mime=[webp,jpeg]
```

Una policy de INSERT no altera `public`; ambos buckets siguen privados y la
lectura directa de cliente sigue denegada (R9).

## 6 · Limpieza

| Paso | Resultado |
|---|---|
| DELETE objeto `profile-original/<A>/<uuid>/original.jpg` (service_role) | 200 |
| DELETE `profile_photo_versions` por operationId | 200 |
| DELETE `profiles` por UID A y B | 200 |
| DELETE `auth.users` por UID A y B | 200 |

Verificación final:

```
profiles 36 → 36    versions 66 → 66    requests 28 → 28
events  125 → 125   blocks    0 → 0
leftovers { profiles: 0, versions: 0, objects: 0, auth: 0 }
UNRELATED_DATA_UNCHANGED = YES  (hashes completos por tabla)
```

## 7 · Por qué el harness anterior falló

`qa_block_grant_invalidation.mjs:188-193` construye la subida así:

```js
async function uploadObject(bucket, objectPath, bytes, token) {
  return http('POST', `/storage/v1/object/${bucket}/${enc(objectPath)}`, {
    token, key: ANON, raw: bytes,
    headers: { 'Content-Type': 'image/jpeg', 'x-upsert': 'true' },
    ...
```

Esa cabecera no existe en `approved/src/v2/photo-ports.ts`. El adaptador real
la evita **a propósito** y documenta el motivo. El fallback a `service_role`
del gate anterior fue una respuesta correcta a una petición incorrecta, no una
necesidad del producto.
