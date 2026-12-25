# RUNBOOK — worker de foto en Producción

Paquete: `v2-photo-worker-production-runtime-package-r1-20261102`
Ámbito: ejecución **sólo** dentro de la ventana Production autorizada.
Este documento no se ejecuta por sí solo y no contiene secretos.

## 0. Supuestos y rutas

| Elemento | Valor |
|---|---|
| Host | Linux con systemd |
| Runtime | Bun `1.3.x` ya instalado en `/usr/local/bin/bun` |
| Release | `/opt/chactivo/release/approved` (contiene `tools/photo-worker/worker.ts`) |
| Paquete | `/opt/chactivo/runtime-package` |
| Env | `/etc/chactivo/photo-worker.env` (`0640 root:chactivo-photo`) |
| Servicio | `chactivo-photo-worker.service` |
| Logs | journald (`journalctl -u chactivo-photo-worker.service`) |

Dependencia previa obligatoria: núcleo de foto aplicado en Producción
(`PHOTO_CORE_PRODUCTION_CANDIDATE.sql`). Sin `profile_photo_versions`, el
precheck y el env-verify fallan de forma explícita.

No instalar Bun desde este paquete. Verificar antes de la ventana:

```bash
bun --version    # debe ser 1.3.x
```

Variables de entorno — **sólo nombres**:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RUNTIME_TARGET` — opcional; ausente o `production`
- `QA_ALLOWED_REF` — **no debe existir**
- `APP_BASE_URL` — sólo para el smoke, fuera del env del worker

---

## 1. Comando de instalación

Copia la unidad y crea usuario/directorios. **No arranca** el worker.

```bash
export PKG=/opt/chactivo/runtime-package
export RELEASE=/opt/chactivo/release/approved
export ENV_FILE=/etc/chactivo/photo-worker.env

sudo INSTALL_CONFIRM=YES bash "$PKG/scripts/install.sh" "$RELEASE" "$ENV_FILE"
# esperado: SHARP=RUNTIME_OK / INSTALL=PASS (worker NO iniciado)
# si falta node_modules/sharp, install.sh ejecuta bun install --frozen-lockfile
```

Crear antes el env file desde `env/photo-worker.env.example` y darle permisos:

```bash
sudo install -d -o root -g root -m 0755 /etc/chactivo
sudo install -o root -g root -m 0600 \
  "$PKG/env/photo-worker.env.example" "$ENV_FILE"
# install.sh asignará después root:chactivo-photo 0640
sudo "${EDITOR:-vi}" "$ENV_FILE"   # rellenar SOLO los 3 valores; nunca commitear
```

## 2. Comando de arranque

```bash
sudo systemctl start chactivo-photo-worker.service
```

El arranque no se considera exitoso hasta superar READY CHECK (punto 7).

## 3. Variables requeridas

Sólo nombres, ver punto 0. `env-verify.sh` comprueba:

- URL exacta `https://uvggszuvxdrdbaaedqyr.supabase.co`
- JWT anon con `role=anon` y `ref=uvggszuvxdrdbaaedqyr`
- JWT service con `role=service_role` y `ref=uvggszuvxdrdbaaedqyr`
- `RUNTIME_TARGET` ausente o `production`
- `QA_ALLOWED_REF` ausente

## 4. Proceso persistente recomendado

systemd, unidad `chactivo-photo-worker.service`:

- `Restart=always`, `RestartSec=5`
- `StartLimitIntervalSec=300`, `StartLimitBurst=10`
- `WantedBy=multi-user.target` (enable hecho por `install.sh`)
- usuario sin login `chactivo-photo`
- `ProtectSystem=strict`, `ReadOnlyPaths=/opt/chactivo`, `NoNewPrivileges=true`
- salida a journald con `SyslogIdentifier=chactivo-photo-worker`

## 5. Reinicio automático

Incluido en la unidad. Comprobación:

```bash
systemctl show chactivo-photo-worker.service \
  -p Restart -p RestartUSec -p NRestarts -p ActiveState -p SubState
# esperado: Restart=always, RestartUSec=5s
```

Si `NRestarts` sube y no hay `worker.ready`, aplicar criterio de caído (punto 9).

## 6. Ubicación y lectura de logs

Los logs van a journald; no hay archivo propio.

