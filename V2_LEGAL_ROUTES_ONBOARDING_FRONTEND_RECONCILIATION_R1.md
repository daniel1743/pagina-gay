# V2_LEGAL_ROUTES_ONBOARDING_FRONTEND_RECONCILIATION_R1

**Rol:** AGENTE 1 CIAN — FRONTEND V2 / UX / ACCESSIBILITY / ROUTING / HONESTY
**Fecha:** 2026-10-29
**Modo:** FRONTEND ONLY. Cero SQL, cero mutación de backend, cero Production, cero deploy. **Ningún borrador legal publicado.**

---

## 0. Resultado en una tabla

| Campo | Valor |
|---|---|
| `CANONICAL_TERMS_ROUTE` | `/legal/terminos` |
| `CANONICAL_PRIVACY_ROUTE` | `/legal/privacidad` |
| `CANONICAL_NORMS_ROUTE` | `/legal/normas` |
| `LEGACY_NORMS_REDIRECT` | **PASS** (301, en servidor y en cliente) |
| `OLD_V1_NORMS_PRESENTED_AS_CURRENT` | **NO** |
| `LEGAL_DRAFT_PUBLISHED` | **NO** |
| `AGE_ACCEPTANCE_FRONTEND` | **VISUAL_ONLY** |
| `TERMS_ACCEPTANCE_FRONTEND` | **VISUAL_ONLY** |
| `PRIVACY_ACCEPTANCE_FRONTEND` | **VISUAL_ONLY** |
| `NORMS_ACCEPTANCE_FRONTEND` | **BLOCKED** |
| `LEGAL_RECEIPT_BACKEND_AVAILABLE` | **NO** |
| `BUILD` | **PASS** |
| `FULL_SUITE` | **658/658 · 55 archivos · 0 FAIL** |

**Veredicto: `V2_LEGAL_ROUTES_ONBOARDING_FRONTEND_READY`**

---

## A. Auditoría de rutas

| Ruta | Antes | Clasificación | Ahora |
|---|---|---|---|
| `/legal/terminos` | Dice «Texto vigente en preparación» | **MISLEADING** (contradicción: «vigente» + «en preparación») | **CORRECT** — «Texto en preparación», sin datos inventados |
| `/legal/privacidad` | Igual | **MISLEADING** | **CORRECT** |
| `/legal/normas` | Igual, y era la ruta de las normas sin decir que no existían | **MISLEADING** | **CORRECT** — superficie canónica propia (§B) |
| `/legal/seguridad` | «Texto vigente en preparación» | **MISLEADING** | **CORRECT** — «Contenido en preparación» |
| `/normas-comunidad` | Publicaba «Blindaje de comunidad Chactivo» (2026-04-12) como texto en vigor | **STALE + MISLEADING** | **LEGACY** — 301 a `/legal/normas` |
| `/crear-cuenta` | Casilla «Tengo 18 años o más **y acepto** los términos y la privacidad» — aceptaba texto inexistente | **MISLEADING** | **CORRECT** — autodeclaración de edad + aviso honesto (§E) |
| `/incorporacion` | Paso de normas con casilla apagada (correcto) pero sin explicar por qué, y el aviso de «Falta aceptar las normas» duplicado en dos bloques | **CORRECT PARCIAL** | **CORRECT** — bloque único con el motivo junto al control |
| Footer legal (`/`, `/faq`, `/global`, `/santiago`, `/mas-30`, `/es`, `/br`, `/mx`, `/ar`, `PreservedPage`) | Mezclaba `/normas-comunidad` con `/legal/*` | **BROKEN** (dos autoridades) | **CORRECT** — los cinco enlaces apuntan a `/legal/*` |
| Soporte (`/soporte`, `/soporte/nuevo`, `/soporte/$id`) | Salida «Leer las normas» → `/normas-comunidad` | **STALE** | **CORRECT** — salidas a `/faq` y `/legal/normas` con etiqueta que no promete texto |

`/legal/seguridad` no es un documento legal en sentido estricto (es el centro de seguridad), pero comparte el componente y por tanto el criterio de honestidad.

---

## B. `/legal/normas`

Es la ruta canónica y **no publica el borrador**. La superficie dice, por documento:

> **Normas de la comunidad**
> EN PREPARACIÓN
> **La versión definitiva está en preparación**
> Antes de participar tendrás acceso a las normas vigentes y deberás aceptarlas. Mientras no exista esa versión no publicamos un borrador ni damos por aceptado un texto que nadie ha aprobado.

La semántica pedida se mantiene; el copy se adaptó al sistema existente (`StatePanel` + chip «En preparación»), que es la forma en que esta app ya comunica estados no disponibles.

---

## C. `/normas-comunidad`

**301 permanente a `/legal/normas`, por dos vías independientes:**

