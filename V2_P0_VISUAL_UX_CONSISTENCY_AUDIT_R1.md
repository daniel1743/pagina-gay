# V2_P0_VISUAL_UX_CONSISTENCY_AUDIT_R1

**GATE:** `V2_P0_VISUAL_UX_CONSISTENCY_AUDIT_R1`
**ROL:** AGENTE 1 CIAN — FRONTEND V2 / UX / ACCESSIBILITY / VISUAL CONSISTENCY
**REPO:** `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat`
**FRONTEND CANÓNICO:** `v2-integration/approved`
**MODO:** READ_ONLY FIRST / FRONTEND ONLY — no SQL, no mutación de backend, no Producción, no deploy.
**FECHA:** 2026-10-29

---

## 0. BASE DE EVIDENCIA Y LÍMITE DECLARADO

Esta auditoría es **estática sobre el árbol canónico** (`v2-integration/approved`), superficie por superfice, a nivel de código y de tokens. **No se tomaron capturas nuevas.**

Motivo, declarado sin adornos: el dev server de `:4390` fue detenido por el sistema (memoria baja) y la instrucción vigente es no volver a levantarlo sin que se pida. No lo levanté.

En consecuencia:

- Cada afirmación de layout, contraste, jerarquía y copy está anclada a **código leído** (`file:line`), no a una imagen.
- Donde existía **evidencia previa reutilizable** se cita el archivo, y se usa sólo para confirmar geometría (px, recortes), nunca para reemplazar al código.
- Donde una captura antigua **contradice** al código actual, manda el código y la captura se marca como obsoleta. Hay al menos tres capturas reutilizadas que muestran un nav inferior de 6 ítems (con OPIN/Esencias) que el `AppShell` actual ya no tiene, y un rótulo «Leer las normas» que el componente actual tampoco usa. No se citan como comportamiento vigente.
- **Ninguna superficie queda `BLOCKED`**: `BLOCKED` habría significado «no pude juzgarla». Pude juzgar las 15.

### 0.1. El estado real de Producción, que domina todo el informe

`src/contracts/capabilities.json` tiene **102 features** y sólo **dos** están `available: true`: `photo.readBlurred` y `photo.readOriginal`. Todo lo demás —`app.getRules`, `ahora.getSummary`, `profile.getOwn`, `people.list`, `rooms.*`, `privateChat.*`, `requests.*`, `presence.*`, `notifications.list`, `preferences.*`, `safety.listBlocked`— está apagado.

`createUnavailablePorts()` devuelve `failure('BACKEND_NOT_READY')`, y `ResourceView` pinta un `StatePanel kind="pending"` con el título «Esto todavía no está listo.» y la acción «Volver al inicio».

**Hoy, en Producción, las 15 superficies están en fail-closed.** Eso no es un defecto: es el diseño. Pero convierte cualquier decisión de presentación *colgada de una lectura* en un hueco visible, y ese es el hilo conductor de medio informe.

### 0.2. El arnés no es Producción

`/__review` marca **toda** operación como `CERTIFIED_AVAILABLE` salvo `?deny=`. Las capturas del arnés muestran un mundo «todo certificado» que **no existe** en Producción. Cuando este informe dice «en el arnés se ve X», no está diciendo «Producción se ve X».

### 0.3. Lo que sí es autoridad visual

`v2-integration/reference/magic-approved.zip`. Verifiqué contra el ZIP los dos primitivos que más se discuten en este informe (`src/components/ui/Chip.tsx`, `src/components/ui/SegmentedTabs.tsx`, `src/components/personas/PersonCard.tsx`). Conclusión relevante de entrada: **la píldora negra del filtro seleccionado es fiel al ZIP**, y **la tarjeta oscura de persona con botones circulares oscuros también es fiel al ZIP**. Varias cosas que parecían «restos del frontend viejo» resultaron ser fidelidad. Este informe distingue explícitamente fidelidad de deriva.

---

## 1. TABLA POR SUPERFICIE

Ejes: **V** = VISUAL_OK · **U** = UX_OK · **A** = A11Y_OK · **C** = COPY_OK · **H** = HONESTY_OK · **R** = RESPONSIVE_OK.
`OK` = sin deuda · `MIN` = deuda menor · `MAJ` = deuda mayor · `FAIL` = incumple.

