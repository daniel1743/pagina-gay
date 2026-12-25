# V2_COOKIES_RETENTION_ACCOUNT_DELETION_RECONCILIATION_R1

**Rol:** AGENTE 1 CIAN — FRONTEND V2 / PRODUCT UX / LEGAL SURFACE RECONCILIATION
**Fecha:** 2026-10-29
**Modo:** `PRODUCT_FRONTEND_DECISION_PREP / READ_ONLY` sobre el producto. Cero SQL, cero backend, cero Production, cero Firebase, cero Supabase.

---

## 0. Pre-flight

| Dato | Valor |
|---|---|
| Rama | `integrar-cambios` |
| HEAD | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` |
| `CANONICAL_FRONTEND` | `v2-integration/approved` |
| `ROOT_SRC_LEGACY_NOT_TOUCHED` | `YES` |
| Contrato | `2.0.0-design.2` · `capabilitiesRevision = r7-design2-20261022.1` · **102 operaciones, 0 con `available: true`** |
| Dev server | `http://127.0.0.1:4390` (ya activo; no se reinició) |

**Decisiones del owner ya aprobadas que enmarcan este gate:** `D-SUP-01` (soporte informativo sin elegibilidad completa), `D-SUP-02` (no publicar correo hasta verificar buzón operativo), `D-PWA-01` (PWA core sí; promoción/install prompt iOS fuera de P0).

> Esas tres decisiones **no se implementan aquí**: este gate es de reconciliación y decisión, no de superficie. Quedan registradas como entradas de un gate de implementación posterior.

**Decisiones heredadas que se respetan sin tocar:** `D-MOD-06` (acciones y apelaciones de moderación **24 meses**; lecturas y contexto **12 meses**) y `D-07` del paquete legal (`V2_PUBLIC_LAUNCH_LEGAL_OWNER_DECISION_PACKET_R1`, retención: **PENDING**).

---

## A. Cookies y consentimiento — `ESSENTIAL_ONLY`

### A.1 Lo que se midió (no lo que se supone)

Ejecución real en Chrome headless contra la app servida por el dev server, con el dominio `Network` de CDP activo y lectura directa de `document.cookie`, `localStorage` y `sessionStorage` después de cargar `/` y `/entrar`.

| Superficie | Medición |
|---|---|
| `document.cookie` en `/` | `""` — **cero cookies** |
| `document.cookie` en `/entrar` | `""` — **cero cookies** |
| `localStorage` | `[]` — **cero claves** |
| `sessionStorage` en `/` | `[]` |
| `sessionStorage` en `/entrar` | `["tsr-scroll-restoration-v1_3"]` — restauración de scroll de TanStack Router, efímera (muere con la pestaña) |
| Hosts de red pedidos | `127.0.0.1:4390`, `data:`/`blob:` (imágenes en línea), **`fonts.googleapis.com`** (hoja de estilos) y **`fonts.gstatic.com`** (fuentes) |

### A.2 Lo que dice el código, cruzado con la medición

