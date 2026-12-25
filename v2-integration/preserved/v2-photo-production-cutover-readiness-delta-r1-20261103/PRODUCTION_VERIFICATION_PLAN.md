# PRODUCTION VERIFICATION PLAN

```
estado: DISEÑO / NO EJECUTADO
target: uvggszuvxdrdbaaedqyr
regla:  este gate NO ejecuta ninguna de estas pruebas
```

Plan de verificación de la ventana futura. Sólo se ejecuta con autorización
explícita del dueño y con actores/artefactos de prueba autorizados. No es
smoke: crea datos reales en Production y debe limpiarse al final.

## 1. Actores y artefactos

| Elemento | Requisito | Nota |
|---|---|---|
| `OWNER_A` | cuenta de prueba autorizada en Production | no reutilizar una cuenta real; el dueño decide cómo se crea/elimina |
| `VIEWER_B` | cuenta de prueba elegible | necesaria para la presentación a terceros (requiere P2) |
| `OUTSIDER_C` | cuenta sin relación | prueba de aislamiento |
| Imagen | fixture determinista `synthetic_input.jpg` (`c272c01b…c58b6`, 960×720, 458 386 B) | no usar fotos de usuarios reales |
| Token anon | clave pública del proyecto Production | nunca `service_role` en el cliente |
| Token service_role | sólo en el servidor/worker | nunca en el harness del cliente, nunca impreso |

**Regla:** si el dueño no autoriza actores sintéticos en Production, la
verificación funcional se limita a las comprobaciones read-only (paso 12) y el
resto queda `PRODUCTION_WINDOW_PENDING`. No se usan cuentas reales "de paso".

## 2. Precondiciones

- Pasos 4–6 (`PRODUCTION_SEQUENCE.md`) PASS: P1 aplicado y verificado.
- Worker vivo con `worker.ready` correcto (paso 11).
- Smoke read-only PASS (paso 12).
- `blocks` vacío para los actores de prueba (o estado conocido).
- Baseline de datos no relacionados capturado (hashes) **antes** de crear nada.

## 3. Matriz de verificación

