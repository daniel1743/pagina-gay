# V2_FRONTEND_PRELAUNCH_ACCESSIBILITY_RESPONSIVE_PERFORMANCE_AUDIT_R1

**Gate:** auditoría de frontend V2 antes del freeze final.
**Rol:** AGENTE 1 CIAN — frontend.
**Modo:** `READ_ONLY AUDIT`.
**Target:** `v2-integration/approved` (el frontend canónico).
**Fecha:** 2026-10-30 · **HEAD:** `f2d9d7d1` · **rama:** `integrar-cambios`.

**Restricciones cumplidas:** no se ha modificado código · no se ha modificado `approved/` · no `git add` · no commit · no push · no deploy · no Production · no SQL · no backend. `expected.json`, `.gitignore` y `V2_CANDIDATE_SET_R1/` intactos.

---

## 0 · Método, y dos trampas de medición que había que esquivar

### 0.1 · Servidores locales: el de `:4173` era **stale** y no se ha usado

Había tres servidores escuchando. Dos se descartaron **antes** de medir nada:

| Puerto | Qué era | Veredicto |
|---|---|---|
| `:4173` | SSR real de la app, **pero de una build anterior**: su HTML pide `fonts.googleapis.com/css2?family=Inter…` | **DESCARTADO** |
| `:4391` | Otra app Vite (`lang="en"`, `/vite.svg`) | **DESCARTADO** |
| `:4390` | Sin respuesta (`status=000`) | **DESCARTADO** |

El `:4173` habría producido tres conclusiones falsas y tentadoras:

- «la app pide tipografía a Google» — falso: `src/styles.css:20-36` sirve Inter desde `/fonts/` con `@font-face`; ese HTML es anterior a esa migración;
- «`/global`, `/faq`, `/santiago`… dan 404» — falso por antigüedad del árbol de rutas del servidor;
- «`/soporte` está roto» — igual de falso.

Ninguna de esas tres aparece como hallazgo en este informe.

### 0.2 · Espacio de trabajo aislado (ni un byte en `approved/`)

Para medir de verdad hacía falta un servidor de la **build actual**. Se montó un workspace fuera del repo:

```
%TEMP%/chactivo-gate5/app2      ← copia del árbol (360 ficheros, excluye node_modules/.output/evidence/.git)
   node_modules                 ← junction al de approved/ (sólo lectura de módulos)
   dev server en 127.0.0.1:4399
```

Medir sobre una copia y no sobre `approved/` importa: el plugin de TanStack Router **regenera `src/routeTree.gen.ts`** al arrancar el dev server, y ese fichero está versionado. En la copia eso es inocuo.

**Escrituras que sí se produjeron, declaradas:** el servidor escribió la caché de dependencias `approved/node_modules/.vite` (mtime `2026-10-30T00:11`). Está dentro de `node_modules`, que el cortafuegos de `.gitignore` excluye (`approved/**/node_modules/`) y que queda fuera del candidate set. **El árbol versionado no se tocó:** ningún fichero de `approved/` cambió, y `git status -- v2-integration/approved` no muestra nada nuevo (sigue siendo el directorio no versionado conocido).

### 0.3 · Cómo se midió

- **Chrome headless vía CDP** (`Emulation.setDeviceMetricsOverride`), no `--window-size`: en headless `--window-size` no fija el viewport CSS y las mediciones de responsive salen falsas.
- **264 cargas de página** = 6 viewports × (24 pantallas del harness + 20 rutas directas).
  - Rutas públicas/auth/legal/404: render real estilo producción (SSR + hidratación).
  - Rutas bajo `_app`: `/__review?embed=1&path=…`, que monta el **router y los componentes reales** con los fixtures visuales del harness (`src/review/`). Es la única vía de medir `/ahora`, `/chat/*`, `/personas` sin backend; **no hay bypass de auth**: es un modo de revisión con datos de demostración.
- Por página: desbordamiento horizontal, infractores con su cadena de ancestros (`overflow-x` incluido), tamaños táctiles (44 y 24 px), elementos `fixed`/`sticky` con sus huecos, `h1`, orden de encabezados, landmarks, longitud de texto y estado de cabeza (`title`, `robots`, `canonical`, `lang`).
- **Contraste:** calculado sobre los tokens reales de `src/styles.css` (fórmula WCAG 2.x, ambos temas), no a ojo.
- **Rendimiento:** sobre la build local existente `.output/` (ver §5, con su salvedad de antigüedad) + análisis estático.

### 0.4 · Salvedades honestas

1. **La build `.output/` es de `2026-10-29T23:22`; `src/` tiene ficheros de `2026-10-30T00:09`.** Las cifras de bundle son reales pero de una build ~45 min anterior. No se ha recompilado porque este gate no compila ni escribe.
2. **`/ahora`, `/chat/*`, `/personas`, `/perfil`, `/opin`, `/esencias`, `/soporte` se midieron con fixtures.** Los defectos que dependen de datos poblados se marcan como tales (§2, RESP-01).
3. **El texto de `/incorporacion` apareció vacío de forma intermitente en el harness** (§8, STATE-01). Se repitió la medición y renderiza correctamente; se reporta como ventana de arranque, no como página en blanco.

---

## 1 · Inventario de rutas

50 ficheros en `src/routes/`; **30 URLs alcanzables** (el resto son layouts sin componente propio y el redirect de `/chat`).

Clasificación: `PUBLIC` · `AUTH_REQUIRED` (la vista de sesión) · `ONBOARDING` · `APP` · `LEGAL` · `CHAT` · `PERSONAS` · `PROFILE` · `SUPPORT` · `OTHER`.

