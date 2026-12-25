# OWNER ACTIONS — Photo Worker Host Readiness

Gate: `V2_PHOTO_WORKER_PRODUCTION_HOST_READINESS_R1`
Solo acciones humanas inevitables. **No se solicitan claves ni valores ahora.** No pegar secretos en chat, issues, commits ni logs.

## Acciones

### 1. Asignar host Linux persistente

- **OWNER_ACTION:** obtener o asignar un host Linux con systemd, root/sudo y salida HTTPS/DNS.
- **WHEN:** antes de la promocion de foto a Production.
- **NEEDS_CREDENTIAL:** SI (acceso de aprovisionamiento/SSH al host).
- **BLOCKS:** instalacion, systemd, worker, smoke.
- **DONE_WHEN:** el owner confirma host y acceso; `uname -s` = Linux; `systemctl` disponible.

### 2. Instalar Bun 1.3.x en la ruta absoluta

- **OWNER_ACTION:** instalar Bun `1.3.x` en `/usr/local/bin/bun` (fuera del paquete).
- **WHEN:** antes del `precheck`.
- **NEEDS_CREDENTIAL:** NO (requiere root/sudo).
- **BLOCKS:** `precheck.sh:15-20`, `install.sh:24-27`, `ExecStart`.
- **DONE_WHEN:** `bun --version` empieza por `1.3.` y `/usr/local/bin/bun` es ejecutable.

### 3. Colocar el release completo

- **OWNER_ACTION:** copiar/checkout de `approved/` en `/opt/chactivo/release/approved` (worker + `src/shared` + `src/server/photo/derivative/*`), y el paquete en `/opt/chactivo/runtime-package`.
- **WHEN:** antes del `precheck`.
- **NEEDS_CREDENTIAL:** SI si el repositorio es privado; NO si se copia localmente.
- **BLOCKS:** `precheck.sh:22-25`, `install.sh:19-20`.
- **DONE_WHEN:** existen `worker.ts`, `runtime-environment.ts`, `processor.ts` y `supabase-io.ts` en las rutas esperadas.

### 4. Rellenar el env file de Produccion

- **OWNER_ACTION:** crear `/etc/chactivo/photo-worker.env` desde el ejemplo y rellenar **solo** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY`; dejar `RUNTIME_TARGET` ausente/`production`; no añadir `QA_ALLOWED_REF`.
- **WHEN:** antes del `precheck`, en el host, con editor local.
- **NEEDS_CREDENTIAL:** SI (claves de Produccion; la de servicio es secreta).
- **BLOCKS:** `env-verify`, `install`, worker.
- **DONE_WHEN:** `env-verify.sh` PASS; permisos `0640 root:chactivo-photo`; el archivo no esta en git.
- **REGLA:** la clave de servicio no se pasa por argumento, no se imprime y no se guarda en el paquete.

### 5. Autorizar la ventana de Production

- **OWNER_ACTION:** autorizar por escrito la ventana que cubre: aplicar `PHOTO_CORE_PRODUCTION_CANDIDATE.sql`, instalar/arrancar el worker y ejecutar el smoke con un actor desechable.
- **WHEN:** antes de cualquier mutacion en `uvggszuvxdrdbaaedqyr`.
- **NEEDS_CREDENTIAL:** NO (es autorizacion, no clave).
- **BLOCKS:** SQL de foto, STEP 6 en adelante, smoke.
- **DONE_WHEN:** referencia de ventana/gate registrada y operador designado.

### 6. Confirmar app y dominio para el smoke

- **OWNER_ACTION:** confirmar si el servidor de aplicacion con `/api/photo/*` estara desplegado y entregar el `APP_BASE_URL` real para el smoke.
- **WHEN:** antes del STEP 11.
- **NEEDS_CREDENTIAL:** NO.
- **BLOCKS:** smoke completo; sin esto el smoke queda parcial (`ENDPOINT_CHECKS=SKIPPED`).
- **DONE_WHEN:** URL de app confirmada o decision explicita de smoke parcial.

### 7. Resolver o aceptar la deriva documental de systemd

- **OWNER_ACTION:** decidir si se corrige `WORKER_DEPLOYMENT.md:90-119` en un gate de documentacion posterior (no en este).
- **WHEN:** antes de entregar el paquete a un operador que pueda copiar el snippet en vez de la unidad.
- **NEEDS_CREDENTIAL:** NO.
- **BLOCKS:** no bloquea la instalacion por `install.sh`; solo evita un error operativo.
- **DONE_WHEN:** decision registrada; la unidad autoritativa sigue siendo `systemd/chactivo-photo-worker.service`.

## Resumen

```
OWNER_ACTIONS_TOTAL = 7
NEED_CREDENTIAL_YES = 3 (host, release privado si aplica, env de Produccion)
NEED_CREDENTIAL_NO  = 4 (Bun/root, autorizacion de ventana, app/dominio, decision documental)
CREDENTIALS_REQUESTED_NOW = NO
```

Ninguna accion de este documento se ejecuto en este gate.
