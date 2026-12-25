# V2 · Preservación SEO y de redirects V1→V2 · IMPLEMENTACIÓN R1

**Gate:** `V2_V1_TO_V2_SEO_REDIRECT_PRESERVATION_IMPLEMENTATION_R1`
**Modo:** `FRONTEND_INFRA_IMPLEMENTATION / NO_PUBLIC_SWITCH / NO_PRODUCTION_DEPLOY`
**Estado del resultado:** `IMPLEMENTED_BUT_NOT_PUBLIC`
**Fuente obligatoria:** `V2_V1_TO_V2_SEO_REDIRECT_PRESERVATION_AUDIT_R1.md` (no se reauditó)
**Frontend canónico intervenido:** `v2-integration/approved` (HEAD `f2d9d7d1`)
**Fecha:** 2026-10-28

**Veredicto:** `V2_SEO_REDIRECT_PRESERVATION_IMPLEMENTED_READY_FOR_PREVIEW_VERIFICATION`

---

## 1. Resumen ejecutivo

V2, tal como estaba, **rompía SEO al hacer el switch**: servía `noindex, nofollow` en todo sin opt-in
verificado, publicaba un sitemap sin URLs, no tenía hreflang, no replicaba ninguno de los 20 redirects
de V1 y no tenía las rutas destino de siete de esos redirects (`/mas-30`, `/santiago`, `/es`, `/br`,
`/mx`, `/ar`, `/chat-gay-santiago-centro`), que hoy habrían terminado en 404.

Tras este gate, en `v2-integration/approved`:

| Pieza | Antes | Ahora |
|---|---|---|
| Indexabilidad | `noindex` fijo | `index, follow` **sólo** si `VITE_PUBLIC_INDEXABLE=true` **y** build de producción; `noindex` en todo lo demás |
| Sitemap | vacío por diseño | las **9 URLs** de V1 en release pública; vacío en preview/QA |
| robots.txt | bloqueo total | bloqueo total en preview; lista `Allow`+`Disallow` de V1 en release pública |
| hreflang | 0 entradas | clúster histórico de V1: **6 entradas** en `/`, `/es`, `/br`, `/mx`, `/ar` |
| Redirects V1 | 0 | **33 reglas 301** (los 20 sources de V1 colapsados + 23 del mapa P0) |
| Rutas destino perdidas | 404 | **14 landings estáticas preservadas** + FAQ + normas |
| 410 | 404 genérico | **13 reglas 410** explícitas para superficies retiradas |
| `www` → apex | inexistente | 301 canónico en el entry SSR |
| `<html lang>` | sólo `es` | `pt-BR` servido en `/br` y `/br/sao-paulo` |

**No se hizo switch público, no se tocó dominio, no se desplegó a Producción, no se tocó Supabase,
backend, Firebase ni datos.**

---

## 2. Precondición: dependencias

La limpieza de disco eliminó `node_modules` y `~/.bun` (bun no está en `PATH`). Restauración mínima con
el binario preservado del toolchain `%TEMP%\chactivo-v2-visual-final-20261022\toolchain\bun-windows-x64\bun.exe`
(versión **1.3.3**, idéntica al `packageManager` pinneado en `package.json`):

```
bun install --frozen-lockfile   → exit 0, 520 paquetes
```

- `bun.lock` **no cambió**: sha256 `350a6fe74a71ceed…` antes y después.
- No se actualizó ninguna versión ni se regeneraron dependencias con upgrades.
- **Playwright/CDP no fue necesario**: la verificación de `<head>` servido se hizo contra el servidor real
  (dev y el worker de producción compilado), no con capturas de navegador.

---

## 3. Archivos

### 3.1 Creados

