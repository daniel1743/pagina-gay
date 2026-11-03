# V2 · auditoría final de estabilidad (Gate 10)

Gate 10 · 2026-10-27 · workspace `v2-integration/approved`
Alcance: suite completa, typecheck, build de producción, barridos de código, invariantes de
seguridad (LOCAL VISUAL QA y fail-closed) y cobertura de rutas. Sin tocar Agent 2, Agent 3,
SQL/Supabase/Producción, `src/contracts/**`, tokens de contraste ni tamaño del badge.

## 1. Checks ejecutados

| Check | Comando | Resultado |
|---|---|---|
| Suite completa | `vitest run` | **PASS** — 35 archivos, 394 tests, 0 fallos (67,96 s) |
| Typecheck | `tsgo --noEmit` | **exit 0** |
| Typecheck estricto | `tsgo --noEmit --noUnusedLocals` | 25 → **1** hallazgo (el restante es territorio Agent 3, §4) |
| Build de producción | `vite build` | **exit 0** — 35,8 s en frío; `.output/` regenerado (`wrangler.json`, `nitro.json`, `_headers`) |
| E2E de navegador | `node evidence/gate8-e2e-smoke/e2e-smoke.mjs` | **PASS** — 13 pasos, 0 `pageerror`, 0 error de consola, 0 rechazo no gestionado, 0 overflow a 390 px, sin tráfico a Supabase |
| Barrido de capabilities | `node evidence/gate10-final-audit/capabilities-sweep.mjs` | 102 declaradas / 64 usadas / **0 sin declarar** |

El E2E se repitió **después** de los cambios de este gate (los 24 imports eliminados y las
aserciones de tipo exportadas), sobre el mismo árbol que se audita.

## 2. Barridos

### 2.1 Marcadores y logs

- `TODO / FIXME / XXX / HACK`: **0 marcadores**. La única coincidencia de `TODO` es texto de un
  caso del corpus de evaluación del asistente (`"TODO ES GRATIS"`), no una deuda.
- `console.log / console.debug / console.info`: **0**.
- `console.error`: **5 llamadas en 4 archivos** — `src/lib/error-capture.ts`, `src/routes/__root.tsx`,
  `src/server.ts` (×2), `src/start.ts`. Todas son captura de errores de servidor/root; no hay
  diagnóstico de desarrollo filtrado en el cliente.

### 2.2 Textos visibles fuera de español

Cinco textos en inglés, **todos** dentro del kit heredado `src/components/ui/**`:
`carousel.tsx:198,226` («Previous slide», «Next slide»), `dialog.tsx:49` y `sheet.tsx:66` («Close»),
`sidebar.tsx:280` («Toggle Sidebar»). Ver §3, F3: ese directorio no tiene ni un importador.

### 2.3 Imports muertos (`--noUnusedLocals`)

25 hallazgos iniciales → 24 corregidos, 1 diferido (§4). Detalle de lo corregido:

| Archivo | Símbolo | Tipo |
|---|---|---|
| `src/components/v2/PhotoPresentation.tsx` | `ports` | producción |
| `src/components/v2/views.tsx` | `Avatar` | producción |
| `src/routes/_app/chat/privados/$threadId.tsx` | `MessageBubble` | producción |
| `brand/BrandFire.tsx`, `brand/FireLoader.tsx`, `brand/Logo.tsx`, `ui/Avatar.tsx`, `ui/Skeleton.tsx` | `React` | producción (runtime JSX automático) |
| `ui/SegmentedTabs.tsx` | `React` (se conserva `useId`) | producción |
| `album-pass-ui`, `essences`, `presentation-flows`, `request-actions`, `revision4`, `revision5-gates` (tests) | `render` | pruebas |
| `src/test/design2-contract.test.ts` | 9 alias `_*` de aserción de tipos | pruebas — se marcan `export` para que sigan siendo aserciones de compilación activas sin quedar como «no usadas» |

Ninguno cambia comportamiento: el E2E y la suite se ejecutaron sobre el árbol ya editado.

### 2.4 `capabilities` declaradas y no usadas — 38

No es un defecto (el manifiesto declara el catálogo completo), pero dos filas importan al
frontend y quedan clasificadas: `preferences.updateTheme` (el tema es sólo preferencia del
dispositivo; no hay mutación cableada → AGENT2_DEPENDENCY) y todo el bloque `realtime.*` /
`push.*` (sin transporte hasta certificación → DEFERRED).

### 2.5 `as any` / `@ts-ignore`

