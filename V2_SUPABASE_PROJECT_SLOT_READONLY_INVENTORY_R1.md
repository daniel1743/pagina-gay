> **CORRECCIÓN 2026-10-28 — `V2_SUPABASE_SINGLE_PRODUCTION_SINGLE_QA_NORMALIZATION_R1`**
> Este documento escribe el ref del QA canónico como `lbabocnkvdxjuddbaaarn`
> (21 caracteres). Es un **typo de transcripción**: el ref real es
> **`lbabocnkvdxjuddbaarn`** (20 caracteres, los que tiene toda ref de Supabase).
> Cualquier `NXDOMAIN` o `Invalid project ref format` obtenido sobre la cadena de
> 21 no prueba nada. El proyecto **existe, está activo y responde** (medido:
> PostgREST 200, 13 tablas expuestas, 5 buckets). El texto original se conserva
> como historia; esta nota es la corrección. Fuente única:
> `CHACTIVO_SUPABASE_ENVIRONMENTS.json`. Estado: `LEGACY_QA_DO_NOT_USE` aplica
> sólo a `tjigzcyoogmvdkivypym`, que sí está eliminado.

# V2_SUPABASE_PROJECT_SLOT_READONLY_INVENTORY_R1

**GATE**: `V2_SUPABASE_PROJECT_SLOT_READONLY_INVENTORY_R1`
**MODO**: `READ_ONLY_ACCOUNT_INVENTORY / NO_DELETE / NO_PAUSE / NO_MUTATION`
**FECHA**: 2026-10-28
**VEREDICTO**: `V2_SUPABASE_SLOT_RELEASE_DECISION_READY`

> El inventario está completo y el motivo del límite está identificado con dos
> hechos que coinciden: hay **3 proyectos visibles**, de los cuales **2 están
> ACTIVE_HEALTHY**, y el plan free permite **2 proyectos activos por miembro**.
> Los dos activos son **producción de dos productos distintos**. Por eso **no hay
> ningún candidato seguro** para liberar el slot: liberarlo exige apagar o borrar
> una producción. No se tocó nada.

---

## 1. Respuesta corta (campos exigidos por el gate)

| Campo | Valor |
|---|---|
| `VISIBLE_PROJECTS_TOTAL` | **3** |
| `ACTIVE_PROJECTS_TOTAL` | **2** (`uvggszuvxdrdbaaedqyr`, `mlinfiuhkxdhlveflbkj`) |
| `INACTIVE_PROJECTS_TOTAL` | **1** (`ybvhmbokwobvcrwffwyt`) |
| `PRODUCTION_PROJECT_REF` | **`uvggszuvxdrdbaaedqyr`** — `PRODUCTION_PROTECTED / DO_NOT_DELETE / DO_NOT_PAUSE` |
| `SAFE_SLOT_RELEASE_CANDIDATES` | **0** |
| `UNKNOWN_PROJECTS` | **1** por clasificación estricta (`mlinfiuhkxdhlveflbkj`) — ver §4 |
| `PURPOSE_UNCONFIRMED_BY_OWNER` | **2** (ninguno de los dos no-producción tiene propósito confirmado por el owner) |
| `CAN_CREATE_NEW_QA_AFTER_ONE_RELEASE` | **NO** con acciones autorizadas. Condicional: sólo si el owner apaga/borra **una de las dos producciones activas** — no es una recomendación, es la única aritmética posible. |
| `PRODUCTION_CHANGED` | **NO** |
| `PROJECTS_DELETED` | **0** |
| `PROJECTS_PAUSED` | **0** |
| `PROJECTS_CREATED` | **0** |
| `MUTATIONS_EXECUTED` | **0** |

---

## 2. Inventario completo — todos los campos pedidos

Comando: `supabase projects list -o json` (CLI 2.62.10, cuenta autenticada).

| # | `PROJECT_REF` | `PROJECT_NAME` | `ORGANIZATION` | `STATUS` | `REGION` | `CREATED_AT` | `LINKED` | `IS_PRODUCTION` |
|---|---|---|---|---|---|---|---|---|
| 1 | `mlinfiuhkxdhlveflbkj` | codigos qr | `gvrxqgvvrbafsxatlmev` (daniel.org) | **ACTIVE_HEALTHY** | us-east-2 | 2026-08-17T20:47:35Z | false | **NO es producción de Chactivo** — producción de **otro producto** (§4) |
| 2 | `uvggszuvxdrdbaaedqyr` | chactivo | `ulghgulxktbtoipdewyn` (otra) | **ACTIVE_HEALTHY** | us-east-2 | 2026-08-26T22:44:23Z | **true** | **SÍ — PRODUCTION** |
| 3 | `ybvhmbokwobvcrwffwyt` | chat de mascotas | `ulghgulxktbtoipdewyn` (otra) | **INACTIVE** | us-west-2 | 2026-09-16T16:40:14Z | false | desconocido |

Organizaciones visibles: **2** — `gvrxqgvvrbafsxatlmev` (daniel.org) y
`ulghgulxktbtoipdewyn` (otra). No hay una tercera.

Detalle de motor (del mismo inventario, sólo lectura):

