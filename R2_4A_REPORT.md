# CHACTIVO V2 — R2_4A RPC Runtime Repair and Isolated Certification

## Resultado

**R2_4A_RPC_RUNTIME_REPAIR_CERTIFIED; R2_4_CANONICAL_RPC_PATH_READY; READY_FOR_R2_4B_DIRECT_DML_CONTAINMENT_DESIGN.** Se obtuvo un refresh read-only nuevo, se reprodujeron los fallos 42702/23514, se identificaron sus sentencias y objetos exactos y se ensayó la reparación en PostgreSQL aislado. Producción no fue modificada.

El candidato local contiene únicamente las reparaciones demostradas para `respond_private_request` y `send_private_message`. `send_private_request` conserva su definición actual y compatibilidad. El estado `rejected` se corrigió a `declined`; ninguna constraint se debilitó. El mensaje ahora fija `author_id` desde `auth.uid()` y trata correctamente el índice parcial de idempotencia mediante captura determinista de `unique_violation`.

## Evidencia

- Refresh PostgreSQL: `2026-10-23T14:50:05.876693+00:00`, catálogo JSONB hash `01971c420fd848c8b1081e66566b517582736361ad50d7839d4efef9a303b197`.
- Candidato local: 8.674 bytes, SHA-256 `0655fece18b0f050fdd16649040d83110633bb3d7cec64e1bf543056d3384112`.
- Rollback local: 8.008 bytes, SHA-256 `5041627737dca78fceb4a2722da588b03d66f054fc241ab7b265ee3e1fc2f445`.
- QA: PASS; aceptación, declinación, duplicados, dos miembros exactos, mensajes activos, `author_id`, conversación ajena, miembro retirado y no miembro.
- Fixtures: sólo cluster local, ROLLBACK, cero filas productivas y servidor local apagado.
- Controles negativos: hash/base/deriva R2_1/R2_2/R2_3/B01/constraint/firma/catálogo abortan antes de mutar.

## Límites y siguiente gate

Esto certifica el camino RPC en una reproducción PostgreSQL 17.11 con `SET ROLE`; no es una sesión HTTP/Auth/JWT ni un PASS runtime productivo. No se invocaron RPC de negocio en producción. El siguiente trabajo puede diseñar R2_4B para revocar el DML directo mínimo, pero debe recapturar estado, revisar callers y autorizarlo por separado. No se emiten `R2_4_APPLIED`, `R2_4_COMPLETE`, `R2_COMPLETE`, `PRIVATE_CHAT_READY` ni `PRODUCTION_READY`.
