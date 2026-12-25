# CATALOG EXPECTED OUTPUT

**Estado de esta captura: `PREPARED_NOT_EXECUTED`.**

`PRODUCTION_CATALOG_READONLY.sql` está preparado, pero **no se ejecutó** en
Production en este entorno: no hay canal SQL disponible. No se inventan
policies, grants, constraints ni triggers. Hasta que el owner pegue el archivo
en el SQL Editor de `uvggszuvxdrdbaaedqyr` y guarde la salida, todo el catálogo
sigue `CATALOG_UNVERIFIED`.

## 1. Baseline ya observado por PostgREST (no por catálogo)

Estos datos vienen de `v2-mvp-principal-production-preflight-r1-20261102`.
Sirven para detectar una salida imposible, no para sustituir el catálogo.

| Hecho | Valor esperado antes de M01-M04 | Fuente |
|---|---|---|
| `rooms` existe | sí | GET `service_role` 200 |
| `rooms` filas | 10 | conteo PostgREST |
| `rooms` activas | 10 | conteo PostgREST |
| `rooms.is_public` | **ausente** | error `42703` |
| fila `principal` | `id='principal'`, `is_active=true` | GET |
| `messages` existe | sí | GET 200 |
| `messages` filas | 0 | conteo |
| `messages.legacy_source` | **ausente** | columnas OpenAPI |
| `messages.historical_author` | **ausente** | columnas OpenAPI |
| `messages.username` | presente; requerida por OpenAPI | OpenAPI |
| `profiles` filas | 4 | conteo |
| `profiles.email` | **ausente** | columnas OpenAPI |
| `profiles.access_restricted` | **ausente** | columnas OpenAPI |
| `product_rules` | **ausente** | 404 / OpenAPI |
| `onboarding_policy_receipts` | **ausente** | OpenAPI |
| `profile_photo_versions` | **ausente** | OpenAPI |
| `person_card`, `is_eligible`, `app_get_rules`, `onboarding_get_state` | **ausentes** de la superficie RPC | OpenAPI |
| `anon` en `rooms`/`messages` | denegado `42501` | GET anon |
| `authenticated` | **no probado** | sin sesión |

## 2. Qué debe devolver cada sección

### `00_IDENTITY`

Una fila. Confirmar visualmente que corresponde a Production
(`uvggszuvxdrdbaaedqyr`). `jwt_ref` puede ser nulo en SQL Editor; no es un
fallo. `current_role` debe ser un rol administrativo del proyecto, no `anon`.

### `01_TABLES_RLS`

Siete filas como máximo, una por tabla existente. Las tablas ausentes no
aparecen. Para cada una:

- `rls_enabled` debe ser `true` en `rooms`, `messages`, `profiles` y
  `reports`; en las tablas de dependencia sólo si existen.
- `rls_forced` puede ser `false`; no se exige.
- `table_owner` debe ser un rol administrativo, no `authenticated`.

Si `rooms`, `messages` o `profiles` no aparecen: **STOP**. El baseline
PostgREST sería contradictorio.

### `02_COLUMNS`

Captura completa. Los puntos que bloquean o habilitan migraciones:

```text
rooms.is_public                    expected ABSENT before M01
messages.legacy_source             expected ABSENT before M02
messages.historical_author         expected ABSENT before M02
messages.username                  expected PRESENT; capture is_nullable/default
profiles.email                     expected ABSENT before M03
profiles.access_restricted         expected ABSENT before M04
profiles.age                       capture presence
profiles.community_policy_*        capture presence
profiles.age_rule_version          capture presence
```

`messages.username` es la decisión que M02 resuelve: si el catálogo muestra
`is_nullable='NO'` y `column_default` nulo, V2 necesita el trigger
`KEEP_AND_POPULATE`. Si ya es nullable o tiene default, el trigger sigue siendo
compatible y se conserva como defensa.

### `03_POLICIES`

Debe listar **todas** las policies reales de las siete tablas. No se espera
ningún texto concreto: Production no tiene `is_public` ni `is_eligible`, por lo
que las policies QA certificadas no pueden ser literalmente las vigentes.

Registrar especialmente:

- policies permisivas residuales en `rooms`/`messages`/`profiles`;
- roles que incluyan `anon`;
- `cmd` y `qual` de cada policy;
- policies de `profiles` que permitan leer/escribir `email` o
  `access_restricted`.

Cualquier policy que contradiga el contrato Principal queda
`BLOCKED_BY_CATALOG_CAPTURE`; no se corrige en este gate.

### `04_TABLE_GRANTS` y `05_EFFECTIVE_TABLE_PRIVILEGES`

Para `anon`:

```text
rooms:    SELECT=false, INSERT=false, UPDATE=false, DELETE=false
messages: SELECT=false, INSERT=false, UPDATE=false, DELETE=false
profiles: SELECT=false (o sin privilegios de tabla)
```

Para `authenticated` se espera el contrato QA, pero **no se asume**:

```text
rooms:    SELECT=true;  INSERT/UPDATE/DELETE=false
messages: SELECT=true;  INSERT=true; UPDATE/DELETE=false
profiles: sin SELECT/UPDATE de tabla; sólo columnas públicas
```

Para `service_role`: acceso administrativo; no se usa desde el cliente.

Si `authenticated` conserva `SELECT` o `UPDATE` de tabla en `profiles`, M03 y
M04 **deben abortar** hasta aplicar
`PRODUCTION_CANDIDATE_PROFILE_PRIVILEGES.sql`. Esa es la dependencia real, no
una suposición.

### `06_COLUMN_GRANTS` y `07_SENSITIVE_COLUMN_GRANTS`

Registrar los grants de columna declarados en `information_schema` para:

