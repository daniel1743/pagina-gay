# `V2_ORIGINAL_PROTOTYPE_VS_CURRENT_UI_FORENSIC_AUDIT_R1`

| Campo | Valor |
|---|---|
| `GATE_ID` | `V2_ORIGINAL_PROTOTYPE_VS_CURRENT_UI_FORENSIC_AUDIT_R1` |
| `MODE` | `READ_ONLY_UI_DIFF / NO_IMPLEMENTATION / NO_DEPLOY / NO_BACKEND_MUTATION` |
| `DATE` | 2026-10-28 |
| `BRANCH` | `integrar-cambios` |
| `HEAD` | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` |
| `PHYSICAL_PATH_CURRENT` | `v2-integration/approved` |
| `BASELINE_A` | `v2-integration/reference/magic-approved.zip` · `sha256 a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730` · 133 archivos |
| `BASELINE_B` | `CHACTIVO_RECOVERY_SNAPSHOT_2026-10-28/v2-integration/approved` (testigo de sistema de archivos, **sin commit**) |
| `ORIGINAL_APPROVED_BASELINE_COMMIT` | **`NONE_EXISTS`** — ver §1.2 |
| `CODE_CHANGED` | `NO` |
| `BACKEND_CHANGED` | `NO` |
| `VERIFIER` | `V2_ORIGINAL_PROTOTYPE_VS_CURRENT_UI_FORENSIC_AUDIT_R1_VERIFY.py` · `RESULT = PASS` · `FAILED_CHECKS = NONE` |
| `VERDICT` | **`V2_ORIGINAL_PROTOTYPE_VS_CURRENT_UI_DIFF_MAPPED`** |

Nada se corrigió, nada se restauró, nada se ocultó, nada se desplegó, ningún commit se creó. Este documento sólo mide y atribuye.

---

# 1 · Baselines

## 1.1 A — Prototipo original (fiable)

```
ARTEFACTO     = v2-integration/reference/magic-approved.zip
SHA256        = a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730
SHA256_MATCH  = YES  (coincide con reference/prototype-manifest.json)
ARCHIVOS      = 133 (159 entradas con directorios)
ORIGEN        = C:\Users\Lenovo\Downloads\nueva interfaz de chatectivo.zip (be1118dd-…zip)
PAPEL_DECLARADO = "Visual reference only; providers/fixtures are not runtime authority"
```

El manifiesto lista los 133 archivos uno por uno, así que el inventario de A no es una impresión: es un contrato verificable. Extraído sólo para lectura en un directorio temporal; el zip no se modificó.

## 1.2 B — `approved` antes de los cambios de hide: **no hay commit, y eso es un hallazgo**

El gate pedía localizar el último estado de `v2-integration/approved` anterior a `HIDE_UNTIL_READY` por Git history/blame/log, sin adivinar el commit. La respuesta medida:

```
git ls-files v2-integration            → 0 archivos
git log --all -- v2-integration        → 0 commits
git stash list                         → 1 stash (main: temp-version-json-antes-integracion) — no toca v2-integration
```

**`v2-integration/` no está versionado en absoluto.** No existe commit que buscar: `ORIGINAL_APPROVED_BASELINE_COMMIT = NONE_EXISTS`. No es una laguna del método; es una propiedad del repositorio (ya registrada como riesgo: el frontend canónico no tiene copia en Git y un clon parece completo).

El único testigo conservado de un estado **anterior al hide** es `RECOVERY_COPY_1`:

```
RUTA        = C:\Users\Lenovo\Desktop\proyectos desplegados importante\CHACTIVO_RECOVERY_SNAPSHOT_2026-10-28\v2-integration\approved
SELLO       = 3852F6BF037C48F8D4EB9F10EEAC1149D5DDC7DA0C4E64DFBBC6C11D88B6E31B (verificado sin cambios en el cierre de limpieza de disco)
CONTENIDO   = nav de 6 entradas (Ahora · OPIN · Esencias · Chat · Personas · Perfil)
              /opin con feed real de 174 líneas · /esencias con superficie real
              /ahora con franja de Esencias, tarjeta OPIN y panel «Disponibles ahora»
