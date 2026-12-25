# R2_5A — Contrato de perfil seguro

`r25_safe_profile_read(viewer_id, target_id)` devuelve una allowlist explícita. Para terceros exige autenticación, `is_active`, `profile_visible` y ausencia de bloqueo bilateral. El self path puede devolver campos privados propios separados. La identidad `id` permanece anclada a `auth.users`; no existe reasignación de identidad.


Revision local autorizada: city es opcional y declarado por el usuario; comuna permanece excluida. No se deriva de presencia, GPS o ubicación exacta.

