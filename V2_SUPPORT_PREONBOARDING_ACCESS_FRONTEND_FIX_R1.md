# V2_SUPPORT_PREONBOARDING_ACCESS_FRONTEND_FIX_R1

**Rol:** AGENTE 1 CIAN — FRONTEND V2 / UX / ACCESSIBILITY / ROUTING
**Fecha:** 2026-10-29
**Modo:** FRONTEND ONLY. Cero SQL, cero mutación de backend, cero Production, cero deploy. **Ningún ticket activado.**
**Frontend canónico:** `v2-integration/approved`

---

## 0. Resultado en una tabla

| Campo | Valor |
|---|---|
| `PREONBOARDING_FAQ_ACCESS` | **YES** — `/faq` es pública y la salida está en los cinco estados bloqueantes |
| `PREONBOARDING_INFORMATIONAL_SUPPORT` | **YES** — sólo `/soporte` (índice informativo), sólo con sesión en `bootstrap` |
| `PROTECTED_APP_BYPASS` | **NO** — Ahora, Chat, Personas, perfil, tickets, moderación y ajustes siguen cerrados |
| `SUPPORT_TICKET_BACKEND_AVAILABLE` | **NO** |
| `SUPPORT_NEW_ROUTE` | `/soporte/nuevo` — existe, dice que el canal no está habilitado y **no se abre** en el bypass: `FAIL_CLOSED` |
| `SUPPORT_DETAIL_ROUTE` | `/soporte/$ticketId` — ídem: `FAIL_CLOSED` |
| `OI03_INVENTED` | **NO** — ni correo, ni formulario, ni buzón, ni canal legal sustituto |
| `BUILD` | **PASS** |
| `FULL_SUITE` | **676/676 · 56 archivos · 0 FAIL** · `tsgo --noEmit` limpio |

**Veredicto: `V2_SUPPORT_PREONBOARDING_ACCESS_FRONTEND_READY`**

---

## A. Auditoría: dónde estaba el defecto

| Superficie | Estado antes | Clasificación | Estado ahora |
|---|---|---|---|
| `EligibilityGate` | Único envoltorio de todo `_app`. Sólo dejaba pasar `eligible` (y `bootstrap` en `/incorporacion`) | **BLOQUEANTE para D-SUP-01** | Sin cambios de criterio, **con salida de ayuda** |
| `src/routes/_app.tsx` | `<EligibilityGate><AppShell /></EligibilityGate>` para todas las rutas de negocio | **BLOQUEANTE** | Decide entre bypass informativo o gate |
| `/faq` | Ruta pública de primer nivel, accesible sin sesión | **CORRECT** | **CORRECT** + enlace a la ayuda informacional |
| `/soporte` | Bajo `_app`: atrapado. Además, la persona en `bootstrap` **ni siquiera veía el panel del gate**: era redirigida a `/incorporacion` | **BROKEN** | **CORRECT** — abierto para `bootstrap`, honesto (`SupportUnavailable`) |
| `/soporte/nuevo` | Bajo `_app`, `SupportUnavailable` | **CORRECT (fail-closed)** | **CORRECT** — sigue cerrado para `bootstrap` |
| `/soporte/$ticketId` | Ídem | **CORRECT** | **CORRECT** |
| `/incorporacion` | Pantalla donde **de verdad** aterriza quien está atrapado (el gate redirige aquí). Sin ninguna salida de ayuda | **BROKEN** | **CORRECT** — `<HelpExit />` |
| `/incorporacion/foto` | Paso de la foto obligatoria, sin salida de ayuda | **BROKEN** | **CORRECT** — `<HelpExit />` |

**El hallazgo que cambió el diseño:** la medición con CDP (no la lectura del código) mostró que un `bootstrap` sobre `/ahora`, `/personas` o `/soporte/nuevo` **no se queda en el panel del gate**: el `useEffect` del gate lo redirige a `/incorporacion`. Añadir la salida sólo al gate habría dejado sin ayuda exactamente a la persona que el requisito quiere atender. Por eso la salida vive en los tres sitios: el gate y las dos pantallas de la incorporación.

---

## B. La salida de ayuda

Componente único `src/components/v2/HelpExit.tsx`:

```
¿Necesitas ayuda? Preguntas frecuentes   →  /faq
```

Se renderiza en:

| Estado bloqueante | Dónde | Cómo se llega |
|---|---|---|
| Edad y normas pendientes | `/incorporacion` (paso 2) y el panel del gate | directo o por redirección |
| Foto pendiente | `/incorporacion/foto` y el panel del gate (`Te falta la foto.`) | directo |
| Incorporación incompleta | `/incorporacion` | todo `bootstrap` acaba aquí |
| Sin sesión | panel del gate (`Necesitas una cuenta para entrar.`) | `/soporte`, `/ahora`, … |
| Servicio sin certificar | panel del gate (`Esto no está disponible por ahora.`) | cualquier lectura que falle |

Desde `/faq` hay camino de vuelta a la ayuda informacional: el bloque «Sigue leyendo» ahora abre con **«Ayuda y soporte — Qué está habilitado hoy y qué todavía no»** → `/soporte`. La etiqueta no promete un ticket, y la pantalla de destino tampoco.

**Ningún texto afirma que se puede enviar un ticket.** Un test falla si el panel del gate contiene «enviar ticket» o «enviar mensaje».

---

## C. `/soporte` sigue siendo honesta; las rutas de ticket siguen cerradas

- Las tres rutas siguen renderizando `SupportUnavailable` — sin formulario, sin campos, sin botón de envío. Medido: `form/textarea/input = 0` en las seis superficies de soporte capturadas.
- El bypass **no** es un prefijo `/soporte*`: es la igualdad exacta con el route id `/_app/soporte/`, comprobado contra el árbol real (`routeTree.gen`). `/soporte/nuevo` y `/soporte/ticket-1` resuelven a otros ids y quedan fuera.
- El contrato **no tiene ninguna operación de ticket**: `capabilities.json` no declara `support.*` ni `ticket.*`, y `ports.invoke('support.createTicket' | 'support.list' | 'support.reply')` devuelve `ok: false`. No hay nada que activar.
- `/soporte` para `bootstrap` se pinta con `InformationalSupportLayout`, **no con `AppShell`**: sin nav de Ahora/Chat/Personas/Perfil, sin menú de cuenta. La persona puede volver a su incorporación o a las preguntas frecuentes, y nada más.

---

## D. S-01 no se resuelve aquí

El bypass exige `status === 'bootstrap'`: **hay cuenta**, falta la incorporación. Sin sesión (`signed_out`, `anonymous_denied`), con error, o mientras carga, **no hay bypass**: se ve el panel del gate y, si procede, la redirección a `/entrar`.

- **No hay correo.** Ni inventado ni «provisional».
- **No hay formulario.** `/soporte` no tiene campos `input`/`textarea`.
- **No hay buzón.** La pantalla dice literalmente: «Esta pantalla sólo explica. El envío de mensajes de soporte todavía no está habilitado y **no hay un canal de contacto alternativo disponible aquí**.»

El canal para quien no puede iniciar sesión sigue siendo **S-01, pendiente del owner**. Lo único que se hizo fue no dejarle sin `/faq`.

---

## E. OI-03 no se suplanta

La ayuda informacional **no** sustituye al canal legal/privacidad:

- No aparece `soporte@chatactivo.cl` ni ningún otro correo (barrido de `src/` y test sobre el texto renderizado).
- No aparece «canal legal», «ejercer tus derechos» ni «responsable del tratamiento».
- Los documentos legales siguen en `/legal/*` con su estado «en preparación» intacto (Gate 7 sin tocar).

### Desvío declarado (bajo, reversible)

`V2_LEGAL_…_R1` había apuntado la salida secundaria de `SupportUnavailable` a **«Estado de las normas» → `/legal/normas`**. Esta puerta **no la revirtió**: donde antes se leía «Leer las normas» (prometía un texto) ahora se lee el estado real. El cambio de esta puerta es sólo **añadir** un enlace desde `/faq` y los dos marcos de ayuda.

---

## F. Accesibilidad y responsive

Medido con CDP sobre el dev server real, a **390×844** y **1280×800** (`evidence/support-preonboarding-r1/surfaces.json`, 20 capturas):

