#!/usr/bin/env bash
# PRECHECK previo a la ventana. No escribe nada.
set -euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
PKG=$(cd "$HERE/.." && pwd)
# shellcheck source=lib-env.sh
. "$HERE/lib-env.sh"

RELEASE=${1:?uso: precheck.sh /opt/chactivo/release/approved /etc/chactivo/photo-worker.env [/ruta/patch.diff]}
ENV_FILE=${2:?falta el env file}
PATCH=${3:-$PKG/artifacts/WORKER_PRODUCTION_PATCH.diff}

[ "$(uname -s)" = "Linux" ] || die "el host de Producción debe ser Linux"
command -v bun >/dev/null 2>&1 || die "bun no está en PATH"
BUN_VERSION=$(bun --version)
case "$BUN_VERSION" in
  1.3.*) ok "bun $BUN_VERSION" ;;
  *) die "bun $BUN_VERSION; el runtime certificado es 1.3.x" ;;
esac

[ -f "$RELEASE/tools/photo-worker/worker.ts" ] || die "falta $RELEASE/tools/photo-worker/worker.ts"
[ -f "$RELEASE/src/shared/runtime-environment.ts" ] || die "falta $RELEASE/src/shared/runtime-environment.ts"
[ -f "$RELEASE/src/server/photo/derivative/processor.ts" ] || die "falta el procesador de foto"
[ -f "$RELEASE/src/server/photo/derivative/supabase-io.ts" ] || die "falta el adaptador Supabase"
[ -f "$PATCH" ] || die "falta el patch: $PATCH"
ok "release contiene worker + dominio de foto"

if grep -q "payload.ref !== QA_ALLOWED_REF" "$RELEASE/tools/photo-worker/worker.ts"; then
  ok "patch pendiente (guard QA presente)"
elif grep -q "resolution.projectRef" "$RELEASE/tools/photo-worker/worker.ts"; then
  die "el patch ya está aplicado en el release"
else
  die "worker.ts no coincide con la base certificada del patch"
fi

if git -C "$RELEASE" rev-parse --git-dir >/dev/null 2>&1; then
  git -C "$RELEASE" apply --check "$PATCH"
  ok "git apply --check PASS"
else
  command -v patch >/dev/null 2>&1 || die "release sin .git y sin patch(1)"
  patch -p1 --dry-run -d "$RELEASE" < "$PATCH" >/dev/null
  ok "patch --dry-run PASS"
fi

bash "$HERE/env-verify.sh" "$ENV_FILE"

printf 'PRECHECK=PASS\n'
