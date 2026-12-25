# `V2_PUBLIC_LAUNCH_FRONTEND_P0_ACCESSIBILITY_AND_DISABLED_STATE_CLOSURE_R1`

| Campo | Valor |
|---|---|
| `GATE_ID` | `V2_PUBLIC_LAUNCH_FRONTEND_P0_ACCESSIBILITY_AND_DISABLED_STATE_CLOSURE_R1` |
| `MODE` | `FRONTEND_ONLY / LOCAL_QA / NO_BACKEND / NO_DEPLOY` |
| `DATE` | 2026-10-28 |
| `PHYSICAL_PATH` | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\v2-integration\approved` |
| `BRANCH` | `integrar-cambios` · `HEAD` `f2d9d7f1ff793d9f43a59a1d8a1fbc5219375ddc` (sin commits nuevos) |
| `LOCALHOST_URL` | `http://localhost:4390` (build fail-closed) · `http://localhost:4391` (árbol en dev + LOCAL VISUAL QA) |
| `VERDICT` | `V2_PUBLIC_LAUNCH_FRONTEND_P0_ACCESSIBILITY_CLOSURE_READY` |

Alcance respetado: sólo los dos defectos P0. Sin backend, sin Supabase, sin Production, sin deploy, sin tocar la configuración SEO.

---

## 1 · Campos del entregable

```
AA_CONTRAST_FAILURES_BEFORE = 15 clases / 59 instancias / 24 páginas
AA_CONTRAST_FAILURES_AFTER  = 0 en texto de producto
                              1 clase restante = LOGO_BRAND_MARK_EXEMPT (declarada, no corregida por instrucción)
PHOTO_DISABLED_EXPLANATION_PRESENT    = YES
PHOTO_DISABLED_ACCESSIBLE_DESCRIPTION = PASS  (el árbol de accesibilidad calcula la descripción exacta)
OPIN_ESENCIAS_TITLES                  = DEFER_UNTIL_FEATURE_REOPEN
TYPECHECK                             = PASS
FULL_TESTS                            = PASS (573/573 · 49 archivos)
FAIL_CLOSED_BUILD                     = PASS (exit 0 · sitemap 0 URLs · noindex, nofollow)
SEO_REGRESSION                        = PASS (✓ RELEASE OK · 10 indexables, 9 noindex, sitemap 9 URLs)
PRODUCTION_CHANGED                    = NO
BACKEND_CHANGED                       = NO
```

---

## 2 · A — Contraste

### Método

Barrido automatizado por CDP sobre el árbol real, en 1440 × 900 y 390 × 844: para cada nodo con texto visible se resuelve el color efectivo —incluyendo `oklab()`, `color(srgb …)`, alfa compuesto y la opacidad acumulada de los ancestros— y el fondo efectivo subiendo por los ancestros hasta el primer fondo opaco. Umbral AA: 4.5:1 para texto normal, 3:1 para texto grande (≥24 px, o ≥18.66 px con peso ≥700). También se mide el color real de `::placeholder`.

Dos decisiones de medición, declaradas:

- **Los controles inactivos quedan fuera del recuento**, porque WCAG 1.4.3 exime expresamente «componentes de interfaz inactivos». Son las 17 acciones deshabilitadas de la fase anterior: aparecen a `opacity: .5` y bajan a 2.19–3.43, lo cual es correcto —siguen leyéndose como apagadas— pero no es un fallo de AA.
- **Los 4 falsos positivos de la primera pasada** (las insignias «Principal» y «Otros la ven desenfocada» de `/perfil`, medidas a 1.13) eran un fallo del medidor, no del producto: `bg-chrome/75` se computa como `oklab(… / 0.75)` y la primera versión no parseaba ese formato. Corregido el parser, dan **8.5:1**. Quedan fuera de las cifras.

### Qué fallaba exactamente (BEFORE)

