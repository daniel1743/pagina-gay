# CHACTIVO — Decisiones críticas del owner para la migración V1 → V2

**Gate:** `CHACTIVO_V1_TO_V2_CRITICAL_OWNER_DECISIONS_R1`
**Modo:** `DESIGN_ONLY / DECISION_SUPPORT_ONLY`
**Fecha:** 2026-10-27
**Base:** `CHACTIVO_V1_TO_V2_MIGRATION_RISK_MAP_R1` (aceptado)

> **Invariantes, cumplidas:** sin migración, sin SQL, sin mutación de QA ni
> Production, sin mutación de Firebase ni Supabase, sin deploy.
> Nada de este documento autoriza ejecución. **Las recomendaciones técnicas no son
> decisiones del owner**; cada bloque dice explícitamente cuál es cuál.

---

## 0. Cómo leerlo

Cada bloque `D-MIG-nn` tiene la misma forma:

1. **Hecho verificado** (qué hay realmente, con archivo y línea).
2. **Opciones** con autoridad, quién asigna, auditabilidad, riesgo, interacción
   con RLS, impersonation, migración de datos V1 y defensa contra auto-escalación.
3. **Recomendación técnica** — explícitamente *no* una decisión.
4. **Decisión del owner requerida** — la pregunta exacta, con las respuestas
   posibles.

Los bloques cerrados por el owner (`D-MIG-05`, `06`, `07`, `08`, `09`) no se
vuelven a abrir: se registran como resueltos y se traduce su consecuencia técnica.

---

## D-MIG-01 · Administración y moderación

### Hecho verificado

| Dónde | Cómo se decide hoy el rol |
|---|---|
| Supabase V1 | `profiles.role in ('admin','moderator')`, leído por `public.is_admin_user(uuid)` — `SECURITY DEFINER`, `set search_path = public` (`202608270004:21-33`) |
| Supabase V1 (protección) | trigger `protect_profile_system_fields()`: rechaza cambio de `role`, `is_premium` o `verified` salvo que `request.jwt.claim.role = 'service_role'` (`202608270004:35-48`) |
| Supabase V1 (RPC) | 9 funciones `admin_*` en el esquema `public`, todas colgando de `is_admin_user` |
| Firestore | `users.role` ∈ {admin, administrator, superadmin, support}; `isAdmin()` lo lee del propio documento |
| Firestore (super-admin) | `isSuperAdmin()` compara el email literal `caribenosvenezolanos@gmail.com` |
| **R4 (V2)** | **no existe ninguna columna, tabla ni claim de rol** |

**Consecuencia dura:** si se corta Firebase sin resolver esto, **no queda ningún
administrador** en V2. No es una degradación: es pérdida total de la función.

### Opciones

#### A. Tabla separada de roles (`public.user_roles`)

| Criterio | Evaluación |
|---|---|
| Autoridad | Postgres; la fila es la verdad |
| Quién asigna/revoca | `service_role` exclusivamente; ninguna RPC de cliente |
| Auditabilidad | alta: cada cambio es una fila con `granted_by`, `granted_at`, `revoked_at` |
| Riesgo | bajo; el peligro es reintroducir `profiles.role` por comodidad |
| RLS | `select` sólo por RPC `is_staff()`; sin `select` de cliente sobre la tabla |
| Impersonation | baja: no hay token que falsificar; el rol se lee en cada consulta |
| Migración V1 | directa: una fila por `profiles.role` ∈ {admin, moderator} |
| Auto-escalación | imposible sin `service_role`: ningún cliente puede escribir la tabla |

#### B. Claim server-side (JWT `app_metadata.role`)

| Criterio | Evaluación |
|---|---|
| Autoridad | el emisor del token (hook o Edge con `service_role`) |
| Quién asigna/revoca | el servicio que firma el token |
| Auditabilidad | **baja por defecto**: el claim no deja rastro; hace falta un log aparte |
| Riesgo | **alto por retraso**: revocar un admin no surte efecto hasta que caduque el token o se fuerce refresh |
| RLS | rápido (sin subconsulta), pero RLS depende de un dato que el cliente transporta |
| Impersonation | media: si el claim se emite mal, la base no lo detecta |
| Migración V1 | requiere mapear rol→claim y re-emitir tokens de todos los admins |
| Auto-escalación | bloqueada si el claim vive en `app_metadata` (no editable por el usuario) y **no** en `user_metadata` |

#### C. Tabla de membresía de staff (`public.staff_memberships`)

Como A, pero con modelo explícito de pertenencia: `user_id`, `scope`
(`global`/`room`/`moderation`/`support`), `granted_by`, `granted_at`,
`expires_at`, `revoked_at`, `reason`.