```bash
journalctl -u chactivo-photo-worker.service -n 100 --no-pager
journalctl -u chactivo-photo-worker.service -f
journalctl -u chactivo-photo-worker.service --since "-15 min" --no-pager
journalctl -t chactivo-photo-worker -n 50 --no-pager
```

Persistencia opcional entre reinicios del host:

```bash
journalctl --disk-usage
sudo mkdir -p /etc/systemd/journald.conf.d
printf '[Journal]\nStorage=persistent\n' | \
  sudo tee /etc/systemd/journald.conf.d/chactivo.conf >/dev/null
sudo systemctl restart systemd-journald
```

## 7. Señal `worker.ready`

Línea JSON en stdout/journal, emitida una vez tras validar el entorno:

```json
{"at":"...","service":"photo-worker","event":"worker.ready","projectRef":"uvggszuvxdrdbaaedqyr","target":"production"}
```

Comprobación automática (unidad activa + señal en los últimos 15 min):

```bash
sudo bash "$PKG/scripts/ready-check.sh"
# esperado: READY_SIGNAL=PASS
```

## 8. Comprobación de backlog `processing`

Sólo lectura. Un `processing` normal dura segundos.

```bash
sudo bash "$PKG/scripts/backlog-check.sh" "$ENV_FILE"
# esperado: BACKLOG=OK (PROCESSING_STALE_15M=0)
```

- `PROCESSING_TOTAL` — trabajos en curso; transitorio.
- `PROCESSING_STALE_15M` — `processing` con más de 15 min; **>0 = worker no drena**.
- `PENDING_UPLOAD_TOTAL/STALE` — informativo; no imputable al worker.
- Salida `2` con `BACKLOG=STALE` ⇒ tratar como worker caído.

## 9. Criterio de worker caído

Declarar **DOWN** si se cumple cualquiera:

1. `systemctl is-active` distinto de `active` durante más de 30 s.
2. `worker.fatal` en los últimos 5 min.
3. Sin `worker.idle` ni `worker.drain` durante 45 s (proceso colgado).
4. `NRestarts` creciendo en bucle y sin `worker.ready`.
5. `PROCESSING_STALE_15M > 0` con la unidad activa (no drena).

Comprobación combinada:

```bash
sudo bash "$PKG/scripts/health-check.sh"; echo "rc=$?"
sudo bash "$PKG/scripts/backlog-check.sh" "$ENV_FILE"; echo "rc=$?"
```

Acción: STOP (punto 10), conservar logs (`journalctl ... > /root/worker-incident.log`),
y rollback operativo (punto 11) si no se recupera en la ventana.

## 10. Comando de STOP

```bash
sudo bash "$PKG/scripts/stop-worker.sh"
# esperado: WORKER_STOPPED=YES

# además, impedir arranque al reiniciar el host:
sudo bash "$PKG/scripts/stop-worker.sh" --disable
```

`stop-worker.sh` no toca base de datos, storage ni el patch.

## 11. Rollback operativo

```bash
# 1) parar y deshabilitar
sudo bash "$PKG/scripts/stop-worker.sh" --disable

# 2) revertir también el patch del worker (opcional, recomendado si el patch causó el fallo)
sudo ROLLBACK_CONFIRM=YES REVERT_PATCH=YES \
  bash "$PKG/scripts/rollback-operativo.sh" "$RELEASE" \
  "$PKG/artifacts/WORKER_PRODUCTION_PATCH.diff"

# 3) revertir el bundle SSR de la aplicación a la release anterior.
#    Las rutas photo.* deben volver a NOT_IMPLEMENTED_YET si esa release es previa.
```

El rollback operativo **no borra** buckets, `profile_photo_versions`,
`photo_reveal_requests` ni `photo_reveal_events`. Las versiones atascadas en
`processing` quedan no-listas (fail-closed). **No ejecutar `ROLLBACK.sql` con
usuarios reales**: es teardown de esquema pre-lanzamiento y aborta si hay filas
u objetos.

## 12. Smoke inmediato post-deploy

Crea un actor desechable, sube un JPEG embebido, espera `ready`, verifica
derivado y privacidad, y limpia siempre. No imprime claves.

```bash
sudo PHOTO_SMOKE_CONFIRM=YES APP_BASE_URL="https://TU_DOMINIO_REAL" \
  bash "$PKG/scripts/smoke.sh" "$ENV_FILE"
# esperado: SMOKE_PROD_RESULT=PASS y SMOKE=PASS
```