| # | Elemento | Ratio | Superficie | Corrección |
|---|---|---|---|---|
| 1 | «Crear cuenta» (CTA del header del landing) | 3.46 | blanco sobre `accent` `#ff2d95` | fondo → `accent-strong` `#e0167c` · **4.59** |
| 2 | Chip «Solicitud» en `/ahora` | 3.46 | blanco sobre `accent` | ídem · **4.59** |
| 3–6 | Ayudas de formulario: «Al menos 8 caracteres.», «Lo usaremos para confirmar tu cuenta.», «Así te verán los demás.» (`Input.tsx`, `FormControls.tsx`, `Textarea.tsx`) | 3.50 | `text-fg-subtle` sobre canvas | → `text-fg-muted` · **6.57** |
| 7 | «Versión 2026-04-12» (páginas de normas) | 3.50 | `text-fg-subtle` sobre canvas | → `text-fg-muted` · 6.57 |
| 8 | «Has visto a todas las personas disponibles.» (`/personas`) | 3.50 | `text-fg-subtle` sobre canvas | → `text-fg-muted` · 6.57 |
| 9–12 | Etiquetas de la nav inferior inactivas: Ahora · Chat · Personas · Perfil | 3.50 | `text-fg-subtle` sobre canvas | → `text-fg-muted` · 6.57 |
| 13 | «Chactivo es sólo para personas mayores de 18 años…» (10 páginas preservadas) | 3.75 | `text-fg-subtle` sobre surface | → `text-fg-muted` · 7.03 |
| 14 | «Actualización en vivo no disponible» (`/perfil`, `/notificaciones`) | **4.497** | `text-brand` sobre `brand-soft` | → `text-brand-strong` · **6.22** |
| 15 | Insignia «QA VISUAL LOCAL» (sólo dev) | 3.42 | `text-warning` sobre `warning-soft` | → `text-fg` · 16.4 |

Además, encontrados barriendo el mismo patrón y corregidos en el mismo paso —texto real que sólo aparece en estados concretos, y que habría fallado en cuanto se renderizara—:

| Elemento | Ratio antes | Corrección |
|---|---|---|
| Cita y aviso de media dentro de un mensaje propio (burbuja azul) | 4.21 | `text-white/85` → `text-white` · **5.20** |
| Hora y acuse dentro de un mensaje propio | 3.61 | `text-white/75` → `text-white` · 5.20 |
| Hora de un mensaje ajeno, separador «Ayer», fecha de publicación | 3.75 | `text-fg-subtle` → `text-fg-muted` · 7.03 |
| «Pendiente» en las filas de ajustes de `/perfil` | 3.75 | → `text-fg-muted` · 7.03 |
| Contadores de no leídos: chat, notificaciones, icono, pestañas (`10–12 px`) | 3.46 | `bg-accent` → `bg-accent-strong` · 4.59 |
| Placeholder de buscador, compositor, asistente y campos | 3.50 | `placeholder:text-fg-muted` · 6.22–7.03 |
| Insignias `brand` (`Badge`, `FormAlert` informativo) | 4.497 | `text-brand` → `text-brand-strong` · 6.22 |

### Cómo se corrigió, y por qué así

No se movió ningún token de la paleta. Se usaron las dos palancas que el gate pedía preferir:

1. **Token de texto más oscuro en esa superficie**: `text-fg-subtle` (`#7c8496`, 3.50 sobre canvas) → `text-fg-muted` (`#50596c`, 6.57). `fg-subtle` se queda en el sistema para lo que no es texto que alguien tenga que leer: chevrones, iconos decorativos, iniciales de avatar.
2. **Variante existente, en contexto**: `bg-accent` → `bg-accent-strong` en las superficies que **llevan texto**. El rosa `#ff2d95` sigue en la paleta y sigue usándose donde basta 3:1 (iconos, adornos); `accent-strong` es el mismo rosa un paso más profundo, que ya existía como su estado hover. El `hover` pasa a `brightness-95` para no perder la respuesta visual. La regla quedó escrita en `src/styles.css`, junto al token, para que no haya que redescubrirla.

El único cambio de «identidad» visible es que el rosa de los botones con texto es ahora un escalón más profundo. Sigue siendo el mismo rosa, y es la diferencia entre 3.46 y 4.59.

### Lo que queda, y por qué

