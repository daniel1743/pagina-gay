# LOGGING & FAILURES — Photo Worker (Producción)

```
gate:  V2_PHOTO_WORKER_HOST_PROVISIONING_AND_OPERATIONS_PREP_R1
fuente: journald (existente). No se crea observabilidad nueva.
```

## 1. Eventos que emite el worker

Todos son una línea JSON por evento en stdout, con `at`, `service: "photo-worker"`
y el nombre en `event`.

| Evento | Cuándo | Significado |
|---|---|---|
| `worker.ready` | arranque válido | entorno resuelto; incluye `projectRef` y (tras P1D) `target` |
| `worker.refused` | arranque denegado | `reason` ∈ `unknown_target`, `qa_not_authorized`, `url_missing`, `url_mismatch`, `key_missing`, `key_malformed`, `key_not_anon`, `key_ref_mismatch` |
| `worker.idle` | ciclo sin trabajos | vacío sano |
| `worker.drain` | ciclo con trabajos | contadores `received/activated/failed/retryable/skipped/rejected` |
| `worker.fatal` | excepción no recuperable | `detail`; el proceso sale con código 1 |
| `sweep.report` / `sweep.applied` | modo `--sweep` | informe de huérfanos / aplicación con `--apply` |
| `photo.poll.failed` | fallo al listar `processing` | red/Supabase; el bucle continúa |
| `photo.job.retryable` | fallo transitorio | `code`: `rpc_transient`, `rules_unavailable`, `recipe_unsupported`, `engine_unavailable`, `original_unavailable`, `upload_failed`, `rpc_forbidden` |
| `photo.job.rejected` | job inválido | `invalid_job`, `inconsistent_row`, `cross_user` |
| `photo.job.skipped` | no aplica | `not_found`, `already_ready`, `retired`, `failed_state`, `not_processing`, `duplicate_delivery`, `PHOTO_VERSION_CHANGED` |
| `photo.job.failed_blur` | blur no válido | `detail` |
| `photo.job.activated` | derivado publicado | `photo_set_derivative` aceptado → `ready` |

`ExecStartPre` escribe a journal las líneas `OK: …` y `PREFLIGHT_FAIL: …`.

## 2. Comandos de consulta

```bash
UNIT=chactivo-photo-worker.service

journalctl -u "$UNIT" -n 200 --no-pager            # últimas 200
journalctl -u "$UNIT" -f                           # seguimiento
journalctl -u "$UNIT" --since "today" --no-pager   # desde medianoche
journalctl -u "$UNIT" -o cat --since "-15 min" | grep '"event":"worker.ready"'
journalctl -u "$UNIT" --no-pager | grep -c '"event":"worker.fatal"'
journalctl --disk-usage
journalctl -u "$UNIT" --vacuum-time=14d            # retención manual
```

`journalctl` no requiere que el worker esté vivo; funciona aunque la unidad esté
`failed`.

## 3. Rotación

No hay rotación propia: journald es la única fuente.

```ini
# /etc/systemd/journald.conf.d/chactivo-photo.conf  (candidate)
[Journal]
Storage=persistent
SystemMaxUse=500M
SystemMaxFileSize=50M
```

Sin `Storage=persistent`, los logs se pierden al reiniciar el host (comportamiento
del contrato previo). Si se necesita evidencia de un incidente, copiarla antes:

```bash
journalctl -u chactivo-photo-worker.service --since "-1 hour" --no-pager \
  > /root/worker-incident.log
```

## 4. Redacción de secretos

Reglas aplicadas por este paquete y esperadas en operación:

| Regla | Dónde |
|---|---|
| El preflight nunca imprime claves; sólo `role` y `ref` | `WORKER_STARTUP_PREFLIGHT.sh` |
| El worker nunca registra `SUPABASE_SERVICE_ROLE_KEY` | `worker.ts` (no lo loguea) |
| No ejecutar `env`, `printenv`, `set -x` ni `systemctl show -p Environment` sobre la unidad | operación |
| No pegar el env file en tickets/logs | operación |
| Comprobar tokens en logs con `grep -E 'eyJ[A-Za-z0-9_-]{20,}'` | verificación |

Si hace falta comparar una clave sin exponerla, comparar su SHA-256 local contra
el valor esperado, nunca imprimirla.

## 5. Firmas de fallo de arranque

