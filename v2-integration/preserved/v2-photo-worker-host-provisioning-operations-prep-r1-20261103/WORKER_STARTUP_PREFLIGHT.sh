#!/usr/bin/env bash
# WORKER STARTUP PREFLIGHT — Chactivo Photo Worker (Production)
#
# Gate: V2_PHOTO_WORKER_HOST_PROVISIONING_AND_OPERATIONS_PREP_R1
# Estado: CANDIDATE. No se ejecutó en ningún host Linux.
#
# Comprueba, ANTES de arrancar el worker, que el proceso arrancaría contra el
# proyecto correcto y con el patch de Production aplicado. Fail-closed: cualquier
# fallo sale != 0 y systemd no inicia el worker.
#
# NO imprime valores de claves. Sólo nombres, roles y refs (públicos).
# NO hace peticiones mutantes. La comprobación de red es DNS (getent), no HTTP.
#
# Uso:
#   worker-startup-preflight.sh [--env-file RUTA] [--release RUTA]
#                               [--no-network] [--self-test]
#
# --no-network se usa desde ExecStartPre: durante un reinicio automático no se
# bloquea el arranque por un DNS transitorio. La comprobación de red se hace en
# la ejecución manual previa a la ventana.

set -euo pipefail

PRODUCTION_REF="uvggszuvxdrdbaaedqyr"
QA_REF="lbabocnkvdxjuddbaarn"
PRODUCTION_URL="https://${PRODUCTION_REF}.supabase.co"

ENV_FILE=${ENV_FILE:-/etc/chactivo/photo-worker.env}
RELEASE=${RELEASE:-/opt/chactivo/release/approved}
DO_NETWORK=1
SELF_TEST=0

die() { printf 'PREFLIGHT_FAIL: %s\n' "$*" >&2; exit 1; }
ok()  { printf 'OK: %s\n' "$*"; }

# ── JWT (sin imprimir el token) ──────────────────────────────────────────────

jwt_payload_b64() {
  local token="$1" part
  part=$(printf '%s' "$token" | cut -d. -f2)
  [ -n "$part" ] || return 1
  part=${part//-/+}
  part=${part//_/\/}
  case $(( ${#part} % 4 )) in
    2) part+="==" ;;
    3) part+="=" ;;
  esac
  printf '%s' "$part" | base64 -d 2>/dev/null
}

jwt_field() {
  local token="$1" field="$2"
  jwt_payload_b64 "$token" \
    | grep -oE "\"${field}\"[[:space:]]*:[[:space:]]*\"[^\"]*\"" \
    | head -n1 \
    | sed -E 's/.*:[[:space:]]*"([^"]*)"/\1/' \
    || true
}

# ── Env file ─────────────────────────────────────────────────────────────────

# Sólo se cargan los nombres del contrato vigente. Cualquier otro se ignora.
load_env_file() {
  local file="$1" line key val
  [ -r "$file" ] || die "env file no legible: $file"
  while IFS= read -r line || [ -n "$line" ]; do
    line=${line%$'\r'}
    case "$line" in ''|'#'*) continue ;; esac
    case "$line" in *=*) ;; *) continue ;; esac
    key=${line%%=*}
    val=${line#*=}
    key=$(printf '%s' "$key" | tr -d '[:space:]')
    case "$key" in
      VITE_SUPABASE_URL|SUPABASE_URL|VITE_SUPABASE_ANON_KEY|SUPABASE_ANON_KEY|SUPABASE_SERVICE_ROLE_KEY|RUNTIME_TARGET|QA_ALLOWED_REF)
        val=${val%\"}; val=${val#\"}
        val=${val%\'}; val=${val#\'}
        export "$key=$val"
        ;;
    esac
  done < "$file"
}

check_env_permissions() {
  local file="$1" mode owner group
  mode=$(stat -c '%a' "$file" 2>/dev/null || true)
  case "$mode" in
    600|640) ok "permisos env = $mode" ;;
    *) die "permisos de $file = ${mode:-desconocidos}; se exige 600 o 640" ;;
  esac
  owner=$(stat -c '%U' "$file" 2>/dev/null || true)
  group=$(stat -c '%G' "$file" 2>/dev/null || true)
  [ "$owner" = "root" ] || die "el env file debe pertenecer a root (actual: ${owner:-desconocido})"
  [ "$group" = "chactivo-photo" ] || die "el env file debe tener grupo chactivo-photo (actual: ${group:-desconocido})"
  ok "propietario env = root:chactivo-photo"
}