**Una sola clase falla después del cierre**: el eslogan «Conecta a tu manera» bajo el wordmark (11 px, `text-fg-subtle`, 3.74 sobre la cabecera blanca), en 14 páginas.

No se tocó, por la regla de este gate: *«No modificar logos/brand marks sólo para cumplir contraste de texto.»* El eslogan es parte del lockup del logo y WCAG 1.4.3 exime el texto que forma parte de una marca. Está declarado aquí para que el owner decida en una línea: si lo quiere dentro de AA, el cambio es una clase (`text-fg-muted`) y el contraste sube a 7.03.

### Contraste no cubierto por el barrido

- El texto sobre la **foto del hero** (`/hero.jpg` con `bg-scrim`) se revisó a ojo: el titular en blanco y el acento sobre la foto oscura superan 4.5. Un medidor automático no puede resolver un fondo fotográfico, así que no se cuenta como medido.
- **Tonalidades latentes que hoy no se renderizan**: `Badge tone="accent"` (`text-accent` sobre `accent-soft` = 2.95, sin ningún uso en el código), `FormAlert` en `error`/`success`/`network` (4.10 / 3.39 / 3.42) —sólo alcanzables con un backend que devuelva esos fallos, y hoy el backend está fail-closed— y la pantalla de Esencias. No se cambiaron: no son parte de los dos defectos medidos y tocarlas excede este gate. Van declaradas para el gate que reactive esas superficies.

---

## 3 · B — Selector de foto deshabilitado

Copy aplicado, literal y sin variantes:

> Esta opción se habilitará cuando el servicio de fotos esté disponible.

Dónde está y cómo se asocia (`src/components/v2/PhotoPipeline.tsx`):

- Se renderiza **justo encima de la fila de botones**, en `text-fg-muted` (6.22:1 — pasa AA por sí mismo), sólo cuando el motivo es que la capacidad de foto no está certificada (`!canBegin || !canUpload`), y sólo mientras se muestra el control de elegir foto. Si el control está apagado por estar ocupado, no aparece: ahí el botón ya dice lo que pasa.
- El botón «Elegir foto» lleva `aria-describedby="photo-service-unavailable"`.
- El `<input type="file">` real —el que un lector de pantalla anuncia como control de archivo— lleva **el mismo** `aria-describedby`.

Verificado en el árbol de accesibilidad, no sólo en el DOM:

```
AX node → role: button · name: "Elegir foto" · disabled: true
          description: "Esta opción se habilitará cuando el servicio de fotos esté disponible."
```

Es decir: el lector de pantalla lee el nombre, el estado y el motivo. Cumple las cinco reglas —no promete fecha, no dice «muy pronto», no simula que se puede subir, no inventa backend y no cambia el flujo real: el control sigue apagado y sigue sin llamar a nada.

Regresión protegida con una prueba nueva (`src/test/presentation-flows.test.tsx`, 11/11): con la capacidad apagada, el aviso existe, el botón está deshabilitado y ambos controles lo referencian.

---

## 4 · C — `<title>` de OPIN y Esencias

`OPIN_ESENCIAS_TITLES = DEFER_UNTIL_FEATURE_REOPEN`

No se tocaron. Se mantiene `OPIN · Chactivo`, `Nueva OPIN · Chactivo`, `Detalle OPIN · Chactivo`, `Esencias · Chactivo` y `Esencia · Chactivo`, con las tres condiciones todavía ciertas: siguen `noindex, nofollow`, no hay navegación accionable hacia ellas —`/global` no tiene ni un `href="/opin"`, comprobado con `grep` binario-seguro sobre el HTML servido— y siguen `HIDE_UNTIL_READY`.

---

## 5 · Validación

