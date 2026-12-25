# STORAGE ACCESS RESULTS — bytes, URLs y ventana residual

```
run: 20261103162900
bucket original: profile-original (private)
bucket derivado: profile-blurred (private)
objeto: a9683bed-0ec7-4620-b564-682022104469/0fa209fa-3d2c-43e0-ac5c-1cb9daba591c/original.jpg
bytes del original: 458386
sha256: c272c01b17a2bca1582a3d8b2a7e05a58323c20c189476f6bf7644b0f92c58b6
```

## 1. Matriz de accesos

| Actor / credencial | Momento | Petición | HTTP | Content-Type | Bytes de imagen |
|---|---|---|---:|---|---:|
| B (authenticated) | sin grant | `GET /storage/v1/object/profile-original/<path>` | 400 | `application/json` | **0** (88 B de sobre de error) |
| B (authenticated) | con grant vivo | mismo GET directo | 400 | `application/json` | **0** (88 B de sobre de error) |
| C (authenticated) | en todo el run | mismo GET directo | 400 | `application/json` | **0** (88 B) |
| URL firmada (service_role) | con grant vivo | `GET /storage/v1<firmada>` | **200** | imagen | **458 386**, hash == fixture |
| URL firmada (misma, pre-bloqueo) | +494 ms tras bloquear | mismo GET | **200** | imagen | **458 386**, hash == fixture |
| URL firmada (misma) | +30 207 ms tras bloquear | mismo GET | **400** | JSON de error | **0** (110 B de sobre) |

Conclusión de acceso:

- Ningún cliente puede leer el bucket directamente: no hay política SELECT.
- El único camino es una URL firmada emitida tras `photo_authorize_original`.
- Tras el bloqueo **no se puede emitir una URL nueva**: el RPC deniega.
- Una URL ya emitida sobrevive hasta su TTL. Es una capacidad bearer
  stateless; Storage no consulta la base al servirla.

## 2. Ventana residual medida

```
PHOTO_SIGN_TTL_SECONDS = 30            (approved/src/server/photo/handler.ts)
firma emitida           = T0
bloqueo insertado       = T0 + 2051 ms
GET tras bloqueo        = T0 + 2545 ms  → 200, 458386 B, hash OK
GET tras TTL            = T0 + 32258 ms → 400
```

Cota superior: **30 s** desde la firma (no desde el bloqueo). En este run el
bloqueo ocurrió 2 051 ms después de firmar, así que la exposición restante fue
de ~28 s.

No hay caché CDN ni replicación implicada: el 200 posterior al bloqueo lo sirve
Storage validando el token firmado, no la autorización de base de datos.

## 3. Por qué no es un fallo del invariante

El invariante del gate es: *un bloqueo invalida el acceso previamente
autorizado*. Se cumple en el plano de autorización:

- el grant pasa a `invalidated/blocked` en la misma transacción del bloqueo;
- `photo_authorize_original` deniega inmediatamente;
- el servidor no puede firmar una URL nueva.

La URL preexistente es un artefacto de vida corta, acotado por diseño a 30 s.
Se documenta como **ventana residual nombrada**, no se oculta. Si el producto
quiere exposición cero tras bloqueo, el TTL tendría que bajar; eso es una
decisión de producto fuera de este gate.

## 4. Derivado

`processPhotoJob` subió `blurred.webp` (1 974 B) a `profile-blurred` y llamó
`photo_set_derivative`. El bucket es privado y tampoco tiene política SELECT.
El derivado no participa en la autorización del original; se verificó su
existencia antes de los casos y se borró en el cleanup.
