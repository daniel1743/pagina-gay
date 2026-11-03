# CHACTIVO — Mapa de riesgo de migración V1 → V2

**Gate:** `CHACTIVO_V1_TO_V2_MIGRATION_RISK_MAP_R1`
**Modo:** `READ_ONLY / DESIGN_ONLY`
**Fecha:** 2026-10-27
**Base:** `CHACTIVO_V1_LEGACY_BACKEND_ARCHAEOLOGY_R1` (aceptado)

> **Invariantes de este gate, cumplidas:** sin SQL, sin mutación de Firebase, sin
> mutación de Supabase, sin QA, sin Production, sin contratos, sin frontend, sin
> deploy. Nada de lo aquí escrito autoriza una migración real.
> Matriz de detalle: `CHACTIVO_V1_TO_V2_MIGRATION_MATRIX_R1.md`.

---

## 0. Qué es y qué no es este documento

Es la traducción operativa de la arqueología: por cada objeto heredado, **qué
destino tiene** y **qué se rompe si se mueve**. No es un plan de ejecución: no hay
ventanas, no hay fechas, no hay scripts.

**Cifras de partida** (medidas en Gate R1 y verificadas aquí):

| | V1 | V2 (R4) |
|---|---|---|
| Tablas/con colecciones | 58 tablas Supabase + 52 rutas Firestore | **11 tablas** |
| Funciones | 63 SQL + 15 Cloud Functions | 3 |
| Buckets | 4 (+1 público `avatars`) | 5, todos privados |
| Identidad | Firebase Auth **y** Supabase Auth, más 3 tablas puente | Supabase Auth (`profiles.id → auth.users`) |

De las 58 tablas V1: **8 tienen destino en R4**, 2 más tienen diseño en Gate 12
(`private_requests`, `blocks`) y **48 no tienen destino alguno**.

---

## 1. Identidad y autenticación

### 1.1 Hay cinco almacenes de identidad, no uno

| Almacén | Naturaleza | Evidencia |
|---|---|---|
| Firebase Auth (`chat-gay-3016f`) | identidad **activa por defecto** | `.firebaserc`; `VITE_AUTH_PROVIDER` no declarado ⇒ `firebase` |
| `auth.users` (Supabase) | identidad destino | `profiles.id uuid references auth.users(id)` (R4:94) |
| `public.users` (Supabase, **remoto**) | espejo heredado, no está en ninguna migración | `a52_freeze_snapshot.json`; CH-01: `anon` recibe **200** |
| `public.auth_identity_links` (remoto) | tabla de enlaces, sin definición en el repo | snapshot 2026-10-20; `anon` recibe **401** |
| `public.user_migration_map` (migración 001) | mapa `firebase_uid → supabase_user_id`, **0 usos en `src/`** | 001:…; 035 revoca; CH-01 |

> `tarot_cards` aparece también en el snapshot de Production y **no existe en
> ninguna migración ni en `src/`** (0 referencias). Es un objeto remoto de origen
> desconocido.

**Consecuencia:** «migrar identidad» no es mover una tabla. Es decidir cuál de los
cuatro almacenes es la verdad, y qué se hace con los otros tres.

### 1.2 El cambio de UID es el riesgo central, y es inevitable

`profiles.id` **es** el UUID de `auth.users`. Un UID de Firebase (`text`, 28
caracteres) no puede ser esa clave. Por tanto todo objeto propiedad de un usuario
cambia de clave.

| Qué referencia identidad | Cómo | Qué se rompe si se migra mal |
|---|---|---|
| `messages.author_id`, `private_messages.sender_id` | uuid FK | mensajes sin autor o atribuidos a otro |
| `opin_posts.author_id`, `opin_comments.user_id` | uuid FK | **307 autores** del corpus OPIN quedan huérfanos |
| `opin_likes`, `opin_reactions`, `opin_saves`, `opin_follows` | uid/uuid | likes atribuidos a la persona equivocada |
| `baul_cards.user_id` | uuid PK | tarjeta de un usuario en otra cuenta |
| `profile_photo_versions.profile_id` | uuid FK | foto servida desde la cuenta equivocada |
| `blocks`, `reports`, `moderation_actions` | uuid | **una persona bloqueada deja de estarlo** |
| Storage: prefijo `{uid}/` | literal en la ruta | lectura/escritura de media ajena o denegada |
| Firestore: `request.auth.uid == data.userId` en 52 rutas | literal | cualquier objeto escrito bajo reglas V1 deja de ser escribible |

