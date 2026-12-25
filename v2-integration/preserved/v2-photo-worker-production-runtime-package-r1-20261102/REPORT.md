# REPORT — V2_PHOTO_WORKER_PRODUCTION_RUNTIME_PACKAGE_R1

Fecha: 2026-11-02
Dominio: `PHOTO DOMAIN = FROZEN_100`
Estado: paquete operativo preparado; **nada ejecutado en Producción**.

## Resultado

```text
WORKER_RUNTIME_PACKAGE_READY = YES
WORKER_PATCH_APPLY_CHECK     = PASS
PRODUCTION_CHANGED           = NO
SOURCE_CHANGED               = NO
DEPLOY                       = NO
```

## Contenido

| Artefacto | Función |
|---|---|
| `artifacts/WORKER_PRODUCTION_PATCH.diff` | patch certificado, idéntico al de origen |
| `env/photo-worker.env.example` | nombres de variables, sin secretos |
| `systemd/chactivo-photo-worker.service` | proceso persistente + reinicio automático |
| `scripts/precheck.sh` | host, Bun 1.3.x, release, patch pendiente, env |
| `scripts/install.sh` | usuario, rutas, unidad, enable; no arranca |
| `scripts/env-verify.sh` | URL/JWT refs/roles, target, núcleo de foto |
| `scripts/apply-patch.sh` | aplica el patch con confirmación explícita |
| `scripts/ready-check.sh` | unidad activa + `worker.ready` |
| `scripts/health-check.sh` | criterio de worker caído por latido |
| `scripts/backlog-check.sh` | backlog `processing`/`pending_upload`, sólo lectura |
| `scripts/stop-worker.sh` | STOP sin tocar datos |
| `scripts/rollback-operativo.sh` | STOP + reversión opcional del patch; preserva datos |
| `scripts/smoke.sh` / `scripts/smoke-production.ts` | smoke sintético con limpieza |
| `RUNBOOK.md` | los 12 puntos + secuencia copy/paste |

## Verificaciones locales

- `bash -n` sobre los 11 scripts shell: PASS.
- `bun build` de `smoke-production.ts` sin ejecutarlo: PASS (1 módulo).
- `git apply --check` del patch contra `approved/`: PASS.
- Gates de confirmación (`PHOTO_SMOKE_CONFIRM`, `PATCH_APPLY_CONFIRM`,
  `INSTALL_CONFIRM`): fallan cerrados si no están en `YES`.

## Límites respetados

- No se modificó `approved/src/**` ni `approved/tools/photo-worker/**`.
- No se aplicó el patch ni se instaló/arrancó el worker.
- No se ejecutó SQL, smoke ni ninguna mutación sobre Production.
- No se imprimieron secretos.

## Dependencias para la ventana

1. Núcleo de foto aplicado en Production (`PHOTO_CORE_PRODUCTION_CANDIDATE.sql`).
2. Release de aplicación con las rutas photo.* (P1) y `service_role` de servidor.
3. Bun 1.3.x en `/usr/local/bin/bun` y env file `0640` fuera del repositorio.

`SCOTTX = STOP / FROZEN_100`.
