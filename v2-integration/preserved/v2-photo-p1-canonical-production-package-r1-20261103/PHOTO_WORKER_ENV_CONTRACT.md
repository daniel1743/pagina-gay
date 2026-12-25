# PHOTO WORKER · ENV CONTRACT

```
gate:     V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1
target:   uvggszuvxdrdbaaedqyr
host:     NOT_ASSIGNED
estado:   CONTRATO / NO EJECUTADO
```

Este documento fija **nombres y reglas**. Ningún valor real se escribe, imprime
ni copia. El archivo del host es `/etc/chactivo/photo-worker.env`
(`root:chactivo-photo 0640`).

## 1. Inventario

| Variable | Clase | Requerida | Producción | Regla |
|---|---|---|---|---|
| `VITE_SUPABASE_URL` | no secreto | sí | `https://uvggszuvxdrdbaaedqyr.supabase.co` | comparación **exacta**; cualquier otra aborta (`url_mismatch`) |
| `VITE_SUPABASE_ANON_KEY` | no secreto (clave pública) | sí | JWT `role=anon`, `ref=uvggszuvxdrdbaaedqyr` | se valida y se descarta |
| `SUPABASE_SERVICE_ROLE_KEY` | **SECRETO** | sí | JWT `role=service_role`, `ref=uvggszuvxdrdbaaedqyr` | sólo en el entorno del proceso |
| `SUPABASE_URL` | no secreto | no | alias de `VITE_SUPABASE_URL` | se usa sólo si falta el `VITE_` |
| `SUPABASE_ANON_KEY` | no secreto | no | alias | idem |
| `RUNTIME_TARGET` | no secreto | no | **ausente** o `production` | `qa` prohibido; valor desconocido aborta |
| `QA_ALLOWED_REF` | QA-only | no | **debe estar ausente** | cualquier valor aborta en `env-verify.sh` |
| `APP_BASE_URL` | no secreto | no | sólo smoke | no pertenece al entorno del worker |

`--env <ruta>` es un argumento de CLI del worker y sólo se usa en pruebas
locales. La unidad systemd **no** lo usa: carga `EnvironmentFile`.

## 2. Regla de resolución

`resolveRuntimeEnvironment` (`src/shared/runtime-environment.ts`):

1. `RUNTIME_TARGET` ausente ⇒ `production`. No hay fallback silencioso.
2. `qa` exige **dos** llaves: `RUNTIME_TARGET=qa` **y** `QA_ALLOWED_REF` exacto.
3. La URL se compara exacta contra el manifiesto.
4. La clave anon se decodifica, se exige `role=anon` y `ref` del entorno, y se
   descarta.

En Producción, `env-verify.sh` aborta si `QA_ALLOWED_REF` tiene valor o si
`RUNTIME_TARGET=qa`.

## 3. Regla de la clave de servicio (tras el patch)

`PHOTO_WORKER_PRODUCTION_PATCH_CANDIDATE.diff` sustituye:

```ts
if (payload.ref !== QA_ALLOWED_REF) { ... }
```

por:

```ts
if (payload.ref !== resolution.projectRef) { ... }
```

Consecuencia: la clave de servicio debe pertenecer al entorno **resuelto**. Sin
`RUNTIME_TARGET`, ese entorno es Production, y una clave de QA se rechaza. El
log `worker.ready` incluye `target` para dejar rastro del entorno elegido.

## 4. Verificación posterior al patch — corrección de un chequeo previo

`preserved/v2-photo-worker-production-host-readiness-r1-20261102/ENV_MATRIX.md`
sugería:

```bash
grep -n "QA_ALLOWED_REF" tools/photo-worker/worker.ts   # esperado: sin coincidencias
```

**Ese chequeo es incorrecto y queda superseded.** Tras el patch el archivo
conserva dos usos legítimos:

| Línea | Uso | ¿Es un guard QA? |
|---|---|---|
| comentario de cabecera | documenta el modo QA | no |
| `qaAllowedRef: process.env['QA_ALLOWED_REF']` | entrada del resolvedor compartido | no: sin `RUNTIME_TARGET=qa` no se mira |

El chequeo correcto —el que ya aplica `scripts/apply-patch.sh`— es el
específico:

```bash
grep -q "payload.ref !== QA_ALLOWED_REF" tools/photo-worker/worker.ts   # debe FALLAR
grep -q "payload.ref !== resolution.projectRef" tools/photo-worker/worker.ts  # debe PASAR
```

## 5. Ausencia de secretos

| Regla | Estado |
|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` en git | no |
| Clave en `argv` | no: sólo `EnvironmentFile` |
| Clave en logs | no: el worker nunca la registra |
| Clave en build cliente | no (ver `SECRET_BOUNDARY_RECHECK.md`) |
| Valores en este paquete | ninguno; sólo nombres |

## 6. Comando del worker

```bash
/usr/local/bin/bun tools/photo-worker/worker.ts --interval-ms 2000
```

Modos disponibles (no ejecutados):

```
bun worker.ts                     # vigilancia continua
bun worker.ts --once              # un lote
bun worker.ts --sweep             # informe de huérfanos (dry-run)
bun worker.ts --sweep --apply --profile <uuid> --older-than-minutes 0
```

`--sweep --apply` exige `--profile`: no hay purga global ni de terceros.

## 7. Qué NO cambia este patch

- No añade reintentos automáticos: el procesador ya clasifica `retryable`
  (`rules_unavailable`, `original_unavailable`, `rpc_transient`, `upload_failed`,
  …) y deja la fila en `processing` para el barrido de huérfanos.
- No cambia la idempotencia: la subida del derivado es upsert a la misma ruta y
  `photo_set_derivative` sólo actúa sobre `processing`.
- No cambia el manejo de fallos: `photo_fail` sigue siendo la única puerta a
  `failed` con `process_error`.
- No introduce secretos ni endpoints.
