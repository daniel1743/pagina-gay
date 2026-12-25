# R2.5 Stage B — Alcance final congelado del parche visual

- Tarea: `R2_5_STAGE_B_V2_VISUAL_PATCH_FINAL_SCOPE`
- Modo: `READ_ONLY_FINAL_SCOPE`
- Propietario: Daniel
- Fecha: 2026-10-24
- Checkpoint: `8796d7fb0d1ef1d81394435de2c12fe566a9c301` · rama `integrar-cambios`
- Preview de referencia: `dpl_EBkJ2gNeDYdVzP9LTy3Ko2hp32oZ`
- Proyecto Supabase: `uvggszuvxdrdbaaedqyr`

**No se ha editado, confirmado, desplegado ni mutado nada.** Los diffs de este documento están
propuestos y **no aplicados**. Los dos archivos implicados están limpios en el árbol de trabajo
frente a `HEAD` (verificado con `git status` y `git diff HEAD`).

---

## 0. Hecho determinante para todo el alcance: el tema es *light-only*

`src/contexts/ThemeContext.jsx:11` fija `DARK_MODE_ENABLED = false` y el bootstrap fuerza
`document.documentElement.classList.add('light')` en cada arranque. El tema oscuro está **conservado
pero inalcanzable** hoy.

Consecuencia práctica: en el producto real `--cv-content-primary` resuelve siempre a `#1b1e24` y
`--cv-surface-elevated` a `#ffffff`. Aun así, este informe verifica ambos temas como exige el gate:
el parche propuesto es correcto en los dos para `SEOLanding`, y deja documentada una limitación
latente en `NoindexRouteNotice` (§6).

Segundo hecho: los remapeos de `tailwind.config.js` (`slate-950 → #FFFFFF`, `slate-300 → #6B7280`)
son **estáticos**, no dependen del tema. Por eso `bg-slate-950/60` produce una tarjeta blanca en
cualquier tema.

---

## 1. Paquete de corrección — los cuatro defectos confirmados

Dos archivos, cuatro líneas. Ningún otro archivo, ningún token nuevo, ningún cambio en
`tailwind.config.js` ni en `index.css`.

### 1.1 `src/components/seo/SEOLanding.jsx:236` — H1 blanco sobre blanco

```diff
-            <h1 className="cv-display text-4xl font-black tracking-tight text-white sm:text-6xl">{h1}</h1>
+            <h1 className="cv-display text-4xl font-black tracking-tight text-[color:var(--cv-content-primary)] sm:text-6xl">{h1}</h1>
```

### 1.2 `src/components/seo/SEOLanding.jsx:232` — badge del héroe

```diff
-            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-sm font-medium text-cyan-100">
+            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-sm font-medium text-[color:var(--cv-action-guidance)]">
```

Cambia **una sola clase**; la píldora conserva forma, borde, fondo y tamaño. Es la corrección más
pequeña posible y usa un token canónico (azul `primary-ink`), no un hex nuevo.

> **Decisión de diseño pendiente del propietario.** Se conserva el tinte cian heredado del tema
> oscuro. Si la fidelidad a la paleta canónica (blanco/azul) exige la píldora azul completa, la
> alternativa es esta línea, con los mismos criterios de aceptación:
>
> ```diff
> -            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1.5 text-sm font-medium text-cyan-100">
> +            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[color:var(--cv-border-strong)] bg-[color:var(--cv-action-secondary)] px-3 py-1.5 text-sm font-medium text-[color:var(--cv-action-guidance)]">
> ```
>
> Ambas alcanzan AA en claro y en oscuro (§3). La segunda es más fiel a la paleta; la primera es
> más pequeña.

### 1.3 `src/components/seo/NoindexRouteNotice.jsx:83` — H1 invisible

```diff
-          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
+          <h1 className="text-3xl font-bold tracking-tight text-[color:var(--cv-content-primary)] sm:text-4xl">
```

### 1.4 `src/components/seo/NoindexRouteNotice.jsx:105` — botón outline invisible

```diff
-            className="border-white/15 text-white hover:bg-white/10"
+            className="border-[color:var(--cv-border-strong)] text-[color:var(--cv-content-primary)] hover:bg-[color:var(--cv-surface-hover)]"
```

