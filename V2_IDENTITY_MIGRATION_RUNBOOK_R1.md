# V2_IDENTITY_MIGRATION_RUNBOOK_R1

**Estado:** FUNDACIÓN / NO EJECUTADO
**Fecha:** 2026-10-31
**Alcance:** migración de cuentas Firebase Auth con email/contraseña a Supabase Auth, y ruta alternativa de re-registro.
**Regla vigente:** `production_auth_import: FORBIDDEN`. Este runbook no crea usuarios reales en Producción, no envía correos, no modifica Firebase y no despliega.

> Este documento es un procedimiento. No es evidencia de ejecución.
> La ejecución real requiere autorización separada del owner y un GO explícito.

---

## 0. Autoridad y límites

| Decisión | Valor |
|---|---|
| Firebase | Fuente de verdad histórica. No se modifica. |
| Supabase Producción | No se toca en esta gate. |
| Supabase QA | Sólo pruebas sintéticas autorizadas; estado restaurado. |
| `user_migration_map` | Única autoridad de escritura Firebase UID → Supabase UUID. |
| `auth_identity_links` | Legado de sólo lectura. No recibe filas nuevas de importación. |
| Autoría histórica OPIN | Archivo con `legacy_author_id` opaco. Sin vínculo automático a la cuenta. |
| Autoría histórica Chat | Se conserva por `sender_uid` / `username_snapshot`. Sin vínculo automático. |
| Cuentas anónimas | No se importan, no se reservan, no crean perfil. |

**Regla de oro:** ninguna contraseña, hash, salt, `signer_key`, `salt_separator` o export se imprime, se commitea, se guarda en el repo ni se envía por informe.

---

## 1. Inventario de entrada (export leído)

| Métrica | Valor |
|---|---:|
| Registros totales | 17,743 |
| Email/contraseña registrados | 1,518 |
| Anónimos | 16,225 |
| Estimación del owner para anónimos | 16,224 |
| Deshabilitados | 0 |
| Teléfono / OAuth / custom / tenant | 0 |
| `emailVerified = true` | 0 |
| `emailVerified = false` | 1,518 |
| Con `passwordHash` | 1,518 |
| Con `salt` | 1,518 |
| Longitud de `passwordHash` | 88 caracteres base64 (64 bytes) |
| Longitud de `salt` | 16 caracteres base64 (12 bytes) |
| UID de 28 caracteres (registrados) | 1,518 |
| Grupos de email normalizado duplicado | 6 |
| Cuentas dentro de esos grupos | 18 |
| Tamaños de grupo | 2, 2, 2, 2, 4, 6 |
| Duplicados por variante de mayúsculas | 0; son la misma cadena exacta |
| Dominios distintos | 68 |
| `gmail.com` | 1,307 |
| `hotmail.com` | 85 |
| Creados entre | 2025-10-09 y 2026-10-31 |
| Último acceso en 30 / 90 / 365 días | 73 / 200 / 1,502 |

El export **no** trae `version` por usuario, `providerUserInfo` útil, claims personalizados ni tenant. Todos los hashes tienen la misma forma; se asume scrypt de Firebase, pero los parámetros globales del proyecto no vienen en el export.

**Diferencia de conteo:** el owner estimó 16,224 anónimos; el export contiene 16,225. Es una diferencia de 1, no un error de migración. No se migra ninguno.

---

## 2. Autoridad del mapa

### 2.1 Decisión

`public.user_migration_map` es la única tabla que escribe el importador.

Campos live (10):

```
created_at, imported_at, last_error, legacy_provider, legacy_uid,
migration_status, source_collection, supabase_user_id, updated_at, verified_at
```

Invariantes que debe cumplir antes de importar:

1. `legacy_provider = 'firebase'`.
2. `legacy_uid` es el `localId` del export; no se normaliza a minúsculas.
3. `source_collection` identifica el lote, por ejemplo `firebase_auth_export_20261031`.
4. `supabase_user_id` referencia `auth.users(id) ON DELETE CASCADE`.
5. Clave única `(legacy_provider, legacy_uid)`.
6. Clave única `supabase_user_id`.
7. `migration_status = 'imported'` exige `imported_at` no nulo.
8. `verified_at` sólo se escribe después de login + perfil verificados.
9. RLS activo, sin políticas de cliente.
10. `anon` y `authenticated` sin privilegios de tabla.

