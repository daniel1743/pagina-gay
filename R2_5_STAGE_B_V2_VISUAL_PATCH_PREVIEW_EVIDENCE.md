# R2_5_STAGE_B_V2 — VISUAL PATCH APPLY & PREVIEW RECERTIFICATION · EVIDENCIA

- **Gate**: `R2_5_STAGE_B_V2_VISUAL_PATCH_APPLY_AND_PREVIEW_RECERTIFICATION`
- **Modo**: `EXPLICIT_LIMITED_VISUAL_PATCH_AND_PREVIEW_ONLY`
- **Autorización del propietario**: `APPROVED_WITH_GUARDS` · `visual_style: CANONICAL_BLUE_PILL` · `include_additional_contrast_fixes: YES` · `production_deployment: NOT_AUTHORIZED` · `supabase_auth_cutover: NOT_AUTHORIZED` · `stage_c: NOT_AUTHORIZED`
- **Fecha de ejecución**: 2026-10-25 (America/Santiago)
- **Estado final**: **`VISUAL_PREVIEW_PASS`**

---

## 1. Preflight (paso 0)

| Comprobación | Resultado |
| --- | --- |
| `HEAD` local = base autorizada | ✅ `8796d7fb0d1ef1d81394435de2c12fe566a9c301` |
| Remoto no avanzado (`git ls-remote`) | ✅ `origin/integrar-cambios` = mismo SHA |
| Rutas permitidas limpias antes de editar | ✅ los 2 archivos sin cambios pendientes |
| Trabajo ajeno en el árbol preservado | ✅ 739 entradas ajenas; sin `reset`, `stash` ni `clean` |
| Solapamiento con cambios ajenos | ✅ ninguno en los 2 archivos |
| Cambios coinciden con el diagnóstico congelado (Gate B) | ✅ mismos 4 defectos + 6 hallazgos adicionales autorizados |

---

## 2. Cambios aplicados (autorizados: 2 archivos, solo `className`)

`src/components/seo/SEOLanding.jsx` y `src/components/seo/NoindexRouteNotice.jsx`.
Sin cambios en lógica, JSX estructural, tokens, Tailwind global ni `index.css`.

