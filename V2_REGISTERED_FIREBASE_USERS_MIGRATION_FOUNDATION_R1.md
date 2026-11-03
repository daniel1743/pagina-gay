# V2_REGISTERED_FIREBASE_USERS_MIGRATION_FOUNDATION_R1

**Fecha:** 2026-10-31
**Gate:** `V2_REGISTERED_FIREBASE_USERS_MIGRATION_FOUNDATION_R1`
**Modo:** preparación de migración + validación QA sintética
**Producción:** no modificada
**Firebase:** no modificado
**Deploy:** no
**Veredicto:** `V2_REGISTERED_FIREBASE_USERS_MIGRATION_FOUNDATION_R1_USE_REREGISTRATION`

---

## 0. Resultado ejecutivo

### ¿Pueden entrar los usuarios registrados de Firebase en Supabase?

**Sí, técnicamente, con la misma contraseña.** Se probó en QA con un hash Firebase scrypt sintético: el usuario creado por Admin API con `password_hash` pudo iniciar sesión con la contraseña original, cerrar sesión y volver a entrar con el mismo `user.id`. GoTrue QA es v2.197.0 y acepta `$fbscrypt$`.

**Pero la migración transparente a Producción no está lista.** Faltan los parámetros globales de hash del proyecto Firebase, el trigger de perfil no está certificado, el esquema live de perfiles no coincide con el esquema V2, Producción no tiene las tablas de onboarding/foto, las restricciones live del mapa no están medidas y hay 6 grupos de emails duplicados (18 cuentas) y 1,518 emails no verificados. Eso es materialmente complejo y frágil para el lanzamiento.

**Recomendación:** lanzar con **re-registro** (ruta B). No importar contraseñas ni cuentas históricas en Producción en esta gate. La ruta transparente queda documentada como fundación, condicionada a un GO posterior.

### Números clave

| Métrica | Valor |
|---|---:|
| Registros Firebase | 17,743 |
| Registrados email/contraseña | 1,518 |
| Anónimos | 16,225 |
| Anónimos a migrar | **0** |
| Contraseña igual probada en QA | **SÍ** (sintético) |
| Trigger de perfil certificado en QA | **NO** |
| Perfil explícito probado | **SÍ** |
| Usuario sin foto: lectura | **SÍ** |
| Usuario sin foto: participación | **NO** |
| Mapa determinista probado local | **SÍ** (19/19) |
| Producción modificada | **NO** |
| Firebase modificado | **NO** |
| Usuarios reales importados | **0** |
| Correos enviados | **0** |
| Export retenido | **NO** |

---

## 1. Alcance y reglas absolutas

Autorizado:

- `firebase_read_export: AUTHORIZED`
- `qa_test_mutation: AUTHORIZED`
- Export de Firebase Auth leído.
- Pruebas sintéticas en QA, sin usuarios reales.
- PostgreSQL local desechable para el mapa.

Prohibido y no ejecutado:

- `production_auth_import: FORBIDDEN`
- No crear usuarios reales en Producción.
- No importar Auth real.
- No modificar Firebase.
- No modificar Supabase Producción.
- No cambiar emails ni contraseñas.
- No enviar recuperación de contraseña.
- No enviar emails.
- No modificar perfiles reales.
- No deploy.

Regla de secretos: no se imprimieron, commitearon, guardaron en el repo ni enviaron hashes, salts, `signer_key`, `salt_separator`, contraseñas o exports. El export temporal fue sobrescrito con bytes aleatorios y borrado.

---

## 2. Inventario real de Firebase

El export se leyó desde un directorio temporal fuera del repo y se procesó en memoria. Los agregados son:

| Métrica | Valor |
|---|---:|
| Total | 17,743 |
| Email/contraseña | 1,518 |
| Anónimos | 16,225 |
| Estimación owner de anónimos | 16,224 |
| Diferencia | +1 (no migrar) |
| Deshabilitados | 0 |
| Teléfono | 0 |
| OAuth / custom / tenant | 0 |
| `emailVerified = true` | 0 |
| `emailVerified = false` | 1,518 |
| `passwordHash` presente | 1,518 |
| `salt` presente | 1,518 |
| Longitud `passwordHash` | 88 base64 (64 bytes) |
| Longitud `salt` | 16 base64 (12 bytes) |
| UID de 28 caracteres (registrados) | 1,518 |
| `version` por usuario | Ausente |
| `providerUserInfo` útil | Ausente / vacío |
| Claims personalizados | 0 |
| Grupos de email normalizado duplicado | 6 |
| Cuentas en esos grupos | 18 |
| Tamaños de grupo | 2, 2, 2, 2, 4, 6 |
| Variantes sólo por mayúsculas | 0; misma cadena exacta |
| Dominios distintos | 68 |
| Top dominio | `gmail.com` 1,307 |
| Creados entre | 2025-10-09 y 2026-10-31 |
| Último acceso ≤30 / ≤90 / ≤365 días | 73 / 200 / 1,502 |

Lectura: la mayoría son cuentas Gmail creadas en 2026; 1,502 tuvieron actividad en el último año, así que el re-registro afecta a una base real, no a cuentas muertas. Aun así, la migración transparente no es segura con el esquema actual.

---

## 3. Lo que se probó y lo que prueba

### 3.1 Password: mismo hash, misma contraseña

Se generó un hash sintético compatible con Firebase scrypt y se creó un usuario en QA con `POST /auth/v1/admin/users` y `password_hash`.

| Paso | Resultado |
|---|---|
| Crear usuario con `password_hash` + `email_confirm: true` | `200` |
| Login con la contraseña original | `200`; access + refresh token |
| Logout | `204` |
| Login de nuevo | `200`; mismo `user.id` |
| Borrar usuario | `200` |

**Conclusión:** `SAME_PASSWORD_QA_PROVEN: YES`. El formato `$fbscrypt$` es compatible con GoTrue v2.197.0. La contraseña no es el problema.

La dirección criptográfica correcta se confirmó contra el vector público de prueba de GoTrue: el derivado scrypt de 32 bytes es la clave AES-256-CTR; el `signer_key` es el texto plano; el IV es cero; el resultado es el bloque `hash` del export. Un primer intento con la dirección inversa falló; el vector corregido funcionó. No se conservó ningún hash.

### 3.2 Perfil: el trigger no está certificado

Se crearon usuarios sintéticos por Admin API con:

1. Password normal y metadata mínima.
2. `password_hash` sintético y metadata mínima.
3. Metadata completa del cliente (`username`, `email`, `age`, `phone`, `profileRole`, `comuna`, `avatar`, `communityPolicyAccepted`, etc.).

En los tres casos, `profiles` quedó en 0 filas. El alta pública se intentó con dominios reservados (`example.invalid`, `example.com`); GoTrue los rechazó como email inválido y no creó usuario. No se usó un dominio real para evitar correos.

QA tiene 36 `auth.users` y 36 `profiles`, 1:1, pero ningún usuario creado por Admin API recibió perfil. Eso es compatible con creación de perfil desde el cliente, no con un trigger de base de datos.

**Conclusión:** `PROFILE_TRIGGER_CERTIFIED_QA: NO`. No se puede depender del trigger para importar.

Se probó la alternativa: insertar el perfil explícitamente por PostgREST con `id`, `username`, `email`, `display_name`, `age`, `is_guest`, `profile_visible`, `access_restricted`. Resultado: `201`, 1 fila; al borrar el usuario Auth, el perfil cascadeó a 0. **Un usuario importado puede recibir un perfil válido si el importador lo crea explícitamente.**

### 3.3 Foto: leer sí, participar no

Se creó un usuario sintético + perfil sin foto.

Primera medición, sin edad/política:

| Acción | Resultado |
|---|---|
| `is_eligible` | `200` → `false` |
| `onboarding_get_state` | `stage: age_policy`; foto `false`; edad `false`; auth `true` |
| Leer perfiles | `200` |
| `requests_send` | `400 P0001 ONBOARDING_REQUIRED` |

