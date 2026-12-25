# `V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_R1`

| Campo | Valor |
|---|---|
| `GATE_ID` | `V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_R1` |
| `MODE` | `INDEPENDENT_READ_ONLY_REVIEW / NO_IMPLEMENTATION` |
| `DATE` | 2026-10-28 |
| `AUTORIDAD_DE_ENTRADA` | Ninguna. Este documento **no** reutiliza el inventario de `V2_ORIGINAL_PROTOTYPE_VS_CURRENT_UI_FORENSIC_AUDIT_R1`; se deriva de Git, del zip, de los dos árboles y de los gates. |
| `CODE_CHANGED` | `NO` |
| `VERDICT` | **`V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_READY`** |

Regla que gobierna todo el documento: **un ocultamiento no es una eliminación.** `HIDE_UNTIL_READY` y `HIDE_UNTIL_CERTIFIED` describen superficies que siguen existiendo; se cuentan aparte de lo perdido.

---

# 1 · Baseline, establecido de forma independiente

## 1.1 `MAGIC_BASELINE`

```
ARTEFACTO        = v2-integration/reference/magic-approved.zip
SHA256_MEDIDO    = a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730
SHA256_MANIFIESTO= a7c9e788e96c133a1fad6ce8c0be1655af36cb4df7300e45215fc02ece17a730   → COINCIDE
ARCHIVOS_LISTADOS= 133
ARCHIVOS_EXTRAIDOS= 111 (.ts/.tsx)
ORIGEN           = referencia visual; el manifiesto lo declara "Visual reference only"
SERVIBLE         = NO (sin dependencias; stack distinto de `approved`)
```

## 1.2 `PRE_HIDE_APPROVED_COMMIT` — **no existe**

Medido, no heredado:

```
git ls-files v2-integration        → 0 archivos
git rev-list --all -- v2-integration → 0 commits
HEAD                                → f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc
BRANCH                              → integrar-cambios
```

`PRE_HIDE_APPROVED_COMMIT = NONE_EXISTS`. No es un fallo de búsqueda: **`v2-integration/` nunca estuvo versionado**. Cualquier afirmación del tipo «se cambió en el commit X» sería inventada.

Sustituto medido: `CHACTIVO_RECOVERY_SNAPSHOT_2026-10-28/v2-integration/approved`, que contiene `HiddenSurface.tsx` ausente, `/opin` con 174 líneas de feed real y nav de 6 entradas. **Es anterior al hide y posterior a la reescritura, pero no es un commit**; se usa como testigo, con esa advertencia.

## 1.3 `CURRENT_HEAD`

`f2d9d7d1…` en `integrar-cambios`, árbol `v2-integration/approved`, 0/102 capacidades certificadas.

## 1.4 Verificación de que el testigo es realmente pre-hide

| Comprobación | Snapshot | Actual |
|---|---|---|
| `src/routes` archivos | 32 (29 rutas + 2 layouts + README) | 50 (47 rutas + 2 layouts + README) |
| `components/v2/HiddenSurface.tsx` | ausente | presente |
| `routes/_app/opin/index.tsx` | 174 líneas | 20 líneas |
| nav | 6 entradas | 4 entradas |
| `components/v2/PreservedPage.tsx` | ausente | presente |

Además, el diff entre ambos árboles **no elimina ni un archivo**: 0 entradas `Only in` del lado del snapshot, 52 archivos modificados, 19 entradas nuevas en el actual. Todo lo que «desapareció» desapareció **dentro** de archivos que siguen existiendo, salvo lo que ya no estaba antes del hide.

---

# 2 · Inventario de rutas

| Conjunto | Fuente | Total |
|---|---|---|
| Magic (A) | `src/App.tsx`, 22 `path` + `*` | **22** |
| Pre-hide (B) | archivos de ruta menos `__root`/`_app`/`README` | **29** |
| Actual (C) | archivos de ruta menos `__root`/`_app`/`README` | **47** |

```
ORIGINAL_ROUTES_TOTAL = 22
CURRENT_ROUTES_TOTAL  = 47
ROUTES_REMOVED        = 5
ROUTES_UNLINKED       = 8
ROUTES_HIDDEN         = 8
ROUTES_NEW            = 27
```

**Rutas eliminadas (5), una a una:**

| Ruta A | Estado | Evidencia |
|---|---|---|
| `/admin` | eliminada | sin archivo en B ni en C |
| `/sistema` | eliminada | sin archivo en B ni en C |
| `/cuenta-eliminada` | eliminada | sin archivo en B ni en C |
| `/legal` (índice) | eliminada | en C sólo existe `legal/$slug.tsx` |
| `/ajustes` (índice) | eliminada | en C sólo existe `ajustes/$section.tsx` |

