#!/usr/bin/env bash
# CRITERIO DE WORKER CAÍDO. Sale 0 sólo si hay latido reciente.
set -euo pipefail

UNIT=${UNIT:-chactivo-photo-worker.service}
HEARTBEAT=${HEARTBEAT_WINDOW:-45}
STATE=$(systemctl is-active "$UNIT" || true)
printf 'WORKER_STATE=%s\n' "$STATE"

if [ "$STATE" != "active" ]; then
  printf 'WORKER_HEALTH=DOWN (unidad %s)\n' "$STATE"
  exit 1
fi

LOG=$(journalctl -u "$UNIT" --since "$HEARTBEAT seconds ago" --no-pager 2>/dev/null || true)
if printf '%s\n' "$LOG" | grep -q '"event":"worker.fatal"'; then
  printf '%s\n' "$LOG" | grep '"event":"worker.fatal"' | tail -3
  printf 'WORKER_HEALTH=DOWN (worker.fatal)\n'
  exit 1
fi
if printf '%s\n' "$LOG" | grep -Eq '"event":"(worker.idle|worker.drain)"'; then
  printf 'HEARTBEAT_WINDOW=%ss\n' "$HEARTBEAT"
  printf 'WORKER_HEALTH=UP\n'
  exit 0
fi
printf 'WORKER_HEALTH=DOWN (sin worker.idle/worker.drain en %ss)\n' "$HEARTBEAT"
exit 1
