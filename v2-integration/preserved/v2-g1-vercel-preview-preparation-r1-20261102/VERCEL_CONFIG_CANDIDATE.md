# VERCEL_CONFIG_CANDIDATE

**Ningún candidato de este documento está aplicado.** El árbol `v2-integration/approved` sigue
exactamente como lo dejó MORADO. Aquí van los diffs, el porqué, el riesgo y el rollback, para que
el ejecutor de G1 aplique **uno** y sólo uno, con intención.

Estado medido de la configuración de despliegue de V2:

```
v2-integration/approved/vercel.json      → NO EXISTE
v2-integration/approved/nitro.config.ts  → NO EXISTE
v2-integration/approved/.vercel/         → NO EXISTE
v2-integration/approved/.vercelignore    → NO EXISTE
v2-integration/approved/.gitignore       → existe; NO ignora .vercel   (líneas 1-32, revisado)
<raíz>/vercel.json                       → existe y es de V1
<raíz>/.vercelignore                     → existe (V1): ignora .env*, node_modules, tests/, etc.
                                           NO ignora v2-integration/
```

---

## CANDIDATE 1 — `NITRO_PRESET=vercel` como variable de entorno · **RECOMENDADO**

| | |
|---|---|
| **tipo** | configuración de despliegue (variables de Vercel). **Cero archivos de producto** |
| **cambio** | Environment `Preview` → `NITRO_PRESET = vercel` |
| **por qué funciona** | `nitro/dist/_chunks/nitro.mjs:532` → `configOverrides.preset \|\| process.env.NITRO_PRESET \|\| …`. El plugin pasa `defaultPreset` pero **no** `preset`, así que `NITRO_PRESET` gana sobre `cloudflare-module` |
| **por qué es seguro** | el plugin sólo borra `NITRO_PRESET` cuando detecta sandbox de Lovable (`LOVABLE_SANDBOX=1` o `DEV_SERVER__PROJECT_PATH`), y eso ocurre en `dist/index.js:1187-1191`. En Vercel no se cumple (`index.js:321-323`) |
| **riesgo** | el valor vive fuera del repo: un build local sin la variable vuelve a Cloudflare y produce `.output/` en vez de `.vercel/output`. Mitigación: P-1 del build plan lo detecta en el acto |
| **rollback** | borrar la variable. Sin efecto en el código |
| **quién** | owner, al crear las variables de Preview |

```
Environment = Preview
NITRO_PRESET = vercel
```

## CANDIDATE 2 — `nitro: { preset: "vercel" }` en `vite.config.ts` · endurecimiento posterior

| | |
|---|---|
| **tipo** | **cambio de producto** (1 archivo). Prohibido aplicarlo en este gate |
| **ventaja** | el destino queda escrito en el repo: el build no depende de una variable externa, y una build local produce lo mismo que Vercel |
| **coste** | deja de construirse el worker de Cloudflare si ese destino se quiere conservar |
| **riesgo** | nitro `3.0.260603-beta`; el preset `vercel` es beta. El cambio debe ir con su propia verificación, no colado en un cierre |
| **quién** | MORADO / HG-03, tras el freeze de producto |

Diff exacto (contexto real de `v2-integration/approved/vite.config.ts`, líneas 65-74):

```diff
 export default defineConfig({
+  // Destino de despliegue fijado en el repo: sin esto el plugin aplica
+  // defaultPreset "cloudflare-module" y Vercel no ve .vercel/output.
+  // NITRO_PRESET sigue teniendo precedencia (nitro _chunks/nitro.mjs:532).
+  nitro: { preset: "vercel" },
   tanstackStart: {
     // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
     // nitro/vite builds from this
     server: { entry: "server" },
   },
   // Dev-only Visual Review Harness at /__review (apply: 'serve'): never in the production build.
   // The bridge resolves to review components in serve and to null stubs in build.
   vite: { plugins: [reviewHarnessPlugin(), reviewHarnessBridgePlugin(), runtimeEnvironmentGuard()] },
 });
```

Comprobación de tipos: `LovableViteTanstackOptions.nitro` acepta
`true | { preset?: string; output?: {...}; cloudflare?: {...} } | false`
(`@lovable.dev/vite-tanstack-config/dist/index.d.ts:66-77`). `{ preset: "vercel" }` es válido.
**`routeRules` NO está en ese tipo** — las cabeceras (B-02) van por `nitro.config.ts`, no aquí.

## CANDIDATE 3 — `.vercel` en el `.gitignore` de `approved`

