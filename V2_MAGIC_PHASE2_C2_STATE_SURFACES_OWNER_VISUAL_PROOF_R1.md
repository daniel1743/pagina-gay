# V2_MAGIC_PHASE2_C2_STATE_SURFACES_OWNER_VISUAL_PROOF_R1

**Agente:** AGENTE 1 CIAN · **Rol:** INDEPENDENT VISUAL QA / OWNER PREVIEW
**Modo:** READ_ONLY EVIDENCE_CAPTURE + REVIEW_HARNESS · **Canónico:** `v2-integration/approved`
**Input:** `V2_MAGIC_PHASE2_STATE_SURFACES_C2_TARGETED_VISUAL_IMPLEMENTATION_R1`
**Fecha:** 2026-10-30

Misión: **mostrar al owner** los cambios visuales reales de C2 en SUPPORT UNAVAILABLE y
LEGAL STATE SURFACE. No se implementó, no se corrigió y **no se tocó código de producto**.

---

## 0. Lo que el owner debe ver (capturas directas)

Cuatro capturas, sin login, sin registro y sin tocar Production. En `_EVIDENCE/`:

| Superficie | Escritorio (1440×900) | Móvil (390×844) |
|---|---|---|
| SUPPORT UNAVAILABLE | `V2_SUPPORT_DESKTOP.png` | `V2_SUPPORT_MOBILE.png` |
| LEGAL STATE SURFACE | `V2_LEGAL_DESKTOP.png` | `V2_LEGAL_MOBILE.png` |
| Magic (sólo referencia legal) | `MAGIC_LEGAL_DESKTOP.png` | `MAGIC_LEGAL_MOBILE.png` |

Los 5 viewports completos de cada superficie están también en la carpeta
(`v2-soporte-<vp>.png`, `v2-legal-normas-<vp>.png`, `magic-legal-normas-<vp>.png`).

URIs directas de revisión (verificadas HTTP 200, sin sesión):

```text
SUPPORT_REVIEW_URL = http://localhost:4390/__review?embed=1&path=/soporte&theme=light&plan=free&res=normal&photo=blurred&notif=granted&stage=complete
LEGAL_REVIEW_URL   = http://localhost:4390/__review?embed=1&path=/legal/normas&theme=light&plan=free&res=normal&photo=blurred&notif=granted&stage=complete
```

El servidor de V2 está corriendo en `127.0.0.1:4390`; Magic quedó **apagado** después de
capturar la referencia legal.

---

## 1. Alcance y premisas corregidas

1. C2 sólo tocó **dos** archivos: `src/components/v2/SupportUnavailable.tsx` y
   `src/routes/legal/$slug.tsx`. `StatePanel`, `views.tsx` y las primitivas quedaron intactos.
   Este gate **no** los modifica.
2. Las rutas de soporte viven bajo `_app` (exigen sesión). Por eso ambas superficies se
   capturaron a través del **Visual Review Harness** (`/__review`), que monta el router real
   con fixtures visuales: no hay registro, login ni bypass de autenticación.
3. El slug legal real es **`normas`** (`DOCS` en `$slug.tsx` = `terminos`, `privacidad`,
   `normas`, `seguridad`). No se inventó ninguna ruta: `/legal/normas` existe y devuelve 200.
4. **Magic no tiene superficie de soporte.** `src/App.tsx` del prototipo no declara
   `/soporte` ni `/support`. La comparación de SUPPORT es por tanto **N/A**, no un fallo.
5. El prototipo Magic **sí publica texto legal completo** (borrador con aviso ámbar). V2
   muestra un estado *pendiente* porque el texto no está aprobado. Eso es una diferencia de
   **producto**, no de primitiva visual; no se penaliza.

---

## 2. Método

- Chrome real por CDP (`Emulation.setDeviceMetricsOverride`, `deviceScaleFactor = 1`), nunca
  `--window-size`.
- Viewports obligatorios: **390×844, 430×932, 768×1024, 1280×800, 1440×900**.
- Cada combinación superficie×viewport se mide con `getBoundingClientRect` + `getComputedStyle`
  y se guarda en `captures-v2.json` / `probe-c2.json`. Las cifras de este informe salen de
  esos archivos (`c2-visual-proof.json` las recompone y evalúa).
- El harness se invocó con `stage=complete`, tema claro, plan free, foto difuminada,
  notificaciones concedidas: estado normal de un usuario existente.

---

## 3. SUPPORT UNAVAILABLE — verificación

Ruta revisada: `/soporte` (componente `SupportUnavailable` dentro de `_app`).

