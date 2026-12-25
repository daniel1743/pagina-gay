# PREVIEW_ENV_MATRIX

Inventario de **nombres exactos**. Ningún valor secreto aparece en este paquete; donde el valor
importa se describe la **regla de valor**, no el valor.

Ámbito: **Vercel → Environment = Preview**, proyecto nuevo de V2 (`approved`).
Este entorno apunta **exclusivamente a QA**:

```
QA  ref = lbabocnkvdxjuddbaarn        ← el único permitido en Preview
PROD ref = uvggszuvxdrdbaaedqyr       ← PROHIBIDO en Preview (ver §5)
```

---

## §1 · Variables CLIENT (`VITE_*`, se inlinean en el bundle en tiempo de build)

Leídas en `src/v2/runtime.tsx:29-32` y `src/v2/seo.ts:73`.

| nombre | obligatoria en Preview | regla de valor | por qué |
|---|---|---|---|
| `VITE_RUNTIME_TARGET` | **sí** | exactamente `qa` (minúsculas, sin espacios) | el adaptador de sesión del navegador resuelve el entorno con este valor (`runtime.tsx:29`). `QA` o `qa ` son valores desconocidos → denegación |
| `VITE_QA_ALLOWED_REF` | **sí** | `lbabocnkvdxjuddbaarn` | segunda llave del cliente (`runtime.tsx:30`); sin ella `qa` no es `qa` |
| `VITE_SUPABASE_URL` | **sí** | `https://lbabocnkvdxjuddbaarn.supabase.co` — comparación **exacta**, sin barra final | `runtime-environment.ts:130`: `url !== entry.supabaseUrl` → `url_mismatch` |
| `VITE_SUPABASE_ANON_KEY` | **sí** | JWT con `role: "anon"` y `ref: "lbabocnkvdxjuddbaarn"` | validada y descartada; `key_not_anon` / `key_ref_mismatch` si no coincide |
| `VITE_PUBLIC_INDEXABLE` | **sí** | `false` | `prepare-public-sitemap.mjs:14` y `seo.ts:73` comparan contra la cadena `'true'`. **Cualquier otro valor, incluido ausente, es fail-closed** (se prefiere declararlo a confiar en la ausencia) |

**No deben existir en Preview** (sólo desarrollo local):

| nombre | por qué no |
|---|---|
| `VITE_LOCAL_VISUAL_QA` | habilita el arnés visual local (`runtime.tsx:91`, `import.meta.env.DEV && …`). En un build de preview `DEV` es `false`, pero la variable no debe existir: si alguien cambia ese guard, la variable sería el interruptor |
| cualquier `VITE_*` de proveedor IA | retiradas en el incidente de credenciales; reintroducirlas reabre la fuga |
| `VITE_FIREBASE_*`, `VITE_ENABLE_SUPABASE`, `VITE_USE_*` | son de **V1** (raíz). V2 no las lee; su presencia sugiere que se está configurando el proyecto equivocado |

## §2 · Variables SERVER (nunca en el cliente)

Leídas por `readEnv()` en `src/server/{photo,profile,people}/route.ts` — orden interno:
primero el mapa `env` del host, después `process.env`.

| nombre | clase | obligatoria en Preview | regla de valor |
|---|---|---|---|
| `RUNTIME_TARGET` | server, **también build-time** | **sí** | `qa`. Es la primera llave del servidor y la que el guard de build vigila (`vite.config.ts:34`) |
| `QA_ALLOWED_REF` | server | **sí** | `lbabocnkvdxjuddbaarn` — segunda llave (`runtime-environment.ts:122`) |
| `SUPABASE_URL` | server | opcional | si existe, debe ser la URL de QA. **Precedencia real: `VITE_SUPABASE_URL` gana** (`readEnv(env,'VITE_SUPABASE_URL','SUPABASE_URL')`) |
| `SUPABASE_ANON_KEY` | server | opcional | idem: `VITE_SUPABASE_ANON_KEY` gana y debe ser de QA |
| `SUPABASE_SERVICE_ROLE_KEY` | **server-only secret** | **sí** | JWT con `role: "service_role"` y `ref: "lbabocnkvdxjuddbaarn"`. **Jamás** con prefijo `VITE_` |
| `NITRO_PRESET` | build-time | **sí** (CANDIDATE 1) | `vercel`. Ver `VERCEL_CONFIG_CANDIDATE.md` |

### Precedencia que hay que entender antes de cargar variables

`VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` **no son sólo del cliente**: el servidor los lee
primero a ellos y sólo cae a `SUPABASE_URL` / `SUPABASE_ANON_KEY` si faltan. En Vercel, una variable
`VITE_*` también está disponible para las funciones. Consecuencia práctica:

- **Un solo par de valores.** Si se declara `VITE_SUPABASE_URL=QA` y `SUPABASE_URL=PROD`, gana QA en
  el cliente **y** en el servidor — el desajuste queda latente y engaña.
- Por eso la regla de este gate es: **no declarar `SUPABASE_URL` ni `SUPABASE_ANON_KEY` en Preview**.
  Se declaran sólo los `VITE_*` equivalentes (QA) y `SUPABASE_SERVICE_ROLE_KEY`. Menos variables,
  una sola verdad.

### `SUPABASE_SERVICE_ROLE_KEY` — la única variable que no puede filtrarse

- Vive sólo en el servidor; `src/test/runtime-environment.test.ts:253-307` prohíbe el literal
  `service_role` y `SERVICE_ROLE_KEY` en módulos de cliente.
- Se valida contra la URL resuelta: `isValidServiceRoleKey()` exige `role === 'service_role'` y que
  el `ref` del JWT esté dentro de la URL. Una clave de **otro** proyecto no degrada: se rechaza
  (`service_role_key_rejected`), y el endpoint responde `503 BACKEND_NOT_READY`.
