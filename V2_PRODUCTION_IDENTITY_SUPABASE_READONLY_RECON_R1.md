# V2 · PRODUCTION IDENTITY ↔ SUPABASE — RECONOCIMIENTO DE SÓLO LECTURA (R1)

```
GATE:    V2_PRODUCTION_IDENTITY_SUPABASE_READONLY_RECON_R1
ROL:     AGENTE 2 MORADO — SUPABASE / AUTH / BACKEND / PRODUCTION RECON
MODO:    READ_ONLY PRODUCTION RECON
FECHA:   2026-10-30 (probes 02:56Z)
VEREDICTO: V2_PRODUCTION_IDENTITY_SUPABASE_READONLY_RECON_READY
```

**Prohibiciones respetadas:** NO SQL WRITE · NO migrations · NO Auth user creation · NO data mutation · NO Storage mutation · NO Production changes · NO deploy. **Mutaciones ejecutadas: 0.**

**Objetivo del gate (no es migrar):** medir con evidencia la distancia entre **CURRENT PRODUCTION** (Firebase como autoridad de identidad, Supabase Auth sin montar) y **TARGET V2** (Supabase Auth como única autoridad), sin promover capacidades ni tomar decisiones nuevas.

---

## 0 · Método y sus límites, antes de cualquier conclusión

**Mediciones en vivo (2026-10-30 02:56Z).** `GET` únicamente, contra los dos proyectos canónicos de
`CHACTIVO_SUPABASE_ENVIRONMENTS.json`. Ninguna petición llevó cuerpo ni método distinto de `GET`.
Los resultados están abajo; no se imprimió ninguna clave, token ni dato de usuario, sólo
códigos HTTP, nombres de tabla/función/bucket y conteos.

| Objetivo | Anon | service_role (sólo GET) |
|---|---|---|
| `uvggszuvxdrdbaaedqyr` (Production) | health, settings, OpenAPI root (401 por diseño) | OpenAPI, buckets, listado de usuarios, `profiles` |
| `lbabocnkvdxjuddbaarn` (QA canónico) | health, settings, OpenAPI root (401) | OpenAPI, buckets, conteo de usuarios |

**Verificación de destino (sin imprimir claves):** la clave `anon` de `.env` decodifica a
`role=anon, ref=uvggszuvxdrdbaaedqyr`; la de `.env.qa-temp.local`, a `role=anon,
ref=lbabocnkvdxjuddbaarn`. Las dos `service_role` locales son del mismo proyecto que su URL.
No hay **ninguna** clave de un proyecto apuntando al otro. La URL de producción y la de QA no se
cruzan.

**Límites honestos de este reconocimiento**

1. **No hay canal SQL de Production.** `pg_policies`, `pg_proc`, `pg_publication_tables` y los
   grants reales **no se pueden leer en vivo**; la CLI está autenticada pero no hay
   `SUPABASE_DB_PASSWORD` ni PAT (`process.SUPABASE_ACCESS_TOKEN` ausente, `PGPASSWORD` ausente).
   Lo que se afirma sobre políticas/grants sale de artefactos certificados previos o del paquete
   SQL aplicado en QA, y va marcado como tal.
2. **Un segundo lote de probes fue denegado por la capa de permisos local** («Production Reads»):
   era un conteo exacto por tabla (`Prefer: count=exact`). No se reintentó ni se buscó rodeo. Los
   totales de fila que no se midieron quedan como `UNKNOWN` con la fecha de la evidencia anterior.
3. **El recon no crea usuarios, no inicia sesión y no llama a ningún endpoint de escritura.**
   El número de usuarios de Auth se obtuvo del listado administrativo de sólo lectura.
4. **Firebase no se consultó.** El recuento de identidades legacy de Firebase Auth es `UNKNOWN`;
   el archivo `qa-gay-page-firebase-adminsdk.json` existe en disco, está **ignorado por Git** y
   **no se usó** (usar una credencial de administración de Firebase no es necesario para este gate
   y no estaba autorizado).

---

## 1 · ESTADO DE IDENTIDAD DE PRODUCTION (medido)

### 1.1 Proveedor configurado: Firebase

| Evidencia | Medición |
|---|---|
| `src/config/authProvider.js` | `DEFAULT_AUTH_PROVIDER = 'firebase'`; el comentario del archivo dice que **no** se cambia el default productivo desde código |
| `.env`, `.env.local`, `.env.example` | `VITE_AUTH_PROVIDER` **ausente** en los tres (0 coincidencias) |
| Vercel (Production/Preview/Development) | `vercel env ls` (2026-10-22) lista 10 variables públicas y ninguna es `VITE_AUTH_PROVIDER` |
| Consecuencia | El único selector real de identidad resuelve a **`firebase`** por ausencia |

