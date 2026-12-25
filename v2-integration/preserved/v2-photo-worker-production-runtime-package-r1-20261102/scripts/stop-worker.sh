#!/usr/bin/env bash
# STOP del worker. No toca base de datos ni storage.
set -euo pipefail

UNIT=${UNIT:-chactivo-photo-worker.service}
DISABLE=NO
[ "${1:-}" = "--disable" ] && DISABLE=YES

systemctl stop "$UNIT"
if [ "$DISABLE" = "YES" ]; then
  systemctl disable "$UNIT"
fi

STATE=$(systemctl is-active "$UNIT" || true)
printf 'WORKER_STATE=%s\n' "$STATE"
[ "$STATE" = "inactive" ] || [ "$STATE" = "failed" ] || {
  printf 'FAIL: el worker sigue en estado %s\n' "$STATE" >&2
  exit 1
}
printf 'WORKER_STOPPED=YES\n'