#### Vectores de apropiación de cuenta (`ACCOUNT_TAKEOVER_VECTOR`)

| # | Vector | Por qué funciona | Mitigación conceptual |
|---|---|---|---|
| **T1** | Enumeración por `user_migration_map` | `anon` tiene SELECT (200 en REST, CH-01 §11-F9) y los UID de Firebase son **públicos en el corpus OPIN** (40 UIDs en `likedBy`, 307 autores). Con ambos, el enlace `uid → uuid` es reconstruible por cualquiera. | La tabla **no** debe existir en V2 con lectura de cliente; si existe, `service_role` y sin `select` para `anon`/`authenticated`. |
| **T2** | Pre-hijack por email no verificado | Si el importador crea cuentas Supabase por email sin prueba de propiedad, y alguien ya registró ese email antes con su propia contraseña, el import puede enlazar la cuenta heredada a la cuenta del atacante. | Importar **sólo** con `email_confirm=false` y flujo de reclamo; nunca vincular por email sin verificación. |
| **T3** | Recuperación por email como único puente | Las contraseñas de Firebase **no son exportables** (hash propietario); conservar login exige reset por email ⇒ quien controle el buzón entra. | Aceptar explícitamente que el reset es el mecanismo, o no conservar login (recomendación vigente). |
| **T4** | UID derivado determinista | Derivar el UUID nuevo del UID (`uuid_v5(uid)`) hace el mapeo adivinable a partir de datos públicos de OPIN. | UUID aleatorio generado por `auth.users`; el mapa vive sólo en servidor. |
| **T5** | Duplicados por email | `profiles.email` **no tiene índice único** (verificado en las 39 migraciones): dos cuentas con el mismo email coexisten sin error. | Detección previa obligatoria; la unicidad es decisión de producto, no un `alter table` improvisado. |

> **Ninguno de estos vectores está hoy explotado ni verificado en base real.**
> Se listan porque cualquier diseño de migración que los ignore los activa.

### 1.3 Estados de cuenta y casos límite

| Caso | Cómo se detecta (**consulta no ejecutada**) | Decisión que requiere |
|---|---|---|
| Usuario Firebase sin perfil V1 | `users` Firestore sin fila en `public.profiles` por email | crear perfil mínimo o descartar |
| `auth.users` sin fila en `profiles` | trigger `handle_new_user_profile` falló o estaba deshabilitado | **P0**: alta rota; R4 lo resuelve con `handle_new_user` del Gate 5 |
| Perfil huérfano | `profiles` sin `auth.users` es imposible (FK `on delete cascade`) | ninguno |
| Cuenta duplicada (mismo email, 2 uuid) | agrupar por `lower(email)` con `count(*) > 1` | fusionar, o dejar y avisar |
| Invitado anónimo | Firebase `sign_in_provider == 'anonymous'`; V1 `profiles.is_guest` | ¿se conservan invitados o se descartan? |
| Cuenta con `role` admin | `users.role` ∈ {admin, administrator, superadmin, support} | **¿quién es admin en V2?** R4 no tiene columna de rol |
| Cuenta `verified` / `is_premium` | campos del documento `users` | sin destino en R4 |
| `migration_status = recovery_required` | `user_migration_map` | ¿se intenta recuperar o se deja al usuario re-registrarse? |

**Hallazgo I1 — `OWNER_DECISION`, bloqueante.** El **rol administrativo no tiene
destino en V2**. R4 no tiene `role`, ni tabla de roles, ni claim. Si se corta
Firebase sin decidir esto, no queda administrador alguno.

**Hallazgo I2 — `SECURITY_RISK`, alto.** `a52_restore.sql` (sin seguimiento en git)
concede `delete, insert, maintain, references, select, trigger, truncate, update`
a `anon` **y** `authenticated` sobre **todas** las tablas del snapshot, incluida
`user_migration_map` y `users`. Es exactamente la ACL que el snapshot del
2026-10-20 registra. Si ese script se ha ejecutado o se ejecuta, T1 queda abierto
sin necesidad de ninguna otra condición.