Banderas que **no** son selectores y siguen sin leerse en `src/`: `VITE_USE_SUPABASE_AUTH` (=`true`),
`VITE_DATA_BACKEND`, `VITE_USE_SUPABASE_CHAT`, `VITE_USE_SUPABASE_OPIN`,
`VITE_CHACTIVO_IDENTITY_SOURCE` (=`firebase`), `VITE_SUPABASE_AUTH_BRIDGE_ENABLED`
(`true` en `.env`, `false` en `.env.local`). Un lector de `.env` podría creer que Production usa
Supabase Auth; no es así.

### 1.2 Uso de identidad Firebase en el código vivo

| Métrica | Valor | Fuente |
|---|---|---|
| Archivos de `src/` que importan `@/config/firebase` | 53 de 345 | auditoría de aislamiento Firebase (2026-10-16, estático) |
| Métodos de identidad en el runtime | email+contraseña, **anónimo** (`signInAnonymously`), reset por correo | `src/contexts/AuthContext.jsx` |
| Reglas Firestore | exigen `request.auth.uid` | `firestore.rules` |
| Identidad anónima | Es la base de los *guests* de la V1 | `AuthContext.jsx:1089-1134` |
| Fuente de la que **no** depende | Supabase Auth: el cliente Supabase se inicializa (`VITE_ENABLE_SUPABASE=true`) pero **dormido** | build `dist/`, certificación CH01_B01 |

Nota de contrato: V2 **excluye** `guest` (`NOT_NEEDED_V2`). Las identidades anónimas de Firebase
no tienen equivalente en el target y hoy no hay traducción entre ambos mundos (§5).

### 1.3 Configuración de Supabase Auth en Production (probe de hoy)

| Campo | Medición |
|---|---|
| `/auth/v1/health` | `200` |
| `/auth/v1/settings` | `200`; 26 proveedores externos declarados, **0 habilitados** |
| `disable_signup` | `false` (el registro por email está abierto en el proyecto) |
| `mailer_autoconfirm` | `false` → **se exige confirmación por correo** |
| `phone_autoconfirm` / `sms_provider` | `false` / `twilio` (sin teléfono habilitado por defecto) |
| Usuarios de Auth | **4** (listado administrativo de sólo lectura, página 1) |
| Usuarios el 2026-10-20 (certificación CH01_B01) | 1 |
| Key anon | `role=anon`, `ref=uvggszuvxdrdbaaedqyr` → corresponde al proyecto |

El proyecto de Production **tiene** un Auth de Supabase funcionando; lo que no tiene es un
consumidor. Tres usuarios más aparecieron entre el 2026-10-20 y hoy: el registro no fue de este
gate (0 usuarios creados aquí) y su origen no está documentado en los artefactos consultados.

### 1.4 Supabase Auth montado: NO

| Comprobación | Resultado |
|---|---|
| `supabaseAuthMounted` (certificación CH01_B01, 2026-10-20) | `false` |
| Adaptador V2 `src/v2/auth/supabase-auth-session.ts` | **Existe**, con `fetch` plano, sin SDK |
| ¿Puede ejecutarse solo? | No: `autoConnect:false`; se compone **debajo** de `gatePorts` |
| ¿Puede el usuario llegar a él? | No: `auth.*` está `AVAILABLE_AFTER_BOUNDED_FIX / available:false` en `capabilities.json` |
| Recuperación por correo | No implementada: `callbackAllowlistConfigured:false` en `environment-manifest.json` |
| Consecuencia | Production **no emite ni consume ninguna sesión Supabase**; la app sigue autenticando con Firebase |

### 1.5 Selección de entorno de runtime

| Regla (`runtime-environment-v1`) | Estado medido |
|---|---|
| Ausencia de `VITE_RUNTIME_TARGET` = `production` | En Vercel no existe esa variable → **production** |
| QA exige **dos** llaves (`target=qa` + ref exacto) | La llave de QA no está en el scope de Vercel |
| QA no puede sellarse en un build de producción | `allowedInProductionBuild:false`; hay test que lo fija |
| URL y clave deben ser del mismo ref | Verificado por decodificación: sí, en ambos entornos |
| **Drift declarado** | `environment-manifest.json` dice `VITE_SUPABASE_ANON_KEY.provided:false`, pero Vercel **sí** la provee. El manifiesto subestima lo desplegado; la clave es pública por diseño (`kind:"public-client-key"`) |