Se sobrescriben las tres clases blancas que el componente añadía encima del `variant="outline"` de
`Button`. El botón no pierde tamaño, radio ni comportamiento: solo recupera borde y color de texto
del sistema visual.

---

## 2. Archivos requeridos

| Archivo | Líneas | Cambio |
| --- | --- | --- |
| `src/components/seo/SEOLanding.jsx` | 232, 236 | 2 clases de color |
| `src/components/seo/NoindexRouteNotice.jsx` | 83, 105 | 1 clase + 3 clases |

**Ningún otro archivo.** Sin cambios en `tailwind.config.js`, `src/index.css`, tokens, rutas,
componentes UI ni tests.

---

## 3. Contraste antes / después (WCAG 2.1)

Superficies reales medidas: tarjeta `SEOLanding` = `#ffffff`; tarjeta `NoindexRouteNotice` =
`bg-slate-950/60` sobre `--cv-page` `#f5f6f8` = `#fbfbfc`; badge SEO = `cyan-300/10` sobre blanco =
`#f0fdfe`; badge noindex = `cyan-500/10` sobre `#fbfbfc` = `#e3f4f8`.

| # | Elemento | Antes | Ratio | Después | Ratio | AA (4.5:1) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | SEO H1 | `#ffffff` / `#ffffff` | **1.00** | `#1b1e24` / `#ffffff` | **16.70** | ✅ |
| 2 | SEO badge | `#cffafe` / `#f0fdfe` | **1.08** | `#0d47b8` / `#f0fdfe` | **7.73** | ✅ |
| 2b | SEO badge (alt. canónica) | — | — | `#0d47b8` / `#ebf2fe` | **7.15** | ✅ |
| 3 | Noindex H1 | `#ffffff` / `#fbfbfc` | **1.03** | `#1b1e24` / `#fbfbfc` | **16.14** | ✅ |
| 4 | Noindex botón | `#ffffff` / `#fbfbfc` | **1.03** | `#1b1e24` / `#fbfbfc` | **16.14** | ✅ |

En tema oscuro (hoy inalcanzable): SEO H1 `#f8fafc` / `#17223a` = **15.13**; badge propuesto
`#6ee7f2` / `#22304d` = **9.00**; badge alternativo = **9.00**.

### 3.1 Elementos que ya cumplían y no se tocan

| Elemento | Ratio | Veredicto |
| --- | --- | --- |
| Subtítulo SEO `text-slate-300 → #6b7280` sobre blanco | 4.83 | AA |
| Párrafo noindex sobre `#fbfbfc` | 4.67 | AA |
| Botón primario noindex `#1b1e24` sobre `cyan-400` | 9.24 | AA/AAA |

### 3.2 Borde del botón outline (no textual)

`--cv-border-strong` (`#d4d8df`) sobre `#fbfbfc` = **1.38:1**. No alcanza 3:1 de contraste no
textual, pero WCAG 1.4.11 exige ese umbral para el límite que **identifica** un control; aquí el
control se identifica por su etiqueta a 16.14:1, y `#e7e9ed`/`#d4d8df` es el borde que el sistema
visual usa en toda la aplicación. Se documenta como decisión consciente; si el propietario exige
3:1, el sustituto es `text-…`/`border-[color:var(--cv-content-tertiary)]` (4.6:1), más pesado que el
diseño.

---

## 4. Matriz de rutas afectadas

### 4.1 `SEOLanding` — 11 variantes, **34 entradas de ruta** (33 en producción + 1 solo dev)

