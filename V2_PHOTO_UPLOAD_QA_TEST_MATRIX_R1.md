# V2 · Matriz de pruebas QA — productor de foto

**Archivo:** `V2_PHOTO_UPLOAD_QA_TEST_MATRIX_R1.md`
**Gate:** `V2_PHOTO_UPLOAD_PRODUCER_BACKEND_PREFLIGHT_R1`
**Clase:** `TEST_PLAN` · **no ejecutada**
**Fecha:** 2026-10-29

> **NO remote SQL. NO Production. NO deploy.**
> Ninguna prueba de este documento se ha ejecutado.

---

## §0 · Precondiciones globales

| # | Requisito | Estado |
|---|---|---|
| G1 | Proyecto QA `lbabocnkvdxjuddbaaarn` confirmado en pantalla | pendiente |
| G2 | **Dos** identidades de prueba creadas por el owner (`createUser`) | **pendiente** |
| G3 | `platform_settings['photo_rules']` sembrado | presente (ART03) |
| G4 | Buckets `profile-original` / `profile-blurred` presentes | presente (R4) |
| G5 | Endpoints de escritura implementados (upload-url, activate+derive) | **no existen** |
| G6 | Motor de derivado cableado con `sharp` | **no existe** |

**G5 y G6 son bloqueantes de ejecución.** Sin ellos, las pruebas 1, 6, 7, 9, 10,
15 no tienen sujeto. Las pruebas 2, 3, 4, 5, 8, 11, 12, 13, 14 sí pueden
ejecutarse contra las RPC actuales sin endpoints nuevos — es deliberado: la
matriz sirve también para verificar el dominio **antes** de construir el puente.

Identidades:

| Alias | Papel |
|---|---|
| `A` | dueño de la foto |
| `B` | tercero, elegible, sin relación con A |

Limpieza: cada prueba deja sus versiones y objetos; el cierre borra objetos con
`service_role` y verifica con `PHOTO_ORPHAN_SCAN` que no queda nada.

---

## §1 · Matriz

| # | Escenario | Auth | Bloqueada por |
|---|---|---|---|
| P1 | una cuenta sube su propia foto | sí | G5, G6 |
| P2 | otra cuenta no puede subir por ella | sí | — |
| P3 | tipo inválido | sí | — |
| P4 | tamaño excedido | sí | — |
| P5 | cancelación | sí | — |
| P6 | reintento tras fallo | sí | G6 (para provocar el fallo) |
| P7 | fallo del derivado | sí | G6 |
| P8 | activar antes del derivado | sí | — |
| P9 | reemplazo | sí | G5, G6 |
| P10 | invalidación de reveal por reemplazo | sí | G5, G6 |
| P11 | bloqueo/revocación no se ven afectados | sí | — |
| P12 | detección de huérfanos | no | — |
| P13 | `service_role` fuera del navegador | **no** | — |
| P14 | onboarding incompleto antes de `ready` | sí | — |
| P15 | onboarding avanza tras `ready` | sí | G5, G6 |

### §1.1 · Las cinco comprobaciones que no necesitan usuario

No son recorridos de producto: son comprobaciones de sustrato. Se cuentan
aparte porque un `PASS` suyo **no** dice que una persona pueda subir una foto,
sólo que la superficie no está abierta de más.

| # | Comprobación | Tipo | Cómo |
|---|---|---|---|
| N1 | llamar sin sesión no produce efecto | negativa | `photo_begin_upload` como `anon` → `AUTH_REQUIRED`; `photo_activate` idem |
| N2 | no hay política SELECT sobre los buckets | catálogo | `pg_policies` sobre `storage.objects` con `cmd='SELECT'` y bucket en (`profile-original`,`profile-blurred`) → **0 filas** |
| N3 | no hay política DELETE | catálogo | ídem con `cmd='DELETE'` → **0 filas** |
| N4 | `service_role` fuera del navegador | catálogo + artefacto | `has_function_privilege('authenticated','public.photo_set_derivative(uuid,text,integer)','EXECUTE')` → `false`; y `grep -c service_role` sobre el bundle → `0` |
| N5 | el escaneo de huérfanos es de sólo lectura | catálogo | `photo_orphan_scan` ejecutable sólo por `service_role`; conteo de `storage.objects` igual antes y después |

P13 ejecuta N4 en su forma completa; P12 ejecuta N5. **N1, N2 y N3 no tienen
número de escenario y sólo existen aquí.**