**Topología de despliegue (contexto que condiciona todo):** V2 **no tiene proyecto Vercel propio**;
el dominio de producción sirve la app V1 de la raíz. La release V2 se empujó a `Preview`, pero las
variables de Supabase sólo existen en el scope **Production**, así que un Preview de V2 arranca con
el adaptador **no configurado** y `auth.*` en `BACKEND_NOT_READY` aunque el gate lo dejara pasar.

---

## 2 · QA vs PRODUCTION — comparación de sólo lectura

Mismo día, mismos probes, mismos headers. Sin escrituras en ninguno de los dos.

### 2.1 Configuración de Auth

| Campo | Production `uvgg…` | QA `lbab…` | ¿Diff? |
|---|---|---|---|
| `/auth/v1/health` | 200 | 200 | no |
| Proveedores externos habilitados | 0 de 26 | 0 de 26 | no |
| `disable_signup` | `false` | `false` | no |
| `mailer_autoconfirm` | `false` | `false` | no |
| `phone_autoconfirm` / SMS | `false` / twilio | `false` / twilio | no |
| Usuarios de Auth | **4** | **36** | **SÍ** |
| Clave anon del proyecto | sí, `role=anon` | sí, `role=anon` | no |

La **configuración** de Auth es idéntica en lo medible. La diferencia es de **población y de
consumidor**, no de ajustes: QA tiene 36 usuarios creados durante la certificación funcional;
Production tiene 4 y ningún cliente Supabase montado.

### 2.2 Tablas requeridas

OpenAPI de PostgREST con `service_role` (sólo lectura). `""` es el nodo raíz del spec y no se
cuenta como tabla.

| | Production | QA |
|---|---|---|
| Tablas | **31** | **23** |
| Comunes | 13 | 13 |
| Sólo en Production | **18** | — |
| Sólo en QA | — | **10** |

**Comunes (13):** `blocks`, `conversation_members`, `conversations`, `messages`, `notifications`,
`opin_posts`, `private_message_receipts`, `private_messages`, `private_requests`, `profiles`,
`reports`, `rooms`, `user_preferences`.

**Sólo en Production (18):** `advisor_sessions`, `audit_events`, `auth_identity_links`,
`media_objects`, `message_reactions`, `message_receipts`, `moderation_actions`, `opin_actions`,
`opin_comments`, `opin_follows`, `opin_likes`, `opin_reactions`, `opin_saves`,
`profile_private_settings`, `room_presence`, `tarot_cards`, `user_migration_map`, `users`.

**Sólo en QA (10):** `baul_cards`, `onboarding_completions`, `onboarding_policy_receipts`,
`photo_reveal_events`, `photo_reveal_requests`, `platform_settings`, `presence_leases`,
`product_rules`, `profile_photo_versions`, `profile_privacy`.

**Lectura de identidad de estas listas:** Production tiene los sustratos **históricos** de
traducción (`auth_identity_links`, `user_migration_map`) y una tabla `users` que QA no tiene.
QA tiene el sustrato **V2** de identidad-privacidad (`profile_privacy`, `profile_photo_versions`,
`photo_reveal_*`, `onboarding_*`, `presence_leases`) y las reglas versionadas (`product_rules`,
`platform_settings`). Ninguno de los dos conjuntos es superset del otro.

### 2.3 Funciones (RPC)

| | Production | QA |
|---|---|---|
| RPCs | **25** | **53** |
| Comunes | 9 | 9 |
| Sólo en Production | **16** | — |
| Sólo en QA | — | **44** |

**Comunes (9):** `get_or_create_direct_conversation`, `is_conversation_member`,
`mark_private_message_receipts`, `notification_emit`, `notification_preferences_get`,
`notification_preferences_update`, `notifications_mark_all_read`, `notifications_mark_read`,
`notifications_unread_count`.

**Sólo en Production (16):** `advisor_session_count`, `advisor_session_create`,
`advisor_session_delete`, `advisor_session_read`, `advisor_session_sweep`,
`advisor_session_write`, `mark_private_conversation_read`, `r25_safe_presence_read`,
`r25_safe_profile_list`, `r25_safe_profile_read`, `r25_safe_top_participants`,
`record_opin_profile_click`, `record_opin_view`, `respond_private_request`,
`send_private_message`, `send_private_request`.

