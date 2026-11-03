# V2 · Verificación de Preview del paquete SEO/redirects

**Gate:** `V2_SEO_REDIRECT_PRESERVATION_PREVIEW_VERIFICATION_R1`
**Modo:** `LOCAL_PREVIEW_VERIFICATION / NO_PRODUCTION_DEPLOY / NO_PUBLIC_SWITCH`
**Base verificada:** `v2-integration/approved`, paquete de `V2_V1_TO_V2_SEO_REDIRECT_PRESERVATION_IMPLEMENTATION_R1` (sin rediseño)
**Fecha:** 2026-10-28

---

## Veredicto

| Señal | Estado |
|---|---|
| `PREVIEW_SAFE_PASS` | ✅ |
| `PUBLIC_RELEASE_CANDIDATE_PASS` | ✅ |
| `ROUTE_MATRIX_PASS` | ✅ (22 rutas × 2 builds) |
| `REDIRECT_CHAIN_PASS` | ✅ (46/46 reglas, máx. 1 salto) |
| `NO_301_TO_404` | ✅ (0 fallos) |
| `PRIVATE_ROUTES_NOINDEX` | ✅ |
| `HREFLANG_PASS` | ✅ (6/6, sólo en las 5 páginas del clúster) |
| `HTML_LANG_PASS` | ✅ (`pt-BR` servido en `/br` y `/br/sao-paulo`) |
| `RELEASE_FLAG_GUARD_READY` | ✅ (`bun run verify:release`) |

**`V2_SEO_REDIRECT_PRESERVATION_PREVIEW_VERIFIED`**

**Método:** los dos builds se sirvieron como aplicación real por HTTP. El artefacto de producción es un worker
`cloudflare-module`; se ejecutó con un envoltorio Node que emite `fetch(request, env, ctx)` con un
`env.ASSETS` respaldado por `.output/public` (MIME reales) y termina TLS como Cloudflare. Todas las cifras de
esta página son respuestas HTTP medidas con `curl`/`fetch`, no inspección de source.

---

## 1. Dos builds, dos snapshots

| Build | Comando | Snapshot | Puerto |
|---|---|---|---|
| PREVIEW / SAFE | `bun run build` | `%TEMP%/out-preview` | 4182 |
| PUBLIC RELEASE CANDIDATE | `VITE_PUBLIC_INDEXABLE=true bun run build` | `%TEMP%/out-public` | 4183 |

Ambos `exit 0`. El repositorio queda con el build **fail-closed** (las dos variantes se conservaron aparte).

### Sitemap y robots servidos por HTTP

| Petición | PREVIEW (4182) | PUBLIC (4183) |
|---|---|---|
| `GET /sitemap.xml` → `<loc>` | **0** | **9** |
| `GET /robots.txt` | `User-agent: *` / `Disallow: /` | `Allow: /` + 15 Allow públicas + 33 Disallow |

---

## 2. Matriz de rutas

`R = <meta name="robots">` · `ALT` = nº de `rel="alternate"` · todas con `<title>` y `description` presentes.

### 2.1 PREVIEW / SAFE — todas las superficies `noindex`

