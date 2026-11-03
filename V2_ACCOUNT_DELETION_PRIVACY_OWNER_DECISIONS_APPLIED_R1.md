# V2_ACCOUNT_DELETION_PRIVACY_OWNER_DECISIONS_APPLIED_R1

**Rol:** AGENTE 1 CIAN — FRONTEND V2 / PRIVACIDAD / TIPOGRAFÍA
**Fecha:** 2026-10-29
**Modo:** `OWNER_DECISION_APPLIED`. Cero SQL, cero mutación de backend, cero Production, cero deploy.

---

## 0. Pre-flight

| Dato | Valor |
|---|---|
| Rama | `integrar-cambios` |
| HEAD | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` |
| `CANONICAL_FRONTEND` | `v2-integration/approved` |
| `ROOT_SRC_LEGACY_NOT_TOUCHED` | `YES` |
| Contrato | `2.0.0-design.2` · `r7-design2-20261022.1` · **102 operaciones, 0 con `available: true`** |
| Dev server | `http://127.0.0.1:4390` (ya activo; no se reinició) |

**Decisiones aplicadas en este gate:** `D-ACCDEL-01 = A` · `D-ACCDEL-02 = 7 DÍAS` · `D-PRIV-01 = APPROVED`.
**Decisiones respetadas sin tocar:** `D-MOD-06` (24 / 12 meses) y `D-07` (retención, `PENDING`, fuera de este gate).

---

## A. Las tres decisiones, aplicadas · **0 `PENDING`**

| `DECISION_ID` | `OWNER_DECISION` | Aplicada en | `PENDING` restante |
|---|---|---|---|
| `D-ACCDEL-01` | **`A`** — la baja vuelve a V2 como flujo propio | `V2_COOKIES_…_OWNER_DECISION_PACKET_R1.md` (sección `D-ACCDEL-01`) + `V2_ACCOUNT_DELETION_FRONTEND_CONTRACT_R1.md` + `V2_ACCOUNT_DELETION_BACKEND_HANDOFF_REQUIREMENTS_R1.md` | **0** |
| `D-ACCDEL-02` | **`7 DÍAS`** — ventana cancelable | mismo packet + contrato de UI (pasos 2, 5, 6, 7) + handoff (modelo de estado) | **0** |
| `D-PRIV-01` | **`APPROVED`** — Inter desde el propio dominio | `src/styles.css` + `src/routes/__root.tsx` + `src/review/index.html` + `delivery/ASSETS.md` | **0** |

Comprobación textual del packet: `grep -c PENDING` → **4**, y las cuatro son (a) dos frases que afirman «0 `PENDING`» y (b) dos referencias a **`D-07`**, que es una decisión **distinta** (plazos de retención, `PENDING` en el packet legal) y que este gate **no** reabre.

### A.1 La recomendación anterior queda superada, y se registra como tal

El packet de este gate anterior recomendaba `C` (supresión manual vía soporte) **con condición bloqueante**: sólo era legítima si existía canal de contacto, y `D-SUP-02` prohíbe publicar un correo hasta verificar buzón. El owner eligió **`A`**, y esa elección **disuelve la condición**: un flujo propio no necesita canal de contacto para existir.

No se re-argumenta la recomendación. Se deja escrito en el packet que la decisión vigente es `A`, y en el informe anterior una nota de actualización con fecha, para que nadie lea la recomendación `C` como si siguiera vigente.

### A.2 Consecuencia que sí queda abierta, y que no decide este gate

`D-06` del packet legal (`V2_PUBLIC_LAUNCH_LEGAL_OWNER_DECISION_PACKET_R1.md:234-253`) pregunta lo mismo desde el lado legal y recomienda **`C`** («no hay botón; el owner atiende la petición»). Con `D-ACCDEL-01 = A` esa recomendación queda **desalineada**: la política tendrá que describir un flujo self-service, no una petición de soporte. Este gate **no** edita el packet legal ni redacta legales; lo deja señalado como consecuencia obligada del handoff (`V2_ACCOUNT_DELETION_BACKEND_HANDOFF_REQUIREMENTS_R1.md` §5-§6).

---

## B. Los 7 días, comprobados en todas partes

| Dónde | Qué dice | ¿Coherente? |
|---|---|---|
| Packet `D-ACCDEL-02` | «7 DÍAS», opción B, ventana cancelable | fuente de la decisión |
| Contrato de UI, paso 2 | «Tu cuenta se elimina **7 días después** de que lo pidas» | sí |
| Contrato de UI, paso 5 | fecha exacta desde `scheduledFor`, no un contador | sí |
| Contrato de UI, paso 6 | la ventana es para cancelar, no para «recuperar la cuenta» | sí |
| Contrato de UI, paso 7 | la cancelación devuelve a `active` | sí |
| Handoff §3 | `scheduledFor = requestedAt + 7×24 h`, calculado **en servidor** | sí |
| Handoff §8 (criterio 3) | borde `scheduledFor ± 1 s` medido | sí |
| **Frontend hoy** | **ninguna mención**: la fila de `/perfil` dice «Pendiente» y no hay ruta | **correcto**: no se publica un plazo que todavía no se puede cumplir |