---

## 2. Datos: qué se migra, qué se transforma, qué se reconstruye

Clasificación completa en la **matriz** (`CHACTIVO_V1_TO_V2_MIGRATION_MATRIX_R1.md`).
Resumen por veredicto:

| Estrategia | Dominios representativos |
|---|---|
| **DIRECT_COPY** | catálogo `rooms` (10 filas) |
| **TRANSFORM** | `profiles`, `messages`, `private_messages`, `opin_posts`, `blocks`, fotos, media, solicitudes de privado, Personas (intención), notificaciones (historial) |
| **REBUILD** | `conversations`/`private_chats`, no leídos, presencia, mapa de identidad |
| **DEFER** | `reports`, receipts, `daily_user_limits`, foro, rondas, estados 24 h, tickets, recompensas |
| **DO_NOT_MIGRATE** | `opin_actions`, media OPIN histórica, analítica, rastro de BAÚL, verificación por racha, y los descartes definitivos |
| **OWNER_DECISION** | rol admin, invitados, cuentas/espejo, contactos, `contact_safety_*`, retención, `canReadArchive`, `expiresAt`, interés y notas de Personas, publicidad |
| **VERIFY** | `auth_identity_links`, `tarot_cards` |

El recuento de filas lo hace la propia matriz
(`CHACTIVO_V1_TO_V2_MIGRATION_MATRIX_R1.md`, §H); no se duplica aquí para que no
pueda divergir. Las decisiones del owner ya tomadas están en
`CHACTIVO_V1_TO_V2_CRITICAL_OWNER_DECISIONS_R1.md`.

### 2.1 El corpus OPIN: cifras verificadas

Medido directamente sobre los volcados (no sobre el informe previo):

| Métrica | Valor |
|---|---|
| `opin_posts` | **262** |
| `opin_comments` | **455** |
| Autores únicos en posts | **213** |
| Autores únicos en comentarios | **167** |
| Unión de autores | **307** |
| `imageUrl` no vacío | **0 / 262** |
| Documentos con `expiresAt` | **251 / 262** |
| UIDs únicos en `likedBy` | **40** |
| Documentos que casan patrón de teléfono (regex laxa) | **21** |

Tres hechos que cambian el diseño:

1. **No hay media que rescatar**: `imageUrl` vacío en 262/262. Los avatares son
   `data:`, dicebear o Cloudinary. **La migración de OPIN no depende de Storage.**
2. **Los posts caducan**: 251/262 llevan `expiresAt`. R4 no tiene ese campo. Si se
   importan sin decidir qué significa, se resucitan posts vencidos o se pierde la
   caducidad.
3. **Hay datos personales en el corpus**, legibles hoy sin login: 21 documentos
   casan un patrón de teléfono con una regex laxa; el informe previo identificó
   **3 teléfonos reales** tras revisión manual. Cualquier importación debe
   **redactar antes de escribir**, no después.

> Los volcados (`_auditoria_opin_firebase_supabase/dump_opin_*.json`) **no están
> en git** (hay un `.gitignore` local en esa carpeta). Correcto: no deben estarlo.
> Siguen siendo datos personales en disco.

### 2.2 Lo que no se puede recuperar

- **`opin_actions`** (Firestore): sólo legible por su dueño. Requiere la sesión
  Firebase de cada autor. **Se pierde.** Documentarlo, no intentarlo.
- **`message_receipts` / `private_message_receipts` históricos** de Firestore:
  dependen de datos de entrega que nunca salieron del cliente.
- **Contraseñas Firebase**: hash propietario, no exportable.
- **`userHuellas`** (huella de dispositivo): sin equivalente y escritura
  prohibida al cliente en V1; no hay ruta de exportación documentada.

---

## 3. Storage: de público a privado

### 3.1 Estado real

