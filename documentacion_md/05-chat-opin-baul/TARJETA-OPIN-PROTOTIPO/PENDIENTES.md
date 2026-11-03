# Tarjeta OPIN — qué se toma del prototipo, qué no cabe y qué falta

**Fecha:** 2026-10-08
**Rama:** `integrar-cambios`
**Prototipo de referencia:** `nuevo estilo magic patterns/` (gitignored, se lee del disco)
**Archivo espejo:** `nuevo estilo magic patterns/src/components/opin/OpinCard.tsx` (177 líneas)
**Archivo propio:** `src/components/opin/OpinCard.jsx`

---

## 0. Para qué sirve este documento

Dejar constancia de tres cosas, para poder **retomar o mostrar** el trabajo sin volver a
investigar:

1. Qué del prototipo **se está considerando** en la tarjeta OPIN (ya implementado).
2. Qué funciones del prototipo **no tienen cabida** en la tarjeta, y por qué.
3. Qué hay que hacer **para llegar a lo que falta**.

Regla que gobierna todo: *el prototipo es referencia de apariencia, nunca sustituto de la
lógica*. La tarjeta de Chactivo conserva **todas** sus funciones; lo que se copió es la piel.

---

## 1. Lo que se está considerando del prototipo (implementado)

Todo esto ya vive en `src/components/opin/OpinCard.jsx`.

| Elemento del prototipo | Cómo quedó en Chactivo |
|---|---|
| `article` con `rounded-[20px] border-line bg-surface shadow-card` | Idéntico |
| **Foto primero**, `aspect-[16/10]`, `bg-primary-50` | Idéntico. Es el cambio estructural del rediseño |
| `group-hover:scale-[1.02]` a 300 ms `ease-out` | Idéntico |
| `saturate-[0.6]` cuando la publicación está pausada o vieja | `pausado` / `cerrado` |
| Estado vacío: avatar grande + leyenda `Sin foto de perfil` | Avatar real si existe; si no, la inicial sobre `bg-primary-soft` |
| `Badge` de estado absoluto `left-3 top-3` con `shadow-sm` | Mismo sitio y misma forma; los colores salen de la paleta canónica, no del prototipo |
| Cuerpo `flex-1 flex-col p-4` | Idéntico |
| Título `text-[17px] font-bold leading-tight` con `alias, edad` | Idéntico. La edad viene del perfil (`supabaseOpinService`) |
| Punto de actividad junto al alias | `hasNewActivity` (significa otra cosa, ver §2) |
| Línea meta `text-[13px] text-ink-subtle`: pin + ubicación + `·` + tiempo | Idéntico, con `Location01Icon` de Hugeicons en vez de `MapPinIcon` de lucide |
| Menú `-mr-2 -mt-1.5` a la derecha del bloque de autor | Idéntico |
| `Tag` de categoría `mt-3 self-start` | Pill `bg-primary-soft text-primary-ink` |
| Texto `mt-2.5 text-[15px] leading-relaxed` recortado a 2 líneas | `line-clamp-2` (Tailwind 3.4 lo trae de fábrica) |
| Pie `mt-auto … gap-1 pt-4` | Idéntico. Es lo que alinea las tarjetas en la rejilla |
| `-ml-2` **solo en el primer botón** del pie | Idéntico. En los tres solaparían |
| Botones fantasma `h-10 rounded-full px-2 hover:bg-canvas` | `pillClass` |
| Botones `h-9 rounded-control px-3.5` | `btnPrimary` / `btnSecondary` |
| `ml-auto` para las acciones principales | Idéntico |
| `post.own` → «Ver respuestas»; si no → «Ver perfil» + «Escribir» | Idéntico (`isOwner`) |
| `aria-pressed` y `aria-label` en las reacciones | Idéntico |
| — (aporte propio) | Anillo `ring-1 ring-primary/30` en la publicación fijada |

**Regla de color respetada:** un único tinte de marca. El prototipo prohíbe un color por
categoría, así que `crush` / `encuentro` / `amistad` / `nota` cambian **icono y texto**,
nunca color (`getCategoryMeta`).

---

## 2. Lo que del prototipo NO tiene cabida en la tarjeta

No son olvidos: son piezas que en Chactivo no tienen sustrato, o que chocan con reglas ya
decididas.

### 2.1 No existe el dato

