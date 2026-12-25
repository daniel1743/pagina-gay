# Gate 6 — MORADO production catalog and migration prep

## Dictamen

`DECLARED_VERDICT = PARTIAL / CATALOG_CAPTURE_REQUIRED`

`ACTUAL_VERDICT = PARTIAL_EVIDENCE`

## M01 — rooms.is_public

El candidato es fail-closed: agrega columna, convierte NULL a false, default false, verifica exactamente un `principal` activo y deja sólo esa fila pública. No borra ni desactiva las 9 salas legacy. El riesgo de “hacer públicas todas” está mitigado por el SQL inspeccionado.

El rollback toma snapshot de valores, aborta ante dependencias y no borra rooms. Sigue siendo un DDL destructivo sobre la columna y requiere autorización/catalogo real; no debe ejecutarse como rollback ciego.

## M02 — messages compatibility

`KEEP_AND_POPULATE messages.username` preserva valores históricos no vacíos y llena sólo NULL/vacío desde `profiles.username`. El trigger es `BEFORE INSERT`, `SECURITY DEFINER`, `search_path` fijo y `EXECUTE` sólo a `service_role`; falla cerrado si no hay username.

Gap importante: el trigger no prueba que `new.author_id` corresponda al actor legítimo. La autorización queda fuera, en RLS/service layer/caller, y el catálogo de grants/RLS Production no está capturado. Por tanto author spoofing y privilegio efectivo siguen `UNVERIFIED`, aunque el SQL no sobreescribe un username histórico.

## M03/M04

Ambos candidatos son aditivos y fail-closed. `profiles.email` es nullable y aborta si anon/authenticated pueden leer o authenticated puede actualizar. `access_restricted` recibe false, default false, no se expone y no es escribible por authenticated. Los rollbacks abortan si hay valores reales que destruirían evidencia.

## Evidencia y límites

- Los cuatro candidates, verifiers y rollbacks tienen hashes válidos.
- La validación local declarada usa PostgreSQL disposable/mock schema; no es evidencia de Production.
- `PRODUCTION_CATALOG_READONLY.sql` no fue ejecutado; policies, grants, constraints, indexes y triggers reales siguen no verificados.
- No se aplicó ninguna migración.

## Recomendación

Owner: MORADO. Ejecutar únicamente la captura read-only de catálogo, reconciliar dependencias y añadir pruebas negativas de actor spoofing/username histórico antes de autorizar C1/M01-M04.
