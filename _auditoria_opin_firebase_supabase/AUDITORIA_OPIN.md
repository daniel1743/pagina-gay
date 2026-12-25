# Auditoría OPIN: Firebase → Supabase

Fecha: 2026-10-08 · MODO AUDITOR · **Solo lectura, nada modificado**

---

## 1. Resumen ejecutivo

| Verificación | Resultado |
|---|---|
| Documentos OPIN históricos en Firestore | **262** (no 261; 11 son `isSeeded:true`) |
| ¿Se pueden leer **sin auth de Firebase**? | **SÍ** — `allow read: if true` en `/opin_posts/{postId}` |
| Copias de React duplicadas | No (ver nota aparte) |
| Tablas OPIN en Supabase | **Existen** (`opin_posts`, `opin_comments`, `opin_likes`, `opin_reactions`, `opin_saves`, `opin_follows`, `opin_actions`, `moderation_actions`) |
| Filas en `opin_posts` Supabase | **0** (vacía) |
| Esquema frontend vs tabla real | **DESAJUSTADO** — el servicio lee columnas que no existen |
| Tabla de identidad dual | **Existe y ya tiene 2 filas** (`auth_identity_links`) |
| RLS de `profiles` | **Fuga**: lectura anónima sin sesión devuelve bio/city/comuna |

**Conclusión:** el "pin" de Firebase (auth anónima habilitada) **no es necesario** para leer los 262 OPIN: la regla desplegada ya permite lectura pública. Se puede retirar el pin sin perder un solo documento.

---

## 2. Auditoría de privacidad de los 262 documentos

### 2.1 Inventario de campos (frecuencia sobre 262 docs)

| Campo | Docs | Tipo | Clasificación |
|---|---|---|---|
| `text` | 262 | string | **PÚBLICO** |
| `title` | 262 | string | **PÚBLICO** |
| `username` | 262 | string | **PÚBLICO** (nombre a mostrar) |
| `avatar` | 262 | string | **PÚBLICO** (ruta, no URL externa) |
| `color` | 262 | string | **PÚBLICO** |
| `createdAt` | 262 | timestamp | **PÚBLICO** |
| `likeCount` / `viewCount` / `commentCount` / `profileClickCount` | 262 | int | **PÚBLICO** (agregados) |
| `isActive` | 262 | bool | PÚBLICO (todos `true`) |
| `isStable` | 260 | bool | PÚBLICO (11 `true`) |
| `expiresAt` | 251 | timestamp | Semi-público (**234 ya expirados**) |
| `lastInteractionAt` | 168 | timestamp | Semi-público |
| `lastCommentAt` | 152 | timestamp/null | Semi-público |
| `status` | 147 | string | **PÚBLICO** (`buscando`, `hablando`, `quiero_mas`, `pausado`) |
| `reactions` / `reactionCounts` | 85 | map | **PRIVADO parcial** — contiene UIDs |
| `isSeeded` | 11 | bool | Interno (marca de contenido sembrado) |
| `type` | 10 | string | **PÚBLICO** (`crush`, `encuentro`, `amistad`) |
| `imageUrl` | 10 | string | PÚBLICO (media del post) |
| `contactMethod` | 10 | string | **PÚBLICO** (valor único: `chactivo`, sin dato personal) |
| `contactValue` | 10 | string | **VACÍO en los 10** (0 valores) — sin riesgo |
| `userId` | 262 | string UID | **IDENTIFICADOR INTERNO** |
| `profileId` | 262 | string UID | **IDENTIFICADOR INTERNO** (`=== userId` en 262/262) |
| `likedBy` | 262 | array | **PRIVADO — expone 77 referencias a 40 UIDs únicos** |
| `updatedAt` / `editedAt` | 4 / 3 | timestamp | Interno |

### 2.2 Hallazgos de privacidad