| Prueba | Resultado |
|---|---|
| Contraste automatizado, 1440 × 900 | 30 rutas · sólo la marca del logo por debajo de AA |
| Contraste automatizado, 390 × 844 | 4 rutas + 2 hilos de chat · 0 fallos de producto |
| Hilos de chat (`/chat/salas/qa-r0`, `/chat/privados/qa-t0`) | 0 fallos a 1440 y 390 tras corregir el separador de fecha |
| Desktop | sin cambio de layout: `scrollWidth === clientWidth` en las 7 capturas nuevas |
| Mobile | ídem a 390; el aviso de foto ocupa 2 líneas (42 px) sin desbordar |
| Typecheck | `tsgo --noEmit` sin errores |
| Tests relevantes | `presentation-flows` 11/11 · `hidden-surfaces` 11/11 |
| Suite completa | **573/573** en 49 archivos |
| Build fail-closed | exit 0 · `sitemap.xml` con 0 URLs · `noindex, nofollow` servido por 4390 |
| Regresión de superficies ocultas | Las 8 rutas: 200, 0 `form`, 0 `input`, 0 `textarea`; con sesión QA, `/opin` dice «OPIN todavía no está abierto.» y ofrece «Ir a Salas» + «Volver al inicio»; `/soporte` ídem con «Leer las normas» |
| SEO | `✓ RELEASE OK · 10 indexables, 9 noindex, sitemap 9 URLs` — idéntico al baseline; configuración intacta |

Capturas de las superficies corregidas en `%TEMP%\qa-gate5\`: landing 1440/390, `/crear-cuenta` 390, `/global` 1440, `/ahora` 1440/390, hilo de chat 390 y `/incorporacion/foto` 1440/390.

---

## 6 · Archivos tocados

23 archivos, todos de presentación. Ninguno de contrato, ninguno de datos, ninguno de configuración.

`src/styles.css` · `src/routes/index.tsx` · `src/routes/_app/ahora.tsx` · `src/routes/_app/personas.tsx` · `src/routes/_app/perfil.tsx` · `src/components/v2/Assistant.tsx` · `src/components/v2/ChatParts.tsx` · `src/components/v2/ChatShell.tsx` · `src/components/v2/PreservedPage.tsx` · `src/components/v2/views.tsx` · `src/components/v2/LocalVisualQaBadge.tsx` · `src/components/v2/PhotoPipeline.tsx` · `src/components/v2/layout/AppShell.tsx` · `src/components/v2/layout/FormAlert.tsx` · `src/components/v2/notifications/NotificationOptIn.tsx` · `src/components/v2/ui/Badge.tsx` · `src/components/v2/ui/Button.tsx` · `src/components/v2/ui/FormControls.tsx` · `src/components/v2/ui/IconButton.tsx` · `src/components/v2/ui/Input.tsx` · `src/components/v2/ui/SegmentedTabs.tsx` · `src/components/v2/ui/Textarea.tsx` · `src/test/presentation-flows.test.tsx` (prueba nueva).

El cambio de mayor superficie es una sustitución de clase; el de mayor lógica son nueve líneas en `PhotoPipeline.tsx`.

---

## 7 · Registro

`BLK-FE-05 = CLOSED / CODE_MEASURED`, aplicado como **delta de estado** en `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4.md` (§0.11). `R1_3` **no se editó**: se conserva intacto y su verificador sigue pasando sobre él, porque un delta se aplica en una revisión nueva y no reescribiendo la aceptada.

```
CLOSED_ROWS                    2 → 3    (FE-01, NOT-01, FE-05)
IN_PROGRESS_ROWS               1 → 0
CLOSED_SWITCH_BLOCKERS         1 → 2
SWITCH_BLOCKERS_PENDING       29 → 28
WAITING_AGENT1                 4 → 3
IN_PROGRESS_NOW                1 → 0
TOTAL_REGISTRY_ROWS           36 → 36  (ninguna fila entra ni sale)
```

`V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4_VERIFY.py` → `RESULT = PASS`, con 35 comprobaciones y `DECLARED_EQUALS_COMPUTED = YES`.

De los 28 pendientes del switch, **23 son `OPEN` y 5 `BLOCKED_BY_DEPENDENCY`**, y de los 23 `OPEN` ninguno se cierra sin backend. `BLK-FE-05` era la única fila del switch que se movía sin él.

---

**Veredicto: `V2_PUBLIC_LAUNCH_FRONTEND_P0_ACCESSIBILITY_CLOSURE_READY`**

Localhost navegable: `http://localhost:4390` (build fail-closed) · `http://localhost:4391` (dev con LOCAL VISUAL QA). Sin deploy.
