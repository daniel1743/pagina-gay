# CHACTIVO V2 — AGENTE 3 / SCOTTX
# V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1

**Fecha:** 2026-11-02
**QA_PROJECT_REF:** `lbabocnkvdxjuddbaarn`
**Producción:** `uvggszuvxdrdbaaedqyr` — **NO TOCADA. NO DESPLEGADA.**
**Autorización aplicada:** QA mutación autorizada · Production FORBIDDEN · Chat/OPIN DO NOT TOUCH · Código foto dentro del ownership de Scottx.

---

## 0 · Veredicto

```text
V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CERTIFIED
```

El pipeline `UPLOAD → PRIVATE ORIGINAL → PROCESSING → BLURRED DERIVATIVE → READY`
funciona de extremo a extremo en QA con un actor desechable real, worker real y
storage real. Original privado, derivado separado, `ready` sólo después del
procesado, fallo controlado, reintento, reemplazo con invalidación de grant,
barrido de huérfanos y limpieza a cero. Sin fugas de material de servicio.

---

## 1 · Precheck (lo que había y lo que faltaba)

| Pieza | Estado previo | Acción |
|---|---|---|
| Buckets `profile-original` (10 MB, privado) y `profile-blurred` (4 MB, privado) | existían en QA | no se recrearon |
| Policies: INSERT del dueño en su carpeta; sin SELECT/UPDATE/DELETE de cliente | existían | verificadas contra el comportamiento real |
| RPCs `photo_begin_upload`, `photo_get_rules`, `photo_activate`, `photo_cancel`, `photo_fail`, `photo_set_derivative`, `photo_get_operation` | existían | ciclo completo en el E2E + `getRules` y `cancel` verificados en vivo |
| `profile_photo_versions` (67 filas: 33 ready, 31 retired, 3 failed) | existía | intacta; no se tocaron filas ajenas |
| **Processor** | `SOURCE_ONLY`/no desplegado: nadie consumía `processing` | **implementado y ejecutado** (`tools/photo-worker/worker.ts`) |
| **Adaptador cliente de mutaciones** | inexistente: la UI nunca llamaba `photo_activate` | implementado (`src/v2/photo-ports.ts`) |
| **Transición de la UI** | subía bytes y dejaba `pending_upload` para siempre | `uploadAndActivate` en el mismo gesto |
| Capacidades `photo.*` | `NOT_IMPLEMENTED_YET` | 6 operaciones `CERTIFIED_AVAILABLE` con evidencia |
| Barrido de huérfanos | RPC `photo_orphan_scan` ausente (404) | barrido por worker, perfil-scoped, ejecutable |

**PROCESSOR_QA_LIVE = YES.** El worker arranca, valida el JWT `service_role`
contra el ref de QA, sondea cada 2 s y ejecuta sharp/libvips real
(`worker.ready` → `worker.drain` → `worker.idle`). No es `LOCAL_ONLY`.

---

## 2 · Cambios (sólo foto)

| Archivo | Cambio |
|---|---|
| `src/v2/photo-ports.ts` | Adaptador de mutaciones: `getRules`, `beginUpload`, `upload`, `getOperation`, `activate`, `cancel`. Valida la ruta emitida (3 segmentos, UUID dueño, sin traversal), usa el JWT del usuario y **no** envía clave de servicio. Subida **sin `x-upsert`** (el bucket no concede UPDATE al cliente); `409 Duplicate` se trata como reintento idempotente. |
| `src/v2/runtime.tsx` | Compone los puertos de foto con la config pública (`VITE_SUPABASE_URL` + anon key). Sin config → fail-closed. |
| `src/components/v2/PhotoPipeline.tsx` | `uploadAndActivate`: subir y activar son el mismo gesto. «Continuar» ya no reactiva con una versión esperada obsoleta; sólo confirma `ready` y navega. |
| `src/server/photo/derivative/processor.ts` | `ObjectStore.remove?` opcional para el barrido. |
| `src/server/photo/derivative/supabase-io.ts` | Implementación de `remove` (DELETE con service role). |
| `src/server/photo/derivative/maintenance.ts` | **Nuevo** planificador puro: `mark_failed` / `delete_object`, sólo del perfil autorizado, nunca rutas vivas, umbral explícito, `retired` sólo con `purgeRetired`. |
| `tools/photo-worker/{package.json,worker.ts,e2e.ts,secret-scan.ts,PRODUCTION_CANDIDATE.md}` | Worker real, E2E desechable, escáner PHOTO-17 y candidato de producción (sin desplegar). |
| `src/contracts/capabilities.json` | `photo.getRules/beginUpload/upload/getOperation/activate/cancel` → `CERTIFIED_AVAILABLE`, `available: true`, evidencia de este gate. La revisión global quedó en `r9-auth-rules-eligibility-20261102.1` por el gate concurrente de auth/onboarding, que conserva las entradas de foto. |
| `src/server/assistant/productTruth.ts` | `product.photo.upload` pasa a `CERTIFIED` con evidencia de este gate (ya no se anuncia como no implementado). |
| Tests | Adaptador (9+1), mantenimiento (5), presentación, revisión 4/5, capability/design.2, frontera cliente-servidor y entorno. |