| Criterio | Evaluación |
|---|---|
| Autoridad | Postgres, por fila y por ámbito |
| Quién asigna/revoca | `service_role`; el panel admin **no** se auto-administra |
| Auditabilidad | alta: pertenencia con motivo y caducidad |
| Riesgo | bajo; algo más de esquema |
| RLS | `is_staff(scope)` con `SECURITY DEFINER`, `search_path = ''` |
| Impersonation | baja; permite distinguir «quién moderó» de «quién es admin» |
| Migración V1 | directa; `support` de Firestore tiene dónde vivir |
| Auto-escalación | imposible sin `service_role` |

#### D. Híbrido — recomendado por el diseño, no por el owner

C como **autoridad única**, B sólo como **caché de rendimiento** derivada de C y
siempre revalidada en operaciones sensibles (borrar mensaje, expulsar, leer
contenido privado). C se migra desde V1; el claim se emite desde C.

**Nunca** al revés: un claim no puede ser la única prueba de que alguien es staff.

### Recomendación técnica

**D**: `staff_memberships` como fuente de verdad + `is_staff(scope)` en
`SECURITY DEFINER` con `search_path=''` + claim derivado sólo como optimización.
Fail-closed: sin fila vigente ⇒ `false`. Sin rol por defecto. Sin `profiles.role`.

**Por qué no A sola:** la administración V1 ya distingue `support` de `admin`; una
tabla de un solo rol obliga a decidir después y a migrar dos veces.

### Decisión del owner requerida

- **¿Quién puede nombrar staff en V2?** (a) sólo `service_role` manual, (b) un
  admin de ámbito global, (c) un panel con doble aprobación.
- **¿Existen ámbitos?** (global / por sala / sólo moderación / soporte) o hay un
  único rol administrativo.
- **¿El rol es visible para el propio usuario?** (afecta a la UI de perfil).

> **Actualización 2026-10-27 — `STAFF_AUTHORITY_DECISIONS_CLOSED`.** Las dos
> primeras quedan cerradas: `AUTH-1` adopta `staff_memberships` como autoridad
> canónica (`profiles.role` sólo legado/transición) y `AUTH-2` reserva grant y
> revoke a una autoridad administrativa de máximo nivel, auditada server-side;
> soporte y moderación no pueden conceder. Añádase `AUTH-3`: soporte queda
> aislado de moderación, rewards y eventos, e `is_admin_user()` no es la
> autoridad final de la consola de soporte. Detalle en
> `V2_SUPPORT_STAFF_OPERATIONS_SPEC_R1.md` §0 y §5. **La tercera pregunta
> (visibilidad del rol para el propio usuario) sigue abierta.**
> `staff_memberships` **no existe todavía** físicamente: su diseño es de Agent 2.

---

## D-MIG-02 · Mapa de identidad Firebase → Supabase

### Hecho verificado

| Pieza | Estado |
|---|---|
| `profiles.id uuid references auth.users(id)` | R4:94 — la identidad V2 **es** el UUID de Supabase Auth |
| `user_migration_map(firebase_uid, supabase_user_id unique, migration_status)` | migración 001; `revoke all` en 035; **0 usos en `src/`** |
| `public.users` (remoto) | existe en Production, sin definición en el repo, **legible por `anon`** |
| `public.auth_identity_links` (remoto) | existe, sólo `service_role` (401 a anon) |
| Contraseñas Firebase | **no exportables** (hash propietario) |
| `profiles.email` | **sin índice único** |
| UIDs de Firebase | **públicos en el corpus OPIN** (307 autores; 40 en `likedBy`) |

### Casos que la estrategia debe cubrir

| Caso | Qué impide tratarlo como normal |
|---|---|
| Usuario existente con email verificado | es el único caso con evidencia de propiedad |
| Email **no verificado** en Firebase | no prueba nada; usarlo como llave activa el pre-hijack (T2) |
| Duplicado (mismo email, dos identidades) | `profiles.email` no es único ⇒ no hay error, hay silencio |
| Cuenta sin email (anónima) | no hay llave de enlace posible |
| Perfil sin `auth.users` | imposible por FK `on delete cascade`; si aparece, es corrupción |
| `auth.users` sin perfil | trigger falló o estaba deshabilitado ⇒ alta rota |
| Invitado legacy | `sign_in_provider='anonymous'`; no tiene equivalente en V2 sin decisión |

### Opciones

#### A. Mapa explícito inmutable

