# ENV MATRIX — Photo Worker (Producción)

Gate: `V2_PHOTO_WORKER_PRODUCTION_HOST_READINESS_R1`
Solo se documentan **nombres** y reglas. **Ningun valor fue leido, impreso ni copiado.** No hay secretos en este paquete.

Fuentes: `env/photo-worker.env.example`, `scripts/env-verify.sh`, `scripts/lib-env.sh`, `approved/tools/photo-worker/worker.ts:78-108`, `approved/src/shared/runtime-environment.ts`, `artifacts/WORKER_PRODUCTION_PATCH.diff`.

## Inventario

| Variable | Clase | Requerida | Produccion | Regla | Fuente |
|---|---|---|---|---|---|
| `VITE_SUPABASE_URL` | `NON_SECRET` | SI | `PRODUCTION_REQUIRED` | URL exacta `https://uvggszuvxdrdbaaedqyr.supabase.co`; cualquier otra aborta (`url_mismatch`) | `env-verify.sh:23,61-64`; `lib-env.sh:4-5` |
| `SUPABASE_URL` | `NON_SECRET` | NO | alias aceptado | Solo se usa si falta `VITE_SUPABASE_URL`; misma validacion exacta | `worker.ts:79`; `env-verify.sh:15` |
| `VITE_SUPABASE_ANON_KEY` | `NON_SECRET` (clave publica) | SI | `PRODUCTION_REQUIRED` | JWT `role=anon` y `ref=uvggszuvxdrdbaaedqyr`; se valida y se descarta | `env-verify.sh:35`; `lib-env.sh:75-82` |
| `SUPABASE_ANON_KEY` | `NON_SECRET` (clave publica) | NO | alias aceptado | Solo si falta la variante `VITE_`; mismas reglas | `worker.ts:80`; `env-verify.sh:16` |
| `SUPABASE_SERVICE_ROLE_KEY` | `SECRET` | SI | `PRODUCTION_REQUIRED` | JWT `role=service_role` y `ref=uvggszuvxdrdbaaedqyr`; **solo en el entorno del proceso**; nunca en git, argv, URL, build cliente ni logs | `env-verify.sh:37,66-73`; `worker.ts:81,95-104` |
| `RUNTIME_TARGET` | `NON_SECRET` | NO | ausente o `production` | `qa` prohibido en Produccion; cualquier otro valor aborta (`unknown_target`); no se normaliza | `runtime-environment.ts:90-94`; `env-verify.sh:25-29` |
| `QA_ALLOWED_REF` | `QA_ONLY_FORBIDDEN` | NO | **debe estar ausente** | Cualquier asignacion activa en el env de Produccion aborta `env-verify.sh`; una linea comentada no se carga | `env-verify.sh:31-33`; `RUNBOOK.md:35` |
| `APP_BASE_URL` | `NON_SECRET` | NO | solo smoke | No pertenece al env del worker; se pasa al smoke para comprobar `/api/photo/*`. Sin el, el smoke omite endpoints y queda parcial | `RUNBOOK.md:36,214-224`; `smoke.sh:20-21` |

`--env <ruta>` es un argumento CLI del worker, no una variable. La unidad **no** lo usa: carga el entorno con `EnvironmentFile=/etc/chactivo/photo-worker.env` (`chactivo-photo-worker.service:14`). `lib-env.sh:21` solo carga los siete nombres listados; cualquier otro nombre del archivo se ignora.

## Separacion obligatoria

```
REQUIRED              = VITE_SUPABASE_URL | VITE_SUPABASE_ANON_KEY | SUPABASE_SERVICE_ROLE_KEY
OPTIONAL              = SUPABASE_URL | SUPABASE_ANON_KEY | RUNTIME_TARGET | APP_BASE_URL (smoke)
QA_ONLY_FORBIDDEN     = QA_ALLOWED_REF (ausente) | RUNTIME_TARGET=qa (prohibido)
PRODUCTION_REQUIRED   = URL exacta + anon role=anon ref=prod + service role=service_role ref=prod
                        + RUNTIME_TARGET ausente/production + QA_ALLOWED_REF ausente
SECRET                = SUPABASE_SERVICE_ROLE_KEY
NON_SECRET            = VITE_SUPABASE_URL | SUPABASE_URL | VITE_SUPABASE_ANON_KEY | SUPABASE_ANON_KEY
                        | RUNTIME_TARGET | APP_BASE_URL
```

La clave anon es publica por diseno (viaja al cliente), pero sigue siendo una credencial: no se publica en documentacion ni se usa para escribir. La clave de servicio **nunca** sale del servidor.

## Guard QA tras aplicar el Production worker patch

Estado actual del fuente (patch NO aplicado): `worker.ts:22` importa `QA_ALLOWED_REF` y `worker.ts:99-101` rechaza cualquier `ref` distinto del QA. Ese es el bloqueo B2 del preflight.

El patch (`artifacts/WORKER_PRODUCTION_PATCH.diff`, SHA `0b212eee…58c4f`):

- elimina el import de `QA_ALLOWED_REF` (linea 17-18 del diff);
- sustituye `payload.ref !== QA_ALLOWED_REF` por `payload.ref !== resolution.projectRef` (linea 26-32);
- añade `target` a la linea `worker.ready` (linea 37-38).

Verificacion esperada **despues** del patch, antes de arrancar:

```bash
grep -n "QA_ALLOWED_REF" tools/photo-worker/worker.ts        # sin coincidencias
grep -n "payload.ref !== resolution.projectRef" tools/photo-worker/worker.ts  # coincidencia
```

`apply-patch.sh:31-35` ya impone ambas condiciones y aborta si no se cumplen.

Residual conocido y aceptado: `src/shared/runtime-environment.ts:37` conserva la constante `QA_ALLOWED_REF` y `:52-56` la entrada `qa`. **No es un guard del worker**: es data del resolvedor compartido; para elegir QA hacen falta a la vez `RUNTIME_TARGET=qa` y `QA_ALLOWED_REF` exacto (`runtime-environment.ts:122-124`), y el env de Produccion prohibe ambos. No se modifica el fuente en este gate.

Conclusion: **no queda un guard QA hardcodeado en `worker.ts` despues del patch**. La unica referencia QA restante es data del modulo compartido, cerrada por dos llaves y bloqueada por `env-verify.sh`.