`auth_identity_links` no se usa para importar. Sus 2 filas live existentes son `new_supabase` y no describen cuentas Firebase históricas. No se agregan filas durante la migración. Si en el futuro se necesita un enlace adicional, se decide fuera de esta gate; no se crea una segunda autoridad.

### 2.2 Estado live

| Objeto | Estado |
|---|---|
| `user_migration_map` | Existe, 10 columnas, 0 filas, 4 índices reportados; PK/UNIQUE **no medidos** en esta gate. |
| `auth_identity_links` | Existe, 6 columnas, 2 filas `new_supabase`. |
| Trigger `handle_new_user_profile` | No certificado. El repo referencia columnas que no existen en el esquema live. |
| Tablas V2 de onboarding/foto | No existen en Producción (29 tablas live; faltan `onboarding_*`, `profile_photo_versions`, `product_rules`). |

El verificador `V2_IDENTITY_MIGRATION_MAPPING_VERIFIER_R1.sql` mide el estado real antes de importar. No se asume PASS por ausencia de error.

---

## 3. Ruta A — migración transparente (BLOQUEADA, no ejecutar)

La ruta transparente conserva la contraseña original. Es técnicamente posible: GoTrue v2.197.0 acepta `$fbscrypt$` y se probó en QA con un hash sintético. No está lista para Producción por los bloqueos de §3.1.

### 3.1 Entradas obligatorias del owner

Sin estas entradas, la ruta A no comienza:

| Entrada | Estado | Uso |
|---|---|---|
| `base64_signer_key` | **NO disponible** | Construir `sk=` del hash. Es secreto. |
| `base64_salt_separator` | **NO disponible** | Construir `ss=` del hash. Es secreto. |
| `rounds` | **NO disponible** | `r=` del hash. |
| `mem_cost` | **NO disponible** | `n=` del hash (exponente; `N = 1 << mem_cost`). |
| Algoritmo confirmado en consola | **NO disponible** | Confirmar que el proyecto usa SCRYPT. |
| Política de email no verificado | **PENDIENTE** | Decidir `email_confirm` y verificación posterior. |
| Decisión sobre 6 grupos duplicados | **PENDIENTE** | Cuarentena o cuenta canónica. |
| Aprobación de esquema V2 | **PENDIENTE** | Perfil, onboarding y foto. |

Los parámetros de hash se obtienen en Firebase Console → Authentication → Users → Password hash parameters. Se guardan fuera del repo, con acceso limitado, y no se imprimen.

### 3.2 Prerrequisitos de esquema

Antes de un solo usuario real:

1. **Mapa:** aplicar el patch de prerrequisitos (documento `V2_IDENTITY_MIGRATION_PRODUCTION_PREREQUISITES_R1.sql`, no ejecutado) para agregar unique `(legacy_provider, legacy_uid)` y unique `supabase_user_id`, RLS, revocación de grants de cliente y checks de estado/tiempo.
2. **Perfil:** alinear el trigger con el esquema live o no depender de él. El importador crea el perfil explícitamente con columnas live; el trigger no es autoridad.
3. **Onboarding/foto:** Producción necesita las tablas/columnas que el gate de foto usa (`onboarding_completions`, `onboarding_policy_receipts`, `profile_photo_versions`, `product_rules`, y las columnas de perfil correspondientes). Hoy no existen. Sin ellas no se puede exigir foto ni política.
4. **OPIN/Chat:** no se enlazan autores históricos. No se agregan columnas `legacy_author_id` en esta gate; es un trabajo de archivo separado.
5. **QA:** el esquema QA tiene 23 tablas y no tiene `user_migration_map` ni `auth_identity_links`. Por eso la prueba de unicidad se hizo en un PostgreSQL 17.11 desechable, no en QA.

### 3.3 Export y custodia

1. Exportar con la CLI de Firebase a un directorio temporal **fuera del repo**.
2. Permisos de archivo limitados al operador.
3. No abrir el archivo en editores que creen backups o historial.
4. No imprimir filas, hashes, salts ni correos.
5. Procesar en memoria; no escribir el hash a logs.
6. Al terminar: sobrescribir el archivo con bytes aleatorios del mismo tamaño, borrarlo y borrar el directorio. En esta gate se hizo así; el export ya no existe.