| ROUTE | COMPONENT | CLASE | MOBILE_OK | DESKTOP_OK | A11Y_STATUS | PERF_STATUS | SEO_STATUS | ISSUES |
|---|---|---|---|---|---|---|---|---|
| `/` | `routes/index.tsx` | PUBLIC | PASS | PASS | MINOR | MEDIUM | PASS | A11Y-06, PERF-02 |
| `/global` | `PreservedPage` | PUBLIC | PASS | PASS | PASS | PASS | PASS | — |
| `/santiago` | `PreservedPage` | PUBLIC | PASS | PASS | PASS | PASS | PASS | — |
| `/mas-30` | `PreservedPage` | PUBLIC | PASS | PASS | MINOR | PASS | PASS | A11Y-10 |
| `/chat-gay-chile` | `PreservedPage` | PUBLIC | PASS | PASS | PASS | PASS | MINOR | SEO-01b |
| `/es` · `/br` · `/mx` · `/ar` | `PreservedPage` | PUBLIC | PASS | PASS | PASS | PASS | PASS | — |
| `/mx/cdmx` · `/ar/buenos-aires` · `/es/madrid` · `/br/sao-paulo` | `PreservedPage` | PUBLIC | PASS | PASS | PASS | PASS | PASS | — |
| `/faq` | `PreservedPage` | PUBLIC | MINOR | PASS | MAJOR | PASS | PASS | A11Y-10 |
| `/legal/$slug` (terminos·privacidad·normas·seguridad) | `routes/legal/$slug.tsx` | LEGAL | PASS | PASS | MINOR | PASS | PASS | A11Y-05, A11Y-02 |
| `/normas-comunidad` | redirect 301 → `/legal/normas` | LEGAL | PASS | PASS | PASS | PASS | PASS | — |
| `/entrar` | `AuthLayout` + `AuthForms` | AUTH_REQUIRED | PASS | PASS | PASS | PASS | PASS | — |
| `/crear-cuenta` | `AuthLayout` + `AuthForms` | AUTH_REQUIRED | PASS | PASS | MINOR | PASS | PASS | A11Y-12 |
| `/recuperar` | `AuthLayout` + `AuthForms` | AUTH_REQUIRED | PASS | PASS | PASS | PASS | PASS | — |
| `/restablecer` | `AuthLayout` + `AuthForms` | AUTH_REQUIRED | PASS | PASS | PASS | PASS | PASS | — |
| `/auth/callback` | `routes/auth/callback.tsx` | AUTH_REQUIRED | PASS | PASS | PASS | PASS | PASS | — |
| `/incorporacion` | `AuthLayout` + `EligibilityGate` | ONBOARDING | PASS | PASS | PASS | PASS | PASS | STATE-01 |
| `/incorporacion/foto` | `AuthLayout` + photo flow | ONBOARDING | PASS | PASS | PASS | PASS | PASS | STATE-01 |
| `/ahora` | `routes/_app/ahora.tsx` | APP | **FAIL** | PASS | PASS | MEDIUM | PASS | RESP-01, PERF-01 |
| `/notificaciones` | `routes/_app/notificaciones.tsx` | APP | PASS | PASS | MINOR | PASS | PASS | A11Y-05 |
| `/opin` · `/opin/new` · `/opin/$opinId` | `Opin*` | APP (oculto) | PASS | PASS | PASS | PASS | PASS | STATE-02 |
| `/esencias` · `/esencias/$essenceId` | `Essences` | APP (oculto) | PASS | PASS | MINOR | PASS | PASS | A11Y-02 |
| `/chat/salas` | `ChatShell` | CHAT | PASS | PASS | MINOR | PASS | PASS | A11Y-02, MOB-01 |
| `/chat/salas/$threadId` | `ChatShell` + `ChatParts` | CHAT | PASS | PASS | MINOR | PASS | PASS | MOB-01, MOB-02 |
| `/chat/privados` | `ChatShell` | CHAT | PASS | PASS | PASS | PASS | PASS | MOB-01 |
| `/chat/privados/$threadId` | `ChatShell` + `ChatParts` | CHAT | PASS | PASS | MINOR | PASS | PASS | MOB-01, MOB-02 |
| `/chat/solicitudes` | `ChatShell` | CHAT | MINOR | PASS | PASS | PASS | PASS | RESP-02 |
| `/chat` | redirect → `/chat/salas` | CHAT | PASS | PASS | PASS | PASS | PASS | — |
| `/personas` | `routes/_app/personas.tsx` | PERSONAS | PASS | PASS | PASS | PASS | PASS | — |
| `/u/$personId` | `routes/_app/u/$personId.tsx` | PERSONAS | PASS | PASS | PASS | PASS | PASS | — |
| `/perfil` | `routes/_app/perfil.tsx` | PROFILE | PASS | PASS | PASS | PASS | PASS | — |
| `/ajustes/$section` (privacidad·notificaciones·bloqueos·apariencia) | `routes/_app/ajustes/$section.tsx` | PROFILE | PASS | PASS | PASS | PASS | PASS | MOB-02 |
| `/soporte` · `/soporte/nuevo` · `/soporte/$ticketId` | `Support*` | SUPPORT | PASS | PASS | PASS | PASS | PASS | — |
| `*` (404) | `NotFoundComponent` (`__root.tsx`) | OTHER | PASS | PASS | **MAJOR** | PASS | MINOR | A11Y-04, SEO-01 |
| `__root` | `RootShell` / `RootComponent` | OTHER | PASS | PASS | PASS | PASS | PASS | PERF-03 |

**Medido, no supuesto:** 0 desbordamientos de página en 264 cargas → ningún ancho de viewport produce scroll horizontal. Pero eso es en parte **porque `html, body { overflow-x: hidden }`** (`src/styles.css:185,191`) **esconde** el desbordamiento en vez de impedirlo. Por eso el análisis no se queda en «no hay scroll»: busca los elementos cuya caja se sale del viewport (§2).

---

## 2 · Responsive

### 2.1 · Lo que NO es un defecto

