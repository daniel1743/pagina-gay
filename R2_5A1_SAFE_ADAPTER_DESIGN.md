# R2_5A1 — Diseño de adapters de lectura segura

La reconciliación autorizada añade `city` a la allowlist de `r25_safe_profile_read` como campo opcional, declarado por el usuario y de ubicación aproximada. El adapter central conserva `id`, `display_name`, `username`, `bio`, `city`, `avatar_url`, `pronouns`, `age_range` e `interests`.

`comuna`, ubicación exacta, GPS, presencia, `last_seen_at`, `in_private_with`, badges y campos de seguridad siguen excluidos. `r25_safe_presence_read` permanece sin cambios y devuelve únicamente `user_id` y `presence_state`.

La paginación, orden, filtros de visibilidad y exclusión bilateral de bloque se resuelven en la superficie segura. El author adapter histórico sigue usando snapshot inmutable, sin hidratación viva después de un bloqueo.

Adapter local validado en la evidencia privada `safe-adapter.mjs`; no se modificó el frontend productivo ni se desplegó nada.
