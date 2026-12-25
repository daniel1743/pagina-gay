#!/usr/bin/env bash
# Rollback operativo. NO borra datos de usuarios.
set -euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
PKG=$(cd "$HERE/.." && pwd)
# shellcheck source=lib-env.sh
. "$HERE/lib-env.sh"

RELEASE=${1:-/opt/chactivo/release/approved}
PATCH=${2:-$PKG/artifacts/WORKER_PRODUCTION_PATCH.diff}
UNIT=${UNIT:-chactivo-photo-worker.service}

[ "${ROLLBACK_CONFIRM:-}" = "YES" ] || die "exporta ROLLBACK_CONFIRM=YES"
[ -d "$RELEASE" ] || die "release inválido: $RELEASE"

printf '1/3 deteniendo worker\n'
systemctl stop "$UNIT" || true
systemctl disable "$UNIT" || true
printf 'WORKER_STATE=%s\n' "$(systemctl is-active "$UNIT" || true)"

if [ "${REVERT_PATCH:-NO}" = "YES" ]; then
  [ -f "$PATCH" ] || die "falta el patch para revertir"
  if git -C "$RELEASE" rev-parse --git-dir >/dev/null 2>&1; then
    git -C "$RELEASE" apply --reverse --check "$PATCH"
    git -C "$RELEASE" apply --reverse "$PATCH"
  else
    patch -R -p1 --dry-run -d "$RELEASE" < "$PATCH" >/dev/null
    patch -R -p1 --no-backup-if-mismatch -d "$RELEASE" < "$PATCH" >/dev/null
  fi
  printf 'PATCH_REVERTED=YES\n'
else
  printf 'PATCH_REVERTED=NO (el código permanece parcheado)\n'
fi

cat <<'TXT'
2/3 datos: NO se borran buckets, profile_photo_versions ni photo_reveal_events.
3/3 aplicación: revertir el bundle SSR y devolver photo.* a NOT_IMPLEMENTED_YET.

Las versiones en processing quedan no-listas (fail-closed). No ejecutar
ROLLBACK.sql con usuarios reales: es teardown de esquema pre-lanzamiento.
TXT

printf 'ROLLBACK_OPERATIVO=DONE\n'