| # | Check | Método exacto | Esperado | Evidencia | Si falla |
|---:|---|---|---|---|---|
| V1 | **Upload autenticado del dueño** | `POST /rest/v1/rpc/photo_begin_upload` → `POST /storage/v1/object/profile-original/<A>/<uuid>/original.jpg` con anon key + bearer de A, **sin `x-upsert`** → `POST /rest/v1/rpc/photo_activate` | begin 200; upload **200**; activate 200; versión `processing` | status HTTP, `photo_version_id`, ruta emitida | hard stop (policy/contrato roto) |
| V2 | **Anon denegado** | mismo upload sin bearer | **400/401 AccessDenied**, 0 bytes | status | hard stop |
| V3 | **Upload ajeno denegado** | B intenta escribir en `<A>/…` | **400 AccessDenied** | status | hard stop |
| V4 | **Original privado** | `GET /storage/v1/object/profile-original/<A>/…` con bearer de A, y con anon, y con C | **400/401**, 0 bytes en los tres | status + bytes | hard stop |
| V5 | **Blur privado (Storage directo)** | `GET /storage/v1/object/profile-blurred/…` con bearer de A y de B | **400/401**, 0 bytes | status + bytes | hard stop |
| V6 | **Activación** | `photo_get_operation` / `photo_operation_vm` sobre la versión | estado `processing` → luego `ready`; `presentation.kind` coherente | JSON del VM (sin bucket/path) | investigar `process_error` |
| V7 | **Procesamiento del worker** | worker real (watch o un único trabajo); nunca drenar la cola | versión `ready`, `blurred_path` presente, `blurred_bytes` > 0 | journal `photo.*`; fila DB | hard stop si `failed` |
| V8 | **Estado `ready`** | `profile_photo_versions` (service_role, en servidor) y VM | exactamente **una** `ready` para A; `blurred_path` no nulo | fila + índice | hard stop si dos `ready` |
| V9 | **Presentación del blur** | `GET /api/photo/blur?h=pv:<uuid>&v=<uuid>` como A y como B | **con P2**: 200, `image/webp`, bytes > 0, distinto del original. **sin P2**: 403 `ONBOARDING_REQUIRED` | status, MIME, bytes, sha256 | sin P2: registrar `P2_PRESENTATION_DEPENDENCY`; no declarar presentación completa |
| V10 | **Original del dueño** | `GET /api/photo/original?h=pv:<uuid>&v=<uuid>` como A | 200, MIME image/jpeg, bytes = original | status, bytes | hard stop |
| V11 | **Original ajeno sin grant** | mismo endpoint como B (sin request) | **403**, `sign_calls = 0` | status; contador de firmas del harness | hard stop |
| V12 | **Reemplazo** | segunda versión por el pipeline (begin → upload → activate → worker) | V1 `retired` + `retired_at`; V2 `ready`; una sola `ready` | filas | hard stop |
| V13 | **Grant antiguo invalidado** | request de B sobre V1 antes del reemplazo; consultar tras el reemplazo | `state='invalidated'`, `invalidated_reason='photo_replaced'`, `revision+1` | fila | hard stop |
| V14 | **Original antiguo denegado** | `photo_authorize_original(V1, B)`; `/api/photo/original` V1 como B; Storage directo | `NOT_AUTHORIZED`; **403**, 0 firmas; 400 | status + firmas | hard stop |
| V15 | **Blur antiguo no presentado** | `person_card`, `photo_operation_vm(V1)`, `/api/photo/blur` V1 | V1 no presentado; blur V1 **404** | JSON / status | hard stop |
| V16 | **Nuevo no hereda grant** | `photo_authorize_original(V2, B)` sin request propio | `NOT_AUTHORIZED` | error | hard stop |
| V17 | **Ventana firmada pre-existente** | firmar una URL para V1 **justo antes** del reemplazo; abrir inmediatamente y de nuevo tras TTL+2 s | inmediato: 200 (bytes); tras TTL: 400 | timestamps, status | documentar; no es fallo |
| V18 | **Bloqueo** | crear bloqueo dueño→viewer con grant vigente | grant `invalidated`; authorize `NOT_AUTHORIZED`; endpoint 403; unblock no resucita; grant nuevo posible | filas + status | hard stop si el grant sigue sirviendo |
| V19 | **Datos no relacionados sin cambios** | hashes de tablas y listados de Storage no sintéticos antes/después | **idénticos** | hashes | hard stop; documentar |
| V20 | **Limpieza** | borrado con predicados exactos por UUID/ruta sintéticos | 0 filas, 0 objetos, 0 usuarios de prueba | consultas de verificación | si queda residuo: nombrarlo, no borrar en bloque |

## 4. Orden de ejecución

```
baseline (hashes, catálogo)
   └─ V1 → V6 → V7 → V8 → V9/V10
         ├─ V2, V3, V4, V5, V11  (negativos, en cualquier momento tras V1)
         └─ V12 → V13 → V14 → V15 → V16 → V17
               └─ V18
   └─ V19 → V20 (cierre)
```

- V12–V17 no se ejecutan antes de que V7–V8 demuestren `ready`.
- V9 (terceros) se ejecuta **después** de comprobar si P2 `is_eligible` existe.
  Si no existe: se registra como dependencia y no se cuenta como fallo de P1.
- V18 puede ejecutarse antes o después de V12; si se ejecuta antes, el
  reemplazo necesita un grant nuevo para V13.

## 5. Evidencia a conservar

- Códigos HTTP, bytes y MIME; **nunca** tokens, rutas firmadas completas ni
  cookies.
- IDs de versión/request/evento creados por la prueba.
- Filas de estado (sin datos personales ajenos).
- Journal del worker (`worker.ready`, `photo.*`) **sin claves**.
- Hashes de baseline y final.
- Tiempos: emisión de URL firmada, reemplazo, expiración.

## 6. Criterios de parada

- Cualquier hard stop de `HARD_STOP_MATRIX.md` ⇒ detener la ventana.
- Un fallo de V9 por ausencia de P2 **no** es un hard stop: se nombra.
- Un fallo de V17 (ventana > TTL) sí es un hard stop de contrato.
- Si V19 detecta cambios no relacionados: detener y documentar; no "recuperar"
  sobrescribiendo.

## 7. Estado de este plan

```
VERIFICATION_PLAN_DESIGNED = YES
VERIFICATION_EXECUTED      = NO
PRODUCTION_CONTACTED       = NO
ACTORS_CREATED             = NO
DATA_MUTATED               = NO
```