Antes de nada, porque una auditoría que se los apunte como fallos es una auditoría falsa. Estos elementos se salen del viewport **a propósito**, y se verificó que su contenedor tiene `overflow-x: auto`:

| Superficie | Franja | Contenedor |
|---|---|---|
| `/legal/*` | chips de documentos | `nav.no-scrollbar flex gap-2 overflow-x-auto` |
| `/personas` | filtros (Favoritos, Siguiendo…) | `div.-mx-4 flex gap-2 overflow-x-auto px-4` |
| `/ajustes/*` | secciones | `no-scrollbar mb-4 flex gap-2 overflow-x-auto` |
| `/` | chips del asistente | `mt-4 flex w-full flex-nowrap gap-2 overflow-x-auto` |

Son carruseles de una fila: se arrastran. Correcto.

### 2.2 · RESP-01 — `/ahora` recorta dos paneles en móvil · **BLOCKER**

En estado **poblado**, los dos paneles del bloque superior miden **476 px dentro de una columna de 358 px** a 390 y a 430:

```
390×844 → section.rounded-2xl border …  w=476  left=16  right=492   ("Continuar donde ibas…")
390×844 → section.rounded-2xl border …  w=476  left=16  right=492   ("Disponibles ahora…")
430×932 → idéntico
```

La cadena de ancestros confirma que **nadie va a rescatar ese contenido con un scroll**:

```
 476px  ovx=visible  section.rounded-2xl.border          ← se sale
 358px  ovx=visible  div.grid gap-4 lg:grid-cols-[…]
 390px  ovx=visible  div.mx-auto.w-full.px-4…
 390px  ovx=visible  main.min-w-0.flex-1
 390px  ovx=hidden   body                                ← aquí se esconde
```

Y dentro del panel el contenido llega aún más lejos: los `<span class="shrink-0 rounded-md bg-accent-strong …">Solicitud</span>` (`routes/_app/ahora.tsx:147,168`) alcanzan `right=548`, es decir **158 px fuera de la pantalla**. Quedan **inalcanzables**: la página no hace scroll horizontal.

Causa: la rejilla `grid gap-4 lg:grid-cols-[…]` de `ahora.tsx:291` deja que el **min-content** de la fila fije el ancho de la pista, y la fila contiene texto sin `min-w-0` y una insignia `shrink-0`. En una rejilla, `min-width: auto` del ítem es el disparador clásico.

**Alcance real, sin exagerar:** en los estados `loading`, `error` y `empty` —los únicos alcanzables hoy en producción, porque la vertical no está certificada— **no hay desbordamiento (0 infractores en 18 mediciones)**. El defecto aparece **cuando la pantalla se puebla de datos**, que es exactamente el estado de lanzamiento. Es un defecto latente que despertará el día que la vertical se certifique, y por eso se clasifica BLOCKER de pre-lanzamiento.

### 2.3 · RESP-02 — `/chat/solicitudes`, segmentado 12 px fuera · MINOR

```
div.rounded-xl bg-surface-muted p-1 flex w-full mx-3 mb-3 mt-1
left=12  right=402  w=390   (viewport 390, padre 390)
```

`w-full` (= 390) **más** `mx-3` (24) no cabe en 390: el borde derecho queda 12 px fuera y el redondeo se corta.

### 2.4 · Los seis viewports, resumidos

| Viewport | Desbordamiento de página | Cajas recortadas (fuera de franjas) | Notas |
|---|---|---|---|
| 390×844 | 0 | 2 (`/ahora`) + 1 (`/chat/solicitudes`) | el más castigado |
| 430×932 | 0 | 2 (`/ahora`) + 1 (`/chat/solicitudes`) | — |
| 768×1024 | 0 | 0 reales (los 5 de `/ahora` caen dentro de franjas) | — |
| 1024×768 | 0 | 0 reales (los 4 de `/ahora` caen dentro de franjas) | primer `lg:` |
| 1280×800 | 0 | 0 (los 2 son `span` de ancho 0 dentro de franja) | — |
| 1440×900 | 0 | 0 | — |

Móvil no está «roto»: columnas, tarjetas, modales (`max-h-[92svh]`, `rounded-t-3xl`), drawer, nav inferior y composer se comportan. El problema es un solo panel y una sola franja.

---

## 3 · Usabilidad móvil real

**Lo que sí funciona** (y conviene decir, porque es lo que suele faltar): el compositor del chat usa `text-[16px]` (evita el zoom automático de iOS), `pb-safe`, `max-h-[120px]`, Enter envía / Mayús+Enter salta de línea **con guarda de IME** (`ChatParts.tsx:543`), y sigue al teclado virtual por `visualViewport` (`ChatShell.tsx:77-93`). El hilo abierto es `fixed inset-0 z-overlay` con botón «Volver» (`md:hidden`), así que no hay trampa. La nav inferior mide 68 px y tiene `pb-safe`.

### MOB-01 · El aviso global de notificaciones flota encima del chat · **MAJOR**

`GlobalNotificationPrompt` (`components/v2/notifications/NotificationOptIn.tsx:126`) es un `role="dialog"` fijo, **163 px de alto**, en `z-toast` (60) — por encima del hilo de chat (`z-overlay`, 40) — y aparece en **todas** las pantallas de `_app`:

```
390×844  aviso   top=594  bottom=756  h=163
         hilo    top=0    bottom=844  (fixed inset-0)
         composer top=783 bottom=844
         hueco aviso↔composer = 27 px
```

No tapa el compositor **a 844 px de alto**, pero **sí tapa el final de la lista de mensajes**: en un chat, los mensajes más recientes son justo lo que se viene a leer, y quedan debajo. A 390×667 —altura habitual de iPhone SE / Android compactos— el aviso se solaparía con el compositor. Se cierra con «Ahora no», pero vuelve en la siguiente sesión (`sessionStorage`).