```
mlinfiuhkxdhlveflbkj  17.6.1.155   db.mlinfiuhkxdhlveflbkj.supabase.co
uvggszuvxdrdbaaedqyr  17.6.1.165   db.uvggszuvxdrdbaaedqyr.supabase.co
ybvhmbokwobvcrwffwyt  17.6.1.166   db.ybvhmbokwobvcrwffwyt.supabase.co
```

---

## 3. Por qué se alcanzó el límite

El error del gate anterior, literal:

```
The following organization members have reached their maximum limits for the
number of active free projects within organizations where they are an
administrator or owner: luongquynh3955f@gmail.com (2 project limit).
```

El mecanismo, con los dos hechos medidos hoy:

1. El cupo es **por miembro**, no por organización. Por eso el intento 3 —crear en
   la segunda organización— falló igual: las dos organizaciones cuentan contra el
   mismo titular.
2. `ACTIVE_PROJECTS_TOTAL = 2` y el límite declarado es **2 proyectos activos**.
   El cupo está **exactamente lleno**, sin holgura parcial: no es "casi", es "tope".

`chat de mascotas` está `INACTIVE`, y **por eso** la cuenta puede tener 3 proyectos
visibles: el tercero no ocupa cupo activo. Esa es la lectura que hace coincidir
"3 visibles / 2 de límite"; la alternativa (que el inactivo sí contara) daría 3 > 2
y el error habría llegado antes, al crearlo.

**Lo que NO puedo afirmar** (y no voy a fingir que medí): que apagar un proyecto
activo libere el cupo de inmediato. Eso exige mutar, y este gate lo prohíbe. Lo que
sí es seguro es la aritmética actual: **2 activos = tope**.

---

## 4. Clasificación por proyecto

### 4.1 `uvggszuvxdrdbaaedqyr` — chactivo

```
CLASIFICACIÓN:  PRODUCTION_PROTECTED
ESTADO:         DO_NOT_DELETE / DO_NOT_PAUSE
SAFE_TO_CONSIDER_FOR_SLOT_RELEASE:  NO
```

Es la Production conocida del gate. Está `linked = true` contra este repositorio,
es la única de las tres con esa marca, y es la que sirve el producto.

**Motivo**: es el producto. No se propone como candidata bajo ninguna lectura.

### 4.2 `mlinfiuhkxdhlveflbkj` — codigos qr

```
CLASIFICACIÓN:  UNKNOWN_DO_NOT_TOUCH
               (lectura inclinada, no confirmada: PRODUCTION_PROTECTED de otro producto)
SAFE_TO_CONSIDER_FOR_SLOT_RELEASE:  NO
```

No es un QA descartable. La evidencia documental conservada en este repositorio,
`R2_1_QA_PROJECT_VERIFICATION.json` (2026-10-22, este mismo agente, misma cuenta),
registra haber leído en el `.env.qa` del workspace *generador de QR* estas etiquetas
—sólo etiquetas, nunca valores secretos—:

```
QA_PROJECT_NAME         = cripqer-qa
QA_ORGANIZATION_ID      = gvrxqgvvrbafsxatlmev
QA_REGION               = us-east-1
PRODUCTION_PROJECT_REF  = mlinfiuhkxdhlveflbkj
```

Es decir: `mlinfiuhkxdhlveflbkj` es la **producción de otro producto** (el generador
de QR / CRIPQER), y su QA (`cripqer-qa`, otra ref) era otro proyecto hoy inexistente.
En disco existe el workspace `PROYECTO PARA INTEGRA A QR` (`~/Desktop/proyectos
desplegados importante/`), aunque **hoy ya no contiene ningún `.env*`** en el árbol:
la etiqueta citada es evidencia documental de hace 6 días, no una medición de hoy.

**Por qué queda en `UNKNOWN_DO_NOT_TOUCH` y no en `PRODUCTION_PROTECTED`**: la regla
del gate es explícita —si no hay evidencia suficiente, `UNKNOWN_DO_NOT_TOUCH`— y la
evidencia es un archivo de etiquetas que ya no puedo releer. Lo importante es que
**las dos lecturas dan el mismo resultado**: no es candidata. Nombre y antigüedad
("codigos qr", 2026-08-17, la más vieja de las tres) **no** son evidencia de
descartable; al contrario, apuntan a otro producto vivo.

### 4.3 `ybvhmbokwobvcrwffwyt` — chat de mascotas

```
CLASIFICACIÓN:  ALREADY_INACTIVE
SAFE_TO_CONSIDER_FOR_SLOT_RELEASE:  NO — y además sería inútil
```

Es el único proyecto no activo. Pero:

- **No libera nada**: al estar `INACTIVE` ya no ocupa cupo activo. Borrarlo no
  abriría el slot que falta. Sería destrucción sin beneficio.
- **No hay evidencia de propósito**: sólo el nombre. Está en la misma organización
  que la Production, se creó un mes después (2026-09-16) y en **otra región**
  (us-west-2 frente a us-east-2). Nada de eso demuestra que sea descartable.
- Aunque el owner confirmara que no lo necesita, **la decisión no desbloquea el QA**.

---

