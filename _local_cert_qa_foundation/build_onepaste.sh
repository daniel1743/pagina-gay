#!/usr/bin/env bash
# Build the owner one-paste SQL from the five certified files.
# The certified files are embedded VERBATIM; the only additions are stage
# markers, stage snapshots and the final results table.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PKG="$ROOT/v2-integration/preserved/qa-chat-opin-migration-foundation-r1-20261031"
PARTS="$ROOT/_local_cert_qa_foundation/onepaste_parts"
OUT="$PKG/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_OWNER_ONEPASTE.sql"

APPLY="$PKG/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_APPLY.sql"
VERIFIER="$PKG/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_VERIFIER_READ_ONLY.sql"
FIXTURES="$PKG/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_FIXTURES.sql"
PROOFS="$PKG/QA_CHAT_OPIN_MIGRATION_FOUNDATION_R1_PROOFS.sql"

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
  cat "$PARTS/09_before_apply.sql"
  embed "$APPLY"    "APPLY"
  cat "$PARTS/10_after_apply.sql"
  embed "$VERIFIER" "VERIFIER_PRE"
  cat "$PARTS/11_after_verifier.sql"
  embed "$FIXTURES" "FIXTURES"
  cat "$PARTS/12_after_fixtures.sql"
  embed "$PROOFS"   "PROOFS"
  cat "$PARTS/13_after_proofs.sql"
  embed "$VERIFIER" "VERIFIER_FINAL"
  cat "$PARTS/14a_after_verifier_final.sql"
  cat "$PARTS/14b_post_cleanup_and_summary.sql"
} > "$OUT"

echo "built: $OUT"
echo "bytes: $(wc -c < "$OUT")"
echo "lines: $(wc -l < "$OUT")"

# ---- self-check: re-extract each block and compare to the source file ----
check() {
  local label="$1" src="$2"
  local tmp
  tmp="$(mktemp)"
  awk -v lbl="$label" '
    $0 ~ "^-- <<<BEGIN_EMBED label=\"" lbl "\"" { on=1; next }
    $0 ~ "^-- <<<END_EMBED label=\"" lbl "\""   { on=0 }
    on { print }
  ' "$OUT" > "$tmp"
  if cmp -s "$tmp" "$src"; then
    echo "embed OK   $label -> $(basename "$src") $(sha256sum "$src" | cut -d' ' -f1)"
  else
    echo "embed DIFF $label -> $(basename "$src")"
    exit 1
  fi
  rm -f "$tmp"
}

check APPLY          "$APPLY"
check VERIFIER_PRE   "$VERIFIER"
check FIXTURES       "$FIXTURES"
check PROOFS         "$PROOFS"
check VERIFIER_FINAL "$VERIFIER"
