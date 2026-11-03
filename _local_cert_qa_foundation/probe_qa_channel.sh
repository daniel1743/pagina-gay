#!/usr/bin/env bash
# READ-ONLY connectivity probe for QA lbabocnkvdxjuddbaarn.
# Prints status codes and non-secret content only. No mutations.
set -uo pipefail
cd "$(dirname "$0")/.."

set -a
# shellcheck disable=SC1091
. ./.env.qa-temp.local
set +a

URL="$VITE_SUPABASE_URL"
ANON="$VITE_SUPABASE_ANON_KEY"
SR="$SUPABASE_SERVICE_ROLE_KEY"

echo "URL_REF=$(echo "$URL" | sed -E 's#https://([a-z0-9]+)\.supabase\.co#\1#')"

echo "--- rooms (service_role, read) ---"
code=$(curl -s --max-time 25 -o /tmp/r1_rooms.json -w '%{http_code}' \
  "$URL/rest/v1/rooms?select=id,is_active,is_public&limit=100" \
  -H "apikey: $SR" -H "Authorization: Bearer $SR")
echo "status=$code"
if [ "$code" = "200" ]; then
  python -c "import json,sys;d=json.load(open('/tmp/r1_rooms.json'));print('rooms=',len(d));print('active=',[r['id'] for r in d if r.get('is_active')])" 2>/dev/null || head -c 400 /tmp/r1_rooms.json
else
  head -c 400 /tmp/r1_rooms.json
fi

echo "--- openapi root (service_role, read) ---"
code=$(curl -s --max-time 25 -o /tmp/r1_openapi.json -w '%{http_code}' \
  "$URL/rest/v1/" -H "apikey: $SR" -H "Authorization: Bearer $SR")
echo "status=$code"
if [ "$code" = "200" ]; then
  echo "rpc_functions=$(grep -o '"/rpc/[a-z0-9_]*"' /tmp/r1_openapi.json | sort -u | wc -l)"
  echo "tables=$(grep -o '"/[a-z][a-z0-9_]*"' /tmp/r1_openapi.json | grep -v '/rpc/' | sort -u | wc -l)"
  echo "rpc_names:"
  grep -o '"/rpc/[a-z0-9_]*"' /tmp/r1_openapi.json | sort -u | tr -d '"' | sed 's#^/#  #'
else
  head -c 300 /tmp/r1_openapi.json
fi

echo "--- DNS db host ---"
nslookup db.lbabocnkvdxjuddbaarn.supabase.co 2>/dev/null | grep -E "Address|Name" | head -5 || echo "nslookup_failed"

echo "--- pooler hosts ---"
for h in aws-0-us-east-1.pooler.supabase.com aws-0-eu-central-1.pooler.supabase.com; do
  printf '%s -> ' "$h"
  nslookup "$h" 2>/dev/null | grep -E "^Address" | tail -1 || echo "(no)"
done
