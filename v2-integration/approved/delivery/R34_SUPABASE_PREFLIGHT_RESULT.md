# R34 · resultado de preflight Supabase

**Proyecto auditado:** `lbabocnkvdxjuddbaarn`  
**Modo:** solo lectura  
**Ejecución:** PASS

## Resultado observado

| Área | Resultado |
|---|---|
| `profiles` | Existe |
| `onboarding_policy_receipts` | Existe |
| `onboarding_completions` | Existe |
| `legal_documents` | Ausente |
| `legal_acceptances` | Ausente |
| `legal_accept_document` | Ausente |
| `legal_acceptance_state` | Ausente |
| RLS en tablas existentes | Habilitado |
| Ejecución RPC por `anon` | Denegada |
| Filas estimadas | profiles 16 · receipts 12 · completions 10 |

## Diagnóstico definitivo

Los recibos históricos de edad/política existen y deben conservarse. El bloqueo de
las tres casillas no es de CSS ni de autenticación: falta el modelo independiente
por documento y sus RPC. El esquema actual no permite registrar de forma separada
Términos, Privacidad y Normas con versión, usuario, fecha e idempotencia.

No se hará backfill de aceptaciones legales: una aceptación histórica de edad y
política no demuestra retroactivamente que el usuario aceptó los tres documentos.

## Migración revisada

[2026-12-22_legal_receipts_recovery.sql](sql/2026-12-22_legal_receipts_recovery.sql)

La migración ahora:

- exige `profiles` y `onboarding_policy_receipts` existentes;
- verifica las columnas mínimas del recibo histórico;
- aborta si ya existe cualquier objeto legal para evitar drift;
- crea tablas/RPC/RLS de forma aditiva;
- no declara versiones legales ni genera recibos;
- no modifica ni copia `onboarding_policy_receipts`;
- usa `auth.uid()` y una clave única por usuario/documento/versión;
- conserva los recibos frente a una baja de cuenta: `legal_acceptances.user_id`
  no usa `ON DELETE CASCADE`; cualquier anonimización o procedimiento de baja
  debe definirse por separado sin destruir la evidencia legal;
- incluye [rollback guardado](sql/R34_LEGAL_ROLLBACK_GUARDED.sql), que se niega
  si existe cualquier recibo o versión declarada.

## Verificación posterior

[R34_LEGAL_POST_MIGRATION_VERIFY_READONLY.sql](sql/R34_LEGAL_POST_MIGRATION_VERIFY_READONLY.sql)

Debe ejecutarse sólo después de una aplicación autorizada. No crea recibos ni usa
cuentas de prueba.

## Auditoría corregida

[R34_SUPABASE_PREFLIGHT_READONLY.sql](R34_SUPABASE_PREFLIGHT_READONLY.sql)

Se reemplazó la conversión directa `::regclass` por `to_regclass(...)` para que la
auditoría no falle cuando una relación aún no existe.

## Decisión

`GO_NO_GO_MIGRATION = NO_GO_FOR_NOW`.

La migración es técnicamente revisada, pero requiere aprobación explícita de Daniel,
versiones legales definitivas y una ventana controlada. La activación legal sigue
deshabilitada.
