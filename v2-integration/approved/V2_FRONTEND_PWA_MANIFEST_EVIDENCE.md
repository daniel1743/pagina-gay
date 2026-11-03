# V2 · PWA manifest — evidencia (Gate 7)

Gate 7 · cierra H5 · **READ_ONLY primero, corrección sólo frontend** · 2026-10-27 · workspace `v2-integration/approved`

Método: auditoría del archivo + sonda de navegador real (Chrome headless por CDP, sin dependencias nuevas).
Script reproducible: `evidence/gate7-pwa-manifest/pwa-probe.mjs` → `results.json` + 2 capturas a 390 px.
Servidor: `vite dev` en `127.0.0.1:5173` con `VITE_LOCAL_VISUAL_QA=true`.

```
node evidence/gate7-pwa-manifest/pwa-probe.mjs
```

Sin deploy, sin commit, sin tocar `src/contracts/**`, ni Agent 2/3, ni Production.

---

## 1. El manifest, campo por campo

`public/manifest.webmanifest` (477 B). Chrome lo parsea con **0 errores** (`Page.getAppManifest`) y **0 errores de instalabilidad** (`Page.getInstallabilityErrors`).

| Campo | Valor | Veredicto |
|---|---|---|
| `name` / `short_name` | `Chactivo` / `Chactivo` | ✅ corto, cabe bajo el icono |
| `description` | «Chactivo: conecta, conversa y comparte con personas reales.» | ✅ coincide con el copy público |
| `lang` | `es` | ✅ |
| `start_url` | `/ahora` | ✅ correcto (ver §3) |
| `scope` | `/` | ✅ contiene `start_url` y todas las rutas del producto |
| `display` | `standalone` | ✅ sin `display_override` (no hace falta) |
| `background_color` | `#FFFFFF` | ✅ coincide con `--canvas` claro; en oscuro el splash es blanco, fiel a la paleta ([[chactivo-solo-blanco-y-azul]]) |
| `theme_color` | `#1560EF` | ⚠️ ver §5.1 |
| `icons` | `icon-192.png` (192×192, 5 454 B) y `icon-512.png` (512×512, 15 542 B), ambos `purpose: "any"` | ⚠️ falta `maskable`, ver §5.2 |
| `id` | ausente | ⚠️ opcional, ver §5.3 |
| `screenshots`, `shortcuts`, `orientation`, `categories` | ausentes | opcional, sin impacto en instalación |

Iconos verificados leyendo la cabecera PNG (dimensiones reales) y `apple-touch-icon.png` 180×180 (5 053 B), enlazado desde `__root.tsx`.

**Serving**: `GET /manifest.webmanifest` → `200`, `content-type: application/manifest+json`, 477 B. En build, `cmp public/manifest.webmanifest .output/public/manifest.webmanifest` → **idéntico**: el archivo viaja al artefacto tal cual (junto a los tres iconos).

**Service worker**: `navigator.serviceWorker.getRegistrations()` → **0**. Es lo declarado en `AGENTS.md`: «PWA scope is manifest-only installability… there is no app-shell service worker, no push delivery backend», coherente con `push.*` en `NOT_IMPLEMENTED_YET`.

## 2. Indexabilidad

`/ahora` responde con `<meta name="robots" content="noindex, nofollow">` (vía `privateHead`), también para la app instalada: la instalación no cambia la indexabilidad, y el manifest **no** publica rutas privadas. La raíz pública mantiene `index, follow` sólo con `VITE_PUBLIC_INDEXABLE=true` (verificado en Gate 4). No hay rutas del manifest distintas de `/ahora`.

## 3. `start_url: "/ahora"` — ¿roto o no deseado?

Se probaron los tres estados reales de sesión:

| Estado del runtime | Qué ocurre al abrir instalada | Evidencia |
|---|---|---|
| **Sin certificar** (hoy: `BACKEND_NOT_READY`, fail-closed) | Se queda en `/ahora` y muestra el panel honesto «Muy pronto disponible · Esta sección se activará cuando el servicio esté habilitado. No mostramos datos de ejemplo.» con enlaces a `/`. Sin bucles, sin 404, sin desbordamiento (390/390). | `results.json → ahoraSinSesion`, captura `ahora-sin-sesion-390.png` |
| **`signed_out`** (backend certificado) | `EligibilityGate` redirige a `/entrar` (`sessionDestination('signed_out') = '/entrar'`, cubierto por `src/test/presentation-rules.test.ts:7`) | código + test |
| **`eligible`** | Pinta Ahora directamente, con `h1` real («Hola, …») | `results.json → ahoraConQa`, captura `ahora-con-qa-390.png` |

