# PRODUCTION SEQUENCE

```
estado:   DISEÑO / NO EJECUTADO
target:   uvggszuvxdrdbaaedqyr
modo:     ventana futura, autorizada por el dueño
```

Ningún paso de este documento se ejecutó. No hubo contacto de red con
Production, ni SQL, ni CLI, ni Management API, ni Storage, ni host.

## 1. Evaluación de la lista propuesta (15 pasos)

| # propuesto | Paso propuesto | Veredicto | Corrección |
|---:|---|---|---|
| 1 | Production catalog capture | **KEEP** | Correcto como primer paso, pero **después** de la autorización/ventana (falta en la lista). Debe ser read-only y quedar registrado con timestamp. |
| 2 | Photo schema/RPC preflight | **KEEP** | Read-only. Debe comprobar también el delta de `profiles` (columnas P2 ausentes) y que `blocks` existe con las columnas esperadas. |
| 3 | storage buckets | **MERGE** | No es un paso mutador independiente. Los buckets se crean **dentro de P1A**, en la misma transacción que esquema y policy. Antes sólo hay un preflight de Storage (lectura). |
| 4 | storage policies | **MERGE** | Igual: la policy `profile_original_owner_insert` se crea dentro de P1A. Separarla crearía un segundo artefacto/contrato. La verificación posterior sí es un paso propio (SB1–SB7 + verifier). |
| 5 | canonical Photo SQL candidate | **RENAME → P1A** | Es el mismo paso 3/4/5 propuestos fusionados: un único apply transaccional. |
| 6 | verifier | **MOVE AFTER APPLY** | El verifier P1C es posterior a P1A. Además hay un **preflight read-only previo** (catálogo/deriva) y un **verifier de storage policy** distinto. |
| 7 | worker type-safety code state | **KEEP (as verification)** | Ya está aplicado y certificado localmente; en ventana sólo se verifican hashes y que no haya deriva. No se re-aplica. |
| 8 | worker host provisioning | **SPLIT** | Primero asignación de host (decisión del dueño), después provisioning (release + env + unidad). Sin asignación no se puede provisionar. |
| 9 | worker env/preflight | **KEEP, INSIDE HOST** | El preflight exige el patch aplicado; el orden es patch P1D → copia de release → env file → preflight manual con red. |
| 10 | smoke test | **SPLIT** | "Smoke" read-only (env-verify GET `limit=0`, health signals) es válido. El E2E con foto **no** es smoke: es el paso de verificación con actor autorizado. |
| 11 | authenticated client upload | **KEEP, AFTER WORKER** | Requiere P1A + worker vivo para llegar a `ready`; el upload por sí solo deja `processing`. |
| 12 | processing | **KEEP** | Debe ser el worker real; no drenar la cola. |
| 13 | blurred presentation | **KEEP WITH GATE** | Depende de `is_eligible` (P2). Sin P2 el resultado esperado es `403 ONBOARDING_REQUIRED`: se registra como dependencia, no como fallo de Photo P1. |
| 14 | replacement | **KEEP** | Debe verificar retiro, no presentación del antiguo y no herencia de grant. |
| 15 | security verification | **KEEP, LAST** | Incluye anon, ajeno, original privado, blur privado y datos no relacionados sin cambios. |
| — | **worker start / health** | **MISSING** | La lista no arranca el worker ni mide salud. Se añade como paso propio. |
| — | **production authorization / window** | **MISSING** | Es la precondición dura de todo. Sin ella no se ejecuta el paso 1. |
| — | **cleanup of test artifacts** | **MISSING** | Un E2E de ventana crea filas/objetos. Debe limpiarse con predicados exactos y verificarse el estado final. |

## 2. Secuencia corregida exacta (17 pasos + cierre)

Leyenda de columnas: **M** = muta Production; **R** = sólo lectura; **L** = local/host, no toca la base.

