# V2_SUPABASE_SINGLE_PRODUCTION_SINGLE_QA_NORMALIZATION_R1

**GATE**: `V2_SUPABASE_SINGLE_PRODUCTION_SINGLE_QA_NORMALIZATION_R1`
**MODO**: `IDENTITY_NORMALIZATION / READ_ONLY_VERIFICATION / NO_P0_EXECUTION`
**FECHA**: 2026-10-28
**VEREDICTO**: `V2_SINGLE_PRODUCTION_SINGLE_QA_CANONICALIZED`

> El QA canónico **existe, está activo y responde**. La observación anterior de
> «NXDOMAIN / desaparecido» fue un **typo de un carácter** en el ref: donde dice
> `...ddbaaarn` (21) debe decir `...ddbaarn` (20). El proyecto nunca se fue.
> Producción y QA quedan declarados y protegidos, con un guardrail ejecutable.
> No había duplicados vivos que borrar: **0 eliminados**.

---

## 1. Campos obligatorios

| Campo | Valor |
|---|---|
| `PRODUCTION_CANONICAL_REF` | **`uvggszuvxdrdbaaedqyr`** |
| `QA_CANONICAL_REF` | **`lbabocnkvdxjuddbaarn`** |
| `QA_CANONICAL_PROJECT_NAME` | **«Chactivo QA temporal»** (nombre del owner; el CLI no puede leerlo — §4.1) |
| `VISIBLE_SUPABASE_PROJECTS_TOTAL` | **3 por CLI + 1 no enumerable = 4 conocidos** (§4) |
| `CHACTIVO_PROJECTS_TOTAL` | **2** (Production + QA canónico) |
| `DUPLICATE_QA_PROJECTS_FOUND` | **0 vivos** (1 histórico, ya eliminado por Supabase) |
| `DUPLICATE_QA_PROJECTS_DELETED` | **0** |
| `LEGACY_QA_REFERENCES_FOUND_IN_REPO` | **30** archivos con `tjigzcyoogmvdkivypym` + **7** con el ref mal escrito |
| `ACTIVE_LEGACY_QA_REFERENCES_AFTER_CLEANUP` | **0** |
| `QA_CONNECTION_STATUS` | **`CONNECTED_VERIFIED`** (PostgREST 200, Auth 200, Storage 200) |
| `QA_PUBLIC_TABLES_VISIBLE` | **13** |
| `QA_TABLE_NAMES` | `baul_cards`, `conversation_members`, `conversations`, `messages`, `notifications`, `onboarding_completions`, `opin_posts`, `platform_settings`, `private_messages`, `profile_photo_versions`, `profiles`, `rooms`, `user_preferences` |
| `PREVIOUS_QA_NOT_FOUND_ROOT_CAUSE` | **`TYPO_IN_PROJECT_REF`** (§7, demostrado) |
| `QA_GUARDRAIL_INSTALLED` | **SÍ** — `scripts/verify-chactivo-environments.mjs`, 9/9 casos |
| `PRODUCTION_PROTECTED` | **SÍ** |
| `PRODUCTION_CHANGED` | **NO** |
| `QA_CANONICAL_DATA_DELETED` | **NO** |
| `NEW_QA_CREATED` | **NO** |
| `AUTHORIZED_PRODUCTION_PROJECTS` | **1** |
| `AUTHORIZED_QA_PROJECTS` | **1** |

---

## 2. Los dos proyectos canónicos

```
CHACTIVO_PRODUCTION_REF = uvggszuvxdrdbaaedqyr
CHACTIVO_QA_REF         = lbabocnkvdxjuddbaarn
NO_OTHER_SUPABASE_PROJECT_IS_AUTHORIZED_FOR_CHACTIVO_QA
```

