#!/usr/bin/env bash
# R2 read-only runner. Refuses to run unless the SQL itself opens with an
# explicit READ ONLY transaction (proven in the output by the in-file guard).
# Usage: run_readonly.sh <sql-file> <output-file>
set -euo pipefail
SQL="${1:?sql file required}"
OUT="${2:?output file required}"
CRED="${LOCALAPPDATA}/Temp/a52_prod_db_url.txt"
[ -f "$CRED" ] || { echo "BLOCKED_CREDENTIAL_NOT_VISIBLE" >&2; exit 3; }
grep -Eqi '^[[:space:]]*begin[[:space:]]+read[[:space:]]+only[[:space:]]*;' "$SQL" \
  || { echo "ABORT_SQL_MISSING_EXPLICIT_READ_ONLY_TRANSACTION" >&2; exit 5; }
URL="$(cat "$CRED")"
case "$URL" in
  *uvggszuvxdrdbaaedqyr*) ;;
  *) echo "ABORT_PROJECT_IDENTITY" >&2; exit 4;;
esac
export PGOPTIONS='-c default_transaction_read_only=on -c statement_timeout=120000'
psql "$URL" -X -q -v ON_ERROR_STOP=1 -f "$SQL" > "$OUT" 2> "${OUT%.*}.err.log"
echo "capture_ok file=$OUT bytes=$(wc -c < "$OUT")"