```diff
--- a/src/components/seo/NoindexRouteNotice.jsx
+++ b/src/components/seo/NoindexRouteNotice.jsx
@@ -76,4 +76,4 @@
-      <div className="mx-auto flex max-w-3xl flex-col gap-6 rounded-3xl border border-white/10 bg-slate-950/60 p-6 shadow-2xl backdrop-blur sm:p-10">
-        <div className="inline-flex w-fit rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200">
+      <div className="mx-auto flex max-w-3xl flex-col gap-6 rounded-3xl border border-[color:var(--cv-border)] bg-[color:var(--cv-surface-elevated)] p-6 shadow-2xl backdrop-blur sm:p-10">
+        <div className="inline-flex w-fit rounded-full border border-[color:var(--cv-border-strong)] bg-[color:var(--cv-action-secondary)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-[color:var(--cv-action-guidance)]">
@@ -82,3 +82,3 @@
-          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
+          <h1 className="text-3xl font-bold tracking-tight text-[color:var(--cv-content-primary)] sm:text-4xl">
@@ -90,3 +90,3 @@
-        <div className="rounded-2xl border border-amber-300/20 bg-amber-400/10 px-4 py-3 text-sm leading-6 text-amber-100">
+        <div className="rounded-2xl border border-amber-300/20 bg-amber-400/10 px-4 py-3 text-sm leading-6 text-[color:var(--cv-content-primary)]">
@@ -104,3 +104,3 @@
-            className="border-white/15 text-white hover:bg-white/10"
+            className="border-[color:var(--cv-border-strong)] text-[color:var(--cv-content-primary)] hover:bg-[color:var(--cv-surface-hover)]"

--- a/src/components/seo/SEOLanding.jsx
+++ b/src/components/seo/SEOLanding.jsx
@@ -231,3 +231,3 @@
-            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-sm font-medium text-cyan-100">
+            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[color:var(--cv-border-strong)] bg-[color:var(--cv-action-secondary)] px-3 py-1.5 text-sm font-medium text-[color:var(--cv-action-guidance)]">
@@ -235,3 +235,3 @@
-            <h1 className="cv-display text-4xl font-black tracking-tight text-white sm:text-6xl">{h1}</h1>
+            <h1 className="cv-display text-4xl font-black tracking-tight text-[color:var(--cv-content-primary)] sm:text-6xl">{h1}</h1>
@@ -266,3 +266,3 @@
-            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-cyan-300">Antes de entrar</p>
+            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[color:var(--cv-action-guidance)]">Antes de entrar</p>
@@ -291,3 +291,3 @@
-                    <a key={link.href} href={link.href} className="font-medium text-cyan-300 underline-offset-4 hover:underline focus:outline-none focus:ring-2 focus:ring-cyan-200">{link.label}</a>
+                    <a key={link.href} href={link.href} className="font-medium text-[color:var(--cv-action-guidance)] underline-offset-4 hover:underline focus:outline-none focus:ring-2 focus:ring-cyan-200">{link.label}</a>
@@ -302,3 +302,3 @@
-          <p className="mx-auto mt-3 max-w-2xl leading-7 text-muted-foreground">Revisa las <a href="/normas-comunidad" className="font-semibold text-cyan-300 underline-offset-4 hover:underline">normas de la comunidad</a> y la <a href="/faq" className="font-semibold text-cyan-300 underline-offset-4 hover:underline">FAQ</a> antes de continuar.</p>
+          <p className="mx-auto mt-3 max-w-2xl leading-7 text-muted-foreground">Revisa las <a href="/normas-comunidad" className="font-semibold text-[color:var(--cv-action-guidance)] underline-offset-4 hover:underline">normas de la comunidad</a> y la <a href="/faq" className="font-semibold text-[color:var(--cv-action-guidance)] underline-offset-4 hover:underline">FAQ</a> antes de continuar.</p>
```

**No tocados deliberadamente**: subtítulo `text-slate-300` (4.83:1), párrafo noindex `text-slate-300` (4.67:1), botón primario `bg-cyan-400 text-slate-950` (9.24:1), iconos decorativos `text-cyan-200` (274/301, `aria-hidden`), `backdrop-blur` (ahora inerte, sin coste visual).

Regla respetada: sin reemplazos masivos de `text-white`, sin cambios globales de Tailwind, sin tokens nuevos.

---

## 3. Commit y integridad de release

| Dato | Valor |
| --- | --- |
| Commit delta | `f2d9d7d1ff793d9f43a59a1d8a1fbc5219375ddc` |
| Padre | `8796d7fb0d1ef1d81394435de2c12fe566a9c301` |
| Mensaje | `fix(seo): restore visible hero and legacy-route text` |
| Autor / fecha | daniel · 2026-10-25T00:01:11-03:00 |
| Archivos en el commit | **exactamente 2** |
| Diffstat | `2 files changed, 10 insertions(+), 10 deletions(-)` |

Integridad:

- ✅ El commit original de **180 archivos** (`8796d7fb`) permanece íntegro como padre directo, sin reescritura.
- ✅ `no_amend`, `no_rebase`, `no_force_push`, `no_git_add_dot`, `no_git_add_all` — se usó `git --literal-pathspecs add -- <2 rutas>`.
- ✅ Push normal: `8796d7fb..f2d9d7d1` a `origin/integrar-cambios`.
- ✅ Las 739 entradas ajenas del árbol siguen intactas y **no** entraron al commit.

---

## 4. Build y regresión

| Comprobación | Resultado |
| --- | --- |
| `npm run build` | ✅ exit 0 (ejecutado dos veces: antes y después de la corrección del footnote) |
| Secret guard (`verify-no-secrets.mjs`) | ✅ PASS |
| Generación estática SEO | ✅ 12 rutas |
| Suite de tests | ✅ **132/132** |
| Desglose | 70 + 3 + 10 + 12 + 37 |
| `RAW_DEPENDENCY_SCAN` | ✅ `RAW_DEPENDENCY_SCAN_PASS` — 8 self-only, **0** cross-user, **0** realtime crudo |