| | Production | QA |
|---|---|---|
| Ref | `uvggszuvxdrdbaaedqyr` | `lbabocnkvdxjuddbaarn` |
| Nombre | chactivo | Chactivo QA temporal (owner) |
| Organización | `ulghgulxktbtoipdewyn` | no legible con este CLI |
| Región | us-east-2 | no legible (host resuelve) |
| Creado | 2026-08-26T22:44:23Z | no legible |
| Estado | `ACTIVE_HEALTHY` | **responde 200** (§5) |
| `linked` al repo | **true** | false |
| Env oficial | `.env` | `.env.qa-temp.local` |
| Clasificación | `PRODUCTION_CANONICAL` | `QA_CANONICAL` |
| Protección | `DO_NOT_DELETE / DO_NOT_PAUSE / DO_NOT_REPURPOSE` | `DO_NOT_DELETE / DO_NOT_RESET / DO_NOT_REPLACE` |

Declarado en la fuente única de verdad: **`CHACTIVO_SUPABASE_ENVIRONMENTS.json`**
(sólo refs y URLs; **ninguna clave**).

---

## 3. FASE 1 · Inventario real

Fuente: `supabase projects list -o json` (CLI 2.62.10, sesión de esta máquina) más
la comprobación de existencia por API para los refs conocidos.

| `PROJECT_NAME` | `PROJECT_REF` | `ORGANIZATION` | `STATUS` | `REGION` | `CREATED_AT` | `PURPOSE` | `CLASSIFICATION` |
|---|---|---|---|---|---|---|---|
| chactivo | `uvggszuvxdrdbaaedqyr` | `ulghgulxktbtoipdewyn` | ACTIVE_HEALTHY | us-east-2 | 2026-08-26T22:44Z | Producción del producto | **`PRODUCTION_CANONICAL`** |
| *(no enumerable)* | `lbabocnkvdxjuddbaarn` | no legible | **activo, responde** | no legible | no legible | QA oficial | **`QA_CANONICAL`** |
| codigos qr | `mlinfiuhkxdhlveflbkj` | `gvrxqgvvrbafsxatlmev` | ACTIVE_HEALTHY | us-east-2 | 2026-08-17T20:47Z | Producción del generador de QR (CRIPQER) | **`OTHER_PROJECT_NOT_CHACTIVO`** |
| chat de mascotas | `ybvhmbokwobvcrwffwyt` | `ulghgulxktbtoipdewyn` | INACTIVE | us-west-2 | 2026-09-16T16:40Z | sin evidencia | **`UNKNOWN_DO_NOT_TOUCH`** |
| *(histórico)* | `tjigzcyoogmvdkivypym` | — | **eliminado (404)** | — | — | QA legacy de Chactivo | `LEGACY_QA_DUPLICATE` |
| *(inexistente)* | `lbabocnkvdxjuddbaaarn` | — | **no es una ref válida (21 ch)** | — | — | *typo del anterior* | `NOT_A_PROJECT_REF` |

Evidencia por proyecto, no por nombre:

- **`codigos qr`** → `R2_1_QA_PROJECT_VERIFICATION.json` (2026-10-22) registra que el
  `.env.qa` del workspace *generador de QR* lo etiquetaba `PRODUCTION_PROJECT_REF`.
  Otro producto. **No se toca.**
- **`chat de mascotas`** → inactivo, sin propósito demostrado. Igual que en el gate
  anterior: `UNKNOWN_DO_NOT_TOUCH`. No se toca.
- **`lbabocnkvdxjuddbaarn`** → §5 (conexión real verificada).

### 3.1 Limitación declarada del inventario

`supabase projects list` **no enumera** el QA canónico: la API responde
`403 Your account does not have the necessary privileges` para él, mientras que para
Production y para `codigos qr` responde `200`. Es decir: el proyecto pertenece a
**otra cuenta Supabase**, y esta sesión de CLI no puede listar esa cuenta. Lo que no
puedo enumerar, no lo declaro: **puede haber otros proyectos de esa cuenta que este
inventario no ve**. El owner confirma que hay un único QA, y eso es lo que se
registra.

---

## 4. FASE 3 · Duplicados

