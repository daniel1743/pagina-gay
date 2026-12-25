# PREFLIGHT / VERIFIER / ROLLBACK MATRIX

```text
GATE = V2_PRODUCTION_PROMOTION_MASTER_BUNDLE_PREP_R1
CADA PASO ES INDEPENDIENTE Y TIENE SU PROPIO LÍMITE DE ROLLBACK
```

## 0. Precondiciones globales

| Condición | Obligatoria |
|---|---|
| Target confirmado `uvggszuvxdrdbaaedqyr` | Sí |
| Autorización escrita del Owner para la ventana | Sí |
| Credencial de mínimo privilegio, no `service_role`, salvo donde el paso lo exija | Sí |
| Catálogo P00 capturado y comparable con `CATALOG_EXPECTED_OUTPUT.md` | Sí |
| Snapshot/backup lógico disponible antes de P01 | Sí |
| Un paso en vuelo a la vez | Sí |
| `STOP` inmediato ante cualquier `FAIL`, drift o timeout | Sí |

Regla de aborto: si un precheck falla, el paso **no se ejecuta**. Si un
post-verifier falla, se aplica el rollback de ese paso y se detiene la
secuencia; no se continúa al siguiente paso para “compensar”.

## 1. P00 — Captura de catálogo

| Campo | Contenido |
|---|---|
| PRECHECK | Ventana autorizada; conexión read-only; target correcto |
| EXPECTED_CHANGE | **Ninguno** |
| POST_VERIFIER | Salida completa de PRE-01 comparada con PRE-05; tablas, columnas, grants, policies, funciones, triggers, buckets y publication registrados |
| ROLLBACK_BOUNDARY | No aplica |
| STOP_CONDITION | Cualquier escritura, error de permisos o diferencia no explicada |

## 2. P01 — Estructura y columnas

### P01A — PPS-01 privilegios de `profiles`

| Campo | Contenido |
|---|---|
| PRECHECK | Catálogo de grants actual; `profiles` existe; roles `anon`/`authenticated` identificados |
| EXPECTED_CHANGE | Ajuste de privilegios por columna según PPS-01; sin cambio de datos |
| POST_VERIFIER | PPS-02; grants esperados presentes, grants excesivos ausentes |
| ROLLBACK_BOUNDARY | PPS-03 revierte exactamente los grants tocados |
| STOP_CONDITION | Cualquier grant fuera del conjunto declarado, o error de `GRANT` |

### P01B — M03 `profiles.email`

| Campo | Contenido |
|---|---|
| PRECHECK | P01A aplicado; `profiles.email` ausente; tabla `profiles` existe |
| EXPECTED_CHANGE | Añade `email text` nullable, sin default, sin backfill |
| POST_VERIFIER | PRIN-08: columna existe, tipo `text`, nullable, sin default |
| ROLLBACK_BOUNDARY | PRIN-09 `DROP COLUMN`; sólo si no hay datos que dependan de ella |
| STOP_CONDITION | La columna ya existe con otro tipo/semántica, o hay triggers que la usen |

### P01C — M04 `profiles.access_restricted`

| Campo | Contenido |
|---|---|
| PRECHECK | P01A aplicado; columna ausente |
| EXPECTED_CHANGE | Añade `boolean not null default false` |
| POST_VERIFIER | PRIN-11: columna, tipo, default, not null |
| ROLLBACK_BOUNDARY | PRIN-12 `DROP COLUMN` |
| STOP_CONDITION | La columna existe con semántica distinta o hay código que ya la escriba |

### P01D — M01 `rooms.is_public`

| Campo | Contenido |
|---|---|
| PRECHECK | Catálogo: `rooms` existe, `is_public` ausente, 10 salas (1 `principal`, 9 legacy) |
| EXPECTED_CHANGE | Añade `boolean not null default false`; sólo la sala `principal` queda `true`; las 9 legacy quedan `false` |
| POST_VERIFIER | PRIN-02: columna, default, distribución exacta |
| ROLLBACK_BOUNDARY | PRIN-03 `DROP COLUMN` |
| STOP_CONDITION | Conteo de salas distinto, `is_public` ya existe, o más de una sala `principal` |

