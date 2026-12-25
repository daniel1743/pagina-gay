# V2 · Modelo de seguridad de Storage para el productor de foto

**Archivo:** `V2_PHOTO_STORAGE_SECURITY_MODEL_R1.md`
**Gate:** `V2_PHOTO_UPLOAD_PRODUCER_BACKEND_PREFLIGHT_R1`
**Clase:** `DESIGN_ONLY` · **no implementado**
**Fecha:** 2026-10-29

> **NO remote SQL. NO Production. NO deploy. NO Production Storage mutation.**

---

## §1 · El invariante que no se negocia

> Poseer la representación borrosa **nunca** implica acceso al original.

Todo lo demás en este documento es consecuencia de ese invariante. Un diseño que
lo cumpla en el camino feliz y lo rompa en el error no lo cumple.

Estado medido en QA:

| Objeto | Política de lectura | Quién puede leer |
|---|---|---|
| `profile-original` | **ninguna** | sólo `service_role` |
| `profile-blurred` | **ninguna** | sólo `service_role` |

El cliente nunca lee Storage directamente: pide bytes a `/api/photo/blur` o
`/api/photo/original`, y el servidor decide en **cada** petición y luego firma
30 segundos (`PHOTO_SIGN_TTL_SECONDS = 30`).

---

## §2 · Superficie actual, exacta

```
Bucket profile-original   private  10 MB   jpeg/png/webp
Bucket profile-blurred    private   4 MB   webp/jpeg

storage.objects
  profile_original_owner_insert   INSERT, authenticated
      bucket_id = 'profile-original'
      AND (storage.foldername(name))[1] = auth.uid()::text
  (sin SELECT)  (sin DELETE)

public.profile_photo_versions   RLS activa, ACL revocada a anon/authenticated
```

La política INSERT cumple su función: un usuario autenticado puede escribir
**sólo dentro de su propia carpeta**. Lo que no hace —y no puede hacer— es
garantizar **qué ruta exacta** dentro de esa carpeta, ni que el objeto que sube
sea el que la fila espera. Esa garantía vive en `photo_activate`, que exige que
el objeto exista en `original_path`, la ruta que generó el servidor.

---

## §3 · Las tres arquitecturas

| | **A · política RLS** | **A′ · URL firmada de subida** | **B · servidor recibe bytes** |
|---|---|---|---|
| Quién escribe en Storage | el cliente, con su bearer | el cliente, con un token de subida | el servidor, con `service_role` |
| Clave de servicio en navegador | nunca | nunca | nunca |
| Depende de RLS de Storage | **sí** (única barrera) | no (el token autoriza) | no |
| Vida del permiso de escritura | la de la sesión | **la del token, acotada** | n/a |
| Ruta controlada por | cliente (dentro de su carpeta) | **servidor, exacta** | servidor |
| Límite de tamaño aplicado por | bucket (10 MB) | bucket + token | bucket + servidor |
| Bytes pasan por la función serverless | no | no | **sí — hasta 10 MB** |
| Tamaño máximo viable | 10 MB | 10 MB | **≈4,5 MB (límite de cuerpo)** |

### 3.1 · Por qué B queda descartada

`photo_rules.maxBytes = 10 485 760`. Una función serverless no admite un cuerpo
de entrada de 10 MB en los hosts habituales (el techo está en ~4,5 MB). B no es
«más lenta»: **contradice la regla de producto que la propia base de datos
declara**. Un diseño que hace imposible subir una foto de 8 MB no es una
alternativa, es un defecto de producto disfrazado de arquitectura.

Queda también un detalle que B obligaría a resolver y que no hace falta
resolver: al subir con `service_role`, el objeto queda con `owner = null`, y
`photo_activate` acepta `o.owner is null or o.owner = v_uid`. Es decir, la
comprobación **dejaría de distinguir** quién subió qué; pasaría a depender sólo
de la ruta. Funciona, pero se pierde una señal.

### 3.2 · Por qué A′ supera a A

A es correcta y ya está en producción de QA. Pero concede al cliente una
capacidad **duradera**: mientras tenga sesión, puede escribir cualquier objeto
en cualquier ruta de su carpeta. La fila sólo se valida después, en `activate`.

A′ acota esa capacidad en tres dimensiones que A no puede tocar:

1. **Ruta exacta**: el token se emite para `uid/versionUUID/original.ext`.
2. **Tiempo**: el token caduca; una URL filtrada no sirve mañana.
3. **Intención**: sólo se emite después de que `photo_begin_upload` creó la fila,
   así que no se pueden subir objetos sin operación.

A′ no requiere quitar la política de A. Se queda como defensa en profundidad:
si alguien emitiera un token incorrecto, la política sigue impidiendo salir de la
carpeta propia.

**Decisión: A′.**

---

## §4 · El flujo exacto con A′

```
1. cliente → RPC photo_begin_upload(byteSize, mimeType)         [bearer del usuario]
     ← { operationId, uploadPath, ... }

2. cliente → POST /api/photo/upload-url { operationId }          [bearer del usuario]
     servidor: lee la fila (service_role), confirma que es del llamante
               y que está en pending_upload
               emite signed upload URL para (original_bucket, original_path)
     ← { uploadUrl, expiresIn }        ← la ruta NO se devuelve al cliente

3. cliente → PUT uploadUrl  (bytes)      [token de subida, sin bearer]

4. cliente → POST /api/photo/activate { operationId, expectedPhotoVersion }
     servidor: proxy de photo_activate con el bearer del usuario
               (para que auth.uid() sea el dueño real)
               luego ejecuta la derivación
               luego photo_set_derivative (service_role)
     ← PhotoOperation { state: 'ready' | 'processing' | 'failed' }

5. cliente → RPC photo_get_operation(operationId)                [bearer]
```

