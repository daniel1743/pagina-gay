# R2_5 — Diseño mínimo de contención

## Perfil

Reemplazar la lectura amplia de `profiles` por una allowlist de columnas mediante vista o RPC trusted; incluir `is_active AND profile_visible` y excluir pares bloqueados en ambas direcciones. Mantener `id` anclado a `auth.users`, INSERT/UPDATE propio y proteger `role`, `verified`, `verified_state`, `is_guest`, `is_premium`, `is_active` y timestamps desde cliente. La migración debe comprobar callers de hidratación antes de retirar SELECT de tabla.

## Presencia

Eliminar la policy authenticated amplia `room_presence_select_public`. Una vista/RPC trusted debe devolver sólo estado derivado y evaluar perfil visible, preferencia y bloqueo bilateral. `last_seen_at` e `in_private_with` deben quedar fuera del DTO cross-user y preferiblemente server-managed. La arquitectura actual consume filas raw, por lo que esta parte es una **dependencia arquitectónica**: no hay candidato SQL seguro hasta diseñar el contrato de lectura.

## Bloqueos

Conservar ownership self-only, impedir self-block, hacer duplicados idempotentes y limitar DELETE al blocker. Aplicar el mismo helper bilateral a perfil, presencia, discovery y cualquier lectura nueva; preservar historial. R2_4 ya bloquea nuevas solicitudes y mensajes en ambos sentidos y debe permanecer intacto.

## Estado

No se genera SQL ejecutable. El mínimo delta requiere vista/RPC derivado para presencia y perfil, más revisión de callers. Por ello el siguiente gate queda bloqueado por dependencia arquitectónica hasta que exista un diseño de lectura seguro y testeable.