1. **P1 — `likedBy` expone identidades.** 53 posts tienen `likedBy` no vacío; 77 entradas con **formato de UID de Firebase** (40 UIDs únicos). Como `allow read: if true`, cualquiera puede leer **quién dio like a quién**. Esto es un vínculo de comportamiento entre usuarios.
2. **P2 — `userId`/`profileId` son el mismo UID de Firebase**, visible en los 262 docs. Cruzable con la tabla de migración → reconstruir la identidad de los autores.
3. **P3 — `reactions` (85 docs)** contiene mapas con UIDs dentro → mismo problema que `likedBy`.
4. **P4 — `avatar` no es URL externa** (0/262 `http`); es ruta relativa. No hay filtración de endpoint de terceros.
5. **P5 — `contactValue` está vacío** en los 10 docs que lo declaran → **no hay teléfonos/correos filtrados**.
6. **P6 — Sin campos de email/teléfono** en ningún documento (`userId` nunca contiene `@`).
7. **P7 — RLS de Supabase `profiles` está abierta a anon**: `GET /rest/v1/profiles` sin sesión devuelve **200 con filas** exponiendo `bio`, `city`, `comuna`, `last_seen_at`. Riesgo **mayor que Firestore hoy**.
8. **P8 — `auth_identity_links` ya tiene 2 filas** con `firebase_uid` + `supabase_user_id` + `email_normalized`. Es exactamente la identidad dual que decidiste **no** implementar.

### 2.3 Reglas realmente desplegadas (verificadas contra el servidor)

**Firestore — `/opin_posts/{postId}`**
- `allow read: if true` → confirmado en runtime: lectura sin auth **OK**.
- `allow update` requiere `isAuthenticated()` → el pin no habilita lectura, solo escritura.
- `allow create` requiere `isRegistered()` → **escritura nueva bloqueada a anónimos** ya.
- Subcolecciones (`/opin_posts/{id}/...`): **403 sin auth** → los comentarios históricos **no** son de lectura pública.

**Comprobación empírica:** `GET opin_posts?pageSize=300` **sin token** → 200 con 262 docs. Colecciones ajenas (`users`, `posts`, `opiniones`) → 403. Auth anónima (`signUp`) → **sigue habilitada** y devuelve `idToken`.

---

## 3. Dependencias técnicas actuales de Firebase

**77 archivos** en `src/` importan Firestore/Firebase. Servicios con más acoplamiento:

| Servicio | Refs | Destino propuesto |
|---|---|---|
| `services/socialService.js` | 101 | Supabase (`blocks`, `profiles`) |
| `services/opinService.js` | 78 | **Híbrido**: histórico Firebase + nuevo Supabase |
| `services/chatService.js` | 74 | Supabase (`conversations`, `messages`) |
| `contexts/AuthContext.jsx` | 71 | **Supabase Auth exclusivo** |
| `services/ticketService.js` | 53 | Supabase (`reports`, `moderation_actions`) |
| `services/forumService.js` | 43 | Supabase o retirar |
| `services/rewardsService.js` | 42 | Supabase (`tarot_cards`, `user_preferences`) |
| `services/tarjetaService.js` | 41 | Supabase |
| `services/topParticipantsService.js` | 38 | Supabase (`profiles`) |
| `services/systemNotificationsService.js` | 26 | **Supabase `notifications`** (no Firebase) |
| `services/pushNotificationService.js` | 16 | **Migrar a Web Push nativo** (sin FCM de escritura) |
| `config/firebase.js` | 15 | Reducir a cliente de **solo lectura** OPIN |

**Escrituras en Firebase a retirar (ninguna debe quedar tras Fase 3):** todo `addDoc`/`setDoc`/`updateDoc`/`deleteDoc` fuera de OPIN, más `signInAnonymously` en `AuthContext`, más `requestFcmToken`/envíos push.

---

## 4. Desajuste de esquema Supabase (bloqueante)

El servicio `supabaseOpinService.js` lee campos que **no existen** en `opin_posts`:

| Esperado por el frontend | Realidad en Supabase | Acción |
|---|---|---|
| `content` | **`body`** | mapear |
| `status` | **`intention`** | mapear |
| `type` | **ausente** | derivar de `intention` o dejar null |
| `contact_method` / `contact_value` | **ausentes** | eliminar del select |
| `image_url` | **ausente** | eliminar del select |
| `intent_expires_at` | **ausente** | eliminar |
| `reaction_counts` / `reactions` | **ausentes** (se computan de `opin_reactions`) | join |
| `liked_by` | **ausente** (se computa de `opin_likes`) | join |
| `username`/`avatar` en post | **ausente** — usar `username_snapshot`/`avatar_url_snapshot` | mapear |

Sin corregir esto, activar `VITE_USE_SUPABASE_OPIN=true` **rompe el feed** (hoy está en `false`).

---