| Variante | H1 | Rutas |
| --- | --- | --- |
| `SEOLandingHome` | Entra y conversa con la comunidad | `/` |
| `SEOLandingChile` | Chat gay de Chile para conversar | `/chat-gay-chile`, `/chat-gay-chile/` |
| `SEOLandingSantiagoCentro` | Chat gay en Santiago Centro | `/chat-gay-santiago-centro`, `/chat-gay-santiago-centro/` |
| `SEOLandingArgentina` | Chat gay de Argentina | `/argentina`, `/ar`, `/ar/`, `/argentina/` |
| `SEOLandingBrasil` | Chat gay do Brasil | `/brasil`, `/br`, `/br/`, `/brasil/` |
| `SEOLandingMexico` | Chat gay de México | `/mexico`, `/mx`, `/mx/`, `/mexico/` |
| `SEOLandingEspana` | Chat gay de España | `/españa`, `/es`, `/es/`, `/españa/` (+ `/es-test`, solo desarrollo) |
| `SEOLandingCDMX` | Chat gay en CDMX | `/mx/cdmx`, `/mx/cdmx/` |
| `SEOLandingBuenosAires` | Chat gay en Buenos Aires | `/ar/buenos-aires`, `/ar/buenos-aires/`, `/argentina/buenos-aires`, `/argentina/buenos-aires/` |
| `SEOLandingMadrid` | Chat gay en Madrid | `/es/madrid`, `/es/madrid/` |
| `SEOLandingSaoPaulo` | Chat gay em São Paulo | `/br/sao-paulo`, `/br/sao-paulo/`, `/brasil/sao-paulo`, `/brasil/sao-paulo/` |

Un cambio en `SEOLanding.jsx:232/236` corrige las 34 entradas a la vez.

### 4.2 `NoindexRouteNotice` — **11 usos de ruta**

| Rutas | Badge |
| --- | --- |
| `/chat/conversas-libres`, `/chat/conversas-libres/` | Ruta legacy |
| `/chat`, `/chat/` | Ruta genérica |
| `/chat/global`, `/chat/global/` | Ruta histórica |
| `/chat/amistad`, `/chat/amistad/` | Sala archivada |
| `/chat/quedar-ya`, `/chat/quedar-ya/` | Sala archivada |
| `/premium` | No indexable — **solo para usuarios no registrados** (los registrados ven `PremiumPage`) |

Un cambio en `NoindexRouteNotice.jsx:83/105` corrige los 11 usos.

---

## 5. Comportamiento responsive

Ninguna clase de layout se modifica. Los cuatro cambios son exclusivamente de `color`, `border-color`
y `hover:bg`. Por tanto: mismas cajas, mismo flujo, mismos saltos `sm:` (`text-6xl` a ≥640 px,
36 px por debajo), sin desplazamiento acumulativo y sin desborde. La verificación lo comprueba
midiendo la caja del H1 antes y después.

---

## 6. Hallazgo de alcance — el defecto es más amplio que los cuatro confirmados

Durante la verificación aparecieron **seis elementos de texto más** con el mismo origen (colores
heredados del tema oscuro que no se remapean). **No forman parte del paquete de cuatro** y no se
proponen como cambio automático; se documentan para que el propietario decida si los incluye.

| Archivo:línea | Elemento | Actual | Ratio actual | Propuesta | Ratio propuesto |
| --- | --- | --- | --- | --- | --- |
| `SEOLanding.jsx:267` | Eyebrow «Antes de entrar» | `text-cyan-300` | **1.45** | `text-[color:var(--cv-action-guidance)]` | 8.04 |
| `SEOLanding.jsx:292` | Enlaces del nav secundario | `text-cyan-300` | **1.45** | idem | 8.04 |
| `SEOLanding.jsx:303` (×2) | Enlaces a normas y FAQ | `text-cyan-300` | **1.45** | idem | 8.04 |
| `NoindexRouteNotice.jsx:78` | Badge superior | `text-cyan-200` | **1.10** | `text-[color:var(--cv-action-guidance)]` | 7.73 |
| `NoindexRouteNotice.jsx:91` | Aviso de pie (footnote) | `text-amber-100` | **1.02** | `text-[color:var(--cv-warning)]` | 4.62 |
| `NoindexRouteNotice.jsx:77` | Borde de la tarjeta | `border-white/10` | **1.00** | `border-[color:var(--cv-border)]` | 1.18 |

Los iconos `text-cyan-200` (`SEOLanding.jsx:274, 301`) son **decorativos** (`aria-hidden`): quedan
exentos por WCAG 1.4.11 y no se tocan.

**Implicación honesta:** el paquete de cuatro deja la página accesible en sus dos titulares y su
llamada a la acción, pero **no** alcanza AA en el cuerpo completo: los enlaces a normas/FAQ, el
nav secundario y el aviso legal seguirían prácticamente invisibles. Si el objetivo del gate es
«corrección visual completa», recomiendo ampliar el paquete con estas seis líneas (8 en total, mismo
alcance de dos archivos, mismo riesgo). Queda a decisión del propietario.