Tests re-ejecutados sobre el estado final del código (idéntico al commiteado).

---

## 5. Contraste WCAG 2.1 — antes / después

Antes = valores calculados sobre superficies compuestas reales (Gate B). Después = **medidos en navegador** sobre el Preview desplegado (estilos computados, fondo resuelto por apilamiento).

| # | Elemento | Antes | Ratio | Después | Ratio | AA 4.5:1 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | SEO H1 | `#ffffff` / `#ffffff` | 1.00 | `#1b1e24` / `#ffffff` | **16.70** | ✅ |
| 2 | SEO badge (pill azul canónica) | `#cffafe` / `#f0fdfe` | 1.08 | `#0d47b8` / `#ebf2fe` | **7.15** | ✅ |
| 3 | Noindex H1 | `#ffffff` / `#fbfbfc` | 1.03 | `#1b1e24` / `#ffffff` | **16.70** | ✅ |
| 4 | Noindex botón outline | `#ffffff` / `#fbfbfc` | 1.03 | `#1b1e24` / `#f6f7f9` | **15.58** | ✅ |
| 5 | Noindex footnote (fix adicional) | `#fef3c7` (amber-100) / `#f8eee6` | 1.02 | `#1b1e24` / `#f8eee6` | **14.57** | ✅ |
| 6 | SEO eyebrow «Antes de entrar» | `#67e8f9` / `#ffffff` | 1.45 | `#0d47b8` / `#ffffff` | **8.04** | ✅ |
| 7 | SEO enlaces (nav secundaria, normas, FAQ) | `#67e8f9` / `#ffffff` | 1.45 | `#0d47b8` / `#ffffff` | **8.04** | ✅ |

Elementos no parcheados que ya cumplían (verificados en Preview): subtítulo SEO 4.83 · párrafo noindex 4.67 · botón primario noindex 9.24 · enlace de pie «Preguntas Frecuentes» 6.57.

**Nota de regresión corregida en vuelo**: la primera versión del footnote usaba `--cv-warning` sobre la nueva tarjeta blanca y medía **4.38:1** (por debajo de AA). Se corrigió a `--cv-content-primary` antes de commitear → 14.57:1. El build y los 132 tests se re-ejecutaron después.

**Tema oscuro**: `DARK_MODE_ENABLED = false` (`src/contexts/ThemeContext.jsx:11`) y bootstrap que fuerza `.light` ⇒ la variante oscura **no es alcanzable en runtime**. Los tokens oscuros existen y el parche los respeta (`#f8fafc`/`#17223a` = 15.13; `#6ee7f2`/`#22304d` = 9.00), pero **no se certifica renderizado oscuro**: `NO_VERIFICADO` por diseño, no por fallo.

**Contraste no textual (1.4.11)**: el borde del botón outline queda en `--cv-border-strong` (`#d4d8df`) ≈ 1.38:1 sobre blanco. Se mantiene la decisión consciente documentada en Gate B §3.2: el control se identifica por su etiqueta a 15.58:1 y ese es el borde canónico del sistema visual. Queda como observación abierta, no como bloqueo.

---

## 6. Matriz de rutas × viewport (medida en el Preview desplegado)

7 rutas × 2 viewports = 14 mediciones, réplica byte a byte del Preview protegido.