Sin `APP_BASE_URL` sólo se comprueban base de datos y storage:

```bash
sudo PHOTO_SMOKE_CONFIRM=YES bash "$PKG/scripts/smoke.sh" "$ENV_FILE"
# esperado: ENDPOINT_CHECKS=SKIPPED ... SMOKE=PASS
```

Salidas que deben verse: `ACTOR_CREATED`, `PROFILE_READY`, `SIGNED_IN`,
`UPLOAD_ISSUED`, `UPLOADED`, `ACTIVATED`, `READY`, `DERIVATIVE`,
`OWNER_DIRECT_DENIED`, `ANON_DIRECT_DENIED`, `CLEANUP_USER_HTTP=404`.
Con `APP_BASE_URL`: `ENDPOINT_ORIGINAL`, `ENDPOINT_BLUR_FAIL_CLOSED` (o
`ENDPOINT_BLUR=200_P2_PRESENT` si P2 ya está), `ENDPOINT_ANON_DENIED`,
`AUDIT_READ_ORIGINAL`.

Cualquier `SMOKE_PROD_RESULT=FAIL` ⇒ STOP + rollback.

---

# SECUENCIA COPY/PASTE

Requisito previo: env file creado, completo y con permisos `0640`
(punto 1). Ejecutar bloque a bloque. **Detenerse en el primer FAIL.** No
encadenar el rollback automáticamente.

```bash
export PKG=/opt/chactivo/runtime-package
export RELEASE=/opt/chactivo/release/approved
export ENV_FILE=/etc/chactivo/photo-worker.env
```

### PRECHECK

```bash
sudo bash "$PKG/scripts/precheck.sh" "$RELEASE" "$ENV_FILE"
# esperado: PRECHECK=PASS
```

### INSTALL

```bash
sudo INSTALL_CONFIRM=YES bash "$PKG/scripts/install.sh" "$RELEASE" "$ENV_FILE"
# esperado: SHARP=RUNTIME_OK / INSTALL=PASS (worker NO iniciado)
```

### ENV VERIFY

```bash
sudo bash "$PKG/scripts/env-verify.sh" "$ENV_FILE"
# esperado: ENV_VERIFY=PASS
```

### APPLY PATCH

```bash
sudo PATCH_APPLY_CONFIRM=YES \
  bash "$PKG/scripts/apply-patch.sh" "$RELEASE" \
  "$PKG/artifacts/WORKER_PRODUCTION_PATCH.diff"
# esperado: PATCH_APPLIED=YES / PATCH_APPLY_CHECK=PASS
```

### START

```bash
sudo systemctl start chactivo-photo-worker.service
```

### READY CHECK

```bash
sudo bash "$PKG/scripts/ready-check.sh"
# esperado: READY_SIGNAL=PASS
```

### LOG CHECK

```bash
sudo journalctl -u chactivo-photo-worker.service -n 50 --no-pager
sudo journalctl -u chactivo-photo-worker.service --since "-10 min" --no-pager \
  | grep -E 'worker\.(ready|idle|drain|fatal|refused)'
# esperado: worker.ready y latido worker.idle
```

### BACKLOG CHECK

```bash
sudo bash "$PKG/scripts/backlog-check.sh" "$ENV_FILE"
# esperado: BACKLOG=OK
```

### SMOKE

```bash
sudo PHOTO_SMOKE_CONFIRM=YES APP_BASE_URL="https://TU_DOMINIO_REAL" \
  bash "$PKG/scripts/smoke.sh" "$ENV_FILE"
# esperado: SMOKE_PROD_RESULT=PASS / SMOKE=PASS
```

### STOP / ROLLBACK si falla

```bash
sudo bash "$PKG/scripts/stop-worker.sh" --disable
sudo ROLLBACK_CONFIRM=YES REVERT_PATCH=YES \
  bash "$PKG/scripts/rollback-operativo.sh" "$RELEASE" \
  "$PKG/artifacts/WORKER_PRODUCTION_PATCH.diff"
```

Rollback de aplicación: volver el bundle SSR a la release anterior. No borrar
datos. Reportar PASS/FAIL con la salida de los checks.

`SCOTTX = STOP / FROZEN_100`.
