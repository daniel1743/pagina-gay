# INSTALLATION SEQUENCE — Photo Worker (Producción)

Gate: `V2_PHOTO_WORKER_PRODUCTION_HOST_READINESS_R1`
Secuencia extraida de `RUNBOOK.md` (SECUENCIA COPY/PASTE), `install.sh`, `precheck.sh`, `apply-patch.sh`, `ready-check.sh`, `health-check.sh`, `backlog-check.sh`, `stop-worker.sh`, `rollback-operativo.sh`.

**Todos los comandos son FUTUROS. NO se ejecutaron. No ejecutar fuera de la ventana autorizada.**

Variables de trabajo (no son secretos):

```bash
export PKG=/opt/chactivo/runtime-package
export RELEASE=/opt/chactivo/release/approved
export ENV_FILE=/etc/chactivo/photo-worker.env
```

## Indice

| STEP | Accion | Precondicion | Resultado esperado | Abortar si |
|---|---|---|---|---|
| 0 | Asignar host Linux persistente | Owner autoriza ventana y host | Host con systemd y sudo | No hay host |
| 1 | Preparar env file | Valores de Produccion disponibles solo en el host | Archivo con 3 valores, permisos 0600/0640 | Faltan nombres obligatorios o permisos incorrectos |
| 2 | `precheck.sh` | Núcleo de foto aplicado; bun 1.3.x; patch pendiente | `PRECHECK=PASS` | Cualquier `FAIL:` |
| 3 | `install.sh` | root; unidad y env presentes | `SHARP=RUNTIME_OK`, `INSTALL=PASS`, worker NO iniciado | Falta bun/sharp/unidad/env |
| 4 | `env-verify.sh` | Env completo | `ENV_VERIFY=PASS` | URL/JWT/target/QA/núcleo incorrectos |
| 5 | `apply-patch.sh` | Patch pendiente; confirmacion explicita | `PATCH_APPLIED=YES`, guard QA ausente | Guard QA sigue o `worker.ts` no cambia |
| 6 | `systemctl start` | Patch aplicado; SQL de foto aplicado | Unidad `active` | Unidad `failed` |
| 7 | `ready-check.sh` | Unidad activa | `READY_SIGNAL=PASS` con `target=production` | Sin señal o sin target production |
| 8 | Log check | Worker recien arrancado | `worker.ready` + `worker.idle`/`worker.drain` | `worker.fatal`, `worker.refused` o secreto impreso |
| 9 | `health-check.sh` | Unidad activa | `WORKER_HEALTH=UP` | `DOWN` |
| 10 | `backlog-check.sh` | Núcleo de foto aplicado | `BACKLOG=OK`, `PROCESSING_STALE_15M=0` | `BACKLOG=STALE` (rc 2) |
| 11 | `smoke.sh` | Autorizacion de mutacion; app desplegada (opcional) | `SMOKE=PASS` o parcial declarado | `SMOKE=FAIL` |
| 12 | STOP / rollback | Cualquier FAIL | `WORKER_STOPPED=YES`; datos intactos | Worker sigue activo |

---

## STEP 0 — Host

- **COMMAND_OR_ACTION:** asignar host Linux persistente con systemd, sudo/root y salida HTTPS/DNS. Instalar Bun 1.3.x en `/usr/local/bin/bun` (fuera de este paquete).
- **PRECONDITION:** ventana Production autorizada; owner confirma host.
- **EXPECTED_RESULT:** `uname -s` = `Linux`; `systemctl --version` responde; `bun --version` = `1.3.x`; `/usr/local/bin/bun` existe.
- **ABORT_IF:** no hay host, no hay systemd, Bun no es 1.3.x o no esta en la ruta absoluta.

## STEP 1 — Env file

