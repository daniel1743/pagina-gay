# shellcheck shell=bash
# Utilidades compartidas. No imprime valores de claves.

PRODUCTION_REF="uvggszuvxdrdbaaedqyr"
PRODUCTION_URL="https://${PRODUCTION_REF}.supabase.co"

die() { printf 'FAIL: %s\n' "$*" >&2; exit 1; }
ok()  { printf 'OK: %s\n' "$*"; }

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

check_env_permissions() {
  local file="$1" mode
  mode=$(stat -c '%a' "$file" 2>/dev/null || true)
  case "$mode" in
    600|640) ok "permisos env = $mode" ;;
    *) die "permisos de $file = ${mode:-desconocidos}; se exige 600 o 640" ;;
  esac
}

require_production_url() {
  local url="$1"
  [ "$url" = "$PRODUCTION_URL" ] || die "URL distinta de $PRODUCTION_URL"
}

service_key_ref() {
  local key="$1" role ref
  role=$(jwt_field "$key" role)
  ref=$(jwt_field "$key" ref)
  [ "$role" = "service_role" ] || die "la clave de servicio no declara role=service_role"
  [ "$ref" = "$PRODUCTION_REF" ] || die "la clave de servicio no pertenece a $PRODUCTION_REF"
  printf '%s\n' "$ref"
}

anon_key_ref() {
  local key="$1" role ref
  role=$(jwt_field "$key" role)
  ref=$(jwt_field "$key" ref)
  [ "$role" = "anon" ] || die "la clave anon no declara role=anon"
  [ "$ref" = "$PRODUCTION_REF" ] || die "la clave anon no pertenece a $PRODUCTION_REF"
  printf '%s\n' "$ref"
}
