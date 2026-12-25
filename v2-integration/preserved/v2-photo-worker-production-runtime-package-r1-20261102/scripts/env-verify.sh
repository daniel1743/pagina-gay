#!/usr/bin/env bash
# Verifica NOMBRES, refs, roles y permisos del env del worker.
# No imprime claves ni tokens. Sólo lectura contra Production.
set -euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# shellcheck source=lib-env.sh
. "$HERE/lib-env.sh"

ENV_FILE=${1:?uso: env-verify.sh /etc/chactivo/photo-worker.env}

check_env_permissions "$ENV_FILE"
load_env_file "$ENV_FILE"

URL="${VITE_SUPABASE_URL:-${SUPABASE_URL:-}}"
ANON="${VITE_SUPABASE_ANON_KEY:-${SUPABASE_ANON_KEY:-}}"
SR="${SUPABASE_SERVICE_ROLE_KEY:-}"

[ -n "$URL" ]  || die "falta VITE_SUPABASE_URL (o SUPABASE_URL)"
[ -n "$ANON" ] || die "falta VITE_SUPABASE_ANON_KEY (o SUPABASE_ANON_KEY)"
[ -n "$SR" ]   || die "falta SUPABASE_SERVICE_ROLE_KEY"

require_production_url "$URL"

TARGET="${RUNTIME_TARGET:-}"
case "$TARGET" in
  ''|production) ok "RUNTIME_TARGET=${TARGET:-<ausente>} (Producción)" ;;
  *) die "RUNTIME_TARGET=$TARGET no es production/ausente" ;;
esac

if [ -n "${QA_ALLOWED_REF:-}" ]; then
  die "QA_ALLOWED_REF debe estar ausente en Producción"
fi

anon_key_ref "$ANON" >/dev/null
ok "anon: role=anon ref=$PRODUCTION_REF"
service_key_ref "$SR" >/dev/null
ok "service: role=service_role ref=$PRODUCTION_REF"

STATUS=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 15 \
  -H "apikey: $SR" \
  -H "authorization: Bearer $SR" \
  "$URL/rest/v1/profile_photo_versions?select=id&limit=0" || true)

case "$STATUS" in
  200|206) ok "núcleo de foto presente (HTTP $STATUS)" ;;
  400|404) die "profile_photo_versions no existe (HTTP $STATUS): falta PHOTO_CORE_PRODUCTION_CANDIDATE.sql" ;;
  *) die "consulta de núcleo falló (HTTP ${STATUS:-sin respuesta})" ;;
esac

printf 'ENV_VERIFY=PASS\n'
