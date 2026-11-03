# AVANCE

**Fecha:** 2026-10-08
**Rama:** `integrar-cambios` (sin commits ni push — todo en el árbol de trabajo)
**Objetivo:** que la tarjeta OPIN de Chactivo sea espejo del prototipo
**Prototipo:** `nuevo estilo magic patterns/` (gitignored, se lee del disco)

---

## Estado en una línea

La tarjeta OPIN **ya es espejo del prototipo** y **las fotos funcionan**. Faltan los filtros
del feed, los estados vacíos, y **dos decisiones de producto** que solo puede tomar el usuario.

---

## Lo que se hizo en esta sesión

### 1. La tarjeta, reescrita como espejo del prototipo

`src/components/opin/OpinCard.jsx`. Estructura copiada de
`nuevo estilo magic patterns/src/components/opin/OpinCard.tsx`:

- foto primero, `aspect-[16/10]`, con el badge de estado encima;
- cuerpo `p-4` con alias + edad, línea `comuna · tiempo`, etiqueta de categoría y texto a 2 líneas;
- pie anclado con `mt-auto` para que la rejilla quede alineada;
- **un único tinte de marca**: `crush` / `encuentro` / `amistad` / `nota` cambian icono y texto,
  nunca color (regla explícita del prototipo);
- `saturate-[0.6]` cuando la publicación está pausada o cerrada;
- `-ml-2` **solo en el primer** botón del pie (en los tres, solaparían).

Toda la lógica propia de Chactivo se conservó y se repintó: reacciones, Baúl, Buzón,
WhatsApp/SMS, contacto seguro, comentarios en línea, contador de vistas.

### 2. La foto de OPIN, programada de punta a punta

- `uploadOpinPhotoToSupabase` en `src/services/supabaseMediaService.js`: sube al bucket privado
  `card-media`, en la ruta `<uid>/opin/<archivo>`, y **guarda la ruta, no la URL** (las firmadas
  caducan en 1 hora).
- `hydrateOpinMedia` en `src/services/supabaseOpinService.js`: vuelve a firmar al leer el feed.
- Selector de foto con vista previa en `src/pages/OpinComposerPage.jsx`.
- `age` y `comuna` se copian del perfil en `normalize` (ya venían en la consulta, se descartaban).

### 3. La corrección de la foto — el arreglo más importante

La tarjeta miraba **la foto de la publicación**. El prototipo mira **la foto de la persona**
(`author.photos[0]`). Como casi ninguna publicación tiene foto propia, **todas** caían al estado
vacío, que además pintaba el avatar del autor en redondo mientras decía «Sin foto de perfil»:
una contradicción visible.

Ahora: `cardImage = post.imageUrl || authorAvatar`. Si la publicación trae foto propia, manda
esa; si no, la del perfil. **El estado vacío queda solo para quien no tiene ninguna de las dos.**

### 4. Esqueleto de carga

- `src/components/ui/Skeleton.jsx` — primitiva que faltaba. Espejo del prototipo:
  `animate-pulse rounded-lg bg-line`. La que existía (`SkeletonLoader.jsx`) es de la era oscura
  (`bg-white/10`, `glassmorphism-card`) y sobre el lienzo claro es invisible.
- `src/components/opin/OpinCardSkeleton.jsx` — tarjeta fantasma copiada del prototipo, con dos
  diferencias conscientes y comentadas: **tres** píldoras de reacción (Chactivo tiene 💎🔥⭐, el
  prototipo un corazón) y una fila extra para las acciones propias. Si se copiara literal, al
  llegar los datos la tarjeta daría un salto.
- Enganchado en `OpinFeedPage.jsx`: seis esqueletos en la misma rejilla, en lugar del spinner
  morado (`border-purple-500`).

### 5. La rejilla del feed, igualada

`OpinFeedPage.jsx`: `grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 min-[1400px]:grid-cols-3`.
Antes era `gap-5` fijo y tres columnas desde 1280 px; el prototipo las abre a 1400 px.

---

## Migraciones de Supabase

| # | Qué hace | Estado |
|---|---|---|
| 036 | Política `opin_media_visible_read` — que terceros vean las fotos de OPIN | ✅ **Ejecutada** |
| 037 | Agrega a `opin_posts` las columnas que faltaban | ✅ **Ejecutada** |
| 038 | Agrega `'pausado'` al CHECK de `opin_posts.status` | ❌ **Pendiente** (v2 escrita, sin ejecutar) |

### El hallazgo de fondo (esto explica el «0 OPIN nuevos» de la auditoría)

La migración 003 declara `create table if not exists public.opin_posts (...)`. En el proyecto
desplegado **la tabla ya existía** (creada antes, con menos columnas), así que ese
`create table` fue un **no-op silencioso** y la tabla quedó incompleta.