| # | Superficie | V | U | A | C | H | R | Veredicto |
|---|------------|---|---|---|---|---|-----------|
| 0 | **GLOBAL** (fallback SSR, chrome, primitivas) | MAJ | OK | MIN | MAJ | OK | OK | **CRITICAL** |
| 1 | Landing `/` | OK | MIN | MIN | OK | OK | OK | **MINOR_DEBT** |
| 2 | Crear cuenta `/crear-cuenta` | OK | OK | OK | MAJ | OK | OK | **MINOR_DEBT** |
| 3 | Incorporación `/incorporacion` | MIN | OK | OK | OK | OK | OK | **MINOR_DEBT** |
| 4 | Foto `/incorporacion/foto` | OK | OK | OK | OK | OK | OK | **PASS** |
| 5 | Ahora `/ahora` | OK | MAJ | **FAIL** | MAJ | OK | OK | **MAJOR_DEBT** |
| 6 | Personas `/personas` | MAJ | MAJ | MIN | OK | MAJ | OK | **MAJOR_DEBT** |
| 7 | Perfil `/perfil` | MAJ | MAJ | **FAIL** | OK | MIN | OK | **MAJOR_DEBT** |
| 8 | Chat salas `/chat/salas` | OK | OK | OK | OK | OK | OK | **PASS** |
| 9 | Chat privados `/chat/privados` | OK | OK | OK | OK | OK | OK | **PASS** |
| 10 | Solicitudes `/chat/solicitudes` | OK | OK | OK | OK | OK | **FAIL** | **MAJOR_DEBT** |
| 11 | Notificaciones `/notificaciones` | OK | MIN | MIN | OK | OK | OK | **MINOR_DEBT** |
| 12 | Ajustes `/ajustes/*` | OK | MIN | MIN | OK | OK | OK | **MINOR_DEBT** |
| 13 | FAQ `/faq` | MAJ | MAJ | MIN | MIN | OK | MAJ | **MAJOR_DEBT** |
| 14 | Soporte `/soporte` | MIN | OK | MIN | OK | OK | OK | **MINOR_DEBT** |
| 15 | Legal `/legal/*` | OK | MIN | MIN | OK | OK | MIN | **MINOR_DEBT** |

Resumen: **3 PASS · 7 MINOR_DEBT · 5 MAJOR_DEBT · 1 CRITICAL · 0 BLOCKED.**

El chat recién portado (`salas`, `privados`) es la única zona en verde pleno. Ese es, a la vez, el veredicto y el problema: **el chat es la referencia y el resto del producto no ha pasado por el mismo listón.**

---

## A. TOP 10 VISUAL/UX DEBTS

Ordenados por daño visible, no por esfuerzo.

### A-01 · `C-01` — El fallback de error global está en inglés, en negro y fuera de la paleta
`src/lib/error-page.ts:1-30` — servido por `src/server.ts:36`, `src/server.ts:131`, `src/start.ts:13`.

```html
<html lang="en">
<title>This page didn't load</title>
<style> body { background: #fafafa; color: #111 } .primary { background: #111; color: #fff } </style>
<h1>This page didn't load</h1>
```

Es HTML propio, con CSS propio, en inglés, con un CTA **negro** (`#111`) que no existe en el sistema visual, sin logo, sin `:focus-visible`, sin `pt-safe` y sin el azul de marca. Es lo único de todo el frontend que **no es Chactivo**: ni idioma, ni paleta, ni tipografía, ni marca. Si una SSR falla en Producción, el usuario ve la pantalla de otra empresa.

**Detalle que lo agrava:** es la *primera* pantalla que vería alguien que llega desde V1 y algo se rompe. Justo la audiencia que el aviso de la landing (`Chactivo es nuevo. Si venías de antes…`) intenta tranquilizar.

**Arreglo:** reescribir el string (15 líneas, sin tocar contratos ni comportamiento). Marcado CRÍTICO y **no aplicado** por la regla de este gate: sustituye una página entera y merece que el owner la vea antes.

### A-02 · `M-01`/`M-02` — `/ahora` y `/perfil` no tienen `h1` en el estado real de Producción
`src/routes/_app/ahora.tsx:233-234` → `WithRules` envuelve **todo**, incluido el saludo.
`src/routes/_app/perfil.tsx` → `ResourceView resource={me}` envuelve la columna entera, incluido el `h1`.

Cuando la lectura falla (hoy, siempre), lo que queda es la acción de `StatePanel`, que por defecto es **`h3`**. Resultado medido en el árbol: `/ahora` y `/perfil` no emiten ningún `h1`.

Consecuencia real: en las dos superficies principales post-login, la jerarquía de documento empieza en `h3`; un lector de pantalla no anuncia de qué página se trata, el «skip link» del `AppShell` aterriza en un main sin título, y el breadcrumb semántico se rompe. Es el hallazgo de accesibilidad más repetido y el más barato de arreglar: el `h1` debe existir **antes** de la lectura.

### A-03 · `M-03` — `/chat/solicitudes` desborda 24 px y recorta el segmento derecho a 390 px
`src/components/v2/ChatShell.tsx:235-241`