# ── Validaciones puras (probadas por --self-test) ────────────────────────────

check_url() {
  [ "$1" = "$PRODUCTION_URL" ] || die "URL distinta de la de Production"
}

check_service_key() {
  local key="$1" role ref
  [ -n "$key" ] || die "falta SUPABASE_SERVICE_ROLE_KEY"
  role=$(jwt_field "$key" role)
  ref=$(jwt_field "$key" ref)
  [ "$role" = "service_role" ] || die "la clave de servicio no declara role=service_role"
  [ "$ref" = "$PRODUCTION_REF" ] || die "la clave de servicio no pertenece a ${PRODUCTION_REF}"
  [ "$ref" != "$QA_REF" ] || die "la clave de servicio apunta al proyecto QA"
  ok "service role=service_role ref=${PRODUCTION_REF} (valor no impreso)"
}

check_anon_key() {
  local key="$1" role ref
  [ -n "$key" ] || die "falta VITE_SUPABASE_ANON_KEY"
  role=$(jwt_field "$key" role)
  ref=$(jwt_field "$key" ref)
  [ "$role" = "anon" ] || die "la clave anon no declara role=anon"
  [ "$ref" = "$PRODUCTION_REF" ] || die "la clave anon no pertenece a ${PRODUCTION_REF}"
  ok "anon role=anon ref=${PRODUCTION_REF}"
}

check_runtime_target() {
  case "${RUNTIME_TARGET:-}" in
    ''|production) ok "RUNTIME_TARGET=${RUNTIME_TARGET:-<ausente>} (Production)" ;;
    *) die "RUNTIME_TARGET=${RUNTIME_TARGET} no permitido en Production" ;;
  esac
  if [ -n "${QA_ALLOWED_REF:-}" ]; then
    die "QA_ALLOWED_REF debe estar ausente en Production"
  fi
  ok "QA_ALLOWED_REF ausente"
}

check_patch_applied() {
  local worker="$1"
  [ -f "$worker" ] || die "falta $worker"
  if grep -q 'payload.ref !== QA_ALLOWED_REF' "$worker"; then
    die "WORKER_PRODUCTION_PATCH_NOT_APPLIED (guard QA presente)"
  fi
  grep -q 'payload.ref !== resolution.projectRef' "$worker" \
    || die "WORKER_PRODUCTION_PATCH_NOT_APPLIED (falta el guard de Production)"
  grep -q 'target: resolution.target' "$worker" \
    || die "WORKER_PRODUCTION_PATCH_NOT_APPLIED (worker.ready sin target)"
  ok "patch de Production aplicado (guard por ref resuelto + target)"
}

# ── Self-test ────────────────────────────────────────────────────────────────

make_jwt() {
  local role="$1" ref="$2" payload
  payload=$(printf '{"role":"%s","ref":"%s"}' "$role" "$ref" \
    | base64 | tr -d '=\n' | tr '+/' '-_')
  printf 'eyJhbGciOiJub25lIn0.%s.c2VsZi10ZXN0' "$payload"
}

self_test() {
  local prod_anon prod_service qa_service mismatch
  prod_anon=$(make_jwt anon "$PRODUCTION_REF")
  prod_service=$(make_jwt service_role "$PRODUCTION_REF")
  qa_service=$(make_jwt service_role "$QA_REF")
  mismatch=$(make_jwt service_role "aaaaaaaaaaaaaaaaaaaa")

  [ "$(jwt_field "$prod_anon" role)" = "anon" ] || die "self-test: role anon"
  [ "$(jwt_field "$prod_service" ref)" = "$PRODUCTION_REF" ] || die "self-test: ref service"
  ok "self-test: jwt_field"

  check_url "$PRODUCTION_URL"
  if ( check_url "https://${QA_REF}.supabase.co" ) >/dev/null 2>&1; then
    die "self-test: URL de QA aceptada"
  fi
  ok "self-test: check_url rechaza QA"

  check_anon_key "$prod_anon"
  check_service_key "$prod_service"
  if ( check_service_key "$qa_service" ) >/dev/null 2>&1; then
    die "self-test: clave QA aceptada"
  fi
  if ( check_service_key "$mismatch" ) >/dev/null 2>&1; then
    die "self-test: ref desconocido aceptado"
  fi
  ok "self-test: claves QA/desconocidas rechazadas"

  RUNTIME_TARGET="production"; unset QA_ALLOWED_REF || true
  check_runtime_target
  RUNTIME_TARGET="qa"
  if ( check_runtime_target ) >/dev/null 2>&1; then
    die "self-test: RUNTIME_TARGET=qa aceptado"
  fi
  RUNTIME_TARGET=""
  QA_ALLOWED_REF="$QA_REF"
  if ( check_runtime_target ) >/dev/null 2>&1; then
    die "self-test: QA_ALLOWED_REF aceptado"
  fi
  unset QA_ALLOWED_REF || true
  ok "self-test: target y QA gate"

  printf 'WORKER_STARTUP_PREFLIGHT_SELFTEST=PASS\n'
}

