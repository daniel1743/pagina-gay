# PRODUCTION HANDOFF CHECKLIST — Photo Worker

```
gate:  V2_PHOTO_WORKER_HOST_PROVISIONING_AND_OPERATIONS_PREP_R1
modo:  checklist candidate. No ejecutado. Requiere host + autorización.
```

## 0. Precondiciones (bloqueantes)

| # | Precondición | Estado |
|---:|---|---|
| 0.1 | Host Linux asignado por el Owner, con systemd + cgroup v2 | `HOST_ASSIGNED = NO` |
| 0.2 | Autorización escrita de la ventana de Production | `PRODUCTION_AUTHORIZATION = PENDING` |
| 0.3 | P1 SQL aplicado y verificado en Production (paquete P1 canonical) | fuera de este gate |
| 0.4 | P1D autorizado y aplicado al release con el procedimiento previo | `APPLIED = NO` |
| 0.5 | Claves de Production emitidas y custodiadas (no en este workspace) | `REAL_SECRETS = NO` |

Sin 0.1–0.5 no se ejecuta nada de §2 en adelante.

## 1. Artefactos y hashes

| Artefacto | SHA-256 | Nota |
|---|---|---|
| `PHOTO_WORKER_PRODUCTION_PATCH_CANDIDATE.diff` | `212de2d61e95f4d0213c9bb81fac34143a9f9adeaf10beab989a69f9f30d2678` | P1D; aplicar sólo en la ventana |
| `worker.ts` base (sin P1D) | `94b62c64b544c2879ded3a1d7b1133cdcbca5f29cebc1e273b3584a1e0874992` | estado del canonical actual |
| `worker.ts` parcheado (referencia) | `a158a41f9b0511c907d9c65017d4004facc268453fc5ee6fe54dfa4843711a79` | calculado en local con `patch`, LF; **no** es gate duro: el preflight valida marcadores |
| `chactivo-photo-worker.service` | ver `SHA256SUMS.txt` | candidate de este paquete |
| `WORKER_STARTUP_PREFLIGHT.sh` | ver `SHA256SUMS.txt` | candidate de este paquete |

## 2. Secuencia de handoff

El orden importa: el usuario/grupo se crean antes del env file, y el env file
existe antes de `precheck.sh` (que lo valida). P1D se aplica **después** de
copiar las herramientas y **antes** del preflight de arranque.

### PASO 1 — Copiar release

```bash
# root, en el host
sudo install -d -o root -g root -m 0755 /opt/chactivo /opt/chactivo/release
sudo rsync -a --delete <árbol approved/>/ /opt/chactivo/release/approved/
sudo chown -R root:root /opt/chactivo/release/approved
sudo chmod -R a+rX,go-w /opt/chactivo/release/approved
```

Verificar:

```bash
test -f /opt/chactivo/release/approved/tools/photo-worker/worker.ts
test -f /opt/chactivo/release/approved/src/shared/runtime-environment.ts
ls /opt/chactivo/release/approved/src/server/photo/derivative/
```

### PASO 2 — `sharp` nativo

```bash
test -d /opt/chactivo/release/approved/tools/photo-worker/node_modules/sharp \
  || (cd /opt/chactivo/release/approved/tools/photo-worker && sudo bun install --frozen-lockfile)
```

Si se instala en el host, requiere salida al registro npm. Si el `node_modules`
viene del artefacto, no se descarga nada.

### PASO 3 — Copiar ops

```bash
sudo install -d -o root -g root -m 0755 /opt/chactivo/runtime-package/scripts
sudo rsync -a <paquete previo: RUNBOOK, scripts, artifacts>/ \
            /opt/chactivo/runtime-package/
sudo install -o root -g root -m 0755 \
  <este paquete>/WORKER_STARTUP_PREFLIGHT.sh \
  /opt/chactivo/runtime-package/scripts/worker-startup-preflight.sh
sudo chmod 0755 /opt/chactivo/runtime-package/scripts/*.sh
```

La ruta `/opt/chactivo/runtime-package/scripts/worker-startup-preflight.sh` es
la que referencia `ExecStartPre`.

### PASO 4 — Usuario, directorios y unidad base

```bash
sudo INSTALL_CONFIRM=YES bash /opt/chactivo/runtime-package/scripts/install.sh
```

`install.sh` crea `chactivo-photo` (system, sin login), `/etc/chactivo` (0750
root:chactivo-photo), instala su unidad y hace `daemon-reload` + `enable`.
**No arranca** el worker.

Después, instalar la unidad candidate de este gate encima:

```bash
sudo install -o root -g root -m 0644 \
  <este paquete>/chactivo-photo-worker.service \
  /etc/systemd/system/chactivo-photo-worker.service
sudo systemctl daemon-reload
sudo systemd-analyze verify /etc/systemd/system/chactivo-photo-worker.service
```