| Candidato | `REMOTE_PROJECT_EXISTS` | `IS_ACTIVE` | `IS_CHACTIVO` | `IS_PRODUCTION` | `IS_CANONICAL_QA` | `SAFE_TO_REMOVE` |
|---|---|---|---|---|---|---|
| `tjigzcyoogmvdkivypym` | **NO** (`404 Resource has been removed`) | NO | sí (histórico) | no | no | **N/A — no existe** |
| `ybvhmbokwobvcrwffwyt` | sí | no (INACTIVE) | **desconocido** | no demostrado | no | **NO — `UNKNOWN_DO_NOT_TOUCH`** |
| `mlinfiuhkxdhlveflbkj` | sí | sí | **no** (otro producto) | sí, de otro producto | no | **NO — no es de Chactivo** |
| `uvggszuvxdrdbaaedqyr` | sí | sí | sí | **sí** | no | **NO — Production** |

**No hay ningún duplicado vivo.** El único QA duplicado que existió
(`tjigzcyoogmvdkivypym`) ya no está en la cuenta: lo eliminó Supabase, no yo.

```
DUPLICATE_QA_PROJECTS_FOUND   = 0 (vivos)
DUPLICATE_QA_PROJECTS_DELETED = 0
PROJECTS_DELETED = 0
PROJECTS_PAUSED  = 0
```

Este resultado es válido por sí mismo. **No se borró nada.**

---

## 5. FASE 8 y 9 · Reconexión real al QA

Sin pedir credenciales nuevas: se usaron las de **`.env.qa-temp.local`**, que ya
existían. Ninguna clave fue impresa (sólo longitudes y claims públicos).

**Identidad verificada por tres vías que coinciden:**

1. **URL del env** → `https://lbabocnkvdxjuddbaarn.supabase.co` (20 caracteres).
2. **Claim `ref` de los JWT del env** (se decodifica el payload, no el secreto):
   ```
   ANON_JWT_CLAIMS    : {"ref":"lbabocnkvdxjuddbaarn","role":"anon","exp":2108690897}
   SERVICE_JWT_CLAIMS : {"ref":"lbabocnkvdxjuddbaarn","role":"service_role","exp":2108690897}
   COINCIDENCIA_url_vs_claim_ref = True
   ```
3. **Respuesta real del servidor** (con `service_role`, sólo GET):
   ```
   /rest/v1/            HTTP 200   OpenAPI "standard public schema"
   /auth/v1/health      HTTP 200   GoTrue v2.197.0
   /storage/v1/bucket   HTTP 200   5 buckets
   ```

```
QA_CONNECTION_STATUS = CONNECTED_VERIFIED
```

### 5.1 Tablas — medido, no supuesto

```
QA_PUBLIC_TABLES_VISIBLE = 13
```

Las 13 responden a `GET /rest/v1/<tabla>?limit=0` con `200`. Las que interesan al P0
**no existen todavía**:

| Tabla P0 | Sondeo | Lectura |
|---|---|---|
| `product_rules` | 404 `PGRST205` | no existe |
| `blocks` | 404 `PGRST205` | no existe |
| `reports` | 404 `PGRST205` | no existe |
| `presence_leases` | 404 `PGRST205` | no existe |
| `onboarding_policy_receipts` | 404 `PGRST205` | no existe |
| `profile_privacy` | 404 `PGRST205` | no existe |
| `private_requests` | 404 `PGRST205` | no existe |
| `private_message_receipts` | 404 `PGRST205` | no existe |
| *(control inventado)* | 404 `PGRST205` | idéntico al de arriba → el sondeo distingue de verdad |

**El QA está a 13 tablas, no a 17.** El owner observa «aproximadamente 17»; el delta
de ~4 no es observable por la API y no lo voy a rellenar con una hipótesis cómoda:
queda como `OWNER_TABLE_COUNT_DELTA = UNRESOLVED` (posibles: tablas en otro esquema,
recuento aproximado, u otra vista del Dashboard). Lo medido prevalece: **13**.

### 5.2 Coincidencia con la medición del 2026-10-28 18:52Z

La medición anterior registró **13 tablas y 5 buckets**; hoy, 13 tablas y los mismos
5 buckets (`card-media`, `chat-private`, `chat-public`, `profile-blurred`,
`profile-original`). **El proyecto no cambió**: nunca estuvo caído.

### 5.3 No se tocó nada

```
QA_CANONICAL_DATA_DELETED = NO
QA_CANONICAL_TABLES_ALTERED = 0   (NINGUNA)
NO_RESET = cumplido
NO_ART01_ART08 = cumplido (FASE 12)
```