Consecuencias reales, no teóricas:

- `opin_posts_select_active` (migración 004) usa `deleted_at` → nunca se pudo aplicar;
- `supabaseOpinService.getOpinFeed()` hace `.is('deleted_at', null)` → **el feed de OPIN no podía
  leer nada**;
- `deleteOpinPost()` escribe `deleted_at` → borrar tampoco funcionaba.

No era que nadie publicara: la tabla existía pero le faltaban columnas que el código ya daba por
sentadas. Encaja con la conclusión de la auditoría — *tener 29 tablas creadas no significa tener
29 funcionalidades operativas*.

**Sin comprobar todavía:** el CHECK desplegado de `status` **no** es el de la migración 003 (el
error 42710 lo probó). No sabemos cuál es. Puede que rechace estados que la app sí usa. Hay dos
consultas de diagnóstico escritas en el 038, bloque 1, sin ejecutar.

**Sin comprobar todavía:** si `opin_comments` tiene el mismo problema. La app la lee con
`.eq('status','active').is('deleted_at', null)`. El 037 trae la consulta al final.

---

## Qué seguir

### Decisiones que esperan al usuario (no las puede tomar otra ventana)

- **a) Las tres reacciones (💎🔥⭐) contra el corazón único del prototipo.** Detrás hay una tabla
  real (`opin_reactions`) y su RPC funcionando: no es esconder botones, es apagar una función.
- **b) El punto verde.** En el prototipo significa *«en línea»*; en Chactivo, *«actividad nueva
  en tus publicaciones»*. Se ven idénticos y confunden. ¿Se saca o se le cambia el aspecto?

### Trabajo que puede arrancar sin esperar nada

1. **Estados vacíos del feed** ← recomendado para empezar. El prototipo distingue cuatro:
   *cargando* (ya hecho, con el esqueleto), *error* con «Reintentar», *sin publicaciones* y
   *sin resultados* con «Limpiar filtros». Chactivo tiene uno solo, con colores de la era oscura
   (`text-cyan-300/50`, `text-slate-400`).
2. **Filtros del prototipo** (`OpinFilters.tsx`): barra lateral de 248 px con secciones
   *Todas · Cercanas · Recientes · Populares*, orden *Más recientes / Más populares*, e
   interruptores *En mi zona* · ***Con foto*** · *Solo activas*. En móvil: pestañas arriba y hoja
   de filtros. *Con foto* ahora sí tiene sentido, porque las publicaciones ya pueden llevar foto.
3. **Ejecutar el 038 v2**, con el diagnóstico previo (bloque 1 del archivo).

---

## Archivos tocados

```
src/components/opin/OpinCard.jsx              (reescrito)
src/components/opin/OpinCardSkeleton.jsx      (nuevo)
src/components/ui/Skeleton.jsx                (nuevo)
src/pages/OpinFeedPage.jsx                    (esqueleto + rejilla)
src/pages/OpinComposerPage.jsx                (selector de foto)
src/services/supabaseMediaService.js          (uploadOpinPhotoToSupabase)
src/services/supabaseOpinService.js           (hydrateOpinMedia, age, comuna)
supabase/migrations/202608270036_opin_media_read_policies.sql   (nuevo, ejecutado)
supabase/migrations/202608270037_opin_posts_align_columns.sql   (nuevo, ejecutado)
supabase/migrations/202608270038_opin_posts_status_pausado.sql  (nuevo, pendiente)
documentacion_md/05-chat-opin-baul/TARJETA-OPIN-PROTOTIPO/PENDIENTES.md  (nuevo)
```

## Cómo verificar

- **Build:** `npx vite build` → exit 0 (verificado tras cada cambio).
- **Servidor:** `npm run dev`, puerto **3000**. Estaba corriendo.
- **Esqueleto:** recargar con Ctrl+Shift+R; si la conexión es rápida, *Slow 3G* en las
  herramientas de red para verlo con calma.
- **Fotos:** las tarjetas deben verse **llenas**. Si alguna cae en «Sin foto de perfil» es porque
  ese perfil no tiene avatar.

## Trampas de contexto

- **Sin commits ni push.** Todo en el árbol de trabajo, rama `integrar-cambios`.
- La paleta canónica son 20 hex en `tailwind.config.js`. **Nunca inventar un hex.**
  `warning` no es una clave de Tailwind — `bg-warning-soft` no existe.
- `DARK_MODE_ENABLED = false`. Los bloques `.dark` de `index.css` están inertes.
- El prototipo es **solo claro y 100 % plano**: 0 colores con nombre, 0 degradados.
- `BrandAvatar` y `BubbleMark` **no se cablean** (Chactivo no tiene cuentas borradas ni
  publicación anónima).
- `qa-gay-page-firebase-adminsdk.json` en la raíz **es una credencial**: no exponer ni commitear.