| # | Requisito | Medición | Resultado |
|---|---|---|---|
| S-A | Frame centrado | márgenes iguales en todos los viewports: 16/16 · 16/16 · 96/96 · 352/352 · 432/432 | **PASS** |
| S-B | `max-w-xl` | `max-width: 576px` en los 5; ancho efectivo 358 · 398 · 576 · 576 · 576 | **PASS** |
| S-C | Superficie única | 1 tarjeta `rounded-2xl` (16 px) + `border 1px rgb(226,229,237)` + `bg rgb(255,255,255)` + `shadow-e1` | **PASS** |
| S-D | `StatePanel` body `max-w-sm` | `max-width: 384px`; ancho real 308 · 348 · 384 · 384 · 384 | **PASS** |
| S-E | `h1` correcto | `<h1>` con el texto contractual exacto, 18 px/700, lh 28, color `rgb(17,22,35)` | **PASS** |
| S-F | Acciones responsive | 186×44 y 187×44, radio 12, gap 8 px. En 768+ en una fila (8 px); en 390/430 apiladas (52 px de paso = 44 + 8), cada una centrada | **PASS** |
| S-G | Sin scroll horizontal | `scrollWidth == innerWidth` en los 5; sin texto recortado (0 elementos) | **PASS** |
| S-H | Fail-closed visible | El copy dice que el envío **todavía no está habilitado**; no hay campo, formulario, botón de envío, ticket ni canal de contacto | **PASS** |
| S-I | Sin promesa de soporte inexistente | Las dos acciones llevan a superficies reales: `/faq` (renderiza «Preguntas frecuentes», verificado) y `/legal/normas` (verificado 200) | **PASS** |

Geometría interna (1440×900): tarjeta x=432 w=576; icono reloj de arena 56×56, radio 16,
`bg rgb(224,239,253)` / `color rgb(14,116,214)`; título en x=528 w=384; acciones en y=333.

En móvil la tarjeta arranca 24 px bajo el header del shell (y=80) y en escritorio 32 px
(y=96); no hay salto ni hueco raro entre shell y frame.

---

## 4. SUPPORT — doble superficie (CRÍTICO)

```text
SUPPORT_DOUBLE_SURFACE = NO
```

Comprobación en tres pasos, en los 5 viewports:

1. **Cartas detectadas dentro de `main`:** exactamente **1** (la del frame), en los 5.
2. **Ancestro-tarjeta de una tarjeta:** **0** pares anidados.
3. **Superficies con fondo opaco y radio ≥ 8 dentro de la tarjeta:** **ninguna** (el único
   bloque coloreado es el icono de 56 px, que es un glifo, no una tarjeta).

El `StatePanel` no aporta borde ni fondo propios: sólo `flex flex-col items-center px-6 py-12`,
así que **no hay tarjeta dentro de tarjeta**.

---

## 5. LEGAL STATE SURFACE — verificación

Ruta revisada: `/legal/normas` (y los otros tres slugs para el copy).

| # | Requisito | Medición | Resultado |
|---|---|---|---|
| L-A | `max-w-xl` | `max-width: 576px`; ancho 358 · 398 · 576 · 576 · 576 | **PASS** |
| L-B | Centrada | dentro de `main` (max-w-3xl): 16/16 en móvil, 96/96 en escritorio | **PASS** |
| L-C | `rounded-2xl` | 16 px | **PASS** |
| L-D | Borde | `1px rgb(226, 229, 237)` | **PASS** |
| L-E | `bg-surface` | `rgb(255, 255, 255)` | **PASS** |
| L-F | `shadow-e1` | dos capas `rgba(17,22,35,.06) 0 1px 2px` + `rgba(17,22,35,.04) 0 1px 1px` | **PASS** |
| L-G | Copy legal real preservado | Comparado carácter a carácter en los 4 slugs (`terminos`, `privacidad`, `normas`, `seguridad`): título y cuerpo del estado **idénticos** al contrato del archivo | **PASS** |
| L-H | Estado «pending» honesto | Etiqueta «EN PREPARACIÓN» (12 px/700, `rgb(80,89,108)`), título de estado y cuerpo que dicen «en preparación» y **niegan** publicar un borrador o darlo por aceptado. Ni una línea afirma vigencia ni ofrece aceptar el texto | **PASS** |
| L-I | Acciones responsive | El frame de estado legal **no tiene acciones** (no promete ninguna salida) | **PASS (N/A)** |
| L-J | Sin scroll horizontal | `scrollWidth == innerWidth` en los 5; 0 elementos con texto recortado por elipsis | **PASS** |
| L-K | Jerarquía visible | H1 de página «Normas de la comunidad» (32 px/800) + título del estado en H3 (18 px/700) dentro de la tarjeta | **PASS** (nota OBS-LEG-3) |