### 3.4 Lote y cuarentena

| Subconjunto | Cantidad | Acción |
|---|---:|---|
| Registrados únicos | 1,500 | Candidatos a importación transparente. |
| Duplicados de email | 18 | **Cuarentena**. No importar hasta decisión. |
| Anónimos | 16,225 | **No importar**. |
| Deshabilitados | 0 | — |
| Email no verificado | 1,518 | Importar con `email_confirm: true` sólo con aprobación; registrar `legacy_email_verified: false`. |

La cuarentena de duplicados no se resuelve automáticamente: dos cuentas Firebase con el mismo email tienen ownership ambiguo. La salida segura es recuperación/re-registro para ese subconjunto, no elegir una cuenta por conveniencia.

### 3.5 Importación (pseudocódigo, no ejecutar aquí)

```
for record in export.users:
    if record.email is null:                  # anónimo
        skip; continue
    if normalized_email in duplicate_groups:
        map(status='recovery_required', last_error='duplicate_email'); continue
    if auth_user_exists(email=record.email):
        map(status='recovery_required', last_error='email_collision'); continue

    hash = "$fbscrypt$v=1,n={mem_cost},r={rounds},p=1,ss={salt_separator},sk={signer_key}$"
           + record.salt + "$" + record.passwordHash

    user = admin.createUser({
        email: record.email,
        password_hash: hash,
        email_confirm: true,
        app_metadata: {
            migration_batch: "firebase_auth_export_20261031",
            legacy_provider: "firebase",
            legacy_uid: record.localId,
            legacy_email_verified: false
        }
    })

    insert into user_migration_map(
        legacy_provider, legacy_uid, supabase_user_id,
        source_collection, migration_status, imported_at
    ) values ('firebase', record.localId, user.id,
              'firebase_auth_export_20261031', 'imported', now())
    on conflict (legacy_provider, legacy_uid) do update
       set supabase_user_id = excluded.supabase_user_id,
           migration_status = 'imported',
           imported_at = now();

    upsert profile using LIVE columns only (see §3.6);
    verify login/logout and profile; set verified_at.
```

**Compensación:** si el `insert` del mapa falla después de crear el usuario, no dejar un usuario huérfano. Deshabilitarlo o borrarlo según la política de rollback, y registrar `last_error`. No reintentar a ciegas: primero buscar por email en Supabase Auth.

**Idempotencia:** el par `(legacy_provider, legacy_uid)` es la clave. Reejecutar el mismo registro no crea otra fila. Un `legacy_uid` no puede apuntar a dos UUID; un UUID no puede tener dos `legacy_uid`.

### 3.6 Perfil del usuario importado

El perfil se crea explícitamente. No se depende del trigger.

Columnas live de Producción (19): `age_range, availability, avatar_url, bio, city, comuna, created_at, display_name, id, intention, interests, is_active, is_guest, last_seen_at, profile_role, pronouns, updated_at, username, verified_state`.

No escribir en Producción: `email`, `community_policy_accepted_at`, `community_policy_version`, `age`, `access_restricted`, `profile_visible`; no existen en el esquema live medido.

Nombre de usuario:

- No viene en el export.
- Generar de forma determinista y única: local-part saneado + sufijo corto del UUID, o `Usuario_<8>`.
- Respetar la unicidad live de `username`.
- No reutilizar nombres de OPIN históricos.

Foto:

- Un usuario importado puede no tener foto.
- Puede leer.
- No puede participar hasta completar perfil, política/edad y subir foto.
- El mensaje exacto de UI es el de §5.

### 3.7 Verificación post-importación

Ejecutar `V2_IDENTITY_MIGRATION_MAPPING_VERIFIER_R1.sql` con `batch='firebase_auth_export_20261031'`.

Criterios mínimos:

- 0 duplicados de `(legacy_provider, legacy_uid)`.
- 0 duplicados de `supabase_user_id`.
- 0 mappings huérfanos.
- 0 `imported` sin `imported_at`.
- 0 mappings sin perfil.
- 0 usuarios del lote sin `email_confirmed_at`, si se usó `email_confirm: true`.
- 0 grants de `anon`/`authenticated` sobre el mapa.
- `auth_identity_links` sin filas nuevas de importación.
- Login/logout probado en una muestra sintética y en un usuario piloto autorizado.