**No se tocó** Chat, OPIN, salas, perfiles ajenos ni migraciones de Producción.

---

## 3 · E2E real (actor desechable, QA)

Arnés: `approved/tools/photo-worker/e2e.ts` (Bun + sharp), ejecutado **3 veces**
con 26/26 PASS cada vez. Evidencia: `approved/evidence/photo-upload-processing-r1/evidence.json`.

| Prueba requerida | Resultado observado |
|---|---|
| `PHOTO_UPLOAD_AUTHORIZED` | `photo_begin_upload` 200 → Storage 200 en la ruta exacta emitida (`<uid>/<uuid>/original.jpg`) |
| `ORIGINAL_PRIVATE` | lectura directa a Storage: dueño 400, anónimo 400, no relacionado 400; dueño por endpoint autorizado 200; anónimo por endpoint 401 |
| `PROCESSOR_LIVE` | worker real: `processing → processing → ready`; sin él la versión no avanza |
| `BLUR_CREATED` | objeto separado en `profile-blurred`, generado por el worker, `blurred_path` distinto de `original_path` |
| `ORIGINAL_AND_BLUR_DIFFER` | original 15 503 B JPEG vs derivado 3 204 B **WebP 720×720**; bytes distintos |
| `READY_ONLY_AFTER_PROCESS` | estado observado `processing → processing → ready`; nunca `ready` en la activación |
| `FAILURE_NOT_READY` | bytes reales ≠ declarados → `failed` / `size_mismatch`; sin `blurred_path` |
| `RETRY_RECOVERS` | nueva versión válida → `ready`; la anterior pasa a `retired` |
| `REPLACEMENT_INVALIDATES` | A `retired`; solicitud de revelado A `invalidated` / `photo_replaced` |
| `OLD_GRANT_NOT_INHERITED` | `photo_authorize_original(B, viewer)` = `NOT_AUTHORIZED`; endpoint B para viewer = 403; handle A = 404 |
| `NO_SECRET_LEAK` | ver §5 |
| `CHAT_OPIN_UNCHANGED` | ver §6 |

Extras ejercitados: usuario no relacionado denegado (`NOT_AUTHORIZED`), blur
servido por el endpoint a un actor elegible (200, mismos 3 204 B), grant de
revelado creado y usado (200), borrado del grant por reemplazo.

Sonda adicional (actor desechable aparte): `photo_get_rules` devuelve los siete
campos versionados (`maxBytes 10485760`, `320×320`, `40000000`, jpeg/png/webp,
`blur-v1`, revisión `2026-10-28`); `photo_cancel` sobre una operación con bytes
subidos la deja `failed` / `cancelled_by_owner` y `photo_get_operation` confirma
ese estado. El actor y su objeto se borraron (404 / 0 objetos).

### Fallo controlado y reintento

- Declarar `N−1` bytes y subir `N`: el worker detecta `size_mismatch` y llama
  `photo_fail`; la versión queda `failed`, no se publica original y el endpoint
  responde 404. Reintento con una versión nueva → `ready`.

### Huérfanos (PHOTO-10)

- Subida sin activar → `pending_upload`.
- `bun worker.ts --sweep --apply --profile <uuid> --older-than-minutes 0` →
  `failed` / `upload_expired` y objeto borrado (404). El barrido **exige**
  `--profile`, no purga `retired` sin `--purge-retired` y nunca toca rutas vivas.
- Reintento posterior → `ready`.

---

## 4 · Transiciones de estado

```
photo_begin_upload  → pending_upload  (fila única; ruta generada por el servidor)
photo_upload (RLS)  → objeto en profile-original
photo_activate      → processing      (valida existencia en la ruta exacta)
worker (sharp)      → sube derivado a profile-blurred
photo_set_derivative→ ready           (service_role; única puerta; retira la anterior)
photo_fail          → failed          (size/mime/proceso; nunca ready)
barrido             → failed upload_expired / processing_timeout
```

`photo_set_derivative` retira la versión `ready` anterior y dispara la
invalidación del grant (`photo_replaced`). `OLD_GRANT_INHERITS_NEW_VERSION = NO`.

---

## 5 · PHOTO-17 — material de servicio

Escáner: `approved/tools/photo-worker/secret-scan.ts`, sobre fuente + build
cliente `.output/public` + bundle servidor, buscando el **valor real** del JWT de
servicio, su payload y su firma.

```text
REAL_SECRET_VALUE_LEAK = 0
EXPLOITABLE_SERVICE_ROLE_MATERIAL = 0
clientServiceRoleMentions = 0
signedUrlInClient = 0
leakFiles = []
```