| V1 | Visibilidad | Límite | Uso en cliente |
|---|---|---|---|
| Firebase `profile_photos/{uid}/**` | **pública** | 100 KB | legacy |
| Firebase `tarjeta_photos/{uid}/**` | **pública** | 150 KB | legacy |
| Firebase `chat_media/rooms/...` | **pública** | 140 KB | legacy |
| Firebase `chat_media/private/...` | participante | 140 KB | legacy |
| Supabase `avatars` | **`public = true`** | — | `getPublicUrl()` ⇒ **URL permanente** |
| Supabase `card-media` | privado | 5 MB | URL firmada 1 h |
| Supabase `chat-public` / `chat-private` | privado | 140 KB | URL firmada 1 h |
| **V2** `profile-original` | privado | 10 MB | **sin SELECT ni DELETE** |
| **V2** `profile-blurred` | privado | 4 MB | sólo por servicio |

Código verificado: `supabaseMediaService.js:62-68` usa `getPublicUrl` **sólo**
para `avatars`; el resto va por `createSignedUrl(path, 3600)`.

### 3.2 Estrategia conceptual `PUBLIC_V1 → PRIVATE_V2`

Sin ejecutar nada:

1. **Inventariar antes de mover.** Listar objetos por prefijo `{uid}/` en
   `avatars` y en las rutas Firebase, y cruzarlos con `profiles.avatar_url`,
   `baul_cards.foto_path/foto2_path`, `messages.media_path`, `opin_posts.image_url`.
   Un objeto sin referencia y una referencia sin objeto son dos problemas distintos.
2. **No borrar el original público: congelarlo.** Un bucket público no se
   «despublica» retroactivamente para quien ya tiene la URL; sólo deja de aceptar
   lecturas nuevas si se cambia la política. El objetivo realista es **no añadir
   exposición nueva** y expirar la vieja.
3. **Copiar a `profile-original` con ruta nueva** derivada del **UUID nuevo**, no
   del UID de Firebase. Conservar la ruta antigua como metadato, nunca como clave.
4. **Generar derivado difuminado** en `profile-blurred` (worker libvips, Gate
   foto) y **marcar `state='ready'` sólo con derivado presente** — la restricción
   `ready_requires_derivative` de R4 lo exige.
5. **Reescribir referencias en una sola pasada** con tabla de traducción
   `ruta_v1 → ruta_v2`; ninguna lectura debe resolver dos esquemas a la vez.
6. **Invalidación de URLs antiguas**: no existe mecanismo retroactivo. Lo único
   honesto es (a) retirar el objeto público cuando la copia privada esté
   verificada, y (b) aceptar que quien ya descargó la imagen la tiene.

### 3.3 Riesgos

| # | Riesgo | Severidad |
|---|---|---|
| S1 | `avatars` público con URL permanente ⇒ el `avatar_url` guardado en `profiles` seguirá resolviendo aunque se cambie la política | Alta |
| S2 | `media_objects.bucket_id` de V1 (`check in ('avatars','card-media','chat-public','chat-private')`) **rechaza** `profile-original`/`profile-blurred` | Alta |
| S3 | Objetos huérfanos (subidos sin fila que los referencie) que nadie notará hasta contar bytes | Media |
| S4 | Copiar antes de tener UUID definitivo obliga a mover dos veces | Media |
| S5 | Firebase `chat_media/private` autoriza leyendo Firestore: si Firestore se congela, deja de servir | Media |

---

## 4. Funcionalidad legacy sin sustrato V2

| Función | Implementación real V1 | Consumidor frontend | Valor para V2 | Dependencia backend | ¿P0? | Veredicto |
|---|---|---|---|---|---|---|
| **presence** | Firestore `roomPresence`, `typing`, `user_activity_state`; SQL `room_presence` + Realtime | `presenceService` (11 guards), `GlobalPrivateChatWindow` | medio: «quién está» | autoridad de servidor **no existe** en ninguna | no | **DEFER**. Contrato promete `presence`; se implementa con `presence_state` de servidor o no se promete. |
| **unreadCount** | Firestore `private_inbox/{conv}` por usuario | `PrivateChatsQuickAccess`, cabeceras | alto | ninguno en R4 | **sí, mínimo** | **REBUILD** derivado (contador por par usuario/conversación), nunca escrito por el cliente. |
| **receipts** | SQL `message_receipts`/`private_message_receipts` (`delivered_at`, `read_at`, `check (read_at is null or delivered_at is not null)`) + Firestore | `messageDeliveryService` | medio | receipt existe en V1, **no en R4** | no | **DEFER** (Gate 14 lo clasificó `CAN_DEFER`). |
| **canReadArchive** | no existe como tal; hay `enforceRoomRetention*` y export admin | — | **desconocido** | ninguno | no | **OWNER_DECISION (D8)**: el campo está en `models.ts` y nadie ha definido qué significa. |
| **ProductRules.rates** | SQL `daily_user_limits` + `increment_my_daily_limit` | límites de composición | alto (anti-abuso) | no en R4 | discutible | **DEFER con deuda explícita**: el contrato promete límites sin tabla. |