| Archivo | Líneas | Función |
|---|---|---|
| `src/v2/public-routes.json` | 15 rutas | **Fuente única** de superficies públicas: título, descripción, `indexable`, `hreflang`, `lang`, inclusión en sitemap. La consumen `seo.ts` (TS) y `prepare-public-sitemap.mjs` (JS plano) |
| `src/v2/legacy-routes.json` | 46 reglas | Mapa P0: 13 `gone` (410) + 33 `redirect` (301) |
| `src/v2/legacy-routes.ts` | 83 | `normalizeLegacyPath`, `matchSource`, `applyParams`, `matchLegacyRoute`, `legacyHostRedirect` |
| `src/v2/preserved-content.ts` | 592 | Copia literal del contenido de V1: 14 landings (global, santiago, mas-30, es, mx, ar, br, chat-gay-chile, 4 ciudades, faq, normas-comunidad) |
| `src/components/v2/PreservedPage.tsx` | 173 | Shell estático en paleta V2 (header, hero, cards, steps, FAQ `<details>`, nota, footer legal) + `DocumentLang` |
| `src/routes/{global,santiago,mas-30,faq,normas-comunidad,chat-gay-chile}.tsx` | 6 | Rutas hoja top-level |
| `src/routes/{es,mx,ar,br}/route.tsx` | 4 | Layouts de idioma (pathless-free, sólo `Outlet`) |
| `src/routes/{es,mx,ar,br}/index.tsx` | 4 | Índices regionales (`/es/`, `/mx/`, …) |
| `src/routes/{es/madrid,mx/cdmx,ar/buenos-aires,br/sao-paulo}.tsx` | 4 | Landings de ciudad |
| `src/test/seo-redirect-preservation.test.ts` | ~320 | 40+ aserciones del gate |

### 3.2 Modificados

| Archivo | Cambio |
|---|---|
| `src/v2/seo.ts` | `publicRoutes`, `publicCanonicalPaths`, `hreflangCluster`, `publicLandingHead`, `publicLangForPath`; `publicHead` con gating fail-closed y canonical/hreflang |
| `scripts/prepare-public-sitemap.mjs` | Lee `public-routes.json`; emite sitemap y robots en las dos variantes de build |
| `src/server.ts` | `legacyResponse()` (host + 301 + 410) antes del SSR; `localizeDocumentLang()` después |
| `src/routes/index.tsx` | `head: () => publicLandingHead('/')` |
| `src/routes/entrar.tsx`, `crear-cuenta.tsx`, `recuperar.tsx` | `publicHead(…, false)`: canónica sí, indexable **nunca** (paridad con V1 `/auth`) |
| `src/routeTree.gen.ts` | Regenerado por el build: 31 → **49** rutas |
| `src/test/route-coverage.test.tsx` | 31 → 49 rutas, con las 18 nuevas cubiertas |
| `public/robots.txt`, `public/sitemap.xml` | Regenerados en modo fail-closed (default del repo) |

---

## 4. Decisiones de diseño

1. **Un solo mapa JSON por familia.** `public-routes.json` alimenta `<head>`, canonical, hreflang y sitemap;
   `legacy-routes.json` alimenta el matcher del servidor y los tests. Sitemap y head no pueden divergir
   porque salen del mismo archivo.
2. **El motor de redirects es el entry SSR (`src/server.ts`), no reglas de CDN.** El preset es
   `cloudflare-module` y no hay `vercel.json` ni equivalente (ver `V2_QA_ENVIRONMENT_PIN_DECISION_R1.md`).
   Además un CDN no puede emitir **410** ni excluir las rutas reales de V2 del catch-all `/chat/:roomId`.
3. **`/chat/:roomId` con `exclude`.** Sin la exclusión de `salas`, `privados` y `solicitudes`, la regla
   capturaría rutas reales de V2 y las redirigiría a sí mismas.
4. **Se preserva lo que V1 *servía*, no lo que su robots.txt permitía.** El audit marca en su Tabla A
   `/chat-gay-chile` y las cuatro ciudades como indexables basándose en `Allow:` de robots.txt; el propio
   `SEOLanding` de V1 las servía con `indexable={false}`. Se mantiene el comportamiento **servido**
   (`noindex`), que es lo que Google vio durante meses. **Discrepancia reportada, no corregida en silencio.**
5. **`/normas-comunidad` se preserva estática, no se redirige.** El 301 opcional a `/legal/normas` del
   audit apuntaría a una página que hoy es un placeholder («texto vigente en preparación»); redirigir
   ahí destruiría el contenido real de la política de comunidad. Se porta el texto de V1 y se sirve
   indexable (fuera del sitemap, igual que en V1).
6. **Fail-closed con doble cerradura.** `index, follow` exige `VITE_PUBLIC_INDEXABLE === 'true'`
   **y** `import.meta.env.PROD`. En dev, un flag puesto a mano no hace indexable nada.
7. **Sin hreflang en páginas `noindex`.** Las seis alternates sólo se emiten cuando la página es
   indexable: anunciar traducciones desde una página no indexable no aporta y confunde el clúster.
8. **Sin regionalización nueva.** El clúster es exactamente el de V1 (es-CL, x-default, es-MX, es-AR,
   es-ES, pt-BR). No se añadió portugués nuevo: `/br` reusa la copia pt-BR que V1 ya servía.