**Sólo en QA (44):** `app_get_rules`, `current_age_rule_version`, `current_policy_version`,
`is_eligible`, `onboarding_accept_policy_age`, `onboarding_complete`, `onboarding_get_state`,
`onboarding_requirement_state`, `person_card`, `photo_activate`, `photo_authorize_original`,
`photo_begin_upload`, `photo_cancel`, `photo_cancel_reveal`, `photo_fail`, `photo_get_operation`,
`photo_get_rules`, `photo_list_reveal_requests`, `photo_operation_vm`, `photo_request_reveal`,
`photo_respond_reveal`, `photo_reveal_vm`, `photo_revoke_reveal`, `photo_rules`,
`photo_set_derivative`, `presence_heartbeat`, `presence_join`, `presence_leave`,
`private_chat_get_messages`, `private_chat_mark_delivered`, `private_chat_mark_read`,
`private_chat_send`, `private_message_vm`, `requests_cancel`, `requests_list`,
`requests_respond`, `requests_send`, `requests_vm`, `safety_block`, `safety_blocked_between`,
`safety_list_blocked`, `safety_report`, `safety_report_status`, `safety_unblock`.

Production no tiene **ninguna** de las 44 funciones del contrato V2. Las 16 que le sobran son V1,
y tres chocan semánticamente con V2 (`send_private_request` / `respond_private_request` /
`send_private_message` son predecesoras, no equivalentes, de `requests_*` / `private_chat_*`).

### 2.4 Políticas y grants

| Capa | Medición | Estado |
|---|---|---|
| Production, `pg_policies` | **No medible** (sin canal SQL) | `UNKNOWN` |
| Production, RLS capturada el 2026-10-20 | 6 tablas; **recursión P0 CONFIRMED** en `is_conversation_member` (INVOKER) | `CONFIRMED`, hotfix **NO aplicado** (`CH01_B01_RLS_HOTFIX_APPLY_BLOCKED_NO_DDL_CHANNEL`) |
| Production, lectura anónima | `messages` con `SELECT` para `anon+authenticated`; `profiles` devolvió 3 filas a `anon` el 2026-10-20 (content-range `0-2/4`) | `PARCIAL` |
| QA, grants del paquete aplicado | 41 `revoke … from public, anon`; **0 grants a `anon`**; toda función V2 concedida sólo a `authenticated, service_role` | `MEDIDO_EN_ARTEFACTO_APLICADO` |
| QA, `pg_policies` en vivo | no medible (sin canal SQL) | `UNKNOWN` |

**El dato que más pesa de todo el gate:** en el sustrato V2 medido en QA **no existe ninguna
concesión a `anon`**. Ni siquiera `app_get_rules` ni `photo_get_rules` son anónimas. La identidad
Supabase no es una comodidad del contrato: es la **precondición de ejecución** de todas las
funciones del target.

### 2.5 Dependencias de Storage

| | Production | QA |
|---|---|---|
| Buckets | **1** — `user-media` | **5** — `card-media`, `chat-private`, `chat-public`, `profile-blurred`, `profile-original` |

El sustrato de privacidad de foto (blurred vs original en buckets separados) **no existe** en
Production. La operación certificada `photo.readBlurred`/`readOriginal` depende de él.

### 2.6 Realtime

| Aspecto | Medición |
|---|---|
| Publicación (`pg_publication_tables`) | **No medible** (sin canal SQL) → `UNKNOWN` |
| Uso V1 | Supabase Realtime para chat público/privado; Firestore para el resto |
| Contrato V2 | 8 capacidades `realtime.*`, todas `available:false` |

---

## 3 · Capacidades V2 y su dependencia de identidad

**Regla aplicada (no intuición):** una capacidad es `BLOCKED_BY_IDENTITY` si su sustrato **medido**
exige un sujeto `authenticated` de Supabase Auth. En QA eso está probado por los grants
(0 a `anon`, todas a `authenticated`). No se promueve ninguna capacidad.

| Clasificación | Nº | Qué incluye |
|---|---|---|
| `BLOCKED_BY_IDENTITY` | **81** | `auth.*` 6 · `onboarding.*` 3 · `profiles.*` 3 · `people.list` 1 · `ahora.getSummary` 1 · `opin.*` 12 (`reply`, `historical`, 9 mutaciones y `listFavorites`) · `requests.*` 4 · `privateChat.*` 6 · `rooms.send` 1 · `presence.*` 3 · `notifications.*` 5 · `preferences.*` 3 · `safety.*` 5 · `photo.*` 12 · `realtime.*` 8 · `push.*` 4 · `socialAlbum` 1 · `app.getAvailability` 1 · `app.getRules` 1 · `photo.getRules` 1 |
| `INDEPENDENT` | **1** | `opin.shareIntent` — puro cálculo de ruta en cliente; sin sustrato |
| `UNKNOWN` | **5** | `opin.list`, `opin.get`, `opin.listComments`, `rooms.list`, `rooms.listMessages` — lecturas de tabla sin función V2; su política para `anon` no es medible sin `pg_policies` |
| Fuera de V2 (`NOT_NEEDED_V2`) | **15** | `guest`, `firebaseRuntime`, `paidVerification`, `selfieDocument`, `forum`, `events`, `rewards`, `gaming`, `featuredAds`, `typing`, `deviceSessions`, `accountDeletion`, `personFavorites`, `personFollow`, `adminPrototype` |