> **Regla común:** ninguna de las cinco puede implementarse «como V1». En V1 las
> cuatro primeras las escribe el cliente o dependen de él. En V2 la autoridad es
> el servidor (RPC/Edge) o la funcionalidad no existe.

---

## 5. Seguridad: objetos que no sobreviven sin revisión

| # | Objeto | Clasificación | Acción conceptual |
|---|---|---|---|
| 1 | `grant insert/update/delete … to authenticated` sobre `profiles` (035:133-135) | `REMOVE_BEFORE_V2` | R4 ya no lo concede; no reintroducirlo |
| 2 | `anon` con DML sobre 28 tablas (snapshot 2026-10-20) | `REMOVE_BEFORE_V2` | verificar estado real antes de asumir que se revocó |
| 3 | `a52_restore.sql` | `REMOVE_BEFORE_V2` | script que **restaura** la ACL amplia; no debe existir como vía de ejecución |
| 4 | `user_migration_map` / `users` con `select` para `anon` | `REMOVE_BEFORE_V2` | vector T1 |
| 5 | `public_user_profiles` (`allow read: if true`) | `ISOLATE` | espejo público; sólo snapshots, nunca JOIN a identidad |
| 6 | Firebase Rules con `allow read: if true` en 15 rutas | `REPLACE` | R4 usa RLS + `is_eligible` |
| 7 | `isSuperAdmin()` con email literal | `REMOVE_BEFORE_V2` | identidad de persona en archivo desplegable |
| 8 | `/users/{uid}` escribible por el dueño salvo `role` | `REPLACE` | R4 no tiene campos de insignia |
| 9 | RPC `admin_*` (9) dentro de `public` | `ISOLATE` | separar superficie de administración del esquema de producto |
| 10 | `SECURITY DEFINER` V1 (27 archivos) con `set search_path = public` | `VERIFY` | V2 exige `search_path = ''` + nombres cualificados |
| 11 | `is_admin_user()` como única puerta de los RPC admin | `VERIFY` | confirmar que no depende de un claim mutable por el cliente |
| 12 | Buckets públicos (`avatars`, `profile_photos`, `tarjeta_photos`) | `REPLACE` | `profile-original` privado |
| 13 | `media_objects.bucket_id` check | `REPLACE` | incompatible con R4 |
| 14 | Storage autorizado por `firestore.get()` | `REMOVE_BEFORE_V2` | acopla servicios; R4 usa RLS sobre `conversation_members` |
| 15 | Service account `qa-gay-page` en disco | `VERIFY` | sin consumidor; rotar/retirar fuera de este gate |
| 16 | `functions/index.js` `backfillPublicUserProfiles` (onCall) | `VERIFY` | confirmar autorización antes de reutilizar |
| 17 | `scripts/ch01-a52-prod-*.mjs` | `ISOLATE` | vía de escritura a Production fuera del procedimiento manual |
| 18 | `tarot_cards` (remoto, 0 referencias) | `VERIFY` | origen desconocido; no tocar sin inventario |
| 19 | `chat_photo_privileges`, `spam_warnings`, `sanctions` | `SAFE_TO_KEEP` (sólo lectura histórica) | no migrar; conservar como evidencia |
| 20 | `profile_photo_versions` de R4 (sin SELECT sobre original) | `SAFE_TO_KEEP` | ya es el patrón correcto |

---

## 6. Coexistencia temporal

### 6.1 Qué puede tener lectura dual