9. **No producto funcional falso.** Las 14 landings son estáticas: CTAs a `/crear-cuenta` y `/entrar`,
   y copy explícito «El chat requiere cuenta registrada: no hay acceso de invitado». No hay guest chat,
   ni sala falsa, ni contador inventado.
10. **`<html lang>` servido, no sólo hidratado.** TanStack head no expone `htmlAttributes`, así que el
    root emite `lang="es"`; antes `/br` decía «es» hasta hidratar, contradiciendo su hreflang `pt-BR`.
    `localizeDocumentLang()` reescribe el atributo en el HTML servido **sólo** en las rutas cuyo idioma
    declarado no empieza por `es` (hoy dos), para no pagar el coste de recomponer el cuerpo en el resto.

---

## 5. Tabla de evidencia

Leyenda de `INDEXABILITY`: **A** = `index, follow` en release pública (`VITE_PUBLIC_INDEXABLE=true` +
`PROD`); **B** = `noindex, nofollow` en preview/QA **y también** en release pública; **N/A** = la
respuesta no es HTML indexable.

### 5.1 Superficies preservadas (200)

| SOURCE_ROUTE | RESULT | STATUS_CODE_EXPECTED | TARGET | INDEXABILITY | CANONICAL | NOTES |
|---|---|---|---|---|---|---|
| `/` | landing V2 existente, head desde el mapa | 200 | — | A | `https://chactivo.com/` | 6 hreflang |
| `/global` | landing estática preservada | 200 | — | A | `/global` | en sitemap |
| `/santiago` | landing estática | 200 | — | A | `/santiago` | destino de `/chat/santiago` |
| `/mas-30` | landing estática + 5 FAQ V1 | 200 | — | A | `/mas-30` | destino de `/chat/mas-30` |
| `/es` | landing España (es-ES) | 200 | — | A | `/es` | 6 hreflang |
| `/br` | landing Brasil (pt-BR) | 200 | — | A | `/br` | 6 hreflang · `html lang="pt-BR"` servido |
| `/mx` | landing México (es-MX) | 200 | — | A | `/mx` | 6 hreflang |
| `/ar` | landing Argentina (es-AR) | 200 | — | A | `/ar` | 6 hreflang |
| `/faq` | 10 preguntas de V1 | 200 | — | A | `/faq` | destino de `/preguntas-frecuentes` |
| `/normas-comunidad` | política de comunidad V1 (v2026-04-12) | 200 | — | A | `/normas-comunidad` | fuera del sitemap (igual que V1) |
| `/chat-gay-chile` | landing estática | 200 | — | B | `/chat-gay-chile` | paridad con `SEOLanding` V1 |
| `/mx/cdmx` | landing de ciudad | 200 | — | B | `/mx/cdmx` | paridad V1 |
| `/ar/buenos-aires` | landing de ciudad | 200 | — | B | `/ar/buenos-aires` | paridad V1 |
| `/es/madrid` | landing de ciudad | 200 | — | B | `/es/madrid` | paridad V1 |
| `/br/sao-paulo` | landing de ciudad (pt-BR) | 200 | — | B | `/br/sao-paulo` | paridad V1 · `html lang="pt-BR"` |
| `/entrar` | formulario de acceso | 200 | — | B | `/entrar` | superficie de auth: nunca indexable |
| `/crear-cuenta` | formulario de registro | 200 | — | B | `/crear-cuenta` | superficie de auth |
| `/recuperar` | recuperación de acceso | 200 | — | B | `/recuperar` | superficie de auth |

### 5.2 Redirects 301 del mapa P0 (33 reglas)

Las 20 entradas de `vercel.json` de V1 se colapsan en 10 reglas porque el matcher normaliza la barra
final; la cadena `/chat/hablar-primero → /chat/principal → …` se resuelve en **un solo salto**.