Las dos últimas son índices que se pliegan en una ruta con parámetro; las tres primeras son superficies de producto que ya no existen.

**Rutas reestructuradas, no perdidas:** `/chat`, `/chat/:section` y `/chat/:section/:threadId` de Magic corresponden en C a `/chat` (redirección a `/chat/salas`), `/chat/salas`, `/chat/salas/:threadId`, `/chat/privados`, `/chat/privados/:threadId` y `/chat/solicitudes`. Misma función, distinta URL.

**Rutas ocultas (8):** `_app/opin/{index,new,$opinId}`, `_app/esencias/{index,$essenceId}`, `_app/soporte/{index,nuevo,$ticketId}` — las ocho existen, responden, y muestran un panel de no disponibilidad con dos salidas reales.

**Rutas nuevas (27):** 18 de contenido preservado (`santiago`, `mas-30`, `global`, `faq`, `normas-comunidad`, `chat-gay-chile`, `es/*`, `mx/*`, `ar/*`, `br/*`), 8 de producto (`/opin/new`, `/esencias`, `/esencias/:id`, `/soporte`, `/soporte/nuevo`, `/soporte/:id`, `/incorporacion`, `/incorporacion/foto`) y 1 técnica (`/auth/callback`). La redirección `/chat` cuenta como ruta transportada, no como nueva.

**Ninguna ruta de Magic quedó sin contenido por accidente:** las 5 eliminadas están listadas arriba y ninguna tiene redirección.

---

# 3 · Inventario de navegación

| Elemento | Magic | Pre-hide | Actual | Cambio |
|---|---|---|---|---|
| Ahora | sí `/ahora` | sí | sí | sin cambio |
| OPIN | **sí** `/opin` | sí | **no** | retirado de nav; ruta viva, oculta |
| Esencias | **no existía** | sí | **no** | añadida en V2 y retirada; ruta viva, oculta |
| Chat | sí `/chat` | sí `/chat/salas` | sí | destino normalizado |
| Personas | sí | sí | sí | sin cambio |
| Perfil | sí | sí | sí | sin cambio |
| Notificaciones | **nunca fue ítem**; campana + dropdown | campana | campana | sin cambio |
| Soporte | **no existía** | no en nav | no en nav; entrada en menú de cuenta | nuevo, oculto |
| Admin | sí `/admin` (en menú) | no | no | eliminado |
| Ajustes | entrada de menú de cuenta | menú | menú (4 secciones) | reducido |

Evidencia directa de la nav de Magic (`src/components/layout/navItems.ts`):

```ts
export interface NavItem {
  id: 'ahora' | 'opin' | 'chat' | 'personas' | 'perfil';
```

**La unión de tipos cierra en cinco.** No hay Esencias, no hay Soporte, no hay Notificaciones como ítem. En Magic, «Esencias» sólo existe como `EsenciaRail` dentro del feed OPIN y como el atajo «Intenciones» de la portada, con el comentario literal: *«"Intenciones" explica un concepto dentro de OPIN — no es un producto separado.»*

---

# 4 · Inventario de features originales

Derivado de las 14 páginas de Magic y de los componentes que cada una importa, no de listas previas. Estado actual medido en C.