| Ruta | HTTP | R | CANONICAL | LANG | ALT | En sitemap |
|---|---|---|---|---|---|---|
| `/` | 200 | noindex, nofollow | `https://chactivo.com/` | es | 0 | no |
| `/global` | 200 | noindex, nofollow | `…/global` | es | 0 | no |
| `/santiago` | 200 | noindex, nofollow | `…/santiago` | es | 0 | no |
| `/mas-30` | 200 | noindex, nofollow | `…/mas-30` | es | 0 | no |
| `/es` | 200 | noindex, nofollow | `…/es` | es | 0 | no |
| `/es/madrid` | 200 | noindex, nofollow | `…/es/madrid` | es | 0 | no |
| `/mx` | 200 | noindex, nofollow | `…/mx` | es | 0 | no |
| `/mx/cdmx` | 200 | noindex, nofollow | `…/mx/cdmx` | es | 0 | no |
| `/ar` | 200 | noindex, nofollow | `…/ar` | es | 0 | no |
| `/ar/buenos-aires` | 200 | noindex, nofollow | `…/ar/buenos-aires` | es | 0 | no |
| `/br` | 200 | noindex, nofollow | `…/br` | **pt-BR** | 0 | no |
| `/br/sao-paulo` | 200 | noindex, nofollow | `…/br/sao-paulo` | **pt-BR** | 0 | no |
| `/faq` | 200 | noindex, nofollow | `…/faq` | es | 0 | no |
| `/normas-comunidad` | 200 | noindex, nofollow | `…/normas-comunidad` | es | 0 | no |
| `/chat-gay-chile` | 200 | noindex, nofollow | `…/chat-gay-chile` | es | 0 | no |
| `/entrar` | 200 | noindex, nofollow | `…/entrar` | es | 0 | no |
| `/crear-cuenta` | 200 | noindex, nofollow | `…/crear-cuenta` | es | 0 | no |
| `/recuperar` | 200 | noindex, nofollow | `…/recuperar` | es | 0 | no |
| `/ahora` | 200 | noindex, nofollow | — (privada) | es | 0 | no |
| `/chat` | **307** → `/chat/salas` | — | — | — | 0 | no |
| `/personas` | 200 | noindex, nofollow | — (privada) | es | 0 | no |
| `/perfil` | 200 | noindex, nofollow | — (privada) | es | 0 | no |

**Ninguna ruta privada es indexable en preview.** El sitemap servido no tiene ninguna `<loc>`.

### 2.2 PUBLIC RELEASE CANDIDATE

| Ruta | HTTP | R | CANONICAL | LANG | ALT | En sitemap | Esperado |
|---|---|---|---|---|---|---|---|
| `/` | 200 | **index, follow** | `…/` | es | **6** | sí | ✅ |
| `/global` | 200 | **index, follow** | `…/global` | es | 0 | sí | ✅ |
| `/santiago` | 200 | **index, follow** | `…/santiago` | es | 0 | sí | ✅ |
| `/mas-30` | 200 | **index, follow** | `…/mas-30` | es | 0 | sí | ✅ |
| `/es` | 200 | **index, follow** | `…/es` | es | **6** | sí | ✅ |
| `/es/madrid` | 200 | noindex, nofollow | `…/es/madrid` | es | 0 | no | ✅ |
| `/mx` | 200 | **index, follow** | `…/mx` | es | **6** | sí | ✅ |
| `/mx/cdmx` | 200 | noindex, nofollow | `…/mx/cdmx` | es | 0 | no | ✅ |
| `/ar` | 200 | **index, follow** | `…/ar` | es | **6** | sí | ✅ |
| `/ar/buenos-aires` | 200 | noindex, nofollow | `…/ar/buenos-aires` | es | 0 | no | ✅ |
| `/br` | 200 | **index, follow** | `…/br` | **pt-BR** | **6** | sí | ✅ |
| `/br/sao-paulo` | 200 | noindex, nofollow | `…/br/sao-paulo` | **pt-BR** | 0 | no | ✅ |
| `/faq` | 200 | **index, follow** | `…/faq` | es | 0 | sí | ✅ |
| `/normas-comunidad` | 200 | **index, follow** | `…/normas-comunidad` | es | 0 | no | ✅ (como V1) |
| `/chat-gay-chile` | 200 | noindex, nofollow | `…/chat-gay-chile` | es | 0 | no | ✅ (decisión) |
| `/entrar` | 200 | noindex, nofollow | `…/entrar` | es | 0 | no | ✅ |
| `/crear-cuenta` | 200 | noindex, nofollow | `…/crear-cuenta` | es | 0 | no | ✅ |
| `/recuperar` | 200 | noindex, nofollow | `…/recuperar` | es | 0 | no | ✅ |
| `/ahora` | 200 | noindex, nofollow | — | es | 0 | no | ✅ (gate de elegibilidad) |
| `/chat` | **307** → `/chat/salas` | — | — | — | 0 | no | ✅ |
| `/personas` | 200 | noindex, nofollow | — | es | 0 | no | ✅ |
| `/perfil` | 200 | noindex, nofollow | — | es | 0 | no | ✅ |