Verificación de la cuenta: 81 + 1 + 5 + 15 = **102** (el manifiesto completo).

Dos matices que no conviene perder:

- `photo.readBlurred` y `photo.readOriginal` están **CERTIFIED_AVAILABLE** en el manifiesto y aun
  así son `BLOCKED_BY_IDENTITY` **en Production**: el endpoint `/api/photo/*` exige un bearer que
  Production no emite (no hay sesión Supabase). Certificado ≠ entregable.
- Los 5 `UNKNOWN` no son «probablemente libres»: son lecturas de tabla en un proyecto cuyo
  sustrato V2 revoca todo a `anon`. La incertidumbre es del canal de medición, no del diseño.

---

## 4 · Delta de migración (CURRENT_PRODUCTION → TARGET_REQUIRED)

Columnas exactas del encargo. Cada fila es un ítem contable del delta.

### AUTH

| CURRENT_PRODUCTION | TARGET_REQUIRED | GAP | RISK | DEPENDENCY |
|---|---|---|---|---|
| Provider de la app = `firebase` (VITE_AUTH_PROVIDER ausente) | Supabase Auth como única autoridad de V2 | Montar el adaptador y declarar el proveedor en build | Sin sesión Supabase no hay ninguna capacidad entregable (81 bloqueadas) | `D-IDENTITY-PROVIDER = SUPABASE` (ya decidida) |
| Supabase Auth vivo: email/contraseña, 4 usuarios, `mailer_autoconfirm:false` | Mismo Auth, consumido por V2, con registro y confirmación | Nadie se registra hoy en Supabase desde el producto | Cuentas huérfanas si se enciende el registro sin política de invitación | §5 (decisión del owner) |
| `callbackAllowlistConfigured:false` | `/auth/callback` y `/restablecer` autorizados en el proyecto | Configurar allowlist | `requestRecovery`/`completeRecovery` no pueden existir | Proyecto Supabase |
| Sin proyecto Vercel para V2; env de Supabase sólo en scope Production | Build V2 con URL pública y anon key; runtime de servidor | Crear proyecto/root y variables (C-2/C-3 de `V2_VERCEL_DEPLOYMENT_DIVERGENCE_R1`) | El build de `approved` arranca `configured:false` | Decisión de infraestructura ya tomada (Vercel) |
| Identidades anónimas de Firebase (guests) | `guest` es `NOT_NEEDED_V2` | No hay equivalente ni traducción | Al encender V2 se pierde el acceso anónimo de la V1 | Sin implementar |

### PROFILE

| CURRENT_PRODUCTION | TARGET_REQUIRED | GAP | RISK | DEPENDENCY |
|---|---|---|---|---|
| `profiles`, `users`, `profile_private_settings`, `user_preferences` (formas V1); `profile.id = auth.uid` | `profiles` + `profile_privacy` + `profile_photo_versions` + `person_card` + `is_eligible` | 2 tablas y 2 funciones ausentes; forma de `profiles` sin verificar columna a columna | Elegibilidad no evaluable ⇒ onboarding no puede completarse | AUTH |

### PHOTO

| CURRENT_PRODUCTION | TARGET_REQUIRED | GAP | RISK | DEPENDENCY |
|---|---|---|---|---|
| 1 bucket (`user-media`); `media_objects`; 0 funciones `photo_*` | 5 buckets (`profile-blurred`, `profile-original`, `chat-private`, `chat-public`, `card-media`), 2 tablas, 18 funciones, endpoint `/api/photo/*` con secreto de servidor | Todo el sustrato | Las dos únicas operaciones certificadas son inentregables | AUTH (bearer) + secreto `service_role` en el host |

### REQUESTS

| CURRENT_PRODUCTION | TARGET_REQUIRED | GAP | RISK | DEPENDENCY |
|---|---|---|---|---|
| `private_requests` + `send_private_request` / `respond_private_request` (V1, `42702` abierto) | `requests_list`, `requests_send`, `requests_respond`, `requests_cancel`, `requests_vm` | 5 funciones + máquina de estados | Doble productor legacy de avisos; carrera de `requests_send` sigue `UNKNOWN` | AUTH |

### PRIVATE_CHAT

