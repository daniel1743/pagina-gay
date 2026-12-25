# SYSTEMD VALIDATION — Photo Worker (Producción)

Gate: `V2_PHOTO_WORKER_PRODUCTION_HOST_READINESS_R1`
Unidad auditada: `systemd/chactivo-photo-worker.service` (SHA `a45b70d6…407cb9`, 856 B; `sha256sum -c` OK).
Tipo de validacion: **documental**. `RUNTIME_VALIDATION = NOT_EXECUTED_NO_HOST`. No se instalo, habilito ni arranco nada.

## Campos de la unidad

| Campo | Valor | Linea | Validacion |
|---|---|---|---|
| `Description` | `Chactivo photo derivative worker (production)` | 2 | Identifica el servicio. |
| `Documentation` | `file:/opt/chactivo/runtime-package/RUNBOOK.md` | 3 | Depende de que el paquete este en esa ruta; `install.sh` no lo comprueba. Aviso no bloqueante. |
| `After` / `Wants` | `network-online.target` | 4-5 | El worker no arranca antes de red. |
| `StartLimitIntervalSec` / `StartLimitBurst` | `300` / `10` | 6-7 | Tras 10 reinicios en 300 s, systemd deja de reintentar. Requiere intervencion. |
| `Type` | `simple` | 10 | Proceso en primer plano; correcto para el bucle del worker. |
| `User` / `Group` | `chactivo-photo` / `chactivo-photo` | 11-12 | Creados por `install.sh:38-48`; sin login. |
| `WorkingDirectory` | `/opt/chactivo/release/approved` | 13 | Debe contener `tools/photo-worker/worker.ts` y las dependencias importadas. |
| `EnvironmentFile` | `/etc/chactivo/photo-worker.env` | 14 | Debe existir, `0640 root:chactivo-photo`. |
| `ExecStart` | `/usr/local/bin/bun tools/photo-worker/worker.ts --interval-ms 2000` | 15 | Ruta absoluta de Bun; intervalo de sondeo 2 s. |
| `Restart` / `RestartSec` | `always` / `5` | 16-17 | Reinicio automatico; `NRestarts` creciente sin `worker.ready` = bucle. |
| `TimeoutStopSec` / `KillSignal` | `30` / `SIGTERM` | 18-19 | Parada ordenada; el worker no captura SIGTERM (sale por defecto). |
| `NoNewPrivileges` | `true` | 22 | Sin elevacion. |
| `PrivateTmp` | `true` | 23 | `/tmp` privado y escribible (util para `sharp`). |
| `ProtectSystem` | `strict` | 24 | FS de solo lectura salvo `/dev`, `/proc`, `/sys` y `PrivateTmp`. |
| `ProtectHome` | `true` | 25 | Sin acceso a `/home`. |
| `ReadOnlyPaths` | `/opt/chactivo` | 26 | El release no se escribe en runtime. |
| `RestrictAddressFamilies` | `AF_UNIX AF_INET AF_INET6` | 27 | `AF_UNIX` es necesario para journald; `AF_INET/6` para Supabase. |
| `MemoryMax` | `1G` | 28 | **Techo**, no requisito minimo de RAM. |
| `TasksMax` | `64` | 29 | Limite de tareas/hilos. |
| `UMask` | `0027` | 30 | Archivos nuevos sin permiso de grupo/otros por defecto. |
| `StandardOutput` / `StandardError` | `journal` / `journal` | 32-33 | Logs a journald, sin archivo propio. |
| `SyslogIdentifier` | `chactivo-photo-worker` | 34 | Permite `journalctl -t chactivo-photo-worker`. |
| `WantedBy` | `multi-user.target` | 37 | `install.sh:58` hace `enable`. |

## Secuencia systemd esperada