| Prototipo | Por qué no cabe |
|---|---|
| `BrandAvatar` con `kind: 'anonymous'` / `'deleted'` | Chactivo no tiene publicación anónima ni cuentas borradas; `profiles.username` es `NOT NULL`. El estado vacío se resuelve con la inicial. Ver memoria *«BrandAvatar no se cablea»* |
| `author.verified` → `BadgeCheckIcon` | No hay verificación de perfiles en Chactivo |
| `presence: 'online'` → `ActivityDot` | OPIN no tiene presencia. El punto que sí existe (`hasNewActivity`) significa «hay actividad nueva en tus publicaciones», no «está en línea» |
| `locationLine()` = `ciudad · km` | Chactivo tiene **comuna**, no distancia. `src/components/location/DistanceBadge.jsx` existe pero **no lo usa nadie** |
| `post.createdLabel` | Chactivo calcula el tiempo relativo en vivo (`formatTime`), no lo recibe hecho |
| `post.intent` (Tag) | Chactivo separa **estado** (5 valores) de **categoría** (`crush`/`encuentro`/`amistad`) |

### 2.2 Choca con una decisión de producto

| Prototipo | Por qué no cabe |
|---|---|
| Reacción única: corazón + contador de likes | Chactivo tiene **tres** reacciones (💎 Apoyo, 🔥 Química, ⭐ Favorito) con estado por usuario. Es producto, no piel |
| Menú del visitante: **Guardar / Reportar / Bloquear** | Chactivo solo ofrece **Eliminar** al dueño. `reportService.js` y `blockService.js` existen, pero no están cableados a la tarjeta |
| `useStartConversation` → «Escribir» directo | Chactivo usa `sendPrivateChatRequestFromOpin`: una **invitación** con rate-limit, cooldown y bloqueo. Es más estricto a propósito |
| `ConfirmDialog` con título y descripción | Chactivo usa `confirm()` nativo. Funciona, pero no es de la paleta |
| `Link to="/opin/:id"` → página de detalle | Chactivo no tiene página de detalle: abre el modal de comentarios |

### 2.3 Es de la carpeta, no de la tarjeta

Estas piezas del prototipo viven **alrededor** de la tarjeta. No se tocan aquí, pero conviene
saber que existen y qué tiene Chactivo en su lugar:

| Prototipo | Chactivo hoy |
|---|---|
| `OpinFilters.tsx` — secciones Todas / Cercanas / Recientes / Populares + toggles *En mi zona*, *Con foto*, *Solo activas* | Filtros propios en `OpinFeedPage.jsx`. **No** existe «Con foto» (ahora sí sería posible: ver §3) |
| `OpinPostDetail.tsx` | `OpinCommentsModal.jsx` |
| `CommentItem.tsx` / `CommentComposer.tsx` | Preview en línea dentro de la tarjeta + modal |
| `OpinComposer.tsx` | `src/pages/OpinComposerPage.jsx` |
| `OpinCardSkeleton.tsx` | ✅ Hecho: `src/components/opin/OpinCardSkeleton.jsx` + primitiva `src/components/ui/Skeleton.jsx`, enganchados al feed |
| `ui/*` (22 componentes), `brand/*`, `src/docs/*`, `DesignSystem.tsx` | Sistema visual propio; la paleta canónica ya está en `tailwind.config.js` |

---

## 3. Lo que hay que hacer para llegar a lo que falta

### P0 — bloquea que la función se vea

**0. `opin_posts` está incompleta en la base desplegada.**
Al intentar ejecutar la 036 saltó `ERROR 42703: column p.deleted_at does not exist`.
La causa: la migración 003 declara `create table if not exists public.opin_posts (...)`, y en
el proyecto desplegado **la tabla ya existía** (creada antes, con menos columnas). Ese
`create table` fue un no-op silencioso y la tabla quedó a medias.

No es solo un problema de la política nueva — es la razón del «0 OPIN nuevos» de la auditoría:

- `opin_posts_select_active` (migración 004) usa `deleted_at` → nunca se pudo aplicar;
- `opin_media_visible_read` (migración 036) usa `deleted_at` → el error que viste;
- **la app también lo usa**: `supabaseOpinService.getOpinFeed()` hace
  `.is('deleted_at', null)`, así que el feed de OPIN no puede leer nada.

→ Ejecutar `supabase/migrations/202608270037_opin_posts_align_columns.sql`, que agrega las
columnas que falten con `if not exists` (idempotente y seguro sobre tabla con filas). Trae al
final dos consultas de comprobación: una lista las columnas de `opin_posts`, la otra revisa si
`opin_comments` tiene el mismo problema — la app lee comentarios con
`.eq('status','active').is('deleted_at', null)`, así que si le falta `deleted_at` tampoco cargan.

