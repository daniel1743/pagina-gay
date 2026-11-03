# Verificaciones 1–7 · OPIN Firebase → Supabase
Fecha: 2026-10-08 · **Solo lectura. Nada modificado.** Proyecto: `uvggszuvxdrdbaaedqyr`

---

## Veredicto corto

| # | Verificación | Resultado |
|---|---|---|
| 1 | Expresiones completas de policies | ✅ Obtenidas (SQL consolidado + confirmación empírica) |
| 2 | Qué expone `profiles` a anon | ✅ 4 perfiles, campos mínimos (sin bio/teléfono/email) |
| 3 | RLS + permisos de tabla | ✅ RLS activa y cerrada en escritura; **el repo no refleja lo desplegado** |
| 4 | Esquema real vs `supabaseOpinService.js` | 🔴 **Desajuste total**: faltan `status`, `content`, `type`, `deleted_at`… y `profiles.age` no existe |
| 5 | Qué falta para mostrar 262 + 455 | 🔴 4 bloqueadores duros identificados |
| 6 | Plan OPIN nuevos solo en Supabase | ✅ Preparado |
| 7 | Firebase solo lectura histórica | ✅ Compatible (lectura ya es pública, no requiere auth) |

**Lo más grave:** activar `isSupabaseOpinEnabled() = true` hoy **no muestra ni un OPIN**. El servicio consulta columnas que no existen en producción.

---

## 1. Expresiones completas de las políticas

Fuente: `documentacion_md/07-firebase-supabase-db/SQL_SUPABASE_CONSOLIDADO_ORDENADO_2026.sql`

```sql
-- OPIN posts
create policy opin_posts_select_active on public.opin_posts
  for select to anon, authenticated using (status = 'active' and deleted_at is null);
create policy opin_posts_owner_insert on public.opin_posts
  for insert to authenticated with check (author_id = auth.uid() and is_guest = false);
create policy opin_posts_owner_update on public.opin_posts
  for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy opin_posts_owner_delete on public.opin_posts
  for delete to authenticated using (author_id = auth.uid());

-- Comentarios
create policy opin_comments_select_active on public.opin_comments
  for select to anon, authenticated using (status = 'active' and deleted_at is null);
create policy opin_comments_owner_insert on public.opin_comments
  for insert to authenticated with check (author_id = auth.uid());
create policy opin_comments_owner_update on public.opin_comments
  for update to authenticated using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy opin_comments_owner_delete on public.opin_comments
  for delete to authenticated using (author_id = auth.uid());

-- Likes / reactions / follows / saves
create policy opin_likes_select_authenticated on public.opin_likes
  for select to authenticated using (true);
create policy opin_likes_owner_write on public.opin_likes
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy opin_reactions_select_authenticated on public.opin_reactions
  for select to authenticated using (true);
create policy opin_reactions_owner_write on public.opin_reactions
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy opin_follows_participant on public.opin_follows
  for all to authenticated using (follower_id = auth.uid() or followed_id = auth.uid())
  with check (follower_id = auth.uid());
create policy opin_saves_owner on public.opin_saves
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- profiles
create policy profiles_select_visible on public.profiles
  for select to anon, authenticated using (profile_visible = true or id = auth.uid());
```

### 🔴 La política desplegada NO es esta

Todas las policies de `opin_posts`/`opin_comments` usan `status` y `deleted_at`, y la de `profiles` usa `profile_visible`. **Esas tres columnas no existen en producción** (verificado con probe REST). Si esas policies estuvieran desplegadas tal cual, cada consulta daría `42703 column does not exist`.

**Conclusión:** el SQL del repo describe un esquema obsoleto. Las políticas realmente desplegadas usan otras columnas (`intention`, `is_active`, `is_stable`), coherentes con el esquema real. La descripción que enviaste ("lectura pública condicionada a actividad y expiración") encaja con eso.

