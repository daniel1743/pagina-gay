# ROUTE_RULE_MATRIX

Qué grupo de rutas recibe qué cabecera, y **cómo lo emite** el motor. Los seis grupos que HG-03 debe
separar, más los dos formales que V1 obliga a conservar.

---

## §1 · Grupos de rutas exigidos

| grupo | rutas | quién las sirve | regla del candidato | cabeceras que recibe |
|---|---|---|---|---|
| **public HTML** | `/`, `/global`, `/santiago`, `/mas-30`, `/es`, `/br`, `/mx`, `/ar`, `/faq`, `/chat-gay-chile`, `/mx/cdmx`, `/ar/buenos-aires`, `/es/madrid`, `/br/sao-paulo`, `/legal/*`, `/entrar`, `/crear-cuenta`, `/recuperar`, `/restablecer` | SSR (`__server.func` → `src/server.ts` → TanStack Start) | `/**` | G1 (4 de seguridad) |
| **authenticated HTML** | `/ahora`, `/perfil`, `/ajustes/*`, `/personas`, `/u/:id`, `/chat/*`, `/notificaciones`, `/opin/*`, `/esencias/*`, `/soporte/*`, `/incorporacion/*` | SSR (mismo function; el gate de sesión es de la app) | `/**` | G1 (4 de seguridad) |
| **`/api/**`** | `/api/health`, `/api/assistant/ask`, `/api/photo/blur`, `/api/photo/original`, `/api/profile/bootstrap`, `/api/profile/update`, `/api/people/list` | SSR (mismo function, resueltas **antes** del handler de TanStack) | `/api/**` | G1b (3 CORS) + G1 (4 de seguridad, por `/**`) |
| **static assets** | `/assets/<hash>.js|css`, `/fonts/*.woff2`, imágenes de `public/` | estático (`static/` del Build Output) | `/assets/**`, `/static/**` | ACAO `*` + `Cache-Control` immutable |
| **robots.txt** | `/robots.txt` | estático | `/robots.txt` | `Content-Type` + `Cache-Control: max-age=3600` |
| **sitemap.xml** | `/sitemap.xml` | estático | `/sitemap.xml` | `Content-Type` + `Cache-Control: max-age=3600` |
| *(formal)* **retiradas** | `/anonymous-chat`, `/anonymous-chat/` | SSR → `301 /entrar` | dos claves exactas | `X-Robots-Tag: noindex, follow` |
| *(residual)* **legacy 301** | las 41 del mapa (`legacy-routes.json`) | SSR antes que nada | `/**` | G1 |

**No hay política única global.** El stack admite reglas por ruta, así que la separación es real y no
un compromiso. Un matiz: las dos familias HTML (pública y autenticada) comparten regla porque
comparten transporte; lo que las separa es el gate de sesión de la aplicación, no la capa de
cabeceras. Si una superficie necesitara política distinta (por ejemplo `/u/:id` público), basta una
clave más específica: `/u/**`.

## §2 · Orden en que la plataforma recibe las reglas (Vercel)

`generateBuildConfig` ordena por número de segmentos **descendente** (`_presets.mjs:1423`) y emite:

```jsonc
// .vercel/output/config.json  (forma esperada; NO generada en este gate)
{
  "version": 3,
  "framework": { "name": "nitro", "version": "3.0.260603-beta" },
  "routes": [
    { "src": "/robots.txt",      "headers": { "Content-Type": "…", "Cache-Control": "…" } },
    { "src": "/sitemap.xml",     "headers": { "Content-Type": "…", "Cache-Control": "…" } },
    { "src": "/anonymous-chat/", "headers": { "X-Robots-Tag": "noindex, follow" } },
    { "src": "/anonymous-chat",  "headers": { "X-Robots-Tag": "noindex, follow" } },
    { "src": "/assets/(.*)",     "headers": { "Access-Control-Allow-Origin": "*", "Cache-Control": "…" } },
    { "src": "/static/(.*)",     "headers": { "Access-Control-Allow-Origin": "*", "Cache-Control": "…" } },
    { "src": "/api/(.*)",        "headers": { "Access-Control-Allow-Origin": "https://chactivo.com", "…": "…" } },
    { "src": "/(.*)",            "headers": { "X-Content-Type-Options": "nosniff", "…": "…" } },
    { "handle": "filesystem" },
    { "src": "/(.*)",            "dest": "/__server" }
  ]
}
```