| SOURCE_ROUTE | RESULT | STATUS_CODE_EXPECTED | TARGET | INDEXABILITY | CANONICAL | NOTES |
|---|---|---|---|---|---|---|
| `/chat/mas-30` | 301 | 301 | `/mas-30` | N/A | — | §3.1: destino ya existe |
| `/chat/santiago` | 301 | 301 | `/santiago` | N/A | — | §3.1 |
| `/chat/es-main` | 301 | 301 | `/es` | N/A | — | §3.1 |
| `/chat/br-main` | 301 | 301 | `/br` | N/A | — | §3.1 |
| `/chat/mx-main` | 301 | 301 | `/mx` | N/A | — | §3.1 |
| `/chat/ar-main` | 301 | 301 | `/ar` | N/A | — | §3.1 |
| `/chat-gay-santiago-centro` | 301 | 301 | `/santiago` | N/A | — | §3.1 |
| `/chat/hablar-primero` | 301 | 301 | `/chat/salas` | N/A | — | salto único (V1 hacía 2) |
| `/chat/principal` | 301 | 301 | `/chat/salas` | N/A | — | |
| `/foro-gay` | 301 | 301 | `/chat/salas` | N/A | — | |
| `/anonymous-forum` | 301 | 301 | `/chat/salas` | N/A | — | |
| `/anonymous-chat` | 301 | 301 | `/entrar` | N/A | — | chat anónimo requiere cuenta |
| `/preguntas-frecuentes` | 301 | 301 | `/faq` | N/A | — | §3.2 |
| `/argentina` | 301 | 301 | `/ar` | N/A | — | §3.2 |
| `/brasil` | 301 | 301 | `/br` | N/A | — | §3.2 |
| `/mexico` | 301 | 301 | `/mx` | N/A | — | §3.2 |
| `/españa` | 301 | 301 | `/es` | N/A | — | §3.2 · resuelve con `%C3%B1` y en crudo |
| `/argentina/buenos-aires` | 301 | 301 | `/ar/buenos-aires` | N/A | — | §3.2 |
| `/brasil/sao-paulo` | 301 | 301 | `/br/sao-paulo` | N/A | — | §3.2 |
| `/modal-arg` | 301 | 301 | `/ar` | N/A | — | §3.2 |
| `/modal-br` | 301 | 301 | `/br` | N/A | — | §3.2 |
| `/modal-mx` | 301 | 301 | `/mx` | N/A | — | §3.2 |
| `/modal-es` | 301 | 301 | `/es` | N/A | — | §3.2 |
| `/auth` | 301 | 301 | `/entrar` | N/A | — | V1 `/auth` era `noindex` |
| `/lobby` | 301 | 301 | `/chat/salas` | N/A | — | §3.2 |
| `/home` | 301 | 301 | `/ahora` | N/A | — | §3.2 |
| `/inicio` | 301 | 301 | `/ahora` | N/A | — | §3.2 |
| `/gay` | 301 | 301 | `/` | N/A | — | duplicado de portada declarado |
| `/landing` | 301 | 301 | `/` | N/A | — | duplicado de portada declarado |
| `/premium` | 301 | 301 | `/` | N/A | — | duplicado de portada declarado |
| `/profile/:personId` | 301 | 301 | `/u/:personId` | N/A | — | parámetro preservado |
| `/chat-secondary/:roomId` | 301 | 301 | `/chat/salas` | N/A | — | parámetro descartado |
| `/chat/:roomId` | 301 | 301 | `/chat/salas` | N/A | — | **excluye** `salas`, `privados`, `solicitudes` |
| `www.chactivo.com/*` | 301 | 301 | `https://chactivo.com/*` | N/A | — | sustituye el catch-all de V1 sin bucle |

**Regla verificada en test:** ningún redirect apunta a `/` salvo los tres duplicados declarados
(`/gay`, `/landing`, `/premium`); no existe ningún `todo → /`.

### 5.3 Superficies retiradas (410, 13 reglas)

| SOURCE_ROUTE | RESULT | STATUS_CODE_EXPECTED | TARGET | INDEXABILITY | CANONICAL | NOTES |
|---|---|---|---|---|---|---|
| `/baul` | 410 | 410 | — | N/A | — | `x-robots-tag: noindex` |
| `/thread/:threadId` | 410 | 410 | — | N/A | — | |
| `/test`, `/test-modal`, `/es-test` | 410 | 410 | — | N/A | — | |
| `/gaming` | 410 | 410 | — | N/A | — | |
| `/video-chat-gay` | 410 | 410 | — | N/A | — | promesa de producto inexistente |
| `/eventos` | 410 | 410 | — | N/A | — | |
| `/hetero`, `/hetero/chat`, `/hetero/amistad` | 410 | 410 | — | N/A | — | |
| `/chat/gaming`, `/chat/hetero-general` | 410 | 410 | — | N/A | — | |

### 5.4 Rutas reales de V2 que **no** se capturan

