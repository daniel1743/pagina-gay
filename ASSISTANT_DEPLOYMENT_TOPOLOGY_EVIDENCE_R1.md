# CHACTIVO V2 — AGENTE 3
## ASSISTANT DEPLOYMENT TOPOLOGY — EVIDENCE GATE (R1)

**Estado:** `READ_ONLY`. Ninguna navegación a Producción, ningún despliegue, ninguna mutación.
**Fecha:** 2026-10-27 · workspace `v2-integration/approved` · HEAD padre `f2d9d7d1`.
**Pregunta:** D-1 — ¿V2 está preparado para desplegar servidor Nitro o se comportará como sitio estático?

---

# 1 · Clasificación

> ## `SERVER_CONFIRMED`
>
> El artefacto que produce el build de V2 **es un servidor**. No existe ninguna configuración de exportación estática, y el directorio público del build **no contiene `index.html`**: el HTML sólo puede salir del Worker.

Precisión obligatoria: esto confirma **el artefacto**, no **el host**. La plataforma donde se ejecutará ese artefacto no está registrada en el repositorio y sigue abierta (ver §6, D-1a). No se convierte esa evidencia incompleta en decisión.

---

# 2 · Método

Auditoría de sólo lectura sobre el workspace V2 y la raíz del repositorio: lectura de `package.json`, `vite.config.ts`, `src/server.ts`, `.output/**`, `.wrangler/**`, `.lovable/project.json`, `README.md`, `AGENTS.md`, `.gitignore`, `delivery/`, `docs/`, `scripts/`, y del `vercel.json` / `.vercel/project.json` de la raíz. Sin `wrangler deploy`, sin `vercel`, sin red, sin producción.

---

# 3 · Evidencia

## 3.1 Cadena de build

| # | Evidencia | Archivo | Qué demuestra |
|---|---|---|---|
| E1 | Script de build: `bun scripts/prepare-public-sitemap.mjs && vite build` | `package.json` | No hay paso de exportación estática ni de `dist`. |
| E2 | Config del proveedor: *«nitro (build-only using cloudflare as a default target)»* | `vite.config.ts` | Nitro construye; el destino por defecto es Cloudflare. |
| E3 | `tanstackStart.server.entry = "server"` → `src/server.ts` | `vite.config.ts` | El entry SSR es código propio del repositorio, con `fetch(request, env, ctx)`. |
| E4 | Dependencia `nitro` en devDependencies; `@tanstack/react-start` en dependencies | `package.json` | El runtime servidor está instalado, no es opcional. |
| E5 | `packageManager: bun@1.3.3`; sin script `deploy` | `package.json` | El despliegue no lo decide el repo: lo decide la plataforma que consume el build. |

## 3.2 Artefacto que produce ese build

| # | Evidencia | Valor observado | Qué demuestra |
|---|---|---|---|
| E6 | `preset` | `cloudflare-module` | El destino es un Worker con módulo ES. |
| E7 | `serverEntry` | `server/index.mjs` | Existe un servidor compilado. |
| E8 | `commands.deploy` | `npx wrangler --cwd ./ deploy` | La vía de publicación prevista es Wrangler. |
| E9 | `.output/server/index.mjs` | presente (20 archivos `.mjs` + `_ssr/` + `_chunks/` + `_libs/`) | El servidor está realmente emitido, no sólo declarado. |
| E10 | `.output/server/wrangler.json` | `main: index.mjs`, `assets.binding: ASSETS`, `nodejs_compat`, `no_bundle: true` | Configuración de Worker con assets estáticos enlazados. |
| E11 | `.output/public/` | 87 assets, `_headers`, `manifest.webmanifest`, `sitemap.xml` | Sirve estáticos **junto** al Worker. |
| E12 | `.output/public/index.html` | **no existe** | **Decisivo:** el build no es un SPA estático. Sin Worker no hay HTML. |
| E13 | `.output/package.json` | `main: "./server/index.mjs"` | El paquete desplegable es el servidor. |

## 3.3 Configuración de despliegue presente en el repo

| # | Evidencia | Valor | Qué demuestra |
|---|---|---|---|
| E14 | `.wrangler/deploy/config.json` | apunta a `.output/server/wrangler.json` | Wrangler fue ejecutado en este proyecto; el destino es el Worker generado. |
| E15 | `.lovable/project.json` | `template: tanstack_start_ts_current` | Plantilla de TanStack Start, no de sitio estático. |
| E16 | `README.md` | *«El proveedor de configuración configura el destino Worker. No se ha añadido código servidor ni SDK de datos.»* | El destino declarado es Worker. |
| E17 | `README.md` | *«No aprobado para SIG ni publicado.»* | **V2 no está desplegado** según su propio documento de entrega. |
| E18 | `.gitignore` | ignora `.output`, `.wrangler/`, `.nitro`, `dist` | El artefacto y su estado de despliegue son locales, no versionados. |
| E19 | `vercel.json` en V2 | **no existe** | No hay configuración de despliegue Vercel para V2. |
| E20 | `.github/workflows` en V2 | **no existe** | No hay pipeline de CI/CD que publique V2. |
| E21 | `scripts/` | `prepare-public-sitemap.mjs`, `review-harness-plugin.ts` | No hay script de despliegue propio. |
| E22 | `review-harness-plugin.ts` | `apply: 'serve'` | El harness `/__review` es sólo dev; no viaja al artefacto. |

## 3.4 Contexto de la raíz del repositorio (app distinta)