| Firma en journal | Causa | Acción |
|---|---|---|
| `PREFLIGHT_FAIL: permisos de … ; se exige 600 o 640` | env file con modo incorrecto | `chmod 0640` y `chgrp chactivo-photo` |
| `PREFLIGHT_FAIL: falta VITE_SUPABASE_URL` | env incompleto | rellenar plantilla |
| `PREFLIGHT_FAIL: URL distinta de la de Production` | URL QA o mal escrita | corregir URL |
| `PREFLIGHT_FAIL: la clave de servicio no pertenece a …` | clave de otro proyecto | sustituir clave de Production |
| `PREFLIGHT_FAIL: QA_ALLOWED_REF debe estar ausente` | variable QA copiada | eliminar la línea |
| `PREFLIGHT_FAIL: WORKER_PRODUCTION_PATCH_NOT_APPLIED` | release sin P1D | aplicar P1D con el procedimiento autorizado; no arrancar |
| `PREFLIGHT_FAIL: sharp no carga` | binario nativo de otra ARCH | reinstalar `sharp` en el host |
| `PREFLIGHT_FAIL: bun …; el runtime certificado es 1.3.x` | Bun incorrecto | instalar Bun 1.3.x en `/usr/local/bin/bun` |
| `worker.refused` con `reason` | resolución de entorno denegada | corregir entorno |
| `worker.fatal: service role key rejected` | clave malformada o no `service_role` | sustituir clave |
| `worker.fatal: runtime environment denied` | entorno inválido | revisar §5 |
| `Start request repeated too quickly` | crash-loop superó `StartLimitBurst` | parar, diagnosticar, `reset-failed` |

## 6. Matriz de fallos

Comportamiento esperado en todos los casos: **fail closed**. Nunca se marca
`ready` sin derivado válido; ninguna versión se borra.

### 6.1 Caída del proceso

- systemd: `Restart=always`, `RestartSec=5`.
- Si el proceso muere por excepción: `worker.fatal` + exit 1.
- Si muere por OOM: `MemoryMax=1G` provoca kill del cgroup; journal muestra
  `oom-kill` del cgroup.
- Las versiones en `processing` quedan en `processing` (no hay transición falsa).
- `StartLimitIntervalSec=300` + `StartLimitBurst=10`: tras 10 reinicios en 5 min
  la unidad queda `failed` y deja de reintentar. Operador requerido.
- Verificación: `systemctl is-active`, `NRestarts`, `worker.ready` reciente.

### 6.2 Corte de red

- `photo.poll.failed` en cada intento; el proceso sigue vivo.
- Descarga/subida fallida → `photo.job.retryable` con `original_unavailable` /
  `upload_failed`; la versión permanece `processing`.
- Al volver la red, el siguiente ciclo la retoma.
- No requiere reinicio. No hay marca `failed` por red.

### 6.3 Caída de Supabase (5xx / timeout)

- Igual que 6.2: `photo.poll.failed` / `rpc_transient`.
- `photo_set_derivative` no confirmado → la versión no pasa a `ready`.
- Si persiste, el backlog de `processing` crece; es visible en `worker.drain`
  (`retryable`).

### 6.4 Credenciales inválidas

- En arranque: el preflight falla si `role`/`ref` no son correctos; si se salta,
  el worker lanza `service role key rejected` → `worker.fatal` → exit 1 →
  restart loop hasta `StartLimit`.
- En runtime (clave revocada): `rpc_forbidden` / `rpc_transient`; no hay `ready`.
- Acción: rotar la clave en el env file y reiniciar. No tocar la base.

### 6.5 Project ref incorrecto

- Preflight: aborta si URL, anon o service no son `uvggszuvxdrdbaaedqyr`.
- Worker parcheado: `payload.ref !== resolution.projectRef` → `worker.fatal`.
- Worker sin parche (estado actual del canonical): el guard QA rechaza cualquier
  ref que no sea QA → `worker.fatal`. Por eso el release sin P1D **no puede**
  operar en Production; el preflight lo bloquea antes.

### 6.6 `sharp` no carga

- Preflight: `PREFLIGHT_FAIL: sharp no carga`; la unidad no arranca.
- En runtime (no debería ocurrir tras el preflight): `engine_unavailable`
  retryable; la versión queda `processing`, nunca `ready`.

### 6.7 Disco lleno

- El release es de sólo lectura; el worker no escribe en `/opt`.
- Riesgo principal: journald sin cota. Mitigación: `SystemMaxUse=500M`.
- `/tmp` (PrivateTmp) puede llenarse por buffers de `sharp` → fallo de proceso →
  `processing_error`/`failed` (fail closed) o reinicio.
- Verificación: `df -h /`, `journalctl --disk-usage`.

### 6.8 Fallo de permisos

- Preflight: env file con owner/grupo/modo incorrectos → no arranca.
- Release ilegible para `chactivo-photo` → preflight falla en la comprobación de
  archivos.
- Unidad: si systemd no puede abrir `EnvironmentFile`, el servicio falla antes
  de `ExecStartPre`.
- Acción: corregir propiedad/modo según `DIRECTORY_CONTRACT.md` §2.

## 7. Lo que nunca se hace ante un fallo

- No se marca manualmente una versión como `ready`.
- No se borran filas ni objetos para "desatascar".
- No se ejecuta `ROLLBACK.sql` con datos reales.
- No se reinicia en bucle sin leer `journalctl` (agota `StartLimit`).
- No se sube `MemoryMax` sin evidencia de OOM.
- No se relaja `ProtectSystem`/`ProtectHome` para "que funcione".