| # | Paso | Tipo | Artefacto / comando | Gate de salida | Si falla |
|---:|---|---|---|---|---|
| 0 | **Autorización y ventana** | — | decisión del dueño; `OWNER_APPROVED=YES`, `WINDOW_OPEN=YES` | ambos YES | **no empezar** |
| 1 | Captura de catálogo Production | R | snapshot de tablas, RPCs, buckets, extensiones; timestamp | snapshot guardado y hasheado | abortar |
| 2 | Preflight de esquema/RPC/`profiles`/`blocks` | R | comparación contra `PHOTO_SCHEMA_RECON.md` y `PHOTO_RPC_RECON.md` | 0 tablas foto, 0 RPC foto, `blocks` presente, delta `profiles` = el documentado | **hard stop** si hay deriva inesperada |
| 3 | Preflight de Storage | R | `GET /storage/v1/bucket`; `profile-original`/`profile-blurred` deben dar 404; `user-media` intacto | 404/404, `user-media` sin cambios | **hard stop** si un bucket existe o es público |
| 4 | **P1A — apply canónico** | M | `PHOTO_P1_CANONICAL_CANDIDATE.sql` SHA `6542b7aa…b3972`, una transacción | `NOTICE: PHOTO_P1_CANONICAL_READY`; commit | excepción ⇒ rollback total; **no reintentar a ciegas** |
| 5 | P1B — checks de Storage config | R | `PHOTO_P1_STORAGE_CONFIG.md`, SB1–SB7 | 7/7, ambos buckets privados, límites y MIME exactos | rollback P1A |
| 6 | P1C — verifier read-only | R | `PHOTO_P1_VERIFIER_READONLY.sql` | `PHOTO_P1_VERIFIER_RESULT=PASS` 29/29; 0 FAIL, 0 UNREADABLE | FAIL ⇒ rollback; INCOMPLETE ⇒ no aprobar |
| 7 | P1D — patch del worker | L | `PHOTO_WORKER_PRODUCTION_PATCH_CANDIDATE.diff` SHA `212de2d6…2678`; `apply-patch.sh` con `PATCH_APPLY_CONFIRM=YES` | `PATCH_APPLIED=YES`; grep `payload.ref !== resolution.projectRef` PASS; grep `payload.ref !== QA_ALLOWED_REF` FAIL (sin coincidencia) | release no arranca: conserva guard QA; no continuar |
| 8 | Estado de type-safety del worker | L | verificar hashes `engine.ts`, `processor.ts`, `worker.ts`; `git apply --check` del patch | hashes coinciden con `PHOTO_WORKER_TYPE_SAFETY_CANONICAL_CERTIFIED`; patch aplicable | no re-aplicar a ciegas; investigar deriva |
| 9 | Asignación de host | — | decisión del dueño | `HOST_ASSIGNED=YES` (Linux, systemd, Bun 1.3.x, arch verificado) | **hard stop**; P1A–P1D quedan inertes |
| 10 | Provisioning del host | L | release completo a `/opt/chactivo/release/approved`; env `0640 root:chactivo-photo`; unidad; `chactivo-photo` | `PREFLIGHT=PASS`, `WORKER_PATCH=APPLIED`, `PROJECT_REF=uvggszuvxdrdbaaedqyr` | corregir o rollback operativo |
| 11 | Arranque del worker | L | `systemctl start`; `ready-check.sh`; `health-check.sh` | `worker.ready` con `projectRef=uvggszuvxdrdbaaedqyr`, `target=production`; 7 señales PASS | `stop` + `disable`; no encadenar |
| 12 | Smoke read-only | R | `env-verify.sh` (GET `profile_photo_versions?select=id&limit=0`) | 200/206, sin mutación | abortar |
| 13 | Upload de cliente autenticado | M | actor autorizado; `photo_begin_upload` → `POST /storage/v1/object/profile-original/<uid>/<uuid>/original.jpg` **sin `x-upsert`** → `photo_activate` | upload 200; versión `processing` | **hard stop** si 403/400; no usar `x-upsert` ni service_role para "arreglarlo" |
| 14 | Procesamiento | M | worker real (no `--once` global, no drenar la cola) | versión `ready`, `blurred_path` presente, evento de derivado | investigar `process_error`; no marcar `ready` a mano |
| 15 | Presentación del blur | R | `GET /api/photo/blur?h=pv:<uuid>&v=<uuid>` como dueño y como tercero elegible | **con P2**: 200 y bytes del derivado. **sin P2**: `403 ONBOARDING_REQUIRED` esperado | registrar `P2_PRESENTATION_DEPENDENCY`; **no declarar presentación completa** |
| 16 | Reemplazo y retiro | M | nueva versión por el pipeline; `photo_set_derivative` vía worker | V1 `retired`, `retired_at`; exactamente una `ready`; grant V1 `invalidated`/`photo_replaced`; `photo_authorize_original` V1 `NOT_AUTHORIZED`; blur V1 404; V2 no hereda grant | hard stop si hay dos `ready` o el antiguo se sigue sirviendo |
| 17 | Verificación de seguridad | R | anon denied; upload ajeno denied; original privado; blur privado; datos no relacionados sin cambios | matriz de `HARD_STOP_MATRIX.md` §4 y `PRODUCTION_VERIFICATION_PLAN.md` §3 | si algo falla: parar, no "compensar" |
| C | Cierre de ventana | M | limpieza de filas/objetos de prueba con predicados exactos; re-ejecutar catálogo | 0 artefactos de prueba; catálogo final documentado | si queda residuo: dejarlo nombrado, nunca borrar en bloque |

## 3. Paralelismo permitido

```
0 ─► 1 ─► 2 ─► 3 ─► 4 ─► 5 ─► 6
                     │
                     └────────────► 13 ─► 14 ─► 15 ─► 16 ─► 17 ─► C
7 ─► 8 ─► 9 ─► 10 ─► 11 ─► 12 ─┘
```

- Pasos 7–8 (patch + hashes) pueden prepararse en paralelo a 1–6.
- Pasos 9–12 (host) **no** arrancan antes de 4–6.
- Pasos 13–17 exigen worker vivo (11) y smoke 12.
- **Nunca** se ejecuta 13 antes de 6: subir fotos sin verifier deja un vertical
  a medias sin forma de saber si las policies son las canónicas.

## 4. Lo que no forma parte de esta secuencia

| Elemento | Estado |
|---|---|
| P2 (elegibilidad, persona, onboarding, reveal RPC) | MORADO; necesario para el paso 15 con terceros |
| Reveal / original ajeno | `V2.1 / DEFERRED` |
| Drenar la cola de procesamiento | prohibido |
| Purga global / `--purge-retired` sin `--profile` | prohibido por diseño |
| Aplicar `PHOTO_PRODUCTION_PROMOTION_PREFLIGHT_R1` (20261102) | **SUPERSEDED**; no ejecutar |
| `PHOTO_CORE_PRODUCTION_CANDIDATE.sql` (82b3c036…) | **SUPERSEDED** por P1; no ejecutar |
| Regenerar build cliente desde árbol limpio | recomendado; no bloquea P1 (hallazgo no explotable) |
