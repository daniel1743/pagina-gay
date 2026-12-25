# HOST REQUIREMENTS — Photo Worker (Producción)

Gate: `V2_PHOTO_WORKER_PRODUCTION_HOST_READINESS_R1`
Fecha: 2026-11-02
Modo: READ_ONLY / PREPARATION. Nada ejecutado. Producción no tocada.

Fuentes: `preserved/v2-photo-worker-production-runtime-package-r1-20261102/` (paquete verificado, `sha256sum -c` OK) y `preserved/v2-photo-production-promotion-preflight-r1-20261102/` (`sha256sum -c` OK). Los hashes de ambos paquetes se verificaron antes de extraer estos requisitos.

## Requisitos extraidos del paquete

| Campo | Valor | Fuente | Nota |
|---|---|---|---|
| `OS` | Linux con systemd | `RUNBOOK.md:11`, `precheck.sh:14`, unidad systemd | `precheck.sh` solo comprueba `uname -s = Linux`; systemd se asume por la unidad y por `install.sh`. No hay comprobacion de version de systemd. |
| `ARCH` | Linux x64 o arm64 (documentado) | `WORKER_DEPLOYMENT.md:165-167` | El paquete exige construir `sharp` para la plataforma del host. `precheck.sh` **no** comprueba `uname -m`; la arquitectura no esta certificada por script. |
| `NODE_RUNTIME` | Bun `1.3.x`, binario exacto `/usr/local/bin/bun` | `RUNBOOK.md:12`, `precheck.sh:15-20`, `install.sh:24-27`, unidad `ExecStart` | **No es Node.js.** `bun --version` debe empezar por `1.3.`. Si el `bun` del `PATH` no es `/usr/local/bin/bun`, `install.sh` avisa pero la unidad usa la ruta absoluta. |
| `MEMORY_MINIMUM` | `NOT_SPECIFIED` | — | La unidad fija `MemoryMax=1G` (`chactivo-photo-worker.service:28`), que es un **techo**, no un minimo. El paquete no declara RAM minima. No se inventa. |
| `DISK_MINIMUM` | `NOT_SPECIFIED` | — | El paquete no declara disco minimo. Depende del release checkout y de `node_modules/sharp`; no hay cifra en la fuente. |
| `NETWORK_REQUIREMENTS` | Salida HTTPS/DNS; sin puerto entrante documentado | unidad `After/Wants=network-online.target`; `RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6`; `env-verify.sh:40-43` | El worker es cliente de Supabase. No abre puerto de escucha. No se documenta IP de egreso fija. |
| `OUTBOUND_REQUIREMENTS` | HTTPS 443 + DNS a `uvggszuvxdrdbaaedqyr.supabase.co`; registro npm solo si falta `sharp`; dominio de app solo para el smoke | `env-verify.sh:40-43`, `backlog-check.sh:23-28`, `install.sh:29-33`, `smoke.sh:21` | `install.sh` ejecuta `bun install --frozen-lockfile` solo si `node_modules/sharp` no existe. El smoke llama al dominio de app desde el operador, no desde el worker. |
| `PROCESS_MANAGER` | systemd | `RUNBOOK.md:84-91`, unidad completa | `Type=simple`, `Restart=always`. |
| `SERVICE_USER` | `chactivo-photo` (usuario de sistema, sin login) | unidad `User/Group`; `install.sh:38-48` | Creado por `install.sh` con `useradd --system --gid chactivo-photo --home-dir /opt/chactivo --shell /usr/sbin/nologin`. |
| `WORKING_DIRECTORY` | `/opt/chactivo/release/approved` | unidad `WorkingDirectory`; `RUNBOOK.md:13` | Debe contener `tools/photo-worker/worker.ts` y `src/server/photo/derivative/*`. Es de solo lectura para el servicio (`ProtectSystem=strict`, `ReadOnlyPaths=/opt/chactivo`). |
| `PERSISTENCE_REQUIREMENT` | Unidad habilitada en boot + release y env persistentes | `install.sh:56-58`; `RUNBOOK.md:116-124` | `systemctl enable` lo hace `install.sh`. journald persistente es **opcional** y no esta configurado por el paquete. |
| `AUTO_RESTART` | `Restart=always`, `RestartSec=5`, `StartLimitIntervalSec=300`, `StartLimitBurst=10` | unidad `:6-7,16-17`; `RUNBOOK.md:86-87` | Si se agota el burst, systemd deja de reiniciar hasta intervencion. |

## Prerrequisitos operativos implicados por los scripts

No son requisitos nuevos: son dependencias que los scripts ya invocan.