```tsx
<SegmentedTabs ariaLabel="Dirección" fullWidth className="mx-3 mb-3 mt-1" … />
```

`fullWidth` aplica `flex w-full`; `mx-3` añade 12 px + 12 px de margen. El elemento mide 100 % del contenedor **más** 24 px de márgenes → 24 px de desborde por la derecha y el segmento «Enviadas» cortado. Confirmado en `evidence/chat-visual-port-r1/m390-solicitudes.png`.

**Por qué no lo cazó el gate anterior:** `src/styles.css` pone `html, body { overflow-x: hidden }`. La métrica `scrollWidth - clientWidth` da **0** porque el navegador ya está recortando el desborde en silencio. `overflow-x:hidden` está ahí para tapar un bug de verdad, y a la vez es la razón de que el bug sobreviva a las mediciones.

Es la única superficie del chat con este patrón; por eso el chat se ve tan bien y esta pestaña no.

### A-04 · `M-04` — La tarjeta de Personas conserva los botones del prototipo convertidos en decorados inertes
`src/routes/_app/personas.tsx` — dos `<span aria-hidden>` con icono de corazón y estrella, `bg-chrome/55 … backdrop-blur`, dentro de la tarjeta.

En el prototipo aprobado (`PersonCard.tsx` del ZIP) esos mismos dos círculos son **`<button>` reales**, con `aria-pressed`, estado activo `bg-accent`, `bg-warning` y toast:

```tsx
<button … aria-pressed={interested} className={cn('flex h-10 w-10 … rounded-full backdrop-blur …', interested ? 'bg-accent text-white' : 'bg-navy/50 text-white hover:bg-navy/70')}>
```

O sea: V2 **reprodujo el aspecto exacto** de un control que funciona y **le quitó la función**. Visualmente indistinguible de un botón; al pulsarlo, nada. Es el peor caso del punto 4 del gate («estados deshabilitados que parecen habilitados») porque ni siquiera es un botón deshabilitado — es una forma de botón sin semántica, invisible para la tecnología asistiva (bien) y engañosa para la vista (mal).

**Distinción que el gate necesita:** los colores oscuros **no** son deriva; son fidelidad al ZIP. La deriva es la **remoción de la función** conservando la apariencia.

### A-05 · `M-05` — `/perfil` apila hasta tres bloques «pendiente» idénticos y uno de ellos es una propuesta
`src/routes/_app/perfil.tsx` — en el estado actual conviven:

1. `ResourceView` del perfil propio → «Esto todavía no está listo.»
2. `OwnAlbumPanel` (`src/proposals/album`) → «Álbum no disponible»
3. `RevealRequests` → lectura pendiente

Tres paneles con la misma forma, el mismo tono y el mismo botón «Volver al inicio», uno debajo de otro, en la superficie que debería ser la más personal del producto. Y el segundo es además la **única superficie de propuesta** visible en una ruta P0 — un módulo que, por `AGENTS.md`, no forma parte del contrato canónico y no debería competir por atención en `/perfil`.

**Nadie puede distinguir cuál de los tres le importa.** Es el punto 3 del gate (avisos repetidos) y el 15 (estados vacíos contradictorios) en un solo sitio.

### A-06 · `M-06` — El avatar de la cuenta es un círculo vacío permanente en todas las pantallas autenticadas
`src/components/v2/layout/AppShell.tsx:89` → `<Avatar name="" size="sm" />`

`Avatar` calcula iniciales de `name`; con `""` no hay iniciales y queda un círculo blanco. No es un estado de carga: es un hueco estructural, en el chrome, **en las 15 superficies**. Mientras `photo.readBlurred` no entregue bytes (hoy el arnés no firma fotos y el runtime de sesión no está cableado), no hay nada que pintar; pero un avatar sin nombre, sin inicial y sin icono genérico se lee como «roto», no como «pendiente». El chat ya resolvió esto con `ChatAvatar` → iniciales. El chrome no.

### A-07 · `M-07` — `/faq` es un segundo producto dentro del mismo producto
`src/components/v2/PreservedPage.tsx`

Tiene **su propio** `<header>` sticky, **su propio** `<footer>`, su propia tipografía de hero y su propia escala de tarjetas. No comparte `AppShell` ni `PageContainer` ni `Button`. Y dentro de esa carcasa acumula **cinco acciones de conversión** en una página de preguntas: «Iniciar sesión», «Crear cuenta», «Ver preguntas frecuentes», el bloque de avisos y el pie con enlaces legales.

«Ver preguntas frecuentes» apunta a `/faq` — **la página en la que ya estás**. Un enlace que se autorreferencia es, literalmente, un botón que no hace nada.