Reglas que quedan escritas:

1. **El cliente nunca suma 7 días.** Pinta `scheduledFor`. Si lo calculara, existirían dos políticas de gracia y la que lee la persona sería la del navegador.
2. **7×24 h exactas**, no «hasta el final del séptimo día natural»: la diferencia llega a 24 h.
3. La cifra «7 días» **ya existe** en el corpus del asistente asociada al revelado de fotos (y las propias evaluaciones la tratan como afirmación prohibida: `src/test/fixtures/assistant-eval-corpus.ts:657`). No hay colisión de datos, pero el copy de la baja **no** puede reutilizar esa fórmula: son dos plazos distintos.
4. **Ningún plazo de retención se movió.** `D-MOD-06` sigue en 24 / 12 meses y `D-07` sigue `PENDING`. Los 7 días son ventana de cancelación, no tiempo de conservación.

---

## C. `D-PRIV-01` — Inter servido desde Chactivo (aplicado)

### C.1 Qué se hizo

| Archivo | Cambio |
|---|---|
| `public/fonts/inter-latin-var.woff2` | **nuevo** · 48 256 B · SHA-256 `3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62` |
| `public/fonts/inter-latin-ext-var.woff2` | **nuevo** · 85 068 B · SHA-256 `34b9c504cab7a73e37b746343a449132e56cf7b5481af2cb81dc74dcff25c956` |
| `src/styles.css` | dos `@font-face` (variable `font-weight: 400 800`, `font-display: swap`, `unicode-range` copiado tal cual del original) |
| `src/routes/__root.tsx:82-86` | fuera los dos `preconnect` y la hoja externa; queda el `stylesheet` propio |
| `src/review/index.html` | fuera la hoja externa del harness |
| `delivery/ASSETS.md` | la fila de Inter deja de decir «no se incluye binario font» |

**Procedencia:** los dos `.woff2` son la variable oficial de Inter v20 (pesos 400–800) descargada del CDN oficial de Google Fonts, con la misma hoja `css2?family=Inter:wght@400..800` que servía la app. No se usó ninguna fuente de origen dudoso ni se generó ninguna variante propia. Licencia: **SIL OFL 1.1**. Los binarios quedan en el producto; **no** se adjuntan a este entregable.

**Por qué variable y no cinco pesos estáticos:** un solo archivo cubre 400–800 con los mismos `unicode-range`, así que el navegador sigue descargando **un** subset en vez de cinco archivos. `font-display: swap` se mantiene idéntico al original: el comportamiento frente a CLS no cambia.

### C.2 Medición de red (CDP, dominio `Network`, caché desactivada)

| Superficie | Hosts pedidos | Archivos de fuente | `Inter` cargada |
|---|---|---|---|
| `/` | **sólo `127.0.0.1:4390`** | `http://127.0.0.1:4390/fonts/inter-latin-var.woff2` | 1/2 caras, `document.fonts.check('16px Inter') === true` |
| `/entrar` | **sólo `127.0.0.1:4390`** | mismo archivo | ídem |
| `/__review` (harness) | sólo `127.0.0.1:4390` | ninguno — la página no llega a pintar (ver §E) | 2 caras declaradas, ninguna cargada |

- **0 peticiones** a `fonts.googleapis.com` y `fonts.gstatic.com`.
- `link[href*="googleapis"], link[href*="gstatic"]` en el DOM: **`[]`** en las tres superficies.
- `getComputedStyle(body).fontFamily` → **`Inter`**; el encabezado también.
- La cara `latin-ext` queda `unloaded` en español: el navegador sólo baja el subset que el texto necesita. Es el comportamiento correcto, no un fallo.

Evidencia reproducible: `evidence/account-deletion-privacy-r1/fonts.mjs` + `font-portada.png`, `font-entrar.png`, `font-harness.png`.

---

## D. Lo que **no** cambió: el frontend sigue fail-closed

Esta es la parte que el gate pide explícitamente: **no fingir que el backend existe.**

| Superficie | Estado |
|---|---|
| Fila «Eliminar cuenta» de `/perfil` | igual que antes: `<div>` sin enlace, sin botón, con «Pendiente» |
| `/cuenta/eliminar` | **no existe** |
| `/cuenta-eliminada` | **no existe** (sigue 404) |
| `capabilities.json` | intacto: `accountDeletion` sigue `NOT_NEEDED_V2`, `available: false` |
| Copy con plazos | ninguno publicado: la aserción de `settings-legal-reconciliation.test.tsx:90` sigue prohibiendo «gracia» y días/meses en esa fila |