**Conclusión:** `start_url=/ahora` **no está roto**. Es la puerta de entrada correcta para una app instalada: el gate decide (entrar / incorporación / producto) y hoy, sin backend, degrada a un panel honesto en lugar de inventar datos. Cambiarlo a `/` sería una **decisión de producto** (abrir la landing comercial en vez de la app), así que **no se tocó**.

Observación (no defecto): en el estado no certificado el botón «Ir a Entrar» que el gate define no llega a verse, porque `ResourceView` sustituye el panel por el fallo `BACKEND_NOT_READY`; el camino a iniciar sesión queda a un salto (`Inicio` → «Iniciar sesión»). Ofrecer «Ir a Entrar» cuando el login tampoco puede funcionar sería menos honesto; se reclasifica como dependencia de backend (`AGENT2_DEPENDENCY`), no como hallazgo de frontend.

## 4. Corrección aplicada (frontend puro, sin cambio de producto)

En el estado fail-closed de `/ahora` la página entera la ocupaba un `StatePanel` cuyo título es un `h3`: **no había ningún `h1`/`h2` visible** (el `h2` del `aside` de `AuthLayout` está oculto a 390 px). Es un salto de nivel de encabezado en la pantalla que hoy ve cualquiera que abra la PWA sin backend.

- `src/components/v2/ui/StatePanel.tsx` — nuevo prop opcional `headingLevel?: 'h1' | 'h2' | 'h3'` (por defecto `h3`, sin cambios en los otros usos: tarjetas, badges, rutas legales).
- `src/components/v2/ResourceView.tsx` — reenvía `headingLevel` a sus paneles de error y vacío.
- `src/components/v2/EligibilityGate.tsx` — el panel del gate se declara `h1`, porque es el contenido principal de esa página.
- Test: `src/test/local-visual-qa.test.tsx` → `la_pantalla_fail_closed_del_gate_es_el_encabezado_de_nivel_1`.

Verificación empírica antes/después (misma sonda):

| | Antes | Después |
|---|---|---|
| Encabezados en `/ahora` sin sesión | `H2:Conversa, conoce, comparte.` (oculto) | `H2:…` (oculto) + `H1:Muy pronto disponible` |
| Encabezado visible | **ninguno** | `H1:Muy pronto disponible` |

Sin cambios visuales: mismo texto, mismo tamaño (`text-lg`), misma posición.

## 5. Hallazgos que no se tocan (no son defectos de implementación)

### 5.1 `theme_color: #1560EF` vs token de marca `#1762F0` — `OWNER_DECISION`

El manifest y `<meta name="theme-color">` (`src/routes/__root.tsx:80`) usan `#1560EF`, que es **el azul del logo** (`public/favicon-chactivo.svg`), no el token de UI `--brand: 23 98 240` = `#1762F0`. Conviven dos azules casi idénticos (ΔE ≈ 1). Unificarlos cambia el color de la barra del sistema en la PWA instalada y, según cuál se elija, también el favicon o toda la UI: es fidelidad de paleta, decisión del owner, no un arreglo de este gate.

### 5.2 Falta un icono `maskable` — `OWNER_DECISION` (requiere asset)

Android recorta el icono `any` en máscara adaptativa y deja franjas del `background_color`. Hace falta una variante con zona segura (~80 % central) y `purpose: "maskable"`; no se puede generar desde el código sin el diseño aprobado.

### 5.3 Sin `id` — `DEFERRED`

Chrome usa `start_url` como identidad de la app instalada. Mientras `start_url` no cambie, no hay efecto; si algún día cambia (§3), conviene añadir `"id": "/"` para no crear una entrada de instalación nueva. No se añade ahora porque `id` interactúa con la decisión de producto de §3.

### 5.4 Sin `screenshots` — `DEFERRED`

Sólo afecta a la ficha de instalación enriquecida (Chrome/Android). Requiere capturas aprobadas, que se producen con la app real, no en este estado.

## 6. Qué queda cerrado

- **H5 cerrado con evidencia**: manifest válido e instalable, servido con el MIME correcto, copiado al artefacto, sin service worker por diseño, sin exposiciones de indexabilidad, y `start_url` verificado en los tres estados de sesión.
- Un defecto real corregido con test (encabezado de nivel 1 en la pantalla fail-closed).
- Tres puntos de diseño/producto quedan explícitamente fuera: `theme_color`, icono `maskable` y `id`/`screenshots`.

**Veredicto: `V2_FRONTEND_PWA_MANIFEST_EVIDENCE_READY`.**