| Dato | Dual-read | Condición |
|---|---|---|
| Catálogo `rooms` | **sí** | es estático y no tiene autor |
| Corpus OPIN histórico | **sí, sólo lectura** | ya funciona hoy así (`isSupabaseOpinEnabled() = false`) |
| Perfil público (snapshot) | **sí** | con `username_snapshot`/`avatar_url_snapshot`, nunca por JOIN a identidad |
| Landings SEO | **sí** | estáticas |

### 6.2 Qué no debe tener escritura dual — nunca

`messages`, `private_messages`, `blocks`, `reports`, `profile edits`,
`notifications`, `receipts`, `unread`, `presence`, `profile_photo_versions`.

**Motivo:** no hay transacciones entre Firestore y Postgres; un dual-write deja
dos verdades y ningún árbitro. El repositorio **ya evita** dual-write (ramas
excluyentes con salida temprana, verificado en el audit previo): esa propiedad es
la que hay que preservar, no romper.

### 6.3 Divergencia: dónde aparecería primero

1. **Contadores** (`commentCount`, `reactionCounts`, `unreadCount`): V1 los
   mantenía con triggers/Cloud Functions; V2 tendría que derivarlos. Dos
   escritores ⇒ dos números.
2. **Autoría**: el mismo mensaje bajo uid y bajo uuid, con dos «propietarios».
3. **Bloqueos**: un bloqueo nuevo en V1 no existe en V2 ⇒ la persona bloqueada
   reaparece al cambiar de superficie.

### 6.4 Cómo impedir que V1 siga escribiendo datos incompatibles

Orden conceptual, sin decidir fechas:

1. **Separar despliegues**: V2 en su propio dominio/origen con
   `VITE_AUTH_PROVIDER=supabase`; V1 congelado en el suyo. Un mismo build no
   puede servir a los dos.
2. **Congelar escritura V1 en el perímetro**, no en el código: reglas Firestore a
   sólo lectura para colecciones que V2 ya posee (empezando por `private_chats`,
   `messages`, `tarjeta*`); después, Storage a sólo lectura.
3. **Detener jobs**: `enforceRoomRetentionScheduled` (cada 60 min) es el único job
   programado; si sigue vivo mientras V2 escribe, borra mensajes de una base que
   ya no es la fuente.
4. **Después** deshabilitar Functions y por último el login.
5. **Nunca** borrar el proyecto Firebase como «cierre».

### 6.5 Cuándo cortar

| Corte | Condición de corte (todas) |
|---|---|
| **Firebase (escritura)** | corpus importado y verificado; 0 escrituras V1 durante una ventana observada; V2 con autoridad de servidor en chat, privados y perfil |
| **Firebase (lectura)** | OPIN servido desde Supabase con paridad visual verificada; `adminService.checkUserRole` resuelto en V2 |
| **Storage legacy** | todas las referencias reescritas; derivados `ready`; objetos públicos retirados; tabla `ruta_v1 → ruta_v2` conservada |

---

## 7. Orden de migración (DESIGN_ONLY)

Ninguna fase está autorizada. Cada una lleva su rollback **antes** de su
procedimiento, y su evidencia de PASS es verificable sin confiar en el informe.

### Fase 1 — Inventario y freeze

- **Precondición:** este mapa aceptado.
- **Dependencia:** ninguna.
- **Hace:** contar filas por tabla y documentos por colección; inventariar Storage
  por prefijo; listar cuentas por estado; congelar (sólo lectura) la evidencia.
- **Rollback:** ninguno necesario (no muta).
- **Evidencia PASS:** recuentos reproducibles dos veces con el mismo resultado; el
  inventario incluye objetos **sin** referencia y referencias **sin** objeto.
- **Riesgo:** confundir «no hay filas» con «no hay tabla». `users`,
  `auth_identity_links` y `tarot_cards` sólo existen en remoto.

### Fase 2 — Identidad

- **Precondición:** fase 1; decisión sobre rol admin, invitados y duplicados.
- **Dependencia:** decide el UUID del que dependen **todas** las demás fases.
- **Hace:** decidir el mapa `firebase_uid → uuid`; **no** escribirlo en una tabla
  legible por `anon`; definir el flujo de reclamo de cuenta.
- **Rollback:** el mapa es reversible mientras no se haya reescrito ninguna
  referencia; conservar el original íntegro.