Es el punto 7 del gate (densidad visual muy distinta al chat) y el punto 8 (componente visualmente evidente como legado) juntos, y es la superficie donde más se nota que el chat se portó y esto no.

### A-08 · `M-08` — El filtro «En línea» de Personas es operable y no puede devolver nada
`src/routes/_app/personas.tsx:248`

```tsx
<Chip size="sm" selected={mode === 'online'} onClick={() => setMode('online')}>En línea</Chip>
```

`presence.*` no está certificado. Un `Chip` habilitado (a diferencia de los tres `PENDING_FILTERS` vecinos, que sí están deshabilitados con su motivo) que no puede producir resultados honestos: **la interfaz afirma una capacidad que el manifiesto niega**. La memoria `chactivo-presencia-no-es-participacion` lo tiene claro para la lógica; aquí también aplica a la presentación. El vecindario además es incoherente: dos filtros muertos dichos como muertos y uno muerto dicho como vivo.

### A-09 · `M-09` — Un fallo de lectura de foto sustituye un avatar por un panel de error con navegación
`src/components/v2/PhotoPresentation.tsx` — `BlurredAvatar` con `blob.status === 'error'` renderiza `ResourceView compact`, es decir un `StatePanel` completo con «Volver al inicio».

Aparece en `/perfil`, `/ajustes/bloqueos`, `RevealRequests`, `AuthorLine` y `PersonRow` cuando usa `PhotoAvatar`. En una fila de 48 px, el fallo de una miniatura se convierte en un bloque de tres líneas y un enlace. El chat **ya corrigió exactamente esto** para sí mismo con `ChatAvatar` (cae a iniciales). El resto del árbol no.

Ese es el hallazgo estructural del día: **la corrección se aplicó en el chat y no se propagó**, así que el producto tiene dos comportamientos para el mismo fallo.

### A-10 · `m-01` — Tres lenguajes distintos para «seleccionado», y el tercero no existe en el prototipo
1. **Chip negro** (`border-fg bg-fg text-canvas`) — `/personas`. **Fiel al ZIP** (`Chip.tsx` del prototipo es idéntico).
2. **Blanco sobre gris** (`bg-surface shadow-e1` sobre `bg-surface-muted`) — tab de chat, `ProfileTabs`, dirección de solicitudes. **Fiel al ZIP** (`SegmentedTabs.tsx` del prototipo es idéntico).
3. **Píldora azul de marca** (`rounded-full bg-brand text-white`) — `SettingsNav`, nav legal. **No existe en el ZIP.**

Los dos primeros son fidelidad y conviven en el prototipo aprobado: **no son deriva**. El tercero es invención de V2 y es el que rompe la lectura, porque `Ajustes` y `Legal` son precisamente las pantallas donde el usuario está eligiendo entre opciones equivalentes y espera reconocer el mismo patrón que en `Personas`.

**Corrección de mi propio registro:** un borrador previo de esta auditoría contaba «tres lenguajes divergentes». Falso en dos tercios. Sólo la píldora azul diverge.

---

## B. CRITICAL

### `C-01` — Fallback SSR ajeno al producto

| Campo | Valor |
|---|---|
| Archivo | `src/lib/error-page.ts` |
| Servido desde | `src/server.ts:36`, `src/server.ts:131`, `src/start.ts:13` |
| Clase | Idioma + paleta + marca + accesibilidad |
| Alcance | Todas las superficies, cuando la SSR falla |
| Severidad | **CRÍTICA** |
| Arreglo | Reescribir el string: `lang="es"`, tokens del sistema, `Button`-equivalente azul, logo, `pt-safe`, `:focus-visible` |
| Riesgo del arreglo | Nulo sobre contratos; sólo markup estático de error |
| Estado | **NO APLICADO** (READ_ONLY FIRST) |

Criterio por el que es la única crítica: es la única deuda que **sustituye el producto entero por otra cosa**. Todas las demás conviven con el sistema visual; ésta lo niega.

Ninguna otra deuda alcanza el umbral crítico. En particular, **no son críticas** aunque sean mayores: el desborde de 24 px (A-03) — confunde, no rompe; los `h1` ausentes (A-02) — degradan, y hay un `skip link` que sigue funcionando; los decorados inertes (A-04) — no prometen una acción que exista en el contrato, sólo imitan su forma.

---

## C. QUICK WINS

Arreglos que **no tocan contratos, no cambian comportamiento observable y no dependen de backend**. Todos son de presentación. Ninguno aplicado (gate en READ_ONLY FIRST).

