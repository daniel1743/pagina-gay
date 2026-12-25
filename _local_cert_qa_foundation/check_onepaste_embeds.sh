#!/usr/bin/env bash
# Verify that every embedded block in the owner one-paste is byte-identical
# to its certified source file, and write the audit file.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PKG="$ROOT/v2-integration/preserved/qa-chat-opin-migration-foundation-r1-20261031"
ONEP="$PKG/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_OWNER_ONEPASTE.sql"
OUT="$PKG/ONEPASTE_EMBEDDED_SHA256.txt"

extract() {
  awk -v lbl="$1" '
    $0 ~ "^-- <<<BEGIN_EMBED label=\"" lbl "\"" { on=1; next }
    $0 ~ "^-- <<<END_EMBED label=\"" lbl "\""   { on=0 }
    on { print }
  ' "$ONEP"
}

row() {
  local label="$1" src="$2"
  local tmp expected actual status
  tmp="$(mktemp)"
  extract "$label" > "$tmp"
  expected="$(sha256sum "$PKG/$src" | cut -d' ' -f1)"
  actual="$(sha256sum "$tmp" | cut -d' ' -f1)"
  if [ "$expected" = "$actual" ]; then status="MATCH"; else status="MISMATCH"; fi
  printf '%-15s %-58s %s  %s\n' "$label" "$src" "$actual" "$status"
  rm -f "$tmp"
  [ "$status" = "MATCH" ] || exit 1
}

{
  echo "# ONEPASTE embedded-block audit"
  echo "# file : $(basename "$ONEP")"
  echo "# sha  : $(sha256sum "$ONEP" | cut -d' ' -f1)"
  echo "# regen: bash _local_cert_qa_foundation/build_onepaste.sh"
  echo "#"
  echo "# BLOCK           SOURCE FILE                                                EXTRACTED SHA-256                                                  RESULT"
  row APPLY          QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql
  row VERIFIER_PRE   QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_VERIFIER_READ_ONLY.sql
  row FIXTURES       QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_FIXTURES.sql
  row PROOFS         QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_PROOFS.sql
  row VERIFIER_FINAL QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_VERIFIER_READ_ONLY.sql
} > "$OUT"

cat "$OUT"