| ID | Feature original | Evidencia en Magic | Estado actual |
|---|---|---|---|
| `G01` | Portada pública (hero, subtítulo, atajos, asistente, aviso 18+, pie legal) | `pages/Landing.tsx`; hoy rediseñada | `PRESENT` |
| `G02` | Asistente de portada | `landing/AIAdvisor.tsx` | `BACKEND_GATED` |
| `G03` | Atajos de funciones | `landing/CapabilityList.tsx` (5); hoy 3 | `PRESENT` |
| `G04` | Gate de autenticación modal | `landing/AuthGateModal.tsx`; hoy por ruta | `PRESENT` |
| `G05` | Alta de cuenta | `pages/auth` | `PRESENT` |
| `G06` | Entrar / recuperar / restablecer | `pages/auth` | `PRESENT` |
| `G07` | Ahora · Continuar donde ibas | `Ahora.tsx:56` | `PRESENT` |
| `G08` | Ahora · Disponibles ahora | `Ahora.tsx:108` | `HIDDEN` |
| `G09` | Ahora · Esencias (rail) | `Ahora.tsx:134` | `HIDDEN` |
| `G10` | Ahora · OPIN para ti | `Ahora.tsx:143` | `HIDDEN` |
| `G11` | Ahora · Salas con conversación | `Ahora.tsx:157` | `PRESENT` |
| `G12` | Ahora · Novedades | `Ahora.tsx:184` | `REMOVED` |
| `G13` | OPIN feed | `pages/OpinFeed.tsx` | `HIDDEN` |
| `G14` | OPIN detalle + comentarios + reacciones + favoritos | `pages/OpinDetail.tsx` | `HIDDEN` |
| `G15` | OPIN composer | `opin/OPINComposer.tsx` | `HIDDEN` |
| `G16` | Chat salas, hilos y participantes | `pages/Chat.tsx` | `PRESENT` |
| `G17` | Chat privado + solicitudes + solicitar privado | `chat/*` | `BACKEND_GATED` |
| `G18` | Personas (lista, filtros, tarjetas) | `pages/Personas.tsx` | `PRESENT` |
| `G19` | Interés mutuo + acciones de relación | `personas/MatchModal.tsx` | `BACKEND_GATED` |
| `G20` | Perfil propio: fotos y edición | `profile/PhotoManager.tsx` | `PRESENT` |
| `G21` | Perfil público | `pages/PublicProfile.tsx` | `PRESENT` |
| `G22` | Pestañas del perfil (comentarios, relaciones, mis OPIN) | `OwnProfile.tsx` | `BACKEND_GATED` |
| `G23` | Ajustes: privacidad, notificaciones, apariencia, bloqueos | `pages/Settings.tsx` | `PRESENT` |
| `G24` | Seguridad y verificación · Eliminar cuenta (flujo + ruta) | `settings/DeleteAccountFlow.tsx` | `PLACEHOLDER` |
| `G25` | Notificaciones (página + desplegable) | `NotificationsDropdown.tsx` | `PRESENT` |
| `G26` | Reportar / bloquear | `safety/ReportWizard.tsx`, `BlockDialogs.tsx` | `BACKEND_GATED` |
| `G27` | Subida de foto y media | `media/MediaUploader.tsx` | `BACKEND_GATED` |
| `G28` | Páginas legales | `pages/Legal.tsx` | `PRESENT` |
| `G29` | Consentimiento de cookies (banner + preferencias) | `legal/CookieBanner.tsx` | `REMOVED` |
| `G30` | Instalación PWA (prompt) | `pwa/InstallPrompt.tsx` | `REMOVED` |
| `G31` | Panel de administración | `pages/Admin.tsx` | `REMOVED` |
| `G32` | Galería de sistema | `pages/SystemGallery.tsx` | `REMOVED` |

`FEATURES_ORIGINAL = 32`. `PLACEHOLDER` agrupa lo que se muestra pero no hace nada y no depende de una capacidad con nombre: dos filas de ajuste inertes con la etiqueta «Pendiente» y una ruta de eliminación de cuenta que ya no existe.

**Dos features que Magic NO tenía y hoy existen** (no entran en el total): Soporte (oculto, sin contrato), e Incorporación (activa). Y las 18 rutas SEO preservadas, que tampoco son features del prototipo.

---

# 5 · Auditoría de los cambios recientes

## 5.1 Qué cambió en cada gate

| Gate | Cambios de producto | Verificación |
|---|---|---|
| `…IMPLEMENTATION_PHASE1_R1` | `T-A-01` nav 6→4 · `T-A-02` metas · `T-A-03` portada · `T-A-06` ResourceView · `T-A-07` EligibilityGate · `T-A-08` incorporación · `T-A-12` ocho rutas ocultas | diff B↔C: 52 archivos; `AppShell.tsx` nav, `index.tsx`, `ahora.tsx`, 8 rutas con `HiddenSurface` |
| `…VISUAL_AND_HIDDEN_SURFACE_ACCEPTANCE_R1` | tarjeta OPIN de `/global` pasa de enlace a inerte | `PreservedPage.tsx:35` `HIDDEN_SURFACES = new Set(['/opin','/esencias'])`, render en `<div>` |
| `…ACCESSIBILITY_AND_DISABLED_STATE_CLOSURE_R1` | sólo contraste | 23 archivos de presentación; ningún cambio de contrato, datos ni copy |

## 5.2 Clasificación de cada cambio