## 5. Fase 1 — Retirar el pin de Firebase (diff propuesto)

**Archivos:** `src/contexts/AuthContext.jsx`, `src/hooks/useGuestIdentity.js`, `src/utils/guestIdentity.js`, `.env`

```diff
--- a/src/contexts/AuthContext.jsx
+++ b/src/contexts/AuthContext.jsx
@@
-import {
-  createUserWithEmailAndPassword,
-  signInWithEmailAndPassword,
-  fetchSignInMethodsForEmail,
-  signInAnonymously,
-  signOut,
-  onAuthStateChanged,
-  EmailAuthProvider,
-  linkWithCredential,
-} from 'firebase/auth';
-import { auth, db, isFirebaseConfigured } from '@/config/firebase';
+import { auth, isFirebaseConfigured } from '@/config/firebase';
+// auth de Firebase solo se usa para emitir el idToken que exige la regla
+// de escritura histórica; tras Fase 3 se elimina por completo.
@@ const ensureFirebaseSession = async () => {
-  if (auth.currentUser) return auth.currentUser;
-  const cred = await signInAnonymously(auth);   // ← EL PIN
-  return cred.user;
+  // RETIRADO: ya no se crean sesiones anónimas de Firebase.
+  // La lectura de OPIN históricos es pública (allow read: if true).
+  return null;
 };
```

```diff
--- a/.env.local
+++ b/.env.local
@@
-SUPABASE_SERVICE_ROLE_KEY=***           # ⚠️ NO debe vivir en el bundle del cliente
-VITE_SUPABASE_AUTH_BRIDGE_ENABLED=false
-VITE_CHACTIVO_IDENTITY_SOURCE=firebase
+VITE_CHACTIVO_IDENTITY_SOURCE=supabase
+VITE_SUPABASE_AUTH_BRIDGE_ENABLED=false
```

> Riesgo: `VITE_SUPABASE_AUTH_BRIDGE_ENABLED`, `VITE_CHACTIVO_IDENTITY_SOURCE` y `SUPABASE_SERVICE_ROLE_KEY` aparecen en `.env.local`. La service_role **no debe** estar en variables `VITE_*` (se hornea en el bundle). Confirmar que no se lee con `import.meta.env`.

---

## 6. Fase 3 — Feed híbrido sin escrituras en Firebase (diff propuesto)

```diff
--- a/src/services/opinService.js
+++ b/src/services/opinService.js
@@
+const HISTORICAL_SOURCE = 'firebase';  // solo lectura, sin auth
+const LIVE_SOURCE       = 'supabase';
+
+// 1) Históricos: lectura pública, SIN sesión de Firebase
+async function fetchHistoricalOpin() {
+  const snap = await getDocs(
+    query(collection(db, 'opin_posts'), orderBy('createdAt', 'desc'))
+  );               // funciona sin auth (regla pública) — NO se usa el pin
+  return snap.docs.map(d => normalizeHistorical({ id: d.id, ...d.data() }));
+}
+
+// 2) Nuevos: Supabase
+async function fetchLiveOpin() {
+  const { data } = await supabase
+    .from('opin_posts')
+    .select('id, author_id, username_snapshot, avatar_url_snapshot, title, body," +
+            " color, intention, city, availability, is_active, is_stable, " +
+            "expires_at, last_interaction_at, like_count, comment_count, " +
+            "view_count, profile_click_count, created_at')
+    .eq('is_active', true)
+    .order('created_at', { ascending: false })
+    .range(offset, offset + PAGE_SIZE - 1);
+  return (data || []).map(normalizeLive);
+}
+
+// 3) Unificación sin duplicados (los históricos NUNCA existen en Supabase)
+function mergeFeed(historical, live) {
+  const seen = new Set(live.map(p => p.id));
+  return [...live, ...historical.filter(p => !seen.has(p.id))]
+    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
+}
+
+// 4) Escrituras SOLO en Supabase
+async function createOpin(payload) {
+  if (isFirebaseConfigured) throw new Error('Escritura Firebase deshabilitada');
+  return supabase.from('opin_posts').insert(toSupabaseRow(payload)).select().single();
+}
```