### MOB-02 · Controles pequeños (no fallan AA, sí incomodan) · MINOR

| Elemento | Tamaño | Dónde |
|---|---|---|
| «Responder al mensaje» / «Acciones del mensaje» | 32×32 | `ChatParts.tsx` |
| «Opciones de la sala» | 36×36 | `ChatRoomInfo.tsx` |
| «Ocultar aviso de normas» | 36×32 | `ChatRoomInfo.tsx:28` |
| Filtros segmentados («Todas», «Recibidas») | 36–44 alto | `SegmentedTabs` |
| Secciones de ajustes | 100×34 | `ajustes/$section.tsx` |

Todos superan el mínimo AA de 24×24; ninguno llega a los 44×44 cómodos. Los de 32×32 son los más usados en chat.

### MOB-03 · `start_url` del PWA entra por una ruta con sesión · MINOR

`public/manifest.webmanifest` declara `"start_url": "/ahora"`. Una persona que instala el PWA sin sesión lo abre y cae en `EligibilityGate` → login. Funciona, pero es el peor primer arranque posible para una app recién instalada.

---

## 4 · Accesibilidad

Base sólida, medida: **un solo `<main>` en las 30 rutas** (con la excepción del 404), `<html lang>` correcto y por idioma (`/br` sirve `lang="pt-BR"`), 35 usos de `sr-only`, `aria-current="page"` en las dos navs y en el chat, `aria-pressed` en los filtros segmentados (con la decisión documentada de **no** fingir roles `tab`), `aria-expanded`/`aria-haspopup` en los menús, `aria-invalid` + `aria-describedby` + `role="alert"` en los errores de formulario, y `MotionConfig reducedMotion="user"` más la media query CSS.

`Modal` (`components/v2/ui/Modal.tsx`) es de los mejores del repo: `role="dialog"`, `aria-modal`, `aria-labelledby`/`describedby`, trampa de `Tab` real (incluye el caso «el foco está fuera»), `Escape`, devolución de foco al disparador, bloqueo de scroll con contador de referencias y **`inert`** en el fondo con pila para diálogos apilados. `Menu` devuelve el foco al cerrar con `Escape`/selección y lo deja si cierras haciendo clic fuera.

### A11Y-01 · El tema oscuro incumple AA en todos los botones primarios · **BLOCKER**

Las métricas salen de los tokens de `src/styles.css:152-181`:

| Par | Claro | Oscuro | AA (4.5:1) |
|---|---:|---:|---|
| blanco sobre `brand` (botón primario) | 5.20 | **3.98** | ✗ en oscuro |
| blanco sobre `brand-strong` (hover) | 7.18 | **3.00** | ✗ en oscuro |
| blanco sobre `danger` (botón destructivo) | 4.86 | **3.13** | ✗ en oscuro |
| blanco sobre `accent-strong` (insignias) | 4.59 | **2.65** | ✗ en oscuro |
| `brand` como texto sobre `surface-muted` | 4.60 | **3.97** | ✗ en oscuro |

En claro la paleta está bien resuelta. En oscuro, `--brand` sube a `rgb(52 120 255)` y `--accent-strong` a `rgb(255 105 180)`: sobre blanco, el primero se queda en 3.98 y el segundo en **2.65**. Eso afecta a **cada `Button variant="primary|danger|accent"`, cada insignia de contador y cada `OperationalButton`** de la app, en cuanto alguien pulsa el botón de tema.

El tema es alcanzable: `AppShell` monta `IconButton label="Cambiar a tema oscuro"` en la cabecera de escritorio y en la de móvil, y `AppProvider` aplica `.dark` en `<html>` (`v2/runtime.tsx:77-87`).

Dos salidas, y **es una decisión del owner, no mía**: (a) corregir los tokens oscuros (bajar la luminosidad de `--brand`, `--accent-strong` y `--error` en `.dark` hasta 4.5:1 con blanco), o (b) retirar el conmutador de tema si el producto es claro por diseño — coherente con la regla de fidelidad a la paleta del prototipo. Este gate no elige.

### A11Y-02 · `fg-subtle` se usa como texto normal (3.75:1) · MAJOR

`--text-tertiary: 124 132 150` da **3.75:1 sobre `surface`** en claro (mínimo: 4.5). En oscuro sí pasa (4.52). El token está documentado como «no legible» y sin embargo se usa como texto en:

| Fichero | Qué es | Tamaño |
|---|---|---|
| `ChatParts.tsx:69` | etiqueta **inactiva** de la nav de secciones de chat | 14.5 px |
| `ChatParts.tsx:335` | hora del mensaje | 11 px |
| `ChatRoomInfo.tsx:47,48` | «La lista de personas se activará…» y `<summary>` «Estado de presencia» | 12 px |
| `PresenceControls.tsx:27` | aviso de presencia | 12 px |
| `Essences.tsx:165,287` | fecha y «Abierto a respuestas» | 13 px |
| `legal/$slug.tsx:76` | «En preparación» | 12 px |
| `Logo.tsx:21` | eslogan «Conecta a tu manera» bajo el logo, con `tone="auto"` (`/soporte` y las páginas conservadas) | 11 px |
| `ChatParts.tsx:551`, `personas.tsx:257` | `placeholder:` del compositor y del buscador | — |

Los que son `aria-hidden` o iconos (chevrons, iniciales de avatar, puntos) **sí** cumplen: piden 3:1 y dan 3.75.

### A11Y-03 · Insignia de contador en `bg-accent` con texto blanco (3.46:1) · MAJOR

