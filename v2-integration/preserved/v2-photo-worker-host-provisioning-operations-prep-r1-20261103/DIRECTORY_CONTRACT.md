# DIRECTORY CONTRACT — Photo Worker (Producción)

```
gate: V2_PHOTO_WORKER_HOST_PROVISIONING_AND_OPERATIONS_PREP_R1
base: V2_PHOTO_WORKER_PRODUCTION_HOST_READINESS_R1 + producción runtime package R1
```

Un solo contrato. Las rutas existentes se conservan tal cual; sólo se formaliza
una ruta que la unidad ya referenciaba (`/opt/chactivo/runtime-package`).

## 1. Árbol

```
/opt/chactivo/                              root:root        0755   (no escribible por el servicio)
├── release/
│   ├── approved/                           root:root        0755   release ACTIVO (sólo lectura)
│   │   ├── tools/photo-worker/
│   │   │   ├── worker.ts
│   │   │   ├── package.json
│   │   │   └── node_modules/sharp/         binario nativo de ARCH
│   │   └── src/
│   │       ├── shared/runtime-environment.ts
│   │       └── server/photo/derivative/{contract,engine,processor,supabase-io,maintenance,orphan-scan}.ts
│   └── approved.previous/                  root:root        0755   release anterior (sólo si existe)
└── runtime-package/                        root:root        0755   ops (NEW: formalizado)
    ├── RUNBOOK.md
    ├── scripts/{install,precheck,apply-patch,env-verify,health-check,ready-check,smoke,stop-worker,rollback-operativo,worker-startup-preflight}.sh
    └── artifacts/WORKER_PRODUCTION_PATCH.diff  (o el patch P1D autorizado)

/etc/chactivo/                              root:chactivo-photo 0750
└── photo-worker.env                        root:chactivo-photo 0640  SECRETO
```

No hay más rutas de runtime. En particular **no existe** `/opt/chactivo/logs`
(ver §4).

## 2. Propiedad y permisos

| Ruta | Owner | Group | Modo | Escribible por `chactivo-photo` |
|---|---|---|---|---|
| `/opt/chactivo` | root | root | 0755 | NO |
| `/opt/chactivo/release/approved` | root | root | 0755 | NO (`ReadOnlyPaths`) |
| `/opt/chactivo/release/approved.previous` | root | root | 0755 | NO |
| `/opt/chactivo/runtime-package` | root | root | 0755 | NO |
| `/etc/chactivo` | root | chactivo-photo | 0750 | NO |
| `/etc/chactivo/photo-worker.env` | root | chactivo-photo | 0640 | NO (sólo lectura) |
| `/tmp` (PrivateTmp) | — | — | 1777 | SÍ (namespace privado por unidad) |

- El env file nunca es 0644: el preflight exige 600 o 640.
- `chactivo-photo` no necesita escribir nada persistente. Si un día lo necesita,
  se añade una ruta explícita; no se relaja `ProtectSystem`.

## 3. `HOME` y tmp

Bajo `ProtectSystem=strict` + `ProtectHome=true` el home declarado en
`/etc/passwd` (`/opt/chactivo`) es de sólo lectura. Por eso la unidad fija:

```ini
Environment=HOME=/tmp
PrivateTmp=true
```

`/tmp` es un tmpfs privado de la unidad. Nada que el worker escriba ahí
sobrevive al reinicio, y nada fuera de la unidad lo ve. Correcto para un proceso
sin estado local.

## 4. Logs: por qué no hay directorio

| Hecho | Consecuencia |
|---|---|
| `StandardOutput=journal`, `StandardError=journal` | la unidad no abre archivos de log |
| `/opt/chactivo` está en `ReadOnlyPaths` con `ProtectSystem=strict` | un `logs/` ahí fallaría al escribir |
| `RUNBOOK.md`/`health-check.sh` leen `journalctl -u` | journald ya es el contrato |
| `ProtectHome=true` | nada bajo `/home` es escribible |

Crear `/opt/chactivo/logs` sería un segundo mecanismo, incompatible con el
endurecimiento y con el contrato previo. **No se crea.** La rotación se hace en
journald (`HOST_REQUIREMENTS.md` §4).

## 5. Continuidad con el contrato previo

| Elemento | Contrato previo | Este paquete | ¿Compatible? |
|---|---|---|---|
| Release activo | `/opt/chactivo/release/approved` | igual | SÍ |
| Workdir unidad | `/opt/chactivo/release/approved` | igual | SÍ |
| Env file | `/etc/chactivo/photo-worker.env` | igual | SÍ |
| Usuario/grupo | `chactivo-photo` | igual | SÍ |
| Unidad | `/etc/systemd/system/chactivo-photo-worker.service` | igual | SÍ |
| Logs | journald | journald | SÍ |
| Ops | `Documentation=…/runtime-package/RUNBOOK.md` (implícito) | formalizado | SÍ (extiende) |
| Release anterior | no definido | `approved.previous` | SÍ (añade, no cambia lo existente) |
| Preflight | `precheck.sh` (pre-patch) | `ExecStartPre` (post-patch) | SÍ (momentos distintos) |

`approved.previous` sólo existe tras el primer reemplazo de release. En la
primera instalación no hay release anterior; el rollback es stop+disable
(ver `ROLLBACK_RUNBOOK.md`).

## 6. Release handoff: cómo se llena

`release/approved` **no** se copia parcialmente. Debe ser el árbol completo
`approved/` (incluye `src/`, no sólo `tools/photo-worker`), porque el worker
importa `src/shared/runtime-environment.ts` y
`src/server/photo/derivative/*`.

```
1. Copiar el árbol aprobado a /opt/chactivo/release/approved  (root, sin .git en runtime si no se necesita)
2. Asegurar tools/photo-worker/node_modules/sharp para ARCH
3. Aplicar P1D si aún no está aplicado  (herramienta: apply-patch.sh; ver checklist)
4. Copiar este paquete a /opt/chactivo/runtime-package
5. Copiar el env file a /etc/chactivo/photo-worker.env (0640 root:chactivo-photo)
6. Instalar la unidad y ejecutar el preflight MANUAL (con red)
7. Sólo entonces, start
```

Los pasos 3 y 6 son la frontera: el `apply-patch.sh` del paquete previo exige
que el patch **no** esté aplicado; el preflight exige que **sí** lo esté. No se
contradicen porque se ejecutan en ese orden.

## 7. Comprobaciones de directorio en el preflight

`WORKER_STARTUP_PREFLIGHT.sh` verifica, sin escribir:

- env file legible, 600/640, root:chactivo-photo;
- `tools/photo-worker/worker.ts` presente;
- `src/shared/runtime-environment.ts` y los seis módulos de
  `src/server/photo/derivative/` presentes y legibles;
- `tools/photo-worker/node_modules/sharp` presente;
- patch de Production aplicado (marcadores, no hash).

Si cualquiera falla: `PREFLIGHT_FAIL` y el servicio no arranca.
