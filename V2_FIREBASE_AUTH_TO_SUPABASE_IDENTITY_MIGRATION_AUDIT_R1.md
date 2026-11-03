# V2 · FIREBASE AUTH → SUPABASE AUTH — AUDITORÍA DE MIGRACIÓN DE IDENTIDAD (R1)

```
GATE_ID      = V2_FIREBASE_AUTH_TO_SUPABASE_IDENTITY_MIGRATION_AUDIT_R1
AGENTE       = AGENTE 3
MODO         = STRICT READ ONLY
PRIORIDAD    = P0_CRITICAL
FECHA        = 2026-10-31 (America/Santiago)
REPO         = C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat
ORIGEN       = Firebase Auth · proyecto chat-gay-3016f
DESTINO      = Supabase Auth · Production uvggszuvxdrdbaaedqyr
ENTREGABLE   = este informe
AUDITORÍA    = COMPLETE
EJECUCIÓN    = BLOCKED (no autorizada; insumos faltantes)
```

> **En una frase.** La migración transparente **es técnicamente posible** para las cuentas
> registradas con email y contraseña: Firebase exporta hashes scrypt y Supabase Auth los acepta
> como `password_hash` con el formato `$fbscrypt$…`, de modo que la persona **conserva su
> contraseña**. Pero **no se puede ejecutar hoy**: falta el inventario real de Firebase, el mapa
> UID→UUID no está listo ni tiene autoridad única, el trigger de alta no está certificado, los
> perfiles de Firestore no están exportados y OPIN no puede importar autoría con el esquema
> actual. Los invitados anónimos **no son migrables como cuenta**; su contenido sólo puede
> conservarse como archivo.

**Leyenda de evidencia**

| Etiqueta | Significado |
|---|---|
| `MEDIDO` | Leído en un artefacto fechado del repo o en una sonda read-only ya ejecutada |
| `DOCUMENTADO` | Documentación oficial del proveedor |
| `INFERIDO` | Deducción declarada, no medida |
| `UNKNOWN` | No medido o no verificable en este gate |

No se muestra ningún hash, sal, contraseña, clave, token ni correo. Los identificadores de
proyecto (`chat-gay-3016f`, `uvggszuvxdrdbaaedqyr`) no son secretos.

---

## 0 · Cumplimiento del modo read-only

| Propiedad | Valor |
|---|---|
| Escrituras en Firebase | **0** |
| Escrituras en Supabase | **0** |
| DDL / DML remoto | **0 / 0** |
| Usuarios Auth creados | **0** |
| Emails enviados | **0** |
| Contraseñas cambiadas | **0** |
| Perfiles modificados | **0** |
| Recuperaciones de contraseña enviadas | **0** |
| Deploy / `db push` / migraciones | **0** |
| Export de Firebase ejecutado | **NO** |
| Import a Supabase ejecutado | **NO** |
| Archivos de código modificados | **0** |
| Archivo creado | Sólo este informe |

Canales usados: código del repo, migraciones del repo, capturas y auditorías fechadas,
OpenAPI/conteos read-only de Production ya documentados (`V2_SUPABASE_CHAT_OPIN_IDENTITY_TARGET_READINESS_R1.md`,
2026-10-31), y documentación oficial de Firebase y Supabase. **No** se abrió canal SQL, **no** se
usó la credencial de administración de Firebase y **no** se leyó contenido de `auth.users`.

**Límite principal:** el inventario vivo de Firebase Auth es `UNKNOWN`. Este informe distingue
siempre “mecanismo documentado” de “medición ejecutada”.

---

## 1 · Las tres preguntas centrales

### 1.1 ¿Un usuario existente podrá seguir entrando?

**Depende del tipo de cuenta y de que se cumplan las condiciones de la tabla.** No hay un “sí”
universal.

| Caso | ¿Entra en V2? | ¿Cambia contraseña? | Condición |
|---|---|---|---|
| Registrado email/password, hash scrypt exportado, parámetros correctos, no disabled, sin colisión, trigger de alta OK | **SÍ** | **NO** | Importación del hash + `email_confirm` según política |
| Registrado con `emailVerified=false` | **SÍ**, si se importa con `email_confirm=true` | **NO** | Decisión de owner sobre confianza del correo |
| Invitado que luego vinculó email/password (`linkWithCredential`) | **SÍ** | **NO** | Es un registrado más; conserva el UID de Firebase y recibe UUID nuevo |
| Invitado que sigue siendo anónimo | **NO** | No aplica | No tiene email/password; debe registrarse |
| Sólo OAuth (Google/Apple/etc.) | **NO hoy** | No aplica | Supabase tiene **0 proveedores externos habilitados**; requiere habilitar y vincular |
| Sólo teléfono | **NO hoy** | No aplica | Phone auth no está habilitado; requiere canal telefónico o soporte |
| `disabled: true` en Firebase | **NO**, por diseño | No aplica | Debe importarse baneado o saltarse; nunca como activo |
| Hash ausente, versión no scrypt o parámetros de hash no disponibles | **NO** | **SÍ** (recuperación/definición) | Subconjunto con reset/OTP |
| Email colisiona con uno de los 4 usuarios Supabase preexistentes | **NO automático** | No automático | Cuarentena; no adoptar ni borrar |
| Email cambiado en Firebase después del export | **NO** | No | Congelar cambios durante la ventana; comparar y aislar |
| Trigger de alta falla o deja `auth.users` sin `profiles` | **NO / parcial** | No | Certificar y reparar antes del import |
| Anon key del cliente inválida (401) | **NO** | No | Corregir la clave desplegada; es dependencia de runtime |

### 1.2 ¿Tendrá que cambiar contraseña?

- **No para las cuentas registradas con hash scrypt exportable.** La contraseña no viaja en
  claro: viaja el hash. El usuario entra con la misma contraseña.
- **Sí para un subconjunto:** cuentas sin hash utilizable (anónimas, sólo OAuth, sólo teléfono,
  hash ausente/versión no soportada, parámetros de hash no disponibles o inválidos).
- **No es “reset para todos”.** Un reset masivo sería una decisión de producto, no una
  necesidad técnica, y contradice el objetivo de continuidad.

### 1.3 ¿Cómo se conserva la relación Firebase UID ↔ UUID Supabase?

Con un **ledger privado, servidor-only y 1:1**: `public.user_migration_map`
(`legacy_provider='firebase'`, `legacy_uid=<UID>`, `supabase_user_id=<UUID>`), espejado en
`app_metadata.firebase_uid` del usuario de Supabase. El UUID es **aleatorio**, no derivado del
UID. El mapa se escribe en el mismo job de importación, es idempotente por `(legacy_provider,
legacy_uid)` y nunca se expone al cliente ni se usa para “reclamar” cuentas por UID.

