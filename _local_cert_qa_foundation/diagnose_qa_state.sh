#!/usr/bin/env bash
# READ-ONLY diagnostic recon for the QA proofs failure.
# No DDL. No writes. No PII (only synthetic fixture UUIDs are selected).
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

H1="apikey: $SR"
H2="Authorization: Bearer $SR"

get() { curl -s --max-time 25 "$URL/rest/v1/$1" -H "$H1" -H "$H2"; }

count() { # $1 = path
  local hdr n
  hdr=$(curl -s --max-time 25 -o /dev/null -D - "$URL/rest/v1/$1" -H "$H1" -H "$H2" \
        -H "Prefer: count=exact" -H "Range: 0-0" 2>/dev/null | grep -i '^content-range' | tr -d '\r')
  n=$(printf '%s' "$hdr" | sed -E 's#.*/([0-9]+)$#\1#')
  printf '%s' "${n:-ERR}"
}

rpc() { # $1 = name, $2 = json args
  curl -s --max-time 25 -X POST "$URL/rest/v1/rpc/$1" -H "$H1" -H "$H2" \
       -H "Content-Type: application/json" -d "$2"
}

echo "############ 1. SALAS ############"
get "rooms?select=id,is_active,is_public&order=id" | python -c "
import json,sys
for r in json.load(sys.stdin): print(f\"{r['id']}\tactive={r['is_active']}\tpublic={r['is_public']}\")
"
echo "--- qa_r1_room_state ---"
get "qa_r1_room_state?select=room_id,existed,is_active&order=room_id" | python -c "
import json,sys
for r in json.load(sys.stdin): print(f\"{r['room_id']}\texisted={r['existed']}\twas_active={r['is_active']}\")
"

echo
echo "############ 2. FIXTURES ############"
echo "messages       batch=fixtures-r1-messages : $(count "messages?select=id&import_batch=eq.fixtures-r1-messages")"
echo "messages       legacy like fixtures/%    : $(count "messages?select=id&legacy_message_id=like.fixtures/*")"
echo "messages       author_id is null         : $(count "messages?select=id&author_id=is.null")"
echo "opin_posts     batch=fixtures-r1-opin     : $(count "opin_posts?select=id&import_batch=eq.fixtures-r1-opin")"
echo "opin_posts     is_historical true        : $(count "opin_posts?select=id&is_historical=is.true")"
echo "opin_comments  batch=fixtures-r1-comments: $(count "opin_comments?select=id&import_batch=eq.fixtures-r1-comments")"
echo "import_ledger  batch like fixtures-r1%   : $(count "import_ledger?select=id&import_batch=like.fixtures-r1*")"

echo
echo "--- ledger por status/entity ---"
get "import_ledger?select=entity_type,status&import_batch=like.fixtures-r1*" | python -c "
import json,sys,collections
c=collections.Counter((r['entity_type'],r['status']) for r in json.load(sys.stdin))
for k,v in sorted(c.items()): print(k,v)
"

echo
echo "--- orden cronologico de fixtures ---"
get "messages?select=created_at&import_batch=eq.fixtures-r1-messages" | python -c "
import json,sys
ts=[r['created_at'] for r in json.load(sys.stdin)]
print('rows=',len(ts),'distinct=',len(set(ts)))
if ts: print('min=',min(ts)); print('max=',max(ts))
"

echo
echo "--- reply 003 -> 001 ---"
get "messages?select=legacy_message_id,reply_to_id&legacy_message_id=eq.fixtures/principal/003" | python -c "
import json,sys
d=json.load(sys.stdin)
print(json.dumps(d))
"

echo
echo "############ 3. ELEGIBILIDAD ############"
echo "is_eligible(U1) = $(rpc is_eligible "{\"p_uid\":\"$U1\"}")"
echo "is_eligible(U2) = $(rpc is_eligible "{\"p_uid\":\"$U2\"}")"
echo "current_policy_version = $(rpc current_policy_version '{}')"
echo "current_age_rule_version = $(rpc current_age_rule_version '{}')"

echo
echo "--- profiles fixture U1 (sin email) ---"
get "profiles?select=id,age,is_guest,profile_visible,community_policy_accepted_at,community_policy_version,access_restricted,age_rule_version&id=eq.$U1" | python -c "
import json,sys
print(json.dumps(json.load(sys.stdin), indent=1))
"
echo "--- profiles fixture U2 (sin email) ---"
get "profiles?select=id,age,is_guest,profile_visible,community_policy_accepted_at,community_policy_version,access_restricted,age_rule_version&id=eq.$U2" | python -c "
import json,sys
print(json.dumps(json.load(sys.stdin), indent=1))
"

echo
echo "--- profile_photo_versions de U1 ---"
get "profile_photo_versions?select=profile_id,status&profile_id=eq.$U1" | python -c "
import json,sys
print(json.dumps(json.load(sys.stdin)))
"
echo "--- onboarding_completions de U1 ---"
get "onboarding_completions?select=user_id&user_id=eq.$U1" | python -c "
import json,sys
print(json.dumps(json.load(sys.stdin)))
"

echo
echo "############ 4. POLICIES PREVIAS CAPTURADAS ############"
get "qa_r1_policy_backup?select=tablename,policyname,cmd,roles,permissive,qual,with_check&order=tablename,policyname" | python -c "
import json,sys
rows=json.load(sys.stdin)
print('total_backed_up=',len(rows))
for r in rows:
    print(f\"{r['tablename']}.{r['policyname']} cmd={r['cmd']} roles={r['roles']} perm={r['permissive']}\")
    if r.get('qual'): print('    qual   :', r['qual'][:160])
    if r.get('with_check'): print('    check  :', r['with_check'][:160])
"

echo
echo "############ 5. POLICIES ACTUALES (restos) ############"
echo "(PostgREST no expone pg_policies; se infiere del backup y del verificador)"
