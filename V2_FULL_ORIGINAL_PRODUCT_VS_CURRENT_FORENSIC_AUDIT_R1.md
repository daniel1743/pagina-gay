# `V2_FULL_ORIGINAL_PRODUCT_VS_CURRENT_FORENSIC_AUDIT_R1`

| Campo | Valor |
|---|---|
| `GATE_ID` | `V2_FULL_ORIGINAL_PRODUCT_VS_CURRENT_FORENSIC_AUDIT_R1` |
| `MODE` | `READ_ONLY_FORENSIC_AUDIT / NO_IMPLEMENTATION / NO_DEPLOY / NO_BACKEND_MUTATION` |
| `DATE` | 2026-10-28 |
| `BRANCH` | `integrar-cambios` |
| `HEAD` | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` |
| `CANONICAL_FRONTEND` | `v2-integration/approved` |
| `VERDICT` | **`V2_FULL_ORIGINAL_PRODUCT_VS_CURRENT_DIFF_MAPPED`** |
| `BASELINE_2_METHOD` | **Snapshot sellado, NO git** (ver §A.2 y §A.4) |

> **Reglas respetadas:** no se modificó, restauró, eliminó ni ocultó código. No se hizo commit ni deploy. No hubo mutación de backend. El único artefacto creado es este informe.

---

# 0 · RESUMEN EJECUTIVO

1. **Los tres baselines son comparables.** El original Magic existe y está íntegro (SHA-256 verificado). El estado *pre-hide* de `approved/` **no existe en Git** — nunca estuvo versionado — pero **sí se puede reconstruir byte a byte** desde el snapshot de recuperación sellado hoy a las `14:55:31Z`, que precede a los cambios de `HIDE_UNTIL_READY` en ~3 h 25 min.
2. **La navegación original NO era** `Ahora / OPIN / Esencias / Chat / Personas / Perfil`. Era **5 ítems: `Ahora / OPIN / Chat / Personas / Perfil`**. «Esencias» nunca fue un ítem de nav en Magic: era una *idea dentro de OPIN* expuesta como chip «Intenciones» en la portada. La nav de 6 ítems con Esencias **se creó en V2 y luego se retiró**.
3. **Nada se borró del disco.** El diff pre-hide → actual muestra **0 archivos eliminados**. Lo que hay son **reemplazos de cuerpo** (las rutas de OPIN/Esencias/Soporte pasaron de página real a `HiddenSurface`) y **adiciones** (páginas SEO preservadas, `HiddenSurface`, `PreservedPage`, `legacy-routes`).
4. **El retiro es dirigido y estacionado, no una decisión de producto.** `OPIN`, `Esencias`, `Soporte` y el panel de presencia están bajo `HIDE_UNTIL_READY` / `HIDE_UNTIL_CERTIFIED` por la compuerta `V2_PUBLIC_LAUNCH_FRONTEND_P0_IMPLEMENTATION_PHASE1_R1` (tareas `T-A-01` y `T-A-12`), que dice literalmente: *«OPIN se retira de las cinco mientras no esté certificado; si se certifica antes del switch, vuelve con su entrada»*.
5. **0 de 102 capacidades están disponibles.** Todo el producto corre sobre `createUnavailablePorts()`; por diseño, casi toda pantalla muestra «Esto todavía no está listo» en producción. El estado actual es una **cáscara fiel**, no un producto operable.
6. **Hay pérdidas reales sin decisión escrita** (§Q): consentimiento de cookies, prompt de instalación PWA, bloque «Novedades» de `/ahora`, índices `/legal` y `/ajustes`, pestaña «Relaciones», edad e intereses en el perfil. Son las más importantes porque **no tienen documento que las explique**.

---

# A · BASELINES

## A.1 · BASELINE 1 — PROTOTIPO ORIGINAL (Magic)

| Campo | Valor |
|---|---|
| `ORIGINAL_MAGIC_SOURCE` | `v2-integration/reference/magic-approved.zip` (original solicitado: `be1118dd-77c1-4bbd-8240-4543aa5a6bc2.zip`; encontrado en `C:\Users\Lenovo\Downloads\nueva interfaz de chactivo.zip`) |
| `ORIGINAL_MAGIC_SHA256` | `a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730` (fijado en `reference/prototype-manifest.json`) |
| `ORIGINAL_MAGIC_DATE` | **2026-10-20** (fecha interna de las 159 entradas del zip) |
| `ORIGINAL_MAGIC_FILE_COUNT` | **133 archivos** (159 entradas con directorios); **112 bajo `src/`** |
| `ORIGINAL_MAGIC_ROUTE_COUNT` | **23 patrones** de ruta (`src/App.tsx:50-81`) |
| `ORIGINAL_MAGIC_NAV_COUNT` | **5 ítems** (`src/components/layout/navItems.ts:10-15`) |
| `ORIGINAL_MAGIC_FEATURE_COUNT` | **12 superficies de página** + 45 componentes + 8 hooks/stores + 13 fixtures (`src/data/`) |
| Naturaleza | «Visual reference only; providers/fixtures are not runtime authority» (`prototype-manifest.json:7`) |

Tecnología: `react-router-dom` (`App.tsx:2`), prototipo de un solo árbol, datos simulados en `src/data/*`. Nombre de paquete: `magic-patterns-vite-template@0.0.1`.

**Rutas originales (23):**
`/` · `/entrar` · `/crear-cuenta` · `/recuperar` · `/restablecer` · `/legal` · `/legal/:slug` · `/cuenta-eliminada` · `/sistema` (dev-only) · `/admin` · `/ahora` · `/opin` · `/opin/:opinId` · `/chat` · `/chat/:section` · `/chat/:section/:threadId` · `/personas` · `/u/:personId` · `/perfil` · `/notificaciones` · `/ajustes` · `/ajustes/:section` · `*`

**Nav original (5):** `Ahora` · `OPIN` · `Chat` · `Personas` · `Perfil`.

## A.2 · BASELINE 2 — APPROVED PRE-HIDE (`PRE_HIDE_APPROVED_COMMIT`)

### A.2.1 · Hecho probatorio: **NO EXISTE UN COMMIT GIT**

| Prueba | Comando | Resultado |
|---|---|---|
| `approved/` está ignorado | `.gitignore` en `v2-integration/` | `approved/*` y `!approved/.gitkeep` |
| Nunca se versionó contenido | `git log --all --name-only \| grep '^v2-integration/approved'` | **solo** `v2-integration/approved/.gitkeep` |
| Ningún commit tocó el árbol | `git log --all --pretty -- v2-integration/approved` | **0 commits** |
| No hay repo propio | `ls v2-integration/approved/.git` | **no existe** |
| Los checkpoints Cline no lo capturaron | `git ls-tree 1696f4c9 -- v2-integration/approved` | solo `.gitkeep` |

> Conclusión literal del gate: **`PRE_HIDE_APPROVED_COMMIT` = NO EXISTE.** No es un SHA desconocido; es que **no hay ninguno**. El frontend canónico jamás estuvo en Git (coincide con la memoria `chactivo-approved-no-esta-en-git`).

### A.2.2 · Baseline 2 equivalente: SNAPSHOT SELLADO

| Campo | Valor |
|---|---|
| `PRE_HIDE_BASELINE` | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\CHACTIVO_RECOVERY_SNAPSHOT_2026-10-28` |
| `PRE_HIDE_BASELINE_METHOD` | Copia física verificada por hash, **no** Git |
| `PRE_HIDE_SEALED_UTC` | `2026-10-28T14:55:31Z` (= 11:55 −03) |
| `PRE_HIDE_HEAD` | `f2d9d7d1` (mismo HEAD que hoy; el árbol era *dirty*) |
| `PRE_HIDE_MANIFEST_SHA256` | `9A7A4F75AE9A8D4E1B698A17E3EB457DDD0172601F3DBAEDB08395684D3F398B` (manifiesto origen **y** snapshot idénticos) |
| Archivos verificados | `3044 / 3044` con hash coincidente, `0` discrepancias (`V2_RECOVERY_SNAPSHOT_EXECUTION_R1.md`) |
| `approved/src` en el snapshot | **240 archivos** |

**Por qué es válido como «pre-hide»:** los reemplazos `HIDE_UNTIL_READY` en el árbol actual tienen mtime `2026-10-28 15:20–16:34 −03` (= `18:20–19:34Z`). El snapshot se selló a las `14:55:31Z`, **3 h 25 min antes**. El snapshot contiene, por tanto, el último estado de `approved` **anterior** a `HIDE_UNTIL_READY`, al retiro de OPIN, al retiro de Esencias, al retiro de presencia y al trabajo de superficies ocultas.

**Evidencia de contenido (pre-hide vs actual):**
- `appshell` pre-hide declara `NavId = 'ahora' | 'opin' | 'esencias' | 'chat' | 'personas' | 'perfil'` y una rejilla `grid-cols-6`.
- `routes/_app/opin/index.tsx` pre-hide = **feed completo de 174 líneas** (filtros, `EssencesStrip`, tarjetas, «Escribir en privado»); actual = `HiddenSurface` de 20 líneas.
- `routes/_app/esencias/index.tsx` pre-hide = **página real** (composer + feed); actual = `HiddenSurface`.
- `routes/_app/soporte/index.tsx` pre-hide = `SupportHome` real; actual = `HiddenSurface`.

### A.2.3 · Evidencia visual del estado pre-hide (capturas del 2026-10-26)

| Archivo | Qué prueba |
|---|---|
| `review-ahora.png` | Nav de **6 ítems**; Ahora con «Disponibles ahora», «Esencias», «OPIN para ti» |
| `review-opin.png` | Feed OPIN completo con 12 filtros, reacciones, comentarios, CTA privado |
| `review-esencias.png` | Feed Esencias + composer + pestañas Todas/Esencias/Temas |
| `review-personas.png` | Filtros Todos/En línea/Interés mutuo/Favoritos/Siguiendo + presencia |
| `review-perfil.png` | Pestañas Fotos/Comentarios/Mis OPIN/Reacciones; álbum; ajustes |
| `v2-landing.png` | **5 chips**: Chat, OPIN, Personas, Salas en vivo, **Esencias** + Asistente |

> Nota: en Magic el 5.º chip se llama **«Intenciones»** (`CapabilityList.tsx:33-37`); en pre-hide se había renombrado a **«Esencias»**. Es una capa intermedia real, no un error de lectura.

## A.3 · BASELINE 3 — CURRENT

| Campo | Valor |
|---|---|
| `CURRENT_HEAD` | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` |
| `CURRENT_BRANCH` | `integrar-cambios` |
| `CURRENT_FRONTEND` | `v2-integration/approved` (árbol de trabajo) |
| Archivos `src/` | **267** |
| Rutas (archivos) | **50** (`src/routes/**`) → 51 patrones en `routeTree.gen.ts` |
| Rutas públicas declaradas | 15 (10 indexables, 5 noindex) |
| Nav actual | **4 ítems**: Ahora · Chat · Personas · Perfil |
| Capacidades certificadas | **0 / 102** (`capabilities.json` rev `r7-design2-20261022.1`) |

## A.4 · DIFF PRE-HIDE → CURRENT (conjunto exacto)

`diff -rq` sobre `approved/src` (240 → 267 archivos):

- **Eliminados: 0.** *(Verificado: `diff -rq | grep "Only in '<snapshot>'"` no devuelve nada.)*
- **Modificados: 51 archivos** (producto + tests + tokens).
- **Añadidos: 17** — `HiddenSurface.tsx`, `PreservedPage.tsx`; rutas SEO `ar/`, `br/`, `es/`, `mx/`, `global.tsx`, `santiago.tsx`, `mas-30.tsx`, `chat-gay-chile.tsx`, `faq.tsx`, `normas-comunidad.tsx`; `v2/legacy-routes.{json,ts}`, `v2/preserved-content.ts`, `v2/public-routes.json`; 3 tests nuevos.

**Producto — archivos cuyo cuerpo cambió de forma sustantiva:**

| Archivo | Pre-hide | Actual | Delta |
|---|---:|---:|---|
| `routes/_app/opin/index.tsx` | 174 líneas (feed) | 20 (`HiddenSurface`) | **feed retirado** |
| `routes/_app/esencias/index.tsx` | 22 (página) | 20 (`HiddenSurface`) | **página retirada** |
| `routes/_app/soporte/index.tsx` | 8 (`SupportHome`) | 20 (`HiddenSurface`) | **página retirada** |
| `routes/_app/ahora.tsx` | 317 | 235 | **−82 líneas** (Esencias + OPIN + presencia gateada) |
| `components/v2/layout/AppShell.tsx` | 184 (nav 6) | 182 (nav 4) | **−2 ítems** |
| `routes/index.tsx` | 107 | 126 | landing reescrita (chips 5→3) |
| `routes/_app/perfil.tsx` | 191 | 191 | **solo token de contraste** |
| `routes/_app/personas.tsx` | 267 | 267 | **solo token de contraste** |

> `perfil` y `personas` **no perdieron funcionalidad** en el paso pre-hide→actual: el único cambio es `fg-subtle` → `fg-muted` (cierre de accesibilidad P0).

---

# B · INVENTARIO TOTAL DE FEATURES

Leyenda `CHANGE_CLASS`: `U`=UNCHANGED · `VC`=VISUALLY_CHANGED · `CC`=COPY_CHANGED · `MV`=MOVED · `RN`=RENAMED · `TH`=TEMPORARILY_HIDDEN · `UL`=ROUTE_EXISTS_BUT_UNLINKED · `DIS`=DISABLED · `BG`=BACKEND_GATED · `PH`=PLACEHOLDER · `RC`=REMOVED_FROM_CURRENT_CODE · `LA`=LOST_FROM_APPROVED · `NEW`=NEW_AFTER_ORIGINAL

`RECOVERABILITY`: `EASY` (reactivar código existente) · `MEDIUM` (código en snapshot + backend acotado) · `HARD` (sin contrato) · `N/A`.

| ID | Feature | Magic | Pre-hide | Current | Ruta actual | Componente | Backend req. | Backend disp. | Clase | Recup. |
|---|---|---|---|---|---|---|---|---|---|---|
| F01 | Landing hero | ✅ | ✅ | ✅ | `/` | `routes/index.tsx` | — | — | VC | N/A |
| F02 | Landing chips de capacidades | 5 | 5 | **3** | `/` | `index.tsx:17-21` | — | — | CC+RC | EASY |
| F03 | Asistente / AIAdvisor | ✅ | ✅ | ✅ fail-closed | `/` | `Assistant.tsx` | proveedor | ❌ | BG | MEDIUM |
| F04 | AuthGateModal por capacidad | ✅ | ✅ | ❌ | — | — | — | — | RC | EASY |
| F05 | Footer legal + cookies | ✅ | ✅ | parcial (sin cookies) | — | `PreservedPage` | — | — | RC | MEDIUM |
| F06 | Registro 2 pasos (DOB, comuna, intereses, bio) | ✅ | ❌ | ❌ | `/crear-cuenta` | `AuthForms.tsx` | auth.signUp | ❌ | LA | HARD |
| F07 | Login (recordarme, suspendido) | ✅ | parcial | parcial | `/entrar` | `AuthForms.tsx` | auth.* | ❌ | VC | MEDIUM |
| F08 | Recuperar contraseña | ✅ | parcial | parcial | `/recuperar` | `AuthForms.tsx` | auth.* | ❌ | VC | MEDIUM |
| F09 | Restablecer (+estado expirado) | ✅ | parcial | parcial | `/restablecer` | `AuthForms.tsx` | auth.* | ❌ | VC | MEDIUM |
| F10 | Onboarding 4 pasos | ❌ | ✅ | ✅ (normas bloqueada) | `/incorporacion` | `routes/incorporacion/*` | onboarding.* | ❌ | NEW+BG | — |
| F11 | Documentos legales | 5 con borrador | 4 vacíos | 4 vacíos | `/legal/$slug` | `$slug.tsx:42` | contenido | ❌ | PH | — |
| F12 | Consentimiento de cookies | ✅ | ❌ | ❌ | — | — | — | — | **LA** | MEDIUM |
| F13 | Ahora · Continuar donde ibas | ✅ | ✅ | ✅ | `/ahora` | `ahora.tsx:85` | requests/privateChat | ❌ | BG | MEDIUM |
| F14 | Ahora · Disponibles ahora | ✅ | ✅ | **condicional** | `/ahora` | `ahora.tsx:196` | presence.join | ❌ | **TH** | EASY |
| F15 | Ahora · Franja Esencias | ❌ | ✅ | **❌** | — | — | essences | ❌ | **TH+RC** | MEDIUM |
| F16 | Ahora · OPIN para ti | ✅ | ✅ | **❌** | — | — | ahora.getSummary | ❌ | **TH+RC** | MEDIUM |
| F17 | Ahora · Salas con conversación | ✅ | ✅ | ✅ | `/ahora` | `ahora.tsx:161` | ahora.getSummary | ❌ | BG | MEDIUM |
| F18 | Ahora · Novedades | ✅ | ❌ | ❌ | — | — | — | — | **LA** | MEDIUM |
| F19 | OPIN · feed | ✅ | ✅ | **HiddenSurface** | `/opin` | `HiddenSurface` | opin.list | ⚠️ acotado | **TH+UL** | MEDIUM |
| F20 | OPIN · detalle + comentarios | ✅ | ✅ | **HiddenSurface** | `/opin/$opinId` | `HiddenSurface` | opin.get/listComments | ⚠️ | **TH+UL** | MEDIUM |
| F21 | OPIN · crear | ✅ | ✅ | **HiddenSurface** | `/opin/new` | `HiddenSurface` | opin.create | ⚠️ | **TH+UL** | MEDIUM |
| F22 | OPIN · reacciones/me gusta/favorito | ✅ | ✅ | ❌ ruta | — | `OpinActions.tsx` | opin.setLike/Reaction | ⚠️ | **TH** | MEDIUM |
| F23 | Esencias · feed + composer | ❌ | ✅ | **HiddenSurface** | `/esencias` | `Essences.tsx` (existe) | *fuera de contrato* | ❌ | **TH+UL+RC** | HARD |
| F24 | Chat · lista de salas | ✅ | ✅ | BG (sin iconos) | `/chat/salas` | `ChatShell.tsx` | rooms.list | ❌ | BG+VC | MEDIUM |
| F25 | Chat · hilo de sala | ✅ | ✅ | BG | `/chat/salas/$threadId` | `ChatParts.tsx` | rooms.* | ❌ | BG | MEDIUM |
| F26 | Chat · privados (lista) | ✅ | ✅ | BG | `/chat/privados` | `ChatShell.tsx` | privateChat.list | ❌ | BG | MEDIUM |
| F27 | Chat · hilo privado | ✅ | ✅ | BG | `/chat/privados/$threadId` | `ChatParts.tsx` | privateChat.* | ❌ | BG | MEDIUM |
| F28 | Chat · solicitudes | ✅ | ✅ | BG (sin mensaje/reenviar) | `/chat/solicitudes` | `ChatShell.tsx` | requests.* | ❌ | BG+VC | MEDIUM |
| F29 | Chat · media | ✅ | ❌ | ❌ disabled | — | `ChatParts.tsx:433` | *no hay op* | ❌ | **RC** | HARD |
| F30 | Chat · reacciones | ✅ | ❌ | ❌ | — | — | *no hay op* | ❌ | **RC** | HARD |
| F31 | Chat · presencia | ✅ | parcial | ❌ | — | — | presence.* | ❌ | **RC** | MEDIUM |
| F32 | Chat · typing | ✅ | ❌ | ❌ | — | — | NOT_NEEDED_V2 | ❌ | **LA** | — |
| F33 | Chat · participantes | ✅ | ✅ | PH | drawer | `ParticipantsDrawer.tsx` | *no hay op* | ❌ | PH | HARD |
| F34 | Chat · modal solicitar privado | ✅ | ❌ | ❌ (botón en perfil) | — | `RequestActions.tsx` | requests.send | ❌ | **MV** | MEDIUM |
| F35 | Chat · recibos de lectura | ✅ | ✅ | parcial | — | `MessageReceipts.tsx` | privateChat.markRead | ❌ | BG | MEDIUM |
| F36 | Chat · emoji picker | ❌ | ✅ | ✅ | — | `EmojiPicker.tsx` | — | — | NEW | — |
| F37 | Chat · swipe / agrupar / separadores | ❌ | ✅ | ✅ | — | `chat-swipe.ts`, `chat-grouping.ts` | — | — | NEW | — |
| F38 | Personas · cards + búsqueda | ✅ | ✅ | BG (sin edad) | `/personas` | `personas.tsx` | people.list | ❌ | BG+VC | MEDIUM |
| F39 | Personas · filtros (En línea/Interés/Favoritos/Siguiendo) | ✅ | ✅ | 2 + 3 disabled | `/personas` | `personas.tsx:247` | *no hay op* | ❌ | DIS | HARD |
| F40 | Personas · match modal | ✅ | ❌ | ❌ | — | — | *no hay op* | ❌ | **RC** | HARD |
| F41 | Perfil público | ✅ | ✅ | BG (sin OPIN/comments/carousel) | `/u/$personId` | `u/$personId.tsx` | profile.get | ❌ | BG+VC | MEDIUM |
| F42 | Perfil propio + álbum | ✅ | ✅ | parcial | `/perfil` | `perfil.tsx`, `AlbumPanel.tsx` | profile/album | ❌ | BG+DIS | MEDIUM |
| F43 | Perfil · edad/intereses/comuna | ✅ | ❌ | ❌ | — | `models.ts` | *no hay campo* | ❌ | **LA** | HARD |
| F44 | Perfil · seguridad/sesiones | ✅ | ❌ | fila inerte | — | `perfil.tsx:131` | deviceSessions | ❌ | **LA** | HARD |
| F45 | Perfil · eliminar cuenta | ✅ | ❌ | fila «Pendiente» | — | `perfil.tsx:132` | accountDeletion | ❌ | **LA+PH** | HARD |
| F46 | Perfil · comentarios recibidos | ✅ | ❌ tab disabled | tab disabled | — | `perfil.tsx:23` | *no hay op* | ❌ | DIS | HARD |
| F47 | Perfil · reveal / blur | ❌ | ✅ | ✅ BG | `/perfil`, `/u` | `PhotoPresentation.tsx` | photo.requestReveal | ❌ | NEW+BG | — |
| F48 | Ajustes · privacidad | ✅ | ✅ | BG (3 switches) | `/ajustes/privacidad` | `$section.tsx` | preferences.* | ❌ | BG+VC | MEDIUM |
| F49 | Ajustes · notificaciones | ✅ | ✅ | BG (6→readonly) | `/ajustes/notificaciones` | `NotificationOptIn.tsx` | push.* | ❌ | BG+VC | MEDIUM |
| F50 | Ajustes · apariencia | ❌ | ✅ | ✅ | `/ajustes/apariencia` | `$section.tsx` | — | — | NEW | — |
| F51 | Centro de notificaciones | ✅ | ✅ | BG | `/notificaciones` | `notificaciones.tsx` | notifications.list | ❌ | BG | MEDIUM |
| F52 | Campana de notificaciones | ✅ | ✅ | ✅ | shell | `NotificationOptIn.tsx` | — | — | U | — |
| F53 | Soporte | ❌ | ✅ (real) | **HiddenSurface** | `/soporte` | `Support.tsx` (existe) | *fuera de contrato* | ❌ | **TH+UL** | HARD |
| F54 | Panel admin | ✅ | ❌ | ❌ | — | — | adminPrototype | ❌ | **LA** | HARD |
| F55 | Galería `/sistema` | ✅ dev | ❌ | ❌ | — | — | — | — | **LA** | EASY |
| F56 | Prompt instalación PWA | ✅ | ❌ | ❌ | — | — | — | — | **LA** | EASY |
| F57 | Páginas SEO preservadas (`/global`,`/santiago`,`/mas-30`,`/ar`,`/br`,`/es`,`/mx`) | ❌ | ❌ | ✅ | varias | `PreservedPage` | — | — | NEW | — |
| F58 | `/faq`, `/normas-comunidad` preservadas | ❌ (in-app) | ❌ | ✅ | `/faq`, `/normas-comunidad` | `PreservedPage` | — | — | NEW | — |
| F59 | Redirecciones V1→V2 + 410 | ❌ | ❌ | ✅ | — | `legacy-routes.ts` | — | — | NEW | — |
| F60 | Chat · aviso de moderación | ✅ | ❌ | ❌ | — | `chat-notices.ts` | *no hay campo* | ❌ | **RC** | HARD |

**Notas de lectura:**
- `⚠️ acotado` en OPIN = las 14 operaciones existen en el contrato como `AVAILABLE_AFTER_BOUNDED_FIX`, no como `NOT_IMPLEMENTED_YET`.
- `Esencias` **no tiene grupo en `capabilities.json`**: está fuera del contrato canónico (confirmado por `delivery/CODEX_POST_SIG_PRODUCT_DELTAS.md`: «Permanece fuera del contrato canónico actual»).

---

# C · NAVEGACIÓN

## C.1 · Confirmación explícita del gate

> El gate pidió **no asumir** que la nav original era `Ahora / OPIN / Esencias / Chat / Personas / Perfil`.

**Resultado: NO lo era.** La nav original tenía **5 ítems y ninguno se llamaba Esencias**:

```ts
// magic/src/components/layout/navItems.ts:10-15
export const NAV_ITEMS: NavItem[] = [
  { id: 'ahora',    label: 'Ahora',    to: '/ahora' },
  { id: 'opin',     label: 'OPIN',     to: '/opin' },
  { id: 'chat',     label: 'Chat',     to: '/chat' },
  { id: 'personas', label: 'Personas', to: '/personas' },
  { id: 'perfil',   label: 'Perfil',   to: '/perfil' },
];
```

«Esencias» era un **concepto dentro de OPIN**; en la portada de Magic aparecía como chip **«Intenciones»** (`CapabilityList.tsx:33-37`, con el comentario *«"Intenciones" explica un concepto dentro de OPIN — no es un producto separado»*).

## C.2 · Tabla comparativa

| Item | Original Magic | Pre-hide | Actual | Qué ocurrió |
|---|---|---|---|---|
| **Ahora** | ✅ ítem 1 | ✅ ítem 1 | ✅ ítem 1 | Sin cambio |
| **OPIN** | ✅ ítem 2 | ✅ ítem 2 | ❌ **fuera de nav** | Retirado por `T-A-01`; ruta viva pero oculta |
| **Esencias** | ❌ **no existía** | ✅ ítem 3 *(añadido en V2)* | ❌ fuera de nav | Se **añadió** en V2 y luego se retiró por `T-A-01` |
| **Chat** | ✅ ítem 3 | ✅ ítem 4 | ✅ ítem 2 | Conservado |
| **Personas** | ✅ ítem 4 | ✅ ítem 5 | ✅ ítem 3 | Conservado |
| **Perfil** | ✅ ítem 5 | ✅ ítem 6 | ✅ ítem 4 | Conservado |
| **Notificaciones** | ❌ (solo campana) | ❌ (solo campana) | ❌ (solo campana) | Igual en los tres |
| **Soporte** | ❌ | ❌ (menú de cuenta) | ❌ (menú de cuenta) | Igual; la ruta pasó a `HiddenSurface` |
| Rejilla móvil | 5 | **6** (`grid-cols-6`) | **4** (`grid-cols-4`) | `T-A-01` |

**Conteo de ítems:** Magic **5** → pre-hide **6** → actual **4**.

---

# D · AHORA

Reconstrucción módulo a módulo de `/ahora`.

| Módulo | ORIGINAL Magic | PRE-HIDE | CURRENT | Visible ahora | Accionable ahora | Oculto por condición | Retirado | Dependencia backend | Gate del cambio |
|---|---|---|---|---|---|---|---|---|---|
| Saludo «Hola, {nombre}» | ✅ | ✅ | ✅ | Sí (si `profile.getOwn`) | — | — | No | `profile.getOwn` | — |
| **Continuar donde ibas** | ✅ | ✅ | ✅ | Sí | No (fail-closed) | — | No | `requests.list`, `privateChat.list` | — |
| CTA «Crear OPIN» (estado al día) | ✅ `Ahora.tsx:66` | ✅ | ❌ | — | — | — | **Sí** | — | `T-A-01` (OPIN retirado) |
| **Disponibles ahora** | ✅ | ✅ | ⚠️ condicional | Solo si `presence.join` cert. | No | **`presence.join` no certificado** | No | `ahora.getSummary`, `presence.*` | `PRESENCE_PANEL_P0` |
| **Esencias (franja)** | ❌ | ✅ | ❌ | — | — | — | **Sí** (−40 líneas) | `essences` | `T-A-01` |
| **OPIN para ti** | ✅ | ✅ | ❌ | — | — | — | **Sí** (−37 líneas) | `ahora.getSummary` | `T-A-01` |
| **Salas con conversación** | ✅ | ✅ | ✅ | Sí | No | — | No | `ahora.getSummary` | — |
| **Novedades** | ✅ `Ahora.tsx:183` | ❌ | ❌ | — | — | — | **Sí (en la reescritura V2)** | `notifications.list` | Sin gate |
| Composer OPIN modal | ✅ | ❌ | ❌ | — | — | — | Sí | `opin.create` | `T-A-01` |

**Diff exacto pre-hide → actual** (`routes/_app/ahora.tsx`):
- Se eliminan `EssencesStrip` y `OpinSocialCard` y el bloque `#ahora-opin`.
- `PeopleSection` pasa a montarse solo si `useCapability('presence.join').allowed`.
- `bg-accent` → `bg-accent-strong` (corrección de contraste).

**Nota crítica:** «Novedades» **no** lo eliminó el retiro de hoy; ya no estaba en el pre-hide. Se perdió en la reescritura Magic→V2 y **no tiene compuerta**.

---

# E · OPIN

| Campo | Valor |
|---|---|
| `OPIN_ORIGINAL_PRESENT` | **SÍ** — `pages/OpinFeed.tsx`, `OpinDetail.tsx`, `components/opin/{OPINCard,OPINComposer,EsenciaRail}.tsx`, `data/opins.ts` |
| `OPIN_CURRENT_CODE_PRESENT` | **PARCIAL** — existen átomos (`views.tsx:66 OpinCard`, `views.tsx:82 CommentItem`, `OpinActions.tsx`) y el contrato (14 ops). **No existe un componente de feed**: `opin.list` solo se invoca en tests, nunca en un componente de producción |
| `OPIN_ROUTE_PRESENT` | **SÍ** — `/opin`, `/opin/$opinId`, `/opin/new` (3 rutas) |
| `OPIN_NAV_PRESENT` | **NO** |
| `OPIN_AHORA_PRESENT` | **NO** (bloque eliminado) |
| `OPIN_LANDING_PRESENT` | **NO** (chip eliminado del hero; en páginas preservadas se renderiza como tarjeta **inerte** `border-dashed`, `PreservedPage.tsx:35,164-165`) |
| `OPIN_MOCK_DATA_PRESENT` | **SÍ en Magic** (`data/opins.ts`); **NO en current** (sin fixtures de producto; solo `review/fixtures.ts` y `proposals`) |
| `OPIN_TESTS_PRESENT` | **SÍ** — `hidden-surfaces.test.tsx`, `revision4/5`, `route-coverage`, `local-visual-qa` |
| `OPIN_BACKEND_IMPLEMENTED` | **NO** |
| `OPIN_BACKEND_MISSING` | 14 ops `AVAILABLE_AFTER_BOUNDED_FIX` → requieren *bounded fix*, no construcción desde cero |
| `OPIN_CURRENTLY_HIDDEN_BY` | `HiddenSurface` en las 3 rutas + ausencia en `NAV` + `HIDDEN_SURFACES` en `PreservedPage` |
| `OPIN_FILES_REMOVED` | **NINGUNO** (0 archivos borrados) |
| `OPIN_FILES_STILL_PRESENT` | Rutas (3), `OpinActions.tsx`, `views.tsx` (OpinCard/CommentItem), contrato `ports.ts:31-44` |
| `OPIN_RESTORE_COMPLEXITY` | **MEDIA** — el feed de 174 líneas existe íntegro en el snapshot; reactivar = restaurar 3 archivos + certificar 14 ops |

## E.1 · Clasificación (A/B/C/D)

| Opción | Veredicto |
|---|---|
| A) realmente eliminada | ❌ |
| **B) sólo está escondida** | ✅ (rutas vivas con `HiddenSurface`) |
| **C) parcialmente desmontada** | ✅ (el *cuerpo del feed* ya no está en `approved`: solo en el snapshot) |
| D) backend falta pero frontend sigue | ✅ combinado con C (átomos sí, feed no) |

**Estado exacto: B + C + D simultáneamente.** La ruta existe, el feed no; los átomos sí; el backend falta.

---

# F · ESENCIAS

| Campo | Valor |
|---|---|
| `ESENCIAS_ORIGINAL_PRESENT` | **NO como producto**. Solo el chip «Intenciones» y una idea dentro de OPIN (`CapabilityList.tsx:33-37`, `Ahora.tsx:133`). **Nunca fue ruta ni ítem de nav en Magic** |
| `ESENCIAS_CURRENT_CODE_PRESENT` | **SÍ** — `components/v2/Essences.tsx` íntegro (composer, feed, respuestas, repost), `proposals/essences.ts` |
| `ESENCIAS_ROUTE_PRESENT` | **SÍ** — `/esencias`, `/esencias/$essenceId` |
| `ESENCIAS_NAV_PRESENT` | **NO** |
| `ESENCIAS_AHORA_PRESENT` | **NO** |
| `ESENCIAS_LANDING_PRESENT` | **NO** |
| `ESENCIAS_MOCK_DATA_PRESENT` | **NO** (solo `review/shims/essences.ts` para el harness) |
| `ESENCIAS_TESTS_PRESENT` | **SÍ** — `essences.test.tsx`, `esencias-composer.test.tsx` |
| `ESENCIAS_BACKEND_IMPLEMENTED` | **NO** |
| `ESENCIAS_BACKEND_MISSING` | **Sin operación en el catálogo.** `delivery/CODEX_POST_SIG_PRODUCT_DELTAS.md`: «Permanece fuera del contrato canónico actual» |
| `ESENCIAS_CURRENTLY_HIDDEN_BY` | `HiddenSurface` (2 rutas) + sin nav + `HIDDEN_SURFACES` + `Assistant` excluye el tema |
| `ESENCIAS_FILES_REMOVED` | **NINGUNO** |
| `ESENCIAS_RESTORE_COMPLEXITY` | **ALTA** — el frontend existe, pero **no hay contrato**: habría que definir DTOs, SQL/RLS, realtime y notificaciones antes de certificar |

**Conclusión:** Esencias *nunca fue producto original*; fue **una superficie nueva de V2** (MVP posterior) que quedó **completamente construida en frontend y desconectada**. Es el caso más claro en que «no está certificado» ≠ «el producto ya no lo quiere»: hay un MVP_FEATURE documentado.

---

# G · PRESENCIA / DISPONIBLES AHORA

| Campo | Valor |
|---|---|
| `PRESENCE_ORIGINAL_PRESENT` | **SÍ** — `Avatar presence`, `ConversationList`, `RoomList`, `PersonCard`, `Ahora.tsx:107-129` |
| `AVAILABLE_NOW_ORIGINAL_PRESENT` | **SÍ** — módulo «Disponibles ahora» con presencia |
| `CURRENT_COMPONENT_PRESENT` | **SÍ** — `PeopleSection` y `PresenceAvatar` siguen en `ahora.tsx:30-37,130-159`; además `PresenceControls.tsx` (lease) |
| `CURRENT_UI_VISIBLE` | **NO en producción** — se monta solo si `useCapability('presence.join').allowed`, hoy `false`. Sí se ve en el harness `/__review` porque su shim la certifica: eso prueba que el componente sigue intacto, no que esté encendido (§R) |
| `CURRENT_BACKEND_PRESENT` | **NO** — `presence.join/.heartbeat/.leave` = `NOT_IMPLEMENTED_YET`; `ahora.getSummary` = `NOT_IMPLEMENTED_YET` |
| `CURRENT_BACKEND_CERTIFIED` | **NO** |
| `HIDE_REASON` | `PRESENCE_PANEL_P0 = HIDE_UNTIL_CERTIFIED`. Texto literal en el código: *«un estado "en línea" inventado sería exactamente la promesa que este lanzamiento retira»* |
| `RESTORE_REQUIREMENTS` | 1) Certificar `presence.join/.heartbeat/.leave`; 2) `ahora.getSummary` que devuelva `people`; 3) sin cambios de UI (el componente está intacto) |

> **No confundir:** presencia **no está rechazada por producto**. Está *apagada por falta de certificación*. El componente y su condición de reencendido existen en el código (`useCapability('presence.join')`), lo que es la firma de «restore when certified».

---

# H · CHAT

Comparación completa (resumen verificado componente a componente).

| Función | ORIGINAL | CURRENT | Clase |
|---|---|---|---|
| Salas (lista) | ✅ | ✅ fail-closed, sin preview de último mensaje ni badge «Activa» | **BG + VC** |
| Chats privados | ✅ | ✅ fail-closed | **BG** |
| Solicitudes | ✅ | ✅ sin mensaje ni «Reenviar» | **BG + VC** |
| Unread | ✅ (badges de pestaña) | ✅ en bandeja; **badges de pestaña eliminados** | **BG + parcial** |
| Reply | ✅ | ✅ (solo si `canReply`) | **BG** |
| Media | ✅ | ❌ botón deshabilitado; **no existe op de envío** | **RC** |
| Emoji | ❌ | ✅ picker de 44 | **NEW** |
| Stickers | ❌ | ❌ | — |
| Online/presencia | ✅ ubicua | ❌ en chat; «Presencia no disponible» | **RC** (en chat) / **TH** (panel) |
| Typing | ✅ | ❌ | **LA** (`NOT_NEEDED_V2`) |
| Swipe | ❌ | ✅ | **NEW** |
| Long-press | ❌ | ❌ (menú explícito) | — |
| Reacciones | ✅ | ❌ no existe op ni campo | **RC** |
| Recibos de lectura | ✅ | parcial (texto; avance gateado) | **BG + VC** |
| Agrupación / separadores | mínimo | ✅ 5 min + Hoy/Ayer | **NEW** |
| Moderación «retirado» | ✅ | ❌ no existe campo | **RC** |
| Participantes | ✅ | PH (drawer honesto) | **PH** |
| Modal solicitar privado | ✅ | ❌ (botón en perfil, sin mensaje) | **MV** |
| Reglas de sala | ✅ | ❌ | **RC** |
| Compartir contacto | ✅ | ❌ | **RC** |
| Favoritos/filtros de privados | ✅ | ❌ | **RC** |
| Iconos de sala | 8 temáticos | 1 genérico | **VC** |

**Capitales ausentes de verdad:** reacciones, media, moderación. **Dos cáscaras degradadas:** participantes y presencia. **El flujo de consentimiento salió del chat** (ahora `requests.send` desde el perfil con `message: ''`).

---

# I · PERSONAS

| Función | ORIGINAL | CURRENT | Clase |
|---|---|---|---|
| Cards | ✅ | ✅ | U |
| Nombre + **edad** | ✅ | ❌ sin edad en `ProfileVM` | **LA** |
| Badge verificado | ✅ | ❌ | **LA** |
| Comuna | ✅ | `city` | **VC** |
| Presencia | ✅ | parcial (offline/hidden ocultos) | **VC** |
| Interés / favorito | ✅ funcionales | iconos decorativos + chips disabled | **DIS** |
| Match badge | ✅ | ❌ | **RC** |
| Búsqueda | nombre+intereses+comuna | nombre+city+bio (placeholder aún promete «interés») | **VC** |
| Filtros | 5 | 2 + 3 disabled | **DIS** |
| Aviso de comuna | ✅ | ✅ (pero el dato ya no existe) | VC |
| Paginación | ❌ | ✅ | **NEW** |
| Perfil público | carousel, likes, edad, verificado, disponibilidad, intereses, OPIN, comentarios | mucho menos | **VC** |
| Solicitud privada | ✅ con mensaje y caducidad | `requests.send` sin mensaje | **MV + BG** |
| Bloquear | ✅ con lista de efectos | modal simple | **VC + BG** |
| Reportar | ✅ 2 pasos, evidencia, «bloquear también», timeline | 1 modal, 4 targets (sin `profile-photo`) | **VC + BG** |
| Reveal de foto | ❌ | ✅ nuevo | **NEW + BG** |

---

# J · PERFIL

| Función | ORIGINAL | CURRENT | Clase |
|---|---|---|---|
| Foto | hasta 6, likes, borrar | 1 principal; «Agregar foto» **disabled** | **VC + DIS** |
| Blur / desenfoque | ❌ (solo promesa) | ✅ | **NEW** |
| Reveal | ❌ | ✅ BG | **NEW + BG** |
| Campos editables | nombre, bio, **disponibilidad, comuna, intereses** | nombre, city, bio | **VC** |
| Privacidad | radios + 4 switches | 3 switches | **VC + BG** |
| Edad | ✅ | ❌ | **LA** |
| Comuna | ✅ | `city` sin selector | **VC** |
| Bio | ✅ con contador | ✅ sin contador | VC |
| Preferencias | ✅ | ✅ + Apariencia nueva | VC + NEW |
| Notificaciones | 6 switches | readonly + permiso real | **VC + BG** |
| Seguridad / verificación | ✅ sección real | **fila inerte «Pendiente»** | **LA** |
| Sesiones | ✅ cerrar sesiones | **no existe** | **LA** |
| Soporte | ❌ | ✅ entrada de menú (ruta oculta) | NEW (informativa) |
| Eliminar cuenta | ✅ flujo de 4 pasos | **fila inerte «Pendiente»** | **LA + PH** |
| Comentarios recibidos | ✅ | pestaña disabled | **DIS** |
| Relaciones (Fav/Siguiendo/Seguidores) | ✅ | sustituida por «Reacciones» (disabled) | **RC/RN** |
| Match modal | ✅ | ❌ | **RC** |
| Álbum / Pase | ❌ | ✅ proposal-only | **NEW + BG** |
| `/ajustes` índice | ✅ (default Privacidad) | ❌ solo `/ajustes/$section` | **LA** |

---

# K · ONBOARDING

| Paso | ORIGINAL | CURRENT | Veredicto |
|---|---|---|---|
| Registro | 2 pasos, usuario+email+pass+confirmar+fecha nac. | 1 pantalla: nombre, email, contraseña | **REDUCIDO** |
| Medidor de fuerza | ✅ | ❌ | **RC** |
| Confirmar contraseña | ✅ | ❌ | **RC** |
| Comuna/intereses/bio | ✅ (paso 2) | ❌ | **RC** |
| Edad 18+ | aritmética con fecha de nacimiento | casilla de atestación (×2) | **CAMBIADO** (atesta, no verifica) |
| Términos + privacidad | 2 casillas | 1 combinada | **FUSIONADO** |
| Botones sociales | ✅ «Próximamente» | ❌ | **RC** |
| Confirmación de correo | ❌ | ✅ estado condicional | **NEW** |
| **Wizard de incorporación** | **NO EXISTE** | **4 pasos**: correo, edad, normas, foto | **NEW** |
| — paso Normas | — | casilla **nunca persistida**; paso forzado incompleto (depende de `T-B-07`) | **NEW pero BLOQUEADO** |
| — paso Foto | — | **obligatorio**, bloquea la entrada | **NEW, bloqueante** |
| Destino post-login | `/ahora` | `eligible → /ahora`, `bootstrap → /incorporacion` | **CAMBIADO** |
| Login «Recordarme» | ✅ | ❌ | **RC** |
| Login contraseña mín. 8 | ✅ | sin regla (deliberado, `CP-LOG-03`) | **CAMBIADO** |
| Login cuenta suspendida | ✅ | ❌ | **VC** |
| Aviso «cuenta V1 no continúa» | ❌ | ✅ | **NEW** |
| Recuperar «usar otro correo» | ✅ | ❌ | **RC** |
| Restablecer «enlace expirado» | ✅ | ❌ | **RC** |

---

# L · LANDING

| Módulo | ORIGINAL | CURRENT | Clase |
|---|---|---|---|
| H1 | «Conecta, conversa y comparte.» | idéntico | U |
| Subtítulo | «Descubre qué está pasando ahora…» | «Salas en vivo, chat privado y personas reales.» | **CC** |
| Chips | 5 (Chat, **OPIN**, Personas, Salas, **Intenciones**) | 3 (Chat, Salas, Personas) | **RC** de 2 |
| Comportamiento de chip | `AuthGateModal` por capacidad | enlace directo a `/crear-cuenta` | **VC** |
| Asistente | AIAdvisor con guion | Assistant fail-closed | **VC + BG** |
| Promesas (3) | ❌ | ✅ (nueva banda de copy P0) | **NEW** |
| Aviso cuenta nueva | ❌ | ✅ | **NEW** |
| Aviso 18+ | «Chat, salas, OPIN y perfiles…» | «Sólo para mayores de 18 años.» | **CC** |
| Toggle de tema | siempre | oculto < `sm` | **VC** |
| Footer legal | 5 + «Preferencias de cookies» | 4, sin cookies | **RC** |
| OPIN en el hero | ✅ chip | ❌ | **RC** |
| Esencias | ❌ (nunca) | ❌ | — |
| Cookies banner/prefs | ✅ | ❌ | **RC** |
| FAQ / Normas | in-app | páginas preservadas V1 | **MV** |
| Páginas SEO regionales | ❌ | ✅ 7 + 5 ciudades | **NEW** |

---

# M · RUTAS COMPLETAS

| Ruta | Original | Pre-hide | Actual | Linked | Indexable | Comportamiento actual | Clase |
|---|:-:|:-:|:-:|:-:|:-:|---|---|
| `/` | ✅ | ✅ | ✅ | ✅ | **sí** | Landing real | ACTIVE |
| `/entrar` | ✅ | ✅ | ✅ | ✅ | no | Auth | ACTIVE |
| `/crear-cuenta` | ✅ | ✅ | ✅ | ✅ | no | Auth | ACTIVE |
| `/recuperar` | ✅ | ✅ | ✅ | ✅ | no | Auth | ACTIVE |
| `/restablecer` | ✅ | ✅ | ✅ | ✅ | no | Auth | ACTIVE |
| `/auth/callback` | ❌ | ✅ | ✅ | — | no | Callback | NEW |
| `/legal` (índice) | ✅ | ❌ | ❌ | — | — | — | **REMOVED** |
| `/legal/$slug` | ✅ | ✅ | ✅ | ✅ | no | **Placeholder vacío** | PLACEHOLDER |
| `/cuenta-eliminada` | ✅ | ❌ | ❌ | — | — | — | **REMOVED** |
| `/admin` | ✅ | ❌ | ❌ | — | — | — | **REMOVED** |
| `/sistema` | ✅ dev | ❌ | ❌ | — | — | — | **REMOVED** |
| `/ahora` | ✅ | ✅ | ✅ | ✅ | no | Activa (con paneles gated) | ACTIVE/BG |
| `/opin` | ✅ | ✅ | ✅ | ❌ | no | `HiddenSurface` | HIDDEN+UNLINKED |
| `/opin/$opinId` | ✅ | ✅ | ✅ | ❌ | no | `HiddenSurface` | HIDDEN+UNLINKED |
| `/opin/new` | ❌ | ✅ | ✅ | ❌ | no | `HiddenSurface` | HIDDEN+UNLINKED |
| `/esencias` | ❌ | ✅ | ✅ | ❌ | no | `HiddenSurface` | HIDDEN+UNLINKED |
| `/esencias/$essenceId` | ❌ | ✅ | ✅ | ❌ | no | `HiddenSurface` | HIDDEN+UNLINKED |
| `/chat` → `/chat/salas` | ✅ | ✅ | ✅ | ✅ | no | redirect | ACTIVE |
| `/chat/salas` | ✅ | ✅ | ✅ | ✅ | no | BG | BACKEND_NOT_READY |
| `/chat/salas/$threadId` | ✅ | ✅ | ✅ | ✅ | no | BG | BACKEND_NOT_READY |
| `/chat/privados` | ✅ | ✅ | ✅ | ✅ | no | BG | BACKEND_NOT_READY |
| `/chat/privados/$threadId` | ✅ | ✅ | ✅ | ✅ | no | BG | BACKEND_NOT_READY |
| `/chat/solicitudes` | ✅ | ✅ | ✅ | ✅ | no | BG | BACKEND_NOT_READY |
| `/personas` | ✅ | ✅ | ✅ | ✅ | no | BG | BACKEND_NOT_READY |
| `/u/$personId` | ✅ | ✅ | ✅ | ✅ | no | BG | BACKEND_NOT_READY |
| `/perfil` | ✅ | ✅ | ✅ | ✅ | no | BG | BACKEND_NOT_READY |
| `/ajustes` (índice) | ✅ | ❌ | ❌ | — | — | — | **REMOVED** |
| `/ajustes/$section` | ✅ | ✅ | ✅ | ✅ | no | BG | BACKEND_NOT_READY |
| `/notificaciones` | ✅ | ✅ | ✅ | ✅ | no | BG | BACKEND_NOT_READY |
| `/soporte` | ❌ | ✅ | ✅ | menú | no | `HiddenSurface` | HIDDEN+UNLINKED |
| `/soporte/nuevo` | ❌ | ✅ | ✅ | ❌ | no | `HiddenSurface` | HIDDEN+UNLINKED |
| `/soporte/$ticketId` | ❌ | ✅ | ✅ | ❌ | no | `HiddenSurface` | HIDDEN+UNLINKED |
| `/incorporacion` | ❌ | ✅ | ✅ | ✅ | no | Onboarding | NEW/BG |
| `/incorporacion/foto` | ❌ | ✅ | ✅ | ✅ | no | Onboarding | NEW/BG |
| `/global` | ❌ | ❌ | ✅ | ✅ | **sí** | Preservada V1 | NEW |
| `/santiago` | ❌ | ❌ | ✅ | ✅ | **sí** | Preservada V1 | NEW |
| `/mas-30` | ❌ | ❌ | ✅ | ✅ | **sí** | Preservada V1 | NEW |
| `/chat-gay-chile` | ❌ | ❌ | ✅ | ✅ | no | Preservada V1 | NEW |
| `/faq` | ❌ | ❌ | ✅ | ✅ | **sí** | Preservada V1 | NEW |
| `/normas-comunidad` | ❌ | ❌ | ✅ | ✅ | **sí** | Preservada V1 | NEW |
| `/es`,`/es/madrid` | ❌ | ❌ | ✅ | ✅ | hub sí / ciudad no | Preservada | NEW |
| `/br`,`/br/sao-paulo` | ❌ | ❌ | ✅ | ✅ | hub sí / ciudad no | Preservada | NEW |
| `/mx`,`/mx/cdmx` | ❌ | ❌ | ✅ | ✅ | hub sí / ciudad no | Preservada | NEW |
| `/ar`,`/ar/buenos-aires` | ❌ | ❌ | ✅ | ✅ | hub sí / ciudad no | Preservada | NEW |
| V1 `gone` (13) | — | ❌ | ❌ | — | — | 410 | REDIRECT/REMOVED |
| V1 `redirect` (33) | — | ❌ | ✅ | — | — | 301→V2 | NEW |

---

# N · COMPONENTES / ARCHIVOS

**Hecho estructural clave: `LAST_PRESENT_COMMIT` / `REMOVAL_COMMIT` no existen.** Todos los archivos tienen `ORIGINAL`/`CURRENT` verificables en disco, pero **ninguno tiene commit** porque `approved/` nunca se versionó.

| FILE_OR_COMPONENT | Original | Current | Last present commit | Removal commit | Removed by | Recoverable from Git |
|---|:-:|:-:|---|---|---|---|
| `pages/OpinFeed.tsx` | ✅ | ❌ (feed) | *nunca versionado* | **ninguno** | Fase1 `T-A-12` | **NO** (sí desde snapshot) |
| `opin/index.tsx` (cuerpo feed) | — | ⚠️ reemplazado | idem | idem | `T-A-12` | **NO** |
| `OpinActions.tsx` | — | ✅ | idem | — | — | **NO** |
| `views.tsx` (OpinCard, CommentItem) | — | ✅ | idem | — | — | **NO** |
| `Essences.tsx` | — | ✅ | idem | — | — | **NO** |
| `esencias/index.tsx` (página) | — | ⚠️ reemplazado | idem | idem | `T-A-12` | **NO** |
| `Support.tsx` / `SupportNew` / `SupportThread` | — | ✅ | idem | — | — | **NO** |
| `soporte/*` (páginas) | — | ⚠️ reemplazado | idem | idem | `T-A-12` | **NO** |
| `layout/AppShell.tsx` (nav 6) | — | ⚠️ nav 4 | idem | idem | `T-A-01` | **NO** |
| `components/pwa/InstallPrompt.tsx` | ✅ | ❌ | idem | **ninguno** | reescritura V2 | **NO** |
| `components/legal/CookieBanner.tsx` | ✅ | ❌ | idem | **ninguno** | reescritura V2 | **NO** |
| `components/legal/CookiePreferences.tsx` | ✅ | ❌ | idem | **ninguno** | reescritura V2 | **NO** |
| `pages/Admin.tsx` | ✅ | ❌ | idem | **ninguno** | `NOT_NEEDED_V2` | **NO** |
| `pages/SystemGallery.tsx` | ✅ dev | ❌ | idem | **ninguno** | reescritura V2 | **NO** |
| `SystemPages.tsx` (AccountDeleted) | ✅ | ❌ | idem | **ninguno** | reescritura V2 | **NO** |
| `components/personas/MatchModal.tsx` | ✅ | ❌ | idem | **ninguno** | contrato | **NO** |
| `components/profile/ReceivedComments.tsx` | ✅ | ❌ | idem | **ninguno** | contrato | **NO** |
| `components/profile/RelationsList.tsx` | ✅ | ❌ | idem | **ninguno** | contrato | **NO** |
| `components/settings/DeleteAccountFlow.tsx` | ✅ | ❌ | idem | **ninguno** | `accountDeletion` | **NO** |
| `layout/NotificationsDropdown.tsx` | ✅ | ⚠️ `NotificationOptIn` | idem | — | renombrado | **NO** |
| `layout/SystemBanners.tsx` | ✅ | ❌ | idem | **ninguno** | reescritura | **NO** |
| `HiddenSurface.tsx` | ❌ | ✅ | — | — | *añadido* | n/a |
| `PreservedPage.tsx` | ❌ | ✅ | — | — | *añadido* | n/a |
| `legacy-routes.ts` / `preserved-content.ts` | ❌ | ✅ | — | — | *añadido* | n/a |

> **`RECOVERABLE_FROM_GIT = NO` para el 100 %.** La recuperación posible es desde **(a)** el snapshot sellado `CHACTIVO_RECOVERY_SNAPSHOT_2026-10-28`, **(b)** `v2-integration/preserved/` para algunos artefactos, **(c)** el ZIP original para lo que sí venía de Magic.

---

# O · GIT FORENSICS

**No hay commits que auditar para `approved/`.** La tabla se construye por *evento de cambio*, con el artefacto que lo prueba.

| Evento | Fecha | Archivos | Autor | Gate/Tarea | Efecto visible | Clasificación |
|---|---|---|---|---|---|---|
| Reescritura Magic→V2 (port) | ~2026-10-22 | todo `approved/` | Agente(s) V2 | contrato `2.0.0-design.2` | Perfil/Personas/Ahora/reglas de producto | `AGENT_INTERPRETATION` (con contrato) |
| Exclusión `NOT_NEEDED_V2` (15 ops) | ~2026-10-22 | `capabilities.json` | Ingeniería / contrato | contrato congelado | admin, forum, events, gaming, typing, guest, deviceSessions, personFavorites/Follow, accountDeletion… | `SUPERVISOR_DIRECTED` (documentado en contrato) |
| Supersesión push + álbum | ~2026-10-22 | `CODEX_POST_SIG_PRODUCT_DELTAS.md` | Daniel (owner) | «SIG no otorgado; exclusivamente Daniel» | push/álbum pasan a P0/MVP | `OWNER_EXPLICIT_DECISION` |
| Esencias declarada fuera de contrato | ~2026-10-22 | `CODEX_POST_SIG_PRODUCT_DELTAS.md` | Daniel | NEW_MVP_SURFACE | Esencias sin contrato | `OWNER_EXPLICIT_DECISION` |
| **Retiro OPIN/Esencias/Soporte/Presencia** | **2026-10-28 15:20–16:34 −03** | AppShell, opin/**, esencias/**, soporte/**, ahora, index, AuthForms, AuthLayout, public-routes | Agente 1 | **`V2_PUBLIC_LAUNCH_FRONTEND_P0_IMPLEMENTATION_PHASE1_R1`** `T-A-01`,`T-A-12` | Nav 6→4; 8 rutas a `HiddenSurface`; Ahora −82 líneas | **`SUPERVISOR_DIRECTED`** |
| Cierre de accesibilidad (tokens) | 2026-10-28 | perfil, personas, AppShell, styles.css | Agente | `…ACCESSIBILITY_AND_DISABLED_STATE_CLOSURE_R1` | `fg-subtle`→`fg-muted` | `SUPERVISOR_DIRECTED` |
| Cookies / PWA / índices / Novedades | reescritura V2 | ver §N | desconocido | **ninguna identificada** | pérdida silenciosa | **`AGENT_UNILATERAL`** |
| Edad / intereses / sesiones | reescritura V2 | `models.ts`, `perfil.tsx` | desconocido | **ninguna identificada** | pérdida silenciosa | **`AGENT_UNILATERAL`** |

**No se atribuye culpa sin evidencia.** Donde no hay documento, se marca `AGENT_UNILATERAL` **en el sentido estricto de «sin documento que lo respalde»**, no de «acto malicioso».

---

# P · HIDE_UNTIL_READY — LISTA COMPLETA

| Feature | Por qué oculto | Quién lo pidió | Dependencia backend | Frontend aún existe | Restaurar cuando |
|---|---|---|---|---|---|
| **OPIN** (`/opin`, `/opin/$id`, `/opin/new`) | `OPIN = HIDE_UNTIL_READY` | `T-A-01` / `T-A-12` (handoff P0) | 14 ops `AVAILABLE_AFTER_BOUNDED_FIX` | ✅ átomos + contrato; feed solo en snapshot | `opin.*` certificado |
| **Esencias** (`/esencias`, `/esencias/$id`) | `ESENCIAS = HIDE_UNTIL_READY`; **fuera del contrato** | `T-A-01` / `T-A-12` | sin operación en el catálogo | ✅ `Essences.tsx` completo | definir contrato + certificar |
| **Soforte** (`/soporte`, `/nuevo`, `/$id`) | `VISIBLE_INFORMATIONAL_ONLY` — «el envío todavía no está habilitado» | `T-A-12` | sin operación | ✅ `Support*.tsx` completos | contrato de tickets |
| **Panel de presencia** en `/ahora` | `PRESENCE_PANEL_P0 = HIDE_UNTIL_CERTIFIED` | `T-A-01` + `presence.join` no certificado | `presence.*`, `ahora.getSummary` | ✅ `PeopleSection` intacto | `presence.join` certificado |
| **Asistente** (landing) | fail-closed G4 | decisión del owner (endpoint apagado) | proveedor server-side | ✅ `Assistant.tsx` | endpoint certificado |
| Chips deshabilitados de Personas (Interés/Favoritos/Siguiendo) | no hay operación | contrato | *no hay op* | ✅ chips presentes | contrato de relaciones |
| Pestañas Perfil (Comentarios/Mis OPIN/Reacciones) | no hay operación | contrato | *no hay op* | ✅ tabs presentes | contrato |
| «Agregar foto» | adicionales no disponibles | contrato | `photo.*` | ✅ tile presente | `photo.*` certificado |

**No hay más superficies bajo `HIDE_UNTIL_READY`.** Lo anterior es la lista completa (grep exhaustivo de `HIDE_UNTIL|HiddenSurface|HIDDEN_SURFACES` sobre `src/`).

---

# Q · FEATURE LOSS DETECTION

**Pérdidas sin decisión owner/supervisor documentada.** Estas son las más importantes.

| # | Pérdida | Qué se perdió | Evidencia de ausencia |
|---|---|---|---|
| **Q1** | **Consentimiento de cookies** | Banner (3 botones), modal de 4 switches, doc `/legal/cookies`, enlace «Preferencias de cookies» | `grep -ri cookie` en `approved/src` → 0 código de consentimiento; `legal/$slug` solo tiene 4 slugs |
| **Q2** | **Prompt de instalación PWA** | `components/pwa/InstallPrompt.tsx` | No existe equivalente; y contradice la decisión posterior que hace push P0 obligatorio |
| **Q3** | **«Novedades» en `/ahora`** | Bloque de notificaciones sin leer | `grep Novedades` en pre-hide y actual = **0**; existía en Magic `Ahora.tsx:183-192` |
| **Q4** | **Índices `/legal` y `/ajustes`** | `/legal` (→ términos) y `/ajustes` (→ privacidad) | Solo existen `legal/$slug` y `ajustes/$section`; enlaces guardados caen en `notFound` |
| **Q5** | **Edad en el perfil** | Edad en cards, perfil público y propio | `ProfileVM` (`models.ts:49-53`) no tiene campo `age`; sin decisión escrita pese a producto 18+ |
| **Q6** | **Intereses** | Intereses en edición y búsqueda | Sin campo en el modelo; el placeholder de búsqueda **sigue prometiendo** «Nombre, comuna o interés» (`personas.tsx:256`) |
| **Q7** | **Seguridad y sesiones** | Verificación, cambio de contraseña, cerrar sesiones | Fila inerte «Seguridad y verificación — Pendiente» (`perfil.tsx:131`); `deviceSessions` = `NOT_NEEDED_V2` (parcialmente documentado) |
| **Q8** | **Comentarios recibidos / comentarios en perfil público** | Toda la superficie | Pestaña disabled; sin operación en el contrato |
| **Q9** | **Eliminar cuenta** | Flujo de 4 pasos | Contrato dice `accountDeletion: NOT_NEEDED_V2`, **pero la UI deja una fila «Pendiente»** → promesa contradictoria |

**Pérdidas CON decisión documentada (no son hallazgos):** `/admin` (`adminPrototype`), foro, eventos, gaming, rewards, ads, verificación selfie/pago, favoritos/siguiendo de personas (`personFavorites`/`personFollow`), typing, invitado, runtime Firebase, `deviceSessions`.

> **Nota de coherencia:** `Q9` es el caso más delicado: el contrato dice «no se necesita», pero el producto muestra una fila que dice «Pendiente», es decir, promete que llegará. Eso no es una pérdida silenciosa sino una **contradicción visible** entre contrato y UI.

---

# R · VISUAL COMPARISON

Se sirvió de forma segura: dos servidores locales ya estaban vivos (build fail-closed en `:4390`, `vite dev` en `:4391`) y el harness `/__review` responde `200`. Captura por CDP con `Emulation.setDeviceMetricsOverride` + `Page.captureScreenshot` (`captureBeyondViewport`), nunca `--window-size`.

| Entorno | Estado |
|---|---|
| **Original Magic (baseline 1)** | ✅ Código servible en `…/_chactivo_audit_tmp/magic` |
| **Pre-hide (baseline 2)** | ✅ Capturado 2026-10-26 — `review-{ahora,opin,esencias,personas,perfil}.png`, `v2-landing.png` (mismo harness) |
| **Current (baseline 3)** | ✅ **Capturado en esta compuerta** — `…/_chactivo_audit_tmp/shots-current/` y `…/shots-review/` |

**Artefactos nuevos (current):**

| Archivo | Qué muestra |
|---|---|
| `shots-current/cur-landing-{1440,390}.png` | Landing real, build fail-closed en `:4390` |
| `shots-review/now-ahora-{1440,390}.png` | `/ahora` actual — **nav de 4**, sin Esencias, sin «OPIN para ti» |
| `shots-review/now-opin-{1440,390}.png` | `HiddenSurface`: «OPIN todavía no está abierto.» |
| `shots-review/now-esencias-{1440,390}.png` | `HiddenSurface`: «Esencias todavía no está abierta.» |
| `shots-review/now-soporte-1440.png` | `HiddenSurface`: «El envío de mensajes de soporte todavía no está habilitado.» |
| `shots-review/now-perfil-1440.png` | Pestañas Comentarios/Mis OPIN/Reacciones **disabled**; «Agregar foto» disabled; «Seguridad y verificación — Pendiente»; «Eliminar cuenta — Pendiente» |
| `shots-review/now-personas-1440.png`, `now-chat-salas-1440.png` | Estado actual de ambas superficies |

**Verificación visual de las afirmaciones del informe:**

- **Landing actual (build real `:4390`)** — confirmado: H1 «Conecta, conversa y comparte.», subtítulo «Salas en vivo, chat privado y personas reales.», **exactamente 3 chips** (Chat · Salas en vivo · Personas), banda de 3 promesas, aviso «Chactivo es nuevo…», «Sólo para mayores de 18 años», CTA rosa, y footer **sin «Cookies»** (`© 2026 Chactivo · Términos · Privacidad · Normas · Seguridad`). → ratifica §L y `Q1`.
- **`/ahora` actual** — confirmado: nav de **4 ítems**; **no** hay franja «Esencias»; **no** hay «OPIN para ti»; **no** hay «Novedades»; sí «Continuar donde ibas» y «Salas con conversación». → ratifica §D y `Q3`.
- **`/perfil` actual** — confirmado: exactamente las filas inertes que declara §J (`Seguridad y verificación — Pendiente`, `Eliminar cuenta — Pendiente`), pestañas deshabilitadas y «Agregar foto» deshabilitado. → ratifica `Q7`, `Q8`, `Q9`.
- **OPIN / Esencias / Soporte** — las tres responden con `HiddenSurface` real, cada una con sus dos CTA de salida. → ratifica §E, §F, §P.

**Advertencia de método (importante):** en `/ahora` del harness **sí aparece** «Disponibles ahora» porque el shim de `src/review/shims/` certifica `presence.join`, mientras que la composición de producción (`createUnavailablePorts()`) lo deja en `false` y el panel **no se monta**. Es decir: el harness prueba que **el componente sigue intacto**, no que esté encendido. Esto refuerza —no contradice— la distinción central de §G: *no certificado ≠ producto ya no lo quiere*.

**Nota operativa:** la doble cerradura `LOCAL VISUAL QA` de `:4391` **no se activó** en esta compuerta: el botón «Entrar en modo revisión visual» existe pero `activate()` no escribió `sessionStorage['chactivo.local-visual-qa']`, de modo que navegar directo a `/ahora`, `/opin`, etc. devuelve el layout de autenticación. Por eso el current se capturó por `/__review?embed=1&path=…` (mismo harness que produjo las capturas pre-hide), lo que además mantiene la comparación *apples-to-apples*.

**Fidelidad visual pre-hide vs Magic:** mismo H1, misma foto de hero, misma barra oscura, misma paleta; pre-hide **añade** Esencias y Soporte y **cambia** el 5.º chip (Intenciones→Esencias); el CTA rosa (`--accent`) se conserva — el actual solo **documenta** el contraste (`styles.css:88-92`) sin cambiar el tono.

> Ninguna imagen fue editada ni descrita «de parecido»: todas son capturas reales renderizadas.

---

# S · MATRIZ FINAL

Orden: **1) desaparecida sin autorización · 2) escondida · 3) degradada · 4) backend-gated · 5) intacta · 6) nueva**.

| # | Feature | Magic | Pre-hide | Current | Cambio | Causa | Backend | Recuperable |
|---|---|:-:|:-:|:-:|---|---|---|---|
| 1 | Consentimiento de cookies | ✅ | ❌ | ❌ | DESAPARECIDA | sin doc | — | SÍ (medio) |
| 2 | Prompt instalación PWA | ✅ | ❌ | ❌ | DESAPARECIDA | sin doc | — | SÍ (fácil) |
| 3 | Novedades en Ahora | ✅ | ❌ | ❌ | DESAPARECIDA | sin doc | notif.list | SÍ (medio) |
| 4 | Índices `/legal`, `/ajustes` | ✅ | ❌ | ❌ | DESAPARECIDA | sin doc | — | SÍ (fácil) |
| 5 | Edad / intereses en perfil | ✅ | ❌ | ❌ | DESAPARECIDA | sin doc | modelo | DIFÍCIL |
| 6 | Comentarios recibidos | ✅ | ❌ | ❌ | DESAPARECIDA | contrato | sin op | DIFÍCIL |
| 7 | Seguridad / sesiones | ✅ | ❌ | ⚠️ fila inerte | DESAPARECIDA | semi-doc | deviceSessions | DIFÍCIL |
| 8 | Eliminar cuenta | ✅ | ❌ | ⚠️ fila inerte | DESAPARECIDA | doc contradictorio | accountDeletion | DIFÍCIL |
| 9 | **OPIN (3 rutas)** | ✅ | ✅ | 🚫 oculto | **ESCONDIDA** | `T-A-01/12` | opin.* (acotado) | **MEDIO** |
| 10 | **Esencias (2 rutas)** | — | ✅ | 🚫 oculto | **ESCONDIDA** | `T-A-01/12` | sin contrato | DIFÍCIL |
| 11 | **Soporte (3 rutas)** | — | ✅ | 🚫 oculto | **ESCONDIDA** | `T-A-12` | sin contrato | DIFÍCIL |
| 12 | Disponibles ahora | ✅ | ✅ | 🚫 condicional | **ESCONDIDA** | `presence.join` | presence.* | FÁCIL |
| 13 | Asistente | ✅ | ✅ | 🚫 fail-closed | **ESCONDIDA** | owner G4 | proveedor | MEDIO |
| 14 | Chat · reacciones | ✅ | ❌ | ❌ | DEGRADADA | contrato | sin op | DIFÍCIL |
| 15 | Chat · media | ✅ | ❌ | ⚠️ disabled | DEGRADADA | contrato | sin op | DIFÍCIL |
| 16 | Chat · moderación | ✅ | ❌ | ❌ | DEGRADADA | contrato | sin campo | DIFÍCIL |
| 17 | Chat · presencia/typing | ✅ | parcial | ❌ | DEGRADADA | `NOT_NEEDED` | presence | MEDIO |
| 18 | Chat · participantes | ✅ | ✅ | ⚠️ placeholder | DEGRADADA | contrato | sin op | DIFÍCIL |
| 19 | Personas · filtros sociales | ✅ | ✅ | ⚠️ disabled | DEGRADADA | contrato | sin op | DIFÍCIL |
| 20 | Perfil público | ✅ | ✅ | degradado | DEGRADADA | contrato | profile.get | MEDIO |
| 21 | Álbum multi-foto | ✅ | ✅ | ⚠️ 1 foto | DEGRADADA | contrato | photo/album | MEDIO |
| 22 | Landing chips | 5 | 5 | 3 | DEGRADADA | `T-A-03` | — | FÁCIL |
| 23 | Registro completo | ✅ | ❌ | ❌ | DEGRADADA | reescritura | auth | DIFÍCIL |
| 24 | Ahora · continuar | ✅ | ✅ | gated | GATED | backend | requests/chat | MEDIO |
| 25 | Ahora · salas | ✅ | ✅ | gated | GATED | backend | ahora.summary | MEDIO |
| 26 | Chat · salas/privados/solicitudes | ✅ | ✅ | gated | GATED | backend | rooms/chat/requests | MEDIO |
| 27 | Personas | ✅ | ✅ | gated | GATED | backend | people.list | MEDIO |
| 28 | Perfil + ajustes | ✅ | ✅ | gated | GATED | backend | profile/prefs | MEDIO |
| 29 | Notificaciones | ✅ | ✅ | gated | GATED | backend | notifications | MEDIO |
| 30 | Reveal / blur | ❌ | ✅ | gated | GATED (nuevo) | backend | photo.* | MEDIO |
| 31 | Landing hero/copy | ✅ | ✅ | ✅ | INTACTA | — | — | N/A |
| 32 | Auth (login/recuperar) | ✅ | ✅ | ✅ | INTACTA (degradada) | — | auth | MEDIO |
| 33 | Chat emoji/swipe/agrupado | ❌ | ✅ | ✅ | NUEVA | V2 | — | N/A |
| 34 | Onboarding 4 pasos | ❌ | ✅ | ✅ | NUEVA | V2 | onboarding | — |
| 35 | Ajustes · Apariencia | ❌ | ✅ | ✅ | NUEVA | V2 | — | N/A |
| 36 | Páginas SEO preservadas (7+5) | ❌ | ❌ | ✅ | NUEVA | V2 | — | N/A |
| 37 | Redirecciones V1→V2 + 410 | ❌ | ❌ | ✅ | NUEVA | V2 | — | N/A |

---

# T · CONTADORES

> Base: la lista auditada de **37 filas principales** (arriba) y **60 features** del inventario §B. Los conteos son de **esta auditoría**, no una verdad absoluta del universo de features.

```
ORIGINAL_FEATURES_TOTAL            = 60
CURRENT_FEATURES_TOTAL             = 60  (misma nomenclatura; 0 eliminadas del disco)

UNCHANGED                          = 6
VISUALLY_CHANGED                   = 11
COPY_CHANGED                       = 3
MOVED / RENAMED                    = 3
TEMPORARILY_HIDDEN                 = 8   (OPIN×3, Esencias×2, Soporte×3) [rutas]
BACKEND_GATED                      = 18
DISABLED (control inerte)          = 5
PLACEHOLDER                        = 2
REMOVED_FROM_CURRENT               = 12
LOST_FROM_APPROVED (Magic→pre-hide)= 9
NEW_FEATURES                       = 10

OWNER_EXPLICIT_REMOVALS            = 2   (push reclass→P0, album→MVP)  + Esencias fuera de contrato
SUPERVISOR_DIRECTED_HIDES          = 4   (OPIN, Esencias, Soporte, Presencia) + Asistente
AGENT_UNILATERAL_REMOVALS          = 9   (Q1..Q9)
UNKNOWN_CAUSE_CHANGES              = 3   (renombres de token/estructura sin doc)

CAPACIDADES: 102 totales / 0 disponibles
  AVAILABLE_AFTER_BOUNDED_FIX = 53
  NOT_IMPLEMENTED_YET         = 34
  NOT_NEEDED_V2               = 15
ARCHIVOS: approved/src 240 (pre-hide) → 267 (actual); eliminados = 0
```

---

# U · TOP 20 PRODUCT DIFFERENCES (por impacto al usuario)

| # | Qué era | Qué es ahora | Quién/qué lo cambió | ¿Temporal? | ¿Recuperable? | Backend que necesita |
|---|---|---|---|---|---|---|
| 1 | Feed OPIN completo con reacciones y CTA privado | Panel «OPIN todavía no está abierto» | `T-A-01/12` | **Sí** (`HIDE_UNTIL_READY`) | Sí (medio) | 14 ops `opin.*` |
| 2 | Feed Esencias + composer | Panel «Esencias todavía no está abierta» | `T-A-01/12` | Sí | Difícil | contrato nuevo |
| 3 | Envío de soporte | «El envío todavía no está habilitado» | `T-A-12` | Sí | Difícil | contrato de tickets |
| 4 | Nav de 6 ítems con OPIN y Esencias | Nav de 4 | `T-A-01` | Sí | Sí | — |
| 5 | Todo el producto operativo | «Esto todavía no está listo» en casi toda pantalla | `createUnavailablePorts()` | No (0/102) | — | certificación |
| 6 | Edad visible en perfiles | No existe en el modelo | sin doc | No | Difícil | campo `age` |
| 7 | Intereses en búsqueda y edición | Solo nombre/ciudad/bio (el placeholder aún promete intereses) | sin doc | No | Difícil | campo `interests` |
| 8 | Aceptación de cookies | Sin banner ni preferencias ni doc | sin doc | No | Sí | — |
| 9 | Flujo de eliminar cuenta de 4 pasos | Fila «Pendiente» | contrato + sin doc | No | Difícil | `accountDeletion` |
| 10 | Seguridad y sesiones | Fila inerte | semi-doc | No | Difícil | `deviceSessions` |
| 11 | Comentarios recibidos y en perfil público | Pestaña disabled | contrato | No | Difícil | op de comentarios |
| 12 | Chat con reacciones, media y moderación | Sin reacción, adjuntar disabled, sin aviso de moderación | reescritura | No | Difícil | ops nuevas |
| 13 | Registro con comuna/intereses/bio + DOB | Un formulario corto + casilla 18+ | reescritura | No | Difícil | auth/política |
| 14 | Bloques Esencias y «OPIN para ti» en Ahora | Ausentes | `T-A-01` | Sí | Sí | `ahora.getSummary` |
| 15 | «Disponibles ahora» con presencia | Solo si `presence.join` está certificado | `HIDE_UNTIL_CERTIFIED` | **Sí** | Sí (fácil) | `presence.*` |
| 16 | Documentos legales con borrador | «Texto vigente en preparación» en los 4 | owner/content | Sí | Sí | contenido |
| 17 | Asistente que respondía | Responde siempre «todavía no está listo» | owner G4 | Sí | Sí | proveedor |
| 18 | 5 chips en portada (incl. OPIN) | 3 chips | `T-A-03` | Sí | Sí | — |
| 19 | «Novedades» en Ahora | Ausente | sin doc | No | Sí | notifications |
| 20 | Onboarding no existía | 4 pasos nuevos, con normas bloqueada y foto obligatoria | V2 | No (es producto nuevo) | — | onboarding.* |

---

# V · NO CONFUNDIR — CLASIFICACIÓN FINAL

| Estado | Features |
|---|---|
| **`FEATURE_REMOVED`** (no está en el código de `approved`) | Cookies (Q1), PWA install (Q2), Novedades (Q3), índices `/legal`+`/ajustes` (Q4), MatchModal, ReceivedComments, RelationsList, DeleteAccountFlow, Admin, SystemGallery, AccountDeleted, chat media/reactions/moderation |
| **`FEATURE_HIDDEN`** (código o ruta existe, no se ofrece) | OPIN (3 rutas), Esencias (2), Soporte (3), panel de presencia, asistente |
| **`FEATURE_BACKEND_NOT_READY`** (UI honesta, fail-closed) | Chat (salas, privados, solicitudes), Personas, Perfil, Ajustes, Notificaciones, Ahora (continuar, salas), revealing de foto, onboarding |
| **`FEATURE_EXISTS_BUT_UNLINKED`** (ruta viva, sin enlace) | `/opin`, `/opin/$opinId`, `/opin/new`, `/esencias`, `/esencias/$essenceId`, `/soporte`, `/soporte/nuevo`, `/soporte/$ticketId` |

> Las cuatro categorías **no son intercambiables**. Un producto puede estar *oculto* y no *eliminado* (OPIN); *eliminado* y no *oculto* (cookies); *sin backend* y no *rechazado* (chat); o *existir* y no estar *enlazado* (rutas de soporte).

---

# W · LIMITACIONES DECLARADAS

1. **Baseline 2 no es un commit.** Se reconstruyó desde un snapshot sellado por hash, no desde Git. Si el supervisor exige literalmente un SHA de Git, la respuesta es: **no existe y no puede existir con el `.gitignore` actual** (`approved/*`). Esto es un hallazgo P0 de gobernanza, no un fallo de esta auditoría.
2. **La captura visual del estado actual se ejecutó** (§R) sobre servidores locales ya activos, en modo sólo-lectura. Cobertura alcanzada: `/`, `/ahora`, `/opin`, `/esencias`, `/soporte`, `/personas`, `/perfil`, `/chat/salas`. **No cubiertas**: `/chat/*` hilos individuales, `/ajustes/*`, `/notificaciones`, `/incorporacion`, `/u/:id` — su estado se certifica por código y tests, no por captura.
3. **`AGENT_UNILATERAL`** se usa como «sin documento», no como juicio de intención.
4. No se abrió ni se validó el backend vivo; la disponibilidad se tomó del manifiesto de contrato `capabilities.json` (rev `r7-design2-20261022.1`).
5. Los conteos de §T derivan de la lista de features de esta auditoría, explícita en §B/S.

---

# VEREDICTO

**`V2_FULL_ORIGINAL_PRODUCT_VS_CURRENT_DIFF_MAPPED`**

- Los tres estados quedan reconstruidos y comparados: **Magic (2026-10-20)** → **pre-hide (snapshot 2026-10-28 14:55Z)** → **actual (HEAD `f2d9d7d1`)**.
- **0 archivos eliminados**; el producto no se perdió por borrado, sino por **ocultamiento estacionado**, **desconexión de backend** y un puñado de **pérdidas silenciosas** identificadas en §Q.
- **Nada de lo escondido es irrecuperable**: OPIN y presencia son recuperables en cuanto se certifique el backend; Esencias y Soporte exigen contrato nuevo; cookies/PWA/índices son recuperables desde el snapshot.

**Sub-veredicto de gobernanza:** `PRE_HIDE_APPROVED_COMMIT = DOES_NOT_EXIST_IN_GIT`. El frontend canónico nunca estuvo versionado y **solo** puede auditarse/recuperarse por snapshot. Esto debería tratarse como bloqueante de proceso independiente del producto.

*Fin del informe. No se modificó código, no se restauró, no se eliminó, no se ocultó, no se hizo commit ni deploy.*