```text
profiles.email
profiles.access_restricted
profiles.age
profiles.community_policy_accepted_at
profiles.community_policy_version
profiles.age_rule_version
profiles.is_guest
profiles.profile_visible
messages.legacy_source
messages.historical_author
rooms.is_public
rooms.is_active
```

`information_schema.column_privileges` lista grants de columna declarados; un
grant de tabla capturado en `05_EFFECTIVE_TABLE_PRIVILEGES` también alcanza a
las columnas nuevas. Por eso M03/M04 verifican el privilegio efectivo con
`has_column_privilege` en su propio verifier, y por eso C1 debe aplicarse antes.

Criterio de seguridad para M03/M04:

```text
anon SELECT(email)                          must be false
authenticated SELECT(email)                 must be false (per profile privileges)
authenticated UPDATE(email)                 must be false
anon SELECT(access_restricted)              must be false
authenticated SELECT(access_restricted)     must be false
authenticated UPDATE(access_restricted)     must be false
```

Si cualquiera es `true`, la migración correspondiente queda bloqueada por
grants y no se aplica.

### `08_FUNCTIONS` y `09/10`

Se espera **cero filas** antes de promover el sustrato:

```text
is_eligible
person_card
app_get_rules
onboarding_get_state
```

Si alguna existe, capturar:

- `arguments` y `result_type`;
- `function_owner`;
- `security_definer` (el contrato exige `true`);
- `function_config` con `search_path` fijo;
- grants `EXECUTE` (no para `anon`).

Una función existente con firma distinta no se reemplaza a ciegas: se reconcilia
con `EXISTING_DEPENDENCY_REFERENCE.md`.

### `11_CONSTRAINTS`

Esperado como mínimo:

- `rooms_pkey` sobre `id` (text);
- `messages_pkey` sobre `id` (uuid);
- FK `messages.room_id → rooms.id`;
- FK `messages.author_id → profiles.id`;
- FK y checks de `reports` legacy.

No se espera `messages.reply_to_id` FK ni trigger de reply: el preflight sólo
confirmó la columna. M02 **no** los añade en esta unidad; pertenecen a la
verificación posterior del catálogo.

### `12_INDEXES` y `13_TRIGGERS`

Capturar sin interpretar. No se elimina ni se reemplaza ningún índice o trigger
existente. Cualquier trigger sobre `messages` o `profiles` que pueda competir
con M02/M03 se documenta antes de aplicar.

### `14_*_STATE`

Debe confirmar el baseline:

```text
rooms_total     = 10
rooms_active    = 10
principal_rows  = 1
messages_total  = 0
profiles_total  = 4
```

`rooms_public` no se consulta aquí porque la columna no existe antes de M01.
La presencia de `is_public` se lee en `02_COLUMNS`; su valor se verifica en
`M01_VERIFIER.sql` después de aplicar M01.

### `15_DEPENDENCY_TABLES`

Debe mostrar:

```text
product_rules                 table_exists=false
onboarding_policy_receipts    table_exists=false
profile_photo_versions        table_exists=false
reports                       table_exists=true
```

Si alguna dependencia aparece `true`, el ledger está desactualizado: **STOP** y
reconciliar antes de preparar la promoción.

## 3. Reglas de interpretación

1. El catálogo manda sobre cualquier inferencia PostgREST.
2. Si una tabla/columna esperada aparece distinta, no se "corrige" en caliente:
   se actualiza el diff y se detiene la unidad afectada.
3. Si el SQL Editor devuelve error en una sección, guardar el error y las
   secciones anteriores; no reintentar con variantes destructivas.
4. No se ejecuta ningún `INSERT`, `UPDATE`, `DELETE`, `ALTER`, `CREATE`,
   `DROP`, `TRUNCATE`, `GRANT`, `REVOKE`, `DO` ni `CALL` en esta captura.
5. La salida se guarda como evidencia junto a este paquete; no se publica ni se
   envía a Production.

## 4. Plantilla de resultado

El owner puede pegar la salida completa o resumirla así:

```text
CAPTURED_AT =
PROJECT_REF =
ROOMS_TOTAL =
ROOMS_ACTIVE =
PRINCIPAL_ROWS =
MESSAGES_TOTAL =
PROFILES_TOTAL =

ROOMS_IS_PUBLIC_PRESENT =
MESSAGES_LEGACY_SOURCE_PRESENT =
MESSAGES_HISTORICAL_AUTHOR_PRESENT =
MESSAGES_USERNAME_NULLABLE =
MESSAGES_USERNAME_DEFAULT =
PROFILES_EMAIL_PRESENT =
PROFILES_ACCESS_RESTRICTED_PRESENT =

ANON_SELECT_ROOMS =
ANON_SELECT_MESSAGES =
AUTH_SELECT_ROOMS =
AUTH_INSERT_MESSAGES =
AUTH_UPDATE_PROFILES_TABLE =
AUTH_SELECT_PROFILES_EMAIL =
AUTH_UPDATE_PROFILES_EMAIL =
AUTH_SELECT_PROFILES_ACCESS_RESTRICTED =
AUTH_UPDATE_PROFILES_ACCESS_RESTRICTED =

FUNCTIONS_PRESENT =
FUNCTIONS_SECURITY_DEFINER =
FUNCTIONS_ANON_EXECUTE =

POLICIES_ROOMS =
POLICIES_MESSAGES =
POLICIES_PROFILES =
POLICIES_RESIDUAL_PERMISSIVE =

CATALOG_CAPTURE =
CATALOG_CONFLICTS =
NEXT_ACTION =
```

Sin esta salida, `POLICIES_CAPTURED=NO`, `GRANTS_CAPTURED=NO` y
`RLS_MIGRATIONS_STATUS=BLOCKED_BY_CATALOG_CAPTURE`.