### 2.3 hreflang servido

Las cinco páginas del clúster emiten exactamente las seis alternates de V1, en minúsculas:

```html
<link rel="alternate" hreflang="es-CL"     href="https://chactivo.com/"/>
<link rel="alternate" hreflang="x-default" href="https://chactivo.com/"/>
<link rel="alternate" hreflang="es-MX"     href="https://chactivo.com/mx"/>
<link rel="alternate" hreflang="es-AR"     href="https://chactivo.com/ar"/>
<link rel="alternate" hreflang="es-ES"     href="https://chactivo.com/es"/>
<link rel="alternate" hreflang="pt-BR"     href="https://chactivo.com/br"/>
```

Ninguna otra ruta emite alternates (0 en `/global`, `/santiago`, `/mas-30`, `/faq`, ciudades y auth).

### 2.4 Metadata

22 rutas, 22 `<title>` distintos y 22 `description` no vacías (43–152 caracteres). No hay metadata
contradictoria: el canonical coincide siempre con la ruta servida y las páginas `noindex` del mapa no
aparecen en el sitemap.

---

## 3. Redirects y 410 · verificación completa

Verificador: recorre **todas** las reglas de `src/v2/legacy-routes.json`, sustituye parámetros con valores de
ejemplo, comprueba el primer salto (código + destino exacto) y **sigue la cadena** hasta un 200.

| Build | Reglas | Fallos | Saltos máximos |
|---|---|---|---|
| PREVIEW (4182) | 46 | **0** | 1 |
| PUBLIC (4183) | 46 | **0** | 1 |

`NO_301_TO_404`: **ningún 301 termina en 404**; ningún destino es a su vez un redirect (0 cadenas).

Muestras representativas medidas por HTTP:

| Petición | Medido |
|---|---|
| `GET /chat/mas-30` | 301 → `/mas-30` |
| `GET /chat/mas-30?utm=x` | 301 → `/mas-30?utm=x` (query preservada) |
| `GET /chat/mas-30/` | 301 → `/mas-30` |
| `GET /chat/santiago` | 301 → `/santiago` |
| `GET /chat/{es,br,mx,ar}-main` | 301 → `/es`, `/br`, `/mx`, `/ar` |
| `GET /chat-gay-santiago-centro` | 301 → `/santiago` |
| `GET /espa%C3%B1a` y `/españa` | 301 → `/es` |
| `GET /profile/persona-1` | 301 → `/u/persona-1` |
| `GET /baul` | **410** + `x-robots-tag: noindex` |
| `GET /thread/hilo-1` | **410** |
| `GET /{test,test-modal,es-test,gaming,video-chat-gay,eventos,hetero,hetero/chat,hetero/amistad,chat/gaming,chat/hetero-general}` | **410** (13/13) |
| `Host: www.chactivo.com` → `/mas-30?utm=x` | 301 → `https://chactivo.com/mas-30?utm=x` |
| `Host: chactivo.com` → `/mas-30` | 200 (sin bucle) |
| `/chat/salas`, `/chat/privados`, `/chat/solicitudes`, `/chat/salas/sala-1` | 200 (no capturadas por el catch-all) |

---

## 4. Defecto encontrado y corregido (único cambio de código)

**`hreflang` servido como `hrefLang`.** TanStack serializa los objetos de `head()` literalmente, así que el
HTML servido salía con `hrefLang="es-CL"`. El HTML es case-insensitive para nombres de atributo y los
buscadores lo interpretan igual, pero no es la forma canónica y rompe cualquier herramienta que compare la
cadena exacta. Corregido en `src/v2/seo.ts` emitiendo la clave en minúsculas; verificado tras reconstruir
(§2.3). Typecheck y los 561 tests siguen en verde.

No se amplió nada más.

---

## 5. Release safety gate

Nuevo `scripts/verify-release-indexability.mjs` + `"verify:release"` en `package.json`:

```
VITE_PUBLIC_INDEXABLE=true bun run verify:release
```

Comprueba, en este orden, sobre el artefacto ya construido:

1. **flag del pipeline** — sin `VITE_PUBLIC_INDEXABLE=true` aborta con
   `PUBLIC_RELEASE requires VITE_PUBLIC_INDEXABLE=true`;
2. **HTML servido por el worker compilado** — importa `.output/server/index.mjs` y exige
   `index, follow` en las 10 superficies públicas y `noindex, nofollow` en las 9 que deben seguirlo;
3. **sitemap** — exactamente las URLs declaradas en `public-routes.json` (no una lista duplicada a mano);
4. **robots** — `Allow: /`, sin `Disallow: /`, y bloqueo de `/entrar`, `/crear-cuenta`, `/recuperar`,
   `/restablecer`, `/chat`, `/admin`, `/api/`.

Los cuatro modos de fallo, probados:

| Escenario | Resultado |
|---|---|
| `verify:release` sin flag | `exit 1` · «PUBLIC_RELEASE requires VITE_PUBLIC_INDEXABLE=true» |
| guarda **con** flag sobre build construido **sin** flag | `exit 1` · «/ is `noindex, nofollow` — release build is not indexable» |
| guarda sobre el build público correcto | `exit 0` · «RELEASE OK · 10 indexables, 9 noindex, sitemap 9 URLs» |
| `src/test/release-guard.test.ts` | PASS (fija el modo de fallo en la suite) |

El paso 2 es el que evita el fallo silencioso real: si el artefacto se construyó sin el flag y se verifica con
el flag puesto (jobs distintos de CI), robots y sitemap podrían parecer correctos, pero el HTML servido sigue
`noindex` y la guarda bloquea.

---

## 6. Decisiones de preservación conservadas

`INTENTIONAL_PRESERVATION_DECISION` (sin cambios, verificado en ambos builds):

1. `/chat-gay-chile`, `/mx/cdmx`, `/ar/buenos-aires`, `/es/madrid` y `/br/sao-paulo` siguen `noindex, nofollow`
   — es lo que el `SEOLanding` de V1 servía, aunque su robots.txt las permitiese.
2. `/normas-comunidad` permanece estática e indexable (fuera del sitemap) mientras `/legal/normas` sea un
   placeholder.

---

## 7. Archivos tocados en este gate

| Archivo | Cambio |
|---|---|
| `src/v2/seo.ts` | `hreflang` en minúsculas en el `<link rel="alternate">` |
| `scripts/verify-release-indexability.mjs` | **nuevo** · guarda de release |
| `src/test/release-guard.test.ts` | **nuevo** · fija el fallo explícito sin flag |
| `package.json` | script `verify:release` (sin tocar dependencias ni `bun.lock`: sha256 `350a6fe7…`) |

---

## 8. Estado final y riesgos

- El repositorio queda con el build **fail-closed**: `public/sitemap.xml` sin `<loc>`, `public/robots.txt`
  con `Disallow: /`, `.output` safe. Servidores de verificación detenidos.
- `bun run typecheck` → exit 0 · `bun run test` → **48 archivos / 561 tests PASS** (dos corridas consecutivas).
- Durante la verificación, la suite falló una vez en `seo-baseline > el_sitemap_publicado_en_el_repo_esta_vacio_fail_closed`:
  era el estado del árbol tras un build público (sitemap con 9 URLs en `public/`). Es el test haciendo su
  trabajo; volver al build fail-closed lo devuelve a verde. Conviene que el pipeline de release no corra la
  suite con artefactos públicos en `public/`.
- **Riesgo que sigue abierto:** el flag de release lo pone el pipeline de deploy, que este repo todavía no
  tiene. La guarda es la red de seguridad; no sustituye a que el pipeline lo pase explícitamente.
- Sin deploy Production, sin dominio, sin Supabase, sin backend, sin mutación de datos.

**Veredicto:** `V2_SEO_REDIRECT_PRESERVATION_PREVIEW_VERIFIED`