- Nunca se registra, ni se devuelve, ni se compara por igualdad literal en logs.

## §3 · Cuadro mínimo para copiar al panel

```
Environment = Preview    (NO Production, NO Development)

VITE_RUNTIME_TARGET        = qa
VITE_QA_ALLOWED_REF        = lbabocnkvdxjuddbaarn
VITE_SUPABASE_URL          = https://lbabocnkvdxjuddbaarn.supabase.co
VITE_SUPABASE_ANON_KEY     = <anon JWT, ref QA>            [secret-ish: rotable]
VITE_PUBLIC_INDEXABLE      = false

RUNTIME_TARGET             = qa
QA_ALLOWED_REF             = lbabocnkvdxjuddbaarn
SUPABASE_SERVICE_ROLE_KEY  = <service_role JWT, ref QA>    [SECRET: server-only]

NITRO_PRESET               = vercel                        [CANDIDATE 1, build-time]
```

Nueve variables, ni una más. Toda variable adicional es una decisión, no un descuido: si aparece
algo que no está en esta lista, **parar** y justificarlo por escrito.

## §4 · Comandos de inventario (nombres, nunca valores)

```powershell
# lista de variables del proyecto, por entorno (muestra NOMBRES y entornos)
vercel env ls preview
vercel env ls production

# comprobación negativa: el proyecto de V2 no debe tener nada de V1
vercel env ls preview | Select-String 'FIREBASE|VITE_USE_|VITE_ENABLE_SUPABASE|OPENAI|ANTHROPIC'
# criterio: 0 resultados
```

> `vercel env ls` imprime nombres y entornos, no valores. Aun así, no pegar su salida completa en
> documentos: incluye ids internos. Se guarda como evidencia con acceso restringido.

## §5 · Guarda QA-REF (lo que hace imposible apuntar a Production «sin querer»)

Tres capas, todas ya en el producto. La guarda de G1 las **mide**, no las inventa.

| capa | mecanismo | qué bloquea |
|---|---|---|
| 1 · build | `runtimeEnvironmentGuard` (`vite.config.ts:28-63`) | `mode=production` + `RUNTIME_TARGET=qa` → `qa_in_production_build`. Y `RUNTIME_TARGET ≠ VITE_RUNTIME_TARGET` → `entorno incoherente` |
| 2 · resolución | `resolveRuntimeEnvironment` (`runtime-environment.ts:117-146`) | `qa` sin `QA_ALLOWED_REF` exacto; URL distinta a la del manifiesto; clave que no sea `anon`; clave de otro `ref` |
| 3 · observabilidad | `/api/health` → `runtimeTarget` | un preview que resuelve `production` lo dice en voz alta. Si responde `"production"` → **abortar el gate** |

### Prueba de la capa 2 sobre el deployment (la que prueba «QA de verdad»)

`/api/photo/blur` sin sesión, con el entorno bien resuelto, responde **401** con
`{"code":"AUTH_REQUIRED"}` (`photo/handler.ts:92`). Con el entorno mal resuelto responde **503** con
`{"ok":false,"code":"BACKEND_NOT_READY","reason":"<motivo>"}` (`photo/route.ts:41-51`).

Por tanto la prueba es negativa y precisa:

```
GET https://<preview>/api/photo/blur?...  →  401 AUTH_REQUIRED          ✔ entorno QA resuelto
                                          →  503 reason=url_mismatch    ✘ apunta a otra URL
                                          →  503 reason=key_ref_mismatch✘ clave de otro proyecto
                                          →  503 reason=qa_not_authorized✘ falta la segunda llave
                                          →  503 reason=service_role_key_rejected ✘ clave de servicio de otro proyecto
```

Los `reason` son clases de configuración: **no contienen refs, claves ni rutas** (`photo/route.ts:38-40`).

## §6 · Prohibiciones explícitas de este entorno

| prohibición | cómo se detecta |
|---|---|
| `uvggszuvxdrdbaaedqyr` (Production) en cualquier variable del proyecto de V2 | `vercel env ls preview` no muestra valores; se comprueba en el **deployment**: `/api/health` debe decir `qa` y la prueba de `/api/photo/blur` debe dar 401, no 503 |
| URL de producción en `VITE_SUPABASE_URL` | `runtime-environment.ts:130` la rechaza (`url_mismatch`); el preview quedaría en `BACKEND_NOT_READY` |
| `SUPABASE_SERVICE_ROLE_KEY` de Production | `isValidServiceRoleKey()` la rechaza contra la URL de QA (`service_role_key_rejected`) |
| cualquier secreto con prefijo `VITE_` | Vite lo inlinea en el bundle. Cero excepciones. El repo ya tiene tests que lo prohíben |
| variables de Production copiadas «para que arranque» | es exactamente el incidente que este gate existe para impedir |

> **Trampa medida (R-03).** El bundle de cliente contiene los **dos** refs (QA y Production) porque
> `RUNTIME_ENVIRONMENTS` es un mapa completo (`runtime-environment.ts:46-57`). Un
> `grep uvggszuvxdrdbaaedqyr` sobre el artefacto **da hit legítimo** y no prueba un target
> equivocado. El target se mide por el **valor resuelto** (`/api/health` + la prueba de 401/503), no
> por la presencia del literal.

## §7 · Cuándo volver a pasar la matriz

- Si MORADO toca `src/shared/runtime-environment.ts`, `src/v2/runtime.tsx` o `src/v2/seo.ts`.
- Si se añade una superficie `/api/*` nueva (puede necesitar su propio nombre de variable).
- Si el owner cambia de proyecto Supabase QA (cambia el ref → cambia `QA_ALLOWED_REF`, la URL y las claves).