---

## 7. Plan de regresión

### 7.1 Build

```bash
npm run build
```
Criterios: exit 0, `verify-no-secrets` PASS, 12 rutas SEO generadas, sin advertencias nuevas.

### 7.2 Suite completa — 132 pruebas, 0 fallos

| Gate | Runner | Pruebas |
| --- | --- | --- |
| `package test gate` | vitest | 70 |
| Contrato Stage B | `node --test` | 3 |
| Adaptadores seguros + polling | `node --test` | 10 |
| Migración de llamadores + E2E | vitest | 12 |
| Contratos de módulos enviados | vitest | 37 |
| **Total** | | **132** |

Estado exigido: idéntico al del baseline — **132/132, 0 fallos**. Cualquier variación detiene el gate.

### 7.3 Comprobaciones específicas del parche

- `grep` final: **0** ocurrencias de `text-white` en `SEOLanding.jsx` y en el `<h1>`/`<Button>` de `NoindexRouteNotice.jsx`.
- `git diff --stat` del commit: exactamente 2 archivos, ≤ 8 líneas.
- `RAW_DEPENDENCY_SCAN_PASS` sin cambios (0 referencias crudas entre usuarios, 0 suscripciones crudas).
- Grafo de módulos: 0 imports sin resolver.
- `npm run build` no altera los marcadores del bundle: `r25_safe_profile_list` 1, `r25_safe_presence_read` 2, `r25_safe_profile_read` 1, `r25_safe_top_participants` 0.

---

## 8. Checklist de certificación del futuro Preview

Solo Preview. Sin alias, sin `--prod`, sin variables de entorno, sin base de datos.

**Despliegue**
- [ ] `vercel deploy --yes` produce un deployment con `target: preview`.
- [ ] `vercel ls` muestra el nuevo como `Preview`; producción sigue con los deployments de 58/59 días.
- [ ] `chactivo.com` sigue sirviendo `/assets/index-bc764c90.js`.

**Bundle**
- [ ] Escaneo del cierre completo de JS/CSS del nuevo Preview: `firebase-web-api-key` = 2,
      literales `VITE_*` presentes, **0** JWT, **0** `sk-`, **0** `sk-ant-`, **0** `gsk_`,
      **0** `AKIA`, **0** tokens GitHub/Slack, **0** clave privada, **0** `sb_secret_`,
      **0** `service_role`, **0** host `*.supabase.co`.
- [ ] El CSS compilado contiene las reglas nuevas (`--cv-content-primary`, `--cv-action-guidance`,
      `--cv-border-strong`) y **no** contiene `.text-white` aplicado a los H1.

**Navegador (sin sesión)**
- [ ] 1440×900 y 390×844 sobre: `/`, una ruta por cada una de las 11 variantes, y las 5 rutas
      noindex (`/chat`, `/chat/global`, `/chat/amistad`, `/chat/quedar-ya`, `/chat/conversas-libres`).
- [ ] `getComputedStyle(h1).color` = `rgb(27, 30, 36)` en las 16 comprobaciones.
- [ ] Contraste medido **en el navegador** contra el fondo computado ≥ 4.5:1 (no inferido del CSS).
- [ ] Caja del H1 idéntica a la del Preview anterior (mismo `width`, `height`, `top`).
- [ ] `document.scrollWidth === innerWidth` en todas las rutas y ambos viewports.
- [ ] 0 errores de consola, 0 `pageerror`, 0 imágenes rotas.
- [ ] Navegación intacta: CTA del héroe → `/chat/principal`.

**Tema**
- [ ] Claro: valores esperados.
- [ ] Oscuro: hoy inalcanzable (`DARK_MODE_ENABLED = false`); se documenta como no ejercitable, no
      como PASS.

**Explícitamente NO certificable en este Preview** (sin cambios respecto del gate anterior):
`r25_safe_profile_list` en runtime, bloqueo bilateral en UI, perfiles inactivos, `r25_safe_top_participants`.
No se promueve ninguna a PASS por existir pruebas unitarias o RPC.