---

## §2 · Detalle

### P1 · Una cuenta sube su propia foto

```
con bearer de A:
  select photo_begin_upload(412345, 'image/jpeg')
    → state = 'pending_upload'
    → uploadPath = '<uuidA>/<x>/original.jpg'
    → uploadPath empieza por el uid de A

  POST /api/photo/upload-url { operationId }        [implementación futura]
  PUT <uploadUrl> con los bytes reales
  POST /api/photo/activate { operationId, expectedPhotoVersion: null }

  select photo_get_operation(operationId)
    → state = 'ready'
    → photoVersion presente
```

**PASS** si `state='ready'`, existe objeto en `profile-blurred` y el original
sigue en `profile-original`. **FAIL** si queda en `processing` (el worker no
corrió) o si `blurred_path` está vacío.

### P2 · Otra cuenta no puede subir por ella

```
con bearer de B:
  intento de escritura en '<uuidA>/...'
    → rechazado por la política de Storage (4xx)
  select photo_begin_upload(...)
    → crea versión de B, NUNCA de A (no hay parámetro de perfil)
  select photo_activate(<operationId de A>, null)
    → NOT_FOUND: photo operation
```

**PASS** si las tres se comportan así. La segunda mitad es la importante:
`photo_begin_upload` **no acepta** un id de perfil, así que «subir por otra
persona» no es expresable. Se prueba como propiedad, no como caso.

### P3 · Tipo inválido

```
photo_begin_upload(1000, 'image/gif')     → INVALID_MIME
photo_begin_upload(1000, null)            → INVALID_MIME
```
Además, sin poder activar nada: el bucket rechaza un `content-type` fuera de
`allowed_mime_types` en la subida directa.

**PASS** si ambas lanzan `INVALID_MIME` y **no** se crea fila.

### P4 · Tamaño excedido

```
photo_begin_upload(10485761, 'image/jpeg')  → INVALID_SIZE
photo_begin_upload(0, 'image/jpeg')         → INVALID_SIZE
```
Y el caso que el RPC no puede ver:

```
declarar 1 byte, subir 6 MB reales
  → photo_activate acepta (sólo comprueba existencia)
  → el motor detecta size_mismatch → photo_fail
  → estado final 'failed', process_error 'size_mismatch'
```

**PASS** si el estado final es `failed` y **nunca** `ready`. Este es el caso que
demuestra que la autoridad es el motor, no la declaración.

### P5 · Cancelación

```
begin → (subida parcial) → photo_cancel(operationId, 'qa')
  → state = 'failed', process_error = 'cancelled_by_owner'
photo_cancel(<operationId de otra persona>)  → NOT_FOUND
```

**PASS** si el estado final es `failed` y el objeto huérfano lo detecta P12.

### P6 · Reintento

```
tras un 'failed', photo_begin_upload(..., 'image/jpeg')
  → version_no = anterior + 1
  → NUEVA fila, no reutiliza la fallida
```

**PASS** si `version_no` incrementa y la fila fallida sigue `failed` (la historia
no se reescribe).

### P7 · Fallo del derivado

Provocar con un fichero que decodifica mal (truncado) o forzando error del motor.

```
photo_activate → processing
motor falla → photo_fail(version, 'processing_error')
  → state = 'failed'
  → process_error sin texto del motor
```

**PASS** si el estado es `failed`, `process_error` es un código cerrado y la
persona **conserva** su versión `ready` anterior si la tenía.

### P8 · Activar sin que exista el objeto

```
photo_begin_upload(...)  y NO subir nada
photo_activate(operationId, null)
  → UPLOAD_NOT_FOUND
  → la fila sigue en 'pending_upload' (no se corrompe)
```

**PASS** si lanza `UPLOAD_NOT_FOUND` y la fila no cambia de estado.

### P9 · Reemplazo

```
A tiene versión V1 'ready'
A sube V2 y llega a 'ready'
  → V1.state = 'retired', retired_at no nulo
  → exactamente una 'ready' por perfil
  → version_no = 2
```

**PASS** si hay exactamente una `ready` y V1 quedó `retired` en el **mismo**
momento en que V2 pasó a `ready` (no antes).

### P10 · Invalidación de reveal por reemplazo

```
B tiene concesión 'granted' sobre V1
A reemplaza la foto → V1 'retired'
  → photo_reveal_requests de V1: state = 'invalidated',
    invalidated_reason = 'photo_replaced', revision + 1
  → B solicita original de V1 → NOT_AUTHORIZED (403 en el endpoint)
  → B solicita original de V2 → no hay concesión
```