| ID | Superficie | Cambio | Riesgo | Efecto |
|---|---|---|---|---|
| QW-01 | Global | `error-page.ts` → español + tokens + `:focus-visible` | nulo | cierra `C-01` |
| QW-02 | `/ahora` | Mover el `h1`/saludo **fuera** de `WithRules` | nulo | cierra `M-01` |
| QW-03 | `/perfil` | Mover el `h1` **fuera** de `ResourceView` | nulo | cierra `M-02` |
| QW-04 | `/chat/solicitudes` | `fullWidth` + `mx-3` → sin `fullWidth` y `w-[calc(100%-1.5rem)]`, o `mx-3` → `px-3` en el padre | nulo | cierra `M-03` |
| QW-05 | FAQ | Quitar el CTA «Ver preguntas frecuentes» de la propia FAQ | nulo | elimina el enlace autorreferente |
| QW-06 | `/legal/*` | Añadir el `scrollIntoView` de la píldora activa (código ya existe en `ajustes/$section.tsx:95`) | nulo | cierra `m-06` |
| QW-07 | FAQ / Soporte / Información | `whitespace-nowrap` en los CTA del header + `pt-safe` | nulo | cierra el corte a 390 px |
| QW-08 | Personas | Los 3 `PENDING_FILTERS`: `title` → `aria-describedby` con motivo visible | nulo | cierra `m-03` |
| QW-09 | `/perfil` | Quitar `hover:border-brand hover:bg-brand-soft/40` del `AddPhotoTile` deshabilitado | nulo | `m-04` |
| QW-10 | Global | Borrar `src/components/v2/layout/PageHeader.tsx` (0 importadores) | nulo | `m-10` |
| QW-11 | `/perfil` | Sustituir `ProfileTabs` por `SegmentedTabs` | bajo | `m-11` |
| QW-12 | Landing | Un solo CTA primario a `/crear-cuenta`; el resto a `/entrar` o texto | bajo | `m-02` |

`QW-04` es el de mayor retorno: 24 px de código, y es el único defecto del informe que hoy **corta contenido** al usuario.

---

## D. NEEDS_BACKEND

Deudas que **no se pueden cerrar desde el frontend** aunque se arregle la presentación. Se listan para que no se confundan con defectos de UI.

| ID | Superficie | Qué falta | Qué bloquea hoy |
|---|---|---|---|
| `B-01` | Personas | Operación de «interés»/«favorito» (no existe en el contrato) | Los dos decorados inertes (`M-04`) sólo pueden ser botones si hay contrato |
| `B-02` | Personas / Ahora | `presence.*` certificado | `M-08`: el filtro «En línea» no puede devolver nada |
| `B-03` | Personas / Ahora / chat | `requests.*` | Enviar solicitud, aceptar, rechazar |
| `B-04` | Perfil / foto | Puente de sesión + `photo.readBlurred` con bytes reales | `M-06`: avatar vacío |
| `B-05` | Perfil | «Seguridad y verificación» y «Eliminar cuenta» sin operación | Dos filas inertes con «Pendiente» |
| `B-06` | Perfil | Álbum: contrato canónico (hoy `src/proposals/`) | `M-05`: el bloque de propuesta en P0 |
| `B-07` | Notificaciones | `push.subscribe` / `push.subscriptionStatus` (`NOT_IMPLEMENTED_YET`) | `NotificationOptIn` no puede otorgar nada |
| `B-08` | Soporte | Alta de ticket | `canCreate` bloquea el envío |
| `B-09` | Incorporación | Texto legal de normas + `NORMS_RECORDABLE = false` | La casilla de normas está deshabilitada con explicación |
| `B-10` | Perfil / foto | `photo` reveal + original | `RevealRequests`, «Permisos de foto» |

**BACKEND_DEPENDENT_DEBTS = 10.**

Ninguna se arregla maquetando. Y ninguna justifica tocar el manifiesto: todas están correctamente fail-closed.

---

## E. COPY CONTRADICTIONS

### E-01 · «Entrar» vs «Iniciar sesión» para el mismo destino
`src/routes/index.tsx:70` → «Entrar». `src/components/v2/PreservedPage.tsx` → «Iniciar sesión». Misma ruta `/entrar`, dos etiquetas. En una landing de conversión, el botón que el usuario ya vio debe llamarse igual al que encuentra.

### E-02 · `/ahora` cuenta solicitudes pendientes como conversaciones
`src/routes/_app/ahora.tsx` — `ContinueSection` suma `pending requests + unread chats` y titula «Tienes N conversaciones esperándote».

Una solicitud **no** es una conversación: es una petición que puede aceptarse o no. El número es correcto como «cosas pendientes», incorrecto como «conversaciones». Si el usuario ve «3 conversaciones» y encuentra 1 chat y 2 solicitudes, la cifra miente por agregación.

