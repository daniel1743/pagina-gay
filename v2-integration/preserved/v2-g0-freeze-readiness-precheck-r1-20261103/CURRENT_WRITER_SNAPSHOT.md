# CURRENT_WRITER_SNAPSHOT

Snapshot **read-only** de `v2-integration/approved` por mtime. No se ejecutó build, ni test, ni git
add. No se atribuye autor: **sólo hay mtime**, y por eso la etiqueta es `POSSIBLE_ACTIVE_WRITER`.

```
SNAPSHOT_TAKEN_AT       = 2026-11-03 13:08 UTC  (10:08 -03:00)
LAST_WRITE_IN_TREE      = 2026-11-02 22:22 UTC
QUIET_WINDOW_MEASURED   = ~14h 46m
FILES_SCANNED           = 883   (sin node_modules de ningún nivel; sin .output/.wrangler)
PRODUCT_FILES_SCANNED   = 365   (src/, public/, scripts/, tools/)
```

## §1 · Distribución por antigüedad

| ventana | archivos | de ellos, producto |
|---|---|---|
| últimas 24 h | 123 | 72 |
| últimas 48 h | 123 | 72 |
| últimas 7 días | 631 | 274 |

Que 24 h y 48 h coincidan no es casualidad: la última escritura fue hace ~15 h, así que **no hay
nada entre 15 h y 48 h**. El árbol cayó quieto de golpe, no se apagó poco a poco.

## §2 · Superficies tocadas en las últimas 24 h

| superficie | archivos | ¿producto? | último archivo de producto |
|---|---|---|---|
| `PRINCIPAL` | 19 | sí | `src/v2/rooms-ports.ts` — 22:21 |
| `TESTS` | 19 | sí | `src/test/a11y-primitives.test.tsx` — 22:21 |
| `PROFILE_PEOPLE_SAFETY` | 14 | sí | `src/routes/_app/personas.tsx` — 22:10 |
| `PHOTO` | 14 | sí | `tools/photo-worker/PRODUCTION_CANDIDATE.md` — 18:30 |
| `RELEASE` | 21 | sí (evidencia + scripts) | `scripts/qa-v2-principal.ts` — 21:18 |
| `LEGAL` | 11 | no (evidencia) | `evidence/legal-publication-readiness-r1/05_…` — 21:52 |
| `NORMS` | 9 | no (evidencia) | `evidence/norms-owner-decision-r1/06_OWNER_APPROVAL.md` — 21:12 |
| `AUTH` | 2 | sí | `src/components/v2/EligibilityGate.tsx` — 18:10 |
| `OTHER` | 14 | sí | `src/v2/runtime.tsx` — 21:13 |

## §3 · Últimos archivos de producto, ordenados (24 h)

```
2026-11-02 22:21  TESTS                  src/test/a11y-primitives.test.tsx
2026-11-02 22:10  PROFILE_PEOPLE_SAFETY  src/routes/_app/personas.tsx
2026-11-02 22:09  PROFILE_PEOPLE_SAFETY  src/routes/_app/perfil.tsx
2026-11-02 21:53  PRINCIPAL              src/v2/rooms-ports.ts
2026-11-02 21:42  PROFILE_PEOPLE_SAFETY  src/routes/_app/u/$personId.tsx
2026-11-02 21:38  TESTS                  src/test/rooms-ports.test.ts
2026-11-02 21:34  TESTS                  src/test/assistant-product-truth-capability-alignment.test.ts
2026-11-02 21:33  OTHER                  src/contracts/capabilities.json
2026-11-02 21:25  TESTS                  src/test/capability.test.ts
2026-11-02 21:23  OTHER                  src/server/assistant/productTruth.ts
2026-11-02 21:18  RELEASE                scripts/qa-v2-principal.ts
2026-11-02 21:13  OTHER                  src/v2/runtime.tsx
2026-11-02 20:51  OTHER                  src/server/assistant/policy.ts
2026-11-02 20:30  PROFILE_PEOPLE_SAFETY  scripts/qa-v2-profile-people-safety.ts
```