### P01E — M02 compatibilidad `messages`

| Campo | Contenido |
|---|---|
| PRECHECK | `messages` existe; `legacy_source` y `historical_author` ausentes; contrato vigente confirmado: `client_id` y `edited_at` presentes, `is_historical` ausente |
| EXPECTED_CHANGE | Añade `legacy_source text`, `historical_author jsonb`, trigger `KEEP_AND_POPULATE` de `username`; **no** crea `client_id`/`edited_at`; **no** añade `is_historical` |
| POST_VERIFIER | PRIN-05: columnas, trigger, `is_historical` sigue ausente |
| ROLLBACK_BOUNDARY | PRIN-06 |
| STOP_CONDITION | `client_id`/`edited_at` ausentes, `is_historical` presente, o trigger preexistente con otro nombre |

## 3. P02 — Photo P1 y worker

### P02A — PHOTO-01 P1A

| Campo | Contenido |
|---|---|
| PRECHECK | Buckets `profile-original`/`profile-blurred` ausentes; tablas Photo ausentes; marcador `user-media` presente y **no** se toca; catálogo P00 revisado |
| EXPECTED_CHANGE | 4 tablas (`platform_settings`, `profile_photo_versions`, `photo_reveal_requests`, `photo_reveal_events`), 2 buckets privados, 1 policy INSERT, 9 RPC, 3 triggers, seed `photo_rules` — todo en una transacción |
| POST_VERIFIER | PHOTO-02 (29/29) + PHOTO-21 (SB1–SB7) |
| ROLLBACK_BOUNDARY | PHOTO-03 revierte schema; los buckets deben quedar vacíos o se documenta su contenido antes |
| STOP_CONDITION | Falla la creación de cualquier bucket, tabla, policy o RPC; cualquier DDL parcial visible fuera de la transacción |

### P02B — PHOTO-21 P1B Storage

| Campo | Contenido |
|---|---|
| PRECHECK | P02A confirmado |
| EXPECTED_CHANGE | **Ninguno** (sólo lectura) |
| POST_VERIFIER | SB1–SB7: buckets privados, MIME y tamaño, policy de INSERT del owner |
| ROLLBACK_BOUNDARY | No aplica; si falla, se ejecuta PHOTO-03 |
| STOP_CONDITION | Cualquier SB en FAIL; bucket público o policy demasiado amplia |

### P02C — PHOTO-02 P1C + PHOTO-24

| Campo | Contenido |
|---|---|
| PRECHECK | P02A/P02B confirmados |
| EXPECTED_CHANGE | **Ninguno** |
| POST_VERIFIER | 29/29; plan de invalidación de block ejecutado o marcado `NOT_CERTIFIED` |
| ROLLBACK_BOUNDARY | No aplica |
| STOP_CONDITION | Cualquier FAIL; `BLOCK_INVALIDATION_CERTIFIED=NO` bloquea la declaración de Photo “completa”, no el schema |

### P02D — PHOTO-05 + PHOTO-04 parches de código

| Campo | Contenido |
|---|---|
| PRECHECK | Árbol en el release aprobado; `git status` limpio o cambios conocidos; `git apply --check` de ambos parches |
| EXPECTED_CHANGE | Sólo los archivos declarados por cada diff; sin cambios de semántica fuera del diff |
| POST_VERIFIER | `apply-patch --check` OK; build/typecheck 0 errores; tests 85/85; `worker.ts` sin cambios no declarados |
| ROLLBACK_BOUNDARY | Revertir cada parche por separado; no mezclar con P1A |
| STOP_CONDITION | Conflicto de aplicación, CRLF inesperado, test rojo o archivo extra tocado |

