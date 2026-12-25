# `V2_PUBLIC_LAUNCH_FRONTEND_P0_VISUAL_AND_HIDDEN_SURFACE_ACCEPTANCE_R1`

| Campo | Valor |
|---|---|
| `GATE_ID` | `V2_PUBLIC_LAUNCH_FRONTEND_P0_VISUAL_AND_HIDDEN_SURFACE_ACCEPTANCE_R1` |
| `MODE` | `LOCAL_VISUAL_QA / CANONICAL_V2_ONLY / NO_BACKEND_MUTATION / NO_DEPLOY` |
| `DATE` | 2026-10-28 |
| `VERDICT` | `V2_PUBLIC_LAUNCH_FRONTEND_P0_VISUAL_ACCEPTANCE_READY` |

Sin backend, sin Supabase, sin Production, sin deploy, sin cambio de configuración SEO pública.

---

## 1 · Localhost

```
LOCALHOST_URL   = http://localhost:4390          (build de producción del árbol, fail-closed)
LOCALHOST_URL_2 = http://localhost:4391          (árbol en dev + LOCAL VISUAL QA, doble cerradura)
PHYSICAL_PATH   = C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\v2-integration\approved
BRANCH          = integrar-cambios
HEAD            = f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc
```

Ambos servidores están **activos** al cerrar este informe.

- **4390** sirve el artefacto real: `.output/server/index.mjs` + `.output/public` con un worker HTTP mínimo que sólo aporta `env.ASSETS` (lectura de estáticos). No hay mocks de rutas ni de datos: es el build de V2 tal cual, con el backend fail-closed. Es el destino de la aceptación pública.
- **4391** sirve el mismo árbol con `vite dev` y `VITE_LOCAL_VISUAL_QA=true`. Se usa **sólo** para poder ver las superficies autenticadas (`/ahora`, Chat, Personas, Perfil, incorporación, foto), porque sin sesión certificada el gate las cierra — y así debe ser. La marca es local, por pestaña, sin red, sin credenciales y sin tokens; su insignia «QA VISUAL LOCAL» queda visible en todas las capturas de esa sesión.

Nada de Storybook, nada de `src/review/ReviewApp.tsx`, nada de capturas como sustituto del árbol real.

---

## 2 · Resultado por campo

```
DESKTOP_VISUAL_PASS              = PASS    (1440 × 900)
MOBILE_VISUAL_PASS               = PASS    (390 × 844)
PUBLIC_OPIN_PROMOTIONAL_LEAKS    = 0 con acción · 11 páginas con mención histórica (declarado)
PUBLIC_ESENCIAS_PROMOTIONAL_LEAKS= 0
PRIVATE_HIDDEN_NAV_LEAKS         = 0 navegación · 1 etiqueta privada («Mis OPIN», inalcanzable)
DEAD_ACTIONS                     = 0 enlaces muertos · 17 acciones deshabilitadas (todas con señal visual)
OVERFLOW_DEFECTS                 = 0
AHORA_HIDDEN_SECTIONS_PASS       = PASS
AUTH_V1_MESSAGING_PASS           = PASS
PHOTO_COPY_BACKEND_CERTIFICATION = PENDING
TYPECHECK                        = PASS
FULL_TESTS                       = PASS  (572/572, 49 archivos)
FAIL_CLOSED_BUILD                = PASS  (exit 0 · sitemap 0 URLs · noindex, nofollow)
SEO_REGRESSION                   = PASS  (✓ RELEASE OK · 10 indexables, 9 noindex, sitemap 9 URLs)
```

---

## 3 · Recorrido P0 auditado

Automático (52 capturas y sondeos sobre 26 rutas × 2 viewports en el build de producción) más revisión visual de las capturas.