Apariciones descriptivas: 21 entradas con el literal `service_role` en
comentarios/SQL/tests y el nombre del bucket en el adaptador (constante validada,
no secreta). **No se cambió código por cosmética.** La clave de servicio no llega
al cliente; el worker sólo la lee en servidor y valida `role` + `ref`.

---

## 6 · PHOTO-18 — regresión

Huella SHA-256 de la tabla completa (no sólo `Content-Range`), antes y después
del E2E, idéntica en las tres ejecuciones:

| Tabla | Filas | Digest |
|---|---|---|
| `profiles` | 38 | `f42b0498d820ee8b` |
| `rooms` | 7 | `bfcba518d78b2172` |
| `opin_posts` | 10 | `0b850851a1b18d69` |
| `opin_comments` | 2 | `81f055ad90f7c275` |
| `import_ledger` | 32 | `61788f34f0d83bab` |
| `blocks` | 0 | `e3b0c44298fc1c14` |

`CHAT_OPIN_UNCHANGED = YES` · `UNRELATED_QA_STATE_UNCHANGED = YES`.
Chat/OPIN no fue importado, leído para mutar ni modificado.

---

## 7 · Limpieza QA

- Objetos borrados: 10 (original/blur de los tres actores sintéticos).
- `leftovers`: profiles 0 · versions 0 · reveals 0 · events 0 · completions 0 ·
  receipts 0 · objects 0.
- Verificación independiente: los 3 usuarios auth responden **404**, no quedan
  perfiles con esos IDs, 0 objetos bajo sus prefijos y **0 emails `qa-`** en el
  proyecto.
- No se borró ningún objeto de perfiles ajenos.

---

## 8 · Suite

| Comprobación | Resultado |
|---|---|
| Tests de foto | **104/104** |
| Suite completa | **1005/1005**, 72 archivos |
| TypeScript (`tsgo --noEmit`) | **0 errores** |
| Build de cliente | OK |
| E2E QA | **26/26 × 3 ejecuciones** |

Nota de transparencia: durante la ejecución otro gate (`V2_MVP_AUTH_RULES_
ELIGIBILITY_QA_CLOSURE_R1`) certificó auth/onboarding en el mismo manifiesto y
actualizó sus tests. Las suites afectadas se estabilizaron y la ejecución final
quedó verde. Ninguna prueba de foto falló.

---

## 9 · Fuera de alcance / V2.1

| Tema | Estado |
|---|---|
| Caducidad de grants de revelado | `DISABLED / V2.1` (no se fabricó PASS) |
| Borrado de cuenta | `V2.1 / COUNSEL_DEPENDENT` (sin exposición inmediata) |
| Purga automática de `retired` | No autorizada; requiere `--purge-retired` explícito |
| Cron del barrido de huérfanos | Hoy manual por perfil; no hay purga global |
| Worker en Producción | **No desplegado**; configuración y runbook en `PRODUCTION_CANDIDATE.md` |

---

## 10 · PRODUCTION_CANDIDATE (preparado, no promovido)

`approved/tools/photo-worker/PRODUCTION_CANDIDATE.md` contiene: orden de
migraciones/policies/funciones, requisitos de secretos de servidor, arranque y
supervisión del worker, consultas de verificación read-only, smoke test,
rollback y limitaciones. **No se ejecutó ningún deploy ni se tocó Producción.**

---

## 11 · Salida final

```text
GATE: V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1
QA_PROJECT_REF: lbabocnkvdxjuddbaarn
PRODUCTION_TOUCHED: NO
DEPLOY_PRODUCTION: NO

UPLOAD_AUTHORIZED: YES
ORIGINAL_PRIVATE: YES
PROCESSOR_QA_LIVE: YES
BLUR_CREATED: YES
ORIGINAL_AND_BLUR_DIFFER: YES
READY_ONLY_AFTER_PROCESS: YES
FAILURE_NOT_READY: YES
RETRY_RECOVERS: YES
REPLACEMENT_INVALIDATES: YES
OLD_GRANT_INHERITS_NEW_VERSION: NO
REAL_SECRET_VALUE_LEAK: 0
EXPLOITABLE_SERVICE_ROLE_MATERIAL: 0
CHAT_OPIN_UNCHANGED: YES
UNRELATED_QA_STATE_UNCHANGED: YES
QA_CLEANUP_LEFTOVERS: 0
ACCOUNT_DELETION: V2.1 / COUNSEL_DEPENDENT
REVEAL_EXPIRY: DISABLED / V2.1

E2E: 26/26 PASS (x3)
PHOTO_TESTS: 104/104
FULL_SUITE: 1005/1005
TYPECHECK: PASS

VERDICT: V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CERTIFIED
```

**Condición operativa para producción:** el worker debe desplegarse y
supervisarse antes de abrir la subida. Sin worker, ninguna foto pasa de
`processing` a `ready` (fail-closed, no se marca lista en falso).