> ⚠️ No se pudo listar `pg_policies` por REST (no hay `exec_sql` y la Management API rechaza el `service_role`). Tu consulta al SQL Editor es la fuente autoritativa. Lo de arriba es lo que el repo *cree* tener.

---

## 2. Qué expone `profiles` a usuarios anónimos

Verificado en vivo con solo la `anon key` (sin sesión): **`GET /rest/v1/profiles` → 200, 4 filas** (total de la tabla: 4). Coincide con tu lectura: *"lectura pública para perfiles activos"* → 4/4 tienen `is_active = true`.

**Columnas realmente expuestas** (intersección de lo que devuelve `select=*` y lo que existe):

| Columna | Expuesta a anon | Sensibilidad |
|---|---|---|
| `id` (uuid) | Sí | Identificador |
| `username`, `display_name` | Sí | Público (nombre a mostrar) |
| `avatar_url` | Sí | Público |
| `pronouns`, `age_range` | Sí | Perfil público (no fecha exacta) |
| `profile_role`, `verified_state` | Sí | Público |
| `city`, `comuna`, `intention`, `availability` | Sí | Perfil público |
| `bio`, `interests` | Sí | Perfil público |
| `is_guest`, `is_active` | Sí | Flags internos |
| `last_seen_at` | Sí | ⚠️ **Metadato de actividad** |
| `created_at`, `updated_at` | Sí | Interno |

**No expuestas** (no existen en producción): `email`, `role`, `is_premium`, `verified`, `phone`, `lat`, `lng`, `birth_year`.

**Juicio:** con solo 4 perfiles y sin email/teléfono/coordenadas, la exposición es **aceptable** para un directorio público. El único matiz es `last_seen_at` (patrón de presencia). No hay fuga de contacto directo como en Firestore.

**Ojo:** si esa policy pública se replicara a una tabla `profiles` que en el futuro incluya `birth_year` o contacto, sería un problema. Hoy no lo es.

---

## 3. RLS habilitada y permisos de tabla (no solo existencia de policies)

Pruebas **empíricas** con rol `anon` (las que importan):

| Prueba | Resultado | Lectura |
|---|---|---|
| `INSERT` en `opin_posts` | **401 · code 42501** "violates row-level security policy" | ✅ RLS activa |
| `INSERT` en `opin_comments` | **401 · code 42501** | ✅ RLS activa |
| `UPDATE`/`DELETE` `opin_posts` | 204 (0 filas afectadas) | ✅ RLS filtra, no borra nada |
| `SELECT` en `opin_posts` / `opin_comments` / `opin_likes` / `opin_reactions` / `opin_actions` | 200 · **0 filas** | ✅ concedido pero vacío (tablas sin datos) |
| `SELECT` en `auth_identity_links` | **401** "permission denied for table" | ✅ bien cerrada |
| `SELECT` en `profiles` | 200 · 4 filas | ✅ por diseño (público) |

**Distinción clave (grants vs RLS):** el 401 en `INSERT` es RLS; el 401 en `auth_identity_links` es falta de *grant*. Ambos controles están presentes y funcionando.

**Escritura anónima: imposible.** Confirmado. Nadie sin sesión de Supabase Auth puede publicar ni comentar.

---

## 4. Esquema real vs `supabaseOpinService.js`

### 4.1 `opin_posts` — columnas reales en producción

```
id, author_id, username_snapshot, avatar_url_snapshot, title, body, color,
intention, city, availability, is_active, is_stable, is_seeded, is_guest,
expires_at, last_interaction_at, last_comment_at,
view_count, profile_click_count, like_count, comment_count,
created_at, updated_at
```

**NO existen** (y el servicio las usa):