- **Evidencia PASS:** 0 cuentas sin perfil; 0 duplicados sin decisión registrada;
  ninguna ruta anónima devuelve el mapa; las contraseñas **no** se migran (por
  imposibilidad, no por opción).
- **Riesgo:** **T1–T5**. Es la fase con mayor probabilidad de daño irreversible.

### Fase 3 — Profiles

- **Precondición:** fase 2.
- **Dependencia:** UUID definitivo.
- **Hace:** crear `profiles` por usuario; decidir destino de `role`, `verified`,
  `is_premium`, `comuna`, `bio`, `avatar_url`; `email` sin unicidad declarada.
- **Rollback:** la tabla es nueva; basta con no promover. Conservar `profiles` V1.
- **Evidencia PASS:** un perfil por cuenta real; 0 FK rotas; elegibilidad
  calculada correctamente por `is_eligible`.
- **Riesgo:** perder el rol admin (sin destino en R4).

### Fase 4 — Storage / fotos

- **Precondición:** fase 3 (UUID); inventario de fase 1.
- **Dependencia:** rutas derivadas de UUID.
- **Hace:** copiar a `profile-original`, derivar `profile-blurred`, reescribir
  referencias, retirar públicos.
- **Rollback:** los originales V1 permanecen intactos hasta que la copia esté
  verificada; nunca se borra el origen primero.
- **Evidencia PASS:** cada `profile_photo_versions.state='ready'` tiene derivado;
  ninguna referencia apunta a un bucket público; recuento de objetos cuadra.
- **Riesgo:** perder fotos por copiar antes de tener UUID; exposición residual
  permanente de lo ya descargado.

### Fase 5 — Grafo social

- **Precondición:** fase 3.
- **Dependencia:** UUID.
- **Hace:** `blocks` (Gate 12), contactos, `saved_profiles`.
- **Rollback:** tabla nueva; el origen Firestore queda íntegro.
- **Evidencia PASS:** cada bloqueo V1 tiene par en V2; ninguna pareja bloqueada
  puede abrir conversación (`is_blocked_between` con autoridad de servidor).
- **Riesgo:** **un bloqueo perdido es una persona expuesta a otra**; es el fallo
  con peor consecuencia humana de todo el mapa.

### Fase 6 — Chats

- **Precondición:** fases 2, 3, 5; `private_requests` y `direct_key` (Gate 12).
- **Dependencia:** UUID; bloqueos; retención decidida.
- **Hace:** importar conversaciones y mensajes; definir retención (V1 la tenía por
  job horario; V2 no tiene ninguna).
- **Rollback:** conservar el corpus Firestore íntegro y no congelar hasta PASS.
- **Evidencia PASS:** cada mensaje importado tiene autor resoluble; 0 duplicados
  por `client_id`; retención expresada como política escrita.
- **Riesgo:** mensajes privados atribuidos a la cuenta equivocada; pérdida de
  historial por retención mal configurada.

### Fase 7 — OPIN / Personas *(ex BAÚL)*

- **Precondición:** fase 6 (para comentarios); decisiones O6 (`expiresAt`), O7–O9
  (Personas).
- **Dependencia:** UUID; snapshots de autor.
- **Hace:** importar 717 documentos con redacción previa; conservar o descartar
  `expiresAt`; no importar `opin_actions`. De BAÚL, sólo `baul_cards` como
  intención de Personas — **nunca** visitas, impresiones ni huellas.
- **Rollback:** los volcados originales intactos y fuera de git.
- **Evidencia PASS:** 262/455 importados; 0 teléfonos en la base destino;
  `likedBy` degradado a contador o descartado; feed con paridad visual; ninguna
  tabla con nombre «BAÚL» en V2.
- **Riesgo:** importar el rastro de BAÚL crearía un registro de vigilancia entre
  usuarios que hoy no existe.

### Fase 8 — Notificaciones / presencia / receipts

- **Precondición:** fases 6.
- **Dependencia:** autoridad de servidor.
- **Hace:** decidir si `unreadCount`, `receipt`, `presence` y `rates` entran en P0
  o se retiran del contrato.
- **Rollback:** no hay datos que deshacer si se decide **no** implementarlos.
- **Evidencia PASS:** ningún contador lo escribe el cliente; el contrato sólo
  promete lo que existe.