| Requisito | Evidencia | Comprobacion previa |
|---|---|---|
| root / sudo | `install.sh:17`, `RUNBOOK.md:49` | `id -u` = 0 en instalacion; sudo para systemctl/journalctl. |
| `bash`, `coreutils` (`sha256sum`, `stat`, `mktemp`), `curl`, `awk`, `sed`, `grep` | `apply-patch.sh:17,28`, `lib-env.sh:53`, `backlog-check.sh:18-34`, `env-verify.sh:40` | `command -v` en el host. |
| `git` o `patch(1)` | `precheck.sh:37-44`, `apply-patch.sh:20-26` | El release con `.git` usa `git apply`; sin `.git` exige `patch`. |
| `getent`, `useradd`, `groupadd` | `install.sh:38-48` | Solo en instalacion. |
| `sharp` nativo compatible con el host | `install.sh:29-36`; `WORKER_DEPLOYMENT.md:165-167` | `bun -e "import sharp..."` debe pasar en el release. |
| Release completo de `approved/` | `precheck.sh:22-25` | No basta copiar `tools/photo-worker`; el worker importa `src/shared` y `src/server/photo/derivative/*`. |
| Núcleo de foto aplicado en Producción | `RUNBOOK.md:19-21`, `env-verify.sh:40-49` | `profile_photo_versions` debe responder HTTP 200/206. |

## Lo que el paquete NO exige

- No exige contenedor, Docker, Kubernetes ni un proveedor concreto. `WORKER_DEPLOYMENT.md:135-137` acepta alternativas equivalentes, pero todas con proceso persistente, reinicio automatico y secreto solo en el entorno del proceso.
- No exige un puerto publico ni un balanceador.
- No exige una IP fija.
- No exige un dominio propio para el worker.

## VERCEL WEB APP != PHOTO WORKER HOST

La web app puede vivir en Vercel. **El Photo Worker no.** No es una preferencia de proveedor: es una diferencia de modelo de ejecucion.

Lo que este worker necesita y una ejecucion efimera/serverless no garantiza:

1. **Proceso continuo.** `worker.ts:197-214` es un bucle infinito que sondea cada 2 s (`--interval-ms 2000`). No se activa por request; si no hay proceso vivo, nadie mueve `processing` a `ready`.
2. **Ciclo de vida persistente.** systemd lo arranca al boot, lo reinicia con `Restart=always`/`RestartSec=5` y lo para con `SIGTERM` + `TimeoutStopSec=30`. Una funcion serverless se congela o termina al responder; no ofrece ese contrato.
3. **Un unico proceso estable por entorno.** El paquete recomienda un solo worker. Multiples instancias efimeras duplican trabajo y ruido; el segundo recibe `PHOTO_VERSION_CHANGED`, pero no es un modelo de escalado certificado.
4. **Binario nativo `sharp`/libvips para la arquitectura del host.** `install.sh:29-36` valida que `sharp` cargue en el release. Un `node_modules` construido para otra plataforma no sirve (`WORKER_DEPLOYMENT.md:165-167`).
5. **Arbol de release en disco y env file fuera del repo.** `WorkingDirectory=/opt/chactivo/release/approved`, `EnvironmentFile=/etc/chactivo/photo-worker.env` con permisos `0640`; el worker importa varios modulos de `src/server/photo/derivative/*`, no solo un archivo.
6. **Logs persistentes y consultables.** journald (`journalctl -u …`) es la fuente de `worker.ready`, `worker.idle`, `worker.drain`, `worker.fatal` y del criterio de caida. stdout efimero de una funcion no sustituye ese historial.
7. **Secreto de servidor estable en el entorno del proceso.** `SUPABASE_SERVICE_ROLE_KEY` debe estar solo en el host; no se expone al cliente ni se propaga a builds. El worker no lo imprime.

Consecuencia operativa: si solo se despliega la web app en Vercel y no se arranca este worker en un host persistente, `photo_activate` deja la version en `processing` y la foto nunca aparece. No hay degradacion elegante.

Aceptable: cualquier host/container persistente que cumpla systemd (o equivalente con reinicio y logs), Bun 1.3.x, `sharp` nativo, un proceso y salida HTTPS/DNS. `WORKER_DEPLOYMENT.md:135-137` ya admite contenedor/orquestador con esas propiedades. Este gate no investiga proveedores ni contrata servicios.

## Resumen para el owner

Host minimo funcional: **Linux con systemd, Bun 1.3.x en `/usr/local/bin/bun`, salida HTTPS/DNS, root/sudo para instalar, y el release `approved/` en `/opt/chactivo/release/approved`**. RAM y disco minimos: `NOT_SPECIFIED` en la fuente; no se certifican desde este gate.