31 coincidencias: **27 en `src/routeTree.gen.ts`** (generado por TanStack Router) y **4 en
`src/review/shims/*`** (harness dev-only que sustituye puertos). Cero en producto.

## 3. Verificación de los invariantes

### LOCAL VISUAL QA sigue siendo sólo-DEV y no autentica

- Doble cerradura en `src/qa/session.ts:22-23` + `src/components/v2/AuthForms.tsx:50`:
  `import.meta.env.DEV && VITE_LOCAL_VISUAL_QA === 'true'`.
- En el bundle de producción generado: `function e(e){return e.DEV===!0&&e.FLAG==='true'}` y el
  entorno inlineado es `DEV:!1, MODE:"production", PROD:!0` — `FLAG` ni siquiera existe. La
  función `available()` devuelve `false` y `activate()` es inalcanzable.
- Las cadenas `QA VISUAL LOCAL`, `Entrar en modo revisión visual`, `Usuario QA` y
  `chactivo.local-visual-qa` quedan en el chunk como **constantes inertes** (sin llamada), no como
  lógica activa. El E2E sin sesión QA confirma que el botón no aparece y que `/ahora` cae en
  fail-closed.

### Producción sigue fail-closed

- `src/v2/runtime.tsx:18`: `const productionPorts: Ports = gatePorts(createUnavailablePorts());`
  (el E2E de `/ahora` sin sesión elegible renderiza el `h1` «Muy pronto disponible»).
- `BACKEND_NOT_READY` está presente en los chunks de cliente; `public/` no contiene ninguna
  referencia `supabase.co`; `sitemap.xml` 109 B (`<urlset>` vacío) y `robots.txt` 203 B con
  `Sitemap:`, coherentes con «noindex salvo release verificada».

## 4. Cobertura de rutas

`src/test/route-coverage.test.tsx` cubre las **28 rutas del árbol** de forma estructural
(routeId, cadena `_app`, parámetros dinámicos, `/chat → /chat/salas`, 404 real y gate sin sesión).
La cobertura **conductual** (componente/unitario) y la de **navegador** (Gate 8) por URL:

| URL | Estructural | Conductual | E2E Gate 8 |
|---|---|---|---|
| `/` | ✅ | ✅ landing/assistant | ✅ |
| `/crear-cuenta` | ✅ | — | — |
| `/entrar` | ✅ | ✅ LoginForm | ✅ |
| `/recuperar` | ✅ | — | — |
| `/restablecer` | ✅ | — | — |
| `/auth/callback` | ✅ | — | — |
| `/incorporacion` | ✅ | ✅ age-policy, presentation-rules | — |
| `/incorporacion/foto` | ✅ | ✅ PhotoPipeline (presentation-flows) | — |
| `/legal/$slug` | ✅ | — | — |
| `/ahora` | ✅ | ✅ resource-state-integrity | ✅ |
| `/opin` | ✅ | ✅ OpinActions (residual-quick-wins) | ✅ |
| `/opin/new` | ✅ | — | — |
| `/opin/$opinId` | ✅ | ✅ OpinActions | — |
| `/esencias` | ✅ | ✅ essences, esencias-composer | ✅ |
| `/esencias/$essenceId` | ✅ | ✅ EssenceCard | — |
| `/chat` (redirección) | ✅ | ✅ beforeLoad → `/chat/salas` | — |
| `/chat/salas` | ✅ | ✅ ChatTabs/Composer | ✅ |
| `/chat/salas/$threadId` | ✅ | ✅ Composer, a11y-primitives | — |
| `/chat/privados` | ✅ | ✅ request-actions | ✅ |
| `/chat/privados/$threadId` | ✅ | ✅ Composer (chat-reply) | — |
| `/chat/solicitudes` | ✅ | ✅ RequestActions | ✅ |
| `/personas` | ✅ | ✅ personas-pagination | ✅ |
| `/u/$personId` | ✅ | ✅ residual-quick-wins | — |
| `/perfil` | ✅ | ✅ album-pass-ui, revision4 | ✅ |
| `/notificaciones` | ✅ | ✅ notifications, resource-state-integrity | — |
| `/ajustes/$section` | ✅ | ✅ residual-quick-wins, a11y-primitives | ✅ |

Sin prueba conductual ni E2E: `/crear-cuenta`, `/recuperar`, `/restablecer`, `/auth/callback`,
`/legal/$slug`, `/opin/new`. Son pantallas públicas de bajo riesgo (formularios compartidos en
`AuthForms` y `StatePanel`), con resolución de ruta verificada; se difieren a la siguiente cola.

## 5. Hallazgos y clasificación