| Mecanismo | Dónde | ¿Se ejecuta? |
|---|---|---|
| Cookies | `src/components/ui/sidebar.tsx:21,86` (`sidebar_state`, `max-age`) | **No**: `src/components/ui/` (47 archivos shadcn) **no tiene ni un importador**. Es código muerto; la medición confirma cero cookies |
| `localStorage` | — | **No existe** en V2 |
| `sessionStorage` · scroll | `@tanstack/react-router` | Sí, efímero y funcional |
| `sessionStorage` · aviso de notificaciones descartado | `NotificationOptIn.tsx:103,119` | Sí, funcional (que el aviso no reaparezca en la misma pestaña) |
| `sessionStorage` · bandera de QA local | `src/qa/session.ts:44,53-54` | Sólo dev, con doble cerradura; nunca en producción |
| Sesión de Supabase / Firebase | — | **No hay cliente**: `package.json` no incluye `@supabase/*` ni `firebase`. Sólo existe la constante `EXPECTED_SUPABASE_URL` en `src/contracts/runtime.ts:107` |
| Analítica / tracking / tags | — | **Ninguno**: `gtag`, `googletagmanager`, `plausible`, `posthog`, `fbq`, `hotjar`, `clarity`, `umami` → 0 resultados (los aciertos de «segment» son `SegmentedTabs`) |
| Publicidad | — | Ninguna |
| Embeds de terceros | Google Fonts (`src/routes/__root.tsx:84-86`) | **Sí**: hoja de estilos y fuentes servidas por Google |
| Telemetría de Lovable | `src/lib/lovable-error-reporting.ts:27-51`, cableado en `__root.tsx:43` | **No en el producto**: sólo reenvía a `window.__lovableEvents`, un hook que inyecta el editor. Sin red desde el bundle |
| Imagen OG | `src/v2/seo.ts:44` (`https://chactivo.com/hero.jpg`) | Metadato de servidor; no pide nada al navegador |

### A.3 Clasificación

**`ESSENTIAL_ONLY`.**

- **Cero cookies**, cero almacenamiento persistente en el navegador, cero analítica, cero publicidad, cero sesión de SDK de backend en el cliente.
- Lo único que se guarda es **funcional y efímero** (`sessionStorage`: scroll y aviso descartado) y **no** requiere consentimiento previo: es almacenamiento técnico necesario para que la interfaz funcione.
- **Por tanto: no se crea ningún banner de cookies.** Añadirlo sería declarar un tratamiento que no existe, exactamente lo contrario de lo que este repositorio exige.

**La única salvedad, y es real:** cada carga de página pide `fonts.googleapis.com` y `fonts.gstatic.com`, lo que transmite IP y `User-Agent` a Google. No es una cookie ni un rastreador, pero **sí es una transferencia a un tercero** y un dato que la política de privacidad tendría que poder explicar. Se eleva como decisión (`D-PRIV-01` en el packet); no se cambia aquí porque sustituir Inter por una copia local toca la fidelidad tipográfica al prototipo aprobado.

> **Actualizado 2026-10-29 — `D-PRIV-01 = APPROVED` y ya aplicado.** Inter se sirve desde `public/fonts/` con `@font-face` en `src/styles.css`; los tres `<link>` de Google desaparecieron de `src/routes/__root.tsx` y del HTML del harness. Medido con el dominio `Network` de CDP: **0 peticiones** a `fonts.googleapis.com` / `fonts.gstatic.com`. Con esto, la única transferencia a un tercero de la clasificación `ESSENTIAL_ONLY` deja de existir.

---

## B. Matriz de retención

`CURRENT_FRONTEND_CLAIM` = lo que el frontend **publica hoy** (medido, con archivo y línea). `KNOWN_PRODUCT_RULE` = lo que el contrato o una decisión aprobada ya fija. **Ningún plazo de esta matriz es inventado**: donde no hay decisión, dice `NONE`.

Dato que ordena la matriz: **el contrato no tiene una sola operación de borrado**. Hay `opin.remove` (retirar contenido) pero **no** `profile.delete`, `photo.delete`, `privateChat.delete`, `notifications.delete` ni equivalente. Y el navegador no guarda nada de la persona: **toda la retención es servidor**.

