# CHACTIVO V2 — R2_5 Stage B2 Safe List Contract Decision

## Resultado

**R2_5_STAGE_B2_AWAITING_EXPLICIT_OWNER_BACKEND_CONTRACT_APPROVAL.** El RPC existente `r25_safe_profile_read(uuid,uuid)` no puede sustituir los callers de lista, búsqueda y paginación sin fanout normativo. El contrato recomendado `SAFE_PROFILE_LIST_GATEWAY` queda documentado, pero Daniel aún no lo ha aprobado para implementación.

No se ejecutó SQL, no se modificó producción, no se desplegó Stage B, no se retiraron lecturas raw y no se modificó el adapter B1. El rollback de Stage A y Stage C siguen fuera de alcance.

## Contrato propuesto

Crear una superficie server-side autenticada, provisionalmente `r25_safe_profile_list`, con allowlist de campos aprobados y `city` opcional como ubicación aproximada declarada por el usuario. Debe aplicar server-side `profile_visible`, exclusión bilateral de blocks, búsqueda segura, orden determinista y paginación compatible con los callers.

Quedan prohibidos `comuna`, GPS, ubicación exacta, `last_seen_at`, `in_private_with`, presencia raw, campos privados, moderación y seguridad. Si se necesita presencia, se compondrá exclusivamente desde estados derivados aprobados.

## Callers afectados

- `people.list`, discovery y top participants requieren el gateway de lista.
- `profile.get` conserva `r25_safe_profile_read`.
- `ahora.getSummary` conserva `r25_safe_presence_read`.
- `profile.getOwn` mantiene revisión self-only separada.
- Chat histórico requiere identidad mínima autorizada, sin hidratación live ni fallback raw.

Top participants debe detenerse si su ranking exige timestamps exactos o campos de presencia prohibidos. No se acepta reintroducir SELECT raw ni fanout por usuario como contrato normativo.

## Decisión pendiente

Se necesita aprobación explícita de Daniel para implementar este gateway sólo en PostgreSQL local aislado, migrar callers, ejecutar QA completa y preparar un candidato congelado. La aprobación no autorizaría DDL productivo, deploy, Stage C, commit o push.

**Estado:** `R2_5_STAGE_B2_AWAITING_EXPLICIT_OWNER_BACKEND_CONTRACT_APPROVAL`.
