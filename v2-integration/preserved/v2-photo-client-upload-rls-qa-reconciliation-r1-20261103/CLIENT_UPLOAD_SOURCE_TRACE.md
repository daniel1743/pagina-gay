# CLIENT UPLOAD SOURCE TRACE

```
tree: approved/ (árbol canónico del cliente)
método: lectura de fuente + test que fija la URL exacta
```

## 1 · Cadena real

```
PhotoPipeline.tsx  send()
  └─ uploadAndActivate()            mutate('photo.upload')
       └─ runtime ports             attachPhotoRuntimePorts(...)
            └─ invoke('photo.upload')
                 └─ uploadBytes()
                      ├─ RPC photo_begin_upload   (ruta emitida por servidor)
                      └─ POST /storage/v1/object/profile-original/<path>
```

| Eslabón | Archivo | Líneas |
|---|---|---|
| UI: gesto subir+activar | `approved/src/components/v2/PhotoPipeline.tsx` | 67, 90–106, 205 |
| Composición de puertos | `approved/src/v2/runtime.tsx` | 11, 71 |
| Adaptador de escritura | `approved/src/v2/photo-ports.ts` | 238–294 |
| Validación de ruta | `approved/src/v2/photo-ports.ts` | 192–198 |
| Petición HTTP a Storage | `approved/src/v2/photo-ports.ts` | 258–276 |
| URL fijada por test | `approved/src/test/photo-mutation-ports.test.ts` | 84 |

## 2 · Datos exactos

| Campo | Valor |
|---|---|
| `SOURCE_FILE` | `approved/src/v2/photo-ports.ts` |
| `FUNCTION` | `uploadBytes()` (invocado desde `attachPhotoRuntimePorts().invoke` en la rama `photo.upload`) |
| `BUCKET` | `profile-original` — constante `PHOTO_ORIGINAL_BUCKET` (línea 67); el adaptador rechaza cualquier otro bucket con `BACKEND_NOT_READY` (línea 255) |
| `PATH_FORMAT` | `<auth.uid()>/<uuid>/original.jpg` — 3 segmentos; `segments[0]` debe ser UUID (líneas 192–198). La ruta **no se compone en el cliente**: la devuelve `photo_begin_upload` |
| `EXPECTED_OWNER_COMPONENT` | segmento 0 = `auth.uid()`; en Storage, `(storage.foldername(name))[1]` |
| `UPLOAD_OPTIONS` | `method: POST`; `apikey: anon`; `authorization: Bearer <sesión>`; `content-type: <bytes.type>`; `cache-control: max-age=0`; **sin `x-upsert`** |

## 3 · Por qué no hay `x-upsert`

Comentario del adaptador (líneas 264–273):

> Sin `x-upsert`: el bucket no concede UPDATE al cliente (sólo INSERT dentro de
> su carpeta). Un reintento sobre la misma ruta recibe `409 Duplicate`, que
> aquí es idempotencia, no error.

Y el manejo de respuesta (líneas 280–289) trata `409` y `400 Duplicate` como
reintento válido, `401` como `AUTH_REQUIRED`, `403` como `FORBIDDEN`.

## 4 · Superficie de autorización

El cliente no recibe `uploadBucket`/`uploadPath` en el VM público: `mapOperation`
(líneas 143–170) los descarta deliberadamente. `uploadBytes` vuelve a pedir la
ruta a `photo_begin_upload` y exige que `operationId` coincida con el esperado
(línea 254). Es decir:

- el path no es una entrada del usuario;
- el bucket no es una entrada del usuario;
- el servidor emite ambos y el cliente sólo escribe bytes en esa ruta.

## 5 · Test que fija el contrato

`approved/src/test/photo-mutation-ports.test.ts:84`:

```ts
expect(calls[1]?.url).toBe(
  `https://qa.supabase.co/storage/v1/object/profile-original/${OWNER}/${FOLDER}/original.jpg`
);
```

Y el test exige que la URL **no** aparezca en el resultado público (línea 92):
`expect(JSON.stringify(result)).not.toMatch(/profile-original|original\.jpg/)`.

## 6 · Qué falló en el harness anterior

El harness de certificación no usa este adaptador: habla HTTP directo y añadió
`x-upsert: true`. Eso no es el camino del producto. Ver
`CLIENT_UPLOAD_REPRODUCTION.md` §3 para el aislamiento experimental.