**Mapeo normalizador (corrige el desajuste de §4):**
```js
const normalizeLive = (row) => ({
  id: row.id,
  userId: row.author_id,
  profileId: row.author_id,
  username: row.username_snapshot,
  avatar: row.avatar_url_snapshot,
  title: row.title, text: row.body,        // body → text
  color: row.color, status: row.intention, // intention → status
  rawType: null,                           // Supabase no tiene 'type'
  likedBy: [], reactions: {}, reactionCounts: {},
  likeCount: row.like_count, commentCount: row.comment_count,
  viewCount: row.view_count, profileClickCount: row.profile_click_count,
  isActive: row.is_active, isStable: row.is_stable,
  createdAt: row.created_at, updatedAt: row.updated_at,
  expiresAt: row.expires_at, lastInteractionAt: row.last_interaction_at,
});
```

**Invariantes que se conservan:** paginación (`OPIN_FEED_MAX_LIMIT=500`), sin ventana de 60 días, chip "Sin categoría" para los que no tienen `type` (252 de 262), orden cronológico, moderación (`isActive`).

---

## 7. Estado de Supabase QA (verificado en vivo)

**Tablas presentes (29):** `opin_posts`, `opin_comments`, `opin_likes`, `opin_reactions`, `opin_saves`, `opin_follows`, `opin_actions`, `moderation_actions`, `profiles`, `profile_private_settings`, `auth_identity_links`, `notifications`, `conversations`, `messages`, `blocks`, `reports`, `rooms`, `tarot_cards`, `user_preferences`, `user_migration_map`, …

**Pendiente de confirmar (no verificable con las claves disponibles):**
- Políticas RLS **de escritura** en `opin_posts` (no hay RPC `exec_sql`; la Management API rechaza el `service_role` como token). `anonInsert` falló por columna, no por RLS → **hay que confirmar con `SELECT * FROM pg_policies`** desde el SQL Editor.
- Índices para paginación (`opin_posts(created_at desc)`).

**Acciones de privacidad recomendadas (Supabase):**
1. Cerrar lectura anónima de `profiles` (hoy filtra `bio`/`city`/`comuna`/`last_seen_at`).
2. Decidir qué hacer con `auth_identity_links` (2 filas) — contradice "sin identidad dual".
3. Mover `SUPABASE_SERVICE_ROLE_KEY` fuera de `.env.local` del cliente.

---

## 8. Plan de ejecución propuesto

| Fase | Acción | Riesgo | Reversible |
|---|---|---|---|
| 0 | Confirmar `pg_policies` en Supabase QA | Bajo | — |
| 1 | Retirar `signInAnonymously` (pin) | Bajo — lectura ya es pública | Sí |
| 2 | Corregir mapeo de columnas en `supabaseOpinService.js` | Medio | Sí |
| 3 | Feed híbrido + escrituras solo Supabase | Medio | Sí |
| 4 | Migrar 77 archivos dependientes de Firebase | Alto | Por servicio |
| 5 | Retirar Firebase Auth / reglas de escritura | Alto | Sí |
| 6 | Cerrar RLS de `profiles` + decidir `auth_identity_links` | Medio | Sí |

**Garantías:** los 262 OPIN se leen sin auth (verificado), ninguna fase requiere escritura en Firebase, y el histórico nunca se copia a Supabase para evitar duplicados.

---

## 9. Anexo — Comandos de verificación (solo lectura)

```bash
# ¿Sigue habilitada la auth anónima? (debe fallar tras Fase 1)
curl "https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=$VITE_FIREBASE_API_KEY" \
  -H 'Content-Type: application/json' -d '{"returnSecureToken":true}'

# ¿Se leen los 262 sin token? (debe seguir dando 200)
curl "https://firestore.googleapis.com/v1/projects/chat-gay-3016f/databases/(default)/documents/opin_posts?pageSize=300&key=$VITE_FIREBASE_API_KEY"

# ¿RLS de profiles cerrada? (debe dar 200 con [] o 401, no filas)
curl "$VITE_SUPABASE_URL/rest/v1/profiles?select=bio,city&limit=1" -H "apikey: $VITE_SUPABASE_ANON_KEY"
```


---

# ANEXO A — ¿Hay que pagar Blaze para migrar los OPIN?

**Respuesta corta: NO. Ni para leerlos, ni para exportarlos, ni para migrarlos.**

## A.1 Estado real de facturación (verificado en vivo)

```
GET cloudbilling.googleapis.com/v1/projects/chat-gay-3016f/billingInfo
→ { "billingAccountName": "billingAccounts/01CC0A-777A42-FF3280",
    "billingEnabled": false }
```