Una fila `firebase_uid → supabase_user_id` escrita **sólo** por `service_role`,
sin `select` de cliente, sin `update`, sin `delete`; correcciones por fila nueva.

- **Bien:** determinista, auditable, reversible, no depende del cliente.
- **Mal:** no resuelve por sí solo *cómo* se creó el `supabase_user_id`.
- **Riesgo:** si la tabla es legible (hoy lo es en V1), es un índice de víctimas.

#### B. Enlace al primer login verificado

El usuario entra con Firebase, prueba el email, y en ese momento se crea/vincula
la cuenta Supabase.

- **Bien:** prueba de propiedad real en el instante del enlace.
- **Mal:** mantiene vivo Firebase Auth indefinidamente (contraseñas no
  exportables); exige un bridge que **no existe** en el repo.
- **Riesgo:** pre-hijack si el enlace se hace por email sin verificar.

#### C. Migración administrativa previa

Se crean las cuentas Supabase por lotes, sin sesión del usuario, y el usuario
reclama después (reset de contraseña por email verificado).

- **Bien:** no requiere bridge; Firebase se apaga antes.
- **Mal:** toda cuenta queda «sin dueño verificado» hasta el reclamo ⇒ ventana
  de pre-hijack si el reclamo no exige prueba.
- **Riesgo:** alto si el reclamo es sólo «tengo este email».

#### D. Híbrido — recomendado técnicamente

1. **C** para los emails **verificados**: cuenta creada por lote, marcada
   `pending_claim`.
2. **A** como registro inmutable de la correspondencia, con `status`
   (`imported`/`claimed`/`unclaimed`/`conflict`).
3. **B** sólo como mecanismo de reclamo, con OTP al email — nunca como enlace
   automático por coincidencia de dirección.
4. **Fail-closed:** si el email no está verificado, o hay más de una cuenta, o no
   hay fila en el mapa ⇒ **no se adjunta historial**. Se crea cuenta nueva.

### Reglas que el diseño debe respetar (no negociables técnicamente)

- El mapa **no** es legible por `anon` ni por `authenticated`. Sólo `service_role`.
- El UUID **no** se deriva del UID (nada de `uuid_v5(uid)`): sería adivinable desde
  datos públicos de OPIN.
- Una dirección de email **no** basta para vincular. Se exige OTP + decisión
  registrada si hay conflicto.
- Si el enlace falla, el resultado es **cuenta nueva sin historial**, nunca
  historial sin dueño.

### Decisión del owner requerida

- **¿Qué se hace con quien no reclama su cuenta?** (a) historial inaccesible y se
  conserva, (b) se borra tras N meses, (c) se publica como anónimo.
- **¿Se conserva el login Firebase durante una ventana de transición?** La
  recomendación vigente (auditoría de aislamiento) es **no**.

---

## D-MIG-03 · Duplicados de email

### Hecho verificado

`profiles.email` no tiene índice único en ninguna de las 39 migraciones; el
trigger `handle_new_user_profile` inserta `lower(new.email)` sin comprobar nada.
Por tanto **dos cuentas con el mismo email coexisten sin error**.

### Diseño propuesto (conceptual, no ejecutado)

**Detección**

- Clave de comparación: `btrim(lower(email))`. **No** se aplican reglas de
  proveedor (puntos de Gmail, `+alias`): cambian la identidad de una persona real
  y no son reversibles.
- Se detecta también el caso «mismo humano, dos correos» sólo si el owner aporta
  evidencia externa; no se infiere.

**Quarantine**

- Toda cuenta en conflicto va a estado `conflict` (no se borra, no se enlaza, no
  se le muestra historial).
- La cuarentena es **visible para el owner**, no para el usuario.

**Revisión manual**

- Única vía de resolución. No hay proceso automático.

**Merge prohibido por defecto**

- No se fusionan historiales, mensajes ni relaciones entre dos cuentas. Un merge
  mal hecho mezcla conversaciones privadas de dos personas: es el daño más difícil
  de deshacer de todo el mapa.
- Si el owner decide permitirlo, exige un caso por caso con evidencia escrita y
  reversible.

**Evidencia necesaria para vincular**

1. Control del buzón demostrado por OTP en el momento del enlace.
2. Ninguna actividad reciente en la cuenta destino (ventana a definir por el owner).
3. Decisión registrada: quién, cuándo, por qué, sobre qué dos identidades.
4. Nunca enlace por coincidencia de nombre, foto ni UID público.

### Decisión del owner requerida

- ¿Los duplicados se dejan coexistir (dos cuentas, ninguna con historial) o se
  cuarentenan hasta revisión?
- ¿Existe alguna excepción autorizada a «merge prohibido»?

