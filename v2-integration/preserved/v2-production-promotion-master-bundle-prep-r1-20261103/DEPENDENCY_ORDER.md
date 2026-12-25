# DEPENDENCY ORDER — V2 PRODUCTION PROMOTION

```text
GATE    = V2_PRODUCTION_PROMOTION_MASTER_BUNDLE_PREP_R1
SOURCE  = dependencias declaradas por cada artefacto
MODE    = LOCAL / READ_ONLY
```

El orden de este documento es el **DAG real** derivado de las dependencias
declaradas por los candidatos y del estado medido en
`V2_MVP_PRINCIPAL_PRODUCTION_PREFLIGHT_R1`. No reproduce el orden de ejemplo
del gate anterior cuando ese orden era circular o colocaba un artefacto antes
de su prerrequisito.

## 1. Correcciones respecto de órdenes previos

| Corrección | Orden previo | Orden real | Motivo |
|---|---|---|---|
| AUTH-03 (trigger de perfil) | C4, antes de ART05 | **P03G, después de AUTH-02 (ART05)** | El candidato del trigger declara dependencia de `profiles.email` y de ART05 |
| PHOTO-01 (P1A) | `PHOTO_CORE` en fase D | **P02A, antes de ART05** | ART05 crea FKs/columnas que asumen `profile_photo_versions` y `photo_get_rules()` de P1A |
| `V2_P0_ART03_PHOTO_RULES_R1.sql` | Fase D | **SUPERSEDED, no se ejecuta** | P1A crea `platform_settings`, siembra `photo_rules` y publica las funciones en una sola transacción |
| `PHOTO_CORE_PRODUCTION_CANDIDATE.sql` | Fase D | **SUPERSEDED** | P1 es el paquete canónico vigente |
| `WORKER_PRODUCTION_PATCH.diff` | Fase D | **SUPERSEDED** | Diferencia sólo de espacios finales; P1D es la ruta canónica |
| RLS/grants | Fase E “pendiente” | **P05, GAP nombrado** | No existe candidato; no se puede ordenar lo que no existe |
| Realtime/publication | — | **P06, GAP nombrado** | Ledger: `NOT_CERTIFIED`; no hay SQL certificado |

## 2. DAG

```text
P00  CAPTURA DE CATÁLOGO (read-only)
 │
 ├─► P01A  PPS-01  privilegios de columna profiles
 │    ├─► P01B  PRIN-07/08/09  M03 profiles.email
 │    └─► P01C  PRIN-10/11/12  M04 profiles.access_restricted
 │
 ├─► P01D  PRIN-01/02/03  M01 rooms.is_public
 └─► P01E  PRIN-04/05/06  M02 messages compat
 │
 ├─► P02A  PHOTO-01  P1A schema + buckets + policies + RPC
 │    ├─► P02B  PHOTO-21  P1B Storage checks
 │    ├─► P02C  PHOTO-02/24  P1C verifier + block plan
 │    │
 │    └─► P02D  PHOTO-05 + PHOTO-04  parches de código del worker
 │         └─► P02E  PHOTO-06..13,22,23  instalación (host pendiente)
 │              └─► P02F  PHOTO-14..18  arranque / health / backlog
 │                   └─► P02G  PHOTO-19/20  E2E smoke
 │
 └─► P03A  AUTH-01  ART01 product_rules + app_get_rules
      ├─► P03B  PPS-06  ART02 blocks / reports / safety RPC
      ├─► P03C  PPS-07  ART04 presence_leases + RPC
      └─► P03D  AUTH-02  ART05 onboarding / is_eligible
           │     (requiere P02A, P01C, P03A)
           ├─► P03E  PPS-08  ART06 profile_privacy + person_card
           │     (requiere P03B, P03C, P03D)
           ├─► P03F  PPS-04  safety_report target-aware
           │     (requiere P03A, P03B, P03D, P01D, P01C)
           └─► P03G  AUTH-03  trigger de alta de perfil
                 (requiere P01B, P03D)

P04  RLS / GRANTS ................................ NAMED_GAP (sin artefacto)
P05  REALTIME / PUBLICATION ...................... NAMED_GAP (sin artefacto)
P06  VENTANA DE VERIFICACIÓN COMPLETA ........... PRE-02, PRE-03, PRE-04
P07  CIERRE / AUTORIZACIÓN ...................... PRODUCTION_AUTHORIZATION_PENDING
```

## 3. Fases

### P00 — Captura de catálogo (read-only)

- **Artefactos:** PRE-01; interpretación PRE-05, PRE-06, PRE-07.
- **Dependencias:** autorización de ventana del Owner.
- **Salida:** catálogo real de Production (tablas, columnas, grants, policies,
  funciones, triggers, buckets, publication).
- **Bloqueo:** `PRODUCTION_CATALOG_CAPTURE_PENDING`. Sin esta salida no se
  confirma que M01–M04 y P1A sean aditivos en Production.

### P01 — Estructura y columnas

Orden interno: `P01A → (P01B, P01C)`, `P01D`, `P01E` son independientes entre sí
pero todos dependen de P00.