`ChatParts.tsx:74`: `bg-accent px-1 text-[11px] font-bold text-white`. **3.46:1** para texto de 11 px. Contradice la propia regla escrita en `styles.css:119-124`: *«`--accent` (#ff2d95) con texto blanco da 3.46:1: sirve para iconos y adornos (basta 3:1), no para texto normal»*. La insignia de `SegmentedTabs` sí usa `accent-strong` (4.59) y está bien.

### A11Y-04 · El 404 no tiene `<main>` ni `noindex` · MAJOR

Medido en las 6 alturas: `mains=0`, `navs=0`, `robots=null`.

`NotFoundComponent` (`__root.tsx`) pinta `<div>` con marca, `h1` «404» y enlace «Ir al inicio», **fuera de cualquier landmark**. Para un lector de pantalla, la página de error no tiene contenido principal que saltar. Además no declara `noindex`, y su `<title>` cae al genérico «Chactivo».

### A11Y-05 · Salto de nivel de encabezado `h1 → h3` · MINOR

`StatePanel` degrada a `headingLevel ?? 'h3'` y casi ningún punto de uso pasa `headingLevel`. Resultado: `/legal/*` (h1 del documento, luego h3 de «En preparación») y las páginas cuyo contenido principal es un panel vacío (p. ej. `/notificaciones` vacío) saltan de `h1` a `h3`. Medido en las 6 alturas de `/legal/normas`, `/legal/terminos` y `/notificaciones` (vacío).

### A11Y-06 · La `<nav>` de la portada no tiene nombre · MINOR

`routes/index.tsx:66`: `<nav className="flex items-center gap-1 sm:gap-3">` sin `aria-label`. Medido: `navs=[(sin etiqueta) | Legal]`. El resto de navs sí están etiquetadas («Principal», «Secciones de chat», «Secciones de ajustes», «Navegación pública», «Documentos legales»).

### A11Y-07 · Tres `role="status"` anidados por carga · MINOR

`ResourceView` envuelve la carga en `<div aria-busy="true" aria-label="Cargando">` y dentro pinta **tres** `SkeletonRow`, cada uno con `role="status" aria-label="Cargando"` (`ui/Skeleton.tsx:37`). Una lista en carga anuncia «Cargando» tres veces y encima el `aria-label` externo se ignora (el `div` no tiene rol).

### A11Y-08 · Los avisos (toasts) quedan `inert` mientras un diálogo está abierto · MINOR

`Modal.applyInert()` (`Modal.tsx:47-68`) pone `inert` en **todo** hijo de `<body>` que no contenga el diálogo abierto. Sonner monta su `<section>` como hijo de `<body>`. Consecuencia: un error mostrado por `toast()` mientras hay un `Modal` abierto no se anuncia a tecnología asistiva ni se puede leer con el teclado. `ConfirmDialog` sí cubre su caso con `role="alert"` interno, pero no todos los flujos lo hacen.

### A11Y-09 · Teclado: cobertura parcial en `Menu` · MINOR

`Menu` implementa ↑/↓, `Escape` y devolución de foco, pero no `Home`/`End`, ni navegación por letra, y `Tab` no cierra el menú. Para un `role="menu"` la APG espera al menos `Home`/`End`.

### A11Y-10 · Acordeones de `/faq` y `/mas-30` a 23 px de alto · MAJOR

Medido en las 6 alturas: `summary` de **316×23** (móvil) y **934×23** (escritorio), 12–15 por página. El mínimo AA de WCAG 2.2 (2.5.8) es **24×24**: estos quedan 1 px por debajo. Es el control principal de la página de preguntas frecuentes.

### A11Y-12 · Enlace «Válido» sin rol · MINOR

`Input.tsx:50`: `<CheckCircle2Icon aria-label="Válido" />` — un `<svg>` con `aria-label` pero sin `role="img"`, que muchos lectores ignoran.

---

## 5 · Rendimiento

### 5.1 · Cifras de la build local (`.output/`, `2026-10-29T23:22` — ver salvedad §0.4)

| Métrica | Valor |
|---|---|
| JS de cliente | **108 ficheros, 877 641 B** (≈ 857 KiB) |
| CSS de cliente | **1 fichero, 107 359 B** (≈ 105 KiB) |
| Entrada principal `index-*.js` | **364 254 B** |
| `BrandFire-*.js` | 160 761 B (chunk propio) |
| `runtime-*.js` | 50 741 B |
| Mayor librería en servidor | `@tanstack/react-router` 756 KB · `framer-motion` 402 KB |
| `hero.jpg` | 145 123 B, sin variantes |

El troceado por ruta **funciona**: `ChatShell` (38 KB), `preserved-content` (27 KB), `routes` (15 KB) son chunks separados; la app no carga el chat si no se entra al chat.

### PERF-01 · `framer-motion` en la ruta más usada · MEDIUM

Ocho ficheros lo importan, y no para transiciones de página sino para microinteracciones: el indicador de nav activo (`layoutId="topnav-active"` en `AppShell.tsx:121`), el de la nav inferior (`:170`) y la píldora de los filtros segmentados (`SegmentedTabs.tsx:49`). Las animaciones `layoutId` obligan a medir la maquetación en cada cambio. Un `transition` de CSS haría el mismo trabajo sin 400 KB en el grafo.

### PERF-02 · `hero.jpg` sin `srcset` ni dimensiones · MEDIUM

145 KB servidos a cualquier pantalla, en tres sitios: dos veces en `AuthLayout` (panel de escritorio y banda móvil) y una en la portada. Ninguna etiqueta declara `width`/`height`. Es el candidato a LCP en `/`, `/entrar`, `/crear-cuenta`, `/recuperar`, `/restablecer` e `/incorporacion` — y el que provoca desplazamiento por falta de dimensiones.

### PERF-03 · 46 componentes shadcn sin un solo importador · MEDIUM

`src/components/ui/` tiene **46 ficheros**, y **ninguno** se importa desde fuera de esa carpeta (0 ficheros). Traen al `package.json` dependencias que no usa nada del producto: `recharts`, `embla-carousel-react`, `cmdk`, `react-day-picker`, `input-otp`, `react-resizable-panels`, `react-hook-form`. `date-fns` y `zod` figuran como dependencias y **no aparecen en ningún fichero**.

No inflan el bundle (no se importan), pero sí: el tiempo de `tsgo --noEmit`, la superficie de instalación y auditoría, y los 46 ficheros del candidate set del commit canónico.

### PERF-04 · Lo que está bien

- Inter **autohospedada** con `unicode-range` y `font-display: swap` (`styles.css:20-36`): cero peticiones a terceros, cero bloqueo de texto.
- PWA *manifest-only*, sin service worker: nada que invalide caché ni que sirva HTML viejo.
- `reduced-motion` respetado por CSS y por `MotionConfig`.

---

## 6 · SEO

### SEO-01 · El 404 no es `noindex` y su título es genérico · MINOR

Medido: `robots=null`, `title="Chactivo"`, `canonical=null`. El código de estado HTTP sí es 404 (verificado: `/no-existe-404` → **404**), así que el daño es menor, pero la página no declara `noindex` ni un título propio.

### SEO-01b · `/chat-gay-chile` se rastrea pero es `noindex` · MINOR (informativo)

`public-routes.json` marca `indexable: false`, y el `robots.txt` indexable hace `Allow: /chat-gay-chile`. Es la misma estrategia deliberada que OPIN (permitir el rastreo para que el crawler descubra el `noindex`). **No es un defecto**; se deja anotado para que nadie lo «arregle» por error.

### SEO-02 · Un `robots.txt` no indexable que anuncia un sitemap vacío · MINOR

La build sin `VITE_PUBLIC_INDEXABLE` emite `Disallow: /` y, aun así, `Sitemap: https://chactivo.com/sitemap.xml`, que apunta a un `<urlset>` vacío (`public/sitemap.xml`, 111 B). Coherente con el fail-closed; sobra la línea del sitemap.

### SEO-03 · El manifiesto declara un fondo distinto del lienzo · MINOR

`background_color: "#FFFFFF"`, mientras `--bg` (canvas) es `#F6F7FB`. La pantalla de arranque del PWA cambia de color justo al pintar la app.

### SEO-04 · Lo que está bien, y conviene que conste

- **Fail-closed de verdad**: en esta build las 20 rutas medidas devuelven `noindex, nofollow`. La indexación exige `VITE_PUBLIC_INDEXABLE === 'true' && import.meta.env.PROD` (`src/v2/seo.ts`), y el sitemap lo genera el mismo interruptor.
- `title`, `description` y `canonical` **presentes y propios** en las 14 rutas públicas (salvo el 404): ninguno cae al genérico.
- `hreflang` en el clúster de 6 entradas; `lang` por idioma y correcto (`/br` → `pt-BR`).
- **301 verificado en vivo**: `/normas-comunidad` → **301** hacia `/legal/normas`. El `privateHead` de todas las rutas de `_app` fuerza `noindex`.
- Los 9 títulos y descripciones coinciden con `src/v2/public-routes.json`: la fuente única se respeta.

### SEO-05 · La build reescribe dos ficheros versionados · MEDIUM

`scripts/prepare-public-sitemap.mjs` hace `writeFileSync` sobre **`public/sitemap.xml`** y **`public/robots.txt`** — los dos versionados (están en el candidate set). Cualquier `npm run build` los reescribe y cambia su `mtime`/contenido. No es un defecto de SEO: es un problema de **estabilidad del árbol** que afecta al candidate de Git (ver §9).

---

## 7 · Routing

| Comprobación | Resultado |
|---|---|
| 30 URLs alcanzables, todas con `head` | PASS |
| `/normas-comunidad` → `/legal/normas` | **301** real, medido |
| `/chat` → `/chat/salas` | redirect de `beforeLoad`, sin `head` (correcto) |
| Layouts `ar|br|es|mx/route.tsx` | 0 `head` propios (correcto: delegan) |
| `/legal/noexiste` | 404 vía `beforeLoad` (`notFound()`) |
| `legacy-routes.json` | 13 `gone` (410) + 41 redirects; **verificado en vivo sólo `/normas-comunidad`** |
| Enlaces internos muertos | no se encontró ninguno navegando las 30 rutas |

No se ha auditado la corrección de los 41 redirects heredados uno por uno: exigiría golpear cada `source` y algunos llevan parámetro (`/thread/:threadId`, `/profile/:personId`), que sólo resuelve el entry SSR. Queda declarado como **no medido**, no como PASS.

---

## 8 · Estados (loading / empty / error)

**No hay ninguna pantalla en blanco como estado.** Medido en las 24 pantallas × 6 viewports:

| Estado | Longitud de texto | Contenido |
|---|---|---|
| `loading` | 143 car. | esqueletos + títulos de panel |
| `error` | 410 car. | `StatePanel` con título, descripción y **salida real** («Volver al inicio») + «Reintentar» sólo si la operación lo admite |
| `empty` | 192 car. | `StatePanel` con `BrandFire` y texto propio |

`ResourceView` es correcto por diseño: `failureView()` traduce 8 códigos de fallo a mensajes en español, y **nunca** ofrece un botón sin destino — la salida es un `<a>` real (`Button href`), y «Reintentar» sólo aparece si `error.retryable`.

### STATE-01 · `/incorporacion` puede pintar vacío unos segundos · MINOR

En el harness, `/incorporacion` y `/incorporacion/foto` midieron **0 caracteres y 0 `h1`** en 4 de 6 mediciones a ≥1024 px. Repetida la medición con 6 s de asentamiento, `/incorporacion` renderiza 167 caracteres con `h1` a 1280/1440, y **sigue dando 0 a 1024** en una de las pasadas. Es intermitente y ligado al tiempo de hidratación inicial de una ruta con gate de cliente (dev, grafo de módulos sin empaquetar).

**No se clasifica como página en blanco** — no se ha reproducido de forma determinista — pero sí como ventana de arranque a vigilar en la build de producción, donde la hidratación es mucho más rápida. **Necesita re-medición contra un build de producción antes de cerrarse.**

### STATE-02 · OPIN y Esencias: estado vacío honesto · PASS

`/opin`, `/opin/new` y `/opin/$opinId` responden «OPIN todavía no está abierto. Estamos terminando de prepararlo.» con salida a Salas. Ninguna superficie oculta finge tener contenido.

---

## 9 · Chat, Personas, Ahora, Perfil — dentro del alcance de este gate

**No se ha auditado fidelidad contra Magic.** Eso es de Codex. Aquí sólo accesibilidad, responsive, estados y rendimiento.

- **Chat**: estructura de landmarks correcta (`nav` «Secciones de chat» con `aria-current`, hilo con `h1` que **recibe el foco al montar** —`ThreadHeader`, `ChatParts.tsx:107`—, `aside` «Conversaciones» y «Personas en la sala»). Composer accesible y adaptado a móvil. Defectos propios: A11Y-02 (etiqueta inactiva), A11Y-03 (insignia), MOB-01 (aviso encima), MOB-02 (32×32).
- **Personas**: franjas de filtro con scroll intencionado; sin desbordamiento; `PersonRow` degrada a `<div>` (no un enlace falso) cuando no se puede abrir el perfil. **PASS.**
- **Ahora**: el único defecto responsive grave del informe (RESP-01). Estados limpios.
- **Perfil / Ajustes**: sin desbordamiento; nav de secciones con scroll; switches con `role="switch"` y etiqueta asociada (`FormControls.tsx:27-48`).
- **Soporte**: `/soporte` accesible sin incorporación completa (bypass D-SUP-01 de una sola ruta y una sola sesión) y con marco propio, sin nav de producto. **PASS.**

---

## 10 · Tabla de INCIDENCIAS

| ISSUE_ID | ROUTE | SEVERITY | CATEGORY | DESCRIPTION | EVIDENCE | FIX_COMPLEXITY | OWNER |
|---|---|---|---|---|---|---|---|
| A11Y-01 | global (`.dark`) | BLOCKER | accessibility | Blanco sobre `brand` 3.98, `danger` 3.13, `accent-strong` 2.65 en tema oscuro: todo botón primario/destructivo e insignia incumple AA | tokens `styles.css:152-181`; contraste calculado WCAG; conmutador en `AppShell.tsx:72-79` | MEDIUM | CIAN (decisión de owner) |
| A11Y-02 | chat, esencias, legal, landing | MAJOR | accessibility | `fg-subtle` como texto normal: 3.75:1 (mín. 4.5) | `ChatParts.tsx:69,335`; `ChatRoomInfo.tsx:47,48`; `PresenceControls.tsx:27`; `Essences.tsx:165,287`; `legal/$slug.tsx:76`; `Logo.tsx:21` | LOW | CIAN |
| A11Y-03 | `/chat/*` | MAJOR | accessibility | Insignia `bg-accent` + blanco a 11 px = 3.46:1; contradice la regla escrita del propio token | `ChatParts.tsx:74` vs `styles.css:119-124` | LOW | CODEX |
| A11Y-04 | 404 | MAJOR | accessibility | La página de error no tiene `<main>` ni `noindex`; título genérico | medido `mains=0`, `robots=null`, `title="Chactivo"` ×6 viewports | LOW | CIAN |
| A11Y-05 | legal, notificaciones, estados | MINOR | accessibility | Salto `h1 → h3`: `StatePanel` degrada a h3 y sus llamadas no pasan `headingLevel` | `ui/StatePanel.tsx:54,76`; medido en `/legal/*` y `/notificaciones` vacío | LOW | CIAN |
| A11Y-06 | `/` | MINOR | accessibility | `<nav>` de la portada sin nombre accesible | `routes/index.tsx:66`; medido `(sin etiqueta)` | LOW | CIAN |
| A11Y-07 | todas (carga) | MINOR | accessibility | 3 `role="status"` anidados por carga; `aria-label` sobre `div` sin rol | `ResourceView.tsx:75`; `ui/Skeleton.tsx:37` | LOW | CIAN |
| A11Y-08 | con `Modal` abierto | MINOR | accessibility | `applyInert` deja `inert` el contenedor de toasts de Sonner: los avisos no se anuncian | `Modal.tsx:47-68` | MEDIUM | CIAN |
| A11Y-09 | menús | MINOR | accessibility | `Menu` sin `Home`/`End`, sin type-ahead; `Tab` no cierra | `ui/Menu.tsx:111-118` | LOW | CIAN |
| A11Y-10 | `/faq`, `/mas-30` | MAJOR | accessibility | `summary` de 23 px de alto (12–15 por página); mínimo AA 24×24 | medido 316×23 / 934×23 en 6 viewports | LOW | CIAN |
| A11Y-12 | `/crear-cuenta` | MINOR | accessibility | Icono «Válido» con `aria-label` y sin `role="img"` | `ui/Input.tsx:50` | LOW | CIAN |
| RESP-01 | `/ahora` (poblado) | BLOCKER | responsive | Dos paneles a 476 px en columna de 358 px; insignias a 158 px fuera; sin scroll que las rescate | medido 390/430; cadena de ancestros con `body{overflow-x:hidden}`; 0 infractores en loading/error/empty | MEDIUM | CIAN |
| RESP-02 | `/chat/solicitudes` | MINOR | responsive | Segmentado `w-full` + `mx-3`: borde derecho 12 px fuera | medido `right=402` en viewport 390 | LOW | CODEX |
| MOB-01 | `/ahora`, chat, todas `_app` | MAJOR | mobile-usability | Aviso de notificaciones de 163 px flota sobre el final de la lista de mensajes; a 667 px de alto se solaparía con el compositor | medido: aviso 594→756, composer 783→844 | MEDIUM | CIAN |
| MOB-02 | chat, ajustes | MINOR | mobile-usability | Controles de 32×32 / 36×36 / 34 px de alto | `ChatParts.tsx`, `ChatRoomInfo.tsx:28` | LOW | CODEX |
| MOB-03 | PWA | MINOR | mobile-usability | `start_url: "/ahora"` lleva a una ruta con sesión al abrir la app instalada | `public/manifest.webmanifest` | LOW | CIAN |
| PERF-01 | todas | MEDIUM | performance | `framer-motion` (402 KB) para el indicador de nav (`layoutId`) | `AppShell.tsx:121,170`; `SegmentedTabs.tsx:49` | MEDIUM | CIAN |
| PERF-02 | `/`, auth, onboarding | MEDIUM | performance | `hero.jpg` 145 KB sin `srcset` ni `width`/`height`; candidato a LCP y a desplazamiento | `AuthLayout.tsx:16,45`; `routes/index.tsx:57` | LOW | CIAN |
| PERF-03 | todas | MEDIUM | performance | 46 componentes shadcn con 0 importadores; `date-fns` y `zod` declarados y sin usar; 7 librerías pesadas sin consumidor | `src/components/ui/*` (46); `package.json` | MEDIUM | CIAN |
| SEO-01 | 404 | MINOR | seo | Sin `noindex`, sin `canonical`, título genérico | medido ×6 | LOW | CIAN |
| SEO-02 | build no indexable | MINOR | seo | `robots.txt` anuncia un sitemap vacío | `prepare-public-sitemap.mjs` | LOW | CIAN |
| SEO-03 | PWA | MINOR | seo | `background_color #FFFFFF` ≠ canvas `#F6F7FB` | `public/manifest.webmanifest` | LOW | CIAN |
| SEO-05 | build | MEDIUM | build-stability | El build reescribe `public/sitemap.xml` y `public/robots.txt`, ambos versionados | `prepare-public-sitemap.mjs:104-105` | LOW | CIAN / VERDE |
| STATE-01 | `/incorporacion` | MINOR | state | Ventana de arranque vacía intermitente a ≥1024 en dev; necesita re-medición en build de producción | medido 0 car. en 4/6, 167 car. con 6 s de asentamiento | UNKNOWN | CIAN |
| ROUTE-01 | `legacy-routes.json` | MINOR | routing | 41 redirects heredados no verificados uno a uno (sólo `/normas-comunidad` medido en vivo) | ver §7 | LOW | CIAN |

### 10.1 · Incidencias ya propiedad de otro gate

| Incidencia | Marca | Gate / dueño | Por qué no se toca aquí |
|---|---|---|---|
| Defectos visuales del chat (burbujas, avatares, marca de sala, aviso de normas) | `ALREADY_OWNED_BY_OTHER_GATE` | **CODEX** — auditoría Magic | Fidelidad del chat está fuera de este gate por instrucción explícita; aquí sólo se miden A11Y-03/RESP-02/MOB-02, que son accesibilidad y no fidelidad |
| `DEPLOY_DRIFT` y reescritura de `sitemap.xml`/`robots.txt` en el build | `ALREADY_OWNED_BY_OTHER_GATE` | **VERDE / CIAN** — candidate de Git | Afecta a la estabilidad del árbol y al re-freeze; se declara aquí (SEO-05) sin proponer acción |
| `CONTRACT_DRIFT` (`capabilities.json`) | `ALREADY_OWNED_BY_OTHER_GATE` | **VERDE** | Sigue `KNOWN_OPEN`; no se ha tocado |
| Textos legales vacíos y aceptación de normas | `ALREADY_OWNED_BY_OTHER_GATE` | **MORADO** / legal | Aquí sólo se mide que la página no se vea vacía (PASS) |

---

## 11 · Qué NO mide este informe

- **Fidelidad visual contra el prototipo.** Fuera de alcance por instrucción.
- **Rendimiento en campo** (LCP/INP/CLS reales). Las cifras son de build local, no de CrUX ni de Lighthouse con red emulada.
- **Los 41 redirects heredados** uno por uno.
- **Contraste en imágenes** y **lectores de pantalla reales**: el contraste se calculó sobre tokens; la semántica se verificó por DOM, no con NVDA/VoiceOver.
- **El backend.** Nada de esto autoriza, certifica ni habilita una operación.

---

## OUTPUT

```
ROUTES_AUDITED                    = 30 URLs (50 ficheros de ruta) · 264 cargas de página medidas en 6 viewports
A11Y_BLOCKERS                     = 1      (A11Y-01, tema oscuro)
A11Y_MAJOR                        = 4      (A11Y-02, A11Y-03, A11Y-04, A11Y-10)
RESPONSIVE_BLOCKERS               = 1      (RESP-01, /ahora poblado: 476 px en 358, contenido inalcanzable)
MOBILE_BLOCKERS                   = 0      (MOB-01 es MAJOR: tapa mensajes, pero se cierra en un toque)
PERFORMANCE_HIGH                  = 0      (3 MEDIUM: framer-motion, hero.jpg, 46 shadcn muertos)
SEO_BLOCKERS                      = 0
STATE_GAPS                        = 1      (STATE-01, ventana de arranque intermitente en /incorporacion)
ISSUES_ALREADY_OWNED_BY_OTHER_GATES = 4

CODE_CHANGED                      = NO
APPROVED_TREE_CHANGED             = NO
```

**Una salvedad que no se esconde:** la única escritura de este gate fue la caché `approved/node_modules/.vite` (gitignored, fuera del candidate set) al arrancar el servidor de medición en el workspace aislado. Ningún fichero del árbol versionado cambió.

VEREDICTO:

`V2_FRONTEND_PRELAUNCH_ACCESSIBILITY_RESPONSIVE_PERFORMANCE_AUDIT_READY`

STOP.
