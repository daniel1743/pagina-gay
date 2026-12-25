# V2 · HG-03 — Security headers vía `routeRules` (preparación)

| campo | valor |
|---|---|
| Gate | `V2_HG03_SECURITY_HEADERS_ROUTERULES_PREP_R1` |
| Modo | `READ_ONLY / CANDIDATE_DIFF_ONLY` |
| Fecha | 2026-11-02 |
| Raíz canónica | `v2-integration/approved` |
| Gate previo | `V2_G1_VERCEL_PREVIEW_PREPARATION_R1` → `G1_PREVIEW_PACKAGE_READY` (congelado) |
| Objetivo | cerrar documentalmente **B-02 · SECURITY HEADERS = 0/7** |
| Estado de aplicación | **NADA APLICADO** |

---

## §0 · Qué resuelve y qué no

**Resuelve:** deja listo el artefacto exacto (`.ts` + `.diff`) para que las 7 familias de cabeceras
de V1 existan en V2, con la sintaxis que el stack **realmente** soporta, más un verificador P-3
ejecutable y un rollback de un solo borrado.

**No resuelve:** el preset. G1 ya fijó que el build de Vercel necesita `NITRO_PRESET=vercel`
(CANDIDATE 1 de G1). Este paquete **no toca ese tema**: el candidato no declara `preset`, ni
`defaultPreset`, ni `cloudflare`, ni `output`. Separación de responsabilidades:

```
HG-03            = routeRules → cabeceras
G1_CANDIDATE_1   = NITRO_PRESET=vercel
vite.config.ts   = sin cambios en este gate
```

**No se ejecutó:** ni `vercel link`, ni `pull`, ni `build`, ni `deploy`, ni cambio de variables,
ni elección de ruta Git B. Ruta operacional prevista: **A (local/CLI)**.

## §1 · Contenido

| archivo | para qué |
|---|---|
| `README.md` | este documento |
| `HEADER_MATRIX.md` | 7 familias × `HEADER/VALUE/ROUTES/REASON/COMPATIBILITY_RISK/PREVIEW_EXPECTED/PRODUCTION_EXPECTED` + desviaciones |
| `ROUTE_RULE_MATRIX.md` | grupos de rutas y qué cabecera recibe cada uno; cómo se emite en cada preset |
| `NITRO_CONFIG_CANDIDATE.ts` | el archivo futuro, listo para copiar tal cual |
| `NITRO_CONFIG_CANDIDATE.diff` | diff de creación (no aplicado) |
| `P3_HEADER_VERIFIER.mjs` | verificador ejecutable contra una Preview URL; también con fixture offline |
| `COMPATIBILITY_ANALYSIS.md` | SAFE / REQUIRES_PREVIEW_PROOF / BLOCKED por superficie |
| `APPLY_AFTER_G0.md` | los pasos futuros, en orden |
| `ROLLBACK.md` | cómo deshacer en 30 segundos y qué evidencia dejar |
| `STATUS.json` | estado legible por máquina |
| `SHA256SUMS.txt` | integridad |

## §2 · Mecanismo real, medido en las dependencias instaladas

```
nitro@3.0.260603-beta
  dist/_chunks/nitro.mjs:312-353   resolveRouteRulesOptions → normalizeRouteRules
                                   (conserva `headers` tal cual; `cors: true` los genera)
  dist/_chunks/nitro.mjs:527-548   carga nitro.config.ts desde rootDir vía c12
  dist/_chunks/nitro.mjs:367       runtimeConfig.nitro.routeRules = routeRules
  dist/_presets.mjs:1423-1465      preset vercel → .vercel/output/config.json
                                   routes[] = [{ src, headers }] ordenadas por especificidad DESC,
                                   luego { handle: "filesystem" }, luego { src: "/(.*)", dest: "/__server" }
  dist/vite.mjs:110-117            el plugin de vite añade cache-control immutable a
                                   routeRules['/assets/**'] SÓLO si no existe ya
```

Soporte declarado en tipos (`dist/types/index.d.mts`):

```
423-433  interface VercelBuildConfigV3 { version: 3; routes?: ({ src, dest?, headers?, continue?, status? } | { handle })[] }
824      RouteRules.headers?: Record<string, string>
639      NitroConfig.vercel?: VercelOptions
524        ...config?: VercelBuildConfigV3
```