---

## D-MIG-04 · OPIN y `expiresAt`

### Hecho verificado

- **251 de 262** posts llevan `expiresAt` (medido sobre el volcado, no reportado).
- R4 `opin_posts` **no tiene** columna de expiración, pero su `status` admite el
  valor `'expired'` sin que nada lo escriba hoy.
- Hay comentarios sobre posts ya caducados (`commentCount` > 0 en posts vencidos).
- El corpus es hoy **legible sin login** (`allow read: if true`).

### Opciones e impacto

| Criterio | **A. Conservar caducidad** | **B. Migrar y congelar expiración** | **C. Descartar expiración** | **D. Migrar sólo vigentes** |
|---|---|---|---|---|
| Historial | se conserva con su semántica | se conserva, pero todo queda «vigente» | se conserva sin regla | **se pierde** lo vencido |
| UI | feed con posts que desaparecen | feed estable | feed sin filtro temporal | feed más corto |
| Moderación | posts vencidos dejan de ser visibles | contenido viejo visible para siempre | sin señal temporal | sólo lo reciente expuesto |
| SEO | URLs pueden cambiar de estado | URLs estables | URLs estables | menos URLs |
| Notificaciones | no hay (no existía) | no hay | no hay | no hay |
| Comentarios/referencias | comentarios sobreviven al post | comentarios sobreviven | comentarios sobreviven | **comentarios huérfanos** |
| Coste técnico | +1 columna + job/predicado | ninguno | ninguno | filtrado en importación |
| Reversible | sí | sí | sí | **no** |

**Nota importante:** R4 ya tiene `status='expired'`. La opción A puede implementarse
como columna `expires_at` + transición a ese estado; no hace falta inventar
vocabulario.

### Recomendación técnica

**A** si el producto conserva la mecánica de «publicación efímera»; **B** si el
criterio es archivo permanente. **D no se recomienda**: borra comentarios de
terceros que no son del autor del post.

### Decisión del owner requerida

- ¿Un post OPIN caduca a las 24 h (o el plazo que sea) en V2, o el feed es
  permanente?
- Si caduca: ¿el contenido se oculta o se borra? ¿los comentarios siguen visibles?

---

## D-MIG-05 · BAÚL legacy → PERSONAS *(decisión del owner, registrada)*

### Decisión registrada

> **BAÚL no vuelve como producto independiente.** `BAÚL → PERSONAS`. BAÚL legacy
> es sólo fuente histórica posible. **El nombre BAÚL no debe aparecer en V2.**

### Qué hay realmente en BAÚL (8 tablas)

| Tabla V1 | Contenido | ¿Sirve a Personas? |
|---|---|---|
| `baul_cards` | `intent_type` (6 valores), `intent_text` ≤280, `comuna`, `mostrar_edad`, `foto_url`, `legacy_buscando`, `card_visible`, `intent_expires_at` | **sí, el núcleo**: es exactamente «qué busca esta persona, ahora» |
| `baul_likes` | `(actor_id, target_id)` — interés unidireccional | **sí**: señal de interés interpersonal |
| `baul_matches` | `(user_a, user_b, status)` — interés mutuo | **sí, con cautela**: es una relación, no un perfil |
| `baul_notes` | texto libre ≤500 entre dos usuarios | **no automáticamente**: es mensajería privada disfrazada de nota |
| `baul_visits` | quién visitó a quién, por día | **no** |
| `baul_impressions` | impresiones por día | **no** |
| `baul_footprints` | huellas por día | **no** |
| `baul_match_reads` | estado de lectura de un match | **no** (se deriva) |

### Mapeo conceptual propuesto

| Campo V1 | Destino en Personas | Transformación |
|---|---|---|
| `intent_type` | intención/ disponibilidad | directo (6 → 6) |
| `intent_text` | texto corto de intención | directo, revisar longitud |
| `comuna` | ciudad/zona | **depende de D3** (bio/city en contrato) |
| `foto_url` | foto de perfil | pasa por el flujo privado (nunca URL pública V1) |
| `card_visible` | visibilidad | directo |
| `intent_expires_at` | caducidad de la intención | decidir si se conserva (mismo problema que `expiresAt` de OPIN) |
| `mostrar_edad` | — | **sin destino**: la edad numérica está muerta bajo D1 = A |
| `legacy_buscando` | — | texto heredado; revisar antes de mostrar |

### Qué no debe migrarse por privacidad

- **`baul_visits`, `baul_impressions`, `baul_footprints`**: describen el
  comportamiento de **una persona sobre otra**, sin que la observada lo sepa.
  Reconstruirlas en V2 sería crear un registro de vigilancia que hoy no existe.
  **Descartar.**