Vocabulario del gate: `OWNER_EXPLICIT` · `SUPERVISOR_DIRECTED` · `AGENT_INTERPRETATION` · `UNEXPLAINED`. Añado la separación pedida en §9: ninguno de los cambios de la fase P0 está nombrado por el owner; **todos** invocan una regla suya, `D-LAUNCH-04` («una ruta visible que no pueda cumplir su promesa no se anuncia»), y es el supervisor quien la aplica.

| ID | Cambio | Clase |
|---|---|---|
| `C01` | Nav: OPIN fuera | `SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT` |
| `C02` | Nav: Esencias fuera | `SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT` |
| `C03` | `/ahora`: franja Esencias fuera | `SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT` |
| `C04` | `/ahora`: tarjeta OPIN fuera | `SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT` |
| `C05` | `/ahora`: presencia tras `useCapability` | `SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT` |
| `C06` | 8 rutas → panel de no disponibilidad | `SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT` |
| `C07` | Portada: atajos 5→3 | `SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT` |
| `C08` | Portada: subtítulo sustituido | `SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT` |
| `C09` | Portada: «Iniciar sesión»→«Entrar» | `SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT` |
| `C10` | Portada: tres promesas + aviso de cuenta nueva | `SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT` |
| `C11` | Aviso 18+: se retira la mención a OPIN | `SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT` |
| `C12` | Meta description: sin OPIN ni «intereses afines» | `SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT` |
| `C13` | `/global`: tarjeta OPIN inerte | `SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT` |
| `C14` | Incorporación: «Tres pasos»→«Cuatro pasos» | `AGENT_INTERPRETATION` (desviación declarada en el gate) |
| `C15` | Nav rejilla 6→4 columnas | `SUPERVISOR_DIRECTED` (mecánico) |
| `C16` | Contraste AA: `fg-subtle`→`fg-muted`, `accent`→`accent-strong` | `SUPERVISOR_DIRECTED` (accesibilidad) |
| `C17` | Consentimiento de cookies eliminado | `AGENT_UNILATERAL` |
| `C18` | Prompt de instalación PWA eliminado | `AGENT_UNILATERAL` |
| `C19` | Bloque «Novedades» de `/ahora` eliminado | `AGENT_UNILATERAL` |
| `C20` | `/admin` eliminado | `AGENT_UNILATERAL` |
| `C21` | `/sistema` eliminado | `AGENT_UNILATERAL` |
| `C22` | Eliminar cuenta: ruta eliminada y fila inerte | `AGENT_UNILATERAL` |
| `C23` | Índices `/legal` y `/ajustes` eliminados | `AGENT_UNILATERAL` |
| `C24` | Pestaña «Relaciones» sustituida por «Reacciones» | `AGENT_UNILATERAL` |
| `C25` | Atajo «Intenciones» → «Esencias» en la reescritura | `UNEXPLAINED` |
| `C26` | Chat reestructurado de `/:section` a rutas propias | `UNEXPLAINED` (arquitectura, sin pérdida) |

`C19`–`C24` y `C17`–`C18` ocurren **antes** de la ventana de hide (2026-10-28 15:14–15:47): son de la reescritura V2, y no hay documento que las ordene.

---

# 6 · OPIN

**Clasificación: `HIDDEN` + `UNLINKED` + `BACKEND_GATED` (las tres, en ese orden de causa).**

| Evidencia | Medición |
|---|---|
| Rutas | 3 (`/opin`, `/opin/new`, `/opin/:opinId`), todas presentes |
| Qué renderizan | `HiddenSurface` con «OPIN todavía no está abierto.» y dos salidas (`/chat/salas`, `/`) |
| Código de producto superviviente | `views.tsx` → `OpinCard`, `CommentItem`, `AuthorLine`; `OpinActions.tsx` completo, **sin consumidor** |
| Código de página | borrado: el feed de 174 líneas sólo existe en el snapshot |
| Anuncio | 0: fuera de nav, fuera de portada, fuera de `/ahora`, fuera de meta, tarjeta de `/global` inerte |
| Contrato backend | 14 operaciones `opin.*` + `opin.reply` + `realtime.opin`, todas `available: false` |
| Enlaces vivos entrantes | 0 (los de `SupportNew` y `OpinActions` están en componentes sin consumidor) |
| Enlaces inertes | 1 (`preserved-content.ts:85`, filtrado por `HIDDEN_SURFACES`) |

No está **removido**: la ruta responde, el contrato la nombra y el componente se puede recomponer. Tampoco está simplemente oculto: sin certificación, ni siquiera restaurando la UI funcionaría.

---

# 7 · Esencias