| Viewport | Ruta | H1 | Badge | Enlaces SEO | Footnote | Outline | Overflow X | Errores JS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| desktop 1440 | `/` | 16.70 (60px) | 7.15 | 8.04/8.04/8.04 | — | — | 0 | 0 |
| desktop 1440 | `/es` | 16.70 (60px) | 7.15 | 8.04/8.04/8.04 | — | — | 0 | 0 |
| desktop 1440 | `/chat-gay-chile` | 16.70 (60px) | 7.15 | 8.04/8.04/8.04 | — | — | 0 | 0 |
| desktop 1440 | `/ar/buenos-aires` | 16.70 (60px) | 7.15 | 8.04/8.04/8.04 | — | — | 0 | 0 |
| desktop 1440 | `/chat` | 16.70 (36px) | 7.15 | 6.57 (pie) | 14.57 | 15.58 | 0 | 0 |
| desktop 1440 | `/chat/global` | 16.70 (36px) | 7.15 | 6.57 (pie) | 14.57 | 15.58 | 0 | 0 |
| desktop 1440 | `/chat/amistad` | 16.70 (36px) | 7.15 | 6.57 (pie) | 14.57 | 15.58 | 0 | 0 |
| mobile 390 | `/` | 16.70 (36px) | 7.15 | 8.04/8.04/8.04 | — | — | 0 | 0 |
| mobile 390 | `/es` | 16.70 (36px) | 7.15 | 8.04/8.04/8.04 | — | — | 0 | 0 |
| mobile 390 | `/chat-gay-chile` | 16.70 (36px) | 7.15 | 8.04/8.04/8.04 | — | — | 0 | 0 |
| mobile 390 | `/ar/buenos-aires` | 16.70 (36px) | 7.15 | 8.04/8.04/8.04 | — | — | 0 | 0 |
| mobile 390 | `/chat` | 16.70 (30px) | 7.15 | 6.57 (pie) | 14.57 | 15.58 | 0 | 0 |
| mobile 390 | `/chat/global` | 16.70 (30px) | 7.15 | 6.57 (pie) | 14.57 | 15.58 | 0 | 0 |
| mobile 390 | `/chat/amistad` | 16.70 (30px) | 7.15 | 6.57 (pie) | 14.57 | 15.58 | 0 | 0 |

- **Sin overflow horizontal** en ningún caso (`scrollWidth − innerWidth = 0`).
- **Cero errores** de consola o `pageerror` en las 14 cargas.
- Comportamiento responsive preservado: escalas tipográficas intactas (`sm:` sin cambios), apilado de botones noindex correcto en móvil.
- Navegación verificada: clic en CTA del hero → `/chat/principal` en desktop y móvil, sin errores.
- Capturas: `desktop-landing.png`, `desktop-noindex.png`, `mobile-landing.png`, `mobile-noindex.png` (inspeccionadas visualmente: H1, pill azul, eyebrow, enlaces, tarjeta, footnote y botón outline legibles y fieles a la paleta).

Alcance de rutas cubierto por los 2 componentes (construidas en `src/App.jsx`): 11 variantes `SEOLanding` (34 entradas de ruta) + 10 rutas `NoindexRouteNotice` (+1 `/premium` condicional). La muestra medida cubre representantes de cada familia en ambos temas de layout.

---

## 7. Escaneo de credenciales del cierre JS del Preview

Clausura completa de assets resuelta desde `index.html` del Preview: **73 archivos** (JS/CSS/HTML). Los literales nunca se imprimen.

| Categoría | Ocurrencias |
| --- | --- |
| JWT / anon key | **0** |
| `sk-` (OpenAI-style) | **0** |
| `sk-ant-` (Anthropic) | **0** |
| `gsk_` (Groq) | **0** |
| AWS access key | **0** |
| GitHub token | **0** |
| Slack token | **0** |
| Bloque de clave privada | **0** |
| `sb_secret_` | **0** |
| `service_role` (literal) | **0** |
| `SUPABASE_SERVICE_ROLE` (variable) | **0** |
| Host `*.supabase.co` | **0** |
| Firebase Web API key (pública por diseño) | 2 — `assets/App-2d959d3e.js` |
| Literales de nombre `VITE_*` | 27 — `assets/App-2d959d3e.js` |

Los 2 hits de Firebase son la clave web pública, presente por diseño en todo cliente Firebase; los 27 `VITE_` son **nombres** de variable, no valores.

Contraste con el `dist` local: mostraba 1 JWT y 2 claves Firebase porque el `.env` local (ignorado, `.gitignore:24`) define 3 variables Supabase que Vercel nunca ve. **El escaneo del Preview es el autoritativo** y está limpio.

---

## 8. Preview desplegado