1. **Servidor** — `src/v2/legacy-routes.json`: `{ "kind": "redirect", "source": "/normas-comunidad", "destination": "/legal/normas" }`. Se resuelve en `src/server.ts` **antes** del SSR, así que cubre enlaces externos y rastreadores que no ejecutan JS. Medido en el build real: `301 — location: /legal/normas` (también con barra final).
2. **Cliente** — `src/routes/normas-comunidad.tsx` hace `throw redirect({ to: '/legal/$slug', params: { slug: 'normas' }, statusCode: 301 })` en `beforeLoad`, porque la navegación SPA nunca pasa por el servidor.

**El texto V1 no se borró.** Vive en `src/forensics/v1-norms-2026-04-12.ts` con `status: 'NOT_IN_FORCE'`, `publishedAt: 2026-04-12`, `retiredAt: 2026-10-29`, íntegro (intro, resumen, aviso de privacidad y las cinco secciones), congelado con `Object.freeze`. Un test comprueba que **ningún módulo renderizable lo importa**: no tiene superficie.

También se retiró `/normas-comunidad` de `public-routes.json`, del `robots.txt` generado y del verificador de release — ver §I para la consecuencia SEO.

---

## D. Términos y privacidad

Siguen en modo «texto en preparación» y ahora lo dicen sin la contradicción anterior. Los cuatro documentos comparten un mapa único en `src/routes/legal/$slug.tsx`:

- **No** se pegó ninguno de los cuatro `.md`.
- **No** se inventó responsable legal, domicilio, RUT/NIF, proveedores, correo ni canal legal. Un test renderiza `/legal/terminos` y `/legal/privacidad` y falla si aparece un correo, `RUT`/`NIF`/`CIF`/`razón social`/`domicilio` o un patrón de RUT chileno.
- La frase «con los datos del responsable y la información de contacto» **declara el hueco**, no lo rellena: es lo que el owner debe decidir (`OI-01`..`OI-03`).

---

## E. Crear cuenta / onboarding

Flujo auditado con el arnés de revisión (`/__review?path=/incorporacion&stage=age_policy`), que monta el paso de edad y normas con fixtures sin tocar el runtime real.

| Control | Dónde | Clasificación | Qué lo sostiene |
|---|---|---|---|
| **Atestación 18+** | `/crear-cuenta` | **VISUAL_ONLY** | `auth.signUp` recibe sólo `{ email, password, displayName }`; la casilla no viaja al backend. Es autodeclaración, no verificación. |
| **Atestación 18+ (incorporación)** | `/incorporacion` paso 2 | **BACKEND_CERTIFIED** (cuando el backend responda) | `onboarding.acceptPolicyAge({ ...versions, ageAttestation })` — la operación existe en el contrato y hoy falla cerrada. |
| **Aceptación de términos** | `/crear-cuenta` | **VISUAL_ONLY** → ahora **NO SE PIDE** | Se sustituyó «acepto los términos» por «antes de participar verás y aceptarás… cuando estén publicados». No hay texto que aceptar. |
| **Aceptación de privacidad** | `/crear-cuenta` | **VISUAL_ONLY** → ahora **NO SE PIDE** | Igual. |
| **Aceptación de normas** | `/incorporacion` paso 3 | **BLOCKED** | `NORMS_RECORDABLE = false`: casilla apagada, paso nunca completado, motivo visible junto al control. |

Lo que se cambió en el registro:

```
Antes:  [x] Tengo 18 años o más y acepto los términos y la privacidad.
Ahora:  [x] Tengo 18 años o más.
        Antes de participar verás y aceptarás los términos, la privacidad y las normas
        cuando estén publicados. Todavía no hay una versión aprobada, así que ahora no
        te pedimos aceptar un texto que no existe.
```

---

## F. Fail-closed

- **Ningún recibo inventado.** No existe operación de aceptación de términos ni de privacidad en el contrato; el frontend no la fabrica. El único paso que exige recibo (normas) está bloqueado y lo dice.
- **Cero almacenamiento local como sustituto contractual.** Un test falla si `AuthForms.tsx` o `incorporacion/index.tsx` nombran `localStorage`, `sessionStorage` o `indexedDB`. La única marca local de la app sigue siendo la de LOCAL VISUAL QA, que es de presentación y está detrás de doble cerradura.
- **Composición de producción cerrada.** `ports.invoke('onboarding.acceptPolicyAge' | 'onboarding.complete')` devuelve `ok: false` con el manifiesto actual (0/102 disponibles).
- **`/incorporacion` sin sesión** no muestra el formulario: «Necesitas una cuenta para entrar.»

---

## G. Copy

| Término | Dónde se usa ahora | Dónde no |
|---|---|---|
| **borrador** | Sólo en comentarios de código y en el repo; nunca en pantalla | — |
| **en preparación** | Chip + título del `StatePanel` en los cuatro documentos | No se usa para nada publicado |
| **vigente** | Sólo en «las normas vigentes» como lo que *llegará* a existir | Se eliminó «Texto vigente en preparación» |
| **aceptado / aceptaste** | No aparece | No hay recibo backend: no se puede afirmar |

---

## H. Accesibilidad y responsive

Medido por CDP a **390×844** y **1280×800** (`evidence/legal-routes-r1/surfaces.json`):