**Pero el mapa vivo no está listo** (§4): su DDL no coincide con el repo, tiene 0 filas, su
FK cascada al borrar la cuenta y compite con `auth_identity_links` sin regla de precedencia.

---

## 2 · Inventario de Firebase Auth

### 2.1 Lo que sí está demostrado

| Hecho | Evidencia |
|---|---|
| Proyecto por defecto: `chat-gay-3016f` | `.firebaserc:3` |
| El build actual sirve **Firebase** como autoridad de auth | `.env` no define `VITE_AUTH_PROVIDER`; el selector cae a Firebase (`src/config/authProvider.js`, `AuthContext.jsx`) |
| El código usa email/password | `signInWithEmailAndPassword` / `createUserWithEmailAndPassword` en `AuthContext.jsx` |
| El código usa **anonimato** para invitados | `signInAnonymously` en `AuthContext.jsx`; `isRegistered()` excluye `sign_in_provider == 'anonymous'` en `firestore.rules` |
| El código vincula invitado → email | `linkWithCredential(existingGuestUser, EmailAuthProvider.credential(...))` en `AuthContext.jsx` |
| No hay Google/Apple/Facebook/phone en el código de auth | Búsqueda en `src/`; no hay imports de esos proveedores |
| No hay verificación de email en la app | **0** llamadas a `sendEmailVerification` en `src/` |
| UID de Firebase: 28 caracteres alfanuméricos en 306/307 autores OPIN; **1** con forma UUID de 36 caracteres | Censo OPIN 2026-10-08 |
| El perfil V1 vive en Firestore `users/{uid}` con username, email, age, phone, profileRole, comuna, avatar y aceptación de normas | `AuthContext.jsx` (`createUserProfile`) |
| El comentario que dice “Firebase hashea con bcrypt” es **falso** | `AuthContext.jsx:726`; Firebase usa scrypt modificado |

### 2.2 Lo que es `UNKNOWN`

| Dato | Estado | Por qué |
|---|---|---|
| Número total de identidades Firebase | **UNKNOWN** | No se usó la credencial de administración de Production |
| Cuántas son anónimas | **UNKNOWN** | Requiere export |
| Cuántas están `disabled` | **UNKNOWN** | Requiere export |
| Distribución de `emailVerified` | **UNKNOWN** | Requiere export |
| Proveedores realmente habilitados en consola | **UNKNOWN** | El código no prueba la configuración del proyecto |
| Cuentas sólo teléfono / sólo OAuth | **UNKNOWN** | Requiere export y `providerUserInfo` |
| Versiones de hash por usuario | **UNKNOWN** | Requiere export (`version`) |
| Último login / fecha de alta | **UNKNOWN** | Requiere export (`lastLoginAt`, `createdAt`) |
| Plan/rol del operador para exportar hashes | **UNKNOWN** | Requiere consola y autorización |

### 2.3 Por qué la credencial que está en el repo no resuelve el inventario

- La credencial de administración de Firebase presente en el repo pertenece a **`qa-gay-page`**,
  no a `chat-gay-3016f` (auditoría unificada de credenciales).
- Una lectura de Firestore `/users` con esa credencial devuelve **403**.
- No existe un export de Auth en el repo.
- El proyecto Supabase tiene secretos de servidor `FIREBASE_CLIENT_EMAIL`,
  `FIREBASE_PRIVATE_KEY`, `FIREBASE_PROJECT_ID`, pero **no se usan para identidad** y no
  certifican que sean del proyecto correcto.

**Consecuencia:** cualquier cifra de “cuántos usuarios hay” sería inventada. El primer insumo
del migrador es un export Auth del proyecto correcto, con autorización del owner.

### 2.4 Qué debe contener el export (campos, no valores)

`firebase auth:export` en JSON incluye, por usuario: `localId`, `email`, `emailVerified`,
`passwordHash`, `salt`, `version`, `providerUserInfo`, `displayName`, `photoUrl`, `disabled`,
`metadata` (`creationTime`, `lastSignInTime`), `phoneNumber`, `customAttributes`, `tenantId`,
`lastLoginAt`, `createdAt`, `lastRefreshAt`. El campo de hash es **opcional** y exige rol
**Editor u Owner**; los parámetros de hash se leen en la consola
(Authentication → Users → menú → “Password hash parameters”): `base64_signer_key`,
`base64_salt_separator`, `rounds`, `mem_cost`. Son **sensibles**.

No se encontró en las fuentes revisadas un requisito de plan Blaze para exportar hashes; la
documentación sí exige el rol Editor/Owner. **Verificar en la consola del proyecto antes de
prometer transparencia.**

---

## 3 · Migración de contraseñas

### 3.1 Mecanismo exacto (sin mostrar hashes)

1. Exportar Auth del proyecto correcto con un operador **Owner/Editor**.
2. Copiar los **parámetros de hash** del proyecto desde la consola.
3. Por cada usuario registrado con hash scrypt, crear el usuario en Supabase con la **Admin
   API** (`POST /auth/v1/admin/users` / `auth.admin.createUser`) enviando:
   - `email`
   - `password_hash` con el formato `$fbscrypt$v=…,n=…,r=…,p=…,ss=…,sk=…$<sal>$<hash>`.
     Los parámetros `ss`/`sk`/`n`/`r` salen de la consola; la sal y el hash son por usuario.
   - `email_confirm` según la decisión de §3.5.
   - `app_metadata.firebase_uid` (espejo del mapa) y `user_metadata` con el perfil legacy
     aprobado.
4. Escribir la fila del mapa UID→UUID.
5. Verificar login con una cuenta de prueba controlada, no con contraseñas reales de usuarios.

**No viaja la contraseña en claro. No se necesita un bridge de Firebase en runtime. No se
modifica Firebase.**

### 3.2 Compatibilidad

| Afirmación | Estado | Evidencia |
|---|---|---|
| Firebase exporta hashes scrypt con Editor/Owner | `DOCUMENTADO` | `firebase.google.com/docs/cli/auth` (campo Password Hash: “requires Editor or Owner role”) |
| Supabase acepta hashes Firebase scrypt | `DOCUMENTADO` | Guía oficial de migración Firebase→Supabase; `password_hash` acepta scrypt de Firebase |
| El GoTrue del proyecto lo soporta | `MEDIDO` | `GET /auth/v1/health` → **GoTrue v2.197.0**; `$fbscrypt$` soportado desde v2.162.0 |
| La versión del proyecto es suficiente | `MEDIDO` | 2.197.0 > 2.162.0 |
| Todos los hashes son scrypt | `UNKNOWN` | Depende de `version` por usuario |
| Los parámetros de hash están disponibles | `UNKNOWN` | Requiere consola/owner |
| La política de contraseñas de Supabase acepta el hash importado | `INFERIDO` | El import no re-valida fuerza en el login; la política aplica a alta/cambio, no a verificación de hash |

### 3.3 Corrección de una premisa obsoleta del repo