Para aislar la foto, se aceptó edad/política con las versiones vigentes (`2026-10-28`, `18_PLUS_V1`):

| Acción | Resultado |
|---|---|
| `onboarding_accept_policy_age` | `200`; `stage: photo`; `canComplete: false` |
| `onboarding_get_state` | edad `true`; auth `true`; política `true`; **foto `false`** |
| `is_eligible` | `200` → `false` |
| Leer perfiles | `200` |
| `requests_send` | `400 P0001 ONBOARDING_REQUIRED` |

**Conclusión:** `LEGACY_USER_WITHOUT_PHOTO_CAN_READ: YES`; `LEGACY_USER_WITHOUT_PHOTO_CAN_PARTICIPATE: NO`. La foto es el bloqueo restante cuando edad y política ya están satisfechas.

El mensaje exacto de UI es:

```
Chactivo está mejorando su comunidad.
Para participar necesitas completar tu perfil
y subir una foto.
```

### 3.4 Mapa: determinista en PostgreSQL local

QA no tiene `user_migration_map` ni `auth_identity_links` (`PGRST205`) y no hay canal SQL para crear DDL en QA. Se usó un PostgreSQL 17.11 local desechable con el DDL objetivo de 10 columnas.

Resultado: **19/19 PASS**.

| Prueba | Resultado |
|---|---|
| Primer y segundo mapping | PASS |
| Upsert idempotente de la misma clave | PASS (`rows=1`) |
| Un UUID no puede tener dos UIDs legacy | PASS (`23505`) |
| `legacy_uid` duplicado rechazado | PASS (`23505`) |
| `supabase_user_id` duplicado rechazado | PASS (`23505`) |
| Mapping a auth user inexistente rechazado | PASS (`23503`) |
| `supabase_user_id` NOT NULL | PASS (`23502`) |
| Estado inválido rechazado | PASS (`23514`) |
| Proveedor no normalizado rechazado | PASS (`23514`) |
| `imported` exige `imported_at` | PASS (`23514`) |
| Borrar auth user cascadea mapping y perfil | PASS |
| `anon` ve 0 filas con RLS y 0 políticas | PASS |
| `anon` no puede escribir | PASS (`42501`) |
| `service_role` bypassa RLS | PASS |
| 100 importaciones repetidas dejan 1 fila | PASS |
| Sin duplicados legacy ni Supabase | PASS |
| `auth_identity_links` no cambia | PASS |
| Todo mapping tiene perfil | PASS |

El verificador `V2_IDENTITY_MIGRATION_MAPPING_VERIFIER_R1.sql` se ejecutó contra el fixture. El check de grants de cliente aparece FAIL en el fixture porque el test concedió privilegios a `anon` a propósito para probar RLS; en Producción debe pasar después del patch.

### 3.5 Patch de prerrequisitos de Producción (no ejecutado)

Se escribió `V2_IDENTITY_MIGRATION_PRODUCTION_PREREQUISITES_R1.sql` y se probó en un PostgreSQL local con un esquema tipo Producción:

- Unique `(legacy_provider, legacy_uid)`.
- Unique `supabase_user_id`.
- Checks de estado, proveedor, `imported_at` y longitud.
- Revocación de grants de `anon`/`authenticated`.
- RLS habilitado sin políticas de cliente.
- Trigger de perfil alineado con columnas live (`id`, `username`, `display_name`, `profile_role`, `is_guest`), sin `profiles.email` ni `community_policy_accepted_at`.
- Fallback de username si el metadata choca.

Resultado local: **11/11 PASS**; el patch se aplicó dos veces sin error y el trigger creó perfiles, incluyendo el fallback de username. **No se ejecutó en Producción.**

---

## 4. Bloqueadores P0