---

## 9. Rollback

| Objeto | Instrucción | Riesgo |
| --- | --- | --- |
| Código | `git revert <sha-del-parche>` (commit nuevo; **nunca** amend, rebase ni force-push) | nulo |
| Preview nuevo | ignorarlo o eliminarlo; no tiene alias | nulo |
| Preview anterior `dpl_EBkJ2gNe…` | sigue direccionable y es el fallback de comparación | nulo |
| Variables de entorno | no se tocan | — |
| Base de datos | no se toca | — |
| Producción / alias | no se tocan | — |
| Baseline de 180 archivos | intacta; el parche es un commit **encima** de `8796d7fb`, no lo reescribe | — |

Criterio de aborto: si el build falla, si la suite no da 132/132, si el escaneo encuentra una
categoría nueva, o si alguna medición de contraste no alcanza 4.5:1.

---

## 10. Guardas de arquitectura y seguridad

- No se habilita Supabase Auth; `VITE_AUTH_PROVIDER` sigue ausente.
- No se toca Firebase Auth, OPIN, `config/supabase.js` ni ningún backend.
- No se ejecuta SQL ni se accede a Auth de Producción.
- No se introduce ningún secreto nuevo ni variable `VITE_*`.
- No se crea ningún consumidor artificial de RPC.
- El incidente de credenciales de IA **sigue ABIERTO**; este parche no lo toca ni lo cierra.
- Sin fallback a lecturas crudas entre usuarios.

---

## 11. Estado de verificación de la evidencia

| Elemento | Estado |
| --- | --- |
| Ubicaciones de código | VERIFICADO (lectura directa, archivos limpios en `HEAD`) |
| Comportamiento CSS actual | VERIFICADO (CSS compilado del Preview + tokens) |
| Valores de contraste | VERIFICADO (cálculo WCAG sobre superficies compuestas) |
| Rutas afectadas | VERIFICADO (extraídas de `src/App.jsx`) |
| Tema oscuro | **NO EJERCITABLE** (`DARK_MODE_ENABLED = false`), analizado por tokens |
| Contraste renderizado del nuevo Preview | PENDIENTE — solo comprobable tras autorización |
| Naturaleza del `sk-` del bundle de Producción | **NO_VERIFICADO** (sigue abierto) |

---

## 12. Autorización de ejecución futura — bloque exacto

```
gate: R2_5_STAGE_B_V2_VISUAL_PATCH_APPLY_AND_PREVIEW
mode: EXPLICIT_VISUAL_PATCH_AND_PREVIEW_ONLY
project: CHACTIVO_V2
base_commit: 8796d7fb0d1ef1d81394435de2c12fe566a9c301

authorized:
  - edit exactly these files and lines, nothing else:
      src/components/seo/SEOLanding.jsx            line 232, line 236
      src/components/seo/NoindexRouteNotice.jsx    line 83, line 105
  - apply the extensions in section 6: {YES | NO}
  - badge treatment: {MINIMAL_ONE_CLASS | CANONICAL_BLUE_PILL}
  - run: npm run build; the 132-test suite; RAW_DEPENDENCY_SCAN
  - create ONE commit on integrar-cambios, parent 8796d7fb:
      message: "fix(seo): restore visible hero and legacy-route text"
  - push integrar-cambios (no force)
  - deploy ONE Vercel Preview of prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk
  - run the full credential scan over the new Preview closure
  - capture desktop and mobile evidence and certify

forbidden:
  - any other file edit
  - tailwind.config.js or index.css changes
  - global text-white replacement
  - amend, rebase, force-push, history rewrite
  - Vercel env variable mutation
  - production deploy, --prod, alias change
  - Supabase auth, SQL, RPC execution, user creation
  - OPIN or Firebase changes
  - Stage C, raw-read retirement
  - artificial RPC consumers

stop_after: Preview visual certification frozen.
do_not: merge to main, promote to production.
```

---

## 13. Estado final

```
READY_FOR_EXPLICIT_VISUAL_PATCH_AUTHORIZATION
```

Sin cambios aplicados. Sin commit, sin push, sin deploy, sin variables, sin SQL, sin alias,
sin Producción. Baseline de 180 archivos e historial intactos.
