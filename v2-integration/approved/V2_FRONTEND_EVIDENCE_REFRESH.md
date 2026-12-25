# V2 · Frontend evidence refresh (Gate 5)

Fecha: 2026-10-27 · Workspace: `v2-integration/approved` · Navegador de capturas: Chrome headless (CDP) · Servidor: `vite dev` en `127.0.0.1:5173` con `VITE_LOCAL_VISUAL_QA=true`, pantallas renderizadas vía `/__review?embed=1`.

Sin deploy, sin commit, sin dependencias nuevas. No se tocó `src/contracts/**`, ni Agent 2, ni Agent 3.

---

## N3 · Build limpio

```
node scripts/prepare-public-sitemap.mjs
node node_modules/vite/bin/vite.js build
exit=0 · 27,45 s · salida en .output/ (public 1,3 MB · server 2,2 MB)
```

`public/sitemap.xml` queda **vacío** tras el build (fail-closed): el script sólo escribe `<loc>` con `VITE_PUBLIC_INDEXABLE=true`, que el build no fija.

## K1 · Tamaños de bundle (medidos sobre `.output/public/assets`, gzip nivel 9)

| Archivo | raw | gzip |
|---|---:|---:|
| `index-*.js` (entry) | 389,0 kB | **115,0 kB** |
| `createLucideIcon-*.js` | 177,5 kB | 58,5 kB |
| `styles-*.css` | 96,7 kB | **16,2 kB** |
| `routes-*.js` | 13,9 kB | 4,6 kB |
| `perfil-*.js` | 12,3 kB | 4,3 kB |
| `personas-*.js` | 11,6 kB | 3,8 kB |
| **Total JS (86 archivos)** | 786,5 kB | **262,2 kB** |
| **Total CSS** | 96,7 kB | **16,2 kB** |

Lectura: el entry (115 kB gzip) y el chunk de iconos (58,5 kB gzip) concentran el 66 % del JS. Las rutas pesadas son pequeñas (≤ 4,6 kB gzip) porque el split funciona. No se propone cambio: reducir el entry exige decisión de arquitectura (p. ej. iconos por import directo), fuera del alcance de este gate.

## J6 · Contraste (calculado con la luminancia relativa WCAG sobre los tokens reales de `src/styles.css`)

Script reproducible: `evidence/gate5-evidence-refresh/contrast-audit.mjs` (`node …` desde la raíz del workspace).

| Par | Light | Dark | Umbral |
|---|---:|---:|---|
| `fg` / `surface` | 18,06 ✅ | 15,95 ✅ | 4,5 |
| `fg-muted` / `surface` | 7,03 ✅ | 8,25 ✅ | 4,5 |
| `fg-subtle` / `surface` (13 px) | **3,75 ❌** | 4,52 ✅ | 4,5 |
| `fg-subtle` / `canvas` | **3,50 ❌** | 4,84 ✅ | 4,5 |
| `fg-muted` / `surface-muted` | 6,22 ✅ | 7,11 ✅ | 4,5 |
| blanco / `brand` (botón principal) | 5,20 ✅ | **3,98 ❌** | 4,5 |
| blanco / `brand-strong` (hover) | 7,18 ✅ | **3,00 ❌** | 4,5 |
| blanco / `accent` (badge no leídas, 10 px) | **3,46 ❌** | **3,15 ❌** | 4,5 |
| blanco / `chrome` (tarjeta Personas) | 18,93 ✅ | 19,89 ✅ | 4,5 |
| `success` / `chrome` ("En línea") | 4,95 ✅ | 9,04 ✅ | 4,5 |
| `danger` / `danger-soft` (FormAlert) | **4,10 ❌** | 5,12 ✅ | 4,5 |
| `warning` / `warning-soft` (FormAlert) | **3,42 ❌** | 7,15 ✅ | 4,5 |
| `success` / `success-soft` (FormAlert) | **3,39 ❌** | 6,53 ✅ | 4,5 |
| `brand` / `brand-soft` (FormAlert info) | 4,50 ⚠️ borderline | **3,81 ❌** | 4,5 |
| `line` / `surface` (borde de campo) | **1,26 ❌** | **1,34 ❌** | 3,0 |
| `line-strong` / `surface` | **1,59 ❌** | **1,81 ❌** | 3,0 |
| `brand` / `surface` (anillo de foco) | 5,20 ✅ | 4,61 ✅ | 3,0 |

**Ninguno se corrigió en este gate**: todos se resuelven moviendo tokens de la paleta aprobada (`--text-tertiary`, `--brand` oscuro, `--accent`, `--error/--warning/--success-soft`, `--border`), y eso es una decisión de producto/diseño (fidelidad al prototipo Magic), no un defecto de implementación.

Valores medidos como candidatos (`contrast-candidates.mjs`), para que la decisión sea barata:

- `--text-tertiary` → `104 112 132` (#687084): 4,95 sobre surface y 4,63 sobre canvas.
- `--brand` en `.dark` → `44 108 240` (#2c6cf0): blanco 4,66; `40 100 230` → 5,18.
- Badge: mantener `bg-accent` y usar tinta `chrome`/`navy` da 5,46/4,71 (light) y 6,00/5,17 (dark); alternativa: oscurecer `--accent` del badge.
- `--border` para campos: hoy 1,26/1,34; para 3:1 hace falta un gris claramente más oscuro que `--border-strong`.

## I1 · Cobertura responsive de las superficies nuevas

Capturas (Chrome headless, viewport exacto, DPR 1) en `evidence/gate5-evidence-refresh/`:

| Superficie | 320 | 390 | 640 (≡ zoom 200 % sobre 1280) | 1280 |
|---|---|---|---|---|
| Esencias · cerrada | ✅ docScrollWidth = 320 | ✅ | ✅ | ✅ |
| Esencias · compositor abierto | ✅ (`esencias-320-open.png`) | ✅ (`esencias-390-open.png`) | ✅ | ✅ (`esencias-1280.png`) |
| Personas · grid + filtros | ✅ (`personas-320.png`) | ✅ | ✅ | ✅ (`personas-1280.png`) |
| Notificaciones | — | ✅ (`notificaciones-390.png`) | — | ✅ |
| Ajustes · Apariencia (B4) | — | ✅ (`ajustes-apariencia-390.png`) | — | — |

Medición en página (`document.documentElement.scrollWidth` vs `innerWidth`) en las 13 capturas: **0 páginas con desbordamiento horizontal**. El compositor se parte en dos filas a 320 px (tipo + cerrar, luego Cancelar/Publicar) sin recortes; la tarjeta de Esencias envuelve acciones en dos líneas.

Hallazgo corregido: al entrar a `/ajustes/apariencia` en 390 px, el tab activo quedaba **fuera de la vista** en la tira scrolleable (medido: `scrollLeft=66`, chip en `297–398` con el contenedor terminando en `374`). Ahora la tira revela el tab activo (`scrollLeft=90`, chip en `273–374`).

## I2 · Tamaños de badge y contadores

- Badge de no leídas (`UnreadBadge`): **16 × 16 px**, `font-size: 10px`, `font-weight: 700`, fondo `--accent`, texto blanco. Hay dos instancias (nav móvil y nav escritorio) y exactamente una visible por breakpoint; la otra mide 0 × 0.
- Contador de caracteres (`Textarea showCount`): **13 px**, `tabular-nums`, `shrink-0`, a la derecha del campo.
- Objetivos táctiles: los únicos interactivos por debajo de 24 px son enlaces inline dentro de texto ("Saltar al contenido" y los nombres de autora en Esencias), exentos por 2.5.8 (excepción de texto en línea). No hay botones < 24 px.

Riesgo asociado al badge: 10 px + 3,46/3,15 de contraste (J6). El tamaño no incumple un criterio (no es interactivo), pero es el candidato natural a subir a 11–12 px junto con el arreglo de contraste.

## I3 · Reflow / zoom 200 %

- Equivalente 200 % sobre 1280 px = 640 px CSS: Esencias (abierta) y Personas sin scroll horizontal de página.
- 320 px (equivalente a 400 % sobre 1280): sin scroll de página en Esencias y Personas.
- La tira de filtros de Personas y la de secciones de Ajustes **sí** desbordan dentro de su contenedor `overflow-x-auto` (comportamiento intencional, contenido alcanzable con scroll del contenedor).
- Riesgo global preexistente: `html, body { overflow-x: hidden }` enmascara cualquier desbordamiento accidental. Con las 13 mediciones actuales no hay contenido recortado, pero la auditoría futura debe medir `scrollWidth` (como aquí) y no confiar en la ausencia de scrollbar.

## Correcciones aplicadas en este gate (frontend puro, con tests)

1. `src/components/v2/ui/Textarea.tsx` — el contador anunciaba cada pulsación (`aria-live="polite"`). Ahora `aria-live="off"` y sólo pasa a `polite` al superar el 90 % del límite. Tests: `src/test/a11y-primitives.test.tsx` (J6, 2 casos).
2. `src/routes/_app/ajustes/$section.tsx` — `SettingsNav` revela el tab activo (`scrollIntoView({ block: 'nearest', inline: 'nearest' })`, repetido en `document.fonts.ready` porque la tipografía Web cambia anchos después del montaje). Test: `src/test/residual-quick-wins.test.tsx` (1 caso, verifica que el elemento revelado es el `aria-current="page"`).

## Pendiente por falta de autorización / dependencia

- **N4 / axe**: no hay `axe-core`, `playwright` ni `puppeteer` en el proyecto y este gate no autoriza dependencias nuevas. La auditoría automática de accesibilidad sigue pendiente.
- **Tema oscuro visual**: las capturas con `theme=dark` del harness devolvieron el mismo frame que claro (limitación del harness detectada aquí). El contraste en oscuro se evaluó matemáticamente sobre los tokens, no visualmente.