Estructura de la página legal, medida en 1440×900: header oscuro de 64 px con «Inicio»;
`main` 768 px centrado con padding 24; tira de pestañas (4 documentos, 34 px de alto,
radio completo, activa en `rgb(23,98,240)`); etiqueta «EN PREPARACIÓN»; H1; tarjeta en
x=432 w=576.

---

## 6. LEGAL — doble superficie (CRÍTICO)

```text
LEGAL_DOUBLE_SURFACE = NO
```

El `main` legal tiene una sola tarjeta (el frame del estado) en los 5 viewports; no hay
ancestro-tarjeta, y no hay superficies opacas con radio ≥ 8 dentro de la tarjeta. La tira de
pestañas usa píldoras (`rounded-full`, 34 px) que **no** son contenedores de la tarjeta: están
en el flujo superior, fuera del frame.

---

## 7. Registro de observaciones (no cuentan como delta de C2)

| ID | Observación | ¿Delta corregible de C2? |
|---|---|---|
| OBS-LEG-1 | La tarjeta legal está centrada (x=432) bajo un H1 alineado a la izquierda (x=360): sangría de 72 px en 768+. Es literalmente lo que piden C2-02/C2-03 («centrado»); el owner decide si prefiere alinearla al bloque de texto. | No |
| OBS-LEG-2 | En 390/430 la tira de pestañas mide 706 px dentro de 358/398 con `overflow-x: auto` y scrollbar oculto: la pestaña activa queda recortada al cargar. No hay overflow de documento. Navegación heredada, no el frame de estado. | No |
| OBS-LEG-3 | El título del estado legal se renderiza H3 bajo el H1 de página (salto de nivel heredado; C2-04 dice «legal conserva heading semántico existente»). No es un defecto visual. | No |
| OBS-LEG-4 | «Inicio» del header legal mide 56×20 px (objetivo táctil recomendado 24×24). Header heredado, ajeno al frame C2. | No |
| OBS-SUP-1 | En 390/430 las dos acciones se apilan centradas a su ancho de texto (186/187 px), no a ancho completo. Es el comportamiento de `StatePanel`; Magic no tiene referencia de soporte para comparar. | No |

```text
C2_CORRECTABLE_DELTAS_REMAINING = 0
```

Ningún defecto visual medido en los dos frames de C2. Todo lo listado arriba es observación
externa al frame o decisión del owner.

---

## 8. Comparación con Magic

| Aspecto | Magic | V2 (C2) | Veredicto |
|---|---|---|---|
| Superficie de soporte | **no existe** (`App.tsx` sin `/soporte`) | frame único con estado pending | **N/A** |
| `shadow-e1` | `rgba(17,22,35,.06) 0 1px 2px` + `rgba(17,22,35,.04) 0 1px 1px` | **idéntico** | MATCH |
| Fondo de superficie | blanco | blanco | MATCH |
| Radio | 24 px (`rounded-3xl`, artículo completo) | 16 px (`rounded-2xl`, frame de estado) | SPEC_C2 (el brief pide `rounded-2xl`) |
| Borde | sin borde | `border-line` 1 px | SPEC_C2 |
| Contenido legal | borrador completo con aviso ámbar «Borrador — pendiente de revisión jurídica» | estado pendiente honesto, sin publicar borrador | PRODUCTO (no comparable) |
| H1 | 30 px en móvil / 36 px en ≥768 | 32 px fijo | Heredado, fuera de C2 |
| Medida del bloque | artículo 820 px en 1440 | tarjeta 576 px (`max-w-xl`) | SPEC_C2 |

No se penaliza nada de lo que Magic no puede ofrecer (soporte inexistente) ni lo que V2 hace
mejor (no publicar un borrador legal). Sólo se comparan primitivas visuales.

---

## 9. Integridad de código (slices)

Los cuatro archivos que definen el resultado visual de C2, hasheados antes y después de la
captura:

| Archivo | SHA-256 |
|---|---|
| `src/components/v2/SupportUnavailable.tsx` | `6e02951f50ef310bcf7b24ab23d9ca1a90e2d612dfa01990efa84a738a6eaa4f` |
| `src/routes/legal/$slug.tsx` | `6ff2010a7c1ae36b9eb07d97878f96ee995de3e0f2339e366c25fd5c259903ee` |
| `src/components/v2/ui/StatePanel.tsx` | `cdcd2cf6379e7d6b56a101e34f7b63e4b80f4fc33c11309cc00bcf24b6359c12` |
| `src/components/v2/views.tsx` | `faf5d8f287a20f3bacf64202becbbac0792d580cde31716ce71bc107f38ad806` |