| Dato | Valor |
| --- | --- |
| Deployment ID | `dpl_4JzEQbBFHxTigP2CjrbuEN2Q3Xud` |
| URL | https://pagina-gay-16fzvrm02-daniels-projects-29fb139e.vercel.app |
| Target | **preview** |
| Estado | ● Ready |
| Creado | 2026-10-25 00:02:00 −03 |
| Variables de entorno | **sin cambios** |
| Alias de Production | **no modificado** |
| `--prod` | **no usado** |

---

## 9. Producción intacta

- `vercel ls`: las tres implementaciones de Production siguen con **58 d / 58 d / 59 d**, sin despliegue nuevo.
- `https://chactivo.com/` sigue sirviendo `/assets/index-bc764c90.js` (bundle previo al parche).
- Sin cambios de alias, sin promoción de Preview, sin acceso ni mutación a Supabase Production.

---

## 10. Bloqueos y asuntos abiertos (no resueltos por este gate)

1. **Incidente histórico de credenciales AI: ABIERTO.** La naturaleza del match `sk-` del bundle de producción antiguo (`live-index-bc764c90.js`) sigue **`NO_VERIFICADO`**; no se declara neutralizado. Requiere revocación del lado del proveedor con evidencia.
2. **Supabase Auth: NO activado.** `VITE_AUTH_PROVIDER=supabase` no se tocó; `isSupabaseConfigured()` sigue condicionando el arranque.
3. **OPIN bajo Supabase Auth: NO compatible todavía.** `opinService.js` depende de `auth.currentUser.uid` (Firebase) en 14 puntos; `createOpinPost` lanzaría `'Usuario no autenticado'` y `canCreatePost` devolvería `no_auth`. Además, el guard de línea 46 corta antes de `isBlockedBetween`, dejando el chequeo de bloqueo silenciosamente omitido.
4. **AdminPage desactivada en modo Supabase** (`src/pages/AdminPage.jsx:90-95`) — decisión conocida, sin cambios.
5. **`r25_safe_top_participants`**: sin consumidor público determinista; no se insertaron consumidores artificiales.
6. **Contraste no textual del borde outline** (1.38:1): decisión consciente documentada, abierta si el propietario exige 1.4.11 estricto.
7. **Tema oscuro**: no certificable en runtime (código light-only).
8. **Stage C**: no iniciado.

---

## 11. Guardias respetadas (verificación)

| Guardia | Estado |
| --- | --- |
| Solo 2 archivos permitidos modificados | ✅ |
| Solo clases visuales (sin lógica) | ✅ |
| Sin `VITE_AUTH_PROVIDER=supabase` | ✅ |
| Sin cambio de autenticación Firebase | ✅ |
| Sin cambio en OPIN | ✅ |
| Sin acceso/mutación a Supabase Production | ✅ |
| Sin SQL / RPC / RLS / políticas | ✅ |
| Sin Stage C | ✅ |
| Sin nuevos fallbacks Firebase o de datos crudos | ✅ |
| Sin forzar consumidores admin-only en runtime público | ✅ |
| Sin afirmar certificación de RPC autenticado | ✅ |
| Sin literales secretos impresos | ✅ |
| Sin despliegue a Production | ✅ |

---

## 12. Rollback

Si el propietario rechaza el resultado visual:

```bash
git revert --no-edit f2d9d7d1     # crea un commit de reversión, sin reescribir historia
git push origin integrar-cambios
```

Alternativa sin commit (solo revertir la vista): desplegar el Preview del commit padre `8796d7fb` (`npx vercel deploy 8796d7fb --yes`), que reconstruye el estado previo con los 180 archivos intactos. En ambos casos Production no se ve afectada porque nunca recibió el parche.

---

## 13. Estado final

**`VISUAL_PREVIEW_PASS`**

Los cuatro defectos confirmados y los seis hallazgos adicionales autorizados están corregidos, medidos en el Preview desplegado, con AA cumplido en las siete rutas y dos viewports probados, build limpio, 132/132 tests, `RAW_DEPENDENCY_SCAN_PASS`, escaneo de credenciales limpio y Production comprobadamente intacta.

Nada se promovió a Production. El incidente de credenciales AI permanece **ABIERTO**.