| CURRENT_PRODUCTION | TARGET_REQUIRED | GAP | RISK | DEPENDENCY |
|---|---|---|---|---|
| `conversations`, `conversation_members`, `private_messages`, `private_message_receipts` + RPCs V1 | `private_chat_send`, `private_chat_get_messages`, `private_chat_mark_read`, `private_chat_mark_delivered`, `private_message_vm` | 5 funciones; RLS a reescribir | **Recursión P0 CONFIRMADA y hotfix NO aplicado**: un `SELECT` autenticado revienta el stack (`CH01_B01_RLS_HOTFIX_APPLY_BLOCKED_NO_DDL_CHANNEL`) | AUTH |

### MODERATION

| CURRENT_PRODUCTION | TARGET_REQUIRED | GAP | RISK | DEPENDENCY |
|---|---|---|---|---|
| `moderation_actions`, `reports`, `audit_events` + funciones `admin_*` | Caso de moderación de 6 estados, 14 acciones, `staff_memberships` | Ausente **también en QA** (contrato R1 70/70 local, sin ejecutar) | Sanción sin efecto (`AMD-13`); `report_status_changed` no tiene productor | AUTH + decisiones legales |

### ACCOUNT

| CURRENT_PRODUCTION | TARGET_REQUIRED | GAP | RISK | DEPENDENCY |
|---|---|---|---|---|
| `users`/`profiles`; sin operación de baja (manifiesto: `accountDeletion = NOT_NEEDED_V2`) | Baja con plazo de 7 días y `D-PRIV-01` (Legal R2 aplicado) | Cero operaciones; el borrado duro falla por FK | No se puede honrar el compromiso de privacidad ya publicado | AUTH + legal |

### OTHER

| CURRENT_PRODUCTION | TARGET_REQUIRED | GAP | RISK | DEPENDENCY |
|---|---|---|---|---|
| `notifications` + 9 RPC comunes | 21 eventos / 8 categorías / 10 intents; productores completos | Faltan productores (`report_status_changed`); doble productor legacy en Production | Avisos duplicados o ausentes | AUTH |
| `room_presence` (V1) | `presence_leases` + `presence_join/heartbeat/leave` | 1 tabla y 3 funciones | «Disponibles ahora» no tiene sustrato | AUTH |
| `blocks`, `reports` (V1); sin `safety_*` | 7 funciones `safety_*` | Funciones ausentes | Bloqueo/reportes V2 sin operación | AUTH |
| `app_get_rules` ausente; en QA es sólo `authenticated` | Reglas versionadas legibles por el cliente correcto | No hay endpoint público de reglas; el landing depende de `product-truth`, no de `app.getRules` | App sin reglas antes de iniciar sesión | AUTH / decisión de contrato |
| Chat con 1 bucket | `chat-private` / `chat-public` / `card-media` | 3 buckets | Media de chat sin sustrato | AUTH + Storage |
| Realtime V1 en uso; publicación no medible | 8 capacidades `realtime.*` | Publicación `UNKNOWN` | Suscripciones sin certificar | AUTH + SQL |

**Total del delta: 18 ítems.** Las 5 filas del bloque AUTH son el núcleo de identidad; las 13
restantes no se pueden ejercer sin una sesión Supabase válida (§3).

---

## 5 · Qué pasa con las identidades existentes (sólo evidencia)

No se diseña ninguna migración masiva de usuarios. V2 **no** migra Auth de Firebase como autoridad.

| Pregunta | Evidencia medida | Estado |
|---|---|---|
| ¿Cuántas identidades legacy hay? | Firebase Auth es la autoridad de Production; **el recuento no se midió** (no se usó la credencial de administración) | `UNKNOWN` |
| ¿Cuántas identidades Supabase hay en Production? | **4** usuarios de Auth (hoy); 1 el 2026-10-20 | `MEDIDO` |
| ¿Están traducidas entre sí? | `auth_identity_links` y `user_migration_map` **existen**, pero **0 lectores y 0 escritores** en `src/` | **No hay puente** |
| ¿Existe un camino servidor hacia Firebase? | El proyecto Supabase tiene `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_PROJECT_ID` como secretos de servidor | Existe la llave; no se usa para identidad |
| ¿Qué pasa con los suscriptores/premium legacy? | El estado premium vive en documentos de Firestore (`users`) de la V1; `paidVerification` es `NOT_NEEDED_V2` | Sin modelo V2 |
| ¿Y el registro nuevo de V2? | `auth.signUp` existe en el adaptador de cliente pero no está montado; QA tiene 36 usuarios de certificación; Production no tiene ruta de registro V2 | No hay registro V2 vivo |
| ¿De quién es el contenido histórico? | OPIN histórico vive en Firestore (~262 posts / 455 comentarios, auditoría 2026-10-16); su copia Supabase estaba a 0 filas el 2026-10-08 | Sin decisión |
| ¿Hay que migrar masivamente? | No por este gate: con V2 como autoridad nueva, las cuentas legacy pueden quedar como legado de sólo lectura | **No se diseña** |

