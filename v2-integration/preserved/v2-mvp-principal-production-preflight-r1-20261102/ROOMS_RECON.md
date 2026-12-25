# ROOMS RECON — QA vs Production

Fuente: `recon.json` y `recon-rooms.json` (GET, 2026-11-02T22:48Z).
Production: `uvggszuvxdrdbaaedqyr`. QA: `lbabocnkvdxjuddbaarn`.

## 1. Esquema

| Objeto | QA certificado | Production | Clasificación |
|---|---|---|---|
| `public.rooms` | existe | existe | `ALREADY_PRESENT` |
| `id` | `text` PK (artefacto QA) | `text` PK (artefacto 001) | `ALREADY_PRESENT` / catálogo no leído |
| `name` | existe, `NOT NULL` | existe, `NOT NULL` | `ALREADY_PRESENT` |
| `is_active` | existe, `NOT NULL` | existe, valores `true` en 10 filas | `ALREADY_PRESENT` |
| `is_public` | existe, `NOT NULL` | **NO EXISTE** (`42703`) | `NEEDS_NEW_CANONICAL_MIGRATION` |
| `created_at` | existe | existe | `ALREADY_PRESENT` |
| Columnas extra | ninguna | `description`, `slug`, `category`, `rules`, `is_indexable`, `updated_at` | `DO_NOT_TOUCH` (legacy V1, no requeridas) |
| PK/FK declaradas | `id` PK; `messages.room_id` FK | `id` PK y `messages.room_id` FK según artefactos; embed 200 | `ARTIFACT_BACKED`, catálogo pendiente |

El OpenAPI de Production para `rooms` declara 10 columnas:
`id, name, description, created_at, slug, category, rules, is_active,
is_indexable, updated_at`. **No existe `is_public`.**

## 2. Filas

### Production (medido)

| id | name | is_active | categoría |
|---|---|---|---|
| `amistad` | Amistad | true | intencion |
| `gaming` | Gaming | true | intereses |
| `hablar-primero` | Hablar Primero | true | intencion |
| `mas-30` | +30 | true | edad |
| `morbosear` | Morbosear | true | adultos |
| `osos-activos` | Osos Activos | true | intereses |
| `pasivos-buscando` | Pasivos Buscando | true | intencion |
| `principal` | **Chat Principal** | true | general |
| `quedar-ya` | Quedar Ya | true | intencion |
| `versatiles` | Versátiles | true | intencion |

```
PRODUCTION_ROOMS_TOTAL          = 10
PRODUCTION_ROOMS_ACTIVE         = 10
PRODUCTION_ROOMS_PUBLIC_ACTIVE  = UNMEASURABLE (is_public ausente)
PRODUCTION_PRINCIPAL_EXISTS     = YES
PRODUCTION_PRINCIPAL_IS_ACTIVE  = true
PRODUCTION_PRINCIPAL_NAME       = "Chat Principal"
```

### QA (medido)

```
QA_ROOMS_TOTAL          = 7
QA_ROOMS_ACTIVE         = 1
QA_ROOMS_PUBLIC_ACTIVE  = 1
QA_PRINCIPAL            = { id: "principal", name: "Principal",
                            is_active: true, is_public: true }
QA_NON_PRINCIPAL_ROOMS  = 6 fixtures inactivas (qa-room-*)
```

Las 6 salas `qa-room-*` son **fixtures QA; NEVER_PRODUCTION**. No se copian ni
se crean en Production.

## 3. Matriz de decisión

| OBJETO | QA_CERTIFIED_STATE | PRODUCTION_STATE | MATCH | MISSING | DIFFERENT | REQUIRED_FOR_PRINCIPAL | PRODUCTION_ACTION_LATER |
|---|---|---|---|---|---|---|---|
| `public.rooms` | tabla | tabla | SÍ | — | — | SÍ | ninguna (ya existe) |
| `rooms.id` | text PK | text PK (artefacto) | SÍ (superficie) | — | PK no leída en catálogo | SÍ | verificar PK |
| `rooms.name` | `NOT NULL` | `NOT NULL` | SÍ | — | nombre de `principal` difiere | SÍ (título) | decisión cosmética del owner |
| `rooms.is_active` | existe | existe | SÍ | — | 10 activas vs 1 | SÍ | decidir visibilidad de las otras 9 |
| `rooms.is_public` | existe | **ausente** | **NO** | columna | — | **SÍ** | **nueva migración canónica + backfill sólo `principal`** |
| sala `principal` | activa/pública | activa; publicidad no medible | PARCIAL | `is_public` | nombre | SÍ | backfill `is_public=true` |
| resto de salas | 6 fixtures inactivas | 9 legacy activas | **NO** | — | 9 activas | NO (no deben listarse) | `is_public=false` o decisión de owner; **no borrar** |

## 4. Consecuencia funcional

El adaptador certificado consulta:

```
GET /rest/v1/rooms?select=id,name,is_active,is_public
    &is_active=eq.true&is_public=eq.true
```

En Production esa consulta devuelve `400 42703 column rooms.is_public does not
exist`. Por tanto `rooms.list`, `rooms.listMessages` y `rooms.send` no pueden
operar hasta que exista la columna y el backfill de visibilidad.

## 5. Clasificación

```
ALREADY_PRESENT          = public.rooms, rooms.id, rooms.name, rooms.is_active,
                           sala principal (activa)
NEEDS_NEW_CANONICAL_MIGRATION = rooms.is_public (+ backfill)
NEEDS_PROMOTION          = decisión de visibilidad de las 9 salas legacy
DO_NOT_TOUCH             = 9 salas legacy, columnas V1 extra, fixtures QA
BLOCKED_BY_DEPENDENCY    = elegibilidad (ver DEPENDENCY_MATRIX.md)
```