- **`baul_notes`**: contienen texto privado entre dos personas. Sólo migrar si el
  owner decide explícitamente que son mensajes y deben conservarse como tales,
  con las mismas reglas que `private_messages`.
- **`baul_likes`/`baul_matches`**: conservar sólo si Personas va a mostrar
  «interés mutuo»; si no, son datos de terceros sin finalidad.

### Decisión del owner requerida (residual)

- ¿Personas conserva `intent_expires_at`?
- ¿`baul_notes` se considera mensajería (se migra) o se descarta?
- ¿`baul_likes`/`matches` alimentan alguna superficie de Personas?

---

## D-MIG-06 · Canales destacados = publicidad *(decisión del owner, registrada)*

### Decisión registrada

> «Canales destacados» era un espacio de **anuncios de anunciantes**. El nombre
> era incorrecto. Clasificación: **`ADVERTISING_LEGACY`**. No diseñar un sistema
> publicitario nuevo.

### Qué existe realmente

| Objeto | Naturaleza | Clasificación |
|---|---|---|
| `public.featured_ads` (025) | anuncio: `title`, `description`, `cta_text`, `url`, `media_type`, `media_url`, `is_active`, `starts_at`, `ends_at`, `click_count`, `created_by` | **`ADVERTISING_LEGACY`** — sí es publicidad |
| Firestore `featured_ads` | espejo del anterior | `ADVERTISING_LEGACY` |
| `AdminFeaturedAdsPanel.jsx` | panel de gestión de anuncios | `ADVERTISING_LEGACY` |
| Firestore **`featured_participants`** | **personas destacadas**, no anuncios | **`PERSON_HIGHLIGHT_LEGACY`** — **no es publicidad** |

> **Hallazgo D6-1.** `featured_participants` no es publicidad: es un listado de
> personas destacadas, legible sin login. No debe confundirse con `featured_ads`
> ni clasificarse como anuncio. Se queda fuera de esta decisión y sigue abierto.

### Lo único que hay que determinar

| Pregunta | Respuesta de este gate |
|---|---|
| ¿Datos históricos que valga la pena conservar? | **No.** `featured_ads` es contenido comercial con `starts_at`/`ends_at`; los anuncios vencidos no tienen valor. `click_count` es métrica de campaña, no de producto. |
| ¿Existe dependencia de migración? | **Sí, una**: `created_by uuid references profiles(id)` — un anuncio sin su creador resuelto es un registro huérfano. Irrelevante si no se migra. |
| ¿Debe descartarse? | **Sí**, salvo que el owner quiera el histórico de `url`/título por motivos comerciales. |
| ¿Alguna infraestructura afecta la migración? | **Sí**: `media_url` puede apuntar al bucket público `card-media` o a Firebase Storage. Si hay anuncios activos con media alojada, apagar Storage los rompe. Verificar antes del apagado. |

### Decisión del owner requerida (mínima)

- ¿Se conserva el histórico de anuncios (sólo lectura) o se descarta por completo?

---

## D-MIG-07 · Foro, estados y rondas *(decisiones del owner, registradas)*

| Feature | Estado asignado por el owner | Qué hay en el repo | Consecuencia técnica inmediata |
|---|---|---|---|
| **Estados 24 h** | `RECOVER_CANDIDATE` — sí se usaron; fotos + reacciones; **no implementar todavía** | Firestore `rooms/{id}/states` («ESTADOS DEL CHAT (24H)», `firestore.rules:495-513`) + SQL `room_states` / `room_state_reactions` (012): **texto ≤160 + 5 reacciones + `expires_at`**, una por usuario y sala | Se conserva el diseño; **no entra en R4**. Ver discrepancia D7-1. |
| **Foro anónimo de apoyo** | `RECOVER_LATER` — candidato fuerte, no inmediato | `forum_threads`, `forum_replies`, `forum_votes` (022) + Firestore (`allow read: if true`) | Fuera de P0; el corpus no se toca. |
| **Rondas temáticas** | `DEFER` — eventos/temas programados con hora y notificaciones a suscriptores | `src/config/scheduledEvents.js`: **4 temas rotando cada 3 h en `principal`**, generados por código, no por usuarios | Ver discrepancia D7-2. |
| **Salud mental / foro psicológico** | `DEFER_INDEFINITE` | no hay implementación propia identificada | Nada que migrar. |