```text
C2_SLICE_DIGEST = c71b63d510ffb9d41cc77f429f1f16495f84a567a1dae9e156a576780b09c0a7
```

Los hashes son **idénticos antes y después** de las capturas, del typecheck y del build: el
gate no escribió ni un byte en el árbol aprobado. `.output/` y los artefactos del build son
salidas ignoradas.

---

## 10. Typecheck y build (ejecutados externamente)

| Paso | Comando | Resultado |
|---|---|---|
| Typecheck | `./node_modules/.bin/tsgo.exe --noEmit` en `v2-integration/approved` | **PASS** (sin salida, exit 0) |
| Build | `node scripts/prepare-public-sitemap.mjs` + `./node_modules/.bin/vite.exe build` (Vite 8.1.5 + Nitro) | **PASS** (`✓ built in 5.41s`, `EXIT=0`) |

```text
TYPECHECK = PASS
BUILD = PASS
```

Contexto honesto: `npm run typecheck` intentó bajar `tsgo` del registro (E404) porque `npx` no
resolvió el binario local; se ejecutó el binario **local** del proyecto. El build canónico usa
Bun (`bun scripts/prepare-public-sitemap.mjs`), que no está en PATH en este entorno; se corrió
el mismo script con Node y después `vite build`. El build productivo y Nitro terminaron sin
errores. No se modificaron dependencias, `node_modules` ni configuración.

---

## 11. Preview y estado de servidores

| Servidor | Puerto | Estado | HTTP |
|---|---|---|---|
| V2 canónico (`v2-integration/approved`) | 4390 | **RUNNING** | `/` 200 · `/__review?path=/soporte` 200 · `/__review?path=/legal/normas` 200 |
| Magic (referencia legal) | 4410 | **STOPPED** tras capturar | — |

```text
PREVIEW_SERVER_STATUS = RUNNING
SUPPORT_REVIEW_URL = http://localhost:4390/__review?embed=1&path=/soporte&theme=light&plan=free&res=normal&photo=blurred&notif=granted&stage=complete
LEGAL_REVIEW_URL = http://localhost:4390/__review?embed=1&path=/legal/normas&theme=light&plan=free&res=normal&photo=blurred&notif=granted&stage=complete
```

Ninguna de las dos URLs pide registro, login ni credenciales, y ninguna toca Production.
Se mantuvo **sólo V2** levantado: Magic se cerró al terminar su captura.

---

## 12. Integridad del gate

```text
CODE_CHANGED = NO
APPROVED_CHANGED = NO
BACKEND_CHANGED = NO
SQL_EXECUTED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
```

Evidencia: 25 archivos en `V2_MAGIC_PHASE2_C2_STATE_SURFACES_OWNER_VISUAL_PROOF_R1_EVIDENCE/`
(15 capturas de viewport, 6 capturas «owner», 2 capturas crudas en JSON, 1 sonda estructural,
1 registro `c2-visual-proof.json`).

---

## 13. OUTPUT

```text
C2_VIEWPORTS = 5/5
C2_IMPLEMENTATION_VISIBLE = YES
SUPPORT_DOUBLE_SURFACE = NO
LEGAL_DOUBLE_SURFACE = NO
C2_CORRECTABLE_DELTAS_REMAINING = 0
TYPECHECK = PASS
BUILD = PASS
PREVIEW_SERVER_STATUS = RUNNING
SUPPORT_REVIEW_URL = http://localhost:4390/__review?embed=1&path=/soporte&theme=light&plan=free&res=normal&photo=blurred&notif=granted&stage=complete
LEGAL_REVIEW_URL = http://localhost:4390/__review?embed=1&path=/legal/normas&theme=light&plan=free&res=normal&photo=blurred&notif=granted&stage=complete
CODE_CHANGED = NO
PRODUCTION_CHANGED = NO
DEPLOY = NO
VEREDICTO: V2_MAGIC_PHASE2_C2_STATE_SURFACES_OWNER_VISUAL_PROOF_READY
STOP.
```

---

## 14. Resumen para el owner (dos frases)

Soporte se ve como una tarjeta blanca centrada de 576 px con el reloj de arena, el texto «no
está habilitado» y dos botones reales (FAQ y normas), y legal se ve como una tarjeta igual de
ancha bajo «EN PREPARACIÓN», con el texto honesto de que aún no hay versión aprobada.
Ninguna de las dos es una tarjeta dentro de otra tarjeta, ninguna desborda a lo ancho en los
cinco tamaños, y no queda ninguna corrección visual pendiente en estos dos frames.