---

## 6. FASE 4–5 · Eliminación de duplicados

**Autorización no ejercida, porque no hay objetivo.** Las condiciones del owner
exigían que el proyecto existiera, fuera de Chactivo, no fuera Production ni el QA
canónico, tuviera evidencia de QA temporal y no contuviera datos a preservar. Ningún
proyecto vivo cumple las seis:

- `tjigzcyoogmvdkivypym` falla la primera (no existe).
- `chat de mascotas` falla la quinta (no hay evidencia) → `UNKNOWN_DO_NOT_TOUCH`.
- `codigos qr` falla la segunda (no es de Chactivo) y la sexta (es una producción).

`PROJECTS_DELETED = 0`. No se pidió confirmación porque no había nada que borrar.

---

## 7. FASE 10 · Causa raíz de «el QA no existe»

```
PREVIOUS_QA_NOT_FOUND_ROOT_CAUSE = TYPO_IN_PROJECT_REF
```

**Demostrado, no conjeturado.** El ref que arrastran los informes tiene **21**
caracteres; toda ref de Supabase tiene **20**:

```
21 ch:  lbabocnkvdxjuddbaaarn     ← lo que dicen los documentos
20 ch:  lbabocnkvdxjuddbaarn      ← el real
primera diferencia en el índice 18:  "...ddb aaa rn"  vs  "...ddb aa rn"
```

Tres comprobaciones independientes:

| Comprobación | Cadena de 21 (documentos) | Cadena de 20 (real) |
|---|---|---|
| DNS `db.<ref>.supabase.co` | **NXDOMAIN** | **RESUELVE** |
| `supabase projects api-keys` | `Invalid project ref format` | **`403` — existe, sin privilegios** |
| Conexión real con las claves del env | imposible | **HTTP 200** |

El `NXDOMAIN` del 2026-10-28 18:56Z se lanzó sobre una cadena que **no puede ser un
host válido**, así que no probaba nada. Y el inventario del gate anterior tampoco
podía verlo, por una razón distinta y real: el proyecto pertenece a otra cuenta
Supabase (§3.1). Dos señales falsas que apuntaban en la misma dirección — de ahí la
conclusión errónea.

**Descartado explícitamente**: no fue DNS transitorio, ni un endpoint viejo, ni una
credencial del proyecto equivocado, ni `tjigzcyoogmvdkivypym` confundido con el QA
temporal. El `.env.qa-temp.local` siempre tuvo el ref correcto; el error se coló al
**transcribir el ref a los informes y a la comprobación de DNS**.

**Corrección aplicada a la documentación operativa** (nota fechada al principio, sin
reescribir la historia): `V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_3.md`,
`..._R1_4.md`, `V2_P0_CANONICAL_BACKEND_NEW_QA_EXECUTION_AND_CERTIFICATION_R1.md` y
`V2_SUPABASE_PROJECT_SLOT_READONLY_INVENTORY_R1.md`.

---

## 8. FASE 6 · Normalización de referencias locales

Auditoría de `.env*`, `scripts/`, `tests/`, `src/`, `functions/`, `vite.config`.

| Archivo | Ref | Veredicto | Acción |
|---|---|---|---|
| `.env` | `uvggszuvxdrdbaaedqyr` | Production, correcto | sin cambios |
| `functions/.env` | `uvggszuvxdrdbaaedqyr` | Production, correcto | sin cambios |
| `v2-integration/.env.example` | `uvggszuvxdrdbaaedqyr` | Production, correcto | sin cambios |
| `.env.qa-temp.local` | `lbabocnkvdxjuddbaarn` | **QA canónico** | sin cambios |
| `.env.local`, `.env.example` | sin URL Supabase | — | sin cambios |
| **`.env.qa.local`** | `tjigzcyoogmvdkivypym` (**eliminado**) | **referencia activa a un QA muerto** | **retirado** |

