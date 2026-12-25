# ROLLBACK RUNBOOK — Photo Worker (Producción)

```
gate:  V2_PHOTO_WORKER_HOST_PROVISIONING_AND_OPERATIONS_PREP_R1
alcance: operativo (proceso + release + env). NO incluye SQL.
base: V2_PHOTO_WORKER_PRODUCTION_HOST_READINESS_R1 / ROLLBACK_CHECKLIST.md
```

## 1. Regla de oro

El rollback **detiene** el worker y, si existe, restaura el release y el env
anteriores. No borra datos, no toca el schema y **no revierte P1D**.

```text
ROLLBACK SQL        = NO (fuera de este gate)
BORRAR FOTOS        = NO
MARCAR ready A MANO = NO
REVERTIR P1D        = NO (dejaría el worker incapaz de operar en Production)
```

**Por qué no revertir P1D:** sin P1D el worker conserva el guard
`payload.ref !== QA_ALLOWED_REF` y rechaza el proyecto de Production. Revertirlo
no es un rollback: es dejar el servicio permanentemente inoperante. Si el patch
es la causa del fallo, el rollback es volver a un release anterior **operativo**
o quedarse detenido.

## 2. Decisión

| Situación | Acción |
|---|---|
| Fallo transitorio (red, Supabase 5xx) | **No** rollback. Reiniciar el servicio o esperar. |
| Crash-loop por configuración/entorno | Parar, corregir, arrancar. Rollback sólo si no se corrige. |
| Release nuevo rompe el arranque o el procesamiento | Rollback a `approved.previous`. |
| Primera instalación sin release anterior | Stop + disable. No hay a qué volver. |
| Fallo de seguridad (clave expuesta, ref equivocado) | Stop + disable inmediato; rotar clave; investigar. |

## 3. Secuencia

### Paso 0 — Preservar evidencia (antes de reiniciar)

```bash
sudo journalctl -u chactivo-photo-worker.service --since "-2 hours" --no-pager \
  > /root/worker-incident.log
sudo journalctl -u chactivo-photo-worker.service -n 200 --no-pager
sudo systemctl show chactivo-photo-worker.service \
  -p ActiveState -p SubState -p Result -p NRestarts -p MainPID
```

Esperado: archivo legible con `worker.*` y `photo.*`. **Sin claves.**

### Paso 1 — STOP

```bash
sudo systemctl stop chactivo-photo-worker.service
systemctl is-active chactivo-photo-worker.service   # inactive | failed
```

Evidencia: `WORKER_STOPPED=YES` si se usa `scripts/stop-worker.sh`.

### Paso 2 — DISABLE

```bash
sudo systemctl disable chactivo-photo-worker.service
systemctl is-enabled chactivo-photo-worker.service   # disabled
```

Obligatorio si el rollback es por fallo: evita que vuelva a arrancar en el
próximo boot. Si sólo se reinicia el worker, este paso no aplica.

### Paso 3 — Restaurar release anterior (si existe)

```bash
# Precondición: /opt/chactivo/release/approved.previous existe y fue operativo.
sudo systemctl stop chactivo-photo-worker.service
sudo mv /opt/chactivo/release/approved \
        /opt/chactivo/release/approved.failed.$(date +%Y%m%d%H%M%S)
sudo cp -a /opt/chactivo/release/approved.previous \
          /opt/chactivo/release/approved
sudo chown -R root:root /opt/chactivo/release/approved
sudo chmod -R a+rX,go-w /opt/chactivo/release/approved
```

- No se borra el release fallido: se conserva renombrado para diagnóstico.
- `approved.previous` **no** se consume: queda como referencia.
- Si no existe `approved.previous`: saltar al paso 6 y terminar detenido.

### Paso 4 — Restaurar env anterior (si existe)

```bash
# Precondición: /etc/chactivo/photo-worker.env.previous fue el env operativo.
sudo cp -a /etc/chactivo/photo-worker.env \
           /etc/chactivo/photo-worker.env.failed.$(date +%Y%m%d%H%M%S)
sudo install -o root -g chactivo-photo -m 0640 \
     /etc/chactivo/photo-worker.env.previous \
     /etc/chactivo/photo-worker.env
sudo stat -c '%U:%G %a' /etc/chactivo/photo-worker.env   # root:chactivo-photo 640
```

Si el fallo fue por credenciales, el env anterior también puede estar mal: no se
restaura a ciegas. En ese caso, corregir la clave y no hacer rollback de env.

### Paso 5 — Arrancar el release restaurado

```bash
sudo bash /opt/chactivo/runtime-package/scripts/worker-startup-preflight.sh \
  --env-file /etc/chactivo/photo-worker.env        # con red, manual
sudo systemctl start chactivo-photo-worker.service
```

Esperado: `WORKER_STARTUP_PREFLIGHT=PASS` y `active`.

### Paso 6 — Si no hay release anterior

```bash
sudo systemctl stop chactivo-photo-worker.service
sudo systemctl disable chactivo-photo-worker.service
systemctl is-active chactivo-photo-worker.service   # inactive
systemctl is-enabled chactivo-photo-worker.service  # disabled
```

Estado final: worker detenido, unidad deshabilitada, datos intactos. La web app
puede seguir; las fotos nuevas quedarán en `processing` (no aparecen) — es el
fail-closed documentado.

### Paso 7 — Verificación post-rollback

| # | Verificación | Esperado |
|---:|---|---|
| 1 | `systemctl is-active` | `active` (si se restauró) o `inactive` (paso 6) |
| 2 | `systemctl is-enabled` | `enabled` sólo si se restauró y se decide re-habilitar |
| 3 | `worker.ready` reciente | `projectRef=uvggszuvxdrdbaaedqyr`, `target=production` |
| 4 | `worker.fatal` desde el arranque | 0 |
| 5 | `profile_photo_versions` | sin cambios de estado por el rollback |
| 6 | Objetos en `profile-original` / `profile-blurred` | intactos |
| 7 | `/root/worker-incident.log` | presente |
| 8 | `grep -E 'eyJ[A-Za-z0-9_-]{20,}'` en logs | 0 coincidencias |

La comprobación de filas/objetos es de sólo lectura desde el operador; este
runbook no incluye SQL de modificación.

## 4. Qué NO hacer

- No ejecutar `ROLLBACK.sql` (teardown de esquema; exige tablas/buckets vacíos y
  aborta con datos reales).
- No ejecutar `git apply --reverse` de P1D en Production.
- No borrar `/opt/chactivo/release/approved.failed.*` hasta cerrar el incidente.
- No marcar versiones `ready`/`failed` a mano.
- No vaciar buckets ni tablas.
- No encadenar pasos automáticamente: parar en el primer FAIL y reportar.

## 5. Evidencia de cierre

```
WORKER_STOPPED        = YES/NO
SERVICE_DISABLED      = YES/NO
RELEASE_RESTORED      = YES/NO/N_A
ENV_RESTORED          = YES/NO/N_A
WORKER_READY_AFTER    = YES/NO/N_A
DATA_UNCHANGED        = YES
SQL_EXECUTED          = NO
LOGS_PRESERVED        = YES
```