- **Riesgo:** UI que muestra «0 no leídos» para siempre; promesa de contrato sin
  sustrato (deuda ya existente).

### Fase 9 — Verification

- **Precondición:** decisiones de producto (verificación, badges).
- **Dependencia:** UUID.
- **Hace:** **no migrar** `user_verification` (racha de asistencia, auto-concedida
  por `set_my_verification`). Si V2 necesita una marca de confianza, se diseña
  nueva, con emisor y fecha.
- **Rollback:** no migrar es el rollback.
- **Evidencia PASS:** ninguna insignia de V1 aparece en V2 sin decisión escrita.
- **Riesgo:** convertir una decisión humana en un campo derivable.

### Fase 10 — Cutover

- **Precondición:** fases 2–9 en PASS; 0 escrituras V1 en ventana observada.
- **Dependencia:** congelación del perímetro.
- **Hace:** cambiar el default de `VITE_AUTH_PROVIDER` a `supabase` en el
  despliegue de V2 y **verificarlo en el artefacto desplegado**, no en el repo.
- **Rollback:** volver el flag; V1 sigue íntegro.
- **Evidencia PASS:** el build desplegado no llama a `googleapis.com`: registro,
  login, perfil, chat, privados, presencia, foto, notificaciones funcionan sin
  una sola lectura de Firestore; sólo OPIN histórico puede degradarse.
- **Riesgo:** un flag mal verificado deja V1 como producción creyendo que es V2.

### Fase 11 — Apagado legacy

- **Precondición:** fase 10 estable; Storage legacy reescrito.
- **Dependencia:** ninguna nueva.
- **Hace:** reglas Firestore a sólo lectura → Storage a sólo lectura → Functions
  detenidas → login deshabilitado. **No** borrar el proyecto.
- **Rollback:** revertir el paso vigente; por eso el orden es incremental.
- **Evidencia PASS:** cada paso con su propia ventana de observación.
- **Riesgo:** deshabilitar el login antes de tener reclamo de cuenta funcional deja
  a los usuarios antiguos sin acceso y sin camino.

---

## 8. Decisiones que este mapa no puede tomar

> **Actualización 2026-10-27:** varias de estas decisiones ya están resueltas por
> el owner (BAÚL→Personas, publicidad, foro/estados/rondas, notificaciones
> críticas, verificación por participación descartada). El estado vigente y las
> preguntas que siguen abiertas están en
> `CHACTIVO_V1_TO_V2_CRITICAL_OWNER_DECISIONS_R1.md` (§ OWNER DECISIONS).

| # | Decisión | Bloquea |
|---|---|---|
| M1 | ¿Rol administrativo en V2? (tabla, claim o servicio externo) | fases 2, 3, 10 |
| M2 | ¿Se conservan invitados anónimos? | fase 2 |
| M3 | ¿Se conserva login Firebase o corte limpio? | fase 2 (recomendación vigente: no conservarlo) |
| M4 | ¿Duplicados por email se fusionan o se dejan? | fase 2 |
| M5 | ¿`expiresAt` de OPIN se conserva? | fase 7 |
| M6 | **RESUELTA** (R1): BAÚL no vuelve como producto; sólo fuente histórica de Personas | fase 7 |
| M7 | ¿`canReadArchive` existe? (D8) | fase 8 |
| M8 | ¿Presencia/unread/receipts/rates entran en P0? | fase 8 |
| M9 | ¿Qué retención de mensajes hereda V2? | fase 6 |
| M10 | ¿Se migran contactos y `contact_safety_*`? | fase 5 |
| M11 | ¿Catálogo de salas = las 10 sembradas? | fase 3 / fase 6 |

---

## 9. Lo que este gate NO hace

No ejecuta SQL ni lectura alguna contra QA o Production: **todos los recuentos
provienen de archivos del repositorio y de los volcados**, no del estado vivo.
No muta Firebase ni Supabase. No modifica `src/**`, `src/contracts/**` ni
`v2-integration/approved/**`. No propone scripts ejecutables. **No autoriza
ninguna migración real.** Ninguna de las fases descritas está aprobada.

## 10. Veredicto

```
CHACTIVO_V1_TO_V2_MIGRATION_RISK_MAP_READY
```