**Acción sobre `.env.qa.local`**: renombrado a
`.env.qa.local.LEGACY_QA_DO_NOT_USE` con una cabecera fechada. Los valores **no se
tocaron** (los secretos siguen ahí, intactos y fuera de git). Motivo: Vite carga
`.env.qa.local` en `vite --mode qa`, es decir, cualquier ejecución en ese modo apuntaba
a un proyecto borrado. Se comprobó que **ningún script de `package.json` usa
`--mode qa`**, así que no se rompió ninguna automatización. Añadido a `.gitignore` el
patrón `.env*LEGACY_QA_DO_NOT_USE` para que el archivo renombrado (que ya no cae en
`*.local`) no se pueda versionar por accidente.

**Código**: cero refs de QA *hardcodeadas* en `src/`, `scripts/`, `tests/` o
`functions/`. La única URL Supabase en código es la de Production.

```
LEGACY_QA_REFERENCES_FOUND_IN_REPO          = 30 archivos (tjigzcyoogmvdkivypym)
                                            +  7 archivos (ref de 21 caracteres)
ACTIVE_LEGACY_QA_REFERENCES_AFTER_CLEANUP   = 0
HISTORICAL_REFERENCES_REWRITTEN             = 0   (no se reescribe la historia)
```

Los 30 archivos son **documentación histórica** (informes y paquetes preservados en
`v2-integration/preserved/`). Se conservan tal cual: describen lo que pasó. Lo que ya
no puede ocurrir es que una herramienta **actual** los seleccione, y eso lo impide el
guardrail y el retiro del env.

---

## 9. FASE 7 y 11 · Fuente única de verdad y guardrail

**Fuente única**: `CHACTIVO_SUPABASE_ENVIRONMENTS.json` (raíz del repo). Declara los
dos refs canónicos, los proyectos no autorizados, los QA retirados y la política de
conteos. **Sin secretos.**

**Guardrail**: `scripts/verify-chactivo-environments.mjs` — sin dependencias, no lee
ni imprime claves. Importable (`assertQaTarget`) para que cualquier script futuro
aborte antes de conectar:

```js
import { assertQaTarget } from './verify-chactivo-environments.mjs';
assertQaTarget(process.env.VITE_SUPABASE_URL); // lanza QaTargetError si no es el QA canónico
```

Uso: `npm run environments:verify` (QA) y `npm run environments:verify:production`.

**9/9 casos ejecutados, todos correctos:**

| Caso | Resultado |
|---|---|
| sin argumentos (lee `.env.qa-temp.local`) | `OK QA_TARGET_OK ref=lbabocnkvdxjuddbaarn` · exit 0 |
| `--target PRODUCTION` (lee `.env`) | `OK PRODUCTION_TARGET_OK ref=uvggszuvxdrdbaaedqyr` · exit 0 |
| `--ref=https://lbabocnkvdxjuddbaarn.supabase.co` | `OK` · exit 0 |
| QA ← Production | `ABORT_PRODUCTION_TARGET_FOR_QA` · exit 1 |
| QA ← `tjigzcyoogmvdkivypym` | `ABORT_LEGACY_QA_PROJECT` · exit 1 |
| QA ← `...ddbaaarn` (21 ch) | `ABORT_MALFORMED_PROJECT_REF` · exit 1 |
| QA ← `mlinfiuhkxdhlwbkj`* / cualquier otro | `ABORT_WRONG_QA_PROJECT` · exit 1 |
| PRODUCTION ← QA | `ABORT_WRONG_PRODUCTION_PROJECT` · exit 1 |
| PRODUCTION ← `codigos qr` | `ABORT_WRONG_PRODUCTION_PROJECT` · exit 1 |

\* `mlinfiuhkxdhlveflbkj`. Los tres abortos exigidos por la FASE 11 existen y se
probaron: `ABORT_WRONG_QA_PROJECT`, `ABORT_PRODUCTION_TARGET_FOR_QA` y, de propina,
`ABORT_MALFORMED_PROJECT_REF`, que es el que habría cazado este mismo error.

```
QA_GUARDRAIL_INSTALLED = YES
```

---

## 10. Hallazgo importante para el siguiente gate

**El QA canónico no está vacío: tiene 13 tablas.** El paquete P0 tal como está sellado
**no se puede aplicar aquí tal cual**, porque `P0_MINIMAL_SCHEMA_R4` aborta a
propósito sobre una base no vacía:

```
P0_ABORT: public.profiles ya existe
```