> **Discrepancia D7-1 — `UNVERIFIED`.** El owner recuerda **fotos** en los
> estados. Las dos implementaciones presentes en el repo son **texto + reacciones**:
> `room_states` no tiene columna de imagen y `ChatStatesStrip.jsx` no sube archivos
> (`MAX_STATE_LENGTH = 160`). Puede que las fotos existieran sólo en una versión
> anterior, o en una colección que el repo no contiene. **No se asume**: si se
> recupera el feature, la foto es requisito nuevo, no herencia.

> **Discrepancia D7-2 — `UNVERIFIED`.** El owner describe rondas «programadas por
> usuarios con hora y notificaciones a suscriptores». Lo que existe es una
> rotación **hardcodeada** cada 3 horas, sin autoría de usuario y **sin tabla de
> suscriptores** (búsqueda de «suscriptor» sólo devuelve listeners in-app). Si las
> rondas de usuario existieron, no están en este repositorio.

**Efecto en la matriz:** ninguno de los cuatro entra en P0. Los cuatro pasan a
`DEFER`/`RECOVER_*` con su motivo escrito, no a `DO_NOT_MIGRATE`: son
**aplazamientos decididos**, no descartes.

---

## D-MIG-08 · Notificaciones — `PRODUCT_CRITICAL`

### Decisión registrada

> Las notificaciones **no** pueden quedar como `DEFER` genérico. Son
> `PRODUCT_CRITICAL`. Agent 3 audita el comportamiento end-to-end; **este gate no
> duplica esa auditoría** y se limita a las dependencias de migración.

### Dependencias de migración V1 → V2

| Pieza | Dónde | Qué pasa al migrar |
|---|---|---|
| Tokens push | Firestore `users/{uid}.fcmTokens` (`pushNotificationService.js:148-161`, `arrayUnion`) | **No se copian.** Ver abajo. |
| Clave VAPID | `pushNotificationService.js` (`VAPID_KEY`) | atada al proyecto Firebase; inútil fuera de él |
| Preferencias | no hay tabla dedicada; `user_preferences.preferences` (jsonb) y el documento `users` | hay que decidir si se importan; hoy no se sabe qué claves existen |
| Historial | `notifications` (002): `title`, `content`, `type`, `entity_type`, `entity_id`, `read_at` | **sí migrable** como historial de sólo lectura |
| Sistema | `systemNotifications` (Firestore) + `dispatchUserNotification` (callable) | dos canales, uno por proveedor |
| Push real en Supabase | **no-op por diseño** (documentado en la auditoría de aislamiento) | V2 nace sin push si no se construye |

### Qué **no** debe copiarse

1. **Tokens FCM.** Son credenciales de entrega ligadas a un proyecto y a un
   navegador. Copiarlos a V2 produce envíos fallidos o, peor, entrega a una app
   que ya no existe. Un token no es un dato del usuario: es un canal efímero.
2. **Estados de entrega** (`delivered`, `sent`): describen un canal que se apaga.
3. **Contadores de no leídos derivados del canal** (badge del navegador).
4. **`actor_id` sin resolver**: un historial con actor huérfano es un registro
   roto.

### Cómo evitar tokens inválidos o de otro proveedor

- El token se registra **después** del cutover, desde la app V2, contra el proyecto
  de push que V2 use. Nunca por importación.
- Si V2 no tiene canal push en P0, **no se promete** push en el contrato: es
  preferible un contrato honesto a un permiso de notificaciones que no entrega.
- Todo envío falla cerrado: sin token válido registrado ⇒ no se envía; sin
  preferencia explícita ⇒ no se envía.

### Riesgos durante la coexistencia

| # | Riesgo | Por qué importa |
|---|---|---|
| N1 | **Doble notificación** | V1 y V2 escriben historial distinto del mismo evento; el usuario ve dos veces lo mismo |
| N2 | Envío desde V1 a usuarios que ya sólo usan V2 | el token V1 sigue en el documento `users`; la notificación llega a una app que el usuario ya no abre |
| N3 | Envío desde V2 a usuarios que siguen en V1 | si V2 importa historial y además envía, el usuario recibe dos canales |
| N4 | Historial duplicado al reimportar | sin clave de idempotencia por evento, cada reintento duplica |
| N5 | Preferencias perdidas | un usuario que había silenciado un tipo recibe todo de nuevo |

**Regla de coexistencia:** un solo emisor por evento. Mientras V1 emita, V2 **no**
emite para ese tipo; el corte se hace por tipo de notificación, no por fecha.

### Decisión del owner requerida

- ¿V2 necesita push en P0, o basta historial in-app?
- ¿Se importa el historial de notificaciones V1 (con `read_at`) o se empieza limpio?
- ¿Se importan preferencias, y bajo qué forma (tabla o `preferences` jsonb)?