**1. Correr la migración 036 en Supabase.**
`supabase/migrations/202608270036_opin_media_read_policies.sql`. El bucket `card-media` es
privado: sin esa política, **solo el autor ve su propia foto** y todos los demás ven «Sin foto
de perfil». Depende de la 037 (necesita `deleted_at`).

**2. `pausado` no existe en la base, pero la app lo ofrece.**
`opin_posts.status` tiene
`check (status in ('buscando','hablando','quiero_mas','cerrado','active','hidden','deleted','expired'))`
— **falta `pausado`**. Y sin embargo:

- `OPIN_STATUS_OPTIONS` (`src/services/opinService.js`) lo ofrece en el compositor,
- `isValidOpinStatus('pausado')` devuelve `true`, así que la validación de cliente lo deja pasar,
- la tarjeta ya lo pinta (`STATUS_BADGE_CLASS.pausado`, `isDimmed`).

**Consecuencia:** quien elija «Pausado» recibe un rechazo del CHECK al guardar.
→ Ejecutar `supabase/migrations/202608270038_opin_posts_status_pausado.sql`, que reemplaza el
CHECK por uno que incluye `'pausado'` (busca el constraint por su definición, no por su nombre,
porque Postgres lo autogenera al declararlo inline). Se agrega a la base en vez de quitarse de
la app porque el estado ya está integrado en la lectura — feed, tarjeta y atenuado — y es el
que corresponde al `paused` del prototipo.

**Orden de ejecución en el SQL Editor de Supabase:**

```
037  ->  038  ->  036
```

Cada archivo es independiente y trae su propia consulta de comprobación al final.

### P1 — completa el espejo

**3. Edad y comuna por la ruta Firestore.**
Hoy la tarjeta muestra `alias, edad` y `comuna · tiempo` **solo en la ruta Supabase**
(`supabaseOpinService.normalize` copia `age` y `comuna` del perfil). El corpus histórico
—262 publicaciones y 455 comentarios— vive **solo en Firebase** y no pasa por ahí, así que
esas tarjetas muestran solo el alias y el tiempo.
→ Mapear `age` / `comuna` en el `normalize` de la ruta Firebase, o importar el histórico a
Supabase. Es pintar un dato que ya existe, no una consulta nueva.

**4. Verificar `safeSegment` en los prefijos de subida.**
`safeSegment` convierte `/` en `_`. Los prefijos del Baúl y del chat privado pasan `/`
explícitos con `pathPrefixIncludesUser: true`, así que la ruta resultante podría no tener el
uid en `foldername(name)[1]` — que es justo lo que exige la política de escritura del bucket.
**No probado contra la base real.**
→ Subir una foto de Baúl y una de chat privado, y confirmar que no da error de política.
La subida de OPIN **no** tiene este riesgo: usa `pathPrefix: 'opin'` sin `pathPrefixIncludesUser`,
así que el servicio antepone el uid y la ruta queda `<uid>/opin/<archivo>`.

### P2 — pulido

**5. Diálogo de borrado propio.** Sustituir el `confirm()` nativo por un diálogo de la paleta,
como el `ConfirmDialog` del prototipo.

**6. Guardar / Reportar / Bloquear.** Si se quieren, cablear `reportService.js` y
`blockService.js` al menú de la tarjeta. Hoy el menú del visitante no existe.

**7. Filtro «Con foto».** Ahora que las publicaciones pueden llevar foto, tiene sentido. Es
el único filtro del prototipo que Chactivo todavía no podría ofrecer.

---

## 4. Cómo retomarlo

**Mostrarlo:** abrir en paralelo
`nuevo estilo magic patterns/src/components/opin/OpinCard.tsx` y
`src/components/opin/OpinCard.jsx`. La estructura de arriba abajo coincide; lo que sobra en el
segundo son los bloques de lógica de Chactivo (Baúl, Buzón, WhatsApp/SMS, comentarios en línea,
contador de vistas), todos ya repintados a la paleta.

**Retomarlo:** primero el P0 (§3). Sin la migración 036 la foto no se ve para terceros, y sin
el CHECK corregido el estado «Pausado» no guarda. El P1 es cosmético por comparación.

**No volver a decidir:** la foto va arriba y el estado vacío lleva la inicial del usuario — no
un bloque gris, no `BrandAvatar`. Ya se eligió y se corrigió una vez.
