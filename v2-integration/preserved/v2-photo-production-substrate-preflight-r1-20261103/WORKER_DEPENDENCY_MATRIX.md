# WORKER DEPENDENCY MATRIX

```
gate previo: V2_PHOTO_WORKER_PRODUCTION_HOST_READINESS_R1 = PHOTO_WORKER_HOST_PACKAGE_READY
host:        NOT_ASSIGNED (esperado; no se instaló nada)
worker.ts:   SHA 94b62c64b544c2879ded3a1d7b1133cdcbca5f29cebc1e273b3584a1e0874992
patch:       NO aplicado
```

El worker no se ejecutó, no se instaló y no se desplegó. Esta matriz sólo
declara de qué depende para poder arrancar en Production.

## 1. Matriz de dependencias

| # | Dependencia | Requirement | Estado medido 2026-11-03 | Bloquea arranque |
|---:|---|---|---|---|
| 1 | `PHOTO_CORE_APPLIED` | tablas P1 + RPC P1 en Production | **NO** — 0/9 tablas, 0/9 RPC P1 | **SÍ** |
| 2 | `BUCKETS_READY` | `profile-original`, `profile-blurred`, privados, límites y MIME | **NO** — ambos `400 / 404 Bucket not found` | **SÍ** |
| 3 | `RPC_READY` | `photo_get_operation`, `photo_activate`, `photo_set_derivative`, `photo_fail`, `photo_cancel` | **NO** — 0/5 | **SÍ** |
| 4 | `PROCESSING_STATE_READY` | `profile_photo_versions.state` con transiciones e índices `one_ready` / `one_inflight` | **NO** — tabla ausente | **SÍ** |
| 5 | `RLS_READY` | RLS activo en las 4 tablas P1 | `UNREADABLE` (sin canal SQL) / no aplicable por ausencia | **SÍ** (no verificable) |
| 6 | `GRANTS_READY` | `service_role` con `all` en tablas P1 y `execute` en RPC de servicio; `anon`/`authenticated` sin acceso a tablas | `UNREADABLE` / no aplicable | **SÍ** (no verificable) |
| 7 | `RELEASE_READY` | release `approved` presente en el host, Bun 1.3.x | **NO** — host no asignado | **SÍ** |
| 8 | `HOST_READY` | Linux + systemd + usuario `chactivo-photo` + `/etc/chactivo/photo-worker.env` | **NO** — `HOST_NOT_ASSIGNED` | **SÍ** |
| 9 | `ENV_READY` | 3 nombres requeridos con ref `uvggszuvxdrdbaaedqyr`; `QA_ALLOWED_REF` ausente | local: nombres presentes y ref correcta; **env del host no existe** | **SÍ** |
| 10 | `WORKER_PATCH_APPLIED` | `worker.ts` sin import de `QA_ALLOWED_REF`; guard por `resolution.projectRef` | **NO** — `hasQaAllowedRefImport=true`, `hasProjectRefGuard=false` | **SÍ** |
| 11 | `AUTHORIZED_WINDOW` | ventana de Production aprobada por el dueño | **NO** | **SÍ** |

## 2. Dependencias funcionales del worker sobre RPC

El worker consume, en este orden:

| Paso | RPC | Capa | Presente en Production |
|---|---|---|---|
| 1. reclamar trabajo | `photo_get_operation` / barrido de `profile_photo_versions` en `processing` | P1 | no |
| 2. registrar derivado | `photo_set_derivative(uuid, text, integer)` | P1 servicio | no |
| 3. fallar | `photo_fail(uuid, text)` | P1 servicio | no |
| 4. cancelar | lee estado; `photo_cancel` es del cliente | P1 | no |

El worker **no** llama a `is_eligible`, `person_card` ni a las RPC `*_reveal`.
Su dependencia es exclusivamente P1. Esto es relevante: el worker puede
operar en cuanto P1 esté aplicado, aun con P2 pendiente. Lo que no funcionará
es la exhibición a terceros.

## 3. Dependencias del cliente sobre el worker

| Ruta | Necesita worker | Sin worker |
|---|---|---|
| `POST /api/photo/blur` (terceros) | sí para el derivado | `403 ONBOARDING_REQUIRED` (falta `is_eligible`) |
| `GET /api/photo/original` (dueño) | no | funciona |
| estado de operación | sí para pasar de `processing` a `ready` | se queda en `processing` hasta `upload_expired` → `failed` |

## 4. Secret boundary del worker

| Elemento | Estado |
|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | requerida; sólo en el entorno del proceso |
| Valores leídos / impresos / copiados | **NO** (`valuesPrinted: false` en `recon.json`) |
| `QA_ALLOWED_REF` en env de Production | ausente (`qaAllowedRefPresent: false`) |
| `RUNTIME_TARGET` en env de Production | ausente |
| Ref del `.env` de Production | `uvggszuvxdrdbaaedqyr` (correcta) |
| Bundle cliente: JWT de servicio | 0 |
| Bundle cliente: ocurrencias textuales | 1 archivo (`runtime-BmDpMwhX.js`) con 1 `service_role` y 12 `lbabocnkv…` en texto de evidencia; no explotable, pero conviene regenerar el build de Production sin esos textos |

## 5. Consecuencia

El worker es la **última** pieza de la cadena, no la primera. Orden real:

```
P1 aplicado → buckets creados → RLS/grants verificados
  → patch del worker aplicado → host asignado → Bun + release
  → env de Production → ventana → arranque → worker.ready
```

Los pasos 1–3 son de este frente (SCOTTX). El punto 3 está bloqueado por la
falta de canal SQL y debe resolverse con el verifier. Host, Bun, release, env y
ventana son acciones del dueño.
