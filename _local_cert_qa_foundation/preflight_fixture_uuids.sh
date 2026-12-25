#!/usr/bin/env bash
# READ-ONLY fixture UUID preflight for QA lbabocnkvdxjuddbaarn.
# Counts only. No emails, no PII, no mutations.
set -uo pipefail
cd "$(dirname "$0")/.."

set -a
# shellcheck disable=SC1091
. ./.env.qa-temp.local
set +a

URL="$VITE_SUPABASE_URL"
SR="$SUPABASE_SERVICE_ROLE_KEY"
U1="11111111-1111-4111-8111-111111111111"
U2="22222222-2222-4222-8222-222222222222"

q() {
  local path="$1"
  local code body n
  body=$(curl -s --max-time 25 -w '\n%{http_code}' "$URL/rest/v1/$path" \
    -H "apikey: $SR" -H "Authorization: Bearer $SR" \
    -H "Prefer: count=exact" -H "Range: 0-0" 2>/dev/null)
  code=$(printf '%s' "$body" | tail -1)
  local hdr
  hdr=$(curl -s --max-time 25 -o /dev/null -D - "$URL/rest/v1/$path" \
    -H "apikey: $SR" -H "Authorization: Bearer $SR" \
    -H "Prefer: count=exact" -H "Range: 0-0" 2>/dev/null | grep -i '^content-range' | tr -d '\r')
  n=$(printf '%s' "$hdr" | sed -E 's#.*/([0-9]+)$#\1#')
  printf '%-46s http=%s count=%s\n' "$1" "$code" "${n:-?}"
}

echo "=== fixture UUID preflight (read-only) ==="
q "profiles?select=id&id=in.(${U1},${U2})"
q "messages?select=id&author_id=in.(${U1},${U2})"
q "opin_posts?select=id&author_id=in.(${U1},${U2})"
q "conversations?select=id&created_by=in.(${U1},${U2})"
q "messages?select=id&legacy_source=not.is.null"
q "opin_posts?select=id&legacy_source=not.is.null"
q "import_ledger?select=id"

echo "=== schema presence (read-only, via PostgREST columns) ==="
for t in messages opin_posts opin_comments import_ledger; do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$URL/rest/v1/$t?select=*&limit=1" \
    -H "apikey: $SR" -H "Authorization: Bearer $SR")
  printf '%-16s http=%s\n' "$t" "$code"
done

echo "=== messages columns in OpenAPI ==="
curl -s --max-time 25 "$URL/rest/v1/" -H "apikey: $SR" -H "Authorization: Bearer $SR" \
  | python -c "
import json,sys
d=json.load(sys.stdin)
props=d['definitions'].get('messages',{}).get('properties',{})
print('columns=',len(props))
print(', '.join(sorted(props)))
" 2>/dev/null || echo "openapi_parse_failed"
