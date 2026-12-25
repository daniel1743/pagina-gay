#!/usr/bin/env bash
# Aplica el patch del worker SÓLO en la ventana autorizada.
set -euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
PKG=$(cd "$HERE/.." && pwd)
# shellcheck source=lib-env.sh
. "$HERE/lib-env.sh"

RELEASE=${1:?uso: apply-patch.sh /opt/chactivo/release/approved [/ruta/patch.diff]}
PATCH=${2:-$PKG/artifacts/WORKER_PRODUCTION_PATCH.diff}

[ "${PATCH_APPLY_CONFIRM:-}" = "YES" ] || die "exporta PATCH_APPLY_CONFIRM=YES para aplicar el patch"
[ -f "$PATCH" ] || die "falta el patch: $PATCH"
[ -f "$RELEASE/tools/photo-worker/worker.ts" ] || die "release inválido: $RELEASE"

BEFORE=$(sha256sum "$RELEASE/tools/photo-worker/worker.ts" | awk '{print $1}')
printf 'worker.ts antes: %s\n' "$BEFORE"

if git -C "$RELEASE" rev-parse --git-dir >/dev/null 2>&1; then
  git -C "$RELEASE" apply --check "$PATCH"
  git -C "$RELEASE" apply "$PATCH"
else
  patch -p1 --dry-run -d "$RELEASE" < "$PATCH" >/dev/null
  patch -p1 --no-backup-if-mismatch -d "$RELEASE" < "$PATCH" >/dev/null
fi

AFTER=$(sha256sum "$RELEASE/tools/photo-worker/worker.ts" | awk '{print $1}')
printf 'worker.ts después: %s\n' "$AFTER"
[ "$BEFORE" != "$AFTER" ] || die "el patch no cambió worker.ts"
if grep -q "payload.ref !== QA_ALLOWED_REF" "$RELEASE/tools/photo-worker/worker.ts"; then
  die "el guard QA sigue presente tras aplicar"
fi
grep -q "payload.ref !== resolution.projectRef" "$RELEASE/tools/photo-worker/worker.ts" \
  || die "no se encontró la validación contra el ref resuelto"

printf 'PATCH_APPLIED=YES\n'
printf 'PATCH_APPLY_CHECK=PASS\n'
