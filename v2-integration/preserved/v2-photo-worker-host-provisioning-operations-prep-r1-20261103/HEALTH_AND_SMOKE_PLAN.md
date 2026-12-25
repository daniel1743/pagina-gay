# HEALTH & SMOKE PLAN — Photo Worker (Producción)

```
gate:  V2_PHOTO_WORKER_HOST_PROVISIONING_AND_OPERATIONS_PREP_R1
modo:  contrato de verificación. Nada ejecutado.
```

No se crea observabilidad nueva. La fuente es journald + `systemctl`, y los
scripts ya existentes del paquete (`health-check.sh`, `ready-check.sh`,
`env-verify.sh`, `smoke.sh`).

## 1. Contrato de salud (7 señales)

| # | Señal | Cómo se comprueba | Esperado | Fail-closed si |
|---:|---|---|---|---|
| 1 | `SERVICE_ACTIVE` | `systemctl is-active chactivo-photo-worker.service` | `active` | `inactive`/`failed`/`activating` > 30 s |
| 2 | `PROCESS_ALIVE` | `systemctl show -p MainPID --value` y `kill -0`; `pgrep -u chactivo-photo -f 'tools/photo-worker/worker.ts'` | 1 PID estable, > 0 | 0 PIDs, > 1 PID, PID que cambia cada pocos segundos |
| 3 | `NO_CRASH_LOOP` | `systemctl show -p NRestarts --value` dos veces separadas 10 min; `journalctl -u` busca `Start request repeated too quickly` | NRestarts estable; sin límite agotado | NRestarts crece; `StartLimit` alcanzado; unidad `failed` |
| 4 | `WORKER_READY_LOG` | `journalctl -u … -o cat \| grep '"event":"worker.ready"'` | al menos uno en los últimos 15 min | ninguno tras arranque |
| 5 | `CORRECT_PROJECT_REF` | el `worker.ready` incluye `"projectRef":"uvggszuvxdrdbaaedqyr"` y `"target":"production"` | exacto | otro ref, ausente, o `target` distinto |
| 6 | `NO_SECRET_IN_LOGS` | `journalctl -u … \| grep -E 'eyJ[A-Za-z0-9_-]{20,}'` y búsqueda de `SUPABASE_SERVICE_ROLE_KEY=` | 0 coincidencias | cualquier token o volcado de env |
| 7 | `NO_QA_REF_IN_RUNTIME_TARGET` | `journalctl -u … \| grep 'lbabocnkvdxjuddbaarn'`; `grep QA_ALLOWED_REF /etc/chactivo/photo-worker.env` | 0 coincidencias; exit 1 en el grep del env | ref QA en logs o variable presente |

### 1.1 Comandos

```bash
UNIT=chactivo-photo-worker.service

# 1
systemctl is-active "$UNIT"

# 2
systemctl show -p MainPID --value "$UNIT"
pgrep -a -u chactivo-photo -f 'tools/photo-worker/worker.ts'

# 3
systemctl show -p NRestarts --value "$UNIT"
journalctl -u "$UNIT" --since "-15 min" --no-pager | grep -c 'Start request repeated too quickly'

# 4 y 5
journalctl -u "$UNIT" -o cat --since "-15 min" --no-pager \
  | grep '"event":"worker.ready"' | tail -n 3

# 6
journalctl -u "$UNIT" --no-pager | grep -E 'eyJ[A-Za-z0-9_-]{20,}' || echo "NO_SECRET_IN_LOGS=YES"

# 7
journalctl -u "$UNIT" --no-pager | grep -c 'lbabocnkvdxjuddbaarn'
grep -c '^QA_ALLOWED_REF=' /etc/chactivo/photo-worker.env || echo "QA_VAR_ABSENT=YES"
```

Los scripts existentes encapsulan parte de esto:

```bash
sudo bash /opt/chactivo/runtime-package/scripts/health-check.sh   # heartbeat 45 s
sudo bash /opt/chactivo/runtime-package/scripts/ready-check.sh    # worker.ready en 15 min
```

`ready-check.sh` ya exige `"target":"production"` en el `worker.ready`. Este
gate no lo modifica.

## 2. Smoke

### 2.1 Smoke seguro (permitido en la ventana)

Sólo lecturas. No crea ni modifica ninguna foto real.

```bash
# A. Preflight manual con red, como root, con el env real:
sudo bash /opt/chactivo/runtime-package/scripts/worker-startup-preflight.sh \
  --env-file /etc/chactivo/photo-worker.env

# B. Verificación de entorno (script previo): permisos, nombres, JWT role/ref,
#    y GET read-only a rest/v1/profile_photo_versions?select=id&limit=0
sudo bash /opt/chactivo/runtime-package/scripts/env-verify.sh

# C. Estado del servicio y primeras señales
systemctl is-active chactivo-photo-worker.service
journalctl -u chactivo-photo-worker.service -n 50 --no-pager
```

Esperado:

```
WORKER_STARTUP_PREFLIGHT=PASS
PROJECT_REF=uvggszuvxdrdbaaedqyr
WORKER_PATCH=APPLIED
```

`env-verify.sh` debe terminar en OK y su GET debe devolver 200/206. Es una
petición **de lectura** con `limit=0`; no muta nada.

### 2.2 Lo que NO es smoke

- `photo_activate`, subir una imagen, forzar `processing`, o cualquier RPC de
  escritura.
- Crear un usuario/perfil de prueba en Production.
- Borrar o reintentar versiones existentes.

### 2.3 Smoke end-to-end

El worker sólo demuestra el ciclo completo
(`pending_upload → processing → ready`) con una foto real que pase por
`photo_activate`. Eso **requiere un artefacto de prueba autorizado**:

```
HOST_SMOKE_REQUIRES_SYNTHETIC_QA/PROD TEST ARTIFACT
```

Sin ese artefacto, la evidencia máxima es: proceso vivo + `worker.ready` +
`worker.idle`/`worker.drain` sin `worker.fatal`, más el GET read-only. No se
declara E2E.

## 3. Secuencia en ventana

```text
1. preflight manual (con red)          → PASS
2. env-verify.sh                       → OK (GET read-only 200/206)
3. systemctl start                     → active
4. ready-check.sh (≤15 min)            → worker.ready target=production ref=prod
5. health-check.sh (45 s heartbeat)    → sin worker.fatal
6. señales 1-7                         → todas PASS
7. (opcional, sólo con artefacto) E2E  → HOST_SMOKE_REQUIRES_SYNTHETIC_QA/PROD TEST ARTIFACT
```

Si cualquier paso falla: parar y aplicar `ROLLBACK_RUNBOOK.md`. No encadenar.

## 4. Muestra de `worker.ready`

Forma esperada tras P1D (campos públicos, sin claves):

```json
{"event":"worker.ready","projectRef":"uvggszuvxdrdbaaedqyr","target":"production"}
```

Si aparece `"projectRef":"lbabocnkvdxjuddbaaarn"` o no aparece `target`, el
release no tiene el patch correcto: el preflight debería haberlo bloqueado.