| Superficie | Desktop | Mobile | Notas |
|---|---|---|---|
| `/` landing | PASS | PASS | H1 único, tres promesas, aviso «Chactivo es nuevo», 18+, atajos, asistente |
| `/crear-cuenta` | PASS | PASS | Aviso de cuenta nueva, ayudas, casilla 18+, botón deshabilitado visible |
| `/entrar` | PASS | PASS | Sin «Bienvenido de vuelta», CP-V1-02 con salida a alta |
| Gates (`/ahora`, `/chat/*`, `/personas`, `/perfil`, `/incorporacion`, `/incorporacion/foto` sin sesión) | PASS | PASS | Todos resuelven al mismo panel CP-NS-01 con dos salidas reales |
| `/incorporacion` (sesión local) | PASS | PASS | Cuatro pasos; el de normas no se marca |
| `/incorporacion/foto` (sesión local) | PASS | PASS | Bloque CP-FOT-02…05 antes del selector; límites en MB y píxeles |
| `/ahora` | PASS | PASS | Ver §6 |
| Chat (`/chat/salas`) | PASS | PASS | Tres pestañas, lista de salas, nav inferior correcta |
| Personas | PASS | PASS | Filtros, búsqueda, aviso de comuna, rejilla 2 columnas |
| Perfil | PASS | PASS | Fotos, permisos, ajustes; pendientes marcados «Pendiente» |
| OPIN (3 rutas) | PASS | PASS | Panel de indisponibilidad con dos salidas |
| Esencias (2 rutas) | PASS | PASS | Ídem |
| Soporte (3 rutas) | PASS | PASS | Sin formulario, sin campo, sin envío; dos salidas |
| Legales, FAQ, normas, preservadas | PASS | PASS | Ver §5 |

Cada superficie auditada tiene **al menos una salida navegable real**; ninguna termina en callejón sin salida.

---

## 4 · Cambio de código hecho en este gate (uno solo)

`src/components/v2/PreservedPage.tsx` — la página pública **`/global`** renderizaba una tarjeta-enlace viva `href="/opin"` («OPIN · Lee publicaciones e intenciones de la comunidad.»). Era a la vez promoción pública y navegación hacia una superficie apagada.

Qué se hizo, exactamente:

- Se añadió `HIDDEN_SURFACES = new Set(['/opin', '/esencias'])` y la tarjeta se pinta como `<div>` inerte (borde discontinuo, fondo apagado, sin hover ni transición) cuando su destino está oculto.
- **No se borró ni reescribió una sola palabra del contenido histórico.** La tarjeta sigue visible con su título y su descripción; sólo dejó de ser un enlace.

Verificado después del cambio: `curl http://localhost:4390/global | grep -c 'href="/opin"'` → **0**, y la tarjeta sigue en la página. El único ancla a `/opin` que existía en superficie renderizada era ésta (`/santiago`, `/mas-30`, `/es`, `/br`, `/mx`, `/ar`, `/faq`, `/normas-comunidad`, `/chat-gay-chile` y las tres regionales: 0 anclas).

---

## 5 · Auditoría de fugas OPIN / Esencias / «intereses afines»

Barrido sobre HTML servido de 39 rutas (públicas, legales, auth, app, ocultas, regionales) más 19 capturas renderizadas con sesión local. «intereses afines»: **0 apariciones en toda superficie renderizada.**

### `PUBLIC_PROMOTIONAL` → 0 con acción

| Dónde | Qué | Acción |
|---|---|---|
| `/global` | tarjeta-enlace a `/opin` | **enlace desactivado** (§4) |

### `HISTORICAL_PRESERVED_CONTENT` → se queda, por regla

Once páginas preservadas de V1 mencionan OPIN **en el texto**, sin enlace:

`/global` · `/mas-30` · `/es` · `/br` · `/mx` · `/ar` · `/chat-gay-chile` · `/mx/cdmx` · `/ar/buenos-aires` · `/es/madrid` · `/br/sao-paulo`

