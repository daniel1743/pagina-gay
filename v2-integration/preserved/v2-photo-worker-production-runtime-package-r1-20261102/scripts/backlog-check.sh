#!/usr/bin/env bash
# Backlog de foto, sólo lectura. Imprime conteos, nunca claves.
set -euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=lib-env.sh
. "$HERE/lib-env.sh"

ENV_FILE=${1:?uso: backlog-check.sh /etc/chactivo/photo-worker.env}
load_env_file "$ENV_FILE"

URL="${VITE_SUPABASE_URL:-${SUPABASE_URL:-}}"
SR="${SUPABASE_SERVICE_ROLE_KEY:-}"
[ -n "$URL" ] || die "falta VITE_SUPABASE_URL"
[ -n "$SR" ] || die "falta SUPABASE_SERVICE_ROLE_KEY"
require_production_url "$URL"

TMP=$(mktemp)
trap 'rm -f "$TMP"' EXIT

count() {
  local filter="$1" http total
  http=$(curl -sS --max-time 15 -D "$TMP" -o /dev/null \
    -w '%{http_code}' \
    -H "apikey: $SR" \
    -H "authorization: Bearer $SR" \
    -H "Prefer: count=exact" \
    "$URL/rest/v1/profile_photo_versions?select=id&limit=0&$filter") || die "curl falló"
  case "$http" in
    200|206) ;;
    404) die "profile_photo_versions no existe: falta el núcleo SQL" ;;
    *) die "consulta de backlog HTTP $http" ;;
  esac
  total=$(tr -d '\r' < "$TMP" | awk 'tolower($1)=="content-range:"{split($2,a,"/"); print a[2]}')
  [ -n "$total" ] || total=0
  printf '%s' "$total"
}

STALE_ISO=$(date -u -d '15 minutes ago' +%Y-%m-%dT%H:%M:%SZ)

PROCESSING=$(count "state=eq.processing")
PROCESSING_STALE=$(count "state=eq.processing&created_at=lt.${STALE_ISO}")
PENDING=$(count "state=eq.pending_upload")
PENDING_STALE=$(count "state=eq.pending_upload&created_at=lt.${STALE_ISO}")

printf 'PROCESSING_TOTAL=%s\n' "$PROCESSING"
printf 'PROCESSING_STALE_15M=%s\n' "$PROCESSING_STALE"
printf 'PENDING_UPLOAD_TOTAL=%s\n' "$PENDING"
printf 'PENDING_UPLOAD_STALE_15M=%s\n' "$PENDING_STALE"

if [ "$PROCESSING_STALE" -gt 0 ]; then
  printf 'BACKLOG=STALE\n'
  exit 2
fi
printf 'BACKLOG=OK\n'