Varios documentos afirman “las contraseñas de Firebase no son exportables (hash propietario)”.
**Esa premisa es falsa para el caso scrypt:** Firebase exporta `passwordHash` + `salt` +
`version` a un caller con Editor/Owner, y Supabase acepta el formato. La conclusión anterior
probablemente venía de la ausencia de credencial, no de una imposibilidad técnica. Hay que
corregir esos documentos antes de que se usen para decidir.

También es falsa la afirmación de `AuthContext.jsx:726` de que Firebase usa bcrypt.

### 3.4 Qué fuerza una recuperación de contraseña (subconjunto)

- Cuenta anónima que nunca vinculó email: no hay contraseña que migrar; debe **registrarse**.
- Cuenta sólo OAuth: no hay contraseña; habilitar el proveedor o definir una contraseña por
  recuperación.
- Cuenta sólo teléfono: no hay email; phone auth o soporte manual.
- `passwordHash` ausente o `version` no scrypt: no es portable a `$fbscrypt$`; reset.
- Parámetros de hash ausentes/incorrectos: todos los hashes de ese lote fallarían; reset.
- `disabled: true`: no es un reset; es ban o skip.
- Colisión de email con un usuario Supabase preexistente: no es reset automático; cuarentena.

### 3.5 Decisión de confirmación de email

Production tiene `mailer_autoconfirm:false` (`MEDIDO`). La Admin API permite `email_confirm:true`,
que marca el correo como confirmado sin enviar nada.

| Política | Efecto | Riesgo |
|---|---|---|
| `email_confirm=true` para cuentas con hash | El usuario entra de inmediato con su contraseña | Un correo no verificado en Firebase sigue sin verificarse; no se envía email |
| `email_confirm = emailVerified` | Los no verificados deben confirmar antes de entrar | Bloquea el login de cuentas con correo viejo; envía correos; puede perder usuarios |
| `email_confirm=false` para todos | Nadie entra hasta confirmar | Reset masivo de facto; no recomendado |

**Recomendación:** `email_confirm=true` **sólo** para cuentas con hash scrypt y correo, para
preservar la continuidad; registrar `legacy_email_verified` en metadata y exigir verificación
antes de acciones sensibles (cambio de contraseña, borrado, reclamo de contenido). Es una
decisión de owner, no una verdad técnica.

### 3.6 Política de contraseñas y filtraciones

El login con hash no obliga a cambiar la contraseña. Si el proyecto activa protección de
contraseñas filtradas, aplica en alta/cambio, no en la verificación de un hash existente
(`INFERIDO`). Un usuario con contraseña débil seguirá entrando hasta que la cambie. Recomendación:
no bloquear el login; avisar y ofrecer cambio tras la ventana.

---

## 4 · Mapa UID → UUID

### 4.1 Por qué es obligatorio

Todo el destino V2 usa UUID de Supabase: `profiles.id = auth.users.id`, `messages.author_id`,
`opin_posts.author_id`, `media_objects.owner_id`, `private_messages.sender_id`. Sin mapa, no hay
forma de saber qué UUID corresponde a qué UID histórico, y cualquier reimportación crearía
duplicados o perdería autoría.

### 4.2 Dos mapas y ninguna autoridad

| Mapa | Forma viva | Filas | Problema |
|---|---|---|---|
| `public.user_migration_map` | `legacy_provider`, `legacy_uid`, `supabase_user_id`, `migration_status`, `source_collection`, `last_error`, `imported_at`, `verified_at`, `created_at`, `updated_at` (10 columnas) | **0** | Sin DDL documentado en el repo; PK/UNIQUE/índices no medidos; FK viva a `auth.users ON DELETE CASCADE` |
| `public.auth_identity_links` | `firebase_uid`, `supabase_user_id`, `email_normalized`, `mapping_type`, `created_at`, `updated_at` (6 columnas) | **2**, ambas `new_supabase` | No hay regla de precedencia; guarda correo normalizado (PII); policy `false` para cliente |

El DDL del repo para `user_migration_map` **no describe** la tabla viva:

| Repo | Live |
|---|---|
| `firebase_uid` PK | `legacy_provider` + `legacy_uid` |
| `supabase_user_id uuid unique references profiles(id) on delete set null` | FK a `auth.users(id) on delete cascade` |
| `migration_method`, `last_error_code` | `source_collection`, `last_error`, `verified_at` |

**No se puede gobernar el import con las migraciones del repo.** Hay que certificar la tabla
viva y decidir si se corrige el repo, la tabla, o ambas.

### 4.3 Estado de acceso

- `user_migration_map`: RLS **habilitada**, **0 policies**. Los grants de tabla a `anon` y
  `authenticated` son amplios (incluido `SELECT`/`INSERT`/`UPDATE`/`DELETE`), pero **hoy no
  abren nada** porque RLS no tiene ninguna policy permisiva. Es **superficie latente**, no una
  fuga activa. Aun así, deben revocarse antes de que la tabla contenga datos.
- `auth_identity_links`: policy `false` para `anon`/`authenticated`; acceso sólo
  `service_role`/`postgres`. Correcto.
- `service_role` tiene `BYPASSRLS`; el mapa es, en la práctica, servidor-only. La clave
  `service_role` no puede estar en el cliente.

### 4.4 Propiedades que el mapa debe cumplir antes de escribir

1. **1:1 real:** único `(legacy_provider, legacy_uid)` y único `supabase_user_id`; ninguna fila
   puede apuntar a dos UUID ni un UUID a dos UIDs.
2. **FK no destructiva:** `ON DELETE SET NULL` o tombstone; **nunca** `CASCADE`. Borrar una
   cuenta no debe borrar la evidencia del vínculo histórico.
3. **Servidor-only:** RLS sin policies de cliente + `REVOKE` de grants a `anon`/`authenticated`;
   sin vistas públicas; sin `SELECT` en el cliente.
4. **Estado explícito:** `pending`, `imported`, `linked`, `recovery_required`, `skipped`,
   `error`; `last_error` con código; `verified_at`; `source_collection`.
5. **Idempotencia:** la clave es `(legacy_provider, legacy_uid)`; reintentar no crea un segundo
   usuario.
6. **Metadatos espejo:** `app_metadata.firebase_uid` en el usuario de Supabase para
   reconciliación si el mapa queda `pending`.
7. **Backup + checksum:** copia del mapa antes/después del lote; SHA-256 del manifiesto.
8. **Sin PII innecesaria:** no guardar email en el mapa si no hace falta; si se guarda, tratarlo
   como PII y no exponerlo.

### 4.5 Algoritmo de importación idempotente (propuesto, no ejecutado)

