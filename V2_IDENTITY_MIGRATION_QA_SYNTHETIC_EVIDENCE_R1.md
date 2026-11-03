# V2_IDENTITY_MIGRATION_QA_SYNTHETIC_EVIDENCE_R1

**Fecha:** 2026-10-31
**Entorno:** Supabase QA `lbabocnkvdxjuddbaarn`
**GoTrue:** v2.197.0 (medido en `/auth/v1/health`)
**Modo:** `use_real_users: false`; credenciales sintéticas; sin correos reales; sin Producción.
**Resultado global:** password sintético probado; trigger de perfil NO certificado; perfil explícito probado; lectura/participación con foto ausente probados; QA restaurado.

> No se imprimieron contraseñas, hashes, salts, tokens ni correos reales.
> Los correos de prueba usaron el dominio reservado `example.invalid`.
> El export temporal de Firebase fue sobrescrito y borrado al terminar.

---

## 1. Estado inicial de QA

| Métrica | Valor |
|---|---:|
| Tablas expuestas | 23 |
| `auth.users` | 36 |
| `profiles` | 36 |
| Usuarios con perfil 1:1 | 36 / 36 |
| `user_migration_map` | Ausente (`PGRST205`) |
| `auth_identity_links` | Ausente (`PGRST205`) |
| RPC de elegibilidad | `is_eligible`, `onboarding_get_state`, `onboarding_accept_policy_age` |
| RPC de participación | `requests_send`, `private_chat_send` |

QA tiene 36/36 usuarios con perfil, pero ningún usuario creado por Admin API durante esta prueba recibió perfil automáticamente. La correspondencia 1:1 preexistente es compatible con creación de perfil desde el cliente, no con un trigger de base de datos.

---

## 2. Prueba A — mismo password con hash Firebase sintético

### 2.1 Construcción

Se generó un hash compatible con Firebase scrypt usando parámetros sintéticos:

| Parámetro | Valor de prueba |
|---|---|
| Algoritmo | scrypt |
| `N` | `1 << 14` = 16,384 |
| `r` | 8 |
| `p` | 1 |
| `dkLen` | 32 |
| Salt | 12 bytes aleatorios |
| Salt separator | 1 byte (`0x07`) |
| Signer key | 64 bytes aleatorios |
| AES | AES-256-CTR, IV de 16 bytes en cero |
| Clave AES | derivado scrypt de 32 bytes |
| Texto plano | signer key de 64 bytes |

El formato enviado fue:

```
$fbscrypt$v=1,n=14,r=8,p=1,ss=<b64_separator>,sk=<b64_signer_key>$<b64_salt>$<b64_ciphertext>
```

La dirección correcta se confirmó contra el vector público de prueba de GoTrue: el derivado scrypt es la clave AES y el `signer_key` es el texto plano. Un primer intento con la dirección inversa falló con `invalid_credentials`; el vector corregido funcionó. No se conservó ningún hash.

### 2.2 Resultado

| Paso | Resultado |
|---|---|
| `POST /auth/v1/admin/users` con `password_hash`, `email_confirm: true` | `200`; usuario creado |
| `POST /auth/v1/token?grant_type=password` con el password original | `200`; `access_token` y `refresh_token` presentes |
| `POST /auth/v1/logout` | `204` |
| Segundo login después de logout | `200`; mismo `user.id` |
| `GET /rest/v1/profiles?id=eq.<uid>` | `200`; 0 filas |
| `DELETE /auth/v1/admin/users/<uid>` | `200` |
| Perfil después del borrado | 0 filas |

**Conclusión:** `SAME_PASSWORD_QA_PROVEN: YES`. GoTrue acepta el formato `$fbscrypt$` y verifica el password original. El problema no es el password; es el perfil y el esquema.

---

## 3. Prueba B — trigger de perfil

Se crearon usuarios sintéticos por Admin API en tres variantes:

1. Password normal + metadata mínima (`username`, `display_name`).
2. `password_hash` sintético + metadata mínima.
3. Password normal + metadata completa del cliente (`username`, `email`, `age`, `phone`, `profileRole`, `comuna`, `avatar`, `communityPolicyAccepted`, `communityPolicyAcceptedAt`, `communityPolicyVersion`).

En los tres casos:

| Paso | Resultado |
|---|---|
| Usuario Auth creado | `200` |
| Perfil por `id` | 0 filas |
| Perfil por `username` | 0 filas |
| Perfil por `email` | 0 filas |
| Conteo de perfiles antes/después | 36 / 36 |

El alta pública (`POST /auth/v1/signup`) se intentó con `example.invalid` y `example.com`; GoTrue rechazó ambos con `400 Email address ... is invalid`. No se creó usuario. No se usó un dominio real para evitar correos.

**Conclusión:** el trigger `on_auth_user_created_profile` **no está certificado en QA** para inserciones de Auth. `PROFILE_TRIGGER_CERTIFIED_QA: NO`.

### 3.1 Perfil explícito (alternativa probada)

| Paso | Resultado |
|---|---|
| `POST /rest/v1/profiles` con `id`, `username`, `email`, `display_name`, `age`, `is_guest`, `profile_visible`, `access_restricted` | `201`; 1 fila |
| Lectura por `id` | `200`; 1 fila |
| Borrado del usuario Auth | `200` |
| Perfil después del borrado | 0 filas (cascade) |

**Conclusión:** un usuario importado puede recibir un perfil válido mediante una escritura explícita del importador. Esto no certifica el trigger; cambia la dependencia: el importador debe crear/upsert el perfil.

---