| | |
|---|---|
| **tipo** | higiene de repo (1 archivo de producto, no de runtime) |
| **cuándo** | **antes** de ejecutar `vercel link`, no después |
| **por qué** | `vercel link` escribe `approved/.vercel/project.json` con `projectId` y `orgId`. Hoy `.vercel` **no** está ignorado: el día que `approved` entre en Git (ruta B) se versionaría un id de proyecto por entorno |
| **riesgo** | ninguno en runtime |
| **rollback** | quitar la línea |

```diff
 # Wrangler / Cloudflare
 .wrangler/
 .dev.vars
+
+# Vercel: enlace de proyecto y Build Output API (no se versionan)
+.vercel
+.vercel/output
```

## CANDIDATE 4 — `.vercelignore` para `approved`

| | |
|---|---|
| **tipo** | configuración de despliegue (archivo nuevo) |
| **cuándo** | antes de un `vercel deploy` **no** `--prebuilt` (sube archivos locales) |
| **por qué** | `approved` no tiene `.vercelignore`. El `.vercelignore` de la raíz no aplica cuando el CWD del deploy es `approved`. Sin él, un deploy por subida puede arrastrar `.output`, `.wrangler`, `node_modules` y logs |
| **riesgo** | si se ignora de más, el build remoto no encuentra `src/` o `public/`. Mantenerlo mínimo y verificar `--debug`-free: que el build remoto compile |

```gitignore
# v2-integration/approved/.vercelignore  (CANDIDATO — no creado)
node_modules
.output
.vercel
.wrangler
.tanstack
*.log
.dev-server-5173.log
.dev-server-5173.log.err
```

## CANDIDATE 5 — `approved/vercel.json` · **NO crear**

Se documenta porque es la tentación evidente y hay que dejarla cerrada con razones.

- Con Build Output API, rutas, cabeceras y funciones viven en `.vercel/output/config.json`, que
  **genera nitro**. Un `vercel.json` aparte crearía dos fuentes de verdad para lo mismo.
- El preset `vercel` **sí** lee `vercel.json` del `rootDir`, pero sólo para `bunVersion`
  (`_presets.mjs:1522,1532-1536`): si ese campo aparece, el runtime de la función pasa a `bun1.x`.
  Eso es una decisión de runtime, no un atajo, y hoy no hay ninguna razón para tomarla.
- Un `vercel.json` con `buildCommand`/`outputDirectory` en `approved` sólo tendría sentido en la
  **ruta B** (proyecto con integración Git), y aun así no debe declarar cabeceras.

**Regla:** si alguien propone crear `approved/vercel.json`, la respuesta por defecto es no.

## CANDIDATE 6 — lo que **no** se toca

| archivo | por qué no |
|---|---|
| `<raíz>/vercel.json` | es de **V1** (`buildCommand: npm run build`, `outputDirectory: dist`, `framework: vite`, 21 redirects, 1 rewrite SPA, 7 grupos de cabeceras). Tocarlo cambia Producción |
| `<raíz>/.vercel/project.json` | es el enlace al proyecto de V1 (`pagina-gay.`, `prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk`). Nunca se re-enlaza ni se copia |
| `<raíz>/.vercelignore` | es de V1 |
| `<raíz>/package.json`, `<raíz>/src/**`, `<raíz>/dist/**` | producto V1 |

## §1 · Cómo se comprueba que el candidato elegido surtió efecto

```powershell
# tras el build, dentro de v2-integration/approved
Test-Path '.vercel/output/config.json'                       # True
(Get-Content '.vercel/output/config.json' -Raw | ConvertFrom-Json).version   # 3
Test-Path '.vercel/output/functions/__server.func/index.mjs'  # True
Get-ChildItem '.vercel/output' -Recurse -Filter 'wrangler.json'   # 0 resultados
```

Y la contraprueba, que es la que de verdad importa: **si `Test-Path '.vercel/output/config.json'`
es `False` y `Test-Path '.output/nitro.json'` es `True`, el build salió para Cloudflare y no se
despliega.** Es exactamente el estado del artefacto actual.

## §2 · Matriz de decisión (para el ejecutor de G1)

| situación | candidato | resultado esperado |
|---|---|---|
| Preview, sin tocar producto, hoy | **1** | `.vercel/output` + build reproducible sólo con las variables del panel |
| Después del freeze, con HG-03 abierto | 1 **y luego** 2 | destino fijado en el repo; el 1 se puede retirar |
| Primer `vercel link` en `approved` | **3 antes** | `.vercel/project.json` no entra nunca en Git |
| Deploy por subida (sin `--prebuilt`) | **4** | build remoto sin arrastrar artefactos |
| «Necesitamos cabeceras ya» | ninguno de éstos | es **B-02**: `nitro.config.ts` + `routeRules`, gate propio |

```
CANDIDATES_APPLIED = 0
```