**Decisiones nuevas tomadas en este gate: ninguna.** Lo que hay son preguntas que el owner deberá
responder en el candidate (§7): qué hacer con los 4 usuarios de Supabase, si los usuarios legacy
se re-registran o se enlazan, y qué se hace con el contenido histórico de Firestore.

---

## 6 · Seguridad (sin imprimir secretos)

Sólo se reporta presencia, naturaleza y riesgo. **No se imprimió ninguna clave, JWT, token ni
contraseña.**

| Elemento | Estado | Naturaleza | Riesgo |
|---|---|---|---|
| `VITE_SUPABASE_ANON_KEY` (Production) | **configurada** (.env, Vercel Prod/Preview/Dev) | pública por diseño (`role:anon`, ref correcto) | ninguno — es la clave pública |
| `SUPABASE_SERVICE_ROLE_KEY` (Production) | **configurada** sólo en `.env.local` (ignorado por Git); **ausente** del scope Vercel | secreta (`role:service_role`) | Si el servidor de foto se despliega sin ella, falla cerrado; nunca debe inlinearse en cliente |
| `VITE_SUPABASE_*` (QA) | configuradas en `.env.qa-temp.local` | anon pública + service_role secreta | el archivo está ignorado por Git |
| Config Firebase cliente (`VITE_FIREBASE_*`) | configurada | pública por diseño | ninguno |
| `qa-gay-page-firebase-adminsdk.json` | presente en disco, **NO versionado**, en `.gitignore` (commit `4634076a` «ignore firebase admin credential») | credencial de administración de Firebase | riesgo de disco, no de repositorio; **no se usó** |
| `SUPABASE_ACCESS_TOKEN` / `PGPASSWORD` | **ausentes** del entorno | — | explica la falta de canal SQL |
| Escaneo estático | `scripts/verify-no-secrets.mjs` y guardas de bundle de cliente existen y están en verde | — | — |

**Cómo se usaron las claves en este gate:** las `service_role` se emplearon únicamente como header
de peticiones `GET` de inventario (OpenAPI, buckets, listado de usuarios). No hubo `POST`, `PATCH`,
`PUT`, `DELETE`, `RPC` ni sesión iniciada.

---

## 7 · Insumos para un futuro `PRODUCTION_IDENTITY_MIGRATION_CANDIDATE_R1` (NO creado, NO ejecutado)

Lista de lo que el candidate necesitará. **No se ha creado ni ejecutado.**

1. **Decisión del owner** sobre el modo de montaje: ¿V2 nace sólo con Supabase Auth (Firebase queda
   legacy de sólo lectura) o convive una ventana? `D-IDENTITY-PROVIDER` ya dice SUPABASE; falta el
   **cuándo** y el **qué pasa con las cuentas legacy** (§5).
2. **Política de alta**: registro abierto o por invitación; confirmación de correo (hoy exigida en
   el proyecto); proveedores externos (hoy 0 de 26 habilitados, y V2 no los necesita para arrancar).
3. **Allowlist de retorno** para `/auth/callback` y `/restablecer` (hoy `false`).
4. **Topología de despliegue**: proyecto Vercel de V2 con root `v2-integration/approved`,
   `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` en build, `VITE_RUNTIME_TARGET` **ausente**
   (= producción), `SUPABASE_SERVICE_ROLE_KEY` sólo en el runtime de servidor.
5. **Paquete SQL de Production**, en este orden: (a) hotfix de recursión RLS `CH01_B01` —ya
   autorizado y bloqueado por falta de canal—, (b) las 44 funciones y 10 tablas del target que hoy
   sólo existen en QA, (c) grants replicando el modelo QA (`revoke … from anon`, `grant … to
   authenticated`), (d) 4 buckets nuevos. **Todo ello lo pega Daniel a mano**: no hay canal SQL.
6. **Tratamiento de los 4 usuarios de Supabase de Production** y del contenido histórico de
   Firestore.
7. **Rollback por paquete** (los `_ROLLBACK` ya existen para varios) y captura pre/post.
8. **Evidencia de certificación reutilizable**: QA acredita foto (53/53), requests (55/55 dos veces),
   presencia, baja/privacidad, moderación R2 (91/91 local, **0 ejecutado en remoto**). Nada de eso
   certifica Production.

---

