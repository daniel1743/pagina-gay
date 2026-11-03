#!/usr/bin/env bash
# Local certification of the QA REPAIR one-paste.
#
# Rebuilds the residual QA state (foundation applied + old-style fixtures with
# no onboarding receipts), then runs the repair one-paste exactly as the owner
# would paste it, then runs it a second time on the now-clean database to prove
# the fail-closed guard.
#
# Local cluster only: 127.0.0.1:55440. No remote host is contacted.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PKG="$ROOT/v2-integration/preserved/qa-chat-opin-migration-foundation-r1-20261031"
LOCAL="$ROOT/_local_cert_qa_foundation"
export PATH="/c/Users/Lenovo/PostgreSQL/17/bin:$PATH"

DB="${DB:-qa_repair}"
PGHOST=127.0.0.1
PGPORT=55440
PGUSER=postgres
PSQL=(psql -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" -d "$DB" -v ON_ERROR_STOP=1)

run() { # run <logfile> <sqlfile>
  local log="$1" sql="$2"
  echo "== $(basename "$sql") -> $log" >&2
  "${PSQL[@]}" -f "$sql" > "$log" 2>&1
  echo "   exit=$?" >&2
}

case "${1:-}" in
  --rebuild)
    dropdb -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" --if-exists "$DB" || exit 1
    createdb -h "$PGHOST" -p "$PGPORT" -U "$PGUSER" "$DB" || exit 1
    run "$LOCAL/repair_00_bootstrap.log" "$LOCAL/00_bootstrap.sql"
    run "$LOCAL/repair_01_base.log"      "$LOCAL/01_qa_base.sql"
    run "$LOCAL/repair_02_apply.log"     "$PKG/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql"
    run "$LOCAL/repair_03_fixtures_new.log" "$PKG/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_FIXTURES.sql"
    run "$LOCAL/repair_04_residual.log"  "$LOCAL/repair_residual_state.sql"
    ;;
  --run1)
    run "$LOCAL/repair_05_onepaste_run1.log" \
        "$PKG/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql"
    ;;
  --run2)
    run "$LOCAL/repair_06_onepaste_run2.log" \
        "$PKG/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql"
    ;;
  *)
    echo "usage: $0 --rebuild | --run1 | --run2" >&2
    exit 2
    ;;
esac