| DATA_CLASS | CURRENT_FRONTEND_CLAIM | KNOWN_PRODUCT_RULE | RETENTION_DECISION_EXISTS | DELETION_BEHAVIOR | OWNER_DECISION_NEEDED |
|---|---|---|---|---|---|
| Datos de cuenta (credenciales, estado, sesión) | Ninguna. FAQ: «Si la opción de eliminación está disponible…» (`preserved-content.ts:496`). `/legal/privacidad` vacío | `auth.*` = `AVAILABLE_AFTER_BOUNDED_FIX`; **no existe operación de baja**; `accountDeletion = NOT_NEEDED_V2` | **No** | Ninguno: no hay ruta ni operación | **Sí** — `D-ACCDEL-01` + `D-07` |
| Perfil (nombre, bio, ciudad, presencia) | Ninguna. Sólo `/normas-comunidad:541`: «No mostraremos tu edad públicamente» (tratamiento, no plazo) | `profile.*` = `AVAILABLE_AFTER_BOUNDED_FIX`; sin borrado | **No** | Ninguno | **Sí** — `D-07` |
| Fotos (original, desenfocada, handles de presentación) | Ninguna | `photo.*` = `NOT_IMPLEMENTED_YET` (13 operaciones); sin borrado | **No** | Ninguno | **Sí** — `D-07` (y `BC-01..08` antes de redactar) |
| Conversaciones privadas | Ninguna | `privateChat.*` = `AVAILABLE_AFTER_BOUNDED_FIX`; sin borrado | **No** | Ninguno | **Sí** — `D-07` |
| Requests (solicitudes de chat) | Ninguna | `requests.*` = `AVAILABLE_AFTER_BOUNDED_FIX`; sin borrado | **No** | Ninguno | **Sí** — `D-07` |
| Blocks | Ninguna | `safety.block/unblock/listBlocked` | **No** | Ninguno | **Sí** — `D-07` |
| Reports (denuncias) | Ninguna | `safety.report` / `listOwnReports`; acuse ya definido (`ReportReceipt`) | **Sí, parcial**: registro de moderación → **`D-MOD-06` 24 meses** (acción) / **12 meses** (lectura y contexto) | Ninguno desde el cliente | **No** para el plazo; sí para el borrado del `D-07` |
| Notificaciones | «toda tu actividad aparece aquí, en tu centro de notificaciones» (`NotificationOptIn.tsx:63`) — describe qué se ve, **no** cuánto se guarda. Sin push (honesto, `:13-30`) | `notifications.*`; `push.*` = `NOT_IMPLEMENTED_YET` | **No** | Ninguno (`markRead` no borra) | **Sí** — `D-07` |
| OPIN nuevo | Ninguna | `opin.*` = 16 operaciones, `AVAILABLE_AFTER_BOUNDED_FIX`; sin borrado de cuenta | **No** | Sólo `opin.remove` (retirar el contenido), no la huella de autoría | **Sí** — `D-07` |
| OPIN histórico (archivo) | Ninguna | `opin.historical` = `NOT_IMPLEMENTED_YET`. Regla de producto ya fijada: **`ARCHIVAL_HIDE ≠ REMOVE`** y no muta hash/manifiesto | **No** para el plazo; **sí** la separación conceptual (`D-ARCH`) | Ninguno | **Sí** — ver §D |
| Esencias | Ninguna | **Fuera del contrato**: propuesta en `src/proposals/essences.ts`, adapter de producción `BACKEND_NOT_READY` | **No** | Ninguno (no hay superficie viva) | **Sí**, sólo cuando la propuesta entre |
| Logs / auditoría | Ninguna: no hay superficie de cliente | Lecturas de staff → **`D-MOD-06` 12 meses**. Logs técnicos del sistema: **sin decisión** | **Parcial** | Ninguno | **Sí** — `D-07` para logs técnicos |
| Archivos de QA (¿aparecen en copy?) | **No aparecen**. `public/` no contiene artefactos de QA; la bandera de QA vive en `sessionStorage` y es dev-only (`src/qa/session.ts`) | Dev-only por diseño | **N/A** | N/A | **No** |

**Lectura de la matriz:** de 13 clases, **una sola** tiene plazo decidido (reports/moderación, por `D-MOD-06`); las otras once dependen de `D-07`, que sigue `PENDING`; y **ninguna** tiene comportamiento de borrado en el contrato. La fila 13 se cierra en negativo por medición, no por omisión.

