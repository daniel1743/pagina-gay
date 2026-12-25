# ROLLBACK CHECKLIST — Photo Worker

Gate: `V2_PHOTO_WORKER_PRODUCTION_HOST_READINESS_R1`
Procedimiento verificado documentalmente contra `scripts/stop-worker.sh` y `scripts/rollback-operativo.sh` (paquete integro, `sha256sum -c` OK). **No ejecutado.**

## Separacion obligatoria

### 1. STOP_WORKER

- **Accion:** detener el servicio.
- **Comando futuro:**
  ```bash
  sudo bash "$PKG/scripts/stop-worker.sh"
  # o: sudo systemctl stop chactivo-photo-worker.service
  ```
- **Evidencia en el script:** `stop-worker.sh:9` (`systemctl stop`), `:14-20` (exige `inactive`/`failed`, imprime `WORKER_STOPPED=YES`).
- **Esperado:** `WORKER_STATE=inactive` o `failed`; `WORKER_STOPPED=YES`.
- **No toca:** base de datos, storage ni el patch (`stop-worker.sh:2`).

### 2. DISABLE_SERVICE

- **Accion:** impedir que la unidad arranque en el proximo boot.
- **Comando futuro:**
  ```bash
  sudo bash "$PKG/scripts/stop-worker.sh" --disable
  # o: sudo systemctl disable chactivo-photo-worker.service
  ```
- **Evidencia:** `stop-worker.sh:7,10-12`.
- **Esperado:** `systemctl is-enabled` = `disabled` o `masked`; `is-active` = `inactive`.
- **Cuando:** siempre que el rollback sea por fallo; si solo se reinicia el worker, no aplicar.

### 3. ROLLBACK_PATCH

- **Accion:** revertir `WORKER_PRODUCTION_PATCH.diff` en el release.
- **Comando futuro:**
  ```bash
  sudo ROLLBACK_CONFIRM=YES REVERT_PATCH=YES \
    bash "$PKG/scripts/rollback-operativo.sh" "$RELEASE" \
    "$PKG/artifacts/WORKER_PRODUCTION_PATCH.diff"
  ```
- **Evidencia:** `rollback-operativo.sh:22-34`; usa `git apply --reverse` si hay `.git`, o `patch -R -p1` si no; imprime `PATCH_REVERTED=YES`.
- **Precondicion:** release escribible por root; el patch aplicado coincide exactamente; el servicio ya detenido (el script tambien lo detiene/deshabilita en `:17-19`).
- **Esperado:** `PATCH_REVERTED=YES`; `worker.ts` vuelve al SHA base `94b62c64…874992`; reaparece el guard QA original.
- **Si se omite `REVERT_PATCH=YES`:** imprime `PATCH_REVERTED=NO (el código permanece parcheado)`. Es una eleccion consciente, no un rollback completo.

### 4. PRESERVE_LOGS

- **Accion:** conservar la evidencia antes de limpiar o reiniciar el host.
- **Comando futuro:**
  ```bash
  sudo journalctl -u chactivo-photo-worker.service --since "-1 hour" --no-pager \
    > /root/worker-incident.log
  sudo journalctl -u chactivo-photo-worker.service -n 200 --no-pager
  sudo journalctl --disk-usage
  ```
- **Evidencia:** `RUNBOOK.md:172-173` ordena conservar logs en `/root/worker-incident.log`; el script de rollback **no** lo hace por si solo.
- **Esperado:** archivo legible, con `worker.ready/idle/drain/fatal/refused`; sin secretos.
- **Nota:** journald persistente no esta configurado por defecto; si el host reinicia antes de copiar, los logs pueden perderse (`RUNBOOK.md:116-124`).

### 5. DO_NOT_DELETE_USER_PHOTOS

- **Accion:** no borrar datos de usuarios.
- **Regla:** el rollback operativo **no** borra buckets, `profile_photo_versions`, `photo_reveal_requests` ni `photo_reveal_events` (`rollback-operativo.sh:36-42`; `RUNBOOK.md:202-206`).
- **Prohibido:** ejecutar `ROLLBACK.sql` con usuarios reales. Es teardown de esquema pre-lanzamiento, exige tablas/buckets vacios y aborta si hay filas u objetos (`WORKER_DEPLOYMENT.md:229-241`).
- **Estado de versiones en `processing`:** quedan no-listas (fail-closed); no se marcan `ready` ni se borran.

## Paso adicional: aplicacion

El rollback del worker no revierte la app. Manualmente:

1. Volver el bundle SSR a la release anterior.
2. Si esa release es previa a foto, `photo.*` debe volver a `NOT_IMPLEMENTED_YET` / `available=false`.
3. No cambiar el contrato ni las capabilities en este gate.

## Verificacion post-rollback

| # | Verificacion | Esperado |
|---:|---|---|
| 1 | `systemctl is-active` | `inactive`/`failed` |
| 2 | `systemctl is-enabled` | `disabled` |
| 3 | `sha256sum "$RELEASE/tools/photo-worker/worker.ts"` | SHA base `94b62c64b544c2879ded3a1d7b1133cdcbca5f29cebc1e273b3584a1e0874992` (si se revirtio el patch) |
| 4 | Conteo de `profile_photo_versions` | igual que antes del rollback |
| 5 | Objetos en `profile-original` / `profile-blurred` | igual que antes; no se borraron |
| 6 | `/api/photo/*` | segun release de app; si es previa, no disponible |
| 7 | Log preservado | `/root/worker-incident.log` presente |

## Orden recomendado

```text
1. Preservar logs (si el fallo es reproducible, antes de reiniciar)
2. STOP_WORKER
3. DISABLE_SERVICE
4. ROLLBACK_PATCH (si el patch causo el fallo)
5. Revertir bundle de app (manual)
6. Verificar datos intactos
7. Reportar PASS/FAIL con salidas
```

No encadenar automaticamente: `RUNBOOK.md:240-241` exige detenerse en el primer FAIL y no ejecutar el rollback en automatico.
