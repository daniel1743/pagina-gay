# V2_ACCOUNT_DELETION_LEGAL_SETTINGS_FRONTEND_RECONCILIATION_R1

**Rol:** AGENTE 1 CIAN — FRONTEND V2 / UX / ACCESIBILIDAD / ROUTING
**Fecha:** 2026-10-29
**Alcance ejecutado:** frontend V2 exclusivamente. Cero SQL, cero backend, cero Production, cero Firebase, cero mutación de Supabase.

---

## 0. Pre-flight (declarado antes de tocar nada)

| Dato | Valor |
|---|---|
| RUTA FÍSICA EXACTA | `C:\Users\Lenovo\Desktop\proyectos desplegados importante\gay chat\v2-integration\approved` |
| BRANCH | `integrar-cambios` |
| HEAD | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` |
| `CANONICAL_FRONTEND` | **`v2-integration/approved`** — confirmado expresamente |
| `ROOT_SRC_LEGACY_NOT_TOUCHED` | **YES** — `git status --porcelain -- src` en la raíz da 23 `M`, exactamente el baseline previo al gate, más 11 `??` preexistentes; ninguna de mis ediciones vive ahí |
| Versionado del frontend canónico | `git ls-files v2-integration` = **0 archivos**: `v2-integration/approved/*` está ignorado (`v2-integration/.gitignore:7`), así que este delta **no aparece en Git** y se entrega como árbol de trabajo + evidencia |

Archivos tocados (todos dentro del frontend canónico, todos ya en el árbol de trabajo):

1. `src/routes/_app/ajustes/$section.tsx`
2. `src/components/v2/ui/FormControls.tsx`
3. `src/routes/_app/perfil.tsx`
4. `src/components/v2/notifications/NotificationOptIn.tsx`
5. `src/review/shims/capabilities.ts`
6. `src/review/screens.ts`
7. `src/test/settings-legal-reconciliation.test.tsx` (nuevo)
8. `evidence/account-legal-settings-r1/capture.mjs` (nuevo)

---

## 1. Veredictos

```
ACCOUNT_DELETION_FRONTEND_CLASSIFICATION = ACCOUNT_DELETION_FRONTEND_MISSING
ACCOUNT_DELETION_FRONTEND                = ACCOUNT_DELETION_FRONTEND_BLOCKED

LEGAL_SETTINGS_FRONTEND                  = LEGAL_SETTINGS_FRONTEND_RECONCILED
```

- **Eliminación de cuenta — `BLOCKED`.** No hay superficie que integrar: no existe ruta, ni flujo, ni estado, ni operación en el contrato. El manifiesto de ingeniería, que es la autoridad, clasifica `accountDeletion` como `NOT_NEEDED_V2` (`src/contracts/capabilities.json`, grupo `excluded`, `reasonCode: UNSUPPORTED`). No construí un flujo ni una ruta terminal: cualquier pantalla de "tu cuenta fue eliminada" sin productor sería una promesa sin operación detrás, justo lo que este gate prohíbe.
- **Legal y ajustes — `RECONCILED`.** Todas las superficies quedan inventariadas y clasificadas contra una decisión documentada (manifiesto o prototipo), la navegación no tiene enlaces rotos ni callejones sin salida, y los estados fail-closed dicen su motivo. **Dependencia abierta, no frontend:** los tres documentos legales están vacíos por decisión legal pendiente (ya registrada como bloqueante P0 en `chactivo-copy-pack-p0.md` y `chactivo-legal-owner-decisions.md`), no por un defecto de interfaz.

---

## 2. Método y evidencia base

- **Frontend canónico** (49 rutas, `createFileRoute` + `privateHead`/`publicHead`).
- **Prototipo autoritativo**: `v2-integration/reference/magic-approved.zip` → `src/pages/SystemPages.tsx` (`AccountDeleted`), `src/components/settings/DeleteAccountFlow.tsx` (4 pasos `warning | consequences | reauth | confirm`), `src/pages/Settings.tsx` (5 secciones con `cuenta` y `seguridad`), `src/components/profile/RelationsList.tsx`, `src/App.tsx` (rutas `/cuenta-eliminada`, `/legal` → `/legal/terminos`, `/sistema` tras flag `internalGallery`).
- **Manifiesto de capacidades** (`src/contracts/capabilities.json`, revisión `r7-design2-20261022.1`, gate `CLOSED_AF2_OWNER_CAPTURE_2026-10-20`): **102 operaciones, 0 con `available: true`**; 34 `NOT_IMPLEMENTED_YET`, 53 `AVAILABLE_AFTER_BOUNDED_FIX`, 15 `NOT_NEEDED_V2`. Es la única fuente que puede declarar que una superficie existe sin engañar.
- **Medición real del DOM** por CDP sobre el Visual Review Harness sirviendo el router real (`http://127.0.0.1:4390/__review`), no lectura de código.

### 2.1. Instrumento nuevo: el harness ahora puede mostrar el mundo apagado

El harness certificaba **todo** (`src/review/shims/capabilities.ts`), así que sólo sabía fotografiar un estado que ninguna persona ve. Le añadí `?deny=<op1,op2>` / `?deny=all`: esas operaciones quedan **tal cual el manifiesto real**. Con eso la evidencia de este gate es el estado fail-closed verdadero, no una maqueta. Sigue siendo sólo-dev, sin ruta de producción, sin bypass de auth: sólo puede *quitar* capacidades, nunca añadirlas.

---

## 3. Tabla maestra

`CURRENT_STATE` usa el vocabulario del gate: `PRESENT_AND_VALID` · `PRESENT_BUT_INCOMPLETE` · `HIDDEN` · `REMOVED` · `OWNER_DECISION_REQUIRED` · `BACKEND_BLOCKED` · `NOT_NEEDED_V2`.

| SURFACE | CURRENT_STATE | EVIDENCE | FRONTEND_GAP | BACKEND_DEPENDENCY | OWNER_DECISION_NEEDED | ACTION_TAKEN | FINAL_STATE |
|---|---|---|---|---|---|---|---|
| `/cuenta-eliminada` | `REMOVED` | No existe archivo de ruta; `src/routes/` tiene 49 rutas y ninguna es esa. Prototipo: `SystemPages.tsx` → `AccountDeleted`, ruta pública en `App.tsx`. | Falta la página terminal del recorrido (H1, copy, dos salidas). | Ninguna para la página en sí; su productor (la eliminación) no existe. | No | **Ninguna.** Añadirla sin productor sería una pantalla que afirma un hecho que no puede ocurrir. | `REMOVED` — documentado como superficie pendiente de la decisión de §5.1 |
| Entrada "Eliminar cuenta" en `/perfil` | `PRESENT_BUT_INCOMPLETE` | `perfil.tsx:144` (`{ label: 'Eliminar cuenta', hint: 'Periodo de gracia y datos', danger: true }`, sin `section`) → `perfil.tsx:166-173` fila no interactiva + chip "Pendiente". Sonda real: `{"label":"Eliminar cuenta","interactive":false,"pending":true}`. | Ninguno de accesibilidad tras el arreglo. Queda el copy: "Periodo de gracia y datos" describe un mecanismo que el manifiesto no promete. | `accountDeletion` = `NOT_NEEDED_V2` | **Sí** — §5.1 y §5.2 | Quitado `aria-disabled` inválido del `div`; el estado lo dice el texto. Copy **sin tocar** (decisión legal sobre retención). | `OWNER_DECISION_REQUIRED` |
| Flujo de solicitud (registro → confirmaciones → re-auth) | `REMOVED` | Prototipo `DeleteAccountFlow.tsx` (4 pasos, `scheduleDeletion()` + `DELETION_GRACE_DAYS`). Contrato: 0 operaciones de eliminación; `AuthSession` (`models.ts`) no tiene estado de baja. | Todo el flujo. | **No certificado y no previsto**: no hay operación en `ports.ts`. | **Sí** — si la eliminación entra en V2 (§5.1) | **Ninguna.** Construirlo sería inventar backend. | `BACKEND_BLOCKED` |
| Estado pendiente (periodo de gracia + "Cancelar eliminación") | `REMOVED` | Prototipo `Settings.tsx` → `AccountSection` con `deletionDate` y cancelación. Contrato: sin campo de estado de baja. | Toda la superficie. | Ninguno posible sin operación de baja. | **Sí** — §5.1 (la ventana de gracia es una decisión de retención) | Ninguna. | `OWNER_DECISION_REQUIRED` |
| Estado completado | `REMOVED` | Depende de `/cuenta-eliminada` (fila 1). | Página terminal. | — | No | Ninguna. | Ver fila 1 |
| Estado de error | `REMOVED` | Sin flujo no hay error representable. | — | — | No | Ninguna. | `BACKEND_BLOCKED` |
| Navegación tras eliminación / tras logout | `PRESENT_AND_VALID` (logout) / `REMOVED` (eliminación) | `AppShell.tsx` menú de cuenta: "Cerrar sesión" con `disabled: !canSignOut`, y en éxito `bumpScope()` + `navigate({to:'/entrar', replace:true})`; en fallo toast honesto "Cerrar sesión estará disponible cuando se habilite el acceso.". Tras eliminación: no hay destino que navegar. | Ninguno tras logout. | `auth.signOut` = `AVAILABLE_AFTER_BOUNDED_FIX` | No | Ninguna (ya correcto). | `PRESENT_AND_VALID` (logout) |
| `/ajustes` (índice) | `REMOVED` | No hay `src/routes/_app/ajustes/index.tsx`; `route-coverage.test.tsx` afirma `/ajustes` = 404 **a propósito**. Ningún enlace del sitio apunta a `/ajustes` (grep `to="/ajustes"` = 0). | Ninguno: no es un CTA roto, es una decisión de diseño. | — | No | Ninguna. | `NOT_NEEDED_V2` |
| `/ajustes/privacidad` | `PRESENT_AND_VALID` | `$section.tsx:14` `SECTIONS`; `ResourceView` sobre `preferences.get`; 3 `Switch`. Con `?deny=preferences.updatePrivacy` la sonda devuelve `{"switches":3,"disabled":3,"everySwitchDescribes":true}`. Sin certificar `preferences.get`: `{"switches":0,"text":"Esto todavía no está listo..."}`. | **Corregido:** tres interruptores apagados sin motivo, sin `aria-describedby`. | `preferences.get`, `preferences.updatePrivacy` = `AVAILABLE_AFTER_BOUNDED_FIX` | No | Nota honesta + `aria-describedby` en los tres (ver §4.1). | `PRESENT_AND_VALID` |
| `/ajustes/notificaciones` | `PRESENT_AND_VALID` | `NotificationSettings` (permiso real del navegador + 13 categorías de `NOTIFICATION_CATEGORIES`, preparadas y no editables). Sonda: `{"ariaDisabled":0,"note":true,…}` — cero elementos anunciados como control apagado. | **Corregido:** `aria-disabled` inválido en cada `li`. | `notificationPreferences.read/update` = `NOT_IMPLEMENTED_YET`; entrega push inexistente y declarada | No | Retirado `aria-disabled`; el párrafo ya explica el estado. | `PRESENT_AND_VALID` |
| `/ajustes/bloqueos` | `PRESENT_AND_VALID` | `$section.tsx:46-53`; `ResourceView` + `WithRules` (`app.getRules`, nunca límite fijo) + `BlockAction`/`safety.unblock`. | Ninguno. | `safety.listBlocked`, `safety.unblock` | No | Ninguna. | `BACKEND_BLOCKED` (dependencia) / UI correcta |
| `/ajustes/apariencia` | `PRESENT_AND_VALID` | `$section.tsx:55-58`, tema por dispositivo y sesión. | Ninguno. | Ninguno (cliente) | No | Ninguna. | `PRESENT_AND_VALID` |
| `/ajustes/cuenta` (prototipo) | `REMOVED` | Prototipo `Settings.tsx` la tiene; V2 no (`SECTIONS` = 4). Un deep link da 404 con salida. | — | Colisiona con `accountDeletion` = `NOT_NEEDED_V2`. | **Sí** — sólo si §5.1 se resuelve a favor de eliminación | Ninguna. | `OWNER_DECISION_REQUIRED` |
| `/ajustes/seguridad` (sesiones, dispositivos, verificación) | `REMOVED` | Prototipo `Settings.tsx` la tiene; V2 no. Manifiesto: `deviceSessions` = `NOT_NEEDED_V2`, `paidVerification`/`selfieDocument` = `NOT_NEEDED_V2`. Fila "Seguridad y verificación" en `/perfil` = "Pendiente". | El hint dice "Contraseña, sesiones y verificación": "sesiones" está formalmente fuera de V2. | — | No (decisión ya tomada en el manifiesto); sí conviene corregir el hint | Ninguna. | `NOT_NEEDED_V2` |
| `/legal/terminos`, `/legal/privacidad`, `/legal/normas`, `/legal/seguridad` | `PRESENT_BUT_INCOMPLETE` | `legal/$slug.tsx:7-12` (`DOCS`), `:43` `StatePanel kind="pending"` "Texto vigente en preparación" + "No mostramos textos provisionales". Sonda: `{"h1":["Normas de la comunidad"],"pending":true,"docs":[4],"exit":true,"docWidth":390,"viewport":390}`. | Ninguno de estructura: nav de 4 documentos + salida "Inicio"; sin overflow a 390; `noindex`. Falta **el texto**, que no es frontend. | — (contenido legal) | **Sí** — texto legal (ya abierto, ver §5.3) | Ninguna al texto. Se documenta que la aceptación de `/crear-cuenta` y de `/incorporacion` apunta hoy a tres documentos vacíos. | `OWNER_DECISION_REQUIRED` (texto) / `PRESENT_AND_VALID` (superficie) |
| `/normas-comunidad` (texto real heredado de V1) | `PRESENT_BUT_INCOMPLETE` | `preserved-content.ts:534`: h1 **"Blindaje de comunidad Chactivo"**, versión `2026-04-12`, **2.347 caracteres reales**. Sonda: `{"h1":["Blindaje de comunidad Chactivo"],"chars":2347}`. | **Inconsistencia comprobada:** `/legal/normas` dice que no hay texto; `/normas-comunidad` publica uno. | — | **Sí** — §5.4 | **Ninguna.** Enlazarlos afirmaría que ese texto es el que se acepta en el alta: es una decisión legal, no de routing. | `OWNER_DECISION_REQUIRED` |
| Cookies / preferencias de consentimiento | `REMOVED` | `grep -i cookie` sobre `src/**` = **0 coincidencias**. El prototipo tampoco tiene banner. | No existe la superficie. | — | **Sí** — ¿hay cookies no esenciales? (§5.5) | Ninguna. | `OWNER_DECISION_REQUIRED` |
| Sesiones / dispositivos | `REMOVED` | Manifiesto: `deviceSessions` = `NOT_NEEDED_V2`. Contrato: sin operación. | — | — | No | Ninguna. | `NOT_NEEDED_V2` |
| Edad (atestación, no verificación) | `PRESENT_AND_VALID` | `models.ts:35` `stage: 'age_policy'`; `onboarding.acceptPolicyAge` en `ports.ts:24`; copy "la edad que se atesta, no se verifica" (brief legal). | Ninguno. | `onboarding.acceptPolicyAge` = `NOT_IMPLEMENTED_YET` | No | Ninguna. | `BACKEND_BLOCKED` (dependencia) |
| Intereses / preferencias de interés | `REMOVED` | `grep -i "interes"` sobre `src/**/*.tsx` = **0**. V1 tenía `NotificationInterestsMenu`; el manifiesto no tiene operación de intereses. | — | — | No | Ninguna. Incluida la nota de interés del asistente como texto, no como preferencia. | `NOT_NEEDED_V2` |
| Comentarios recibidos (pestaña de `/perfil`) | `PRESENT_BUT_INCOMPLETE` | `perfil.tsx:23` `{ id: 'comentarios', ready: false }`; no existe operación "mis comentarios recibidos" (sólo `opin.listComments` por publicación). | **Corregido:** el motivo de una pestaña apagada sólo vivía en un `title` (inalcanzable con teclado y para lectores de pantalla). | Falta la operación de lectura, no el diseño. | No | Nota visible + `aria-describedby` (ver §4.2). | `PRESENT_BUT_INCOMPLETE` (sin promesa falsa) |
| Relaciones vs Reacciones | `PRESENT_BUT_INCOMPLETE` | Prototipo: `relaciones` (Favoritos/Siguiendo/Seguidores, `RelationsList.tsx`). V2: `reacciones` (4.ª pestaña), apagada. Manifiesto: `personFavorites` y `personFollow` = **`NOT_NEEDED_V2`**. | **No es una pérdida sin decisión:** la renuncia a "Relaciones" está documentada en el manifiesto. Pero "Reacciones" tampoco tiene lectura detrás (`ports.ts:42` sólo `opin.setReaction`). | Sin operación "mis reacciones". | No | Ninguna al nombre (habría sido decidir producto). Se documenta el criterio. | `NOT_NEEDED_V2` (relaciones) / `BACKEND_BLOCKED` (reacciones) |
| `/sistema` (galería interna del prototipo) | `REMOVED` | Prototipo `App.tsx`: sólo si `internalGallery`; no aparece en el nav público. `grep "/sistema"` en V2 = **0**. | — | — | No | Ninguna: era superficie de demostración, nunca pública. | `NOT_NEEDED_V2` |
| `/soporte` como vía de cuenta | `PRESENT_AND_VALID` | `Support.tsx:123-124` (enlaces a normas/privacidad); `src/proposals/support.ts`: `SupportCategory = 'cuenta' \| 'app' \| 'otro'` con "Cuenta y acceso"; proposal-only, sin promesa de operación. | Ninguno. Es hoy la **única** vía honesta para pedir una baja. | Ninguna (propuesta, submission honesta) | No | Ninguna. | `PRESENT_AND_VALID` |
| Footer legal y menú de cuenta | `PRESENT_AND_VALID` | `PreservedPage.tsx:178-182` (FAQ, Normas, Términos, Privacidad, Seguridad) y `AppShell` (Mi perfil, Ajustes y privacidad, Centro de seguridad, Ayuda y soporte, Cerrar sesión). Destinos verificados uno a uno. | Ninguno. | — | No | Ninguna. | `PRESENT_AND_VALID` |
| Rutas muertas / 404 / callejones sin salida | `PRESENT_AND_VALID` | `__root.tsx` 404 → "Ir al inicio"; `ErrorComponent` → "Reintentar" + "Ir al inicio"; `EligibilityGate` con 4 vistas, todas con primaria y secundaria; `/ajustes/<desconocida>` y `/legal/<desconocida>` → `notFound()` con esa misma 404. Todos los `href` crudos resuelven (`/`, `/faq`, `/normas-comunidad`, `/entrar`, `/crear-cuenta`, `/legal/{terminos,privacidad,seguridad}` + 17 destinos de `preserved-content.ts`). Los `Link` son tipados: un destino inexistente sería error de compilación. | Ninguno. | — | No | Ninguna. | `PRESENT_AND_VALID` |

---

## 4. Defectos corregidos (frontend comprobado)

### 4.1. `/ajustes/privacidad`: tres interruptores apagados sin motivo (y sin nombre accesible del motivo)

- **Antes:** `disabled={!canUpdate}` sin explicación. Con `preferences.get` certificada y `updatePrivacy` no, la pantalla quedaba muda: `{"switches":3,"disabled":3,"everySwitchDescribes":false}`.
- **Ahora:** nota visible ("Todavía no puedes cambiar estas preferencias" + "El servicio de privacidad aún no está certificado…") y `aria-describedby` en los tres interruptores hacia esa nota. Sonda: `everySwitchDescribes: true`, y la nota se anuncia completa.
- `Switch` gana `describedBy?: string` opcional (`FormControls.tsx:13,32`): aditivo, ningún otro uso cambia.
- **Es un estado latente hoy** (`preferences.get` tampoco está certificada, así que producción muestra el panel "Esto todavía no está listo.") y **seguro mañana**: en cuanto se certifique la lectura, la pantalla habría nacido rota.

### 4.2. `/perfil`: el motivo de las pestañas apagadas existía sólo en un `title`

- **Antes:** "Comentarios", "Mis OPIN" y "Reacciones" eran `disabled` con `title="Pendiente de habilitación"`. Un botón deshabilitado no recibe foco: quien navega con teclado nunca ve el `title`, y un lector de pantalla no lo anuncia. Resultado real: tres botones grises sin causa.
- **Ahora:** una línea bajo la tira de filtros, generada desde los propios datos ("Comentarios, Mis OPIN y Reacciones se habilitarán cuando el servicio esté disponible.") y enlazada con `aria-describedby` en cada pestaña apagada. Sonda: `{"Fotos":{"disabled":false,"described":false},"Comentarios":{"disabled":true,"described":true},…}` y la nota medida literal.
- El contenedor sigue siendo `role="group"` con `aria-pressed`, **no** un tabset: ninguna de esas pestañas posee un panel (`aria-controls` no tendría a quién apuntar).

### 4.3. `/perfil`: `aria-disabled` inválido en filas sin control

- **Antes:** `<div aria-disabled …>` en las filas "Seguridad y verificación" y "Eliminar cuenta". `aria-disabled` no existe para `generic`/`listitem`: no aporta estado y sí declaración inválida.
- **Ahora:** `<div>` a secas; el estado lo dice el chip "Pendiente" que ya estaba. Sonda: `{"ariaDisabledInList":0}`.

### 4.4. `/ajustes/notificaciones`: el mismo `aria-disabled` inválido, 13 veces

- **Antes:** `<li aria-disabled="true">` por cada categoría.
- **Ahora:** `<li>` sin el atributo (el párrafo de arriba ya dice que las preferencias por categoría llegarán con el servicio). Sonda: `{"ariaDisabled":0,"categories":17}`.

**Nada de esto habilita una función:** el manifiesto sigue con 0 operaciones disponibles y la composición de producción sigue devolviendo `BACKEND_NOT_READY` para todo.

---

## 5. Lo que no corregí, y por qué

### 5.1. Eliminación de cuenta: no hay nada que construir todavía (y hay un conflicto real)

El manifiesto —autoridad de ingeniería— declara `accountDeletion` como **`NOT_NEEDED_V2`**. El prototipo tiene el flujo completo. Y el brief legal P0 exige derecho de supresión. **Las tres cosas no pueden ser verdad a la vez.** Es decisión del owner, no mía: si se resuelve a favor, se necesitan (a) operación en `ports.ts` + manifiesto, (b) estado de baja en `AuthSession`, (c) ventana de gracia y su retención. Hasta entonces, la UI correcta es la de hoy: fila apagada + "Pendiente" + `/soporte` como vía real.

### 5.2. El copy "Periodo de gracia y datos" (`perfil.tsx:144`)

Promete un mecanismo que el manifiesto no promete ("No implementation promised"). **No lo cambié** porque la ventana de gracia es una decisión de retención — una de "las dos puertas de un solo sentido" del brief legal. Queda pedida en §5.1.

### 5.3. Los textos legales vacíos

`/legal/terminos`, `/legal/privacidad` y `/legal/normas` dicen honestamente que no hay texto. Pero el alta (`AuthForms.tsx:195-196`) enlaza términos y privacidad, y la incorporación (`incorporacion/index.tsx:95-96`) enlaza normas: **hoy se pide aceptar tres documentos que no existen**. La interfaz es correcta; la aceptación no lo es. Sigue siendo el bloqueante P0 ya registrado (decisiones legales del owner: retención y recibos).

### 5.4. `/legal/normas` vacío vs `/normas-comunidad` con 2.347 caracteres

Hay un texto de normas publicado (h1 "Blindaje de comunidad Chactivo", versión `2026-04-12`) y una página legal que dice no tener texto. Enlazarlas afirmaría que ese documento es el que se acepta al registrarse. **No lo hice.** Decisión: ¿es ese el texto vigente que se acepta? Si lo es, es un cambio de una línea; si no lo es, `/normas-comunidad` es contenido heredado que conviene rotular como histórico.

### 5.5. Cookies

Cero superficie. Si el sitio no usa cookies no esenciales, `NOT_NEEDED_V2` es la respuesta correcta y hay que decirlo. Si las usa, falta el aviso y la preferencia. No inventé un banner.

### 5.6. "Contraseña, sesiones y verificación" (`perfil.tsx:143`)

"sesiones" está formalmente fuera de V2 (`deviceSessions` = `NOT_NEEDED_V2`). Es el mismo tipo de hipérbole que §5.2 y lo dejo escrito, no corregido: el copy de ajustes lo firma producto.

---

## 6. Pruebas

| Comprobación | Resultado |
|---|---|
| `tsgo --noEmit` (`@typescript/native-preview`) | **OK**, sin diagnósticos |
| Suite completa (`node node_modules/vitest/vitest.mjs run`) | **50 archivos / 584 tests PASS** (baseline al entrar: 49 / 577) |
| Archivo nuevo `src/test/settings-legal-reconciliation.test.tsx` | **7 tests PASS** |

Los 7 tests nuevos, uno por defecto corregido o por invariante de reconciliación:

1. `dice_por_que_no_se_puede_cambiar_y_lo_anuncia_con_cada_interruptor` — nota + `aria-describedby` en los 3 interruptores.
2. `no_invoca_ninguna_escritura_de_preferencias` — clicar no llama a `preferences.updatePrivacy` (0 invocaciones).
3. `eliminar_cuenta_no_finge_un_control_y_explica_que_no_esta` — la fila no tiene `a`/`button`, no tiene `aria-disabled`, dice "Pendiente".
4. `las_filas_con_seccion_siguen_siendo_enlaces` — las cuatro filas con `section` siguen siendo enlaces (no rompí la navegación al quitar el `aria-disabled`).
5. `el_motivo_de_una_pestana_apagada_se_dice_y_se_enlaza` — "Fotos" operable y sin `describedby`; las tres pendientes con `aria-describedby` a la nota.
6. `las_categorias_son_texto_preparado_no_controles_apagados` — 0 `[aria-disabled]` en el panel.
7. `el_documento_es_honesto_y_no_deja_sin_salida` — "Texto vigente en preparación", cuatro documentos en la nav, salida "Inicio".

---

## 7. Demo y evidencia visual

- **Localhost real sirviendo `v2-integration/approved`:** `http://127.0.0.1:4390/`
- **Visual Review Harness:** `http://127.0.0.1:4390/__review`
- **Pantallas nuevas del harness** (`src/review/screens.ts`): "Ajustes" gana `aj-priv-solo-lectura` (`?deny=preferences.updatePrivacy`) y `aj-priv-sin-servicio` (`?deny=preferences.get`); sección nueva "Legal y cuenta" con `legal-terminos`, `legal-privacidad`, `legal-normas`, `legal-seguridad` y `normas`.
- **Capturas (14 PNG, 390×844 y 1280×900):** `evidence/account-legal-settings-r1/`
  - `a1`–`a2` privacidad en sólo lectura (390 / 1280), `a3` privacidad sin servicio, `a4` notificaciones, `a5` bloqueos sin servicio.
  - `b1` perfil · ajustes (1280), `b2` perfil · ajustes (390), `b3` perfil · pestañas con su motivo (390).
  - `c1` legal/normas (390), `c2` legal/normas (1280), `c3` legal/términos, `c4` legal/privacidad, `c5` legal/seguridad, `c6` normas publicadas.
- **Sondas DOM** (impresas por `capture.mjs`): 6 comprobaciones, todas con el resultado esperado; sin overflow horizontal a 390 (`docWidth == viewport == 390` en privacidad y en legal).
- `capture.mjs` espera a que el marco pinte (`innerText.length > 40`, 30×500 ms) antes de capturar: sin esa espera salen PNG en blanco porque Vite transforma las rutas en frío.

---

## 8. STOP

Gate cerrado. **No abro otro gate.**

Recordatorio de estado: el frontend V2 sigue siendo un contrato con **102 operaciones y 0 certificadas**; nada de lo anterior enciende una función, sólo hace que lo apagado se explique.