---

## C. Eliminación de cuenta — estado y decisión

### C.1 Estado medido

| Hecho | Evidencia |
|---|---|
| El manifiesto la declara fuera de V2 | `capabilities.json`: `accountDeletion` = **`NOT_NEEDED_V2`**, `available: false` |
| El prototipo sí tenía flujo | `App.tsx` monta `/cuenta-eliminada`; pantalla en `pages/SystemPages.tsx` |
| `/cuenta-eliminada` no existe en V2 | 404 (gate anterior, `V2_ACCOUNT_DELETION_LEGAL_SETTINGS_FRONTEND_RECONCILIATION_R1.md`) |
| La UI sólo muestra una fila | `/perfil` → «Eliminar cuenta … Pendiente», sin enlace ni botón, sin `aria-disabled` |
| El brief legal exige derecho de supresión | `V2_PUBLIC_LAUNCH_LEGAL_CONTENT_BRIEF_R1.md` (`DG-01`, `LI-*`) |
| El contrato **no tiene** operación de borrado | 102 operaciones agrupadas por dominio: no existe `account.delete`, `profile.delete` ni equivalente |

**Una corrección de copy sí se aplicó** (ver §E): la fila decía «Periodo de gracia y datos», que afirmaba una política inexistente.

> **Actualizado 2026-10-29 — decisión del owner: `D-ACCDEL-01 = A`.** El owner eligió la baja self-service (no la supresión manual por soporte que este informe recomendaba), con una ventana de cancelación de **7 días** (`D-ACCDEL-02`). Lo que sigue queda como historial de la recomendación; la decisión vigente está en el packet, sección `D-ACCDEL-01`, y se aplica en `V2_ACCOUNT_DELETION_PRIVACY_OWNER_DECISIONS_APPLIED_R1.md`.

### C.2 Recomendación (detalle completo en el packet)

**`D-ACCDEL-01` → recomiendo la opción C** (no self-service; supresión ejecutada por una persona a través del canal de soporte), **con una condición bloqueante**: la opción C sólo es legítima si existe un canal de contacto operativo, y hoy no existe (`D-SUP-02` prohíbe publicar un correo hasta verificar buzón; el canal de tickets está sin certificar).

Por eso la recomendación es **C con precondición**, y si el owner no quiere certificar un canal antes del lanzamiento, la única alternativa coherente es **A-mínima sin gracia** (baja inmediata salvo retenciones legales), porque **B exige decidir primero las excepciones de retención (`D-07`), que están abiertas**.

Si se elige A, la duración de la gracia es una **decisión separada** (`D-ACCDEL-02`) y **no se propone ningún número aquí**.

---

## D. Frontera: baja, retención legal, retención de moderación, archivo histórico

Cuatro conceptos que el producto hoy mezcla en una sola fila de menú:

| Concepto | Qué es | Dónde vive hoy | Plazo | Decisión |
|---|---|---|---|---|
| **Account deletion** (baja) | Que la persona cierre su cuenta | En ningún sitio: fila «Pendiente», sin operación en el contrato | N/A | `D-ACCDEL-01` (PENDING) |
| **Legal hold** | Conservar algo aunque la persona pida borrado (obligación legal o litigio) | Sólo insinuado en `/normas-comunidad:563`: «puede preservar evidencia relevante y colaborar con autoridades… conforme a la ley» — sin plazo y con «puede», que es correcto | **NONE** | `D-07` (PENDING) |
| **Moderation retention** | Acciones, apelaciones, lecturas de contexto del staff | `V2_MODERATION_SUPERVISOR_STAFF_PRODUCT_CONTRACT_R1` | **24 meses** acciones/apelaciones · **12 meses** lecturas/contexto | **`D-MOD-06` = DECIDIDA**; no se toca |
| **Historical archive** | Contenido OPIN histórico que se conserva como archivo | `opin.historical` = `NOT_IMPLEMENTED_YET` | **NONE** | `D-07` + separación `ARCHIVAL_HIDE ≠ REMOVE` ya fijada |