## 8 · Clasificación de artefactos encontrados

| Clase | Qué entra | Ejemplos medidos |
|---|---|---|
| `QA_ONLY` | SQL y paquetes que sólo pueden aplicarse al QA canónico (helpers de test, fixtures, dominios marcados QA) | `V2_P0_EXISTING_QA_DIFFERENTIAL_EXECUTION_PACKET_R1.sql` (helpers `_chk/_getv/_setv`), `V2_P0_QA_ONLY_PHOTO_REVEAL_DOMAIN_R1.sql`, `V2_MODERATION_SUPERVISOR_STAFF_LOCAL_HARNESS_R2.sql`, paquetes `preserved/p0-qa-*` y `moderation-staff-qa-r2-20261029` |
| `TEST_FIXTURE` | Datos y utilidades de certificación, no trasladables | los 36 usuarios de QA; overlays `LOCAL VISUAL QA` (dev-only, doble cerradura); fixtures de `src/review/` |
| `READ_ONLY_VERIFIER` | Verificadores que sólo leen | `scripts/verify-chactivo-environments.mjs`, `scripts/verify-no-secrets.mjs`, `scripts/verify-supabase-env.mjs`, `scripts/ch01-a52-post-verify.mjs`, `scripts/ch01-a52-compare-manifest.mjs`, `CHACTIVO_SUPABASE_ENVIRONMENTS.json` |
| `PRODUCTION_CANDIDATE` | Paquetes con destino Production, **todos sin ejecutar** | `CH01_B01_RLS_RECURSION_HOTFIX.sql` (+ rollback), `R2_1`/`R2_2`/`R2_3`/`R2_4*`, `ART07-R2`/`ART07-R3`, `V2_P0_*_R1` backend |
| `SUPERSEDED` | Historia que no debe reutilizarse como estado actual | `.env.qa.local.LEGACY_QA_DO_NOT_USE`, ref con typo `lbabocnkvdxjuddbaaarn` (21 chars), QA retirado `tjigzcyoogmvdkivypym`, certificación `CH01_B01` en su fila `authUsers:1`, informes `AI_*` del incidente de credenciales |

**No se copia todo QA.** Los 36 usuarios, las fixtures y los helpers `_chk` son `QA_ONLY`/
`TEST_FIXTURE`; los paquetes `PRODUCTION_CANDIDATE` requieren autorización y ejecución manual.

---

## 9 · OUTPUT

```
PRODUCTION_AUTH_PROVIDER        FIREBASE
                                (Supabase Auth existe y responde con 4 usuarios,
                                 pero no es la autoridad ni está montado)
SUPABASE_AUTH_MOUNTED           NO
QA_PROD_IDENTITY_DIFF           18  (tabla §4; 5 en el bloque AUTH)
IDENTITY_BLOCKED_CAPABILITIES   81  (de 102; +5 UNKNOWN, +1 INDEPENDENT, +15 fuera de V2)
PRODUCTION_MIGRATION_REQUIRED   YES
PRODUCTION_MUTATIONS            0
AUTH_USERS_CREATED              0
SQL_WRITES                      0
DEPLOY                          NO
NEXT_SAFE_GATE                  V2_PRODUCTION_IDENTITY_MIGRATION_CANDIDATE_R1
                                (sólo con autorización explícita del owner;
                                 no se ha creado ni ejecutado)
```

**Hechos que el encargo no daba y que cambian la lectura:**

1. Production **sí** tiene Supabase Auth operativo (4 usuarios, email/contraseña, confirmación de
   correo exigida) y aun así **no lo usa**: el selector de identidad resuelve a Firebase por
   ausencia de `VITE_AUTH_PROVIDER`.
2. **Cero grants a `anon`** en el sustrato V2 medido en QA. El target no admite siquiera leer las
   reglas sin sesión; la identidad es precondición, no opcional.
3. Production **no tiene ninguna de las 44 funciones** del contrato V2, y su chat privado
   autenticado **no funciona** hoy por la recursión RLS confirmada y no corregida.
4. El sustrato de privacidad de foto (5 buckets) **no existe** en Production; las dos únicas
   operaciones certificadas son inentregables allí.
5. Las tablas de traducción de identidad (`auth_identity_links`, `user_migration_map`) existen desde
   el esquema inicial y **no tienen ni un lector ni un escritor**.
6. `environment-manifest.json` declara `VITE_SUPABASE_ANON_KEY.provided:false` mientras Vercel la
   provee: drift de manifiesto, no fuga.

**VEREDICTO: `V2_PRODUCTION_IDENTITY_SUPABASE_READONLY_RECON_READY`**

**STOP.**