### E-03 · `/ajustes/*` titula «Ajustes» en todas las secciones
`src/routes/_app/ajustes/$section.tsx:75` — `<PageTitle title="Ajustes" />` fijo.

En `/ajustes/apariencia` el `h1` dice «Ajustes». La píldora activa sí marca la sección, así que no es ambiguo en pantalla; pero un lector de pantalla que salta por encabezados oye «Ajustes» cuatro veces y ninguna dice cuál es.

### E-04 · La landing enlaza a un registro que obliga a aceptar documentos vacíos
`src/routes/crear-cuenta.tsx` → `RegisterForm` con enlaces a `/legal/terminos` y `/legal/privacidad`, que hoy dicen honestamente «Texto en preparación».

La página legal **es honesta**. La contradicción es de producto: se pide aceptar un texto que la propia app declara no publicado. Ya está registrado como bloqueante legal (`chactivo-copy-pack-p0`, `D-LEG-04`); se repite aquí porque **es visible en el flujo de alta**, que es donde un usuario lo descubre.

### E-05 · FAQ: cinco conversiones en una página de preguntas
«Iniciar sesión», «Crear cuenta», «Ver preguntas frecuentes» (autorreferente), el aviso de cuenta nueva y el pie legal. La página que debería responder preguntas pide registrarse cinco veces, una de ellas para volver a sí misma.

### E-06 · El chip «En línea» promete un dato que no existe
Ya descrito como `M-08`. En la lista de copy: la interfaz usa una categoría de presencia (`En línea`) que el producto no puede sostener hoy. Es coherente con `chactivo-presencia-no-es-participacion` **si y sólo si** el chip está apagado.

### E-07 · Aviso de notificaciones duplicado en tres sitios
`GlobalNotificationPrompt` (fijo, en todas las pantallas), `NotificationOptIn` (variante card en `/notificaciones`) y la sección de notificaciones en `/ajustes/notificaciones`. El mismo mensaje, tres veces, en tres formatos, y el global **flota encima** del contenido de la pantalla que lo repite.

### Lo que NO es contradicción (verificado)
- El interruptor «Tema oscuro» dice «Sólo en este dispositivo y sesión.» — es exacto.
- Los documentos legales dicen «En preparación» y no se ofrecen como vigentes — es honesto, por diseño.
- El aviso «Chactivo es nuevo. Si venías de antes, necesitas crear una cuenta nueva.» — resuelve la confusión del cambio de backend, no la crea.
- Las tres tarjetas del hero de la landing llevan candado con `aria-label="Requiere cuenta"` — **no** son enlaces engañosos: están correctamente marcadas como «requiere cuenta».

---

## F. ACCESSIBILITY

### F-01 · `h1` ausente en `/ahora` y `/perfil` en el estado real — **FAIL**
Ya detallado en A-02. Es el único incumplimiento duro de esta sección y afecta a las dos superficies principales.

### F-02 · Motivos de deshabilitado sólo en `title`
`personas.tsx:250` — `title="Filtro pendiente de habilitación"` en los tres chips; `perfil.tsx:70,99` — `title` en `AddPhotoTile` y «Ver como otros».

`title` no se anuncia de forma fiable a lectores de pantalla, **no se dispara en táctil** y no aparece con teclado. El patrón correcto ya existe en el árbol: `ProfileTabs` usa `aria-describedby` con una nota visible (`perfil.tsx:117`). Es cuestión de aplicar el mismo patrón, no de inventarlo.

### F-03 · El `h1` de base del sistema es `h3`
`src/components/v2/ui/StatePanel.tsx` — `headingLevel` por defecto `h3`. En el camino de fallo, cada `ResourceView` produce un `h3` sin `h1` ni `h2` que lo preceda, en superficies que a veces tampoco tienen `h1` (ver F-01). En páginas con `h1` propio el salto `h1 → h3` sigue siendo un salto de nivel.

### F-04 · Aviso global de notificaciones: `role="dialog"` no modal y sin foco
`src/components/v2/notifications/NotificationOptIn.tsx` — `GlobalNotificationPrompt` usa `role="dialog"` y `fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom)+12px)] z-toast`.

- Se anuncia como diálogo pero no captura ni gestiona foco (ni `focus trap` ni foco inicial ni retorno).
- Es `fixed` sobre el contenido: **tapa la última fila** de las listas (incluida la del chat).
- Se descarta con `sessionStorage` y sin `<button>` con nombre explícito más allá de «Ahora no».

Un `dialog` que no se comporta como diálogo es peor que un `region` bien descrito, porque anuncia una modalidad inexistente.