```
para cada usuario del export:
  fila = map.get(provider='firebase', uid)
  si fila.status in ('imported','linked') y fila.uuid != null: continuar
  si fila.status == 'pending' y fila.uuid == null:
      existente = auth.buscar_por_app_metadata('firebase_uid', uid)
      si existente: map.completar(uid, existente.id); continuar
  si auth.existe_email(email): map.marcar('error','EMAIL_CONFLICT'); cuarentena; continuar
  si usuario.disabled: map.marcar('skipped','DISABLED') o crear baneado; continuar
  si usuario.anonimo o sin hash: map.marcar('skipped','NO_CREDENTIAL'); continuar
  u = auth.admin.createUser({email, password_hash, email_confirm, app_metadata, user_metadata})
  map.upsert(uid, u.id, 'imported', verified_at=now)
  verificar que existe profiles(u.id); si no, reparar y marcar
```

La búsqueda por `app_metadata` requiere una lectura administrativa (SQL read-only o listado de
usuarios). No se implementó en este gate.

### 4.6 Para qué **no** se puede usar el mapa

- **No** para vincular automáticamente autores históricos de OPIN a cuentas. La decisión de
  producto es representación de archivo, no recuperación de identidad
  (`V2_PRODUCT_OPIN_LEGACY_ESENCIAS_AND_HIDDEN_SURFACES_SPEC_R1.md`, reglas 10–11).
- **No** para “reclamar” una cuenta con sólo el UID. El UID es público en OPIN; el UID no es
  prueba de identidad.
- **No** para matching por email solamente. El email puede haber cambiado o estar pre-hijacked.
- **No** para exponer en una vista, API o perfil público. La relación UID↔UUID es un dato
  seudonimizador.

### 4.7 Matriz de superficies

| Superficie | Clave legacy | Clave V2 | Puente hoy | Riesgo |
|---|---|---|---|---|
| Cuenta Auth | Firebase UID | Supabase UUID | **No existe** (mapa 0 filas) | **ALTO** |
| Perfil | Firestore `users/{uid}` (doc ID = UID) | `profiles.id` UUID | **No existe** export/mapeo | **ALTO** |
| Chat público histórico | `messages.userId` (UID) | `messages.sender_uid` (text) + `username_snapshot`; `author_id` nullable en live | `sender_uid` existe; import y fallback de nombre no certificados | **MEDIO** |
| Chat privado histórico | `private_messages.senderId` (UID) | `private_messages.sender_id` UUID **NOT NULL** | **No existe**; requiere UUID | **ALTO si se importa** |
| OPIN posts/comentarios | `userId` UID | `opin_posts.author_id` / `opin_comments.author_id` UUID **NOT NULL** FK `auth.users` | **No existe**; sin `legacy_author_id` | **ALTO** |
| OPIN likes/reacciones/saves/follows | UID en `likedBy`/`reactions` | `user_id` UUID | **No existe** | **ALTO** |
| Media | Ruta Firebase Storage por UID | `media_objects.owner_id` UUID | **No existe** | **MEDIO** |
| Premium/rol/sanciones | Campos de Firestore `users` | `profiles.is_premium`/`role`/`verified` (protegidos por trigger) | **No existe** field map | **ALTO** |
| Notificaciones | `public.users(id)` legacy | `notifications.user_id` FK a `public.users(id)` | **No** hay trigger que cree `public.users` | **ALTO** (dependencia) |

**Lectura:** el mapa resuelve la **cuenta**, no la autoría histórica. Para OPIN, la solución
correcta no es crear 307 identidades, sino un modelo de archivo con `legacy_author_id` opaco y
snapshots; ese modelo **no está aplicado**.

---

## 5 · Duplicados e integridad

### 5.1 Tipos de duplicado que hay que resolver

| Caso | Ejemplo | Trato propuesto |
|---|---|---|
| Mismo correo en Firebase y en Supabase | Uno de los 4 usuarios preexistentes | Cuarentena; no adoptar; OTP/prueba; no borrar |
| Misma persona con dos cuentas Firebase | Invitado + registrado, o dos correos | No fusionar; el usuario elige; soporte |
| Invitado vinculado a email | `linkWithCredential` | Es un registrado; migra normal |
| OAuth + password | Misma persona, dos providers | Importar password si existe; no duplicar |
| Sólo teléfono | Sin email | Skip o phone auth; no inventar email |
| `disabled` | Cuenta sancionada | Ban o skip; nunca activo |
| Cuenta Firebase borrada, contenido vivo | OPIN/chat huérfano | Archivo; no crear cuenta |
| `auth.users` sin `profiles` | Trigger falló | Reparar antes de importar |
| `profiles` sin `auth.users` | FK impediría; verificar | No debería existir; auditar |
| Username duplicado | `profiles_username_lower_idx` único | Sanitizar; sufijo determinista; no abortar el lote |
| Email con mayúsculas/espacios | `A@x` vs `a@x` | Normalizar para comparar; no para vincular |
| `+alias` | `a+x@x` vs `a@x` | No colapsar; pueden ser cuentas distintas |

### 5.2 Los 4 usuarios Supabase preexistentes

`PREEXISTING_UNKNOWN` (`MEDIDO`, 2026-10-30): 4 usuarios en `auth.users`, 4 filas en
`profiles`; la correspondencia 1:1 **no está verificada**. No se conoce dueño, fecha ni
contenido. Reglas: **no borrar, no migrar, no adoptar, no usar para QA**. Si un correo de
Firebase coincide, el import **no** puede apropiarse de esa cuenta; se marca conflicto y se
aísla.

### 5.3 `auth_identity_links`

2 filas, ambas `new_supabase` (`MEDIDO`, OpenAPI 2026-10-31). No son vínculos legacy; no
resuelven el problema. Guardan `email_normalized` (PII). Hay que decidir si el mapa canónico es
`user_migration_map`, `auth_identity_links`, o ambos con precedencia escrita. **No hacer
doble escritura sin transacción.**

### 5.4 Restricciones que pueden romper el lote

- `profiles.username` tiene índice único sobre `lower(username)`; un username duplicado o de
  longitud <2 aborta el insert del trigger.
- El trigger del repo usa un username por defecto `Usuario_<8 chars>`; colisiones posibles.
- `profiles.email` no tiene índice único en el repo; la unicidad real está en `auth.users`.
- `profiles` live tiene 23 columnas y **no** tiene `email` ni
  `community_policy_accepted_at` (OpenAPI 2026-10-31); el trigger del repo las escribe.
- `OPIN.author_id NOT NULL` y `private_messages.sender_id NOT NULL` impiden importar contenido
  histórico sin identidad.

### 5.5 Cascadas

| FK | Efecto | Riesgo |
|---|---|---|
| `profiles.id → auth.users(id) ON DELETE CASCADE` | Borrar Auth borra perfil | Pérdida de perfil |
| `messages.author_id → profiles(id) ON DELETE CASCADE` (repo) | Borrar perfil borra mensajes | Pérdida de chat |
| `opin_posts.author_id → profiles(id) ON DELETE CASCADE` (repo) | Borrar perfil borra OPIN | Pérdida de patrimonio |
| `user_migration_map.supabase_user_id → auth.users ON DELETE CASCADE` (live) | Borrar Auth borra el vínculo legacy | Pérdida de trazabilidad |
| `auth_identity_links` (policy cerrada) | Sin cascada observada | Menor |