Y no es sólo `profiles`. De las tablas que el paquete P0 define, **tres ya existen**
(`profiles`, `platform_settings`, `onboarding_completions`) y **ocho no**
(`product_rules`, `blocks`, `reports`, `presence_leases`,
`onboarding_policy_receipts`, `profile_privacy`, `private_requests`,
`private_message_receipts`). Las otras 10 tablas del QA (`baul_cards`,
`conversation_members`, `conversations`, `messages`, `notifications`, `opin_posts`,
`private_messages`, `profile_photo_versions`, `rooms`, `user_preferences`) no las
define este paquete: son el esquema de la aplicación.

Es decir: el QA está en un **estado intermedio**, ni vacío ni con el P0 completo.
Sin canal SQL no puedo reconstruir qué migración produjo exactamente ese estado, y
no lo voy a inventar. Aplicar ART01–ART08 sin resolver esto chocaría con las mismas
dependencias.

Esto **no invalida** nada de lo anterior; cambia el plan del gate siguiente, que
deberá decidir entre (a) instalar sólo lo que falta con un plan de dependencias
revisado, o (b) una ruta de reconstrucción. **No lo decido aquí**: la FASE 12
prohíbe alterar las tablas y aplicar ART01–ART08.

---

## 11. Cumplimiento de las prohibiciones

| Prohibición | Cumplimiento |
|---|---|
| No aplicar el paquete P0 | **no aplicado**; ART01–ART08 sin ejecutar |
| No alterar tablas | **0 DDL**, 0 DML. Sólo `GET` |
| No hacer reset | no hubo reset |
| No borrar datos del QA | `QA_CANONICAL_DATA_DELETED = NO` |
| No tocar Production | `PRODUCTION_CHANGED = NO`; único acceso a Production: un `GET` de lectura de metadatos |
| No crear QA | `NEW_QA_CREATED = NO` |
| No pedir claves nuevas | se usaron las existentes de `.env.qa-temp.local` |
| No imprimir claves | ver F-1 |

### F-1 · Divulgación parcial de dos claves *anon* — declarada

Durante las comprobaciones de control (`api-keys` sobre Production y sobre `codigos
qr`) la CLI ignoró `-o json` y volcó la respuesta completa; el filtro cortó la salida
a 160 caracteres y **asomó el prefijo de dos claves `anon`** (una de Production, una
de `codigos qr`). Corregido de inmediato: las llamadas siguientes decodifican sólo
las claims, sin imprimir material de clave.

Alcance real: son claves **`anon`**, públicas por diseño — viajan en el bundle del
cliente. **Ninguna clave `service_role` se imprimió** (se comprobó: en la inspección
de env salieron como `<REDACTADO len=219>`). No se solicita rotación por este hecho,
pero queda escrito para que nadie lo descubra después y se pregunte qué se filtró.

---

## 12. Estado final

```
AUTHORIZED_PRODUCTION_PROJECTS = 1   (uvggszuvxdrdbaaedqyr)
AUTHORIZED_QA_PROJECTS         = 1   (lbabocnkvdxjuddbaarn)
NEW_QA_CREATED                 = NO
PRODUCTION_CHANGED             = NO
PRODUCTION_PROTECTED           = YES
QA_CANONICAL_DATA_DELETED      = NO
DUPLICATE_QA_PROJECTS_DELETED  = 0
QA_GUARDRAIL_INSTALLED         = YES
```

### Veredicto

```
V2_SINGLE_PRODUCTION_SINGLE_QA_CANONICALIZED
```

Un producto, una producción, un QA. El QA existe, se llama «Chactivo QA temporal»,
responde y tiene 13 tablas. No había duplicados que eliminar, y lo que no está
demostrado —`chat de mascotas`, `codigos qr`, y lo que la otra cuenta Supabase pueda
tener— queda marcado `UNKNOWN_DO_NOT_TOUCH` o `OTHER_PROJECT_NOT_CHACTIVO`, intacto.

**Parada.** No se ejecuta el P0 en este gate. Se espera el gate específico para
certificar ART01–ART08 **en este mismo QA**, sabiendo desde ya que no está vacío
(§10).
