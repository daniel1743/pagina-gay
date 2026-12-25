# OBSERVABILITY CHECKLIST — Photo Worker

Gate: `V2_PHOTO_WORKER_PRODUCTION_HOST_READINESS_R1`
Solo se usan señales que **ya existen** en el paquete. No se implementa monitoring nuevo.

## Señales existentes

| Senal | Emisor | Formato / comando | Frecuencia | Interpretacion |
|---|---|---|---|---|
| Unidad activa | systemd | `systemctl is-active chactivo-photo-worker.service` | Bajo demanda | Debe ser `active`. |
| Proceso vivo | systemd / SO | `systemctl status … --no-pager`; `pgrep -af 'tools/photo-worker/worker.ts'` | Bajo demanda | Un solo PID. |
| `worker.ready` | worker (`worker.ts:106`, patch añade `target`) | JSON en journal | Una vez por arranque | Entorno validado; debe incluir `projectRef=uvgg…` y `target=production`. |
| `worker.idle` | worker (`worker.ts:210`) | JSON en journal | ~cada 2 s sin trabajo | Latido. Ausencia >45 s = colgado. |
| `worker.drain` | worker (`worker.ts:199-208`) | JSON con `received/activated/failed/retryable/skipped/rejected` | Cuando hay trabajo | `activated` = completados; `retryable` = reintentos; `failed`/`rejected` = fallos. |
| `worker.refused` | worker (`worker.ts:90`) | JSON con `reason` | Al arrancar con entorno invalido | Critico: configuracion/credenciales. |
| `worker.fatal` | worker (`worker.ts:225`) | JSON con `detail` | Antes de salir | Critico; systemd reinicia. |
| Backlog | `backlog-check.sh` | `PROCESSING_TOTAL`, `PROCESSING_STALE_15M`, `PENDING_UPLOAD_*`, `BACKLOG=OK/STALE` | Bajo demanda | `STALE>0` = no drena. |
| Salud | `health-check.sh` | `WORKER_HEALTH=UP/DOWN` | Bajo demanda | Combina unidad + latido + fatal. |
| Ready | `ready-check.sh` | `READY_SIGNAL=PASS/FAIL` | Bajo demanda | Exige `target=production`. |

## Checklist de lanzamiento

| # | Que verificar | Comando | PASS |
|---:|---|---|---|
| 1 | systemd activo | `systemctl is-active chactivo-photo-worker.service` | `active` |
| 2 | proceso corriendo | `pgrep -af 'tools/photo-worker/worker.ts'` | exactamente 1 proceso |
| 3 | heartbeat/ready | `ready-check.sh`; `journalctl -u … --since "-2 min"` | `READY_SIGNAL=PASS`; `worker.ready` + `worker.idle` |
| 4 | job reclamado | journal: `worker.drain` con `received>0` | aparece al subir una foto de prueba |
| 5 | job completado | journal: `worker.drain` con `activated>=1`; `photo_get_operation` = `ready` | `activated>=1` y `ready` posterior |
| 6 | retry funciona | journal: `retryable` en un fallo controlado; el job reaparece | incremento de `retryable` y reintento observable |
| 7 | fallo visible | journal: `failed>0`, `rejected>0`, `worker.fatal` o `worker.refused` | el fallo aparece; no se silencia |
| 8 | logs accesibles | `journalctl -u chactivo-photo-worker.service -n 100 --no-pager` | legible por root/sudo |
| 9 | sin secreto impreso | revisar las lineas de log de la ventana; `secret-scan` si esta disponible | ninguna clave/token en claro |

## Limites conocidos de la observabilidad actual

- **No hay log por job.** `worker.drain` agrega contadores; no imprime `versionId` ni `profileId`. Un job individual se sigue por la RPC `photo_get_operation` o por la fila en `profile_photo_versions`.
- **`worker.ready` no se re-emite** en cada vuelta; es por arranque. Para saber si sigue vivo se usa `worker.idle`/`worker.drain`.
- **No hay metrica exportada** (Prometheus/OpenTelemetry). No se implementa en este gate.
- **journald persistente no esta configurado** por defecto. Para conservar logs tras reboot: `Storage=persistent` (`RUNBOOK.md:116-124`); es opcional.
- **systemd deja de reiniciar** tras `StartLimitBurst=10` en 300 s; el estado sera `failed`, no un bucle infinito.
- **`worker.refused` y `worker.fatal` salen con `process.exit(1)`**; systemd los reintenta hasta el limite.

## Secuencia minima el dia del lanzamiento

```text
T+0    systemctl start
T+0-5  ready-check.sh  -> READY_SIGNAL=PASS + target=production
T+2    health-check.sh -> WORKER_HEALTH=UP
T+5    backlog-check.sh -> BACKLOG=OK
T+10   foto de smoke -> worker.drain(received>=1, activated>=1) -> photo ready
T+15   smoke.sh -> SMOKE=PASS
T+20   revision de journal: sin fatal/refused, sin secretos
```

Si cualquiera falla: STOP (`stop-worker.sh --disable`), preservar logs, rollback operativo. No certificar `PRODUCTION_VERIFIED` sin salida guardada.