| Comprobación | Resultado |
|---|---|
| Un solo `<h1>` por pantalla | PASS en las 10 rutas × 2 viewports |
| Desbordamiento horizontal a 390 px | 0 px en las 20 mediciones |
| Overlay de Vite / errores de consola | ninguno en las 20 mediciones |
| Salida de ayuda alcanzable con teclado | PASS — `… → BUTTON:Consultar incorporación → A:Ir a mi foto → A:¿Necesitas ayuda? Preguntas frecuentes [foco visible]` |
| Foco visible (`:focus-visible` del token `brand`) | PASS en todos los enlaces de ayuda y del marco informativo |
| Marco informativo sin nav protegida | PASS en las dos orientaciones |
| Etiquetas del marco | `nav aria-label="Ayuda"`, `aria-label="Chactivo, inicio"`, enlace «Saltar al contenido» |

Los dos únicos `input` de `/incorporacion` (`stage=age_policy`) son las casillas de **edad (18+)** y **normas** del propio paso; no son un formulario de soporte y ninguna es un campo de contacto.

---

## G. Seguridad de rutas

| Escenario | Resultado |
|---|---|
| Navegación directa a `/soporte` con `bootstrap` | Abre la ayuda informacional (marco público) |
| Navegación directa a `/ahora`, `/personas`, `/chat`, `/perfil`, `/u/p1` con `bootstrap` | Gate → redirección a `/incorporacion`; nunca contenido |
| Navegación directa a `/soporte/nuevo` y `/soporte/t1` con `bootstrap` | Gate → redirección a `/incorporacion`; nunca `SupportUnavailable` ni ticket |
| Navegación SPA desde la ayuda informacional | El marco sólo ofrece `/`, `/incorporacion` y `/faq`. No existe ningún enlace al árbol protegido; si se fuerza la URL por SPA, el router vuelve a pasar por `_app` y el mismo predicado decide |
| Sesión `signed_out` sobre `/soporte` | Panel del gate + redirección a `/entrar` (S-01 intacto) |

El predicado es una función pura exportada, `allowsInformationalSupport(status, routeId)`, evaluada con los route id que produce el árbol real — no con literales escritos a mano en el test. Si alguien renombra o mueve `/soporte`, el test lo detecta antes de que se convierta en puerta.

---

## H. Tests y build

`src/test/support-preonboarding.test.tsx` — **18 tests**:

1. `/soporte` es la única ruta que el bypass abre (contra `routeTree` real).
2. `/soporte/nuevo` y `/soporte/$ticketId` quedan fuera.
3. Ahora, Personas, Chat (salas, privados, solicitudes), Perfil, `/u/:id`, Notificaciones, Ajustes, OPIN quedan fuera.
4. `signed_out` / `anonymous_denied` / `eligible` / `error` / `loading` / sin dato → sin bypass.
5. `bootstrap` en `/soporte` renderiza el marco informativo con su contenido (y sin nav protegida, sin formularios).
6. Puede volver a su incorporación y a las preguntas frecuentes.
7. Cinco estados bloqueantes muestran la salida a `/faq` con su título correcto.
8. Sin sesión, el gate explica y ofrece ayuda sin prometer ticket.
9. `/faq` no cuelga de `_app`: el gate no la bloquea.
10. `/incorporacion/foto` (render real) muestra la salida a `/faq`.
11. `/incorporacion` (paso de edad y normas) muestra `<HelpExit />`.
12. El contrato no declara ninguna operación de ticket.
13. `support.createTicket` / `support.list` / `support.reply` fallan cerrado.
14. La pantalla de ayuda no inventa correo ni buzón, y declara el hueco.
15. Ni el gate ni las superficies de soporte nombran un buzón.
16. El árbol no gana una ruta `soporte.tsx` suelta.

(Los cinco estados bloqueantes del punto 7 cuentan como cinco casos; el total es 18.)

Suite completa: **56 archivos / 676 tests / 0 FAIL**. `tsgo --noEmit`: limpio. `vite build`: **PASS**.

### Observación de proceso (honesta)

En la primera pasada completa de esta puerta, `essences.test.tsx:72` falló una vez: tras el primer «Publicar» el botón pasa a «Publicando…» mientras la mutación está en vuelo, y bajo la carga de la suite completa el segundo `getByRole` puede ejecutarse antes de que vuelva la etiqueta. **No se reproduce en aislamiento (9/9) ni en dos pasadas completas posteriores (676/676).** Es una carrera del propio test, ajena a esta puerta; se registra aquí en lugar de silenciarse.

---

## I. Demo (localhost real, sin deploy)

Dev server real: **http://127.0.0.1:4390**.