```

**Precisión obligatoria sobre B:** el snapshot no es el *predecesor inmediato* del hide, es un estado algo anterior —le falta el trabajo SEO de contenido preservado (`src/v2/preserved-content.ts`, rutas regionales), que sí existía cuando se ejecutó la fase P0. La ventana real de cambio se reconstruye por mtime y por los propios informes de gate:

```
VENTANA_HIDE_P0      = 2026-10-28 15:14:31 – 15:47  (-03)   (ResourceView 15:14 · rutas ocultas 15:20 · EligibilityGate 15:45)
VENTANA_SEO_PRESERV  = 2026-10-28 13:54 – 14:45
VENTANA_ACCESIBILIDAD= 2026-10-28 16:33 – 16:45
```

Por eso cada afirmación de este documento se apoya en **dos** fuentes cuando el snapshot no basta: el diff B↔C y el informe del gate que ordenó el cambio.

## 1.3 C — Estado actual

```
RUTA     = v2-integration/approved
BRANCH   = integrar-cambios
HEAD     = f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc
NAV      = 4 entradas (Ahora · Chat · Personas · Perfil)
CAPACIDADES CERTIFICADAS = 0/102 (capabilities.json · remoteCertification: false)
```

## 1.4 Confianza por auditoría

| Auditoría | Contra A | Contra B | Confianza |
|---|---|---|---|
| 1 Navegación | código A + captura B | diff B↔C exacto | `HIGH` |
| 2 `/ahora` | código A | diff B↔C exacto | `HIGH` |
| 3 Rutas | App.tsx de A | inventario de archivos B y C | `HIGH` |
| 4 Landing | código A | diff B↔C + capturas | `HIGH` |
| 5 Features | código A | presencia en C | `MEDIUM` (algunas features de A no tienen equivalente nominal) |
| 6 Cambios de gates | — | informe + mtime + diff | `HIGH` |
| 7 OPIN | código A | diff B↔C | `HIGH` |
| 8 Esencias | **no existe en A** | diff B↔C | `HIGH` |
| 9 Presencia | código A | diff B↔C | `HIGH` |
| 10 Capturas | **no servible** | capturado | `A = NO`, `B/C = YES` |

---

# 2 · Auditoría 1 — Navegación principal

| ELEMENT | ORIGINAL_MAGIC (A) | PRE_HIDE_APPROVED (B) | CURRENT (C) | CHANGE_TYPE | WHEN_CHANGED | WHY_CHANGED | SOURCE |
|---|---|---|---|---|---|---|---|
| Ahora | sí · `/ahora` | sí · `/ahora` | sí · `/ahora` | `UNCHANGED` | — | — | `navItems.ts` A · `AppShell.tsx:21` B · `:23` C |
| OPIN | sí · `/opin` | sí · `/opin` | **no** | `HIDDEN_BY_CODE` (`HIDE_UNTIL_READY`) | 2026-10-28 15:20 (fase P0) | `D-LAUNCH-04` aplicada por derivación; 0/14 operaciones `opin.*` certificadas | `AppShell.tsx` diff B↔C · `V2_PUBLIC_LAUNCH_FRONTEND_P0_IMPLEMENTATION_PHASE1_R1` T-A-01 |
| Esencias | **no existía como entrada** | sí · `/esencias` | **no** | `HIDDEN_BY_CODE` (`HIDE_UNTIL_READY`) | 2026-10-28 15:20 | cero operaciones en el contrato; su sitio es `HIDE_UNTIL_READY` | `CP-HID-02` · roadmap §5 |
| Chat | sí · `/chat` | sí · `/chat/salas` | sí · `/chat/salas` | `UNCHANGED` (destino normalizado a `/chat/salas` en B) | B (reescritura) | — | `App.tsx:69-71` A · `AppShell.tsx:25` C |
| Personas | sí · `/personas` | sí | sí | `UNCHANGED` | — | — | idem |
| Perfil | sí · `/perfil` | sí | sí | `UNCHANGED` | — | — | idem |
| Notificaciones | **nunca fue ítem de nav**; campana + `/notificaciones` | campana | campana | `UNCHANGED` | — | — | `AppShell.tsx:121` A · `NotificationOptIn.tsx:154` C |
| Soporte | **no existía** | no en nav | no en nav; **entrada «Ayuda y soporte» en menú de cuenta** | `NEW_AFTER_ORIGINAL` | B | `V2_SUPPORT_TICKETS…` | `AppShell.tsx` `accountItems` C |
| Admin | sí · `/admin` (moderador) | no | no | `REMOVED_FROM_CODE` | B | sin decisión documentada | `App.tsx:63` A |
| Galería de sistema | sí · `/sistema` (interno) | no | no | `REMOVED_FROM_CODE` | B | interna, sin decisión documentada | `App.tsx:60` A |

**Confirmación expresa que pedía el gate:** el original **sí** tenía `Ahora / OPIN / Chat / Personas / Perfil` — cinco entradas, exactamente las de `src/components/layout/navItems.ts`. **No tenía Esencias.** «Esencias» aparece en el original sólo como `EsenciaRail` *dentro* del feed de OPIN y como el atajo «Intenciones» de la portada; la ruta `/esencias` y su entrada de navegación nacen en `approved`, no en Magic.

**Cuándo y qué retiró cada elemento.** No hay commit que lo retire (§1.2). El retiro de OPIN y Esencias de la nav ocurre en un único cambio de árbol, `AppShell.tsx`, con mtime `2026-10-28 15:20`, documentado en `T-A-01` de la fase P0, y coincide con el diff exacto:

```diff
-type NavId = 'ahora' | 'opin' | 'esencias' | 'chat' | 'personas' | 'perfil';
+type NavId = 'ahora' | 'chat' | 'personas' | 'perfil';
-  { id: 'opin', label: 'OPIN', to: '/opin', icon: MessageSquareQuoteIcon },
-  { id: 'esencias', label: 'Esencias', to: '/esencias', icon: SparklesIcon },
-          <ul className="grid h-[68px] grid-cols-6">
+          <ul className="grid h-[68px] grid-cols-4">
```

---

# 3 · Auditoría 2 — `/ahora`

| BLOQUE | PRESENT_ORIGINAL | PRESENT_CURRENT (código) | VISIBLE_CURRENT | ACTIONABLE_CURRENT | HIDDEN_BY_CODE | REMOVED_FROM_CODE | BACKEND_GATED | OWNER_DECISION | AGENT_CHANGE |
|---|---|---|---|---|---|---|---|---|---|
| Continuar donde ibas | sí (`Ahora.tsx:56`) | sí (`ahora.tsx:91`) | sí | sí (navega a `/chat/*`) | no | no | no | no | no |
| · Solicitudes entrantes | sí (`:75`) | sí (`:100`) | sí | sí | no | no | no | no | no |
| · Chats recientes | sí | sí (`:113`) | sí | sí | no | no | no | no | no |
| Disponibles ahora | sí (`:108`) | **sí** (`ahora.tsx:132`) | **no** | no | **sí** `{presenceCertified && …}` `:225` | no | **sí** `presence.join` | **sí** `PRESENCE_PANEL_P0 = HIDE_UNTIL_CERTIFIED` | fase P0 |
| Esencias (franja) | sí (`:134`) | **no** | no | no | — | **sí** (`EssencesStrip` borrado) | sí (dominio) | **sí** `ESENCIAS_IN_AHORA` | fase P0 |
| OPIN para ti | sí (`:143`) | **no** | no | no | — | **sí** (`OpinSocialCard` + sección borradas) | sí (14 ops) | **sí** `OPIN_IN_AHORA` | fase P0 |
| Salas con conversación | sí (`:157`) | sí (`:165`) | sí | sí (→ `/chat/salas`) | no | no | no | no | no |
| Novedades | sí (`:184`, → `/notificaciones`) | **no** | no | no | — | **sí** | no | **no documentada** | reescritura V2 |
| Destacados / personas / cualquier otro módulo | **no había más** | — | — | — | — | — | — | — | — |

Evidencia visual: `shots/b/ahora-desktop.png` (6 ítems de nav; «Disponibles ahora» con Marina e Ignacio; franja «Esencias»; «OPIN para ti» con tarjetas) frente a `shots/c/ahora-desktop.png` (4 ítems; sólo «Continuar donde ibas» y «Salas con conversación»).

**El caso que hay que registrar con precisión:** `Disponibles ahora` **no fue borrado**. El componente `PeopleSection` sigue en el árbol y sigue teniendo datos cableados a `ahora.getSummary`; lo único que cambió es que su render está detrás de `useCapability('presence.join').allowed`. Quitar ese condicional lo devuelve a la pantalla sin reescribir nada.

**Un detalle que no es del hide:** el chip «Solicitud» conservó su forma pero cambió de token (`bg-accent` → `bg-accent-strong`), por el cierre de accesibilidad AA del 16:33. Es contraste, no producto.

---

# 4 · Auditoría 3 — Rutas

Inventario por árbol de archivos: **A = 21 rutas declaradas** en `App.tsx`; **B = 31 rutas**; **C = 31 rutas + 17 rutas públicas de contenido preservado** (regionales, FAQ, normas, global).

| RUTA | A | B | C | CLASIFICACIÓN CURRENT |
|---|---|---|---|---|
| `/` | sí | sí | sí | `VISIBLE_AND_ACTIVE` |
| `/entrar` | sí | sí | sí | `VISIBLE_AND_ACTIVE` |
| `/crear-cuenta` | sí | sí | sí | `VISIBLE_AND_ACTIVE` |
| `/recuperar` | sí | sí | sí | `VISIBLE_AND_ACTIVE` |
| `/restablecer` | sí | sí | sí | `VISIBLE_AND_ACTIVE` |
| `/legal/:slug` | sí | sí | sí | `VISIBLE_AND_ACTIVE` |
| `/ahora` | sí | sí | sí | `VISIBLE_AND_ACTIVE` (contenido real depende de sesión + backend) |
| `/opin` | sí | sí | sí | `HIDDEN_SURFACE` (`CP-HID-01` · `noindex`) |
| `/opin/new` | sí (composer) | sí | sí | `HIDDEN_SURFACE` |
| `/opin/:opinId` | sí | sí | sí | `HIDDEN_SURFACE` |
| `/esencias` | **no existía** | sí | sí | `HIDDEN_SURFACE` (`CP-HID-02`) |
| `/esencias/:essenceId` | **no** | sí | sí | `HIDDEN_SURFACE` |
| `/soporte` | **no** | sí | sí | `HIDDEN_SURFACE` (`CP-HID-03`) |
| `/soporte/nuevo` | **no** | sí | sí | `HIDDEN_SURFACE` |
| `/soporte/:ticketId` | **no** | sí | sí | `HIDDEN_SURFACE` |
| `/notificaciones` | sí | sí | sí | `VISIBLE_AND_ACTIVE` (sólo por campana) |
| `/chat/salas` | sí (`/chat/:section`) | sí | sí | `VISIBLE_AND_ACTIVE` |
| `/chat/privados` | sí | sí | sí | `VISIBLE_AND_ACTIVE` |
| `/chat/solicitudes` | sí | sí | sí | `VISIBLE_AND_ACTIVE` |
| `/personas` | sí | sí | sí | `VISIBLE_AND_ACTIVE` (acciones inertes) |
| `/perfil` | sí | sí | sí | `VISIBLE_AND_ACTIVE` (pestañas inertes) |
| `/u/:personId` | sí | sí | sí | `VISIBLE_AND_ACTIVE` |
| `/ajustes/:section` | sí (`/ajustes`) | sí | sí | `VISIBLE_AND_ACTIVE` |
| `/incorporacion` | **no** | sí | sí | `VISIBLE_AND_ACTIVE` (gate de elegibilidad) |
| `/incorporacion/foto` | **no** | sí | sí | `VISIBLE_AND_ACTIVE` (`Elegir foto` inerte sin backend) |
| `/auth/callback` | **no** | sí | sí | `VISIBLE_AND_ACTIVE` |
| `/admin` | sí | **no** | **no** | `REMOVED` |
| `/sistema` | sí (interno) | **no** | **no** | `REMOVED` |
| `/cuenta-eliminada` | sí | **no** | **no** | `REMOVED` |
| `/global`, `/santiago`, `/mas-30`, `/faq`, `/normas-comunidad`, `/chat-gay-chile`, `/es`, `/br`, `/mx`, `/ar` y regionales | **no** | **no** | sí | `NOINDEX_ONLY` (contenido V1 preservado, `D-LAUNCH-05`) |

Hechos duros:

- **Entre B y C no se retiró ni una ruta.** Las ocho superficies ocultas conservan su ruta y su `head()`; cambiaron de componente a `HiddenSurface`.
- **Ninguna ruta de A quedó como `PLACEHOLDER` o `REDIRECTED` salvo `/chat` → `/chat/salas`**, que es una normalización de destino, no una retirada.
- **Sin sesión, las superficies ocultas no muestran `CP-HID`**: el gate de elegibilidad responde primero con «Necesitas una cuenta para entrar.» (medido en el build real: `shots/c-public/opin-mobile.png`). La promesa de indisponibilidad sólo la ve alguien con sesión válida o en LOCAL VISUAL QA.

---

# 5 · Auditoría 4 — Home / Landing

| ELEMENTO | ORIGINAL (A) | PRE_HIDE (B) | CURRENT (C) | QUÉ PASÓ |
|---|---|---|---|---|
| H1 | «Conecta, conversa y comparte.» | igual | igual | `UNCHANGED` |
| Subtítulo | «Descubre qué está pasando ahora, quién busca lo mismo que tú y conviértelo en una conversación real.» | eliminado | «Salas en vivo, chat privado y personas reales.» | `REPLACED` por `CP-LAND-02` |
| Atajos de funciones | Chat · OPIN · Personas · Salas en vivo · **Intenciones** | Chat · OPIN · Personas · Salas en vivo · **Esencias** | Chat · Salas en vivo · **Personas** | `DEGRADED` 5→3; OPIN y Esencias retirados; «Intenciones» ya no existe en B ni C |
| CTA sesión | «Iniciar sesión» | «Iniciar sesión» | «Entrar» | `RENAMED` (`CP-LAND-04`) |
| CTA alta | «Crear cuenta» (rosa `accent`) | igual | «Crear cuenta» (`accent-strong`) | `UNCHANGED` en texto, corregido en contraste |
| Bloque de promesas | no existía | no existía | 3 promesas: persona real · foto desenfocada · una cuenta una persona | `NEW` (`CP-LAND-05/06/07`) |
| Aviso cuenta nueva | no | no | «Chactivo es nuevo. Si venías de antes, necesitas crear una cuenta nueva.» + enlace | `NEW` (`CP-LAND-08`) |
| Línea 18+ | «Chat, salas, **OPIN** y perfiles son sólo para personas registradas…» | «Chat, salas, **OPIN** y perfiles…» | «Sólo para mayores de 18 años.» | `REPLACED` — retira la promesa de OPIN |
| Asistente | `AIAdvisor` (mock determinista) | Asistente montado, `fail-closed` | Asistente montado, `fail-closed` | `UNCHANGED` en presencia, `DISABLED_BACKEND_GATED` en respuesta |
| Meta description | «…salas en vivo, OPIN y personas reales con **intereses afines**» | igual | sin OPIN ni «intereses afines»; sale de `public-routes.json` | `REPLACED` (`T-A-02`) |
| Pie legal | Términos · Privacidad · Cookies · Normas · Seguridad + «Preferencias de cookies» | Términos · Privacidad · Normas · Seguridad | Términos · Privacidad · Normas · Seguridad | `REMOVED_FROM_CODE`: **desaparece «Cookies» y su panel de preferencias** |
| Marca en el pie | «© 2026 **Chatactivo**» | «© 2026 Chactivo» | «© 2026 Chactivo» | `RENAMED` |
| Tarjeta OPIN en contenido preservado (`/global`) | no aplica | enlace vivo | tarjeta **inerte** (sin `href`) | `DEGRADED` — única acción real que quedaba |
| Menciones históricas de OPIN en 11 páginas | — | — | se mantienen en texto, `noindex` | `UNCHANGED` por `D-LAUNCH-05` |

Evidencia visual: `shots/b/landing-desktop.png` (5 chips con OPIN y Esencias, «Iniciar sesión», línea 18+ con OPIN) frente a `shots/c/landing-desktop.png` y `shots/c-public/landing-mobile.png` (3 chips, «Entrar», tres promesas, tarjeta «Chactivo es nuevo»).

---

# 6 · Auditoría 5 — Inventario de features

Inventario autoritativo: **29 filas con identificador estable**. Un solo token de clasificación por fila, para que los contadores se puedan recalcular desde la tabla y no desde la prosa. La tabla de §12.1 usa exactamente estos mismos identificadores.

| ID | FEATURE | CLASIFICACIÓN | DÓNDE ESTÁ HOY |
|---|---|---|---|
| `F01` | OPIN (feed, detalle, alta, comentarios, likes, reacciones, favoritos, compartir) | `ORIGINAL_BUT_HIDDEN` | 14 ops `opin.*` + `opin.reply`, **todas `available: false`**; 3 rutas con `HiddenSurface` |
| `F02` | Esencias como riel y atajo del prototipo | `ORIGINAL_BUT_HIDDEN` | en A sólo existía dentro del feed OPIN y como chip «Intenciones»; hoy sin anuncio |
| `F03` | Presencia / «Disponibles ahora» | `ORIGINAL_BUT_DISABLED` | `presence.join/heartbeat/leave` sin certificar; panel conservado y no renderizado |
| `F04` | Salas públicas | `ORIGINAL_AND_PRESENT` | `/chat/salas` + `rooms.list` |
| `F05` | Chat privado y solicitudes | `ORIGINAL_BUT_BACKEND_MISSING` | superficie y hilos presentes; envío real `privateChat.*`/`requests.*` sin certificar |
| `F06` | Personas (lista, filtros, búsqueda) | `ORIGINAL_AND_PRESENT` | `/personas`; `people.list` |
| `F07` | Acciones de relación: chat directo, interés mutuo, favorito, seguir | `ORIGINAL_BUT_DISABLED` | botones `disabled` con `title="Pendiente de habilitación"` (`personas.tsx:112,135,136`) |
| `F08` | Perfil propio (fotos, ajustes, privacidad) | `ORIGINAL_AND_PRESENT` | `/perfil`, `/ajustes/$section` |
| `F09` | Pestañas Comentarios · Mis OPIN · Reacciones | `ORIGINAL_BUT_DISABLED` | `TABS` con `ready: false` (`perfil.tsx:23-25`) |
| `F10` | Perfil público ajeno | `ORIGINAL_AND_PRESENT` | `/u/$personId` |
| `F11` | Reveal de foto (solicitar, aceptar, revocar) | `ORIGINAL_BUT_BACKEND_MISSING` | `photo.*` (12 ops) sin certificar; `RevealRequests.tsx` |
| `F12` | Subida de foto | `ORIGINAL_BUT_BACKEND_MISSING` | `PhotoPipeline.tsx`; «Elegir foto» inerte |
| `F13` | Reportar / bloquear | `ORIGINAL_BUT_BACKEND_MISSING` | `SafetyActions.tsx`; `safety.*` sin certificar |
| `F14` | Notificaciones (página + campana) | `ORIGINAL_AND_PRESENT` | `/notificaciones`, `notifications.*` |
| `F15` | Preferencias de notificación | `ORIGINAL_AND_PRESENT` | `/ajustes/notificaciones` |
| `F16` | Bloque «Novedades» de `/ahora` | `ORIGINAL_BUT_REMOVED` | sin equivalente |
| `F17` | Asistente de portada | `ORIGINAL_BUT_BACKEND_MISSING` | `Assistant.tsx` + `proposals/assistant.ts`, G4 fail-closed |
| `F18` | Consentimiento de cookies (banner + preferencias) | `ORIGINAL_BUT_REMOVED` | **0 referencias de producto en C** |
| `F19` | Instalación PWA (prompt) | `ORIGINAL_BUT_REMOVED` | sin componente; el manifest existe |
| `F20` | Panel de administración | `ORIGINAL_BUT_REMOVED` | — |
| `F21` | Galería de sistema `/sistema` | `ORIGINAL_BUT_REMOVED` | — |
| `F22` | Pestaña «Relaciones» del perfil | `ORIGINAL_BUT_REMOVED` | sustituida por «Reacciones» |
| `F23` | Álbum de fotos | `NEW_AFTER_ORIGINAL` | `AlbumPanel.tsx`, `socialAlbum` |
| `F24` | Acuses de mensaje | `NEW_AFTER_ORIGINAL` | `MessageReceipts.tsx` |
| `F25` | Drawer de participantes | `NEW_AFTER_ORIGINAL` | `ParticipantsDrawer.tsx` |
| `F26` | Incorporación / onboarding (edad, normas, foto) | `NEW_AFTER_ORIGINAL` | `/incorporacion`, `/incorporacion/foto` |
| `F27` | Soporte humano | `NEW_AFTER_ORIGINAL` | `proposals/support.ts` (6 ops propuestas, **fuera del contrato**), 3 rutas ocultas |
| `F28` | Esencias como superficie propia (`/esencias`) | `NEW_AFTER_ORIGINAL` | `proposals/essences.ts`, 2 rutas ocultas |
| `F29` | Superficies públicas preservadas de V1 (SEO) | `NEW_AFTER_ORIGINAL` | 17 rutas `noindex` |

Vocabulario y correspondencia con los cuatro contadores:

| Token | Significado | Contador |
|---|---|---|
| `ORIGINAL_AND_PRESENT` | la superficie existe y hace lo mismo que en A | `UNCHANGED` |
| `ORIGINAL_BUT_HIDDEN` | se retiró de la vista por decisión; la ruta sigue viva y el código se puede recuperar | `TEMPORARILY_HIDDEN` |
| `ORIGINAL_BUT_DISABLED` | el control está visible y `disabled` | `DISABLED_BACKEND_GATED` |
| `ORIGINAL_BUT_BACKEND_MISSING` | la superficie está, su operación no existe en el backend | `DISABLED_BACKEND_GATED` |
| `ORIGINAL_BUT_REMOVED` | no queda código ni ruta en el árbol | `REMOVED_OR_LOST` |
| `NEW_AFTER_ORIGINAL` | no viene del prototipo | `NEW_FEATURES` |

No hay ninguna fila `REPLACED_OR_RENAMED`: los renombrados del prototipo (subtítulo de portada, «Iniciar sesión»→«Entrar», «Intenciones»→«Esencias») ocurren **dentro** de features que siguen clasificadas en una de las seis categorías, y se detallan en §5 y §7.

**Búsqueda global:** no existía en A ni existe en C. No es fila: no hay diferencia que registrar.

---

# 7 · Auditoría 6 — Cambios introducidos por los gates recientes

## 7.1 Inventario de archivos tocados

`diff -ru` entre B y C: **56 archivos modificados**, **21 archivos nuevos**, **0 eliminados**. Los nuevos incluyen `HiddenSurface.tsx`, `PreservedPage.tsx`, `preserved-content.ts`, las 17 rutas SEO, `hidden-surfaces.test.tsx`, `legacy-routes.*`, `public-routes.json` y `verify-release-indexability.mjs`.

| GATE | VENTANA | ARCHIVOS | QUÉ HIZO |
|---|---|---|---|
| `…FRONTEND_P0_IMPLEMENTATION_PHASE1_R1` | 15:14 – 15:47 | 12 tareas `T-A-*` (§7.2) | nav a 4, portada nueva, auth V1, foto, incorporación, 8 superficies ocultas |
| `…VISUAL_AND_HIDDEN_SURFACE_ACCEPTANCE_R1` | ~16:10 | `PreservedPage.tsx` | tarjeta `/opin` de `/global` pasa de enlace a `div` inerte |
| `…ACCESSIBILITY_AND_DISABLED_STATE_CLOSURE_R1` | 16:33 – 16:45 | `styles.css`, `ui/*`, `AppShell`, `ahora`, `perfil`, `personas`, `ChatParts`, `index.tsx` | contraste AA: `fg-subtle`→`fg-muted`, `accent`→`accent-strong`; títulos de OPIN/Esencias diferidos |

## 7.2 Cambios de la fase P0, uno por uno

`OWNER_EXPLICIT_DECISION` aquí significa **decisión del owner de ocultar**, no de eliminar. Por eso convive sin contradicción con `OWNER_EXPLICIT_REMOVALS = 0` en §12.2: no hay ninguna decisión del owner que retire una feature del producto, sólo reglas que la mantienen apagada hasta que exista backend.

| FILE | LINES / COMPONENT | BEFORE | AFTER | INTENT | VISIBLE_EFFECT | ATRIBUCIÓN |
|---|---|---|---|---|---|---|
| `layout/AppShell.tsx` | `NAV`, `activeNav`, `grid-cols-6` | 6 entradas | 4 entradas | quitar OPIN y Esencias de la nav | la nav pierde dos ítems; móvil pasa de 6 a 4 columnas | `OWNER_EXPLICIT_DECISION` (`D-LAUNCH-04`) ejecutada por supervisor |
| `routes/_app/ahora.tsx` | `EssencesStrip` | componente completo | **borrado** | no anunciar Esencias | desaparece la franja | `OWNER_EXPLICIT_DECISION` (`ESENCIAS_IN_AHORA`) |
| `routes/_app/ahora.tsx` | `OpinSocialCard` + sección «OPIN para ti» | tarjetas con contenido | **borrado** | no anunciar OPIN | desaparece la sección | `OWNER_EXPLICIT_DECISION` (`OPIN_IN_AHORA`) |
| `routes/_app/ahora.tsx` | `PeopleSection` | render directo | `{presenceCertified && …}` | no inventar presencia | desaparece «Disponibles ahora» | `OWNER_EXPLICIT_DECISION` (`PRESENCE_PANEL_P0`) |
| `routes/_app/opin/{index,new,$opinId}.tsx` | archivo completo | feed/detalle/composer reales (174 líneas el feed) | `HiddenSurface` (20 líneas) | ruta viva, promesa retirada | panel `CP-HID-01` | `OWNER_EXPLICIT_DECISION` por derivación (`D-LAUNCH-04`) |
| `routes/_app/esencias/{index,$essenceId}.tsx` | archivo completo | superficie real | `HiddenSurface` | idem | `CP-HID-02` | idem |
| `routes/_app/soporte/*` | archivo completo | `SupportHome`/`SupportNew`/`SupportThread` montados | `HiddenSurface` | no fingir un canal | `CP-HID-03`, sin formulario | supervisor (`F-11`/`T-A-12`) |
| `components/v2/HiddenSurface.tsx` | archivo nuevo | — | panel con 2 salidas reales | que la ruta guardada no sea un callejón | nuevo componente | `SUPERVISOR_DECISION` |
| `components/v2/ResourceView.tsx` | mapa de códigos | mensajes técnicos | `CP-NS-07/08`, `CP-LOG-07` | estados honestos | cambia el texto de todo error | `SUPERVISOR_DECISION` (`T-A-06`) |
| `components/v2/EligibilityGate.tsx` | cuatro vistas | una vista | CP-NS-01/03/08 | toda salida es real | gates con dos acciones | `SUPERVISOR_DECISION` (`T-A-07`) |
| `routes/incorporacion/index.tsx` | checklist | «Tres pasos» | «Cuatro pasos» + casilla de normas | reflejar el paso añadido | una palabra distinta del literal aprobado | `AGENT_INTERPRETATION` (desviación declarada en §4 del gate) |
| `routes/index.tsx` | atajos, subtítulo, 18+, CTA | 5 chips, «Iniciar sesión», línea con OPIN | 3 chips, «Entrar», promesas, aviso cuenta nueva | portada del lanzamiento | cambio visible grande | `SUPERVISOR_DECISION` (`T-A-03`) |
| `components/v2/PreservedPage.tsx` | tarjeta OPIN de `/global` | `<a href="/opin">` | `<div>` inerte | quitar la última navegación pública a una superficie apagada | la tarjeta se ve igual, no se puede pulsar | `SUPERVISOR_DECISION` (gate de aceptación) |
| `src/styles.css`, `ui/*`, `AppShell`, `ahora`, `perfil`, `personas` | tokens de color | `fg-subtle`, `accent` | `fg-muted`, `accent-strong` | AA | cambios de color imperceptibles como producto | `SUPERVISOR_DECISION` (gate de accesibilidad) |

## 7.3 Efectos que no ordenó ningún gate

| FILE | BEFORE | AFTER | NATURALEZA |
|---|---|---|---|
| `routes/_app/ahora.tsx` | bloque «Novedades» con enlace a `/notificaciones` | sin bloque | `UNINTENDED_SIDE_EFFECT` de la reescritura V2; ninguna decisión lo menciona |
| Landing | atajo «Intenciones» | atajo «Esencias» (B) → ninguno (C) | `AGENT_INTERPRETATION` en la reescritura |
| Landing / pie | «Cookies» + «Preferencias de cookies» | ausente desde B | `UNINTENDED_SIDE_EFFECT` |
| Toda la app | `components/legal/CookieBanner.tsx`, `CookiePreferences.tsx` | no existen | `UNINTENDED_SIDE_EFFECT` |
| Toda la app | `components/pwa/InstallPrompt.tsx` | no existe | `UNINTENDED_SIDE_EFFECT` |
| `/perfil` | pestaña «Relaciones» | pestaña «Reacciones» | `AGENT_INTERPRETATION` |

**Regla que el gate pedía respetar y aquí se respeta:** nada de lo anterior se registra como «el owner quiere eliminar esta feature». OPIN, Esencias, Soporte y presencia se registran como `TEMPORARILY_HIDDEN_FOR_LAUNCH`, porque la evidencia disponible son reglas de ocultamiento (`HIDE_UNTIL_READY`, `HIDE_UNTIL_CERTIFIED`) y ninguna de eliminación definitiva.

---

# 8 · Auditoría 7 — OPIN

```
OPIN_CODE_PRESENT        = PARTIAL   (rutas y contrato sí; UI del feed sólo en RECOVERY_COPY_1)
OPIN_ROUTE_PRESENT       = YES       (3 rutas: /opin, /opin/new, /opin/:opinId)
OPIN_NAV_PRESENT         = NO
OPIN_AHORA_PRESENT       = NO        (sección borrada)
OPIN_LANDING_PRESENT     = NO        (chip retirado; meta sin OPIN)
OPIN_BACKEND_READY       = NO        (14 ops `opin.*` + `opin.reply` + `realtime.opin`, todas `available: false`)
OPIN_RESTORE_COMPLEXITY  = MEDIUM    (UI recuperable de un testigo; backend no existe)
```

**Qué sigue existiendo**

- Rutas: las tres, respondiendo `CP-HID-01` con dos salidas reales.
- Contrato: `opin.list/get/create/update/setState/remove/listComments/addComment/removeComment/setLike/setReaction/setFavorite/listFavorites/shareIntent` + `opin.reply`.
- Componentes: `OpinActions.tsx` (huérfano: **cero importaciones** fuera de tests).
- Datos ficticios: `src/qa/fixtures.ts` (un chat de QA dice «…lo que dijiste en OPIN»); sólo con LOCAL VISUAL QA en dev.
- Contenido histórico: 11 páginas preservadas mencionan OPIN en texto, sin enlace; la tarjeta de `/global` quedó inerte.

**Qué se borró de verdad**

- `EssencesStrip` y `OpinSocialCard` en `/ahora`.
- El feed completo (filtros, chips, composer guiado, tarjetas) en `/opin`; el detalle y el alta. **No hay pre-imagen en el repositorio**: el único testigo es `RECOVERY_COPY_1`.
- La pestaña «Mis OPIN» de `/perfil` no se borró: quedó `ready: false`, visible y deshabilitada.
- `SupportNew.tsx:118` y `:119` conservan `<Link to="/opin">` y `<Link to="/esencias">`, y `OpinActions.tsx` conserva otro a `/opin`: **código muerto**, ninguno de esos componentes se monta (verificado: cero importaciones fuera de tests). No son navegación viva; son letra pequeña que espera a que alguien los reutilice.

**Qué haría falta para volver a mostrarla**

1. Certificar `opin.*` (hoy 0/102 capacidades). Sin eso, mostrarla es prometer lo que no hay.
2. Restaurar la UI: recuperable de `RECOVERY_COPY_1` (`src/routes/_app/opin/index.tsx`, 174 líneas) y adaptarla a las cuatro superficies que ya cambiaron (nav, portada, `/ahora`, meta).
3. Decidir los títulos de documento (`OPIN_ESENCIAS_TITLES = DEFER_UNTIL_FEATURE_REOPEN`, gate de accesibilidad).
4. Retirar el chip «Mis OPIN» deshabilitado o dejarlo listo.

---

# 9 · Auditoría 8 — Esencias

```
ESENCIAS_CODE_PRESENT    = PARTIAL   (proposal + componente huérfano + rutas placeholder)
ESENCIAS_ROUTE_PRESENT   = YES       (2 rutas)
ESENCIAS_NAV_PRESENT     = NO
ESENCIAS_AHORA_PRESENT   = NO
ESENCIAS_LANDING_PRESENT = NO
ESENCIAS_BACKEND_READY   = NO        (no existe contrato: `essences` no está en capabilities.json)
ESENCIAS_RESTORE_COMPLEXITY = HIGH   (código sí; contrato no)
```

**Hecho que conviene no perder:** Esencias **no formaba parte del prototipo original**. En Magic existen (a) `EsenciaRail` como riel dentro del feed de OPIN y (b) el atajo de portada llamado «Intenciones», descrito literalmente como «Elige qué buscas al publicar un OPIN y encuentra a quien busca lo mismo… no es un producto separado». La ruta `/esencias`, su entrada de nav y su superficie propia nacen en `approved` durante la reescritura V2.

Por tanto la retirada de Esencias no borra una feature del prototipo: **revierte una feature que V2 añadió y nunca llegó a tener contrato**. `proposals/essences.ts` lo dice con todas las letras: «Estos tipos y nombres NO son contrato backend aprobado, ni RPCs, ni endpoints».

Estado actual: `Essences.tsx` existe y sólo lo importan tests; `proposals/essences.ts` sigue completo; las dos rutas responden `CP-HID-02`.

---

# 10 · Auditoría 9 — Presencia

| Campo | Resultado |
|---|---|
| Componente original | `src/pages/Ahora.tsx` → `SectionHeader "Disponibles ahora"` + `src/utils/presence.ts` (utilidades de estado en línea) |
| Componente actual | `PeopleSection` en `routes/_app/ahora.tsx:130`, íntegro, con `PresenceAvatar` |
| Datos requeridos | `presence.join` · `presence.heartbeat` · `presence.leave` (3 ops, `available: false`) + `people.list` para la lista y `persona.presence` en el VM |
| Implementación actual | render condicionado: `const presenceCertified = useCapability('presence.join').allowed;` (`:196`) y `{presenceCertified && <PeopleSection …/>}` (`:225`) |
| Razón exacta del ocultamiento | `PRESENCE_PANEL_P0 = HIDE_UNTIL_CERTIFIED` — un estado «en línea» inventado sería exactamente la promesa que el lanzamiento retira (comentario en el propio código) |
| Dependencia backend | certificar las 3 operaciones y la proyección de presencia en `people.list`; hoy `0/102` |
| Coste de restauración una vez certificado | **muy bajo**: quitar un booleano. Sin rediseño, sin copy nuevo, sin tocar la nav. El panel ya está en el grid y ya consume `ahora.getSummary` |
| Matiz jurídico ya decidido | `DM-17`: «decidir si se recoge aunque no se muestre. **Recomendación: no recoger**» → si se restaura, revisar qué se persiste |

**No se asume ocultamiento definitivo:** la regla es `HIDE_UNTIL_CERTIFIED`, es decir temporal por definición.

---

# 11 · Auditoría 10 — Capturas

## 11.1 Método

- Chrome headless por **CDP** (no `--window-size`), `Emulation.setDeviceMetricsOverride` a **1440 × 900** y **390 × 844** (dpr 2 en móvil).
- Servidores: **C** en `http://localhost:4390` (build fail-closed) y, para superficies autenticadas, `vite dev` en `:4400` con `VITE_LOCAL_VISUAL_QA=true` (doble cerradura DEV+flag, `sessionStorage.chactivo.local-visual-qa=active`, insignia «QA VISUAL LOCAL» visible en cada captura).
- **B**: copia de `RECOVERY_COPY_1` servida en `:4401` con el mismo árbol y el mismo flag. La copia se hizo en `C:\tmp\b-serve`; el snapshot original no se tocó.
- **A: no se pudo servir.** El zip no trae `node_modules` y su stack (React Router 6 + Tailwind 3) no es compatible con el de `approved`; instalarlo exigiría red y alteraría el baseline. Se declara como límite, no se simula.

## 11.2 Inventario

| Superficie | ORIGINAL (A) | PRE_HIDE (B) | CURRENT (C) |
|---|---|---|---|
| Landing | `NOT_SERVABLE` | `shots/b/landing-{desktop,mobile}.png` | `shots/c/landing-desktop.png` · `shots/c-public/landing-mobile.png` |
| Ahora | `NOT_SERVABLE` | `shots/b/ahora-{desktop,mobile}.png` | `shots/c/ahora-{desktop,mobile}.png` |
| Chat | `NOT_SERVABLE` | `shots/b/chat-{desktop,mobile}.png` | `shots/c/chat-{desktop,mobile}.png` |
| Personas | `NOT_SERVABLE` | `shots/b/personas-{desktop,mobile}.png` | `shots/c/personas-{desktop,mobile}.png` |
| Perfil | `NOT_SERVABLE` | `shots/b/perfil-{desktop,mobile}.png` | `shots/c/perfil-{desktop,mobile}.png` |
| OPIN | `NOT_SERVABLE` | `shots/b/opin-{desktop,mobile}.png` (feed real) | `shots/c/opin-{desktop,mobile}.png` (`CP-HID-01`) · `shots/c-public/opin-mobile.png` (auth gate) |
| Esencias | — (no existía) | `shots/b/esencias-{desktop,mobile}.png` | `shots/c/esencias-{desktop,mobile}.png` (`CP-HID-02`) · `shots/c-public/esencias-mobile.png` |
| Soporte | — (no existía) | — (no capturado) | `shots/c/soporte-desktop.png` · `shots/c-public/soporte-mobile.png` |
| Entrar | `NOT_SERVABLE` | — | `shots/c/entrar-desktop.png` |

Ninguna imagen se editó. Los PNG conservan su tamaño original: **cero desbordes horizontales** medidos (`scrollWidth − clientWidth = 0`) en todas las capturas.

## 11.3 Lo que las capturas prueban y lo que no

- **Prueban:** la nav de B tiene seis entradas y la de C cuatro; B muestra «Disponibles ahora», «Esencias» y «OPIN para ti» en `/ahora` y C no; B sirve un feed OPIN real y C un panel de indisponibilidad; la portada pierde dos chips y gana tres promesas.
- **No prueban:** nada contra el prototipo Magic (A no se sirvió), ni el tamaño relativo de los cambios A→B, que es una reescritura completa, no un ajuste.

---

# 12 · Salida ejecutiva

## 12.1 Tabla feature por feature

Mismos `F-ID` y mismo orden que §6. La columna «Responsable/causa» sólo nombra algo cuando existe un documento o un comentario de código que lo diga; cuando no, escribe `sin decisión documentada`.

| ID | Feature/surface | Original (A) | Current (C) | Qué pasó | Responsable / causa | ¿Se puede recuperar? |
|---|---|---|---|---|---|---|
| `F01` | OPIN | sí | panel `CP-HID-01` | oculto; UI de página borrada | `D-LAUNCH-04` + 0 ops certificadas | sí: UI desde `RECOVERY_COPY_1`; backend no |
| `F02` | Esencias (riel + atajo) | sí, dentro de OPIN | no | oculto | `HIDE_UNTIL_READY` | sí: riel recuperable; el atajo es copy |
| `F03` | Disponibles ahora | sí | código presente, no renderizado | gated por capacidad | `PRESENCE_PANEL_P0` | sí: quitar un booleano; backend no |
| `F04` | Salas con conversación | sí | sí | sin cambio | — | n/a |
| `F05` | Chat privado | sí | sí, envío gated | superficie intacta | backend | sí, con backend |
| `F06` | Personas (lista/filtros) | sí | sí | sin cambio | — | n/a |
| `F07` | Acciones de Personas | sí | deshabilitadas | gated | `requests.*`/`people.*` | sí, con backend |
| `F08` | Perfil (fotos/ajustes) | sí | sí | sin cambio | — | n/a |
| `F09` | Pestañas del perfil | parcial | deshabilitadas | gated | backend | sí, con backend |
| `F10` | Perfil público | sí | sí | sin cambio | — | n/a |
| `F11` | Reveal de foto | sí | UI sí, backend no | gated | `photo.*` | sí, con backend |
| `F12` | Subida de foto | sí | UI sí, backend no | gated | `photo.*` | sí, con backend |
| `F13` | Reportar / bloquear | sí | UI sí, backend no | gated | `safety.*` | sí, con backend |
| `F14` | Notificaciones | sí | sí | sin cambio | — | n/a |
| `F15` | Preferencias de notificación | sí | sí | sin cambio | — | n/a |
| `F16` | Novedades de `/ahora` | sí | no | eliminado | sin decisión documentada | sí: componente trivial |
| `F17` | Asistente | sí (mock) | sí, apagado | fail-closed | G4 | sí, con endpoint |
| `F18` | Consentimiento de cookies | sí | no | eliminado | sin decisión documentada | sí: desde `RECOVERY_COPY_1`; **obligación legal** |
| `F19` | Prompt de instalación PWA | sí | no | eliminado | sin decisión documentada | sí: componente autocontenido |
| `F20` | Panel admin | sí | no | eliminado | sin decisión documentada | sí: desde `RECOVERY_COPY_1`; exige `staff_memberships` |
| `F21` | Galería `/sistema` | sí | no | eliminado | sin decisión documentada | sí; interno, sin valor de lanzamiento |
| `F22` | Pestaña «Relaciones» | sí | no | sustituida por «Reacciones» | sin decisión documentada | sí: desde `RECOVERY_COPY_1` |
| `F23` | Álbum de fotos | no | sí | nuevo | V2 | n/a |
| `F24` | Acuses de mensaje | no | sí | nuevo | V2 | n/a |
| `F25` | Drawer de participantes | no | sí | nuevo | V2 | n/a |
| `F26` | Incorporación (edad/normas/foto) | no | sí | nuevo | fase P0 | n/a |
| `F27` | Soporte | no | panel `CP-HID-03` | nuevo y oculto | sin contrato (`proposals/support.ts`) | código propuesta; sin backend |
| `F28` | Esencias como superficie | no | panel `CP-HID-02` | nuevo y oculto | sin contrato (`proposals/essences.ts`) | código propuesta; sin backend |
| `F29` | 17 rutas públicas preservadas | no | sí | nuevo | `D-LAUNCH-05` | n/a |

## 12.2 Contadores

Calculados sobre los `F-ID` de §6, no sobre la prosa. Verificado con `V2_ORIGINAL_PROTOTYPE_VS_CURRENT_UI_FORENSIC_AUDIT_R1_VERIFY.py` (declarado contra calculado); las capturas y los enlaces muertos se **miden en disco**, no se declaran a mano.

```
ORIGINAL_FEATURES_TOTAL          = 22
UNCHANGED                        = 6
TEMPORARILY_HIDDEN               = 2
DISABLED_BACKEND_GATED           = 8
REMOVED_OR_LOST                  = 6
REPLACED_OR_RENAMED              = 0
NEW_FEATURES                     = 7

OWNER_EXPLICIT_REMOVALS          = 0
SUPERVISOR_DIRECTED_HIDES        = 3
AGENT_UNILATERAL_REMOVALS        = 6
UNEXPLAINED_DIFFERENCES          = 7

HIDDEN_FEATURES_WITH_ROUTE       = 2
HIDDEN_ROUTES                    = 8
DEAD_COMPONENTS_LINKING_TO_HIDDEN = 6
DEAD_LINKS_TO_HIDDEN_SURFACES    = 13
PUBLIC_ROUTES_LINKING_TO_HIDDEN_RENDERED = 0
SCREENSHOTS_CAPTURED             = 33
SCREENSHOTS_ORIGINAL_AVAILABLE   = 0
```

Cierre de la partición: `6 + 2 + 8 + 6 = 22` = `ORIGINAL_FEATURES_TOTAL`. `NEW_FEATURES = 7` queda fuera del total porque no viene del prototipo.

Definiciones, para que ningún número sea interpretable de dos maneras:

- **`TEMPORARILY_HIDDEN = 2`** son OPIN y Esencias, las dos únicas features del prototipo retiradas de la vista. Es un número bajo a propósito: el resto de la retirada es «gated», no «oculta». La franja de Esencias y la tarjeta OPIN de `/ahora` no suman filas aparte porque son parte de `F01` y `F02`.
- **`SUPERVISOR_DIRECTED_HIDES = 3`**: `F01`, `F02` y `F27` — las tres cuyo ocultamiento ordena un gate con nombre y fecha.
- **`AGENT_UNILATERAL_REMOVALS = 6`**: `F16`, `F18`, `F19`, `F20`, `F21`, `F22`. «Unilateral» significa **sin orden documentada**, no necesariamente sin motivo.
- **`UNEXPLAINED_DIFFERENCES = 7`**: las seis anteriores más el atajo de portada «Intenciones» → «Esencias», que es interpretación de la reescritura y no está ordenado por nadie.
- **`OWNER_EXPLICIT_REMOVALS = 0`** es el hallazgo, no un descuido: **ningún retiro definitivo tiene decisión del owner registrada**. Las decisiones que existen son de ocultamiento (`D-LAUNCH-04`, `HIDE_UNTIL_READY`, `PRESENCE_PANEL_P0`).
- **`DEAD_COMPONENTS_LINKING_TO_HIDDEN = 6`** y **`DEAD_LINKS_TO_HIDDEN_SURFACES = 13`**: **cinco archivos sin ningún consumidor** —`Essences.tsx` (3), `OpinActions.tsx` (1), `Support.tsx` (2), `SupportNew.tsx` (4), `SupportThread.tsx` (2)— **más un export muerto dentro de un archivo vivo**: `OpinCard` en `views.tsx` (1), que nadie importa aunque `views.tsx` sí se monte. Por eso **`PUBLIC_ROUTES_LINKING_TO_HIDDEN_RENDERED = 0`**: hoy ninguna pantalla pública ofrece una salida pulsable hacia una superficie apagada. Es un número que puede cambiar sin querer el día que alguien reutilice esos componentes.

## 12.3 Dónde está cada cosa, para poder decidir

| Si Daniel decide… | Dónde se toca | Coste |
|---|---|---|
| volver a anunciar OPIN | `AppShell.tsx` NAV + `/ahora` + portada + meta | UI media; **backend no existe** |
| volver a mostrar «Disponibles ahora» | `ahora.tsx:196` y `:225` | quitar un booleano; **backend no existe** |
| volver a mostrar Esencias | `AppShell.tsx` + `/ahora` + `/esencias` | UI media; **sin contrato** |
| reactivar Soporte | 3 rutas + `proposals/support.ts` | **sin contrato** |
| recuperar el consentimiento de cookies | crear componente (no hay pre-imagen en el repo; sí en `RECOVERY_COPY_1`) | medio, y es obligación legal, no estética |
| recuperar el feed OPIN tal cual era | `RECOVERY_COPY_1` → `src/routes/_app/opin/` | bajo en UI, alto en backend |

---

# 13 · Límites de este documento

1. **B no tiene commit.** `ORIGINAL_APPROVED_BASELINE_COMMIT = NONE_EXISTS` y el testigo es un snapshot de sistema de archivos sellado, no una referencia de Git. Cualquier afirmación «esto cambió en el commit X» sería falsa.
2. **A no se sirvió.** El prototipo original se audita por código y manifiesto, no por píxeles. No hay comparativa visual A↔C.
3. **La reescritura V2 no se audita línea por línea.** A→B es un cambio de stack completo; este documento clasifica *features*, no diferencias de implementación.
4. **«Sin explicación» significa sin documento**, no necesariamente sin motivo. Las cinco pérdidas y la pestaña Relaciones pueden haber sido decisiones razonables que nunca se escribieron.
5. No se juzgó si cada cambio fue bueno o malo. No se restauró nada. No se creó ningún commit.
6. **El verificador no puede comprobar lo que no está en disco.** `SUPERVISOR_DIRECTED_HIDES`, `AGENT_UNILATERAL_REMOVALS`, `UNEXPLAINED_DIFFERENCES` y `HIDDEN_ROUTES` se contrastan contra su definición escrita, no contra una medición; son los cuatro números de este informe que dependen de una lectura humana del historial, y precisamente por eso el historial que falta (§1.2) duele.

---

**Veredicto: `V2_ORIGINAL_PROTOTYPE_VS_CURRENT_UI_DIFF_MAPPED`**

El baseline original es fiable (zip + SHA-256 + manifiesto de 133 archivos), por lo que **no** aplica `V2_ORIGINAL_PROTOTYPE_BASELINE_AMBIGUOUS`. La ambigüedad que sí existe es de otra naturaleza y queda declarada: **el estado intermedio no está en Git**.

Después de este informe, el trabajo se detiene.