Verificado en test sobre 27 URLs: `/`, `/entrar`, `/crear-cuenta`, `/recuperar`, `/restablecer`,
`/faq`, `/normas-comunidad`, `/es`, `/br`, `/mx`, `/ar`, `/global`, `/santiago`, `/mas-30`, `/chat`,
`/chat/salas`, `/chat/privados`, `/chat/solicitudes`, `/chat/salas/sala-1`, `/mx/cdmx`,
`/ar/buenos-aires`, `/es/madrid`, `/br/sao-paulo`, `/ahora`, `/opin`, `/u/persona-1`, `/legal/normas`
→ el matcher devuelve `null` y sigue el camino normal (200 o el guard de sesión de `_app`).

---

## 6. Validación ejecutada

### 6.1 Typecheck

```
bun run typecheck   →  $ tsgo --noEmit   → exit 0
```

### 6.2 Tests

```
bun run test  →  47 archivos / 560 tests  → todos PASS
```

Incluye el nuevo `src/test/seo-redirect-preservation.test.ts` (mapa de redirects, 410, no-captura,
normalización de URL, sitemap, robots, hreflang, canonical, gating de indexabilidad, idioma del
documento) y `route-coverage.test.tsx` actualizado a **49** rutas.

### 6.3 Build

```
bun run build   (sin flag)                      → exit 0
VITE_PUBLIC_INDEXABLE=true bun run build         → exit 0
```

`.output` generado con preset `cloudflare-module` (`nitro.json`, `wrangler.json`); `routeTree.gen.ts`
regenerado a 49 rutas.

### 6.4 Sitemap real

| Build | `.output/public/sitemap.xml` |
|---|---|
| sin flag | `urlset` sin ningún `<loc>` (0 URLs) |
| `VITE_PUBLIC_INDEXABLE=true` | 9 `<loc>`: `/`, `/global`, `/santiago`, `/mas-30`, `/es`, `/br`, `/mx`, `/ar`, `/faq`, cada una con `<lastmod>2026-10-28</lastmod>`, `<changefreq>` y `<priority>` |

Ninguna ruta privada, de auth, de chat, de perfil o legal aparece en el sitemap (aserción de test).

### 6.5 robots.txt real

| Build | `.output/public/robots.txt` |
|---|---|
| sin flag | `User-agent: *` + `Disallow: /` + `Sitemap: https://chactivo.com/sitemap.xml` |
| con flag | `Allow: /`, 15 `Allow` de superficies públicas preservadas y 33 `Disallow` (`/auth`, `/lobby`, `/profile`, `/admin`, `/api/`, `/thread/`, `/chat`, `/entrar`, `/crear-cuenta`, `/recuperar`, `/restablecer`, `/*.json$`, `/*?*auth=`…) |

`public/robots.txt` y `public/sitemap.xml` del repo quedan en la variante **fail-closed** (default).

### 6.6 `<head>` realmente servido (no sólo source)

Servidor dev (`vite dev --port 4181`) y **worker de producción compilado** invocado directamente
(`.output/server/index.mjs` con `env`/`ctx` stub):

| Ruta | Build | `<html lang>` | `robots` | `canonical` | alternates |
|---|---|---|---|---|---|
| `/` | público | `es` | `index, follow` | `https://chactivo.com/` | 6 |
| `/es` | público | `es` | `index, follow` | `…/es` | 6 |
| `/faq` | público | `es` | `index, follow` | `…/faq` | 0 |
| `/br` | público | **`pt-BR`** | `index, follow` | `…/br` | 6 |
| `/mx/cdmx` | público | `es` | `noindex, nofollow` | `…/mx/cdmx` | 0 |
| `/chat-gay-chile` | público | `es` | `noindex, nofollow` | `…/chat-gay-chile` | 0 |
| `/entrar` | público | `es` | `noindex, nofollow` | `…/entrar` | 0 |
| `/br/sao-paulo` | público | **`pt-BR`** | `noindex, nofollow` | `…/br/sao-paulo` | 0 |
| `/`, `/es`, `/faq`… | **sin flag** | `es` | `noindex, nofollow` | correcto | 0 |

Con el flag ausente **ninguna** superficie es indexable, en dev ni en producción compilada.

### 6.7 Redirects verificados sobre el artefacto real