Frases del tipo «Puedes ir al chat para conversar o revisar OPIN…», «Rutas visibles: Chat, OPIN y ayuda», «Chat y OPIN siguen siendo rutas diferentes». Son contenido histórico aprobado (`D-LAUNCH-05`) y **no se reescribieron**. Todas las páginas están en `noindex, nofollow`.

> Consecuencia honesta: el recuento bruto de la palabra «OPIN» en superficies públicas no es 0. Lo que es 0 es la promoción *accionable*: ninguna de esas menciones lleva a `/opin`.

### `PRIVATE_NAVIGATION` → 0

En ninguna superficie renderizada hay enlace, ítem de menú, atajo ni botón que navegue a `/opin` o `/esencias`. La nav de la app tiene exactamente Ahora · Chat · Personas · Perfil; la del landing, Chat · Salas en vivo · Personas, y las tres van a `/crear-cuenta`.

### `PRIVATE_LABEL_ONLY` → 1 (declarado)

`/perfil` muestra una pestaña **«Mis OPIN»** deshabilitada (`ready: false`, `opacity 50`, `cursor: not-allowed`, `title="Pendiente de habilitación"`), junto a «Comentarios» y «Reacciones», que también están pendientes. No es navegación y hoy es inalcanzable en producción (sin sesión certificada `/perfil` no se renderiza). **No se cambió**: retirarla es una decisión de producto sobre la tira de pestañas, no un enlace que arreglar. Queda para cuando Perfil se certifique.

### `NON_RENDERED_CODE`

- `src/components/v2/SupportNew.tsx:118` — `<Link to="/opin">una OPIN</Link>`, dentro de un componente que ya no se monta (la ruta `/soporte/nuevo` responde con CP-HID-03).
- `src/qa/fixtures.ts` — datos ficticios con la palabra OPIN en un previsual de chat; sólo existen con el modo QA activo en dev.

### `METADATA`

Los documentos de las rutas ocultas conservan su título: `OPIN · Chactivo`, `Nueva OPIN · Chactivo`, `Detalle OPIN · Chactivo`, `Esencias · Chactivo`, `Esencia · Chactivo`. Son páginas `noindex, nofollow` que no se enlazan desde ningún sitio. No es promoción, pero conviene decidirlo al cerrar el switch.

---

## 6 · `/ahora`

```
AHORA_HIDDEN_SECTIONS_PASS = PASS
```

- **NO OPIN**: no hay tarjeta ni bloque OPIN. La palabra sólo aparece dentro del texto de un previsual de chat **ficticio del modo QA** («…que dijiste en OPIN»), inyectado por `src/qa/fixtures.ts`; con el backend real y sin flag no existe.
- **NO Esencias**: sin franja ni sección.
- **NO «Disponibles ahora»**: el panel de personas está además condicionado por `useCapability('presence.join').allowed`, que es `false`. Confirmado renderizado y confirmado por test.
- **Sí Salas**: «Salas con conversación» con su CTA «Ver salas».
- **Estados honestos**: con sesión certificada pendiente, la página no inventa cifras; sin sesión, resuelve al panel CP-NS-01 en lugar de mostrar contenido vacío.
- **Destino post-login**: `/ahora` sin cambios.

---

## 7 · Auth

```
AUTH_V1_MESSAGING_PASS = PASS
```

| Comprobación | Resultado |
|---|---|
| Login no dice «Bienvenido de vuelta» | PASS — subtítulo «Entra con tu cuenta de Chactivo.» |
| V1: hace falta cuenta nueva | PASS — «¿Tenías cuenta en la versión anterior? Esa cuenta no continúa aquí…» + CTA |
| No se promete recuperar la contraseña V1 | PASS — el alta explica «empiezas de cero»; el login no insinúa migración |
| Registro explica cuenta nueva | PASS — «Esta es una cuenta nueva. No recuperamos cuentas anteriores…» |
| Errores no revelan si el correo existe | PASS en código y test (`CredentialsAlert`: un solo mensaje, con salida a alta). **No verificable en vivo**: el backend fail-closed responde `BACKEND_NOT_READY` antes de llegar a credenciales |
| Sin CTA muerto | PASS — todos los enlaces de las cuatro pantallas de auth resuelven 200 |