El contrato de UI (`V2_ACCOUNT_DELETION_FRONTEND_CONTRACT_R1.md`) y el handoff (`…BACKEND_HANDOFF_REQUIREMENTS_R1.md`) son documentos, no código: describen **qué** se implementa cuando Agent 2 certifique las operaciones, no una superficie que ya responda.

---

## E. Hallazgo del entorno, ajeno a este gate (se reporta, no se toca)

Al medir la red apareció algo que **no** es de este gate pero bloquea cualquier verificación visual con sesión:

**1. El bundle de cliente del dev server no compila: `import-protection` rechaza un import servidor desde código cliente.**

```
[plugin:vite:import-analysis] [import-protection] Import denied in client environment
  Denied by file pattern: **/server/**
  Importer: src/v2/photo-ports.ts
  Import: "…/src/server/photo/path"
```

- Afecta a **todas** las páginas: `/`, `/entrar` y `/__review` muestran el overlay de Vite. Lo que se ve es el HTML del SSR; **la hidratación no ocurre**.
- **No lo causa este gate.** Los archivos implicados se modificaron entre las **13:13:59 y las 13:15:19** de hoy (`src/server/photo/path.ts`, `src/v2/photo-ports.ts`, `src/v2/runtime.tsx`, `src/server.ts`); mi primer cambio es de las **13:17:25**. Mi diff sólo toca `src/styles.css`, `src/routes/__root.tsx`, `src/review/index.html` y `delivery/ASSETS.md`, y ninguno de los cuatro entra en esa cadena.
- La medición de §C.2 **sigue siendo válida** para lo que mide (CSS, `@font-face`, archivos y hosts), porque el HTML del SSR aplica los estilos y descarga las fuentes igual. Lo que **no** puedo afirmar con esa medición es el comportamiento de la app ya hidratada.
- Arreglo probable en una línea (mover `PHOTO_ENDPOINT_PATHS` fuera de `src/server/`), pero es trabajo de la vertical de foto: **no** lo hago aquí para no pisar un cambio en vuelo.

**`2. Un test de la suite queda rojo por ese mismo cambio en vuelo.`**

`src/test/revision6.test.tsx:123` exige que `src/v2/runtime.tsx` contenga literalmente `gatePorts(createUnavailablePorts())`; ahora contiene `gatePorts(attachPhotoRuntimePorts(createUnavailablePorts(), …))`. El código sigue fail-closed (el adaptador de foto está **por debajo** del gate de capacidad), pero **la aserción es literal** y ya no coincide. **No** la edito: es una aserción de seguridad de otra vertical y cambiarla desde aquí sería debilitar un guard ajeno para poner mi gate en verde.

---

## F. Verificación

| Comprobación | Resultado |
|---|---|
| `tsgo --noEmit` | **limpio** (código de salida 0) |
| `settings-legal-reconciliation.test.tsx` + `hidden-surfaces.test.tsx` | **19/19 PASS** |
| Suite completa | **604 tests · 603 PASS · 1 FAIL** → `revision6.test.tsx:123`, por el cambio en vuelo de §E.2; **ningún fallo en archivos de este gate** |
| Red: hosts de Google | **0** en `/` y `/entrar` |
| Red: archivo de fuente | servido por `127.0.0.1:4390`, HTTP 200 |
| `document.fonts` | 2 caras `Inter`, 1 cargada; `check('16px Inter')` y `check('700 16px Inter')` → `true` |
| `grep` de `PENDING` en el packet | 4, ninguna de las tres decisiones |

---

## G. Evidencia

`evidence/account-deletion-privacy-r1/`

| Archivo | Qué prueba |
|---|---|
| `fonts.mjs` | captura CDP reproducible: hosts, archivos de fuente, `document.fonts`, computed style, overlay |
| `probe-harness.mjs` | diagnóstico del harness: overlay de Vite y estado de hidratación |
| `font-portada.png` · `font-entrar.png` | las dos superficies reales a 390 px, con Inter servida en local |
| `font-harness.png` | el harness con el overlay: prueba visual del hallazgo §E.1 |

---

## H. Veredicto

**`V2_ACCOUNT_DELETION_PRIVACY_OWNER_DECISIONS_APPLIED_AND_BACKEND_HANDOFF_READY`**

- Las tres decisiones están aplicadas en documento y, donde no dependía del backend (`D-PRIV-01`), también en código. **0 `PENDING`.**
- Los 7 días son coherentes en los tres documentos y **no** se publican en la app porque todavía no se pueden cumplir.
- El frontend permanece fail-closed: sin ruta, sin botón, sin plazo en pantalla.
- El handoff de backend define cuatro operaciones, tres estados y un modelo mínimo, **sin SQL**.

**STOP.** No se abre otro gate. Cero SQL, cero backend, cero Production, cero deploy.