| Paso | Unidad | Depende de | Notas |
|---|---|---|---|
| P01A | PPS-01 privilegios de `profiles` | P00 | Debe ir antes de M03/M04 para que los `GRANT` de columna no fallen |
| P01B | M03 `profiles.email` | P01A | `text` nullable, sin default, aditivo |
| P01C | M04 `profiles.access_restricted` | P01A | `boolean not null default false` |
| P01D | M01 `rooms.is_public` | P00 | `boolean not null default false`; sólo `principal` pasa a `true` |
| P01E | M02 `messages` compat | P00 | `legacy_source text`, `historical_author jsonb`, trigger `KEEP_AND_POPULATE`; **no** toca `client_id`/`edited_at` |

### P02 — Photo P1 (schema, Storage, worker)

| Paso | Unidad | Depende de | Notas |
|---|---|---|---|
| P02A | PHOTO-01 P1A | P00 | Una transacción: 4 tablas, 2 buckets privados, policy INSERT, 9 RPC, 3 triggers, seed `photo_rules` |
| P02B | PHOTO-21 P1B | P02A | SB1–SB7 read-only; fallo ⇒ rollback P1A |
| P02C | PHOTO-02 P1C + PHOTO-24 | P02A | 29/29 local; invalidation de block no certificada |
| P02D | PHOTO-05 y PHOTO-04 | release tree | Dos parches disjuntos; `apply-patch --check` obligatorio |
| P02E | PHOTO-06…13, 22, 23 | P02D + host | `PHOTO_WORKER_HOST_NOT_ASSIGNED` |
| P02F | PHOTO-14…18 | P02E | `ready`/`health`/`backlog` antes de declarar vivo |
| P02G | PHOTO-19/20 | P02F | E2E smoke; no sustituye P1C |

Regla de Storage: **no crear buckets a mano**. P1A los crea; P1B los verifica.
El bucket `user-media` no se toca.

### P03 — Reglas, safety, onboarding, privacidad

| Paso | Unidad | Depende de | Notas |
|---|---|---|---|
| P03A | AUTH-01 ART01 | P00 | `product_rules` + `app_get_rules()` |
| P03B | PPS-06 ART02 | P03A | `blocks`, columnas target de `reports`, RPC de safety |
| P03C | PPS-07 ART04 | P00 | `presence_leases`; no reutiliza `room_presence` |
| P03D | AUTH-02 ART05 | P02A, P01C, P03A | Onboarding, `is_eligible`; **no** antes de P1A |
| P03E | PPS-08 ART06 | P03B, P03C, P03D | `profile_privacy`, `person_card`, `safety_list_blocked` |
| P03F | PPS-04 safety target | P03A, P03B, P03D, P01D, P01C | Sin este paso el reporte no distingue target |
| P03G | AUTH-03 trigger de alta | P01B, P03D | Última unidad SQL del bloque; evidencia QA del trigger ausente |

### P04 — RLS / grants

```text
STATUS = NAMED_GAP
ARTIFACT = NONE
OWNER = pendiente de catálogo + decisión
```

Las policies/grants de `rooms`, `messages`, `profiles` y onboarding no existen
como candidato. Se aplican **después** de P01–P03 y **antes** de P05. Sin este
paso no hay exposición segura a clientes.

### P05 — Realtime / publication

```text
STATUS = NAMED_GAP
ARTIFACT = NONE
```

No se publica ninguna tabla hasta que P04 esté resuelto y verificado. El ledger
marca Realtime `NOT_CERTIFIED`.

### P06 — Ventana de verificación completa

- **Artefactos:** PRE-02 (master verifier P0), PRE-03 (verifier P0), PRE-04
  (verifier Principal), más los verifiers por unidad ya ejecutados en sus pasos.
- **Dependencias:** P01–P03 aplicados y verificados; P04/P05 resueltos o
  explícitamente aceptados como no expuestos.
- **Salida:** certificación de promoción o STOP.

### P07 — Cierre

- Requiere `PRODUCTION_AUTHORIZATION_PENDING` resuelto por el Owner.
- No se ejecuta en este gate.

## 4. Reglas de secuenciación

1. Ningún paso arranca si su precheck falla.
2. Cada paso tiene su propio límite de rollback; no se encadena rollback entre
   pasos sin verifier intermedio.
3. P1A es atómica: schema + buckets + policies + RPC o nada.
4. El worker no arranca antes de P02D y P02E; no se declara listo sin P02F.
5. M02 no recrea `client_id` ni `edited_at`; Production ya las tiene.
6. `is_historical` no se añade a `messages` en ningún paso.
7. Los `SUPERSEDED` no se ejecutan ni como fallback.

## 5. Camino crítico

```text
P00 → P02A → P02D → P02E → P02F → P02G
P00 → P01A → P01C → P03D → P03G
P00 → P03A → P03D → P03F
P03B + P03C + P03D → P03E
```

El camino más largo es el de Photo (P02) y el de onboarding (P03D/P03G). La
ventana P06 no puede abrirse hasta que ambos terminen.