### 3.8 GO / NO-GO de la ruta A

| Condición | Estado hoy |
|---|---|
| Export soportado | PASS (export leído) |
| Mismo password en QA | PASS (sintético) |
| Perfil creado por trigger | **FAIL** (trigger no certificado) |
| Perfil creado explícitamente | PASS (prueba QA) |
| Mapa determinista | PASS local; live **no medido** |
| Parámetros de hash del proyecto | **NO disponibles** |
| Esquema de perfil/onboarding/foto live | **NO listo** |
| Duplicados de email resueltos | **NO** |
| Emails no verificados decididos | **NO** |

**Resultado:** NO-GO para migración transparente en Producción. La ruta B es la recomendada para el lanzamiento.

---

## 4. Ruta B — re-registro (RECOMENDADA)

Esta ruta no importa contraseñas ni hashes. No requiere los parámetros scrypt. No crea usuarios históricos en Supabase.

1. La persona visita Chactivo V2 y se registra con su email.
2. Si el email no existe en Supabase Auth, el alta es normal.
3. Si el email colisiona con una cuenta Supabase preexistente, se usa recuperación de contraseña; no se adopta ni se borra la cuenta existente.
4. Se crea perfil V2 con el flujo normal.
5. Se exige foto + política/edad + elegibilidad V2 para participar.
6. La autoría histórica de OPIN/Chat no se enlaza automáticamente; el archivo histórico se mantiene separado.
7. No se envían correos masivos en esta gate. Cualquier comunicación requiere autorización del owner.

**Por qué es aceptable:** el fallback no añade un bloqueo nuevo al lanzamiento; depende del mismo despliegue de esquema V2 (perfil, onboarding, foto) que ya es prerequisito de producto. El coste es que 1,518 cuentas históricas no conservan la contraseña ni la continuidad de autoría; se recuperan re-registrándose.

**Riesgo residual:** las 18 cuentas duplicadas y las 4 cuentas Supabase preexistentes requieren recuperación manual/asistida. No se resuelven con una importación ciega.

---

## 5. Foto obligatoria — mensaje exacto

Un usuario legado sin foto puede **leer**, pero no **participar**. La participación exige perfil completo, foto y aceptación de reglas/edad. El mensaje de UI debe ser, literalmente:

```
Chactivo está mejorando su comunidad.
Para participar necesitas completar tu perfil
y subir una foto.
```

Evidencia QA: con edad/política ya satisfechas y sin foto, `onboarding_get_state` queda en `stage: photo`, `photo.satisfied: false`, `canComplete: false`; `is_eligible` devuelve `false`; `requests_send` devuelve `400 ONBOARDING_REQUIRED`; la lectura de perfiles devuelve `200`.

---

## 6. Datos, secretos y retención

- El export contiene material equivalente a credenciales. Se trata como secreto.
- No se imprime ni se pega en el informe.
- No se commitea ni se adjunta a markdown.
- No se envía por chat, correo o ticket.
- Se procesa en un directorio temporal fuera del repo.
- Se sobrescribe y se borra al terminar.
- Los parámetros globales de Firebase (`signer_key`, `salt_separator`) también son secretos.
- El manifiesto de rollback puede contener IDs y estado, pero no hashes ni contraseñas.
- La retención del manifiesto se define con el owner; no se guarda en el repo.

---

## 7. Rollback

Ver `V2_IDENTITY_MIGRATION_ROLLBACK_PLAN_R1.md`.

Resumen:

- Firebase no se toca.
- No se borran cuentas Firebase.
- Los usuarios importados se identifican por `app_metadata.migration_batch` y `user_migration_map.source_collection`.
- Preferir deshabilitar (`ban_duration`) antes que borrar, para no cascadear contenido.
- Si se borra un usuario Supabase, el mapa y el perfil cascadean; el contenido con FK CASCADE puede perderse. Archivar antes.
- La vía V1 sigue disponible porque Firebase permanece intacto.

---

## 8. Stop

**No importar usuarios reales en Producción.** Este runbook termina aquí.
La siguiente acción es una decisión del owner: aportar los parámetros de hash + aprobar esquema, o autorizar formalmente la ruta B de re-registro.