| ID | Hallazgo | Clase |
|---|---|---|
| F1 | 24 imports/locales sin uso (9 producción + 15 pruebas) | **FIXED_FRONTEND** |
| F2 | 1 import sin uso en `src/test/assistant-g3-kb.test.ts` (`ASSISTANT_IDENTITY_STATEMENT`) | **AGENT3_DEPENDENCY** — archivo de pruebas del asistente; no se toca |
| F3 | `src/components/ui/**`: 46 archivos heredados (shadcn) **sin ningún importador**; albergan los 5 textos en inglés | **DEFERRED** — decidir borrado/archivado en una cola de limpieza |
| F4 | 5 textos visibles en inglés | **DEFERRED** — todos dentro de F3; no alcanzables |
| F5 | 6 URLs sin prueba conductual (§4) | **DEFERRED** — bajo riesgo; recomendado en la siguiente cola |
| F6 | `react-hooks/exhaustive-deps`: 7 avisos (`EligibilityGate`, `MessageReceipts` ×2, `PhotoPipeline`, `runtime.tsx` ×3) | **DEFERRED** — dependencias omitidas a propósito (montaje/scope); cambiarlas exige revisar efectos, no es un arreglo mecánico |
| F7 | `react-refresh/only-export-components`: 16 avisos | **DEFERRED** — afectan sólo a la DX de HMR, no al runtime |
| F8 | `@typescript-eslint/no-empty-object-type`: 2 en aserciones `{} extends Pick<…>` de `design2-contract.test.ts` | **DEFERRED** — la forma `{}` es intencional en la aserción de compilación |
| F9 | Directiva `eslint-disable` sin efecto en `src/v2/proposal.ts:42` | **DEFERRED** — área de propuestas |
| F10 | `prettier/prettier`: 6 598 avisos de formato | **DEFERRED** — deuda previa y homogénea; aplicarla generaría un diff masivo ajeno a este gate |
| F11 | `preferences.updateTheme` declarada y sin uso: el tema es preferencia del dispositivo, no hay mutación cableada | **AGENT2_DEPENDENCY** — decisión de contrato/adaptador |
| F12 | 38 capabilities declaradas sin uso (catálogo futuro, `realtime.*`, `push.*`) | **DEFERRED** — esperado hasta certificación |
| F13 | Constantes de QA presentes en el chunk de cliente | **DEFERRED (por diseño)** — inertes; la cerradura `DEV && FLAG` es falsa en producción (§3) |
| F14 | 5 `console.error` en servidor/root/error-capture | **DEFERRED (por diseño)** |
| F15 | `as any`/`@ts-ignore`: 27 en `routeTree.gen.ts` + 4 en shims del harness | **DEFERRED (por diseño)** |
| F16 | Sitemap vacío y robots con `Sitemap:` | **DEFERRED (por diseño)** — noindex salvo release verificada (`VITE_PUBLIC_INDEXABLE`) |

No hay hallazgos `OWNER_DECISION` nuevos. Las dos decisiones que ya estaban en manos del owner
—tokens de contraste y tamaño del badge— siguen abiertas y **no se han tocado** en este gate.

## 6. Archivos modificados en este gate

Sólo eliminación de imports sin uso y exportación de aserciones de tipo; ningún cambio de
comportamiento, estilo, contrato ni backend:

- Producción: `src/components/v2/PhotoPresentation.tsx`, `views.tsx`, `brand/BrandFire.tsx`,
  `brand/FireLoader.tsx`, `brand/Logo.tsx`, `ui/Avatar.tsx`, `ui/SegmentedTabs.tsx`,
  `ui/Skeleton.tsx`, `src/routes/_app/chat/privados/$threadId.tsx`.
- Pruebas: `album-pass-ui.test.tsx`, `essences.test.tsx`, `presentation-flows.test.tsx`,
  `request-actions.test.tsx`, `revision4.test.tsx`, `revision5-gates.test.tsx`,
  `design2-contract.test.ts`.
- Evidencia versionada: `evidence/gate10-final-audit/capabilities-sweep.mjs` y
  `evidence/gate10-final-audit/eslint-summary.mjs`.

## 7. Riesgo residual

- La deuda de formato (F10) y los avisos de hooks (F6) son los únicos puntos que un revisor
  humano podría querer cerrar antes de una certificación; ninguno afecta al comportamiento
  verificado por la suite, el E2E ni el build.
- El kit heredado sin uso (F3) es ruido, no superficie: no entra en ningún bundle alcanzable.

**Veredicto: `V2_FRONTEND_FINAL_STABILITY_AUDIT_READY`.**