- **COMMAND_OR_ACTION:**
  ```bash
  sudo install -d -o root -g root -m 0755 /etc/chactivo
  sudo install -o root -g root -m 0600 \
    "$PKG/env/photo-worker.env.example" "$ENV_FILE"
  sudo "${EDITOR:-vi}" "$ENV_FILE"
  ```
  Rellenar solo `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Dejar `RUNTIME_TARGET` comentado o en `production`. No añadir `QA_ALLOWED_REF`.
- **PRECONDITION:** valores de Produccion disponibles solo en el host; el archivo no esta en git.
- **EXPECTED_RESULT:** `stat -c '%a' "$ENV_FILE"` = `600` (install.sh lo pasara a `640`); `env-verify.sh` acepta refs y roles.
- **ABORT_IF:** faltan las tres variables, hay `QA_ALLOWED_REF`, `RUNTIME_TARGET` no es `production`/ausente, o el archivo es legible por otros.

## STEP 2 — Precheck

- **COMMAND_OR_ACTION:**
  ```bash
  sudo bash "$PKG/scripts/precheck.sh" "$RELEASE" "$ENV_FILE"
  ```
- **PRECONDITION:** `PHOTO_CORE_PRODUCTION_CANDIDATE.sql` ya aplicado y verificado; release con `tools/photo-worker/worker.ts`, `src/shared/runtime-environment.ts` y `src/server/photo/derivative/*`; patch **pendiente**.
- **EXPECTED_RESULT:** `PRECHECK=PASS` (incluye `git apply --check` PASS y `ENV_VERIFY=PASS`).
- **ABORT_IF:** host no Linux, Bun distinto de 1.3.x, faltan archivos del release, el patch ya esta aplicado (`precheck.sh:31-32` aborta a proposito), el patch no aplica, o el núcleo de foto no existe.

## STEP 3 — Install

- **COMMAND_OR_ACTION:**
  ```bash
  sudo INSTALL_CONFIRM=YES bash "$PKG/scripts/install.sh" "$RELEASE" "$ENV_FILE"
  ```
- **PRECONDITION:** root; unidad en `$PKG/systemd/`; env file presente con permisos 600/640; Bun en `/usr/local/bin/bun`.
- **EXPECTED_RESULT:** `SHARP=RUNTIME_OK`; `UNIT_INSTALLED=/etc/systemd/system/chactivo-photo-worker.service`; `INSTALL=PASS (worker NO iniciado)`; usuario/grupo `chactivo-photo` creados o existentes.
- **ABORT_IF:** falta `INSTALL_CONFIRM=YES`, no es root, falta la unidad/release/worker.ts/env, Bun no esta en PATH, `sharp` no carga, o falla la instalacion de dependencias.
- **NOTA:** `install.sh:58` ejecuta `systemctl enable`. La unidad queda habilitada para el proximo boot aunque no se haya arrancado. No reiniciar el host entre STEP 3 y STEP 5; si es inevitable, `sudo systemctl disable chactivo-photo-worker.service` y volver a habilitar tras el patch.

## STEP 4 — Env verify

- **COMMAND_OR_ACTION:**
  ```bash
  sudo bash "$PKG/scripts/env-verify.sh" "$ENV_FILE"
  ```
- **PRECONDITION:** env completo; núcleo de foto aplicado.
- **EXPECTED_RESULT:** `ENV_VERIFY=PASS`; URL exacta, anon `role=anon ref=uvgg…`, service `role=service_role ref=uvgg…`, target produccion, `QA_ALLOWED_REF` ausente, `profile_photo_versions` HTTP 200/206.
- **ABORT_IF:** cualquier `FAIL:`; HTTP 400/404 significa que falta el SQL de foto.

## STEP 5 — Apply patch

- **COMMAND_OR_ACTION:**
  ```bash
  sudo PATCH_APPLY_CONFIRM=YES \
    bash "$PKG/scripts/apply-patch.sh" "$RELEASE" \
    "$PKG/artifacts/WORKER_PRODUCTION_PATCH.diff"
  ```
- **PRECONDITION:** patch aun no aplicado; `worker.ts` con el guard QA original; release escribible por root.
- **EXPECTED_RESULT:** hash de `worker.ts` cambia; `PATCH_APPLIED=YES`; `PATCH_APPLY_CHECK=PASS`; `grep QA_ALLOWED_REF` sin coincidencias; `payload.ref !== resolution.projectRef` presente.
- **ABORT_IF:** falta confirmacion, el patch no aplica, el hash no cambia, el guard QA sigue, o no aparece la validacion contra el ref resuelto.
- **NO REPETIR STEP 2 DESPUES DE ESTE PASO:** `precheck.sh` falla a proposito cuando el patch ya esta aplicado.

## STEP 6 — Start

- **COMMAND_OR_ACTION:**
  ```bash
  sudo systemctl start chactivo-photo-worker.service
  ```
- **PRECONDITION:** STEP 3 y STEP 5 completos; SQL de foto aplicado; ventana autorizada.
- **EXPECTED_RESULT:** `systemctl is-active` = `active`.
- **ABORT_IF:** estado `failed` o `activating` sostenido; revisar `journalctl` antes de reintentar.

## STEP 7 — Ready check

- **COMMAND_OR_ACTION:**
  ```bash
  sudo bash "$PKG/scripts/ready-check.sh"
  ```
- **PRECONDITION:** unidad activa.
- **EXPECTED_RESULT:** `READY_SIGNAL=PASS`; la linea `worker.ready` contiene `"target":"production"` y `projectRef=uvggszuvxdrdbaaedqyr`.
- **ABORT_IF:** unidad no activa, sin `worker.ready` en 15 min, o `worker.ready` sin `target=production` (patch no aplicado o entorno equivocado).

## STEP 8 — Log check

- **COMMAND_OR_ACTION:**
  ```bash
  sudo journalctl -u chactivo-photo-worker.service -n 50 --no-pager
  sudo journalctl -u chactivo-photo-worker.service --since "-10 min" --no-pager \
    | grep -E 'worker\.(ready|idle|drain|fatal|refused)'
  ```
- **PRECONDITION:** STEP 6–7.
- **EXPECTED_RESULT:** `worker.ready` una vez; `worker.idle` cada ~2 s o `worker.drain` cuando hay trabajo; ningun `worker.fatal`/`worker.refused`; ningun valor de clave impreso.
- **ABORT_IF:** `worker.fatal`, `worker.refused`, ausencia de latido, o cualquier secreto visible en el log.

## STEP 9 — Health

- **COMMAND_OR_ACTION:**
  ```bash
  sudo bash "$PKG/scripts/health-check.sh"; echo "rc=$?"
  ```
- **PRECONDITION:** unidad activa.
- **EXPECTED_RESULT:** `WORKER_HEALTH=UP`; `rc=0`.
- **ABORT_IF:** `DOWN` (unidad inactiva, `worker.fatal` o sin latido en 45 s).

## STEP 10 — Backlog

- **COMMAND_OR_ACTION:**
  ```bash
  sudo bash "$PKG/scripts/backlog-check.sh" "$ENV_FILE"
  ```
- **PRECONDITION:** núcleo de foto aplicado; service role en el env.
- **EXPECTED_RESULT:** `BACKLOG=OK`; `PROCESSING_STALE_15M=0`.
- **ABORT_IF:** `BACKLOG=STALE` (rc 2), HTTP 404 (falta SQL) o error de consulta.

## STEP 11 — Smoke

- **COMMAND_OR_ACTION:**
  ```bash
  sudo PHOTO_SMOKE_CONFIRM=YES APP_BASE_URL="https://TU_DOMINIO_REAL" \
    bash "$PKG/scripts/smoke.sh" "$ENV_FILE"
  ```
  Sin app desplegada, omitir `APP_BASE_URL`: el smoke queda parcial y no se declara PASS completo.
- **PRECONDITION:** autorizacion escrita para crear/borrar un actor y subir bytes en Produccion; worker listo; endpoints de app disponibles (opcional).
- **EXPECTED_RESULT:** `SMOKE=PASS`; `ready` solo tras `worker.drain` con `activated>=1`; buckets privados; limpieza 404/0 filas/0 objetos.
- **ABORT_IF:** `SMOKE=FAIL`, `ready` sin worker, lectura directa de bucket permitida, o limpieza incompleta.

## STEP 12 — STOP / rollback si falla

- **COMMAND_OR_ACTION:**
  ```bash
  sudo bash "$PKG/scripts/stop-worker.sh" --disable
  sudo ROLLBACK_CONFIRM=YES REVERT_PATCH=YES \
    bash "$PKG/scripts/rollback-operativo.sh" "$RELEASE" \
    "$PKG/artifacts/WORKER_PRODUCTION_PATCH.diff"
  ```
  Despues, revertir el bundle SSR de la app a la release anterior (manual, `RUNBOOK.md:198-200`).
- **PRECONDITION:** fallo confirmado; logs preservados.
- **EXPECTED_RESULT:** `WORKER_STOPPED=YES`; `PATCH_REVERTED=YES`; datos de foto intactos.
- **ABORT_IF:** el worker sigue activo o se intenta borrar datos de usuarios.
