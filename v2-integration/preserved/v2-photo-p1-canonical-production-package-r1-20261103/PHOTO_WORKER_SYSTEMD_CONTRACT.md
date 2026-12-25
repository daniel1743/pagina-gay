# PHOTO WORKER · SYSTEMD CONTRACT

```
gate:     V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1
host:     NOT_ASSIGNED
estado:   CONTRATO DOCUMENTAL / NO INSTALADO / NO INICIADO
fuente:   preserved/v2-photo-worker-production-runtime-package-r1-20261102/systemd/chactivo-photo-worker.service
```

## 1. Unidad

Unidad **autoritativa**: `systemd/chactivo-photo-worker.service` del paquete de
runtime (SHA `a45b70d6…7cb9`). Si otro documento la contradice, gana la unidad.

| Bloque | Valor |
|---|---|
| `Type` | `simple` |
| `User` / `Group` | `chactivo-photo` (system, nologin) |
| `WorkingDirectory` | `/opt/chactivo/release/approved` |
| `EnvironmentFile` | `/etc/chactivo/photo-worker.env` |
| `ExecStart` | `/usr/local/bin/bun tools/photo-worker/worker.ts --interval-ms 2000` |
| `Restart` | `always`, `RestartSec=5` |
| `StartLimitIntervalSec` / `Burst` | `300` / `10` |
| `TimeoutStopSec` | `30` |
| `KillSignal` | `SIGTERM` |
| `StandardOutput` / `StandardError` | `journal` |
| `SyslogIdentifier` | `chactivo-photo-worker` |
| `After` / `Wants` | `network-online.target` |
| `WantedBy` | `multi-user.target` |

## 2. Endurecimiento

| Directiva | Valor | Efecto |
|---|---|---|
| `NoNewPrivileges` | `true` | sin escalada por setuid |
| `PrivateTmp` | `true` | `/tmp` privado |
| `ProtectSystem` | `strict` | FS de sólo lectura salvo excepciones |
| `ProtectHome` | `true` | sin acceso a homes |
| `ReadOnlyPaths` | `/opt/chactivo` | release inmutable en caliente |
| `RestrictAddressFamilies` | `AF_UNIX AF_INET AF_INET6` | AF_UNIX necesario para journald |
| `MemoryMax` | `1G` | techo, no mínimo |
| `TasksMax` | `64` | |
| `UMask` | `0027` | archivos nuevos sin grupo/otros |

`ReadOnlyPaths=/opt/chactivo` implica que el release **no** se puede parchear en
caliente: el patch se aplica antes de arrancar, o se detiene el servicio.

## 3. Requisitos del host

| Requisito | Valor |
|---|---|
| SO | Linux con systemd |
| Arquitectura | x64 o arm64 (documentado; no verificado por precheck) |
| Runtime | Bun 1.3.x en `/usr/local/bin/bun` (**no** Node.js) |
| Salida de red | HTTPS/DNS a `uvggszuvxdrdbaaedqyr.supabase.co` |
| Persistencia | unidad habilitada en boot; release y env persistentes |
| Usuario | `chactivo-photo` system, nologin |
| Memoria | `NOT_SPECIFIED` (1G es techo) |
| Disco | `NOT_SPECIFIED` |

`VERCEL WEB APP != PHOTO WORKER HOST`: el worker es un proceso continuo cada
2 s con `sharp` nativo, release en disco y secreto de servidor. No corre en
serverless.

## 4. Portabilidad

El contrato no elige proveedor. Cualquier Linux con systemd que cumpla §3 sirve.
Lo único específico es:

- ruta de Bun `/usr/local/bin/bun`;
- usuario `chactivo-photo`;
- rutas `/opt/chactivo/release/approved` y `/etc/chactivo/photo-worker.env`.

Si el host elegido usa otras rutas, se ajustan **en el host**, no en el código.

## 5. Secuencia de arranque (no ejecutada)

```
install release + runtime package
  → apply patch (P1D)
  → bun 1.3.x verificado
  → env file creado con 3 nombres
  → env-verify.sh PASS
  → systemctl daemon-reload
  → systemctl enable --now chactivo-photo-worker
  → journalctl -u chactivo-photo-worker | grep worker.ready
```

## 6. Estado

```
HOST_STATUS        = NOT_ASSIGNED
UNIT_INSTALLED     = NO
UNIT_ENABLED       = NO
WORKER_STARTED     = NO
RUNTIME_VALIDATED  = NO_HOST
```

## 7. Deriva documental conocida

`HOST_PACKAGE_ISSUE-01` (severidad `DOCUMENTATION_DRIFT_NON_BLOCKING`): el
snippet de `WORKER_DEPLOYMENT.md` omite `StartLimit*`, `TimeoutStopSec`,
`KillSignal`, `UMask`, `SyslogIdentifier` y declara `RestrictAddressFamilies`
sin `AF_UNIX`. No se corrigió en este gate; la unidad real es la autoritativa.
Owner de la decisión: `MORADO`.
