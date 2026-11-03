#!/usr/bin/env bash
# Build the QA REPAIR one-paste from the already-certified files.
#
# Embeds VERBATIM (byte-identical, sha in the marker):
#   QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_FIXTURES.sql   -> label FIXTURES
#   QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_PROOFS.sql     -> label PROOFS
#   QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_VERIFIER_READ_ONLY.sql -> label VERIFIER_FINAL
# NOT embedded: APPLY (foundation already applied), VERIFIER_PRE (nothing to
# describe before the fixtures; no schema change in this path).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PKG="$ROOT/v2-integration/preserved/qa-chat-opin-migration-foundation-r1-20261031"
PARTS="$ROOT/_local_cert_qa_foundation/onepaste_parts/repair"
OUT="$PKG/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_REPAIR_ONEPASTE.sql"
AUDIT="$PKG/REPAIR_ONEPASTE_EMBEDDED_SHA256.txt"

FIXTURES="$PKG/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_FIXTURES.sql"
PROOFS="$PKG/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_PROOFS.sql"
VERIFIER="$PKG/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_VERIFIER_READ_ONLY.sql"

for f in "$FIXTURES" "$PROOFS" "$VERIFIER"; do
  [ -f "$f" ] || { echo "MISSING SOURCE: $f" >&2; exit 1; }
done

embed() {
  local file="$1" label="$2"
  local base sha
  base="$(basename "$file")"
  sha="$(sha256sum "$file" | cut -d' ' -f1)"
  printf -- '-- <<<BEGIN_EMBED label="%s" file="%s" sha256="%s">>>\n' "$label" "$base" "$sha"
  cat "$file"
  if [ -n "$(tail -c 1 "$file")" ]; then printf '\n'; fi
  printf -- '-- <<<END_EMBED label="%s">>>\n\n' "$label"
}

{
  cat "$PARTS/00_header.sql"
  embed "$FIXTURES" "FIXTURES"
  cat "$PARTS/01_after_fixtures.sql"
  embed "$PROOFS"   "PROOFS"
  cat "$PARTS/02_after_proofs.sql"
  embed "$VERIFIER" "VERIFIER_FINAL"
  cat "$PARTS/03_after_verifier_final_and_cleanup.sql"
  cat "$PARTS/04_post_cleanup_and_summary.sql"
} > "$OUT"

echo "built: $OUT"
echo "bytes: $(wc -c < "$OUT")"
echo "lines: $(wc -l < "$OUT")"

# ---- self-check: re-extract each block and compare to the source file ----
extract() {
  awk -v lbl="$1" '
    $0 ~ "^-- <<<BEGIN_EMBED label=\"" lbl "\"" { on=1; next }
    $0 ~ "^-- <<<END_EMBED label=\"" lbl "\""   { on=0 }
    on { print }
  ' "$OUT"
}

check() {
  local label="$1" src="$2"
  local tmp expected actual status
  tmp="$(mktemp)"
  extract "$label" > "$tmp"
  expected="$(sha256sum "$src" | cut -d' ' -f1)"
  actual="$(sha256sum "$tmp" | cut -d' ' -f1)"
  if cmp -s "$tmp" "$src"; then status="MATCH"; else status="MISMATCH"; fi
  printf '%-15s %-58s %s  %s\n' "$label" "$(basename "$src")" "$actual" "$status"
  rm -f "$tmp"
  [ "$status" = "MATCH" ] || exit 1
}

{
  echo "# REPAIR ONEPASTE embedded-block audit"
  echo "# file : $(basename "$OUT")"
  echo "# sha  : $(sha256sum "$OUT" | cut -d' ' -f1)"
  echo "# regen: bash _local_cert_qa_foundation/build_repair_onepaste.sh"
  echo "#"
  echo "# NOT EMBEDDED: APPLY, VERIFIER_PRE"
  echo "#"
  echo "# BLOCK           SOURCE FILE                                                EXTRACTED SHA-256                                                  RESULT"
  check FIXTURES     "$FIXTURES"
  check PROOFS       "$PROOFS"
  check VERIFIER_FINAL "$VERIFIER"
} > "$AUDIT"

cat "$AUDIT"

# ---- structural guards: the repair must NOT carry APPLY or VERIFIER_PRE ----
if grep -q 'BEGIN_EMBED label="APPLY"' "$OUT"; then
  echo "GUARD FAIL: REPAIR contains APPLY" >&2; exit 1
fi
if grep -q 'BEGIN_EMBED label="VERIFIER_PRE"' "$OUT"; then
  echo "GUARD FAIL: REPAIR contains VERIFIER_PRE" >&2; exit 1
fi
echo "guard OK   no APPLY / no VERIFIER_PRE"
