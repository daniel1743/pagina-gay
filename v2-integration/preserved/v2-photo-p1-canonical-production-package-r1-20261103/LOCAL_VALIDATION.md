# LOCAL VALIDATION

```
gate:     V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1
tipo:     VALIDACIÓN LOCAL / MOCK DESECHABLE
producción: NO EJECUTADO
```

Nada de lo aquí descrito se ejecutó contra QA ni Production. Es un arnés local
levantado y destruido en el mismo gate.

## 1. Entorno

| Elemento | Valor |
|---|---|
| Motor | PostgreSQL 17.11 (binarios locales) |
| Instancia | cluster desechable en `%TEMP%`, puerto `55432`, `127.0.0.1` |
| Autenticación | `trust`, sólo local |
| Base | `photo_p1_local`, `photo_p1_local2` |
| Limpieza | `pg_ctl stop -m fast`; directorios temporales eliminados |

Mocks creados para reproducir la forma de Supabase (no su motor):

- roles `anon`, `authenticated`, `service_role`;
- schema `auth` con `auth.uid()` y `auth.role()`;
- schema `storage` con `storage.buckets`, `storage.objects`, `storage.foldername()`;
- `public.profiles` y `public.blocks` mínimos;
- bucket `user-media` como marcador de Production.

## 2. SQL

### 2.1 Aplicación

```
psql -v ON_ERROR_STOP=1 -f PHOTO_P1_CANONICAL_CANDIDATE.sql
→ CREATE/ALTER ... COMMIT
→ NOTICE: PHOTO_P1_CANONICAL_READY
EXIT = 0
```

Las postcondiciones se ejecutaron dentro de la transacción y pasaron.

### 2.2 Reaplicación

```
→ ERROR: PHOTO_ABORT[already-applied]: ya existe un bucket de foto
```

Sin cambios parciales. Reaplicar no "repara": aborta con nombre.

### 2.3 Verifier

```
PHOTO_P1_VERIFIER_COUNTS pass=29 fail=0 unreadable=0
PHOTO_P1_VERIFIER_RESULT=PASS
```

Las 29 comprobaciones (SB1–SB7, SC1–SC7, RL1–RL3, GR1–GR6, RP1–RP2,
WK1–WK3, FX1) pasan contra el esquema aplicado.

Nota de iteración: la primera ejecución reportó `SC2 UNREADABLE` porque
`information_schema.columns.column_name` es `sql_identifier`, no `text`. Se
corrigió con un cast explícito y se volvió a ejecutar: `PASS`.

### 2.4 Rollback

| Escenario | Resultado |
|---|---|
| Sin datos, con esquema aplicado | `PHOTO_ROLLBACK_COMPLETE` |
| Con 1 fila en `profile_photo_versions` | `PHOTO_ROLLBACK_ABORT_AND_REQUIRE_OWNER_DECISION: hay 1 filas de foto` |
| Sin filas, con 1 objeto en Storage | `PHOTO_ROLLBACK_ABORT_AND_REQUIRE_OWNER_DECISION: hay 1 objetos…` |
| Sin aplicar | `PHOTO_ROLLBACK_NOOP_NOT_APPLIED` + `PHOTO_ROLLBACK_COMPLETE` |
| Tras limpiar objeto | `PHOTO_ROLLBACK_BUCKETS_REMOVED_IF_EMPTY` + `COMPLETE` |

El rollback **no** tiene bandera de fuerza y no borra bytes de usuarios.

### 2.5 Ciclo de vida e invalidación por reemplazo

```
versión 1 -> retired
versión 2 -> ready
photo_reveal_requests -> invalidated / photo_replaced
photo_reveal_events   -> request, invalidate (revisión 2)
```

Coincide con la conducta certificada en QA
(`OLD_GRANT_INVALIDATED reason=photo_replaced`).

### 2.6 Invariante `ready_requires_derivative`

```
UPDATE ... SET state='ready', blurred_path=null, blurred_bytes=null
→ ERROR: violates check constraint "ready_requires_derivative"
```

### 2.7 Señal de bloqueo (NO certificación)

```
granted -> insert blocks -> invalidated / blocked
```

Es `LOCAL_MOCK_SIGNAL`. Ver `BLOCK_GRANT_INVALIDATION_TEST_PLAN.md`.

## 3. Patch del worker

### 3.1 Aplicabilidad

```
git apply --check --directory=v2-integration/approved \
  PHOTO_WORKER_PRODUCTION_PATCH_CANDIDATE.diff
→ GIT_APPLY_CHECK=PASS
```

Se aplicó además a una copia temporal y se comprobó el contenido:

| Chequeo | Resultado |
|---|---|
| `payload.ref !== QA_ALLOWED_REF` | ausente |
| `payload.ref !== resolution.projectRef` | presente |
| `worker.ready` con `target` | presente |
| Import de `QA_ALLOWED_REF` | eliminado |
| `process.env['QA_ALLOWED_REF']` (entrada del resolvedor) | conservado a propósito |

### 3.2 Typecheck

Se ejecutó `tsc --noEmit` (TypeScript del proyecto) sobre el archivo patcheado y
sobre el original, con las mismas opciones.

| Archivo | Errores |
|---|---|
| original | 2 |
| patcheado | los **mismos** 2 |

Los dos errores son preexistentes y ajenos al patch:

```
worker.ts  Type 'Sharp' is not assignable to ... DerivativeEngine
worker.ts  '"upload_expired" | "processing_timeout"' is not assignable to FailureCode
```

No se corrigieron: hacerlo ampliaría el diff fuera del alcance (runtime target,
guard de ref, worker command). Bun elimina los tipos en runtime, así que no
bloquean el arranque; sí son deuda técnica del paquete de worker.

El archivo temporal se eliminó; `git status` de
`v2-integration/approved/tools/photo-worker/` quedó limpio.

## 4. Qué NO prueba esta validación

| No probado | Por qué |
|---|---|
| Storage real de Supabase | el mock no reproduce policies ni el motor de objetos |
| `auth.uid()` real | en el mock devuelve `null` |
| RLS efectiva en Production | sin canal remoto; requiere el verifier |
| Worker arrancando | sin host ni Bun en host |
| Procesamiento con `sharp` | no se ejecutó el worker |
| Comportamiento de terceros | requiere actores y objetos reales (P1G) |

No se presenta esta validación como evidencia de Production.