**Regla que este gate deja escrita:** una baja **no** borra un registro de moderación dentro de su plazo; una **legal hold** no se interrumpe por la baja; y **ocultar** del archivo histórico no es **borrar**. Los tres valores aprobados (`24` y `12` meses) no se cambian.

---

## E. Copy — auditoría de promesas sin respaldo

Búsqueda de «periodo de gracia», «tus datos se eliminan», «borrado inmediato», «conservamos X días/meses», «retención» en todo el frontend canónico.

| Superficie | Texto | Veredicto | Acción |
|---|---|---|---|
| `/perfil` · fila «Eliminar cuenta» | «Periodo de gracia y datos» (`perfil.tsx:144`) | **Falso**: no hay gracia, no hay política, no hay flujo | **Corregido** → «Cerrar la cuenta y qué ocurre con tus datos» (describe el tema, no anuncia mecánica) |
| `/faq` · «¿Puedo eliminar mi cuenta y datos?» | «Si la opción de eliminación está disponible… No prometemos borrado inmediato… ni un plazo universal sin verificar primero el backend y la política vigente» (`preserved-content.ts:496`) | **Correcto**: condicional y sin promesa | Ninguna |
| `/normas-comunidad` · moderación | «puede preservar evidencia relevante y colaborar con autoridades cuando corresponda conforme a la ley» (`:563`) | **Correcto**: «puede» + «conforme a la ley», sin plazo inventado | Ninguna |
| `/legal/{terminos,privacidad,normas,seguridad}` | «Texto vigente en preparación» | **Correcto y ya conocido**: el hueco legal es una decisión abierta, no un defecto de copy | Ninguna (gate anterior) |
| Aviso de notificaciones | «toda tu actividad aparece aquí» | **Correcto**: describe visibilidad, no retención | Ninguna |

Ninguna otra superficie promete plazos. **No se cambió ninguna decisión legal**; sólo se retiró una frase que anunciaba una política que nadie ha decidido.

---

## F. Verificación

| Comprobación | Resultado |
|---|---|
| `tsgo --noEmit` | **limpio** (código de salida 0) |
| `src/test/settings-legal-reconciliation.test.tsx` | **7/7 PASS**, con una aserción nueva: la fila no puede contener «gracia» ni un plazo en días/meses/horas |
| Suite completa | **50 archivos / 585 tests PASS** |
| Medición de almacenamiento y red | ejecutada contra la app real (§A.1) |

---

## G. Evidencia

`evidence/cookies-retention-account-r1/` — `capture.mjs` reproducible + 3 capturas a 390:

| Archivo | Qué prueba |
|---|---|
| `c1-perfil-eliminar-cuenta-390.png` | La fila corregida: sin plazo, sin gracia, sin control |
| `c2-faq-eliminar-cuenta-390.png` | La respuesta de FAQ publicada, condicional y honesta |
| `c3-legal-privacidad-390.png` | La política de privacidad vacía: dónde tendría que ir la retención |

---

## H. Veredictos

- **`COOKIES_FRONTEND_CLASSIFIED`** — `ESSENTIAL_ONLY`, medido: cero cookies, cero almacenamiento persistente, cero analítica; una sola transferencia a tercero (Google Fonts), elevada a decisión.
- **`RETENTION_PRODUCT_MATRIX_READY`** — 13 clases, con 1 plazo decidido (`D-MOD-06`), 11 dependientes de `D-07` y 1 cerrada por medición.
- **`ACCOUNT_DELETION_OWNER_DECISION_READY`** — `D-ACCDEL-01` (+ `D-ACCDEL-02` condicional) con opciones, recomendación e impacto completos en el packet.

**STOP.** No se abre otro gate. Cero SQL, cero Production, cero deploy.