Consecuencia que D-01 hace irrelevante: `/(.*)` es la **última** regla de cabeceras. Si la plataforma
diera prioridad a la última que coincide, todo lo que declare `/(.*)` se impondría sobre lo anterior.
Por eso `/(.*)` ya no declara ninguna cabecera que también declaren las reglas específicas.

## §3 · Cómo se emite en cada preset (para no confundir artefactos)

| preset | mecanismo de salida | dónde quedan las cabeceras | sirve para |
|---|---|---|---|
| `vercel` | `config.json` (Build Output API v3) | `routes[].headers` | **el release** |
| `cloudflare-module` (**el vigente hoy**) | `_headers` en el output público | sólo las rutas que el plugin de vite inyecta (`/assets/*`) — medido en `.output/public/_headers` | nada, en este release |
| `nitro dev` | middleware de route rules en runtime | se aplican en la respuesta | desarrollo |

Esto es la prueba de que **HG-03 sin el preset `vercel` no sirve de nada**: el archivo existiría y el
artefacto seguiría sin cabeceras. Por eso el preset es responsabilidad de G1, y por eso
`APPLY_AFTER_G0.md` exige comprobar `config.json` antes de desplegar.

## §4 · Qué NO cubre una regla de cabeceras

| cosa | por qué no | dónde vive |
|---|---|---|
| `Content-Type` real de la respuesta SSR | lo emite la app (`text/html; charset=utf-8`) | `src/server.ts` |
| `X-Robots-Tag` de `/api/health` | la sonda lo pone (`src/server.ts:72`) junto con `no-store` | producto |
| `cache-control: no-store` de `/api/health` | idem | producto |
| `meta robots` por página | head del documento, `noindex, nofollow` fail-closed | `src/routes/__root.tsx:27` |
| redirecciones y 410 | mapa legacy resuelto en la app | `src/v2/legacy-routes.json` |

Si alguien busca estas cosas en `nitro.config.ts` no las va a encontrar, y no es un hueco: es
separación de capas.

## §5 · Verificación del artefacto (sin desplegar, después de G0)

```powershell
# las 8 claves deben aparecer como src con headers en config.json
$cfg = Get-Content '.vercel/output/config.json' -Raw | ConvertFrom-Json
$cfg.routes | Where-Object { $_.headers } | ForEach-Object { $_.src }
# esperado: /robots.txt, /sitemap.xml, /anonymous-chat/, /anonymous-chat,
#           /assets/(.*), /static/(.*), /api/(.*), /(.*)
```

Y la comprobación negativa, la que de verdad importa:

```powershell
$cfg.routes | Where-Object { $_.headers } |
  ForEach-Object { [pscustomobject]@{ src = $_.src; keys = ($_.headers.PSObject.Properties.Name -join ',') } }
```

Las claves declaradas en `/(.*)` y las de `/assets/(.*)` deben ser **disjuntas**. Si se solapan, D-01
se rompió en una edición posterior: se vuelve al candidato de este paquete.

## §6 · Hueco que este gate NO cierra

`HEADERS_AVAILABLE_IN_APPROVED` pasa a depender de dos cosas a la vez: este archivo **y** el preset
`vercel`. Mientras el build siga emitiendo `cloudflare-module`, el conteo real seguirá siendo
`0/7` aunque `nitro.config.ts` exista. Es la razón por la que la matriz de `STATUS.json` separa
`headers_prepared` de `headers_effective`.

