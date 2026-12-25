# V2_CHAT_OPIN_LEGACY_CONTENT_MIGRATION_RUNNER_R2

## Implementación

Runner local en:

`C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\scripts\v2-chat-opin-migration-runner.mjs`

Modos disponibles:

- `--validate`
- `--dry-run`
- `--plan`
- `--execute` (sólo receipt local, con guardas explícitas)
- `--self-test`

El archivo no importa Firebase, Supabase, HTTP, SQL ni ningún cliente remoto.

## Evidencia local

```text
node --check scripts/v2-chat-opin-migration-runner.mjs = PASS
node scripts/v2-chat-opin-migration-runner.mjs --self-test = PASS
synthetic tests = T01-T14 (14/14)
npm run security:scan-secrets = PASS
```

## R2 cubierto

- Autores mapeados: `MAPPED_REGISTERED`, `author_id` real y perfil disponible.
- Autores anónimos/no mapeados: importables, `author_id: null`, `LEGACY_UNOWNED`, sin creación de cuenta/perfil.
- Snapshot histórico mínimo: nombre legacy, variante de avatar, blur, estado de identidad y disponibilidad de perfil.
- Variantes de silueta deterministas `1..50`; no se inventan URLs.
- Sala permitida exclusivamente: `principal`; sala ausente/incorrecta se pone en cuarentena.
- Respuestas históricas: `legacy_reply_to_id`, resolución o referencia no resuelta sin descartar el mensaje base.
- Media: referencia y tipo preservados; `MEDIA_PENDING_OR_UNAVAILABLE` cuando no hay upload local.
- Posts y comentarios OPIN; comentarios huérfanos en cuarentena.
- PII embebido en texto: teléfonos chilenos y correos; el reporte registra sólo tipo, path y conteo.
- Idempotencia con claves `chat:messages:*`, `opin:posts:*`, `opin:comments:*`.
- Remapeo tardío: `update_linkage` sin duplicar contenido.

## Output requerido

```text
RUNNER_R2_READY = YES
REAL_V1_CONTENT_ONLY = PASS
UNMAPPED_AUTHOR_IS_IMPORTABLE = PASS
LEGACY_UNOWNED_ACCOUNT_CREATED = 0
FAKE_PROFILES_CREATED = 0
MAPPED_REGISTERED_PROFILE_LINK_SUPPORTED = YES
LEGACY_DISPLAY_NAME_PRESERVED = YES
LEGACY_AVATAR_VARIANTS_SUPPORTED = YES
LEGACY_AVATAR_VARIANT_COUNT = 50
LEGACY_AVATAR_DETERMINISTIC = PASS
LEGACY_BLUR_FLAG_SUPPORTED = YES
LEGACY_PROFILE_AVAILABLE = NO
LEGACY_PROFILE_NAVIGATION_CONTRACT_READY = YES
PRINCIPAL_ONLY_ENFORCED = PASS
HISTORICAL_CHAT_REPLY_SUPPORTED = YES
MEDIA_REFERENCE_ACCOUNTED = YES
OPIN_POSTS_SUPPORTED = YES
OPIN_COMMENTS_SUPPORTED = YES
EMBEDDED_PHONE_PII_DETECTION = PASS
EMBEDDED_EMAIL_PII_DETECTION = PASS
IDEMPOTENCY_TEST = PASS
LATE_AUTHOR_MAPPING_RELINK_WITHOUT_DUPLICATE = PASS
REMOTE_EXECUTION = NO
FIREBASE_CHANGED = NO
SUPABASE_CHANGED = NO
QA_CHANGED = NO
PRODUCTION_CHANGED = NO
FRONTEND_CHANGED = NO
DEPLOY = NO
```

`--execute` requiere `--allow-local-execute --environment LOCAL|QA --owner-authorized` y sólo escribe artefactos locales. No existe ruta de mutación remota.

## VEREDICTO

`V2_CHAT_OPIN_LEGACY_CONTENT_MIGRATION_RUNNER_R2_READY`