| ID | Bloqueador | Evidencia | Estado |
|---|---|---|---|
| B01 | Faltan `base64_signer_key`, `base64_salt_separator`, `rounds`, `mem_cost` del proyecto Firebase | No vienen en el export; no se obtuvo consola | **BLOQUEA ruta A** |
| B02 | Trigger de perfil no certificado | Admin API crea usuario; `profiles` 0 | **BLOQUEA ruta A** |
| B03 | Esquema live de `profiles` no coincide con V2/repo | Live 19 columnas; sin `email`, `age`, `community_policy_accepted_at`, `access_restricted`, `profile_visible` | **BLOQUEA ruta A** |
| B04 | Producción no tiene onboarding/foto | 29 tablas; faltan `onboarding_*`, `profile_photo_versions`, `product_rules` | **BLOQUEA ruta A y el gate de foto** |
| B05 | Restricciones live del mapa no medidas | 10 columnas, 0 filas, 4 índices reportados; PK/UNIQUE sin certificar | **BLOQUEA confianza** |
| B06 | `auth_identity_links` con 2 filas `new_supabase` | Riesgo de segunda autoridad | **RESUELTO por diseño**: read-only |
| B07 | 6 grupos de email duplicado / 18 cuentas | Misma cadena exacta; ownership ambiguo | **CUARENTENA** |
| B08 | 1,518 emails no verificados | `emailVerified=false` en todos | **DECISIÓN PENDIENTE** |
| B09 | OPIN histórico sin `legacy_author_id` | `author_id` NOT NULL FK a `auth.users`; no hay archivo integrado | **TRABAJO SEPARADO** |
| B10 | QA sin tablas de mapa ni canal SQL | `PGRST205`; sin PAT/DB password | **LÍMITE DE EVIDENCIA** |
| B11 | 4 usuarios Supabase preexistentes | `PREEXISTING_UNKNOWN`; posible colisión de email | **RECOVERY** |
| B12 | Sin autorización para correos | Gate no autoriza envíos | **NO ENVIAR** |

Lectura: B01, B02, B03, B04 y B05 son suficientes para NO-GO de la ruta transparente. B07/B08/B11 afectan también al re-registro y deben resolverse con soporte.

---

## 5. Autoridad del mapa: decisión

### 5.1 Decisión

`public.user_migration_map` es la **única** autoridad de escritura para Firebase UID → Supabase UUID.

- `legacy_provider = 'firebase'`.
- `legacy_uid` = `localId` del export.
- `source_collection` = lote (`firebase_auth_export_20261031`).
- `supabase_user_id` = UUID de Supabase Auth.
- Unique `(legacy_provider, legacy_uid)`.
- Unique `supabase_user_id`.
- `imported` exige `imported_at`.
- RLS activo, sin políticas de cliente.
- `anon`/`authenticated` sin privilegios.
- `auth_identity_links` es legado de sólo lectura; no recibe filas de importación.

### 5.2 Por qué `auth_identity_links` no es autoridad

Sus 2 filas live son `new_supabase` y no describen cuentas Firebase históricas. No se encontró un lector/escritor de importación. Mantenerla como fuente paralela crearía dos autoridades y riesgo de divergencia. No se borra en esta gate; se declara subordinada y read-only.

### 5.3 Estado de certificación

`USER_MIGRATION_MAP_AUTHORITY_RESOLVED: YES` (decisión y DDL objetivo).
`LIVE_MAP_CONSTRAINTS_VERIFIED: NO` (no se midió Producción; se entregó verificador y patch).
La autoridad está resuelta; la ejecución no está certificada.

---

## 6. Anónimos legacy

- 16,225 en el export.
- **0 se migran.**
- No se reserva UUID Supabase.
- No se crea perfil.
- No se crea identidad falsa.
- Una visita futura es un registro V2 nuevo.
- No se convierten en usuarios email/contraseña.
- No se les asigna autoría histórica.

El número del owner (16,224) y el del export (16,225) difieren en 1. No cambia la decisión: se migran 0.

---

## 7. Foto obligatoria y participación

Requisitos para participar en V2:

1. Perfil completo.
2. Foto válida.
3. Elegibilidad V2.
4. Aceptación de reglas/edad.

Un usuario legado sin foto:

- Puede leer.
- No puede enviar solicitudes, chatear ni publicar.
- Ve el mensaje exacto de §3.3.

Producción hoy no tiene las tablas/columnas para aplicar este gate. Eso es un bloqueador de lanzamiento distinto de la migración de identidad, pero impide prometer la experiencia de foto a los usuarios legados.

---

## 8. GO / NO-GO

| Condición GO | Resultado |
|---|---|
| Export soportado | PASS |
| Mismo password en QA | PASS (sintético) |
| Perfil creado por trigger | **FAIL** |
| Perfil creado explícitamente | PASS |
| Mapa determinista | PASS local; live no medido |
| Sin workaround inseguro | PASS para perfil explícito; **FAIL** por parámetros de hash ausentes |
| Sin ambigüedad de ownership | **FAIL** (18 duplicados) |
| Sin demora material al lanzamiento | **FAIL** si se insiste en transparente |

**Resultado:** **NO-GO para migración transparente.**
**Fallback:** re-registro / recuperación de cuenta.
**¿Bloquea el lanzamiento?** No como estrategia de identidad; el re-registro no añade un bloqueo nuevo. El esquema V2 de perfil/onboarding/foto sigue siendo un prerequisito de producto.

### Ruta recomendada: B (re-registro)

1. La persona se registra en V2 con su email.
2. Si no existe en Supabase Auth, alta normal.
3. Si colisiona con una cuenta preexistente, recuperación; no adopción ni borrado.
4. Perfil V2 normal.
5. Foto + política/edad + elegibilidad para participar.
6. Sin vínculo automático a autoría histórica de OPIN/Chat.
7. Sin correos masivos sin autorización.

### Ruta A (transparente) — condiciones para reabrir

1. Owner entrega los 4 parámetros de hash y confirma SCRYPT.
2. Owner aprueba el patch de prerrequisitos.
3. Se despliega el esquema V2 de onboarding/foto en Producción.
4. Se resuelven los 18 duplicados y la política de emails no verificados.
5. Se ejecuta un piloto con usuarios autorizados y se corre el verificador.
6. Nuevo GO explícito.

---

## 9. Salidas requeridas

```text
ANONYMOUS_USERS_TO_MIGRATE: 0
REGISTERED_EMAIL_PASSWORD_MIGRATION_SUPPORTED: PARTIAL
SAME_PASSWORD_QA_PROVEN: YES
USER_MIGRATION_MAP_AUTHORITY_RESOLVED: YES
PROFILE_TRIGGER_CERTIFIED_QA: NO
LEGACY_USER_WITHOUT_PHOTO_CAN_READ: YES
LEGACY_USER_WITHOUT_PHOTO_CAN_PARTICIPATE: NO
RECOMMEND_TRANSPARENT_MIGRATION: NO
FALLBACK_AVAILABLE_WITHOUT_BLOCKING_LAUNCH: YES
FIREBASE_CHANGED: NO
PRODUCTION_CHANGED: NO
QA_CHANGED: YES
DEPLOY: NO
```

Salidas adicionales de control:

```text
QA_FINAL_STATE_RESTORED: YES
REAL_USERS_IMPORTED: 0
EMAILS_SENT: 0
PASSWORDS_CHANGED: 0
HASHES_PRINTED: 0
EXPORT_RETAINED: NO
FIREBASE_HASH_PARAMETERS_AVAILABLE: NO
LIVE_MAP_CONSTRAINTS_VERIFIED: NO
PRODUCTION_PROFILE_SCHEMA_READY: NO
PRODUCTION_ONBOARDING_PHOTO_SCHEMA_READY: NO
VERDICT: V2_REGISTERED_FIREBASE_USERS_MIGRATION_FOUNDATION_R1_USE_REREGISTRATION
```

### Lectura de las salidas