**Clasificación: `HIDDEN` + `UNLINKED`, y en el prototipo original `NO_EXISTÍA_COMO_FEATURE`.**

| Evidencia | Medición |
|---|---|
| En Magic | sin ruta; `opin/EsenciaRail.tsx` dentro del feed; atajo «Intenciones» |
| Rutas actuales | 2 (`/esencias`, `/esencias/:essenceId`), ambas presentes |
| Superficie pre-hide | real: `EssenceComposerSection` + `EssenceFeed` con `WithRules` |
| Componentes supervivientes | `components/v2/Essences.tsx` intacto, **sin consumidor** |
| Contrato | **ninguno**: `essences` no aparece en `capabilities.json`; `proposals/essences.ts` se declara a sí mismo no-contrato |
| Enlaces inertes | 1 en contenido preservado |

Es el único caso donde la regla «ocultar no es perder» se queda corta: aquí lo oculto **nunca existió fuera de `approved`**. No hay pérdida respecto al prototipo; hay una feature de V2 aparcada antes de tener contrato.

---

# 8 · Presencia

**Clasificación: `BACKEND_GATED` (oculto por capacidad, no por decisión de producto).**

| Evidencia | Medición |
|---|---|
| Original | `Ahora.tsx:108` «Disponibles ahora» + `presence` en utilidades |
| Actual | `PeopleSection` íntegro en `ahora.tsx:130`, título «Disponibles ahora» |
| Condición de render | `const presenceCertified = useCapability('presence.join').allowed;` (`:196`) y `{presenceCertified && …}` (`:225`) |
| Valor hoy | `false` — 0/102 capacidades certificadas |
| Backend | `presence.join`, `presence.heartbeat`, `presence.leave`, todas `available: false` |
| Coste de restauración | quitar el condicional; sin rediseño, sin copy, sin nav |
| Efecto secundario ya decidido | `DM-17`: no recoger presencia si no se muestra (recomendación) |

Es la diferencia entre las tres ocultas: OPIN y Esencias se ocultaron **porque** no tienen backend; aquí el panel se ocultó **para no inventar** el estado que el backend no puede dar.

---

# 9 · Cambios sin autorización explícita

Dos listas separadas, como pidió el gate.

## 9.1 `SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT` — 13

`C01`–`C13`. Catorce archivos de producto tocados entre 15:14 y 15:47. Ninguno lleva firma del owner. Todos invocan `D-LAUNCH-04`, que **sí** es una decisión del owner, pero es una **regla general**, no una instrucción sobre OPIN, Esencias, presencia, portada o metas. La aplicación de una regla a un caso concreto la hizo el supervisor, y así queda registrado.

Matiz que conviene ver: documentos posteriores (`V2_PUBLIC_LAUNCH_LEGAL_CONTENT_BRIEF_R1.md:8`, `…MASTER_BLOCKER_REGISTRY_R1.md:279`) llaman «decisiones del owner ya cerradas» a `OPIN_IN_AHORA`, `ESENCIAS_IN_AHORA` y `PRESENCE_PANEL_P0`. En el repositorio **no hay artefacto previo donde el owner las nombre**; la etiqueta aparece en documentos de supervisor. Por eso no las cuento como `OWNER_EXPLICIT`.

## 9.2 `PRODUCT_CHANGES_WITHOUT_EXPLICIT_DECISION` — 8

`C17`–`C24`, todos de la reescritura V2, todos sin gate y sin decisión:

| Cambio | Qué se perdió de verdad | Impacto |
|---|---|---|
| `C17` cookies | banner + panel de preferencias | **legal**, no cosmético |
| `C18` PWA | prompt de instalación | menor |
| `C19` Novedades | bloque de `/ahora` con enlace a notificaciones | menor |
| `C20` admin | panel completo | interno |
| `C21` `/sistema` | galería interna | interno |
| `C22` eliminar cuenta | flujo, ruta y periodo de gracia | **producto y legal** |
| `C23` índices legales/ajustes | dos índices | menor |
| `C24` pestaña Relaciones | pestaña del perfil | menor |

## 9.3 `UNKNOWN` — 2

`C25` (atajo «Intenciones» → «Esencias») y `C26` (reestructuración de rutas de chat). El primero cambia el significado de un atajo sin documento; el segundo no pierde nada. No los llamo no autorizados: los llamo sin explicación escrita.

---

# 10 · Recuperabilidad