Carga del archivo: nitro toma `rootDir` de `vite.config.root` (`dist/vite.mjs:398`), es decir
`v2-integration/approved`. c12 busca `nitro.config.{ts,mts,cts,js,mjs,json}` en ese `rootDir`.
`jiti` **está instalado** (`node_modules/jiti`), así que un `.ts` carga sin pasos extra.

`defineConfig` es el símbolo público correcto:

```
node nitro/config → dist/runtime/config.mjs → exports: ['defineConfig', 'defineNitroConfig']
```

**No se usa sintaxis de nitro v2 ni de otra versión.** Todo lo anterior está en el paquete instalado.

## §3 · Decisión de diseño que hay que conocer antes de leer la matriz (D-01)

V1 declara `Access-Control-Allow-Origin: https://chactivo.com` en `/(.*)` y `*` en `/assets/(.*)` y
`/static/(.*)`. Eso funciona en `vercel.json` porque las reglas se aplican **en el orden escrito** y
`/(.*)` va primero.

Nitro emite al revés: ordena por especificidad **descendente** (`_presets.mjs:1423`), así que
`/assets/(.*)` sale antes y `/(.*)` **al final**. Si la plataforma dejara ganar a la última regla que
coincide, un asset saldría con ACAO `https://chactivo.com` en lugar de `*`.

**No se resuelve por preferencia: se resuelve eliminando la colisión.**

- `/**` deja de declarar cabeceras CORS (conserva las 4 de seguridad).
- `/api/**` declara las 3 CORS con `https://chactivo.com` — que es donde CORS importa de verdad.
- `/assets/**` y `/static/**` conservan `*`.

Resultado: **ningún nombre de cabecera se declara en dos reglas que puedan coincidir sobre la misma
ruta**. El artefacto deja de depender de quién gana. Detalle y variante de paridad literal en
`HEADER_MATRIX.md` §4.

## §4 · Las dos incógnitas que este gate NO puede cerrar sin preview

Se documentan en vez de asumirse. Las dos se resuelven con P-3, y las dos tienen plan si salen mal.

| # | incógnita | por qué no se puede cerrar aquí | cómo se resuelve | si sale mal |
|---|---|---|---|---|
| **U-01** | las rutas de sólo cabeceras que emite nitro **no** llevan `continue: true` (`_presets.mjs:1433-1440`), mientras el generador EdgeOne de nitro **sí** lo pone (`_presets.mjs:891`) | exige un deployment real | P-3 mide `GET /` → debe ser **200** | toda respuesta sería un error de plataforma; rollback inmediato (`ROLLBACK.md`) |
| **U-02** | precedencia entre reglas que coinciden: ¿se aplican todas, gana la última, o para en la primera? | las páginas consultadas no lo dicen de forma concluyente y no se puede experimentar | P-3 mide ACAO en `/assets/<hash>.js` = `*` y en `/` **ausente** | neutralizado por D-01: no hay dos reglas con la misma cabecera |

Para U-01 existe un camino B ya preparado (rutas explícitas en `vercel.config.routes`, donde
`continue: true` está tipado): `HEADER_MATRIX.md` §6.

## §5 · Freeze de este gate

```
APPROVED_SOURCE_CHANGED = NO      (0 archivos creados o editados en v2-integration/approved)
CODE_CHANGED            = NO
NITRO_CONFIG_APPLIED    = NO
BUILD_EXECUTED          = NO
TYPECHECK_EXECUTED      = NO
PREVIEW_DEPLOYED        = NO
PRODUCTION_CHANGED      = NO
VERCEL_CHANGED          = NO      (link / pull / build / deploy / env: ninguno)
PUSH                    = NO
SQL_CHANGED             = NO
SUPABASE_CHANGED        = NO
G0_EXECUTED             = NO
```

Verificado al cerrar: `approved/nitro.config.ts` **no existe**, `approved/vercel.json` **no existe**,
`approved/.vercel/` **no existe**, y los mtimes de `approved/src/**` y `approved/public/**` son los
mismos que dejó G1.

## §6 · Procedencia de los valores de cabecera

Ninguno se inventa: los siete grupos se copian de `<raíz>/vercel.json` (V1, líneas 126-230), que es
la referencia con la que P-3 compara. Lo único nuevo es **dónde** se declara cada uno (D-01) y la
opción CSP, que va **desactivada** y marcada como `REQUIRES_PREVIEW_PROOF`.

```
HEADER_GROUPS_REQUIRED = 7
HEADER_GROUPS_PREPARED = 7   (G1 … G7, ver HEADER_MATRIX.md)
```

```
FINAL_VERDICT = HG03_HEADERS_PACKAGE_READY
```

