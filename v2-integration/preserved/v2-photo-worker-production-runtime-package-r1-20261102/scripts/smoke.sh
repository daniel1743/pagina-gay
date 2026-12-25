#!/usr/bin/env bash
# SMOKE inmediato post-deploy. Crea y elimina un actor desechable.
set -euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
PKG=$(cd "$HERE/.." && pwd)
# shellcheck source=lib-env.sh
. "$HERE/lib-env.sh"

ENV_FILE=${1:-/etc/chactivo/photo-worker.env}
SCRIPT="$HERE/smoke-production.ts"

[ "${PHOTO_SMOKE_CONFIRM:-}" = "YES" ] || die "exporta PHOTO_SMOKE_CONFIRM=YES para ejecutar el smoke"
[ -f "$ENV_FILE" ] || die "falta env file: $ENV_FILE"
[ -f "$SCRIPT" ] || die "falta $SCRIPT"
check_env_permissions "$ENV_FILE"
command -v bun >/dev/null 2>&1 || die "bun no está en PATH"

export PHOTO_SMOKE_CONFIRM=YES
printf 'smoke: actor desechable en Producción; APP_BASE_URL=%s\n' "${APP_BASE_URL:-<ausente>}"
if APP_BASE_URL="${APP_BASE_URL:-}" bun "$SCRIPT" "$ENV_FILE"; then
  printf 'SMOKE=PASS\n'
else
  rc=$?
  printf 'SMOKE=FAIL rc=%s\n' "$rc" >&2
  exit "$rc"
fi
