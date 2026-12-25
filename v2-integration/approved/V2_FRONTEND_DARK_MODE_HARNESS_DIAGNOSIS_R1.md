# V2 · tema oscuro en el harness — diagnóstico (Gate 9)

Gate 9 · 2026-10-27 · workspace `v2-integration/approved`
Síntoma de partida (Gate 5): las capturas con `theme=dark` eran **byte-idénticas** a las claras.

Sonda reproducible: `node evidence/gate9-dark-mode/dark-probe.mjs` → `results.json` + 6 capturas.
Servidor: `vite dev` en `127.0.0.1:5173` con `VITE_LOCAL_VISUAL_QA=true`.

## 1. Auditoría de las causas posibles

| Candidato | Qué se comprobó | Resultado |
|---|---|---|
| Bloque de tokens oscuros | `.dark` en `src/styles.css` | Existe y funciona: con la clase puesta, `--surface: 16 20 33`, fondo `rgb(8, 11, 20)` |
| `prefers-color-scheme` | `matchMedia('(prefers-color-scheme: dark)').matches` en el frame | `false` (headless sin tema del sistema) |
| Provider de apariencia | `AppProvider` (`src/v2/runtime.tsx:54-59`) | **Lee la preferencia del sistema una vez al montar y, en un efecto, hace `classList.toggle('dark', theme === 'dark')`** |
| Persistencia | `localStorage` | El tema no se persiste: es preferencia transitoria (`runtime.tsx:53`) |
| Harness | `ReviewFrame` (`src/review/ReviewApp.tsx`) | Aplicaba la clase con `queueMicrotask(...)` **durante el render**, antes de que el provider monte |
| Modo embed | `?embed=1` | Correcto: renderiza el router real con `createMemoryHistory`; el `theme` de la URL se leía bien |
| Hidratación | fibras de React | 295 nodos hidratados: no había ningún fallo de hidratación |

## 2. Causa raíz (medida, no inferida)

Observador de mutaciones sobre `class` de `<html>`:

```
t=2613 ms → class="dark"     (el microtask del harness)
t=3054 ms → class=""         (efecto de montaje de AppProvider con theme='light')
```

Dos escritores con dueños distintos: el harness forzaba la clase y el provider del producto —que es quien posee el estado del tema— la revertía 441 ms después. Añadir `dark` **a mano después** de hidratar se mantiene (nadie la vuelve a quitar), lo que confirma que la única escritura hostil es el montaje del provider.

**Es un defecto sólo del harness.** En la app real el provider es la única autoridad del tema y funciona (verificado: con `matchMedia` oscuro, el provider pinta `dark`; test nuevo). Ninguna pantalla ni flujo del producto se rompe.

## 3. Corrección (sólo `src/review/**`, nada del producto)

Se deja de forzar la clase y se **emula la preferencia del sistema** antes del montaje, de modo que el tema lo aplique la misma lógica que en producción:

- `src/review/theme.ts` (nuevo): `reviewThemeFromSearch(search)` y `emulateColorScheme(theme, view)` — reescribe `matches` sólo para `(prefers-color-scheme: dark)` y deja el resto de consultas intactas.
- `src/review/main.tsx`: en modo `embed`, llama a `emulateColorScheme(...)` **antes** de `createRoot(...).render(...)`.
- `src/review/ReviewApp.tsx`: se elimina el `queueMicrotask` que competía con el provider (el comentario deja el porqué).

Test (`src/test/review-harness-theme.test.tsx`, 3 casos):

1. `theme=dark` en la URL → `'dark'`; ausente, `light`, o `DARK` en mayúsculas → `'light'`.
2. La emulación afecta sólo a la consulta de color-scheme (`min-width` intacto) y es reversible.
3. **Guard del producto**: con la preferencia emulada en oscuro, `AppProvider` deja `dark` en `<html>`. Este caso es el que habría detectado el defecto desde el principio.

El harness sigue sin entrar en el bundle: `src/review/**` es dev-only (`apply: 'serve'`) y `src/test/revision6.test.tsx` verifica que el router de producción no lo referencia.

## 4. Verificación con capturas reales

`results.json` — 3 superficies × 2 temas, 0 fallos:

| Superficie | Tema | `<html class>` | Fondo | `--surface` | PNG distinto |
|---|---|---|---|---|---|
| `/esencias` | light | `""` | `rgb(246, 247, 251)` | `255 255 255` | — |
| `/esencias` | dark | `dark` | `rgb(8, 11, 20)` | `16 20 33` | sí |
| `/ahora` | light | `""` | `rgb(246, 247, 251)` | `255 255 255` | — |
| `/ahora` | dark | `dark` | `rgb(8, 11, 20)` | `16 20 33` | sí |
| `/ajustes/apariencia` | light | `""` | `rgb(246, 247, 251)` | `255 255 255` | — |
| `/ajustes/apariencia` | dark | `dark` | `rgb(8, 11, 20)` | `16 20 33` | sí |

Los SHA-256 de cada par claro/oscuro difieren (el script falla si coinciden). Capturas en `evidence/gate9-dark-mode/`; `dark-ahora-dark.png` muestra el tema oscuro real de la app (tarjetas, nav, badges).

## 5. Consecuencias

- El contraste en oscuro que Gate 5 evaluó **sólo matemáticamente** ya se puede revisar sobre capturas reales; los valores de la tabla J6 no cambian (se calcularon sobre los tokens, no sobre píxeles).
- Sigue vigente la decisión pendiente del owner sobre tokens de contraste ([[chactivo-solo-blanco-y-azul]]): este gate no toca ni un token.
- Cualquier captura futura con `theme=dark` en `/__review` produce ahora un frame oscuro verificable; la sonda queda versionada para repetirlo.

**Veredicto: `V2_FRONTEND_DARK_MODE_HARNESS_PASS`.**