`systemd-analyze verify` debe salir sin errores (los avisos por
`Documentation=file:` son inocuos si RUNBOOK.md ya está copiado). **No** hacer
`start` todavía.

### PASO 5 — Env file

```bash
sudo install -o root -g chactivo-photo -m 0640 \
  <env rellenado en el host> /etc/chactivo/photo-worker.env
sudo stat -c '%U:%G %a' /etc/chactivo/photo-worker.env   # root:chactivo-photo 640
```

El env se rellena **en el host**, desde la plantilla, nunca en el repo. No
definir `HOME` ni `TZ` en el env file (ver plantilla).

### PASO 6 — Aplicar P1D (si no está aplicado)

```bash
# precheck exige el patch NO aplicado y valida el env file
sudo bash /opt/chactivo/runtime-package/scripts/precheck.sh
sudo bash /opt/chactivo/runtime-package/scripts/apply-patch.sh
```

Post-chequeos esperados (los del `apply-patch.sh`):

```
"payload.ref !== resolution.projectRef"   presente (1)
"payload.ref !== QA_ALLOWED_REF"          ausente
import de QA_ALLOWED_REF                  eliminado de resolveConfig
"target: resolution.target"               presente en worker.ready
process.env['QA_ALLOWED_REF']             conservado para el tipo
```

Si el patch ya estaba aplicado, `precheck.sh` se detiene por diseño: saltar
directamente a los post-chequeos y no reaplicar.

Si falla cualquiera: **STOP**. No arrancar.

### PASO 7 — Preflight manual (con red)

```bash
sudo bash /opt/chactivo/runtime-package/scripts/worker-startup-preflight.sh \
  --env-file /etc/chactivo/photo-worker.env
```

Esperado:

```
WORKER_STARTUP_PREFLIGHT=PASS
PROJECT_REF=uvggszuvxdrdbaaedqyr
WORKER_PATCH=APPLIED
```

Si `PREFLIGHT_FAIL`: STOP. No arrancar. Ver `LOGGING_AND_FAILURES.md` §5.

### PASO 8 — Verificación de entorno (read-only)

```bash
sudo bash /opt/chactivo/runtime-package/scripts/env-verify.sh
```

Debe terminar OK; su GET a `rest/v1/profile_photo_versions?select=id&limit=0`
debe devolver 200/206. Es lectura, no muta.

### PASO 9 — Arrancar y habilitar

```bash
sudo systemctl start chactivo-photo-worker.service
sudo systemctl enable chactivo-photo-worker.service
systemctl is-active chactivo-photo-worker.service
```

### PASO 10 — Salud

```bash
sudo bash /opt/chactivo/runtime-package/scripts/ready-check.sh   # ≤15 min
sudo bash /opt/chactivo/runtime-package/scripts/health-check.sh  # 45 s
```

Señales 1–7 de `HEALTH_AND_SMOKE_PLAN.md` §1: todas PASS.

### PASO 11 — Smoke

- Seguro: sólo lecturas (§2.1 de `HEALTH_AND_SMOKE_PLAN.md`).
- E2E: `HOST_SMOKE_REQUIRES_SYNTHETIC_QA/PROD TEST ARTIFACT`. Sin artefacto
  autorizado, no se declara E2E.

## 3. Gates fail-closed del checklist

| Gate | Si falla |
|---|---|
| `systemd-analyze verify` | STOP, corregir unidad |
| `precheck.sh` | STOP, no aplicar / no arrancar |
| Post-chequeos de P1D | STOP, no arrancar |
| Preflight manual | STOP, no arrancar |
| `env-verify.sh` | STOP, no arrancar |
| `worker.ready` sin `target=production` | STOP, release incorrecto |
| Cualquier `worker.fatal` | STOP, aplicar `ROLLBACK_RUNBOOK.md` |
| Cualquier secreto en logs | STOP, rotar clave, investigar |

Nunca "arrancar de todos modos para ver".

## 4. Cierre

```
HOST                                = <pendiente>
RELEASE_TREE_SHA                    = <pendiente>
P1D_APPLIED                         = <pendiente>
UNIT_VERIFY                         = <pendiente>
PREFLIGHT_MANUAL                    = <pendiente>
ENV_VERIFY                          = <pendiente>
READY_CHECK                         = <pendiente>
HEALTH_CHECK                        = <pendiente>
E2E                                 = HOST_SMOKE_REQUIRES_SYNTHETIC_QA/PROD TEST ARTIFACT
SECRETS_IN_LOGS                     = NO
SQL_EXECUTED                        = NO
DATA_DELETED                        = NO
```

Firma del operador: ____________  Fecha/hora UTC: ____________