**Regla:** no borrar ningún usuario Auth durante la migración. Los duplicados se cuarentenan, no
se eliminan. Si en el futuro se borra, el mapa debe sobrevivir (`SET NULL`/tombstone).

---

## 6 · Experiencia de migración

| Estrategia | Cómo entra el usuario | ¿Cambia contraseña? | Continuidad | Complejidad / riesgo | Veredicto |
|---|---|---|---|---|---|
| **A. Importación transparente de hashes** | Email + contraseña de siempre | **No** | **Alta** | Export + parámetros + trigger + custodia de secretos | **Recomendada para registrados con hash** |
| **B. Reset forzado para todos** | Pide reset, define nueva | **Sí** | Baja | Email, soporte, lockout | No recomendada |
| **C. Primer login por claim** | Prueba email/OTP, crea/vinculea | Depende | Media | Pre-hijack, enumeración, flujo nuevo | Sólo para el subconjunto sin hash, con cuidado |
| **D. Bridge perezoso Firebase→Supabase** | Firebase valida y se canjea sesión | No | Media | Firebase sigue autoridad; Admin SDK; endpoint; no existe | **No** (choca con el corte) |
| **E. Re-registro (diseño aprobado actual)** | Crea cuenta nueva | No aplica | **Nula** | Colisiones; pierde premium/perfil/histórico | **No** si se exige continuidad |
| **F. Híbrido A + C/B** | A para hash; C/B para el resto | Sólo subconjunto | **Alta** | Dos caminos, copy claro | **Recomendada** |

**Recomendación:** **F**. Importación transparente para registrados con hash scrypt; recuperación
por OTP/reset sólo para el subconjunto sin hash; anónimos no migran como cuenta; contenido
histórico se conserva como archivo. Sin bridge en runtime, sin primer-login-claim por UID, sin
merge automático.

**Lo que ve la persona (copy propuesto, no aprobado):**

- Registrado con hash: “Entra con tu email y contraseña de siempre.”
- Subconjunto sin hash: “Para recuperar tu cuenta, verifica tu email.”
- Invitado: “Tu cuenta de invitado no se migra; tu contenido histórico queda como archivo.
  Crea una cuenta para participar.”
- Conflicto: mensaje genérico + soporte; no revelar si el correo existe.
- `disabled`: “Cuenta no disponible”; soporte.
- Tras entrar: la incorporación V2 (edad/normas) puede seguir siendo obligatoria. **Login no es
  elegibilidad**; no auto-aceptar normas V1 como normas V2 sin decisión legal.

---

## 7 · Seguridad

### 7.1 Matriz de ataques y controles

| Vector | Escenario | Control |
|---|---|---|
| **Pre-hijack** | Un atacante registra el correo de la víctima en Supabase antes del import | Nunca adoptar usuarios preexistentes; cuarentena; OTP; no sobrescribir |
| **Email-only matching** | El atacante cambia el correo en Firebase al de la víctima | Congelar cambios; mapear por UID, no por email; exigir contraseña/OTP |
| **UID claim** | El UID es público en OPIN; alguien lo usa para reclamar la cuenta | El UID no es prueba; autenticar; mapa privado; sin claim por UID |
| **Doble import** | Reintento crea dos usuarios para el mismo UID | Clave idempotente; `app_metadata`; estado `pending`/`imported` |
| **Doble mapping** | Dos UIDs al mismo UUID o viceversa | UNIQUE `(provider,uid)` y `supabase_user_id`; abortar y cuarentena |
| **Hash leak** | Robo del export o de los parámetros | Cifrado en reposo, acceso mínimo, sin repo/chat, borrado, rotación |
| **Service role leak** | Clave privilegiada en cliente | Servidor-only; rotar; el repo ya tiene historial de exposición |
| **Disabled re-enable** | Cuenta sancionada entra como activa | Ban o skip; nunca `email_confirm` + activo |
| **Cascade delete** | Borrar un duplicado destruye contenido | No borrar; FK `SET NULL`; tombstone |
| **Map exposure** | Vista/API pública revela UID↔UUID | Sin policies de cliente; `REVOKE`; sin vistas |
| **Profile enumeration** | 307 perfiles históricos expuestos | No crear placeholders; corregir RLS de `profiles` |
| **Session fixation** | Refresh token de la ventana sobrevive al rollback | Revocar sesiones; TTL corto; no reutilizar tokens |
| **Reset abuse** | Enumeración/abuso de recuperación | Rate limit; respuestas genéricas; propiedad del correo |
| **Legal** | Aceptación V1 no equivale a V2 | No auto-aceptar; recibo V2; revisión legal |

### 7.2 Propiedad del correo

La app **no** envía verificación de email y `firestore.rules` no exige `email_verified`. La
migración no puede asumir que el correo está verificado. `email_confirm=true` preserva el login
pero no prueba propiedad. Para acciones sensibles (cambio de contraseña, borrado, reclamo de
contenido histórico), exigir verificación/OTP. Es una decisión de owner.

### 7.3 Idempotencia y unicidad

- La importación debe ser **re-ejecutable** sin duplicar: `(legacy_provider, legacy_uid)` es la
  clave; el estado `imported`/`linked` con UUID no se vuelve a crear.
- Si el proceso muere entre crear el usuario y escribir el mapa, `app_metadata.firebase_uid`
  permite reconciliar; no crear un segundo usuario.
- Si el mapa no tiene UNIQUE reales, **no escribir** hasta añadirlos.
- El mapa no debe permitir que un UID se reasigne a otra cuenta; la fila es inmutable salvo
  estado/error/verified_at.

### 7.4 Custodia de secretos

El export de Auth con hashes es **equivalente a una base de contraseñas**. Los parámetros
`sk`/`ss` son secretos del proyecto. Requisitos mínimos:

- Guardar fuera del repo, cifrado, con acceso nominal y log.
- No enviarlo por chat, email, issue, PR ni captura de pantalla.
- No incluirlo en el build ni en variables `VITE_*`.
- Borrar el export y los parámetros tras la importación, según retención aprobada.
- Rotar la credencial de administración y la `service_role` si hubo exposición.
- No registrar hashes en logs; los errores deben llevar código, no contenido.

### 7.5 Privacidad de los UID

Los UID de Firebase son **públicos** en OPIN (`userId` en posts/comentarios; `likedBy` en 77
posts). Si el mapa UID→UUID se filtra, se puede cruzar contenido histórico con cuentas actuales
y deanonimizar autores. Por eso:

- El mapa es servidor-only.
- No se muestran UIDs ni el UUID opaco en la capa de presentación.
- No se vincula automáticamente autor histórico ↔ cuenta.
- La representación de archivo usa un `legacy_author_id` aleatorio, no el UID.

---

## 8 · Diseño de ejecución propuesto (no ejecutado)

> Nada de esta sección se ejecutó. Es el plan que el supervisor podría autorizar después de
> resolver los P0.

### Fase 0 — Autorización y decisiones

- Derogar o confirmar `PASSWORD_MIGRATION_FORBIDDEN` (decisión de owner; ver §9 P0-11).
- Aprobar la estrategia híbrida, la política `email_confirm`, el trato de `disabled`, la
  retención del export y el field map de perfiles.
- Nombrar un operador Owner/Editor y un custodio de secretos.

### Fase 1 — Export y congelación

- Congelar altas/cambios de email/contraseña en Firebase durante la ventana.
- Exportar Auth JSON + parámetros de hash, y Firestore `users` (perfiles).
- Registrar conteos, SHA-256 del export y del manifiesto; cifrar; acceso mínimo.
- **No** copiar el export al repo.

### Fase 2 — Preflight del destino (read-only)

- Certificar columnas/constraints/índices/FKs/policies/grants de `user_migration_map`,
  `auth_identity_links`, `profiles`.
- Certificar el trigger `on_auth_user_created_profile` / `handle_new_user_profile` y su
  comportamiento ante username duplicado y columnas ausentes.
- Certificar `auth.users` ↔ `profiles` 1:1, RLS de `profiles`, y la anon key desplegada.
- Medir GoTrue y confirmar `$fbscrypt$`.

### Fase 3 — Manifiesto y decisiones por cuenta

- Clasificar: registrado con hash / registrado sin hash / anónimo / OAuth-only / phone-only /
  disabled / duplicado / colisión.
- Detectar duplicados y colisiones con los 4 preexistentes; cuarentena.
- Mapear perfiles Firestore → `profiles` con allowlist; no auto-otorgar `role`, `verified`,
  `is_premium` ni aceptación legal.
- Inventariar autores OPIN/chat; decidir archivo, no cuentas.

### Fase 4 — Dry-run desechable

- Levantar un Supabase local/efímero (Postgres 17 + GoTrue de la misma versión).
- Importar un export **anonimizado/sintético** con el mismo shape.
- Verificar: login con hash, trigger, perfil, mapa, idempotencia, rollback, errores.
- No usar Production ni QA canónico como conejillo.

### Fase 5 — Correcciones de esquema aprobadas

- Alinear `user_migration_map` (columnas, UNIQUE, FK `SET NULL`, grants).
- Decidir autoridad frente a `auth_identity_links`.
- Corregir el trigger/`profiles` para que el alta no falle.
- Añadir `legacy_author_id`/snapshot/`author_id` nullable para OPIN, o aprobar otra vía.
- Corregir RLS de `profiles` antes de importar perfiles.
- **No** ejecutar en este gate.

### Fase 6 — Importación por lotes

- Crear usuarios con `password_hash`, `email_confirm`, `app_metadata`, `user_metadata`.
- Escribir mapa en el mismo job; estado `pending` → `imported`.
- `disabled` → ban/skip; anónimos → skip; colisiones → cuarentena.
- Reintentos con backoff; lotes pequeños; log sin secretos.
- **No** enviar emails ni reset en esta fase salvo autorización explícita.

### Fase 7 — Verificación

- Conteos: export vs creados vs mapa vs perfiles; diferencias explicadas.
- 1:1 `auth.users` ↔ `profiles`; 0 huérfanos.
- Login de cuentas de prueba controladas; no contraseñas reales.
- Idempotencia: re-ejecutar el job no crea duplicados.
- OPIN/chat: autores de archivo, no cuentas; snapshots estables.
- Media: sólo si se importó; ownership correcto.

### Fase 8 — Cutover y no-retorno

- Cambiar el build a Supabase Auth (`VITE_AUTH_PROVIDER=supabase` en el árbol que corresponda),
  con anon key válida y callbacks.
- Mantener Firebase en solo lectura mientras dure la ventana; no borrar.
- Declarar el punto de no-retorno: después del primer usuario Auth + contenido, el rollback no
  devuelve la identidad; sólo preserva datos.
- Revocar sesiones/tokens de la ventana si aplica.

### Fase 9 — Cierre

- Borrar el export y parámetros según retención.
- Rotar credenciales usadas.
- Publicar el informe de importación con conteos, errores y mapa de checksums.
- Dejar el mapa y los backups inmutables.

### Lo que **no** se debe hacer

- Insertar directamente en `auth.users` (saltarse GoTrue).
- Guardar contraseñas en claro, hashes en el repo o en logs.
- Vincular por email solamente, o reclamar por UID.
- Crear 307 cuentas/perfiles placeholder para OPIN.
- Borrar duplicados o usuarios preexistentes.
- Hacer doble escritura `user_migration_map` + `auth_identity_links` sin transacción/precedencia.
- Exponer el mapa en una vista/API/perfil.
- Importar perfiles antes de corregir RLS.
- Prometer continuidad sin haber exportado los hashes.

---

## 9 · Bloqueadores P0