### F-05 · `ProfileTabs` y `SegmentedTabs` no dicen lo mismo
`SegmentedTabs` usa `role="group"` + `aria-pressed` (decisión deliberada, correcta: no son tabs de un panel). `ProfileTabs` es un control hecho a mano con `aria-pressed` y `aria-describedby`. Funciona, pero duplica el primitivo y ya divergen en estilos y en el manejo del estado deshabilitado.

### F-06 · Foco: lo que está bien (para no romperlo)
- `:focus-visible` global de 2 px `brand` con offset 3 px en `styles.css`.
- `ChatParts` devuelve foco al `h1` del hilo y `ThreadHeader` lo enfoca.
- `Modal` de primitivos ya usa `inert` y devuelve foco (gate de primitivos, PASS).
- Acciones de burbuja con `[@media(hover:hover)]`: no se ocultan a tablets táctiles.

Estos cuatro puntos son la razón por la que el chat pasa y el resto no: **el patrón correcto ya está escrito en el árbol; falta propagarlo.**

### F-07 · Contraste de texto secundario
`--text-tertiary: 124 132 150` sobre `--surface: 255 255 255` ronda 3.9:1 — por debajo de 4.5:1 para texto normal. Se usa en rótulos y metadatos. No es un fallo de paleta (es token aprobado) pero sí un techo: **no usar `fg-subtle` para texto que deba leerse**, criterio que el gate de accesibilidad anterior ya fijó y que conviene mantener.

---

## G. RESPONSIVE

### G-01 · Desborde horizontal de 24 px en `/chat/solicitudes` — **FAIL**
Ver A-03. Único desborde real medible; enmascarado por `overflow-x: hidden` global.

### G-02 · La cabecera de FAQ parte sus dos CTA en dos líneas a 390 px
`PreservedPage.tsx` — logo + «Iniciar sesión» + «Crear cuenta» sin `whitespace-nowrap` ni `shrink-0`; a 390 px los botones se envuelven. Es la primera pantalla que ve alguien que llega desde un enlace legal o el pie, y es la que peor se ve.

### G-03 · Píldora activa del nav legal fuera de la vista a 390 px
`legal/$slug.tsx:70` — nav con `overflow-x-auto no-scrollbar`, cuatro píldoras, y **sin** `scrollIntoView`. La píldora activa («Normas de la comunidad», tercera) queda fuera del área visible al entrar. Medido en `evidence/account-legal-settings-r1/c1-legal-normas-390.png`.

`ajustes/$section.tsx:95` ya tiene exactamente el arreglo (incluido `document.fonts.ready`). **La corrección existe al lado; no se aplicó al vecino.**

### G-04 · Tres cabeceras distintas para páginas públicas/informativas, dos sin `pt-safe`
| Superficie | Cabecera | `pt-safe` | nowrap |
|---|---|---|---|
| Landing | propia, `bg-chrome` | sí | sí |
| Legal | propia, `bg-chrome` | no | sí |
| FAQ | `PreservedPage`, sticky `bg-surface/95` | no | **no** |
| Soporte informativo | `InformationalSupportLayout`, sticky `bg-surface` | no | no |

En un iPhone con notch, las tres últimas meten el logo bajo la barra de estado. `pb-safe` está aplicado en el pie de la landing y en el composer del chat; `pt-safe` sólo en la landing.

### G-05 · Densidad: el chat es un marco fijo y el resto es una pila de tarjetas
`ChatShell` usa `fixed inset-0 h-[100dvh]` con panel `md:h-[calc(100dvh-4rem)]`; el resto son páginas con scroll de documento (`Personas` `max-w-6xl`, `Perfil` `max-w-5xl`, `Ajustes` `max-w-3xl`).

**No lo cuento como deuda.** Es una divergencia intencional y correcta: un chat necesita viewport fijo y las páginas de contenido no. Lo que sí es deuda es que el cambio de ancho máximo entre superficies (`5xl`/`6xl`/`3xl`) hace que el contenido «salte» de eje al navegar; convendría un ancho por familia de página.

### G-06 · Lo que está bien
- `pb-[calc(76px+env(safe-area-inset-bottom))]` en `main` del `AppShell` reserva la bottom nav.
- El prompt de notificaciones se ancla con `+env(safe-area-inset-bottom)`.
- El composer usa `pb-safe`.
- `Grid` de Personas con `Cover` en `aspect-[4/5]`, sin overflow medido a 320 px en `evidence/gate5-evidence-refresh/personas-320.png`.
- Chat: 0 px de overflow en 6 rutas × 2 viewports (`evidence/chat-visual-port-r1/port.json`).

---

## H. RECOMMENDED FIX ORDER