### P02E — Instalación del worker

| Campo | Contenido |
|---|---|
| PRECHECK | Host asignado (`PHOTO_WORKER_HOST_NOT_ASSIGNED` resuelto); P02D aplicado; variables de entorno presentes fuera del repo |
| EXPECTED_CHANGE | Unidad systemd, usuario, directorio y env instalados; sin secretos versionados |
| POST_VERIFIER | PHOTO-13 `env-verify.sh`; unidad habilitada; propietario y permisos correctos |
| ROLLBACK_BOUNDARY | Desinstalar unidad y directorio; no toca la base |
| STOP_CONDITION | Host no asignado, variable faltante, secreto en claro en el repo, o permisos incorrectos |

### P02F — Arranque y salud

| Campo | Contenido |
|---|---|
| PRECHECK | P02E OK; cola con al menos un trabajo de prueba o backlog conocido |
| EXPECTED_CHANGE | Worker activo consumiendo la cola |
| POST_VERIFIER | PHOTO-14 `ready-check`, PHOTO-15 `health-check`, PHOTO-16 `backlog-check` |
| ROLLBACK_BOUNDARY | PHOTO-17 `stop-worker.sh` |
| STOP_CONDITION | Worker no arranca, health falla o el backlog crece sin consumir |

### P02G — E2E smoke

| Campo | Contenido |
|---|---|
| PRECHECK | P02F OK; usuario de prueba autorizado |
| EXPECTED_CHANGE | Una foto recorre original → derivados → blurred; filas y eventos coherentes |
| POST_VERIFIER | PHOTO-19/20; PHOTO-02 de nuevo |
| ROLLBACK_BOUNDARY | Parar worker; borrar sólo los objetos del usuario de prueba; no revertir schema |
| STOP_CONDITION | Derivado faltante, MIME incorrecto, evento duplicado o error de storage |

## 4. P03 — Reglas, safety, onboarding, privacidad

### P03A — AUTH-01 ART01

| Campo | Contenido |
|---|---|
| PRECHECK | `product_rules` y `app_get_rules()` ausentes |
| EXPECTED_CHANGE | Tabla `product_rules` + función `app_get_rules()` |
| POST_VERIFIER | PRE-03/PRE-02 |
| ROLLBACK_BOUNDARY | `DROP FUNCTION`, `DROP TABLE` |
| STOP_CONDITION | Objeto preexistente con otra definición |

### P03B — PPS-06 ART02

| Campo | Contenido |
|---|---|
| PRECHECK | `blocks` ausente; columnas target de `reports` ausentes; P03A aplicado |
| EXPECTED_CHANGE | Tabla `blocks`, columnas target y RPC de safety |
| POST_VERIFIER | PPS-02 / PRE-03 |
| ROLLBACK_BOUNDARY | `DROP` de las funciones y tabla nuevas; revertir columnas |
| STOP_CONDITION | `blocks` ya existe o `reports` tiene columnas homónimas con otra semántica |

### P03C — PPS-07 ART04

| Campo | Contenido |
|---|---|
| PRECHECK | `presence_leases` ausente; `room_presence` **no** se toca |
| EXPECTED_CHANGE | Tabla `presence_leases` + 3 RPC |
| POST_VERIFIER | PRE-03 |
| ROLLBACK_BOUNDARY | `DROP` de RPC y tabla nuevas |
| STOP_CONDITION | Se intenta reutilizar o migrar `room_presence` |

### P03D — AUTH-02 ART05

| Campo | Contenido |
|---|---|
| PRECHECK | P02A aplicado; P01C aplicado; P03A aplicado; tablas de onboarding ausentes |
| EXPECTED_CHANGE | Tablas de onboarding, columnas de perfil, `is_eligible` y RPC de onboarding |
| POST_VERIFIER | PRE-03 / PRE-02 |
| ROLLBACK_BOUNDARY | `DROP` de RPC y tablas nuevas; revertir columnas |
| STOP_CONDITION | Falta P1A, M04 o ART01; o las tablas ya existen |