| Petición | Resultado medido |
|---|---|
| `GET /chat/mas-30` | `301` → `/mas-30` |
| `GET /chat/santiago` | `301` → `/santiago` |
| `GET /chat-gay-santiago-centro` | `301` → `/santiago` |
| `GET /auth` | `301` → `/entrar` |
| `GET /preguntas-frecuentes` | `301` → `/faq` |
| `GET /profile/abc` | `301` → `/u/abc` |
| `GET /chat/mas-30/` | `301` → `/mas-30` |
| `GET /espa%C3%B1a` | `301` → `/es` |
| `GET /baul` | `410` (`x-robots-tag: noindex`) |
| `GET /hetero` | `410` |
| `GET /` con `Host: www.chactivo.com` | `301` → `https://chactivo.com/` |
| `GET /no-existe` | `404` (sin capturar) |
| `GET /chat/salas`, `/chat/privados`, `/chat/solicitudes` | 200 / camino normal (no redirigidas) |

Los redirects funcionan igual en dev y en el build de producción: la lógica vive en el entry SSR, no en
un plugin de dev ni en una config de CDN.

### 6.8 Contenido preservado servido

`/mas-30`, `/global`, `/br`, `/normas-comunidad` devuelven HTML con su `h1` de V1, las FAQ como
`<details>` donde corresponde, y el aviso «no hay acceso de invitado» del shell.

---

## 7. Indexabilidad por entorno

| Entorno | robots.txt | `<meta robots>` | Sitemap |
|---|---|---|---|
| Dev / Preview / QA (sin flag) | `Disallow: /` | `noindex, nofollow` | vacío |
| Build público con flag **en PROD** | `Allow` + `Disallow` privados | `index, follow` **sólo** en las 10 superficies A | 9 URLs |
| Build con flag pero **no** PROD | `Allow`… | `noindex, nofollow` | 9 URLs |

Un preview/QA **no puede** volverse indexable por error: hacen falta simultáneamente el flag en tiempo
de build y `import.meta.env.PROD`, y el sitemap sólo se llena con el flag.

---

## 8. Riesgos y pendientes (no bloquean este gate)

1. **Discrepancia con el audit, sin resolver por diseño:** `/chat-gay-chile` y las 4 ciudades siguen
   `noindex` (paridad con lo que V1 servía) aunque la Tabla A las marcaba indexables. Si el owner
   quiere indexarlas, es un cambio de una línea por ruta en `public-routes.json` + decisión de sitemap.
2. **`/legal/normas` sigue siendo un placeholder.** Mientras lo sea, `/normas-comunidad` no debe
   redirigirse ahí. Hay que revisar el 301 opcional cuando exista el texto vigente.
3. **`lastmod` del sitemap es estático** (`2026-10-28`). Sin backend de contenido no hay fecha real por
   página; se documenta para no fingir frescura.
4. **El build de release debe hacerse con `VITE_PUBLIC_INDEXABLE=true`** y eso lo decide el pipeline de
   deploy, que hoy no existe en este repo. Un build sin el flag en Producción deja el sitio noindex.
5. **`<html lang>` se corrige en el entry SSR.** Si en el futuro se añade otra ruta en idioma no
   español, basta declararla en `public-routes.json`; si se añade una ruta fuera del mapa, el `lang`
   seguirá siendo `es`.
6. **El catch-all `/chat/:roomId`** exige mantener la lista `exclude` sincronizada si nacen nuevas rutas
   hijas de `/chat` en V2. Hay test que hoy lo cubre, pero el test vive en el repo, no en el CDN.

---

## 9. Prohibiciones respetadas

- No se hizo switch de dominio; `chactivo.com` sigue en V1.
- No hubo deploy a Producción ni a Preview.
- No se tocó Supabase, backend, Firebase ni datos; no hubo migración de usuarios.
- No se implementó guest chat ni se inventó equivalencia funcional: las 14 landings son estáticas y lo
  dicen.
- No se modificaron contratos en `src/contracts/`.
- No se alteró ningún lockfile ni versión de dependencia.

---

## 10. Reproducción

```bash
cd v2-integration/approved
bun install --frozen-lockfile
bun run typecheck
bun run test
bun run build                                  # fail-closed
VITE_PUBLIC_INDEXABLE=true bun run build       # variante de release pública
bun run dev --port 4181                        # verificación de head y redirects
```

**Veredicto final:** `V2_SEO_REDIRECT_PRESERVATION_IMPLEMENTED_READY_FOR_PREVIEW_VERIFICATION`
**Estado:** `IMPLEMENTED_BUT_NOT_PUBLIC` — el switch público sigue pendiente de backend P0 certificado,
aceptación UX cerrada, smoke E2E en verde, verificación de redirects/SEO en Preview y autorización
explícita del owner.