| Accion | Comando futuro | Resultado esperado |
|---|---|---|
| Instalar unidad (hecho por `install.sh`) | `install -o root -g root -m 0644 "$UNIT_SRC" /etc/systemd/system/chactivo-photo-worker.service` | Archivo presente |
| Recargar systemd | `systemctl daemon-reload` | Sin error |
| Habilitar en boot | `systemctl enable chactivo-photo-worker.service` | `is-enabled` = `enabled` |
| Arrancar | `systemctl start chactivo-photo-worker.service` | `is-active` = `active` |
| Estado | `systemctl status chactivo-photo-worker.service --no-pager` | `active (running)` |
| Propiedades | `systemctl show chactivo-photo-worker.service -p Restart -p RestartUSec -p NRestarts -p ActiveState -p SubState` | `Restart=always`, `RestartUSec=5s` |
| Logs | `journalctl -u chactivo-photo-worker.service -n 100 --no-pager` | `worker.ready` + latido |
| Logs por identificador | `journalctl -t chactivo-photo-worker -n 50 --no-pager` | Mismas lineas JSON |

`install.sh` **no arranca** el worker (`install.sh:62`). El arranque es manual (STEP 6).

## Validacion documental de coherencia

- `ExecStart` usa `/usr/local/bin/bun`, la misma ruta que exige `install.sh:25`.
- `WorkingDirectory` coincide con `RUNBOOK.md:13` y `WORKER_DEPLOYMENT.md:101`.
- `EnvironmentFile` coincide con `RUNBOOK.md:15` y con el `ENV_FILE` por defecto de todos los scripts.
- `User`/`Group` coinciden con el usuario creado por `install.sh`.
- `Restart=always` y `RestartSec=5` coinciden con `RUNBOOK.md:86-87`.
- La unidad es coherente con el contrato de entorno, con una excepcion documental abajo.

## HOST_PACKAGE_ISSUE

### HOST_PACKAGE_ISSUE-01 — Deriva documental entre la unidad instalada y el snippet de `WORKER_DEPLOYMENT.md`

- **A (unidad instalada, autoritativa):** `systemd/chactivo-photo-worker.service:1-37`.
- **B (snippet documental):** `preserved/v2-photo-production-promotion-preflight-r1-20261102/WORKER_DEPLOYMENT.md:90-119`.
- **Diferencias:**
  - El snippet declara `RestrictAddressFamilies=AF_INET AF_INET6`; la unidad real incluye `AF_UNIX`. Copiar el snippet tal cual puede impedir que el proceso hable con journald (logs) bajo esa restriccion.
  - El snippet omite `StartLimitIntervalSec`, `StartLimitBurst`, `TimeoutStopSec`, `KillSignal`, `UMask` y `SyslogIdentifier`, presentes en la unidad real.
  - El snippet no incluye `[Install] WantedBy=multi-user.target`; la unidad real si.
- **Impacto:** si un operador instala el snippet en vez de `systemd/chactivo-photo-worker.service`, el worker puede arrancar sin logs visibles y sin limite de reinicio. No afecta la instalacion por `install.sh`, que copia la unidad autoritativa (`install.sh:12,56`).
- **Resolucion en este gate:** **NO se modifica ningun archivo fuente**. Se registra la contradiccion. La fuente de instalacion valida es `systemd/chactivo-photo-worker.service`.
- **Owner:** MORADO (paquete runtime / documentacion).

## Avisos no bloqueantes

1. `Documentation=file:/opt/chactivo/runtime-package/RUNBOOK.md` queda colgando si el paquete se copia en otra ruta. No impide arrancar.
2. `install.sh` habilita la unidad antes de aplicar el patch (STEP 3 antes de STEP 5). Si el host reinicia en esa ventana, el worker sin patch arranca y falla cerrado (`worker.refused`/`worker.fatal`), con reinicios hasta agotar el burst. Mitigacion: no reiniciar entre STEP 3 y STEP 5, o `systemctl disable` temporal.
3. `precheck.sh` no comprueba `uname -m`; la arquitectura x64/arm64 es documental, no verificada por script.
4. `MemoryMax=1G` es un limite superior; el paquete no declara RAM minima.
