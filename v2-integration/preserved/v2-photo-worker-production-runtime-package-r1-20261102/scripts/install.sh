#!/usr/bin/env bash
# INSTALL del worker como servicio systemd. No arranca el worker.
set -euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
PKG=$(cd "$HERE/.." && pwd)
# shellcheck source=lib-env.sh
. "$HERE/lib-env.sh"

RELEASE=${1:-/opt/chactivo/release/approved}
ENV_FILE=${2:-/etc/chactivo/photo-worker.env}
UNIT_SRC="$PKG/systemd/chactivo-photo-worker.service"
UNIT_NAME="chactivo-photo-worker.service"
UNIT_DST="/etc/systemd/system/$UNIT_NAME"

[ "${INSTALL_CONFIRM:-}" = "YES" ] || die "exporta INSTALL_CONFIRM=YES"
[ "$(id -u)" = "0" ] || die "INSTALL requiere root"
[ -f "$UNIT_SRC" ] || die "falta la unidad: $UNIT_SRC"
[ -d "$RELEASE" ] || die "release inválido: $RELEASE"
[ -f "$RELEASE/tools/photo-worker/worker.ts" ] || die "falta tools/photo-worker/worker.ts"
[ -f "$ENV_FILE" ] || die "falta $ENV_FILE (crear desde env/photo-worker.env.example, sin commitear)"
check_env_permissions "$ENV_FILE"

command -v bun >/dev/null 2>&1 || die "bun no está en PATH; instalar Bun 1.3.x antes (ver RUNBOOK)"
[ -x /usr/local/bin/bun ] || die "falta /usr/local/bin/bun; la unidad no arrancará"
BUN=$(command -v bun)
[ "$BUN" = "/usr/local/bin/bun" ] || printf 'AVISO: bun del PATH es %s; la unidad usa /usr/local/bin/bun\n' "$BUN"

WORKER_DIR="$RELEASE/tools/photo-worker"
if [ ! -d "$WORKER_DIR/node_modules/sharp" ]; then
  printf 'dependencias: instalando sharp/libvips en %s\n' "$WORKER_DIR"
  ( cd "$WORKER_DIR" && bun install --frozen-lockfile )
fi
( cd "$WORKER_DIR" && bun -e "import sharp from 'sharp'; if (!sharp) process.exit(1)" ) \
  || die "sharp no carga en el release (binario nativo incorrecto)"
printf 'SHARP=RUNTIME_OK\n'

if ! getent group chactivo-photo >/dev/null 2>&1; then
  groupadd --system chactivo-photo
  printf 'GROUP_CREATED=chactivo-photo\n'
fi
if ! id -u chactivo-photo >/dev/null 2>&1; then
  useradd --system --gid chactivo-photo --home-dir /opt/chactivo \
    --shell /usr/sbin/nologin chactivo-photo
  printf 'USER_CREATED=chactivo-photo\n'
else
  printf 'USER_EXISTS=chactivo-photo\n'
fi

install -d -o root -g root -m 0755 /opt/chactivo
install -d -o root -g root -m 0755 /opt/chactivo/release
install -d -o root -g chactivo-photo -m 0750 /etc/chactivo
chgrp chactivo-photo "$ENV_FILE"
chmod 0640 "$ENV_FILE"

install -o root -g root -m 0644 "$UNIT_SRC" "$UNIT_DST"
systemctl daemon-reload
systemctl enable "$UNIT_NAME" >/dev/null

printf 'UNIT_INSTALLED=%s\n' "$UNIT_DST"
printf 'ENV_FILE=%s (0640 root:chactivo-photo)\n' "$ENV_FILE"
printf 'INSTALL=PASS (worker NO iniciado)\n'