| ID | Bloqueador | Evidencia | Qué lo cierra |
|---|---|---|---|
| **P0-01** | Inventario Firebase Auth `UNKNOWN`; la credencial del repo es de `qa-gay-page`; Firestore `/users` 403; no hay export | Auditoría unificada de credenciales; sonda Firestore; ausencia de export | Export Auth del proyecto correcto con Owner/Editor |
| **P0-02** | Exportación de hashes sin autorización operativa ni custodia de secretos | Docs Firebase (Editor/Owner); no hay operador/custodia aprobada | Owner/Editor + procedimiento de custodia + retención |
| **P0-03** | `user_migration_map` no listo: 10 columnas live vs 8 repo; 0 filas; PK/UNIQUE/índices no medidos; FK CASCADE; sin autoridad frente a `auth_identity_links` (2 filas `new_supabase`) | OpenAPI 2026-10-31; `CHACTIVO_V2_AF2…`; `a52_freeze_snapshot.json` | Certificar DDL; alinear repo/live; UNIQUE; FK `SET NULL`; precedencia escrita |
| **P0-04** | Trigger de alta no certificado; el repo escribe columnas ausentes en live | `V2_SUPABASE_CHAT_OPIN_IDENTITY_TARGET_READINESS_R1.md:355`; OpenAPI | `pg_get_functiondef`/trigger + prueba de alta en dry-run |
| **P0-05** | OPIN: `author_id NOT NULL` FK `auth.users`; 717 docs, 307 autores, 4 perfiles; sin `legacy_author_id`/snapshot; 18 huérfanos, 77 `likedBy`, 26 teléfonos | `AUDITORIA_OPIN.md`; `VERIFICACIONES_1_7.md`; target readiness §5 | Modelo de archivo (`legacy_author_id` opaco, snapshot, nullable) o decisión alternativa |
| **P0-06** | Perfiles Firestore no exportados/mapeados; `profiles` live no cubre phone/premium/rol/sanciones/aceptación | OpenAPI; `AuthContext.jsx`; `createUserProfile` | Export `/users` + field map aprobado + decisión de entitlements |
| **P0-07** | Cuentas especiales sin estrategia: disabled, phone-only, OAuth-only, anonymous, guest vinculado | Código; Auth config (0 providers); docs | Reglas por tipo + copy + ban/skip |
| **P0-08** | Propiedad del correo/pre-hijack: sin verificación en app; `emailVerified` no exigido; 4 preexistentes `UNKNOWN` | `firestore.rules`; `src/` sin `sendEmailVerification`; recon 2026-10-30 | Política `email_confirm` + OTP + cuarentena + soporte |
| **P0-09** | Duplicados/cascada: sin UNIQUE en `profiles.email`; sin merge; borrar cascadea contenido; mapa FK CASCADE | Migraciones; AF2; live FK | No borrar; UNIQUE de trabajo; `SET NULL`; política de merge |
| **P0-10** | Secretos: export + parámetros equivalen a credenciales; sin cifrado/retención/access log; `service_role`/anon key con historial | Docs; incidentes de credenciales del repo | Custodia, cifrado, borrado, rotación |
| **P0-11** | Conflicto de decisión: autoridad congelada `RE_REGISTER` + `PASSWORD_MIGRATION_FORBIDDEN` vs continuidad transparente | `V2_PRODUCTION_IDENTITY_CUTOVER_CANDIDATE_DESIGN_R1.md:6`; marco de rollback | Derogación/confirmación explícita del owner |
| **P0-12** | Dependencias de runtime: B01 RLS recursión del chat privado; anon key 401; V2 sin registro/login montado | `CHACTIVO_V2_AF2…`; target readiness §1.2; candidato §2 | Corregir B01, clave y montaje; no es identidad pero bloquea el producto |

---

## 10 · Salida requerida

> **Definición de los valores:** `YES` en `FIREBASE_AUTH_EXPORT_FEASIBLE` y
> `PASSWORD_HASH_EXPORT_FEASIBLE` significa **mecanismo documentado y compatible**, no “export
> ejecutado”. `USER_MIGRATION_MAP_READY: PARTIAL` significa “la tabla existe, pero no es usable
> tal como está”. `DUPLICATE_EMAIL_RISK: MEDIUM` es estructural; pasa a **HIGH** en cualquier
> fila que colisione con los 4 usuarios preexistentes.

```text
FIREBASE_AUTH_EXPORT_FEASIBLE: YES
PASSWORD_HASH_EXPORT_FEASIBLE: YES
PASSWORD_HASH_SUPABASE_COMPATIBLE: YES
PASSWORD_RESET_REQUIRED_FOR_ALL: NO
PASSWORD_RESET_REQUIRED_FOR_SUBSET: YES
UID_MAPPING_REQUIRED: YES
USER_MIGRATION_MAP_READY: PARTIAL
REGISTERED_ACCOUNT_STRATEGY: "Importación única de hashes scrypt vía Admin API, UUID aleatorio, email_confirm=true, app_metadata.firebase_uid y mapa service-only; sin bridge runtime; sin merge; requiere derogar PASSWORD_MIGRATION_FORBIDDEN."
ANONYMOUS_ACCOUNT_STRATEGY: "No migrar como cuenta: sin email/password no hay login V2; conservar su contenido como snapshot histórico; los guest ya vinculados a email migran como registrados; claim futuro sólo con evidencia y decisión de owner."
DUPLICATE_EMAIL_RISK: MEDIUM
CHAT_AUTHOR_MAPPING_RISK: MEDIUM
OPIN_AUTHOR_MAPPING_RISK: HIGH
MEDIA_OWNER_MAPPING_RISK: MEDIUM
RECOMMENDED_LOGIN_MIGRATION_STRATEGY: "Híbrido: importación transparente de hashes para registrados; OTP/reset sólo para el subconjunto sin hash; mapa UID→UUID privado y 1:1; congelar Firebase; sin primer-login-claim por UID; sin re-registro si se exige continuidad."
P0_BLOCKERS: ["P0-01 Inventario Firebase Auth UNKNOWN; credencial del repo es de qa-gay-page; Firestore /users 403; sin export.", "P0-02 Exportación de hashes sin autorización operativa ni custodia de secretos; requiere Owner/Editor y parámetros de hash.", "P0-03 user_migration_map no listo: 10 columnas live vs 8 repo, 0 filas, PK/UNIQUE/índices no medidos, FK CASCADE, sin autoridad frente a auth_identity_links.", "P0-04 Trigger de alta no certificado; el repo escribe profiles.email y community_policy_accepted_at, ausentes en live.", "P0-05 OPIN bloqueado: author_id NOT NULL FK auth.users, 717 docs, 307 autores, 4 perfiles, sin legacy_author_id/snapshot.", "P0-06 Perfiles Firestore no exportados/mapeados; profiles live no cubre phone/premium/rol/sanciones/aceptación.", "P0-07 Cuentas disabled/phone-only/OAuth-only/anónimas sin estrategia; 0 providers externos; anónimos sin login V2.", "P0-08 Email ownership/pre-hijack: sin verificación en app; email_confirm es decisión; 4 usuarios Supabase preexistentes UNKNOWN.", "P0-09 Duplicados/cascada: sin UNIQUE en profiles.email, sin merge, borrar cascadea contenido, mapa FK CASCADE.", "P0-10 Secretos: export + hash params equivalen a credenciales; sin cifrado/retención/access log; service_role/anon key con historial.", "P0-11 Conflicto de decisión: RE_REGISTER + PASSWORD_MIGRATION_FORBIDDEN vs continuidad transparente; requiere derogación del owner.", "P0-12 Dependencias de runtime: B01 RLS recursión del chat privado, anon key 401, V2 sin registro/login montado."]
FIREBASE_CHANGED: NO
SUPABASE_CHANGED: NO
USERS_CREATED: 0
EMAILS_SENT: 0
PASSWORDS_CHANGED: 0
DEPLOY: NO
VERDICT: V2_FIREBASE_AUTH_TO_SUPABASE_IDENTITY_MIGRATION_AUDIT_R1_COMPLETE
```

---

## 11 · Veredicto y stop

**La auditoría está completa; la ejecución está bloqueada.** Se respondió el “cómo” técnico y se
midió el estado del destino. No se ejecutó ninguna migración, no se creó ningún usuario Auth, no
se envió ningún correo, no se cambió ninguna contraseña, no se modificó Firebase ni Supabase y
no se desplegó nada.