## 4. Prueba C — usuario sin foto: leer sí, participar no

### 4.1 Sin edad/política

Se creó un usuario sintético + perfil sin foto. Resultados con su token:

| Acción | Resultado |
|---|---|
| `POST /rest/v1/rpc/is_eligible` | `200` → `false` |
| `POST /rest/v1/rpc/onboarding_get_state` | `200`; `stage: age_policy`; `photo.satisfied: false`; `age.satisfied: false`; `auth_confirmation.satisfied: true` |
| `GET /rest/v1/profiles` | `200`; lectura permitida |
| `POST /rest/v1/rpc/requests_send` | `400`; `P0001` `ONBOARDING_REQUIRED` |

### 4.2 Aislando la foto

Para descartar que el bloqueo fuera sólo por edad/política:

1. Se leyó `current_policy_version` → `2026-10-28`.
2. Se leyó `current_age_rule_version` → `18_PLUS_V1`.
3. Se llamó `onboarding_accept_policy_age` con atestación `true`.
4. Se repitió el estado.

Resultado:

| Acción | Resultado |
|---|---|
| `onboarding_accept_policy_age` | `200`; `stage: photo`; `canComplete: false`; `photoVersion: null` |
| `onboarding_get_state` | `200`; `age.satisfied: true`; `auth_confirmation.satisfied: true`; `policy.satisfied: true`; **`photo.satisfied: false`** |
| `is_eligible` | `200` → `false` |
| `GET /rest/v1/profiles` | `200`; lectura permitida |
| `requests_send` hacia otro perfil | `400`; `P0001` `ONBOARDING_REQUIRED` |

**Conclusión:** con edad y política ya satisfechas, la foto ausente sigue bloqueando la participación y no la lectura. `LEGACY_USER_WITHOUT_PHOTO_CAN_READ: YES`; `LEGACY_USER_WITHOUT_PHOTO_CAN_PARTICIPATE: NO`.

---

## 5. Prueba D — mapa determinista en PostgreSQL local desechable

QA no tiene `user_migration_map` ni `auth_identity_links`, y no hay canal SQL para crear DDL en QA. Se usó PostgreSQL 17.11 local, base desechable `chactivo_map_test`, con el DDL objetivo de 10 columnas y las restricciones propuestas.

Resultado: **19/19 PASS**.

| Test | Resultado |
|---|---|
| T01 primer mapping | PASS |
| T02 segundo mapping | PASS |
| T03 upsert idempotente de la misma clave | PASS (`rows=1`) |
| T04 un UUID no puede tener dos UIDs legacy | PASS (`23505 unique_violation`) |
| T05 `legacy_uid` duplicado rechazado | PASS (`23505`) |
| T06 `supabase_user_id` duplicado rechazado | PASS (`23505`) |
| T07 mapping a auth user inexistente rechazado | PASS (`23503 foreign_key_violation`) |
| T08 `supabase_user_id` NOT NULL | PASS (`23502`) |
| T09 `migration_status` inválido rechazado | PASS (`23514 check_violation`) |
| T10 `legacy_provider` normalizado a minúsculas | PASS (`23514`) |
| T11 `imported` exige `imported_at` | PASS (`23514`) |
| T12 borrar auth user cascadea mapping y perfil | PASS (`map=0 profile=0`) |
| T13 `anon` ve 0 filas con RLS y 0 políticas | PASS (`rows=0`) |
| T14 `anon` no puede escribir el mapa | PASS (`42501`) |
| T15 `service_role` bypassa RLS | PASS (`rows=2`) |
| T16 100 importaciones repetidas dejan 1 fila | PASS (`rows=1`) |
| T17 sin duplicados legacy ni Supabase | PASS |
| T18 `auth_identity_links` no cambia con el import | PASS |
| T19 todo mapping tiene perfil | PASS |

El verificador `V2_IDENTITY_MIGRATION_MAPPING_VERIFIER_R1.sql` se ejecutó contra el mismo fixture y produjo los checks de estructura, duplicados, huérfanos, grants, RLS, trigger y tablas V2. En el fixture, el check de grants de cliente aparece FAIL porque el propio test concedió privilegios a `anon` para probar que RLS los bloquea; en Producción ese check debe pasar después del patch de prerrequisitos.

---

## 6. Limpieza y estado final

| Métrica final | Valor |
|---|---:|
| `auth.users` | 36 |
| `profiles` | 36 |
| Usuarios con `app_metadata.chactivo_test` | 0 |
| `onboarding_policy_receipts` huérfanos | 0 |
| Requests de las pruebas | 0 |
| Perfiles de prueba | 0 |
| Export temporal de Firebase | Borrado (sobrescrito + unlink) |
| Archivos `auth_export*.json` en repo | 0 |

**QA_CHANGED: YES** (se crearon y borraron usuarios/perfiles/recibos sintéticos).
**QA_FINAL_STATE_RESTORED: YES** (36/36, sin residuos de prueba).

---

## 7. Límites de la evidencia

- QA no certifica Producción: el esquema QA tiene 23 tablas y columnas que Producción no tiene. El trigger ausente en QA no prueba por sí solo el estado del trigger en Producción, pero el esquema live de Producción carece de las columnas que el trigger del repo escribe; por eso el trigger queda **no certificado**, no “probado ausente”.
- La prueba de mapa es local, no QA: QA no tiene la tabla. El DDL local reproduce las restricciones propuestas; las restricciones live de Producción no fueron medidas en esta gate.
- No se usó ningún usuario real, contraseña real, hash real ni correo real.
- No se envió ningún correo.
- No se modificó Firebase ni Producción.