Observación: en `/entrar` y `/crear-cuenta`, el botón de envío arranca deshabilitado (opacidad 0.5, `cursor: not-allowed`) hasta que el formulario es válido. Es coherente y visible, pero conviene saberlo: un visitante puede leerlo como «no funciona» antes de escribir nada.

---

## 8 · Superficies ocultas (8 rutas)

| Ruta | Formulario | Mutación | Explica indisponibilidad | Salidas reales |
|---|---|---|---|---|
| `/opin` | no | no | «OPIN todavía no está abierto.» | Ir a Salas · Volver al inicio |
| `/opin/new` | no | no | ídem | ídem |
| `/opin/:id` | no | no | ídem | ídem |
| `/esencias` | no | no | «Esencias todavía no está abierta.» | Ir a Personas · Volver al inicio |
| `/esencias/:id` | no | no | ídem | ídem |
| `/soporte` | no | no | «El envío de mensajes de soporte todavía no está habilitado.» | Leer las normas · Centro de seguridad |
| `/soporte/nuevo` | no | no | ídem | ídem |
| `/soporte/:id` | no | no | ídem | ídem |

Verificado en servidor (0 `form`, 0 `input`, 0 `textarea` en las 8) y con captura en móvil y escritorio.

---

## 9 · `DEAD_ACTIONS`

**Enlaces muertos: 0.** Todos los `href` internos renderizados responden 200 (incluidas las salidas de los paneles ocultos y las del menú de cuenta, que apunta a `/ajustes/$section` y no a `/ajustes`, que es 404 por diseño).

**Acciones deshabilitadas: 17**, todas con señal visual comprobada (`opacity: 0.5` + `cursor: not-allowed` o `pointer-events: none`), que es lo correcto mientras la capacidad no esté certificada:

`Preguntar` (landing, campo vacío) · `Crear cuenta` · `Entrar` · `Enviar enlace` · `Guardar contraseña` (formulario inválido) · `Elegir foto` (`photo.beginUpload` sin certificar) · `Editar perfil` · `Conceder` · `Rechazar` · `Revocar permiso` · `Marcar leída` · `Interés mutuo` · `Favoritos` · `Siguiendo` · `Comentarios` · `Mis OPIN` · `Reacciones`.

Ninguna parece activa sin serlo. Dos matices:

1. `Elegir foto` en `/incorporacion/foto` está deshabilitado por la capacidad de subida; no hay ningún texto en la superficie que explique *por qué*. No se añadió copy (no hay `CP-*` aprobado para esto).
2. `Editar perfil` se pinta con el azul de marca al 50 %: se lee como «primario apagado», no como error.

---

## 10 · `OVERFLOW_DEFECTS`

**0.** Sin scroll horizontal de documento en ninguna de las 71 capturas (52 públicas + 19 con sesión): `scrollWidth === clientWidth` en todas.

- Un elemento decorativo (`absolute -right-24 -top-24`, `pointer-events-none`) sobresale del contenedor en las once páginas preservadas en móvil; su ancestro lo recorta (`overflow-hidden`) y **no produce scroll**. No es defecto.
- En móvil hay tres filas que sí desbordan *a propósito* dentro de un contenedor con scroll horizontal sin barra: atajos del landing, filtros de Personas y pestañas de ajustes. La última pieza queda cortada como pista de desplazamiento. Aceptable, pero sin degradado ni indicador.
- La tarjeta del asistente en móvil trunca la bienvenida y el placeholder con elipsis («Hola. Soy el asistente de Chacti…»). Cosmético.

---