**Lo que falta para pasar de auditoría a ejecución** es, en orden: autorización/derogación de la
decisión de migración de contraseñas; export real con hashes y parámetros; certificación del
mapa y del trigger; export/field map de perfiles; modelo de archivo OPIN; y corrección de las
dependencias de runtime (B01, anon key, montaje de auth V2). Sin esos insumos, cualquier import
sería una promesa, no una migración.

**VEREDICTO: `V2_FIREBASE_AUTH_TO_SUPABASE_IDENTITY_MIGRATION_AUDIT_R1_COMPLETE`**

**STOP.** No se ejecuta la migración de usuarios. No se crean Auth users. No se envían resets.
Se espera decisión del supervisor.

---

## Apéndice A · Índice de evidencia

| Artefacto | Uso |
|---|---|
| `V2_SUPABASE_CHAT_OPIN_IDENTITY_TARGET_READINESS_R1.md` | OpenAPI/conteos 2026-10-31: 10 columnas de `user_migration_map`, 6 de `auth_identity_links` (2 filas), 23 de `profiles`, trigger no observable, divergencia repo↔live |
| `V2_PRODUCTION_IDENTITY_SUPABASE_READONLY_RECON_R1.md` | 4 usuarios Auth, 4 perfiles, 31 tablas, GoTrue vivo, 0 lectores/escritores del mapa |
| `V2_PRODUCTION_IDENTITY_CUTOVER_CANDIDATE_DESIGN_R1.md` | Autoridad `RE_REGISTER` + `PASSWORD_MIGRATION_FORBIDDEN`; 4 preexistentes `UNKNOWN`; pérdida de premium en re-registro |
| `V2_IDENTITY_CUTOVER_TECHNICAL_FEASIBILITY_AND_ROLLBACK_BOUNDARY_R1.md` | Sin bridge; mapa 0 lectores/0 escritores; grants latentes; frontera de no-retorno |
| `CHACTIVO_V2_AF2_FINAL_PHYSICAL_RECONCILIATION_REPORT.md` | 10 columnas/4 índices/0 policies del mapa; RLS en 30 tablas; FK y cascadas; B01 |
| `tests/fixtures/ch01-a52-remote-schema.json` | Columnas live del mapa y de `auth_identity_links` |
| `a52_freeze_snapshot.json` | Grants `anon`/`authenticated`/`service_role` del mapa |
| `_auditoria_opin_firebase_supabase/AUDITORIA_OPIN.md` | 262/455, 2 filas `auth_identity_links`, fuga de `profiles`, PII |
| `_auditoria_opin_firebase_supabase/VERIFICACIONES_1_7.md` | Pruebas RLS/grant; 307 autores; B1 identidad |
| `V2_PRODUCT_OPIN_LEGACY_ESENCIAS_AND_HIDDEN_SURFACES_SPEC_R1.md` | Autoría de archivo, `legacy_author_id` opaco, no vinculación automática |
| `supabase/migrations/202608270001_identity_profiles.sql` | `profiles`, `user_migration_map`, trigger del repo |
| `supabase/migrations/202608270002_chat_private_moderation.sql` | `messages.author_id`, `private_messages.sender_id` NOT NULL |
| `supabase/migrations/202608270003_opin_baul_media.sql` | `opin_posts.author_id`/`opin_comments.author_id` NOT NULL, `media_objects.owner_id` |
| `src/contexts/AuthContext.jsx` | Login, registro, anonimato, link de invitado, perfil Firestore |
| `src/services/supabaseAuthService.js` | `signUp`, `signIn`, `resetPassword` |
| `src/config/supabase.js` | `isSupabaseAuthEnabled()` / `isSupabaseOpinEnabled()` |
| `firestore.rules` | `isRegistered()` excluye anonymous; sin `email_verified` |

## Apéndice B · Fuentes externas

- Firebase — `auth:import` / `auth:export`, campo Password Hash y rol Editor/Owner:
  <https://firebase.google.com/docs/cli/auth>
- Supabase — guía de migración Firebase Auth → Supabase:
  <https://supabase.com/docs/guides/platform/migrating-to-supabase/firebase-auth>
- Supabase Auth — `AdminUserAttributes` (`password_hash`, `email_confirm`):
  <https://supabase.com/docs/reference/javascript/types/admin-user-attributes>
- Supabase Auth — soporte `$fbscrypt$` desde v2.162.0:
  <https://github.com/supabase/auth/releases/tag/v2.162.0>

## Apéndice C · Preflight read-only para el owner (no ejecutado)

> Estas consultas **sólo leen catálogo**. No se ejecutaron en este gate; no hay canal SQL. El
> owner puede pegarlas en el SQL Editor de Production y entregar el resultado sin filas de
> negocio ni secretos.

```sql
-- 1. Columnas de las tres tablas de identidad
select table_name, ordinal_position, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in ('user_migration_map','auth_identity_links','profiles')
order by table_name, ordinal_position;

-- 2. Constraints (PK, UNIQUE, FK, CHECK)
select conrelid::regclass as tabla, conname, contype,
       pg_get_constraintdef(oid) as definicion
from pg_constraint
where conrelid in ('public.user_migration_map'::regclass,
                   'public.auth_identity_links'::regclass,
                   'public.profiles'::regclass)
order by tabla, contype, conname;

-- 3. Índices
select tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in ('user_migration_map','auth_identity_links','profiles')
order by tablename, indexname;

-- 4. Policies y RLS
select c.relname as tabla, c.relrowsecurity as rls, c.relforcerowsecurity as force_rls,
       p.polname, p.polcmd,
       pg_get_expr(p.polqual, p.polrelid) as using_expr,
       pg_get_expr(p.polwithcheck, p.polrelid) as check_expr
from pg_class c
left join pg_policy p on p.polrelid = c.oid
where c.relnamespace = 'public'::regnamespace
  and c.relname in ('user_migration_map','auth_identity_links','profiles')
order by c.relname, p.polname;

-- 5. Trigger y función de alta de perfil
select tgname, tgenabled, pg_get_triggerdef(oid) as definicion
from pg_trigger
where tgrelid = 'auth.users'::regclass
  and not tgisinternal;

select proname, pg_get_functiondef(oid) as definicion
from pg_proc
where proname = 'handle_new_user_profile';

-- 6. Grants de tabla y de función
select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('user_migration_map','auth_identity_links','profiles')
order by table_name, grantee, privilege_type;

select p.proname, coalesce(r.rolname, 'PUBLIC') as grantee, a.privilege_type
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a
left join pg_roles r on r.oid = a.grantee
where n.nspname = 'public' and p.proname = 'handle_new_user_profile';

-- 7. Conteos de identidad (sin leer filas de negocio)
select count(*) as auth_users from auth.users;
select count(*) as profiles from public.profiles;
select count(*) as migration_map from public.user_migration_map;
select count(*) as identity_links from public.auth_identity_links;
```

**Fin del informe.**
