# HOST DEPENDENCY — reconciliación exacta

```
paquete base: V2_PHOTO_WORKER_HOST_PROVISIONING_AND_OPERATIONS_PREP_R1
verdict:      PHOTO_WORKER_HOST_OPERATIONS_PACKAGE_READY
HOST_ASSIGNED = NO
HOST_CONTACTED= NO
HOST_CHANGED  = NO
```

Nada se instaló, se contactó ni se provisionó en este gate. Esta es la
dependencia exacta que la ventana futura tendrá que satisfacer.

## 1. Tabla reconciliada

| Dependencia | Valor exacto | Clase | Verificación | Estado hoy |
|---|---|---|---|---|
| **OS** | Linux con systemd + cgroup v2 ≥ 240; objetivo Debian 12 / Ubuntu 22.04+ | REQUIRED | `systemd-analyze verify` en el host | **NO VERIFICADO** (sin host) |
| **ARCH** | `x86_64` o `aarch64` | REQUIRED | `uname -m` en preflight | **NO VERIFICADO** |
| **CPU** | 1 vCPU mínimo; 2 recomendado | RECOMENDADO | `nproc` | — |
| **RAM** | Techo de unidad 1 GB; host 2 GB recomendado (pico medido 304 MB @40 MP) | RECOMENDADO | `free -m`; `MemoryMax=1G` | — |
| **DISCO** | ≥1 GB libre; release ≈ 93 MB medido; 2 GB recomendado | RECOMENDADO | `df -h` | — |
| **Bun** | `1.3.x`, binario exacto `/usr/local/bin/bun` (no Node.js) | REQUIRED | `bun --version`; preflight | **NO VERIFICADO** |
| **sharp / libvips** | `sharp 0.35.5`, libvips 8.18.7, binario nativo para ARCH | REQUIRED | preflight exige `node_modules/sharp`; carga real en arranque | **NO VERIFICADO** |
| **Red** | salida DNS + HTTPS 443 a `uvggszuvxdrdbaaedqyr.supabase.co`; sin puerto entrante | REQUIRED | preflight manual con red (`--no-network` en `ExecStartPre`) | — |
| **TLS** | bundle de CAs del sistema (`/etc/ssl/certs`) | REQUIRED | handshake real en preflight/env-verify | — |
| **TZ** | `UTC` | REQUIRED | `Environment=TZ=UTC` en la unidad | contrato listo |
| **Usuario de servicio** | `chactivo-photo` (system, sin login, home `/opt/chactivo`) | REQUIRED | `getent passwd`; preflight | **NO VERIFICADO** |
| **Workdir** | `/opt/chactivo/release/approved` (sólo lectura) | REQUIRED | `ReadOnlyPaths` + preflight | **NO VERIFICADO** |
| **Directorio de logs** | **NINGUNO** — journald only | REQUIRED | preflight; `DIRECTORY_CONTRACT.md` §4 | contrato listo |
| **Env file** | `/etc/chactivo/photo-worker.env`, `root:chactivo-photo 0640`, 600/640 | REQUIRED | preflight permisos | **NO EXISTE** |
| **Env vars** | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (nombres y reglas; valores sólo en host) | REQUIRED | `env-verify.sh` | **NO EXISTE** |
| **Guard de producción** | `RUNTIME_TARGET` ausente o `production`; `QA_ALLOWED_REF` **ausente**; service JWT `ref=uvggszuvxdrdbaaedqyr`, `role=service_role` | REQUIRED | preflight + `env-verify.sh` | contrato listo |
| **Patch del worker (P1D)** | `payload.ref !== resolution.projectRef`; **sin** `payload.ref !== QA_ALLOWED_REF` | REQUIRED | los dos greps específicos | **NO APLICADO** |
| **Unidad systemd** | `/etc/systemd/system/chactivo-photo-worker.service`; 30/30 directivas; `ExecStartPre` preflight `--no-network`; `Environment=HOME=/tmp`; `PrivateTmp` | REQUIRED | `systemd-analyze verify`; `systemctl cat` | candidata lista |
| **Arranque** | `systemctl enable --now`; `worker.ready` con `projectRef` y `target` | REQUIRED | `ready-check.sh` (≤ 15 min) | **NO ARRANCADO** |
| **Salud** | 7 señales: active, 1 PID, sin crash-loop, `worker.ready`, ref correcto, sin secretos en logs, sin ref QA | REQUIRED | `health-check.sh`, `journalctl` | **NO MEDIDO** |
| **Smoke read-only** | `env-verify.sh` GET `profile_photo_versions?select=id&limit=0` → 200/206 | REQUIRED | script previo | **NO EJECUTADO** |
| **Logging** | journald; `SyslogIdentifier=chactivo-photo-worker`; cota opcional `SystemMaxUse=500M` | REQUIRED / opcional | journald conf | — |
| **Rollback** | stop + disable; si existe, `approved.previous`; **no** revierte P1D; **no** borra datos | REQUIRED | `ROLLBACK_RUNBOOK.md` | runbook listo |
| **Privilegios** | root/sudo sólo en instalación; runtime sin capabilities ni `+` | REQUIRED | unidad | contrato listo |

## 2. Lo que el host NO necesita

- Docker/Kubernetes/contenedor o proveedor concreto.
- Node.js.
- Base de datos local, Redis o cola propia.
- Puerto público, balanceador, IP fija.
- Directorio de logs propio.
- Home escribible para `chactivo-photo`.

## 3. Frontera de orden (importante)

```
apply-patch.sh   exige el patch NO aplicado   (instalación)
preflight        exige el patch SÍ aplicado   (arranque)
```

No se contradicen: se ejecutan en fases distintas. El orden correcto es
**copiar release → aplicar P1D → copiar env → preflight manual con red →
`systemctl start`**. Un release copiado sin P1D conserva el guard QA y el
worker rechaza Production; el preflight debe bloquearlo.

## 4. Estado exacto de la dependencia

```
HOST_PACKAGE          = PHOTO_WORKER_HOST_OPERATIONS_PACKAGE_READY
HOST_ASSIGNED         = NO
HOST_CONTACTED        = NO
HOST_CHANGED          = NO
HOST_PROVISIONED      = NO
WORKER_INSTALLED      = NO
WORKER_STARTED        = NO
SYSTEMD_ANALYZE_VERIFY= NOT_RUN (requires Linux host)
ENV_FILE_CREATED      = NO
SECRETS_IN_PACKAGE    = NO
```

## 5. Qué desbloquea la ventana

1. El dueño asigna un host Linux persistente y autoriza la operación.
2. Se ejecuta `PRODUCTION_HANDOFF_CHECKLIST.md` desde el paso 1, parando en el
   primer gate fallido.
3. El worker sólo arranca **después** de P1A + P1C PASS + P1D aplicado + host
   provisionado.
4. Antes del primer arranque, el preflight debe demostrar:
   `PROJECT_REF=uvggszuvxdrdbaaedqyr`, `WORKER_PATCH=APPLIED`, sin
   `QA_ALLOWED_REF`.