# ── Argumentos ───────────────────────────────────────────────────────────────

while [ $# -gt 0 ]; do
  case "$1" in
    --env-file) ENV_FILE=${2:?falta ruta}; shift 2 ;;
    --release)  RELEASE=${2:?falta ruta}; shift 2 ;;
    --no-network) DO_NETWORK=0; shift ;;
    --self-test) SELF_TEST=1; shift ;;
    *) die "argumento desconocido: $1" ;;
  esac
done

if [ "$SELF_TEST" = "1" ]; then
  self_test
  exit 0
fi

# ── Preflight real ───────────────────────────────────────────────────────────

[ "$(uname -s)" = "Linux" ] || die "el worker de Production corre en Linux"
case "$(uname -m)" in
  x86_64|amd64|aarch64|arm64) ok "arch=$(uname -m)" ;;
  *) die "arquitectura $(uname -m) no soportada (x86_64/aarch64)" ;;
esac

check_env_permissions "$ENV_FILE"
load_env_file "$ENV_FILE"

URL="${VITE_SUPABASE_URL:-${SUPABASE_URL:-}}"
ANON="${VITE_SUPABASE_ANON_KEY:-${SUPABASE_ANON_KEY:-}}"
SR="${SUPABASE_SERVICE_ROLE_KEY:-}"

[ -n "$URL" ] || die "falta VITE_SUPABASE_URL (o SUPABASE_URL)"
check_url "$URL"
ok "url = Production"

check_runtime_target
check_anon_key "$ANON"
check_service_key "$SR"

WORKER_DIR="$RELEASE/tools/photo-worker"
for f in \
  "tools/photo-worker/worker.ts" \
  "src/shared/runtime-environment.ts" \
  "src/server/photo/derivative/processor.ts" \
  "src/server/photo/derivative/engine.ts" \
  "src/server/photo/derivative/supabase-io.ts" \
  "src/server/photo/derivative/maintenance.ts" \
  "src/server/photo/derivative/orphan-scan.ts" \
  "src/server/photo/derivative/contract.ts"
do
  [ -r "$RELEASE/$f" ] || die "release incompleto: falta $f"
done
ok "release contiene worker + dominio de foto"

check_patch_applied "$WORKER_DIR/worker.ts"

[ -d "$WORKER_DIR/node_modules/sharp" ] || die "falta node_modules/sharp en el release"
[ -r "$WORKER_DIR/node_modules/sharp" ] || die "node_modules/sharp no legible"
ok "sharp presente en el release"

BUN=/usr/local/bin/bun
[ -x "$BUN" ] || die "falta /usr/local/bin/bun"
BUN_VERSION=$("$BUN" --version)
case "$BUN_VERSION" in
  1.3.*) ok "bun $BUN_VERSION" ;;
  *) die "bun $BUN_VERSION; el runtime certificado es 1.3.x" ;;
esac

SHARP_VERSION=$(cd "$WORKER_DIR" && "$BUN" -e \
  'import sharp from "sharp"; if (!sharp?.versions?.sharp) process.exit(1); console.log(sharp.versions.sharp)' \
  2>/dev/null) || die "sharp no carga en el release (binario nativo incorrecto)"
ok "sharp $SHARP_VERSION carga"

if [ "$DO_NETWORK" = "1" ]; then
  getent hosts "${PRODUCTION_REF}.supabase.co" >/dev/null 2>&1 \
    || die "DNS no resuelve ${PRODUCTION_REF}.supabase.co"
  ok "DNS resuelve ${PRODUCTION_REF}.supabase.co"
else
  ok "red: comprobación DNS omitida (--no-network)"
fi

printf 'WORKER_STARTUP_PREFLIGHT=PASS\n'
printf 'PROJECT_REF=%s\n' "$PRODUCTION_REF"
printf 'WORKER_PATCH=APPLIED\n'
