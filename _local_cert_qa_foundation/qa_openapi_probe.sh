#!/usr/bin/env bash
set -uo pipefail
cd "$(dirname "$0")/.."
set -a; . ./.env.qa-temp.local; set +a
URL="$VITE_SUPABASE_URL"; SR="$SUPABASE_SERVICE_ROLE_KEY"
curl -s --max-time 25 "$URL/rest/v1/" -H "apikey: $SR" -H "Authorization: Bearer $SR" -o /tmp/qa_openapi.json
python - <<'PY'
import json
d=json.load(open('/tmp/qa_openapi.json'))
defs=d.get('definitions',{})
print("tables_views=",len(defs))
print("names:", ", ".join(sorted(defs)))
ie=d.get('paths',{}).get('/rpc/is_eligible',{})
print("\nis_eligible:", json.dumps(ie, indent=1)[:800])
PY
