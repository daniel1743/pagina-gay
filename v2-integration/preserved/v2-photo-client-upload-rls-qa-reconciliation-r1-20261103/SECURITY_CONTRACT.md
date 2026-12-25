# SECURITY CONTRACT — first authenticated client upload

```
ámbito: storage.objects / profile-original / profile-blurred
principio: INSERT del dueño en su propia carpeta; nada más para el cliente
```

## 1 · Contrato mínimo exigido

| Requisito | Cumplimiento | Evidencia |
|---|---|---|
| `bucket_id = 'profile-original'` | SÍ | R8: token de A hacia `profile-blurred` → 400 AccessDenied |
| actor `authenticated` únicamente | SÍ | R2 (authenticated) 200; R7 (role=anon) 400 AccessDenied |
| el path pertenece a `auth.uid()` | SÍ | R5/R6: B hacia rutas de A → 400 AccessDenied; R2: segmento[0] = A.uid |
| sin overwrite de usuario ajeno | SÍ | R6: B sobre el objeto de A → 400 AccessDenied |
| sin bucket arbitrario | SÍ | R8: `profile-blurred` → 400 AccessDenied |
| sin dependencia de `service_role` en el cliente | SÍ | R2 usa sólo anon key + JWT del usuario; `photo-ports.ts` no contiene clave de servicio |

## 2 · Separación por operación

| Operación | Cliente `authenticated` | Evidencia |
|---|---|---|
| **INSERT** | permitido **sólo** en `profile-original/<uid>/…` | R2 = 200 |
| **UPDATE** | denegado | R4 (upsert sobre objeto existente) = 400 AccessDenied |
| **DELETE** | denegado | no hay policy DELETE; el producto borra con `service_role` |
| **SELECT** | denegado | R9: dueño lee su original directo = 400, 0 bytes |

Este gate **no abre** UPDATE ni DELETE. El reemplazo de foto no es un overwrite:
es una versión nueva (`pending_upload → processing → ready`) que retira la
anterior, y `photo_set_derivative` (service_role) es la única puerta a `ready`.

## 3 · Path ownership

```
ruta emitida:  <auth.uid()>/<uuid>/original.jpg
predicado:     (storage.foldername(name))[1] = auth.uid()::text
```

- La ruta la genera `photo_begin_upload` (security definer). El cliente no la
  elige ni la compone.
- El adaptador valida 3 segmentos, UUID en el primero, sin traversal
  (`photo-ports.ts:192-198`).
- `photo_activate` exige que el objeto exista en **la ruta exacta** emitida;
  escribir en otra ruta del propio prefijo no publica nada.

Consecuencia: un usuario autenticado puede escribir basura bajo su propio
prefijo (p. ej. `<su-uid>/x/y.jpg`), pero **no** puede leerla, publicarla,
sobrescribirla con UPDATE ni afectar a otro usuario. El coste es su propia
cuota de Storage; no es una ruptura de aislamiento.

## 4 · Contratos negativos

| Contrato | Resultado | Prueba |
|---|---|---|
| `ANON_UPLOAD = DENY` | CUMPLE | R7 → 400 AccessDenied |
| `FOREIGN_USER_UPLOAD = DENY` | CUMPLE | R5 → 400 AccessDenied |
| `FOREIGN_PATH_OVERWRITE = DENY` | CUMPLE | R6 → 400 AccessDenied |
| `FOREIGN_DELETE = DENY` | CUMPLE (sin policy DELETE; sólo service_role) | inventario + contrato canónico |
| `ARBITRARY_BUCKET_UPLOAD = DENY` | CUMPLE | R8 → 400 AccessDenied |
| `CLIENT_SELECT = DENY` | CUMPLE | R9 → 400, 0 bytes |

## 5 · Privacidad de bucket

| Bucket | `public` | Efecto |
|---|---|---|
| `profile-original` | `false` | sin URL pública; lectura sólo por endpoint autorizado o URL firmada de servidor |
| `profile-blurred` | `false` | ídem |

La policy INSERT **no** modifica `public`. Ambos buckets siguen privados.
La lectura del original sigue pasando por `/api/photo/original` con bearer y
autorización de servidor; la ventana de una URL firmada ya emitida (≤ ~30 s)
pertenece a Reveal V2.1 y no se toca aquí.

## 6 · Restricciones adicionales ya certificadas que se conservan

- `photo_set_derivative` y `photo_fail` son `service_role` only; el cliente no
  puede marcar `ready`.
- `photo_activate` valida la ruta exacta y el `expectedPhotoVersion`.
- El VM público no expone bucket ni path (`mapOperation`).
- No hay SELECT de cliente en ninguno de los dos buckets.
- `profile-blurred` sólo lo escribe el worker.

## 7 · Veredicto del contrato

```
SECURITY_CONTRACT_MINIMO = CUMPLE
FOREIGN_PATH_PROTECTION  = YES
ANON_PROTECTION          = YES
BUCKET_PRIVACY_PRESERVED = YES
CAMBIO_DE_CONTRATO       = NINGUNO
```