## 11 · Hallazgos de contraste (no bloquean la aceptación; decisión del owner)

Medidos sobre texto real con su fondo real:

| Ratio | Texto | Fondo |
|---|---|---|
| **3.46** | «Crear cuenta» blanco sobre `#ff2d95` | acento rosa del landing |
| **3.46** | chip «Solicitud» blanco sobre `#ff2d95` | `/ahora` |
| **3.5** | ayudas de formulario `#7c8496` sobre `#f6f7fb` | `/crear-cuenta` («Al menos 8 caracteres.», etc.) |
| **3.5** | «Has visto a todas las personas disponibles.» | Personas |
| **3.75** | «Chactivo es sólo para personas mayores de 18 años.» | páginas preservadas |

Por debajo de AA (4.5:1) para texto normal. Dos familias: el token `text-fg-muted` sobre fondos suaves, y el acento rosa con texto blanco. **No se tocó nada**: el rosa es decisión de paleta y los tokens son del sistema visual; cambiarlos excede este gate.

Fuera de esto, contraste correcto en nav, paneles, botones primarios, avisos y pie de página.

---

## 12 · Jerarquía de encabezados

- Una sola `h1` por página en las 71 capturas.
- **Observación**: en las pantallas de auth y en los gates, el `h2` «Conversa, conoce, comparte.» del panel lateral precede al `h1` del formulario o del gate. Visualmente correcto (es un aside), semánticamente fuera de orden.

---

## 13 · `PHOTO_COPY_BACKEND_CERTIFICATION = PENDING`

Estas afirmaciones están en pantalla y **no se certifican como verdad técnica**:

- «Tu foto original es privada.»
- «Los demás ven una versión desenfocada. **Tú decides a quién mostrarla**.»
- «Nada de tu foto se muestra completa sin que tú lo permitas.»
- «Si alguien quiere verla completa, te lo pedirá. Puedes aceptar o no, y quitarlo cuando quieras.»

Estado: `CONDITIONAL_ON_PHOTO_BACKEND_CERTIFICATION` / `AWAITING_AGENT2_LIVE_BACKEND_CONFIRMATION`. **No se cambiaron** (§9 del gate anterior: no ampliar promesas mientras Agent 2 verifica Storage vivo) y tampoco hay aquí ninguna afirmación nueva ni más fuerte que las aprobadas.

Lo que sí se comprobó es **cómo se ve** la UI: cuatro bloques con título y explicación antes del selector, límites legibles («Hasta 7 MB · mínimo 400 × 400 píxeles.») y estado vacío honesto («Aún no tienes foto.»).

---

## 14 · Validación automática

```
tsgo --noEmit                                        → sin errores
vitest run                                           → 572/572 · 49 archivos
prepare-public-sitemap + vite build (fail-closed)    → exit 0 · sitemap 0 URLs
verify-release-indexability (build público)          → ✓ RELEASE OK · 10 indexables, 9 noindex, sitemap 9 URLs
hidden-surfaces.test.tsx                             → 11/11 dentro de la suite
```

El árbol queda **fail-closed**: sitemap vacío y `noindex, nofollow` en el HTML servido por 4390. No se tocó la configuración de indexación.

---

## 15 · Lo que este gate NO hizo

Sin deploy, sin Production, sin Supabase, sin Vercel, sin mutación de backend, sin cambio de dominio. No se reescribió contenido histórico, no se redactaron legales, no se alteraron los tokens de color ni los textos de foto, y no se tocó `src/review/shims/assistant.ts`.

Único cambio de código: `src/components/v2/PreservedPage.tsx` (§4).

---

**Veredicto: `V2_PUBLIC_LAUNCH_FRONTEND_P0_VISUAL_ACCEPTANCE_READY`**

Localhost activo: `http://localhost:4390` (build fail-closed) · `http://localhost:4391` (árbol en dev con LOCAL VISUAL QA).