| Comprobación | Resultado |
|---|---|
| Un solo `<h1>` por página | PASS en las 6 superficies + el paso de incorporación |
| Orden del outline | **Corregido**: el eslogan del panel de autenticación era un `<h2>` que aparecía antes del `<h1>`; ahora es un `<p>` con las mismas clases (idéntico visual) |
| Navegación por teclado | PASS — `Chactivo, inicio → Inicio → Términos → Privacidad → Normas → Centro de seguridad`, sin trampa de foco |
| Foco visible | PASS — `focus-visible` del token `brand` en todos los enlaces |
| Etiquetas de enlace | PASS — `aria-label="Chactivo, inicio"`, `aria-current="page"` en el documento activo, `nav aria-label="Documentos legales"` |
| Sin overlay de Vite | PASS en las 12 mediciones |
| Sin errores de consola | PASS en las 12 mediciones |
| Desbordamiento horizontal a 390 px | PASS (la nav de documentos hace scroll horizontal con `no-scrollbar`, no rompe el layout) |

---

## I. Tests y build

Suite completa: **55 archivos / 658 tests / 0 FAIL** (dos pasadas consecutivas). `tsgo --noEmit`: limpio. `vite build`: PASS.

Guard nuevo `src/test/legal-routes-onboarding.test.tsx` (15 tests) cubre los 8 puntos pedidos:

1. `/normas-comunidad` → 301 a `/legal/normas`, comprobado en el mapa SSR **y** en el `beforeLoad` de la ruta.
2. El texto V1 no se presenta como vigente: `NOT_IN_FORCE`, sin superficie, ningún import renderizable, y ni «Blindaje» ni «Cero tolerancia» aparecen en `/legal/normas`.
3. `/legal/normas` no publica el borrador (tampoco `2026-04-12` ni la fórmula «Al continuar en Chactivo»).
4. Términos/privacidad no inventan responsable, domicilio, RUT/NIF ni correo.
5. El onboarding no simula recibo: `NORMS_RECORDABLE = false`, sin storage, `auth.signUp` sin campos de aceptación, operaciones cerradas en producción.
6. Todos los enlaces legales usan uno de los cuatro slugs canónicos y ninguno apunta a la URL legada.
7. Build.
8. Suite.

Ajustados por coherencia: `settings-legal-reconciliation.test.tsx` (copy de normas), `hidden-surfaces.test.tsx` (salidas de soporte), `seo-redirect-preservation.test.ts` (la URL pasa de «no capturada» a redirección 301, y deja de estar en la lista indexable), `scripts/prepare-public-sitemap.mjs` y `scripts/verify-release-indexability.mjs` (el verificador ahora **exige** el 301 en lugar de exigir `index, follow`).

---

## J. Demo local

Dev server real: **http://127.0.0.1:4390** (`vite dev`, sin build, sin deploy).

| URL | Qué se ve |
|---|---|
| `/legal/terminos` | Texto en preparación, sin datos inventados |
| `/legal/privacidad` | Ídem |
| `/legal/normas` | «La versión definitiva está en preparación» |
| `/normas-comunidad` | Redirige a `/legal/normas` |
| `/crear-cuenta` | Edad como autodeclaración + aviso de que todavía no se acepta nada |
| `/incorporacion` | Fail-closed sin sesión; con el arnés: `/__review?embed=1&path=/incorporacion&stage=age_policy` |
| `/legal/seguridad`, `/` (footer legal) | Puntos de entrada actualizados |

Capturas: `evidence/legal-routes-r1/` — `m390-*.png` y `d1280-*.png` para las siete superficies.

---

## K. Lo que no se hizo, y lo que queda para el owner

- **No se publicó ningún borrador.** Los cuatro `.md` siguen intactos en la raíz del repo, sin tocar.
- **No se tocó** el contrato `2.0.0-design.2`, el manifiesto de capacidades ni ningún adapter de backend.
- **No hay `LEGAL_COUNSEL_REVIEW_`**: la revisión jurídica sigue pendiente por diseño; cuando llegue el texto aprobado, sustituye el `pendingBody` de cada documento y nada más.
- **`OI-01` / `OI-02` / `OI-03`** siguen abiertos: responsable, contacto y plazos no se inventaron.

### Consecuencia SEO que el owner debe conocer

`/normas-comunidad` era indexable en V1 (aunque fuera del sitemap). Ahora hace 301 a `/legal/normas`, que es **noindex** porque el documento no está publicado. Es la única opción honesta —no se puede mantener indexado un texto que no rige— pero **la señal acumulada de esa URL decaerá** hasta que exista texto aprobado. Si se prefiere conservarla, la alternativa sería publicar las normas aprobadas en `/legal/normas` e indexarla entonces.

### Observación de proceso

En una pasada intermedia la suite marcó 1 test en rojo (657/658) y **no se reprodujo** en dos pasadas idénticas posteriores. No se identificó el test responsable; se registra aquí en lugar de silenciarlo. Las dos pasadas de cierre son verdes.

---

**STOP.** Sin SQL. Sin Production. Sin deploy.