### P03E — PPS-08 ART06

| Campo | Contenido |
|---|---|
| PRECHECK | P03B, P03C y P03D aplicados y verificados |
| EXPECTED_CHANGE | `profile_privacy`, `person_card()`, `safety_list_blocked()` |
| POST_VERIFIER | PRE-03 / PRE-02 |
| ROLLBACK_BOUNDARY | `DROP` de funciones y tabla nuevas |
| STOP_CONDITION | Falta una dependencia o hay funciones homónimas |

### P03F — PPS-04 safety target

| Campo | Contenido |
|---|---|
| PRECHECK | P03A, P03B, P03D, P01D (M01), P01C (M04) aplicados |
| EXPECTED_CHANGE | `reports` gana target y la lógica de reporte distingue persona/sala/mensaje |
| POST_VERIFIER | PPS-02 |
| ROLLBACK_BOUNDARY | PPS-05 |
| STOP_CONDITION | Falta una dependencia o hay filas de `reports` incompatibles |

### P03G — AUTH-03 trigger de alta

| Campo | Contenido |
|---|---|
| PRECHECK | P01B (M03) y P03D (ART05) aplicados; trigger ausente; QA evidence del trigger revisada (hoy: **ausente**) |
| EXPECTED_CHANGE | Trigger de creación de perfil en alta de usuario |
| POST_VERIFIER | AUTH-04 |
| ROLLBACK_BOUNDARY | AUTH-05 |
| STOP_CONDITION | El trigger dispara en escrituras de servicio no previstas, o falta evidencia mínima de comportamiento |

## 5. P04–P05 — Gaps

| Paso | PRECHECK | EXPECTED_CHANGE | POST_VERIFIER | ROLLBACK_BOUNDARY | STOP_CONDITION |
|---|---|---|---|---|---|
| P04 RLS/grants | **No existe candidato** | Ninguno | N/A | N/A | `PRODUCTION_RLS_GRANTS_CANDIDATE_MISSING` — no ejecutar |
| P05 Realtime | **No existe candidato certificado** | Ninguno | N/A | N/A | `REALTIME_PUBLICATION_CANDIDATE_MISSING` — no ejecutar |

## 6. P06 — Ventana de verificación completa

| Campo | Contenido |
|---|---|
| PRECHECK | P01–P03 aplicados; P04/P05 resueltos o aceptados como no expuestos; todas las unidades con post-verifier PASS |
| EXPECTED_CHANGE | **Ninguno** |
| POST_VERIFIER | PRE-02, PRE-03, PRE-04, PHOTO-02, PPS-02, AUTH-04 y verifiers M01–M04 |
| ROLLBACK_BOUNDARY | No aplica; un FAIL abre rollback del paso afectado |
| STOP_CONDITION | Cualquier FAIL, drift de schema, o verifier que no pueda ejecutarse por permisos |

## 7. P07 — Cierre

| Campo | Contenido |
|---|---|
| PRECHECK | P06 PASS; `PRODUCTION_AUTHORIZATION_PENDING` resuelto por el Owner |
| EXPECTED_CHANGE | Cambio de estado en el ledger, no en la base |
| POST_VERIFIER | Revisión del ledger y de `STATUS.json` de cada paquete |
| ROLLBACK_BOUNDARY | No aplica |
| STOP_CONDITION | Falta autorización o queda cualquier gap abierto |

## 8. Resumen de límites

```text
PASOS_CON_ROLLBACK_PROPIO = P01A..P01E, P02A, P02D, P02E, P02F, P02G, P03A..P03G
PASOS_SIN_CAMBIO         = P00, P02B, P02C, P06
PASOS_BLOQUEADOS         = P04, P05
UNIDADES_SUPERSEDED      = SUP-01, SUP-02, SUP-03 (nunca se ejecutan)
```