---

## D-MIG-09 · Legacy definitivamente descartado — `DO_NOT_RECOVER`

| # | Objeto | Qué es realmente (verificado) | Motivo del descarte |
|---|---|---|---|
| 1 | **GPS / distancia exacta** | `discoverable_user_locations` (Firestore), `updateTarjetaPresence`, `comuna` aproximada | Dato de localización de terceros, escrito por el cliente. No se reconstruye ni se migra. |
| 2 | **Bots / Companion AI legacy** | `CompanionWidget.jsx`, `botCoordinator.js.backup` | Simulación de personas; incompatible con un producto que declara presencia real. |
| 3 | **Chat viejo** | implementación Firestore de `private_chats` / `messages` (sustituida por el adapter Supabase) | Se conserva el **corpus** si el owner lo decide; el **código** no se recupera. |
| 4 | **Gaming** | `/gaming` y `/chat/gaming` redirigen a `/chat/principal`; no hay feature | Nada que recuperar. La landing existe sólo por SEO. |
| 5 | **Videochat** | **no existe**: `/video-chat-gay` es una landing SEO servida por `GamingLandingPage.jsx` | No hubo videollamada. No hay nada que descartar ni que migrar. |
| 6 | **Backups y restos** | `*.BACKUP.js`, `*.OPTIMIZADO.js`, `*.backup`, `firestore.rules.bak`, `a52_restore.sql`, `dist/` | Ninguno entra en V2. `a52_restore.sql` es además un riesgo activo (re-concede DML a `anon`). |
| 7 | **«Verificación» por participación** | `user_verification` (racha: `consecutive_days`, `longest_streak`, `total_days`) + `set_my_verification(boolean)` **ejecutable por `authenticated`**, que se auto-concede con 30 días de racha | No es verificación: es asistencia. Se descarta como insignia y **no se migra**. Si se quiere alguna marca de antigüedad, se diseña aparte y con nombre honesto. |
| 8 | **Patrones Firebase inseguros** | 15 `allow read: if true`; `/users` escribible por el dueño salvo `role`; email de super-admin literal; presencia escrita por cliente; Storage autorizado por `firestore.get`; bloqueo como subcolección de cliente | No se replican bajo ninguna justificación de compatibilidad. |

---

### OWNER DECISIONS STILL REQUIRED

| # | Decisión | Bloquea | Opciones |
|---|---|---|---|
| **O1** | Quién nombra staff y con qué ámbitos (D-MIG-01) | migración de admins; cutover | servicio_role manual / admin global / doble aprobación |
| **O2** | Qué pasa con quien no reclama su cuenta (D-MIG-02) | cierre de identidad | historial inaccesible · borrado tras plazo · publicación anónima |
| **O3** | ¿Se conserva login Firebase durante transición? (D-MIG-02) | toda la fase de identidad | sí (caro) / no (recomendado) |
| **O4** | Duplicados: coexistir o cuarentenar (D-MIG-03) | fase 2 | coexistir / cuarentena |
| **O5** | ¿Existe excepción autorizada a «merge prohibido»? (D-MIG-03) | fase 2 | no / sí con evidencia caso a caso |
| **O6** | ¿OPIN caduca en V2? y si sí, ¿oculta o borra? (D-MIG-04) | fase 7 | conservar / congelar / descartar / sólo vigentes |
| **O7** | ¿Personas conserva `intent_expires_at`? (D-MIG-05) | fase 7 | sí / no |
| **O8** | ¿`baul_notes` se considera mensajería? (D-MIG-05) | fase 7 | migrar como privados / descartar |
| **O9** | ¿`baul_likes`/`matches` alimentan Personas? (D-MIG-05) | fase 7 | sí / no |
| **O10** | ¿Se conserva histórico de anuncios? (D-MIG-06) | ninguna fase crítica | sí sólo lectura / descartar |
| **O11** | ¿Push en P0? ¿Importar historial y preferencias? (D-MIG-08) | fase 8 | push sí/no · historial sí/no · preferencias sí/no |
| **O12** | ¿Qué es `featured_participants`? (no es publicidad) | clasificación pendiente | feature social / descartar / otro |

### OWNER DECISIONS ALREADY RESOLVED