### Evidencia de otros agentes, no de producto

```
2026-11-02 22:22  evidence/principal500-and-opin-migration-continuation-r1/STATUS.json
2026-11-02 21:52  evidence/public-copy-sanitization-r1/STATUS.json
2026-11-02 21:47  evidence/launch-mvp-route-matrix-r1/STATUS.json
2026-11-02 21:28  evidence/legal-publication-readiness-r1/README.md
2026-11-02 21:14  evidence/norms-owner-decision-r1/README.md
```

Estos cinco directorios de evidencia son la huella más clara de escritores distintos trabajando en
paralelo sobre el mismo árbol: **Principal/OPIN**, **copy público**, **matriz de rutas MVP**,
**legal** y **norms**. Ninguno de ellos es este gate.

## §4 · Clasificación

```
POSSIBLE_ACTIVE_WRITER = CIAN            (evidencia: NORMS + LEGAL + copy público, 21:09–21:52)
POSSIBLE_ACTIVE_WRITER = MORADO          (evidencia: PRINCIPAL/OPIN + capabilities.json, 21:13–22:22)
POSSIBLE_ACTIVE_WRITER = SCOTTX          (evidencia: PROFILE/PEOPLE/SAFETY + perfil/personas, 22:09–22:10)
POSSIBLE_ACTIVE_WRITER = ANTI_GRAVITY    (sin huella propia identificable en mtime)
```

Reglas de lectura, para no inventar:

- **`POSSIBLE_ACTIVE_WRITER`** = hay mtime reciente, **no** hay confirmación de autor ni de cierre.
- **`CLOSED`** sólo puede declararlo el agente o el owner. Este gate no lo declara por nadie.
- Un archivo compartido (`capabilities.json`, `runtime.tsx`, `src/server.ts`) puede tener varios
  autores históricos; el mtime no distingue.

## §5 · Qué haría falta para pasar a `TREE_QUIET_CONFIRMED`

```
CANONICAL_TREE_QUIET                = YES   (medido: ~14h 46m sin escrituras)
TREE_QUIET_CONFIRMED                = NO    (falta declaración de cierre de los 4 escritores)
ACTIVE_PRODUCT_WRITERS              = UNKNOWN (no verificable por mtime)
```

Criterio propuesto para `G0`, y que este gate **no** aplica: árbol sin escrituras durante una
ventana declarada (≥ 60 min) **y** los cuatro escritores cerrados por escrito. La ventana de 60 min
es una propuesta operativa, no un número medido; el owner puede fijar otra.

### Control de deriva durante este gate

El `tree_hash` se calculó al empezar (`13:08 UTC`) y se volvió a calcular al terminar (`13:25 UTC`):

```
2f05a3beae536cdf4d0fbdc14bdcaadfbb684da70e3d7a8d57560e513ff95cb0   (13:08)
2f05a3beae536cdf4d0fbdc14bdcaadfbb684da70e3d7a8d57560e513ff95cb0   (13:25)
```

Idénticos. Durante los ~17 minutos de este gate **nadie escribió** en el árbol canónico. Es una
observación, no una garantía: mide 17 minutos, no el cierre de los escritores.

### Limitación del instrumento

`POSSIBLE_ACTIVE_WRITER` detecta **actividad**, no **intención**. Un agente que esté razonando y
escriba dentro de dos horas no deja huella hoy. Por eso el cierre lo firma cada agente y no lo
deduce este documento.

## §6 · Lo que este snapshot NO es

- No es un `git status`: el árbol entero está untracked y git colapsa todo en una línea.
- No es atribución de autoría.
- No es prueba de que nadie escribirá en la próxima hora.
- **No es autoritativo.** `PRE_FREEZE_NON_AUTHORITATIVE`.