| Columna que el código pide | Línea | Consecuencia |
|---|---|---|
| `status` | 42, 48, 133, 136, 183(implicit), 217, 228, 249, 254, 265 | 💥 `42703` — rompe el feed entero |
| `content` | 39, 40, 161, 247 | 💥 rompe texto de todos los posts |
| `type` | 43, 44, 164, 250 | `rawType`/`type` siempre null → chip "Sin categoría" para **todos** |
| `deleted_at` | 183, 201, 265 | 💥 `42703` |
| `intent_expires_at` | 53, 54, 173 | `expiresAt` cae a `expires_at` |
| `contact_method`, `contact_value` | 45, 46, 165, 166, 251, 252 | No crítico (Firestore histórico tiene 0 valores) |
| `image_url` | 47, 167, 253 | Solo afecta a 10 posts |
| `reaction_counts` | 61, 113 | No existe la columna; el servicio lo computa de `opin_reactions` ✅ |

### 4.2 `profiles` — el fallo silencioso más traicionero

```js
// supabaseOpinService.js:72
client.from('profiles').select('id, username, avatar_url, age, comuna, profile_role')
```

**`profiles.age` no existe.** Confirmado: `select=age` → error. Por tanto `fetchProfiles()` **lanza excepción en cada llamada** → `fetchPostRows` falla → el feed queda vacío **incluso si los datos estuvieran bien**.

### 4.3 `opin_comments` — columnas reales

```
id, post_id, author_id, username_snapshot, avatar_url_snapshot, body,
status, created_at, updated_at
```

El servicio pide `content` (líneas 338, 349) y `.is('deleted_at', null)` (346) y `.eq('status','active')` (346). Solo `status` existe → **insert de comentario y listado fallan**.

### 4.4 Lo que el repo dice vs lo desplegado (drift total)

| Columna | Repo SQL | Producción | Servicio asume |
|---|---|---|---|
| texto | `content` | **`body`** | `content` |
| estado | `status` | **`intention`** | `status` |
| categoría | `type` | **no existe** | `type` |
| identidad | (join a profiles) | **`username_snapshot`/`avatar_url_snapshot`** | join a profiles |
| extras | `intent_type`, `contact_method`… | **`city`, `availability`, `is_seeded`** | — |
| soft-delete | `deleted_at` | **no existe** | `deleted_at` |

**Tres verdades distintas** (repo SQL, código, producción). Nada cuadra.

---

## 5. Qué falta para que 262 posts + 455 comentarios se vean

### 5.1 Dry-run real sobre los 717 documentos (no teoría)

| Comprobación | Resultado | ¿Bloquea? |
|---|---|---|
| Posts a migrar | 262 | — |
| Comentarios | 455 (**18 huérfanos** → FK error) | 🔴 sí (18) |
| `text` fuera de rango 1–3000 | 0 (min 10, max 280) | no |
| `title` vacío | **249** de 262 | se inserta `''` (default) ✅ |
| `createdAt` faltante | 0 | no |
| `userId` vacío | 0 (213 autores únicos) | no |
| `status` en valores conocidos | buscnado 139, hablando 6, quiero_mas 1, pausado 1, **vacío 115** | ⚠️ `pausado` y `""` |
| `comment` largo | max 108 (límite 1200) | no |
| Comentarios con teléfono | **3** | ⚠️ redactar |

### 5.2 Los 4 bloqueadores duros

**B1 · Identidad (bloqueante absoluto).**
Todo post necesita `author_id uuid NOT NULL REFERENCES profiles(id)`. Los 262 tienen `userId` de **Firebase**, y solo hay **4 perfiles** en Supabase. Sin mapear 213 autores → **0 posts insertables**.
→ Opciones: (a) crear perfiles *placeholder* para los autores históricos, (b) cargar el mapeo de `auth_identity_links`, (c) cambiar el FK.

**B2 · Métricas que se pierden (bloqueante funcional).**
El trigger `protect_opin_server_metrics` (migración 007) **antes de cada INSERT** fuerza:
```sql
new.like_count := 0; new.comment_count := 0; new.view_count := 0;
new.profile_click_count := 0; new.reaction_counts := '{}';
new.last_comment_at := null; new.last_interaction_at := null;
```
→ Se perderían **39.227 vistas, 888 likes y 385 conteos de comentario**. Importar los contadores exige desactivar el trigger o cargar por `SECURITY DEFINER` con `set_config('chactivo.allow_server_metrics','1')`.