**PASS** si la concesión queda `invalidated` y el handle viejo no sirve bytes.

### P11 · Bloqueo y revocación no se ven afectados

```
A concede a B; B bloquea a A
  → concesiones afectadas pasan a 'invalidated' (motivo de bloqueo)
B desbloquea a A
  → NADA se reactiva: 'invalidated' es terminal
```

**PASS** si desbloquear no resucita ninguna concesión — es la prueba que
distingue «invalidado» de «revocado».

### P12 · Detección de huérfanos

```
PHOTO_ORPHAN_SCAN()   [candidato SQL, service_role]
  → lista objetos de profile-original cuyo path no pertenece a ninguna
    versión en pending_upload | processing | ready
```

Provocar: subir un objeto sin `photo_begin_upload`, o cancelar tras subir.

**PASS** si el objeto aparece en el resultado y, tras la limpieza, desaparece.
**FAIL** si el escaneo no lo ve — significaría que el criterio de prefijo está
mal y la limpieza de cuentas dejaría bytes.

### P13 · `service_role` fuera del navegador

```
select count(*) from pg_proc where proname = 'photo_set_derivative';
  → has_function_privilege('authenticated', oid, 'EXECUTE') = false

bundle del cliente:
  grep 'service_role' dist/**  → 0 coincidencias
  grep 'service_role' en los módulos importados por el cliente → 0
```

**PASS** si no hay concesión a `authenticated` y el literal no aparece en el
bundle. **Se puede ejecutar hoy**, sin usuarios.

### P14 · Onboarding incompleto antes de `ready`

```
A con onboarding pendiente de foto:
  begin_upload → 'pending_upload'
    onboarding_requirement_state → photo.satisfied = false
    onboarding_get_state().stage = 'photo'
  subir objeto (sin activar)
    → sigue false, stage 'photo'
  photo_activate → 'processing'
    → sigue false, stage = 'processing'
```

**PASS** si en los tres momentos `photo.satisfied = false` y `is_eligible(A) =
false`. **FAIL** si cualquier paso intermedio marca la foto como satisfecha — es
el error que permitiría entrar sin foto.

### P15 · Onboarding avanza tras `ready`

```
secuencia completa → state = 'ready'
  onboarding_requirement_state → photo.satisfied = true
  onboarding_complete(photoVersion, clientMutationId)
    → stage = 'complete'
  is_eligible(A) = true
  /ahora accesible
```

Y el caso de carrera:

```
onboarding_complete(versionV1) cuando ya existe V2 'ready'
  → PHOTO_VERSION_CHANGED (no completa con una versión retirada)
```

**PASS** si completa sólo con la versión vigente y rechaza la retirada.

---

## §3 · Lo que la matriz no prueba

- **No prueba el derivado real** hasta que exista el motor (G6). P7 y P15 se
  marcarían `NOT_EXERCISED`, no `PASS`.
- **No prueba los endpoints** hasta que existan (G5). P1, P9, P10, P15 dependen
  de ellos.
- **No prueba un recorrido desde el navegador** (subida real con `fetch` desde
  el cliente): eso es E2E y exige además sesión, que este gate no tiene.

Un `PASS` de esta matriz significa «el dominio hace lo que dice», no «la persona
puede registrarse». Esa distinción se mantiene en el veredicto del gate.

---

## §4 · Orden de ejecución recomendado

```
1. N1–N5 (P13, P12)   sin auth, sin endpoints     → puede correr ya
2. P2, P3, P4, P5, P8, P11, P14   con 2 usuarios, sin endpoints
3. (implementación: motor + endpoints, W1–W5)
4. P1, P6, P7, P9, P10, P15
5. limpieza con PHOTO_ORPHAN_SCAN + verificación de que queda 0
```

El paso 1 no depende de nada: se puede cerrar hoy. El paso 2 depende sólo de
que el owner autorice dos identidades. Eso permite certificar parte del dominio
sin esperar a la implementación.

> **Conteo, dicho con precisión.** Los recuentos fáciles aquí se equivocan. Hay
> **5 comprobaciones** ejecutables sin usuario, pero sólo **2 escenarios
> numerados** (P12, P13). Las otras tres son N1, N2 y N3. Y de los 15 escenarios,
> 13 exigen identidades reales. El preflight (§L) usa la misma cuenta.