- `REGISTERED_EMAIL_PASSWORD_MIGRATION_SUPPORTED: PARTIAL`: el mecanismo de password está probado; la migración end-to-end a Producción no.
- `USER_MIGRATION_MAP_AUTHORITY_RESOLVED: YES`: la autoridad es `user_migration_map`; `auth_identity_links` queda read-only. Las restricciones live no están certificadas.
- `RECOMMEND_TRANSPARENT_MIGRATION: NO`: por B01–B05, B07 y B08.
- `FALLBACK_AVAILABLE_WITHOUT_BLOCKING_LAUNCH: YES`: el re-registro no añade un bloqueo nuevo; depende del mismo esquema V2 que ya es prerequisito.
- `QA_CHANGED: YES`: se crearon y borraron usuarios/perfiles/recibos sintéticos; el estado final es 36/36.

---

## 10. Artefactos

| Artefacto | Uso |
|---|---|
| `V2_IDENTITY_MIGRATION_RUNBOOK_R1.md` | Procedimiento de las rutas A y B. |
| `V2_IDENTITY_MIGRATION_QA_SYNTHETIC_EVIDENCE_R1.md` | Evidencia QA sintética, limpieza y límites. |
| `V2_IDENTITY_MIGRATION_MAPPING_VERIFIER_R1.sql` | Verificador read-only del mapa en Producción/fixture. |
| `V2_IDENTITY_MIGRATION_PRODUCTION_PREREQUISITES_R1.sql` | Patch propuesto, **no ejecutado**. |
| `V2_IDENTITY_MIGRATION_ROLLBACK_PLAN_R1.md` | Rollback y preservación de contenido. |
| Este informe | Resultado, bloqueadores y salidas. |

---

## 11. Cumplimiento de la regla de stop

- No se importaron usuarios reales.
- No se crearon Auth users reales.
- No se enviaron resets.
- No se enviaron emails.
- No se cambió ninguna contraseña.
- No se modificó Firebase.
- No se modificó Supabase Producción.
- No se desplegó.
- El export temporal se sobrescribió y se borró; no quedan `auth_export*.json` en el repo.
- No se imprimieron hashes, salts, secretos ni correos reales.
- QA volvió a 36/36 usuarios/perfiles; 0 residuos de prueba.

**STOP antes de importar usuarios reales en Producción.**

---

## 12. Acciones del owner

1. **Elegir estrategia:** re-registro (recomendado) o reabrir la ruta transparente con los prerrequisitos.
2. **Si elige transparente:** entregar los 4 parámetros de hash de Firebase por un canal seguro, sin pegarlos en el repo.
3. **Aprobar o rechazar** `V2_IDENTITY_MIGRATION_PRODUCTION_PREREQUISITES_R1.sql`; no se ejecutó.
4. **Aprobar el despliegue del esquema V2** de perfil/onboarding/foto en Producción.
5. **Decidir** el tratamiento de los 18 duplicados y de los 1,518 emails no verificados.
6. **Autorizar o prohibir** cualquier comunicación por correo; hoy no hay autorización.
7. **Decidir** el archivo histórico de OPIN (`legacy_author_id`) y Chat; no se enlaza automáticamente.
8. **Nombrar** al responsable de soporte para recuperación de cuentas y re-registro.

---

## Apéndice A — Evidencia mínima reproducible

| Evidencia | Resultado |
|---|---|
| QA GoTrue `/auth/v1/health` | `v2.197.0` |
| QA `auth.users` / `profiles` | 36 / 36 |
| QA `user_migration_map` / `auth_identity_links` | 404 (ausentes) |
| QA login sintético con `$fbscrypt$` | 200; logout 204; login 200 |
| QA perfil tras Admin API | 0 filas |
| QA perfil explícito | 201; cascade 0 |
| QA sin foto: lectura | 200 |
| QA sin foto: `requests_send` | 400 `ONBOARDING_REQUIRED` |
| QA sin foto con edad/política | `stage: photo`; `photo.satisfied: false` |
| PG local mapa | 19/19 PASS |
| PG local patch | 11/11 PASS; doble aplicación OK |
| Export temporal | borrado; 0 copias en repo |

No se incluyen hashes, contraseñas, tokens, salts ni correos reales.