| Elemento perdido | Desde Git | Desde Magic | Desde snapshot | Requiere reimplementar | Requiere backend |
|---|---|---|---|---|---|
| OPIN feed / detalle / composer | `NO` | sí (otro stack) | **sí, exacto** | no | **sí** (14 ops) |
| Esencias (riel y superficie) | `NO` | sólo el riel | sí | superficie sí | **sí, contrato nuevo** |
| Presencia | `NO` | sí | sí | no | **sí** (3 ops) |
| Novedades (`C19`) | `NO` | sí | no | trivial | no |
| Cookies (`C17`) | `NO` | sí | **sí** | no | no |
| PWA (`C18`) | `NO` | sí | no | no | no |
| Admin (`C20`) | `NO` | sí | no | sí | **sí** (`staff_memberships`) |
| `/sistema` (`C21`) | `NO` | sí | no | no | no |
| Eliminar cuenta (`C22`) | `NO` | sí | no | sí | **sí** |
| Pestaña Relaciones (`C24`) | `NO` | sí | no | sí | **sí** |

`RECOVERABLE_FROM_GIT = 0` para todo, sin excepción, porque `v2-integration` no está versionado. El snapshot es el único testigo exacto del estado pre-hide, y sólo cubre lo que existía en `approved`: no devuelve nada de Admin, `/sistema`, cookies ni PWA, que se perdieron **antes**.

---

# 11 · Contadores

```
FEATURES_ORIGINAL  = 32
FEATURES_CURRENT   = 26
PRESENT            = 14
HIDDEN             = 6
REMOVED            = 5
UNLINKED           = 6
BACKEND_GATED      = 6
PLACEHOLDER        = 1
SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT = 13
AGENT_UNILATERAL   = 8
PRODUCT_CHANGES_WITHOUT_EXPLICIT_DECISION = 8
AGENT_INTERPRETATION = 1
UNKNOWN            = 2

ORIGINAL_ROUTES_TOTAL  = 22
PRE_HIDE_ROUTES_TOTAL  = 29
CURRENT_ROUTES_TOTAL   = 47
ROUTES_CARRIED         = 20   (14 idénticas + 6 que reestructuran el chat)
ROUTES_REMOVED         = 5
ROUTES_UNLINKED        = 8
ROUTES_HIDDEN          = 8
ROUTES_NEW             = 27   (47 − 20)
RECOVERABLE_FROM_GIT   = 0
```

Cierre de rutas: `20 + 27 = 47` = `CURRENT_ROUTES_TOTAL`. De las 22 rutas de Magic, 5 desaparecen y quedan 17; de esas 17, **14 conservan su destino** y **3 son las de chat** (`/chat`, `/chat/:section`, `/chat/:section/:threadId`), que hoy se sirven como **6** rutas concretas: `14 + 6 = 20`.

Cierre: `PRESENT 14 + HIDDEN 6 + BACKEND_GATED 6 + PLACEHOLDER 1 + REMOVED 5 = 32` = `FEATURES_ORIGINAL`, y `FEATURES_CURRENT = 32 − 5 − 1 = 26`.

## 11.1 Las cuatro conclusiones que importan

1. **No se perdió tanto como se teme, pero lo perdido importa.** 26 de 32 features existen. De las 5 eliminadas, dos son internas (admin, `/sistema`), una es un prompt opcional (PWA) y **dos son obligaciones**: consentimiento de cookies y eliminación de cuenta.
2. **Ninguna de las 5 eliminaciones tiene decisión del owner.** Ninguna de las 13 ocultaciones tiene instrucción nominada del owner. El owner escribió una regla; el supervisor la aplicó a trece sitios.
3. **El único testigo exacto del estado pre-hide no está en Git.** Si el snapshot se pierde, OPIN feed sólo queda en un zip con otro stack.
4. **Esencias no es una pérdida del prototipo.** Es una feature que V2 añadió, anunció y aparcó sin contrato. Contarla como pérdida inflaría el daño.

---

# 12 · Límites

1. El baseline pre-hide **no es un commit**; es un snapshot de sistema de archivos. No se puede fechar por historial, sólo por contenido y mtime.
2. Magic no se ejecutó: se auditó por código. No hay comparación visual A↔C (ver el informe de UI, que sí capturó B↔C).
3. `AGENT_UNILATERAL` significa **sin documento**, no necesariamente sin motivo. Las ocho pueden haber sido decisiones razonables no escritas.
4. No se juzgó el mérito de ningún cambio. No se restauró ni se modificó nada.

---

**Veredicto: `V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_READY`**

Después de este informe, el trabajo se detiene.