| # | Decisión | Fecha | Efecto |
|---|---|---|---|
| R1 | **BAÚL no vuelve como producto independiente** → `BAÚL → PERSONAS`; no usar el nombre en V2 | 2026-10-27 | matriz: BAÚL pasa de `DEFER` a **fuente histórica de Personas**; 3 tablas descartadas por privacidad |
| R2 | **«Canales destacados» = publicidad**, no feature social | 2026-10-27 | clasificado `ADVERTISING_LEGACY`; no se diseña sistema publicitario |
| R3 | **Estados 24 h** = `RECOVER_CANDIDATE`; no implementar todavía | 2026-10-27 | fuera de P0, no descartado |
| R4 | **Foro anónimo de apoyo** = `RECOVER_LATER` | 2026-10-27 | fuera de P0, no descartado |
| R5 | **Rondas temáticas** = `DEFER` | 2026-10-27 | fuera de P0 |
| R6 | **Salud mental / foro psicológico** = `DEFER_INDEFINITE` | 2026-10-27 | sin trabajo |
| R7 | **Notificaciones** = `PRODUCT_CRITICAL` | 2026-10-27 | deja de ser `DEFER` genérico |
| R8 | **Confirmar cada bloqueo técnico con verificación en el proyecto real** | 2026-10-27 | toda lectura de datos requiere autorización explícita |

### TECHNICAL RECOMMENDATIONS

> Recomendaciones, **no** decisiones. Cada una cae si el owner decide otra cosa.

1. **Roles:** tabla `staff_memberships` como autoridad única; claim sólo como
   caché revalidada. Nunca `profiles.role` otra vez.
2. **Identidad:** híbrido C+A+B con fail-closed — sin prueba de email, sin
   historial. UUID aleatorio, jamás derivado del UID.
3. **Duplicados:** cuarentena, revisión manual, merge prohibido por defecto.
4. **OPIN:** conservar `expires_at` como columna y usar el `status='expired'` que
   R4 ya declara; nunca sólo vigentes (deja comentarios huérfanos).
5. **Personas:** migrar `baul_cards` (intención), descartar visitas/impresiones/
   huellas, tratar notas como mensajería.
6. **Notificaciones:** no copiar tokens; un solo emisor por tipo de evento
   durante la coexistencia; si no hay push en P0, no prometerlo en el contrato.
7. **Verificación:** no migrar `user_verification`; es racha de asistencia.
8. **Storage:** ninguna foto heredada se sirve desde un bucket público en V2.

### MIGRATION BLOCKERS

| # | Bloqueo | Por qué detiene la migración |
|---|---|---|
| B1 | **Rol administrativo sin destino** (O1) | sin admin no hay operación después del cutover |
| B2 | **Mapa de identidad y su exposición** | la tabla existe y hoy es legible por `anon`; UIDs públicos en OPIN |
| B3 | **Cuentas duplicadas sin decisión** | un merge mal hecho mezcla conversaciones privadas |
| B4 | **Contraseñas Firebase no exportables** | condiciona cualquier opción que «conserve el login» |
| B5 | **Bloqueos y privacidad interpersonal** | perder un bloqueo expone a una persona a otra |
| B6 | **Retención de mensajes** | V1 la tenía por job horario; V2 no tiene ninguna |
| B7 | **Tokens push** | copiarlos produce envíos muertos o duplicados |
| B8 | **`profiles.email` sin unicidad** | no hay barrera técnica contra duplicados |
| B9 | **Estado real de la ACL de Production** | el snapshot de 2026-10-20 registra DML de `anon` en 28 tablas; no verificado en vivo |

### CAN WAIT

| Tema | Por qué puede esperar |
|---|---|
| Foro, salud mental, rondas | decisión del owner ya tomada (`DEFER`/`DEFER_INDEFINITE`) |
| Estados 24 h | `RECOVER_CANDIDATE`, no P0 |
| Histórico de anuncios | sin dependencia de producto |
| `featured_participants` | sin uso en V2 |
| Analítica, rewards, esencias, badges | sin destino en R4 y sin consumidor en V2 |
| `tarot_cards` | objeto remoto sin referencia en el repo |
| Tickets | dependen de `adminService` (Firebase) y de la auditoría de Agent 3 |
| Exportación de historial de chat | contenido íntimo; requiere decisión propia |

---

## Cierre

Este documento **no ejecuta, no autoriza y no decide**. Registra ocho decisiones
del owner ya tomadas, traduce su consecuencia técnica, y deja doce preguntas
abiertas con sus opciones. Las recomendaciones técnicas están separadas a
propósito: ninguna debe leerse como una decisión del owner.

**Entregable complementario:** `CHACTIVO_V1_TO_V2_MIGRATION_MATRIX_R1.md`
actualizado en modo `DESIGN_ONLY` para reflejar R1–R7 y las filas `DO_NOT_RECOVER`.

```
CHACTIVO_V1_TO_V2_CRITICAL_OWNER_DECISIONS_READY
```
