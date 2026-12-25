# CHACTIVO V2 — AGENTE 3
## V2 VERCEL DEPLOYMENT DIVERGENCE (R1)

**Estado:** documento de divergencia. **No se ha migrado nada.**
**Fecha:** 2026-10-27 · HEAD `f2d9d7d1`.
**Decisión del owner que lo origina:** `DEC-INFRA-01 = VERCEL_SERVER_RUNTIME`.
**Clasificación de la evidencia previa:** `DEPLOYMENT_CONFIGURATION_DIVERGENCE` — la configuración de Cloudflare no es un cambio de destino, es una configuración de build heredada.

---

# 1 · Evidencia actual (Cloudflare)

Todos los datos son de este workspace, `v2-integration/approved`.

| # | Evidencia | Dato |
|---|---|---|
| 1 | `.output/nitro.json` tras un build local (2026-10-27) | `"preset": "cloudflare-module"` |
| 2 | Artefactos generados por el build | `.output/server/wrangler.json`, `.wrangler/deploy/config.json`, `.output/public/_headers` |
| 3 | Mensaje del propio build | `You can deploy this build using npx nitro deploy --prebuilt` |
| 4 | `package.json` | `nitro: 3.0.260603-beta` en devDependencies |
| 5 | `vite.config.ts` | Envuelve todo en `@lovable.dev/vite-tanstack-config` (2.26.5); **no** declara preset |
| 6 | Wrapper, `dist/index.js:1183` | `const nitroOpts = { defaultPreset: "cloudflare-module", ...userNitroOpts }` |
| 7 | Wrapper, `dist/index.js:353` | `LOVABLE_NITRO_PRESETS = ["cloudflare-module", "lovable-fetch-bundle"]` |
| 8 | Wrapper, `dist/index.js:1187-1203` | En sandbox Lovable fuerza `nitroOpts.preset = "cloudflare-module"` y **borra** `NITRO_PRESET` / `SERVER_PRESET` del entorno |
| 9 | Wrapper, `dist/index.js:321-322` | Sandbox = `LOVABLE_SANDBOX=1` **o** `DEV_SERVER__PROJECT_PATH` presente |
| 10 | Este equipo, ahora | `LOVABLE_SANDBOX`, `DEV_SERVER__PROJECT_PATH`, `LOVABLE_NITRO_PRESET` **no definidos** |
| 11 | `.output/public/index.html` | **No existe** — el artefacto no es un export estático |

**Lectura:** Cloudflare aparece por dos motivos distintos y ninguno es una decisión del proyecto:

1. **Fuera** del sandbox Lovable, por el `defaultPreset: "cloudflare-module"` del wrapper (fila 6), que un `nitro: { preset }` explícito del proyecto **sobrescribe** (el spread del usuario va después).
2. **Dentro** del sandbox Lovable, porque el preset se **impone** y las variables de entorno de destino se descartan (fila 8).

Es decir: la divergencia es de **entorno de build**, no de código de aplicación. `src/server.ts` y el endpoint del asistente no saben en qué plataforma corren.

---

# 2 · Destino aprobado

**Vercel, con runtime de servidor.** V2 no es un sitio estático: el build emite un servidor (fila 11) y el asistente vive server-side dentro de ese stack. La conformidad del endpoint está escrita contra comportamiento (ver `ASSISTANT_SERVER_CONFORMANCE_SPEC_R1.md`), no contra plataforma.

---

# 3 · Archivos y configuración que deberán cambiar (todavía NO)

| # | Archivo / configuración | Cambio necesario | Por qué |
|---|---|---|---|
| C-1 | `vite.config.ts` | añadir `nitro: { preset: 'vercel' }` a la llamada a `defineConfig` | Es la única palanca soportada por el wrapper (fila 6). Sin ella, `defaultPreset` sigue apuntando a Cloudflare |
| C-2 | Proyecto de Vercel de V2 | crear proyecto propio con *root* `v2-integration/approved` | El proyecto Vercel de la raíz sirve la app legacy; repuntarlo publicaría V2 en el dominio equivocado |
| C-3 | Script de build | `package.json` usa `bun scripts/prepare-public-sitemap.mjs && vite build`; Vercel debe instalar `bun` o ejecutar el equivalente en Node | Bun no está en este equipo; un build que asume Bun falla antes de compilar |
| C-4 | Directorio de salida | de `.output/` a `.vercel/output/` | El preset `vercel` emite el *Build Output API* de Vercel; todo script que lea `.output` deja de servir |
| C-5 | Artefactos generados | `.output/server/wrangler.json`, `.wrangler/`, `.output/public/_headers` | Son salida del preset Cloudflare; dejan de producirse y no deben versionarse ni usarse |
| C-6 | Documentación de despliegue | retirar «deploy con `npx nitro deploy --prebuilt`» | Ese comando asume el artefacto actual |