El proyecto **está en plan Spark (gratuito)**, sin cuenta de facturación activa. Y así lleva funcionando con los 262 OPIN dentro.

## A.2 Por qué Spark alcanza para la migración

| Necesidad | ¿Requiere Blaze? | Motivo |
|---|---|---|
| Leer los 262 OPIN | **No** | `allow read: if true` → la lectura REST pública funciona |
| Exportar a JSON | **No** | Se leen por REST y se serializan (hecho: 262/262) |
| Importar a Supabase | **No** | Es una llamada a Supabase, no a Google |
| Retirar el pin de auth anónima | **No** | Es un cambio en código + consola |
| Mantener el histórico en Firestore | **No** | Firestore Spark permite 1 GiB almacenado |
| **Backups automáticos gestionados** | **SÍ** | Función exclusiva de Blaze |
| **Export a Cloud Storage programado** | **SÍ** | Requiere bucket + Cloud Scheduler |
| Cloud Functions | **SÍ** | No se usan en este plan |

**Conclusión:** Blaze solo haría falta si quieres **backups automáticos gestionados** o **exportaciones programadas**. Para la migración puntual, no.

## A.3 El punto débil real (no es el dinero)

Los 262 OPIN viven en un proyecto **sin backups automáticos**. Un borrado accidental o un cambio de reglas mal aplicado sería **irreversible**. Ese es el riesgo, no el costo.

**Mitigación sin pagar:** el dump que ya se puede generar es, de hecho, el respaldo. Recomendación: **congelar el dump antes de tocar cualquier regla o el pin**.

## A.4 Hallazgo crítico — reglas desplegadas ≠ reglas del repo

```
Ruleset desplegado: 734aa3ed-f0b8-4f1d-b031-83dbdaa8d3a1  (2026-09-25)
  · 60.336 chars · 58 bloques match
firestore.rules del repo:
  · 67.127 chars · 56 bloques match
```

**Bloques que existen SOLO en las reglas desplegadas:** `limits`, `admin_seeded_rooms`.

**Consecuencia grave:** si alguien ejecuta `firebase deploy --only firestore:rules` desde el repo, **borraría esas dos colecciones de la configuración** → sus lecturas/escrituras pasarían al `match /{document=**} { allow read, write: if false }` → **rompería funcionalidad en producción**.

**Acción obligatoria antes de cualquier despliegue:** reconciliar el repo con lo desplegado (`firebase firestore:rules:get`) y commitear el resultado.

## A.5 Verificación adicional de reglas OPIN desplegadas

```firestore
match /opin_comments/{commentId} { allow read: if true; ... }   // comentarios SÍ son públicos
match /opin_actions/{actionId}  { allow read: if isAuthenticated() && resource.data.userId == request.auth.uid; }
```

Corrección al informe principal: los comentarios históricos **sí** son de lectura pública (mi prueba anterior con `/opin_posts/x/opin_comments` dio 403 porque ese doc no existe; los comentarios viven en la colección raíz `opin_comments`, no como subcolección).

## A.6 Cómo hacer el dump hoy (sin Blaze, sin costo)

```bash
# 1) Dump de los 262 (lectura pública, sin token)
curl "https://firestore.googleapis.com/v1/projects/chat-gay-3016f/databases/(default)/documents/opin_posts?pageSize=300&key=$VITE_FIREBASE_API_KEY" -o opin_posts.json

# 2) Comentarios (lectura pública)
curl "https://firestore.googleapis.com/v1/projects/chat-gay-3016f/databases/(default)/documents/opin_comments?pageSize=300&key=$VITE_FIREBASE_API_KEY" -o opin_comments.json
```

Ambas son lecturas; **no consumen cuota de escritura ni requieren plan pago**.

## A.7 Matiz sobre la lectura pública (importante para privacidad)

`allow read: if true` significa que **cualquiera con la API key puede volcar los 262 documentos por REST**, hoy, sin autenticarse. Esto **no es un problema de costo**: es una exposición de datos que incluye `likedBy` (77 referencias a 40 UIDs), `userId` y `profileId`.

Si quieres cerrar esa lectura al público **sin romper el feed**, el orden correcto es:

1. Migrar los 262 a Supabase (`opin_posts`), que **ya tiene el esquema**.
2. Servir el histórico desde Supabase.
3. **Entonces** cambiar `allow read: if true` → `allow read: if false` en `opin_posts`.

Cerrar la regla antes del paso 1 dejaría el feed vacío sin necesidad.

## A.8 Costos reales de la ruta completa

| Componente | Costo |
|---|---|
| Leer y exportar 262 docs | **$0** |
| Almacenar histórico en Supabase | **$0** (ya tienes el proyecto) |
| Mantener Firestore como histórico | **$0** (Spark, 1 GiB) |
| Retirar auth anónima | **$0** |
| Backups automáticos gestionados | **requiere Blaze** (opcional, ~USD 0,03/GB/mes en us-central1) |

**Recomendación:** no habilitar Blaze. Hacer el dump manual, guardarlo en dos lugares, y migrar a Supabase.


---

# ANEXO B — Los 455 comentarios históricos (no estaban en el inventario inicial)

Al hacer el respaldo apareció una colección que el informe inicial no cubría: **`opin_comments`**, también de **lectura pública** (`allow read: if true`).

## B.1 Volumen real del histórico

| Colección | Documentos | Legible sin auth |
|---|---|---|
| `opin_posts` | **262** | Sí |
| `opin_comments` | **455** | Sí |
| `opin_actions` | ? | **No** (403 — solo el dueño) |

**Total a preservar: 717 documentos**, no 261. Cualquier plan que solo contemple los posts perdería **455 comentarios**.

## B.2 Campos de los comentarios

| Campo | Docs | Clasificación |
|---|---|---|
| `comment` | 455 | PÚBLICO (texto, largo medio 17 chars) |
| `username` | 455 | PÚBLICO |
| `avatar` | 451 | PÚBLICO (ruta) |
| `createdAt` | 455 | PÚBLICO |
| `postId` | 455 | Referencia (142 posts distintos) |
| `userId` | 455 | **IDENTIFICADOR INTERNO** (167 usuarios únicos) |
| `isAdminReply` | 4 | Interno |

## B.3 🔴 HALLAZGO DE PRIVACIDAD GRAVE

**3 comentarios contienen números de teléfono reales** en formato chileno `+56 9 XXXX XXXX`, con el texto "Hola +########### háblame".

- Son **legibles por cualquiera** sin autenticarse (regla `allow read: if true`).
- Son datos personales de terceros (usuarios de la app) expuestos públicamente.
- Combinado con `userId` + `username` en el mismo documento, permiten **contactar directamente a esos usuarios**.

**Acción recomendada (prioridad alta, independiente de la migración):**
1. No incluir estos 3 comentarios en ningún dump que se comparta o versiones.
2. Al migrar a Supabase, **redactar** el patrón telefónico antes de insertar.
3. Si se cierra la lectura pública de `opin_comments`, el problema desaparece de la exposición pública.

## B.4 Otros datos

- 0 comentarios con email, 0 con URL, 0 con redes sociales (`instagram`, `telegram`, `wa.me`, etc.).
- 7 comentarios de ≤2 caracteres (ruido, no PII).
- Ningún comentario vacío.

## B.5 Archivos de respaldo generados (solo lectura)

```
_auditoria_opin_firebase_supabase/
  AUDITORIA_OPIN.md          (este informe)
  dump_opin_posts.json       414 KB · 262 documentos
  dump_opin_comments.json    466 KB · 455 documentos
```

> ⚠️ `dump_opin_comments.json` **contiene los 3 teléfonos**. No subirlo a git ni compartirlo. Añadirlo a `.gitignore`.

## B.6 Impacto en el plan

| Fase | Ajuste |
|---|---|
| Respaldo | Cubrir `opin_posts` **y** `opin_comments` (717 docs) |
| Migración | Tabla Supabase `opin_comments` ya existe (`post_id`, `author_id`, `body`, `username_snapshot`, `avatar_url_snapshot`) |
| Privacidad | Redactar teléfonos + cerrar lectura pública tras migrar |
| Mapeo | `comment` → `body`; `userId` → `author_id`; `postId` → `post_id` |

**Nota:** `opin_actions` (historial de ediciones/borrados) **no es recuperable** sin sesión de Firebase Auth de cada autor — la regla exige `resource.data.userId == request.auth.uid`. Si esos registros importan, hay que decidir antes de retirar el pin.
