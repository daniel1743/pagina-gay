# CHACTIVO V2 — R2_5 Isolated Privacy Harness Report

## Resultado

**R2_5_BLOCKED_BY_PRIVACY_ARCHITECTURE_DEPENDENCY.** El contrato de privacidad fue aprobado por Daniel y se recapturó producción en modo REPEATABLE READ READ ONLY. La auditoría estructural confirma las violaciones de perfiles/presencia/bloques descritas en los artefactos. No se mutó producción.

## Evidencia

Proyecto `uvggszuvxdrdbaaedqyr`, captura `2026-10-23T15:57:33.51955Z`, catálogo `3153d2dae12f3ff613efbb66d130c1b232f40ca8002ba15463ab05991c9f5da4`, TLS `verify-full`. R2_1, public.users P0, R2_2, R2_3, R2_4, B01 y F1 permanecen preservados en el alcance cotejado.

Se confirma que `room_presence_select_public` anula el filtro estricto y que RLS no redacciona columnas: los clientes reciben potencialmente `last_seen_at`, `in_private_with`, `comuna` y badges. `profiles_public_read` ignora `profile_visible`. Blocks sólo protege ownership y R2_4 cubre nuevas solicitudes/mensajes.

## QA y límite

La matriz runtime aislada completa no se ejecutó: el workspace no tiene una vista/RPC de presencia derivada que pueda reproducirse como contrato aprobado, y no se inventaron sustitutos. Los resultados de R2_4 se conservan como evidencia previa, no se cuentan como nueva QA R2_5. No se realizaron RPC productivos, fixtures, Auth/JWT, DDL o grants.

## Próximo paso

Diseñar y aprobar la arquitectura de lectura derivada para perfiles/presencia, después crear un harness aislado que pruebe todas las invariantes. Sólo entonces preparar un candidato ejecutable. No se inicia R3.

**Estado: `R2_5_BLOCKED_BY_PRIVACY_ARCHITECTURE_DEPENDENCY`.**