**Ninguno está modificado.** C-1 es una línea; C-2 y C-3 son infraestructura; C-4…C-6 son consecuencia.

---

# 4 · Riesgos

| # | Riesgo | Impacto | Mitigación futura |
|---|---|---|---|
| R-1 | **El sandbox Lovable impone `cloudflare-module`** (fila 8) | Un build hecho dentro de Lovable **no puede** producir un artefacto Vercel, aunque C-1 esté puesto | Construir en CI propio o fuera del sandbox; o usar `LOVABLE_NITRO_PRESET=lovable-fetch-bundle`, que Lovable sí admite |
| R-2 | Cambiar de preset altera rutas de salida y los *shims* de prerender del wrapper | Build «verde» que despliega vacío o sin rutas | Verificar el contenido de `.vercel/output` en el test de migración (§5), no sólo el exit code |
| R-3 | Dependencia de Bun en el build | Fallo antes de compilar | C-3; fijar la versión y probarla en el mismo entorno que Vercel |
| R-4 | Colisión con el proyecto Vercel legacy de la raíz | V2 publicado en el dominio de producción por error | C-2; proyectos separados y dominio asignado explícitamente |
| R-5 | `src/server.ts` es un entry `fetch`; el runtime de Vercel tiene límites propios de duración y streaming | Peticiones largas cortadas por la plataforma, no por nuestro timeout | Fijar `PROVISIONAL_PROVIDER_TIMEOUT_MS` muy por debajo del límite del plan; el invariante ya está en la spec neutral (`timeoutMs < handler total < límite de plataforma`) |
| R-6 | Este documento y la decisión se adelantan a la migración real | Config a medio migrar, incompatible con ambos destinos | Migración atómica: C-1 + C-2 + C-3 en el mismo cambio, con el test de §5 en verde |

---

# 5 · Test de migración futuro

Se ejecutará **cuando** se autorice la migración. Ninguno de estos pasos se ha ejecutado.

| # | Comprobación | Criterio |
|---|---|---|
| T-1 | Build con `nitro: { preset: 'vercel' }` | Éxito, sin warnings de preset ignorado |
| T-2 | Contenido de la salida | existe `.vercel/output/config.json` y funciones; **no** existe `.output/server/wrangler.json` |
| T-3 | Preset efectivo | el artefacto declara destino Vercel, no `cloudflare-module` |
| T-4 | Endpoint en el artefacto | el bundle del servidor contiene `/api/assistant/ask` |
| T-5 | Comportamiento del endpoint en el artefacto | `POST` válido ⇒ `503 unavailable` (`assistant_disabled`); `GET` ⇒ `405`; `content-type: text/plain` ⇒ `400` |
| T-6 | Sin secretos | ni el bundle cliente ni el del servidor contienen claves, tokens ni `VITE_*KEY*` |
| T-7 | Previsualización local | la respuesta conserva `cache-control: no-store` y `x-request-id` |
| T-8 | Regresión funcional | la suite del endpoint (27 pruebas) sigue en verde sobre el árbol migrado |
| T-9 | Anti-colisión | el proyecto legacy de la raíz sigue sirviendo la app legacy, sin cambios |

**Nota:** T-4 y T-5 ya están verificados en el artefacto **actual** (Cloudflare): el bundle `_ssr/ssr.mjs` contiene la ruta, y el entry del servidor devuelve `503 unavailable` en la prueba 25 de `assistant-endpoint-scaffold.test.ts`. Lo que falta es demostrarlo con el preset de Vercel.

---

# 6 · Veredicto

`V2_VERCEL_DEPLOYMENT_DIVERGENCE_DOCUMENTED`

Divergencia registrada, destino aprobado registrado, cambios enumerados y **no ejecutados**. Ninguna configuración de despliegue ha sido modificada.