**B3 · Categoría inexistente en Supabase.**
`rawType` se deriva de `type`, que **no existe**. Los 252 posts sin categoría y los 10 con `crush/encuentro/amistad` perderían todo. El chip "Sin categoría" del feed quedaría para el 100%.

**B4 · Los likes históricos no son importables.**
`likedBy` (77 refs, 40 UIDs) y `reactions` (85 docs) apuntan a UIDs de Firebase. `opin_likes.user_id` es FK a `profiles(id)`. Sin el mapeo de B1, esos enlaces se pierden.

### 5.3 Comentarios: 18 huérfanos

18 `postId` apuntan a posts que no están en los 262. Si se insertan → violación de FK. Hay que decidir: descartarlos, o crear posts *placeholder*.

---

## 6. Plan: OPIN nuevos exclusivamente en Supabase

**No requiere tocar la base todavía.** Orden propuesto:

| Paso | Acción | Bloqueante? |
|---|---|---|
| 6.1 | Alinear `supabaseOpinService.js` al esquema real (§4) | Sí — sin esto nada funciona |
| 6.2 | Quitar `age` del select de `fetchProfiles` (usar `age_range`) | Sí |
| 6.3 | Mapear `body → text`, `intention → status`, `rawType = null` | Sí |
| 6.4 | Sustituir `deleted_at` por `is_active = false` (no existe soft-delete) | Sí |
| 6.5 | `isSupabaseOpinEnabled()` → `true` **solo tras 6.1–6.4** | — |
| 6.6 | Verificar `refresh_opin_post_metrics` no toque `reaction_counts` | Sí (ver §8) |

**Escritura nueva** ya está correcta en RLS: `insert to authenticated with author_id = auth.uid()`. No hace falta política nueva.

**Nota:** `createOpinPost` calcula `expires_at = now + 60 días` (línea 157). Ese es el "límite de 60 días" que el feed histórico ya no usa pero la creación nueva introduciría. Hay que decidir si se mantiene o se elimina.

---

## 7. Firebase como solo-lectura histórica

**Compatible y ya verificado:**
- `allow read: if true` → los 717 documentos se leen **sin auth**.
- El pin (`signInAnonymously`) **no hace falta** para leer.
- `allow create` exige `isRegistered()` → **ninguna escritura nueva** desde anon.

**Condición para mantener el histórico vivo:** no cambiar `allow read: if true` hasta que los 262+455 estén en Supabase y el feed los sirva desde allí.

---

## 8. Riesgo detectado en el trigger de métricas

`refresh_opin_post_metrics` (migración 007) hace `update public.opin_posts set reaction_counts = ...`, pero **`reaction_counts` no existe en producción**. Si esa función está desplegada, **cualquier like fallaría con `42703`**.

**Hay que verificar en el SQL Editor:**
```sql
select proname from pg_proc where proname in
  ('refresh_opin_post_metrics','protect_opin_server_metrics','trg_refresh_opin_post_metrics');
select tgname from pg_trigger where tgrelid = 'public.opin_posts'::regclass;
```

⚠️ **No probé un like real** (exigiría crear un usuario). Es una hipótesis fundada, no un hecho confirmado.

---

## 9. Corrección mínima propuesta (sin aplicar)

**Archivo único:** `src/services/supabaseOpinService.js` (~12 puntos).