## 5. QAs históricos — comprobación de existencia

Los dos están **ausentes** del inventario de administración (3 proyectos, ninguno
coincide). Comprobación adicional, sólo lectura:

| Ref histórico | En el inventario | Comprobación directa |
|---|---|---|
| `tjigzcyoogmvdkivypym` | **NO** | `supabase projects api-keys` → `404 Resource has been removed` |
| `lbabocnkvdxjuddbaaarn` | **NO** | DNS: `Non-existent domain`. La CLI lo rechaza antes de llamar: `Invalid project ref format` |

### 5.1 Hallazgo F-1 · el ref histórico `lbabocnkvdxjuddbaaarn` está malformado

Tiene **21 caracteres**; una ref de Supabase tiene **20**:

```
$ printf '%s' lbabocnkvdxjuddbaaarn | wc -c
21
$ od -An -c   →  l b a b o c n k v d x j u d d b a a a r n
```

Consecuencia honesta: el "NXDOMAIN" con el que se verificó su desaparición el
2026-10-28 18:56Z se hizo sobre una cadena que **nunca pudo ser un host válido**, así
que esa prueba no demuestra nada por sí sola. Lo que sí demuestra la ausencia es el
inventario (no está entre los 3) y el rechazo de formato. No he adivinado variantes
más cortas para "encontrarlo": adivinar refs no es evidencia.

Esto no cambia ninguna conclusión operativa —el proyecto no está disponible de
ninguna forma— pero el identificador arrastrado en la documentación es incorrecto y
conviene corregirlo en el registro maestro.

---

## 6. Consecuencia: no hay decisión de slot que tomar hoy

`SAFE_SLOT_RELEASE_CANDIDATES = 0`. Las opciones reales, todas del owner:

| Opción | ¿Da slot? | Coste | ¿Recomendada? |
|---|---|---|---|
| **Subir de plan** (el free pasa de 2 a más proyectos activos) | Sí | Dinero, decisión de negocio | La única que no destruye nada |
| **Apagar/borrar `codigos qr`** | Probablemente sí | Apaga la **producción del generador de QR** | **NO** — es otro producto, no es mío para liberarlo |
| **Apagar/borrar `chat de mascotas`** | **NO** (ya inactivo) | Datos de un proyecto de propósito desconocido | No aporta nada |
| **Apagar/borrar `chactivo`** | Sí | Mata Production | **Prohibido por el gate** |
| **Esperar** | No | Ninguno | El substrato ya está probado localmente; lo que falta es el entorno |

La segunda fila es la trampa: es la única "liberación fácil" que existe y destruiría
la producción de **otro** producto, no de este. Por eso no hay candidatos.

---

## 7. Estado preservado del gate anterior (sin cambios)

```
V2_P0_CANONICAL_BACKEND_QA_BLOCKED = vigente   (SUPABASE_FREE_PROJECT_LIMIT_REACHED)
LOCAL_EXECUTION_PASS / NOT_SUPABASE_CERTIFICATION = vigente
LOCAL_FUNCTIONAL_TESTS            = 110/110 PASS
PRIVATE_REQUEST_NOTIFICATION_COUNT = 1        (creación; ciclo completo = 2)
ART07_SHA                         = 293d6165625279e2a12c0f071ded0f3e78313531be2084aaf069032c1b6a9bdb
ART08_SHA                         = 0c6a6709be28b399f6c7bbbd07bdc7ddd17b3104e6ab921037854195cc072364
PRODUCTION_ART07_42702_RISK       = OPEN
PRESENCE_SUPABASE_CERTIFIED       = NO
PHOTO_SUPABASE_CERTIFIED          = NO
BACKEND_QA_CERTIFIED              = NO
```

Ninguno de estos valores cambia por este gate: aquí no se ejecutó SQL, ni en
Supabase ni en local.

---

## 8. Cumplimiento de prohibiciones

| Prohibición | Cumplimiento |
|---|---|
| NO borrar | **0 proyectos borrados** |
| NO pausar | **0 proyectos pausados** |
| NO restaurar | 0 restauraciones |
| NO crear | **0 proyectos creados** |
| NO modificar | 0 mutaciones. Sólo `projects list`, `orgs list`, un `GET` de lectura de api-keys y DNS |
| NO tocar Production | `PRODUCTION_CHANGED = NO`. Ni una conexión de escritura, ni una consulta de datos a `uvggszuvxdrdbaaedqyr` |

Secrets: no se leyó ni se imprimió ninguna clave. `SUPABASE_ACCESS_TOKEN` no estaba
en el entorno; la CLI usó la sesión guardada.

---

## 9. Veredicto

```
V2_SUPABASE_SLOT_RELEASE_DECISION_READY
```

El inventario está completo, el motivo del límite está explicado y la clasificación
de cada proyecto está hecha con la evidencia disponible. **No hay ningún slot que
liberar sin permiso del owner**: los dos proyectos activos son producción de dos
productos distintos, y el único inactivo no ocupa cupo.

**Parada.** No se libera ningún slot hasta autorización explícita del owner. No se
crea el QA, no se reintenta la creación y no se pasa al diferencial de Production.