| URL | Qué se ve | Lectura |
|---|---|---|
| `/incorporacion` | Gate: «Necesitas una cuenta para entrar.» + «¿Necesitas ayuda? Preguntas frecuentes» | `HELP_INFORMATIONAL_ACCESS = YES` (sin sesión) |
| `/soporte` | El mismo gate: **sin sesión no hay soporte anónimo** | S-01 sin resolver |
| `/soporte/nuevo` | El mismo gate | `TICKET_CREATION = NO` |
| `/faq` | Preguntas frecuentes reales + «Ayuda y soporte» en «Sigue leyendo» | camino de vuelta |
| `/__review?embed=1&path=/soporte&stage=photo` | Sesión `bootstrap` sobre el router y los layouts reales → marco informativo con `SupportUnavailable` | `HELP_INFORMATIONAL_ACCESS = YES` |
| `/__review?embed=1&path=/incorporacion&stage=photo` | Incorporación + «¿Necesitas ayuda?» | idem |
| `/__review?embed=1&path=/incorporacion&stage=age_policy` | Paso de edad y normas + «¿Necesitas ayuda?» | idem |
| `/__review?embed=1&path=/ahora&stage=photo` | Redirige a `/incorporacion`; nunca «Ahora» | `PROTECTED_APP_ACCESS = NO` |
| `/__review?embed=1&path=/personas&stage=photo` | Ídem | `PROTECTED_APP_ACCESS = NO` |
| `/__review?embed=1&path=/soporte/nuevo&stage=photo` | Ídem: la ruta de ticket no se abre | `TICKET_CREATION = NO` |

Resumen de la medición: **10 rutas × 2 viewports**, `h1 = 1`, `form/textarea/input = 0` en todo lo que es soporte, `nav protegida = NO` en todas, `overflow = 0 px`, sin overlay ni errores de consola. Capturas: `evidence/support-preonboarding-r1/m390-*.png` y `d1280-*.png`.

El arnés `/__review` es **evidencia visual**: monta fixtures, no una sesión real. La puerta de elegibilidad y el contrato no cambian por su uso.

---

## J. Archivos tocados

| Archivo | Cambio |
|---|---|
| `src/routes/_app.tsx` | Decide bypass informativo vs. gate; exporta `allowsInformationalSupport` |
| `src/components/v2/layout/InformationalSupportLayout.tsx` | **nuevo** — marco público sin nav protegida |
| `src/components/v2/HelpExit.tsx` | **nuevo** — salida única a `/faq` |
| `src/components/v2/EligibilityGate.tsx` | Renderiza `<HelpExit />` en el panel |
| `src/routes/incorporacion/index.tsx` | `<HelpExit />` tras «Ir a mi foto» |
| `src/routes/incorporacion/foto.tsx` | `<HelpExit />` tras «Volver» |
| `src/v2/preserved-content.ts` | `/faq` → «Ayuda y soporte» → `/soporte` |
| `src/test/support-preonboarding.test.tsx` | **nuevo** — 18 tests |
| `evidence/support-preonboarding-r1/` | **nuevo** — script + `surfaces.json` + 20 capturas |

**No se tocó** el contrato `2.0.0-design.2`, ni `capabilities.json`, ni ningún adapter de backend, ni el manifiesto público de rutas (SEO).

---

## K. Lo que no se hizo

- **No se activaron tickets.** No existe backend ni operación; las rutas siguen fail-closed y lo dicen.
- **No se resolvió S-01.** Ni correo, ni formulario, ni buzón para quien no puede iniciar sesión.
- **No se inventó el canal legal (OI-03)** ni se sustituyó por esta pantalla.
- **No se amplió el bypass** a Chat, Personas, Ahora, perfil privado, moderación ni ajustes.
- **No hubo SQL, ni Production, ni deploy.**

### Decisión que sigue esperando al owner

Si S-01 se decide como canal **sin cuenta**, esta puerta no lo cubre: hoy `/soporte` sin sesión redirige a `/entrar`, y la nota de `/faq` lo refleja («Ayuda y soporte» → gate). Cuando exista canal anónimo, el cambio es una ruta pública más y una línea de copy; el resto del diseño (marco sin nav, sin formularios inventados) sigue sirviendo.

---

**STOP.** Sin SQL. Sin Production. Sin deploy. Sin activar tickets.