Orden pensado para que cada paso no tenga que deshacerse en el siguiente, y para que el frente de chat recién portado no se toque.

### Bloque 0 — Sin riesgo, sin contrato, hoy (≈1 sesión)
1. **`C-01`** `error-page.ts` → español + tokens (`QW-01`). Cierra la única crítica.
2. **`M-01`/`M-02`** sacar los `h1` de `WithRules`/`ResourceView` (`QW-02`, `QW-03`). Cierra el único FAIL de accesibilidad.
3. **`M-03`** corregir el desborde de solicitudes (`QW-04`). Cierra el único FAIL de responsive.
4. **FAQ**: quitar el enlace autorreferente (`QW-05`) + `whitespace-nowrap` y `pt-safe` en las tres cabeceras (`QW-07`).
5. **Legal**: `scrollIntoView` de la píldora activa (`QW-06`).
6. **`m-04`, `m-10`**: quitar hover del tile deshabilitado, borrar `PageHeader.tsx`.

> Tras el bloque 0: 0 CRITICAL, 0 FAIL de accesibilidad, 0 FAIL de responsive. Es el punto en que el informe deja de tener rojos duros.

### Bloque 1 — Un solo lenguaje de selección y un solo primitivo de tabs
7. Adoptar `SegmentedTabs` en `ProfileTabs` (`QW-11`) y decidir la píldora azul: o se extiende al prototipo como primitivo «nav pill» y se documenta, o `SettingsNav` y el nav legal usan `SegmentedTabs`. **Decisión del owner**, porque toca la autoridad visual del ZIP.
8. Unificar motivos de deshabilitado con `aria-describedby` en Personas y Perfil (`QW-08`), copiando el patrón que `ProfileTabs` ya usa.

### Bloque 2 — Un solo comportamiento para un fallo de foto
9. `M-09`: propagar el patrón `ChatAvatar` (caer a iniciales) a `PhotoAvatar`/`BlurredAvatar` en filas y cabeceras. Mantener el panel de error sólo donde el avatar *es* el contenido (por ejemplo el visor propio).
10. `M-06`: dar al `Avatar` del chrome un estado «sin identidad» explícito (iniciales del nombre de cuenta, o icono genérico), nunca un círculo vacío.

### Bloque 3 — Reducir la pila de pendientes
11. `M-05`: en `/perfil`, un solo bloque pendiente; el álbum (`src/proposals/album`) sale de una ruta P0 o se renderiza sólo cuando el perfil resuelve.
12. `E-07`/`F-04`: el aviso global de notificaciones deja de ser `role="dialog"` mientras no gestione foco, y se reserva espacio para que no tape la última fila.

### Bloque 4 — Copy
13. `E-01` unificar «Entrar». `E-02` renombrar el contador de `/ahora`. `E-03` `h1` por sección en Ajustes. `E-05` recortar la FAQ a una conversión.

### Bloque 5 — Espera a backend (no bloquea los anteriores)
14. `B-01`…`B-10`. Nada de esto se adelanta tocando el manifiesto.

> **No tocar:** `ChatShell`, `ChatParts`, el composer, `PresenceControls`. Ese frente está en PASS pleno y es la referencia contra la que se mide todo lo demás.

---

## OUTPUT

```
GATE: V2_P0_VISUAL_UX_CONSISTENCY_AUDIT_R1
MODE: READ_ONLY FIRST / FRONTEND ONLY
NEW_CAPTURES: 0   (dev server :4390 detenido por el sistema; no se relanzó)
EVIDENCE: static audit of v2-integration/approved + reused prior captures
SURFACES_AUDITED: 15 (+1 capa global)
PASS: 3   MINOR_DEBT: 7   MAJOR_DEBT: 5   CRITICAL: 1   BLOCKED: 0

P0_VISUAL_CONSISTENCY: PARTIAL
P0_UX_CONSISTENCY:     PARTIAL
P0_ACCESSIBILITY:      PARTIAL
P0_RESPONSIVE:         PARTIAL

CRITICAL_DEBTS = 1
MINOR_DEBTS = 15
BACKEND_DEPENDENT_DEBTS = 10

CRITICAL: C-01 error-page.ts (inglés, CTA negro, fuera de paleta)
FAIL_A11Y: F-01 h1 ausente en /ahora y /perfil
FAIL_RESPONSIVE: G-01 24 px de desborde en /chat/solicitudes

FILES_CHANGED: 0
PRODUCTION_TOUCHED: NO
SQL: NONE
BACKEND_MUTATION: NONE
DEPLOY: NONE

VEREDICTO: V2_P0_VISUAL_UX_CONSISTENCY_AUDIT_COMPLETE
STOP.
```