| # | Evidencia | Valor | Qué demuestra |
|---|---|---|---|
| E23 | `vercel.json` (raíz) | `framework: vite`, `outputDirectory: dist`, `rewrites` a `/index.html` | La producción **legacy** es un SPA estático en Vercel. |
| E24 | `.vercel/project.json` (raíz) | `pagina-gay.`, `prj_oKQg9eRLMkkySlPU4HGLr0Gg23bk` | Proyecto Vercel de la app raíz, no de V2. |
| E25 | `AI_CLEAN_DEPLOYMENT_SOURCE_REPORT.md` | *«`v2-integration/approved/` (V2) … No se usa como reemplazo de producción en este packet.»* | V2 no es la producción actual. |
| E26 | `AI_VERCEL_ENV_CLEANUP_REPORT.md` | `vercel env ls` sobre `pagina-gay.` | La plataforma de producción hoy es Vercel **para la app raíz**. |

---

# 4 · Cadena de razonamiento

1. El build de V2 ejecuta `vite build` con el proveedor de configuración, que construye con **Nitro** (E1, E2, E4).
2. Ese build emite un **servidor** (`.output/server/index.mjs`) y un **Worker** configurado para Cloudflare (E6–E10, E13).
3. El directorio público del build **no tiene `index.html`** (E12) ⇒ no hay forma de servir la app como sitio estático con este build: el HTML lo genera el servidor.
4. No existe configuración alternativa: ni `vercel.json` de V2, ni preset estático, ni export (`output: 'export'`, `dist/`), ni CI que publique otra cosa (E19–E21, E18).
5. Por tanto: **cualquier despliegue del artefacto de V2 ejecuta un servidor.** Añadir una ruta `POST /api/assistant/ask` es viable sin cambiar de arquitectura.

---

# 5 · Lo que la evidencia NO demuestra

| Afirmación | ¿Demostrada? | Motivo |
|---|---|---|
| V2 se sirve hoy en producción | **No** | README dice «no publicado» (E17); el reporte de despliegue lo excluye (E25). |
| El host futuro es Cloudflare | **No** | El preset es el destino *por defecto* del proveedor de configuración (E2), no una elección registrada del owner. |
| Existe una cuenta/proyecto Cloudflare asociado | **No** | No hay `wrangler.toml` versionado; el `wrangler.json` es generado en `.output` con un nombre derivado de la ruta local (`.output/server/wrangler.json` → `daniel1743-pagina-gay-v2-integration-approved`), no de un proyecto registrado. |
| El despliegue será con Wrangler | **Parcial** | Es lo que declara el artefacto (`commands.deploy`), no lo que hará el owner. |
| Los secretos server-side existirán en ese host | **No** | El manifiesto los declara (E-27 del manifiesto), pero el binding real depende del host. |

---

# 6 · Lo que falta para cerrar D-1 por completo

## D-1a · Plataforma de ejecución de V2 (dato externo)

Falta **un solo dato**, y no está en el repositorio:

> **¿En qué plataforma se publicará el artefacto `.output` de V2 — Cloudflare Workers, un proyecto Vercel de V2 (con preset Nitro `vercel`), u otra?**

Consecuencias, para que la decisión sea informada:

| Respuesta | Efecto sobre G4 |
|---|---|
| **Cloudflare Workers** (destino por defecto del build) | La ruta se sirve tal cual; secretos como *bindings*; rate limiting con KV/Durable Objects. **Sin cambios de build.** |
| **Vercel** (proyecto nuevo para V2) | Hay que fijar el preset Nitro a `vercel`; sigue siendo una **server route**, no un SPA. Cambia el almacén de límites (Vercel KV/Upstash) y el modelo de secretos. |
| **Estático** | **Descartado por evidencia**: `.output/public` no contiene `index.html` (E12). Sólo sería posible con un cambio deliberado de build que hoy no existe. |

Ninguna de las dos opciones viables exige cambiar el contrato, la KB ni la UI. La arquitectura del pre-flight (server route) sobrevive a las dos.

---

# 7 · Reproducibilidad

Cualquiera puede repetir esta evidencia sin red y sin desplegar:

```sh
cd v2-integration/approved
bun run build                      # o: node node_modules/vite/bin/vite.js build
cat .output/nitro.json             # preset: cloudflare-module
ls .output/server/index.mjs        # servidor emitido
ls .output/public/index.html       # no existe -> no es export estático
cat .output/server/wrangler.json   # main + assets + nodejs_compat
```

---

# 8 · Impacto sobre los documentos previos

- **G4 pre-flight:** su recomendación (server route) queda reforzada, y su condición bloqueante D-1 se **estrecha**: ya no es «¿servidor o estático?» sino «¿qué plataforma ejecuta el servidor?». La opción «Edge Function» deja de ser plan B por *incapacidad* del build y sigue siéndolo sólo por decisión de plataforma.
- **Modelo de amenazas:** T-31 (CORS) y T-33 (SSR/server-route abuse) siguen igual; T-34 (configuración incompleta) gana peso porque el modelo de secretos cambia según plataforma.

---

# 9 · Veredicto

`ASSISTANT_DEPLOYMENT_TOPOLOGY_EVIDENCE_READY`

Clasificación: **`SERVER_CONFIRMED`** para el artefacto. D-1 se reduce a D-1a (plataforma), un dato externo que el repositorio no puede aportar. Sin despliegue, sin navegación a producción, sin mutaciones.