Ningún paso devuelve bucket, ruta de objeto, clave de servicio ni URL firmada de
lectura al navegador. El paso 2 devuelve **una** URL de escritura, de vida corta,
para **una** ruta, y esa URL no permite leer.

### 4.1 · Por qué el paso 4 hace proxy en vez de llamar directo

`photo_activate` usa `auth.uid()`. Si el servidor lo invocara con
`service_role`, `auth.uid()` sería `NULL` y la función respondería
`AUTH_REQUIRED`. El servidor debe reenviar el bearer del usuario para esa
llamada concreta y usar `service_role` sólo para el derivado. Es la misma
distinción que ya hace el endpoint de lectura: identidad del usuario para
autorizar, clave de servicio para tocar Storage.

---

## §5 · Amenazas y qué las detiene

| # | Amenaza | Detenida por | Residual |
|---|---|---|---|
| T1 | Subir a la carpeta de otra persona | política RLS (`folder[1] = auth.uid()`) **y** token acotado a ruta | ninguno |
| T2 | Subir a una ruta distinta dentro de la propia carpeta | token emitido para una ruta exacta; `photo_activate` exige esa ruta | si el atacante usa A en vez de A′: objeto huérfano, no activable |
| T3 | Sustituir el objeto de una operación ajena | ruta incluye `versionUUID`, único por operación | ninguno |
| T4 | Fichero sobredimensionado | límite del bucket + validación del motor | declarar menos bytes y subir más: lo detecta el motor (`size_mismatch`) |
| T5 | Fichero con tipo falso | bucket valida el `content-type` declarado; **el motor decodifica los bytes reales** | el decoder procesa el fichero antes de validarlo → ver §7 |
| T6 | Reutilizar un token de subida | caducidad del token | ventana corta, declarada |
| T7 | Leer el original sin autorización | **no hay política de lectura**; sólo `service_role` y sólo desde el endpoint | ninguno |
| T8 | Leer el blur sin ser elegible | endpoint comprueba `state='ready'` **y** `is_eligible` en cada petición | ninguno |
| T9 | Dejar bytes huérfanos | nada lo impide; se detecta con `photo_orphan_scan()` y se limpia con `service_role` | **aceptado y observable** |
| T10 | `service_role` en el navegador | la clave sólo se lee en `src/server/photo/route.ts`, no importable desde cliente (`client-server-boundary.test.ts`) | ninguno |

---

## §6 · Lo que el cliente no puede hacer, por construcción

- No puede elegir bucket: `original_bucket` tiene CHECK a `profile-original`.
- No puede elegir ruta: la genera el servidor.
- No puede leer objetos de Storage directamente: no hay política SELECT.
- No puede borrar objetos: no hay política DELETE.
- No puede poner `state='ready'`: `photo_set_derivative` exige `service_role`.
- No puede saltarse el derivado: `ready_requires_derivative` lo impide en el
  esquema, no sólo en el código.
- No puede completar onboarding sin `ready`: la condición es un `exists` sobre la
  tabla, no un campo que el cliente escriba.

---

## §7 · Riesgo residual que se declara en vez de esconderse

**El motor decodifica antes de validar.** Cualquier pipeline de imagen tiene que
decodificar para saber qué es. Un fichero malicioso puede intentar agotar
memoria o explotar el decoder durante `inspect`/`blur`, antes de que el motor
pueda decir «esto no es una imagen permitida».

Mitigaciones que el plan de implementación debe incluir y que **no** eliminan el
riesgo:

- límite de bytes aplicado también al descargar (no sólo al declarar);
- decodificación con límite explícito de píxeles (`maxPixels = 40 000 000`) antes
  de materializar el bitmap completo, cuando el motor lo permita;
- tiempo máximo por operación y `photo_fail` en timeout;
- el proceso corre aislado por petición: un fallo no afecta a otra persona.

Se declara aquí porque un modelo de seguridad que omite esto no es un modelo de
seguridad, es un folleto.

---

## §8 · Observabilidad

Las trazas de escritura deben permitir reconstruir un incidente **sin** contener
datos sensibles:

| Evento | Campos | Prohibido |
|---|---|---|
| `photo_upload_url_issued` | `version`, `profile`, `expiresIn` | la URL, el token |
| `photo_upload_rejected` | `version`, `reason` cerrado | el contenido |
| `photo_processing_started` | `version` | la ruta |
| `photo_processing_failed` | `version`, `reason` cerrado (`size_mismatch`, `unsupported_format`, `dimensions`, `derivative_size`, `processing_error`) | texto del motor |
| `photo_ready` | `version`, `blurredBytes`, `width`, `height` | el original |

`process_error` en la tabla se sanea a un código cerrado de ≤200 caracteres
(la propia función ya lo hace con `left(..., 200)`).

---

## §9 · Declaración

```
SERVICE_ROLE_BROWSER_EXPOSURE = NEVER
```

Mecanismo que lo garantiza, no promesa:

1. La clave se lee en un único módulo (`src/server/photo/route.ts`) marcado como
   servidor; `client-server-boundary.test.ts` falla si el cliente lo importa.
2. El manifiesto la declara `server-secret-store`, `allowedInClient: false`.
3. El bundle del cliente se comprueba en el gate de entorno: si aparece
   `service_role` en el artefacto, el build falla
   (`V2_RUNTIME_ENV_QA_OVERRIDE_DESIGN_R1.md` §3.2, regla 6).
4. Ninguna de las tres arquitecturas comparadas en §3 la necesita en el cliente,
   ni siquiera la descartada.