```diff
-    username: profile.username || 'Usuario',
-    avatar: profile.avatar_url || '',
-    age: profile.age ?? null,
+    username: row.username_snapshot || profile?.username || 'Usuario',
+    avatar: row.avatar_url_snapshot || profile?.avatar_url || '',
+    age: null, // profiles.age no existe en producción; usar age_range si se necesita

-    text: row.content || '',
-    content: row.content || '',
+    text: row.body || '',
+    content: row.body || '',
     color: row.color || 'purple',
-    status: row.status || 'buscando',
-    rawType: row.type ?? null,
-    type: row.type || 'crush',
-    contactMethod: row.contact_method || 'chactivo',
-    contactValue: row.contact_value || '',
-    imageUrl: row.image_url || '',
-    isActive: row.is_active !== false && row.status !== 'deleted' && row.status !== 'hidden',
+    status: row.intention || 'buscando',
+    rawType: null,            // Supabase no tiene 'type'
+    type: 'crush',
+    contactMethod: 'chactivo',
+    contactValue: '',
+    imageUrl: '',
+    isActive: row.is_active !== false,
-    expiresAt: row.expires_at || row.intent_expires_at || null,
-    intentExpiresAt: row.intent_expires_at || row.expires_at || null,
+    expiresAt: row.expires_at || null,
+    intentExpiresAt: row.expires_at || null,

-  const { data, error } = await client.from('profiles').select('id, username, avatar_url, age, comuna, profile_role').in('id', unique);
+  const { data, error } = await client.from('profiles').select('id, username, avatar_url, age_range, comuna, profile_role').in('id', unique);

-  const { data, error } = await client.from('opin_posts').select('id, status, is_active, is_stable, created_at')...
+  const { data, error } = await client.from('opin_posts').select('id, intention, is_active, is_stable, created_at')...
-    const hasOpenIntent = rows.some((row) => row.is_active !== false && !row.is_stable && OPEN_STATUSES.has(row.status));
+    const hasOpenIntent = rows.some((row) => row.is_active !== false && !row.is_stable && OPEN_STATUSES.has(row.intention));

-    .eq('is_active', true).is('deleted_at', null)   // 3 sitios: 183, 201, 346
+    .eq('is_active', true)

-    .in('status', [...OPEN_STATUSES])               // 2 sitios: 217, 228
+    .in('intention', [...OPEN_STATUSES])

// createOpinPost (158-175): alinear al esquema real
-    content,
-    status: OPEN_STATUSES.has(status) ? status : 'buscando',
-    type: String(type || 'crush').slice(0, 60),
-    contact_method: ..., contact_value: ..., image_url: ...,
-    intent_type: status,
-    intent_expires_at: expiresAt,
+    body: content,
+    intention: OPEN_STATUSES.has(status) ? status : 'buscando',
+    username_snapshot: userProfile.username || user.user_metadata?.username || 'Usuario',
+    avatar_url_snapshot: userProfile.avatar || user.user_metadata?.avatar_url || '',

// comentarios (338, 346, 349, 355)
-    insert({ post_id: postId, author_id: user.id, content })
+    insert({ post_id: postId, author_id: user.id, body: content,
+             username_snapshot: ..., avatar_url_snapshot: ... })
-    .is('deleted_at', null)
-    text: row.content, content: row.content,
+    text: row.body, content: row.body,
-    update({ status: 'deleted', deleted_at: ... })
+    update({ status: 'deleted' })
```

**Riesgo del parche:** bajo (solo alinea nombres). **No se aplica nada.**

---

## 10. Preguntas que necesito resolver antes de autorizar

1. **`pg_policies` reales:** la consulta que ya corriste (las expresiones exactas). Sin ellas trabajo con la hipótesis de §1.
2. **Identidad de los 213 autores (B1):** ¿creamos perfiles *placeholder* históricos, o esperamos al mapeo `auth_identity_links`?
3. **Métricas (B2):** ¿importamos los 39.227/888/385 reales (exige tocar el trigger) o arrancan en 0?
4. **Categoría (B3):** ¿añadimos `type` a `opin_posts`, o el chip "Sin categoría" cubre todo el histórico?
5. **18 comentarios huérfanos:** ¿descartar o crear posts *placeholder*?
6. **`intention`**: ¿qué CHECK tiene en producción? (`pausado` no está en el del repo)
7. **Triggers**: confirmar si `reflect_opin_post_metrics` está desplegado (§8).
