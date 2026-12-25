#!/usr/bin/env bash
# READY CHECK: exige unidad activa y señal worker.ready reciente.
set -euo pipefail

UNIT=${UNIT:-chactivo-photo-worker.service}
WINDOW=${READY_WINDOW:-15 min}

STATE=$(systemctl is-active "$UNIT" || true)
printf 'WORKER_STATE=%s\n' "$STATE"
[ "$STATE" = "active" ] || { printf 'READY_SIGNAL=FAIL (unidad no activa)\n' >&2; exit 1; }

LOG=$(journalctl -u "$UNIT" --since "$WINDOW ago" --no-pager 2>/dev/null || true)
READY_LINE=$(printf '%s\n' "$LOG" | grep -m1 '"event":"worker.ready"' || true)
if [ -z "$READY_LINE" ]; then
  printf '%s\n' "$LOG" | tail -30
  printf 'READY_SIGNAL=FAIL (sin worker.ready en los últimos %s)\n' "$WINDOW" >&2
  exit 1
fi
printf '%s\n' "$READY_LINE"
if ! printf '%s\n' "$READY_LINE" | grep -q '"target":"production"'; then
  printf 'READY_SIGNAL=FAIL (worker.ready sin target=production; ¿patch sin aplicar?)\n' >&2
  exit 1
fi
printf 'READY_SIGNAL=PASS\n'
