# R2_5 — Mapa de implementación de presencia

Captura fresca: 2026-10-23T15:57:33.51955Z, catálogo `3153d2dae12f3ff613efbb66d130c1b232f40ca8002ba15463ab05991c9f5da4`.

- `public.room_presence` existe con 13 columnas. Publica `in_private_with`, `comuna`, badges y `last_seen_at`.
- `room_presence_public_read` permite SELECT a `authenticated` cuando online, reciente, perfil activo y preferencia visible.
- `room_presence_select_public` permite SELECT a cualquier authenticated con `auth.uid() IS NOT NULL`, anulando el filtro estricto por combinación permisiva.
- `room_presence_own_write` y `room_presence_owner` restringen escritura a `user_id = auth.uid()`, pero no se certificó un trigger que derive `last_seen_at` o valide `in_private_with`.
- `user_preferences_own_all` es propia; `COALESCE` de ausencia de preferencia convierte el default en visible.

Clasificación: **OVEREXPOSED** para lectura; **FORGEABLE/PENDING** para timestamps y `in_private_with`; precisión de presencia requiere decisión de producto. El diseño mínimo futuro es eliminar la policy amplia, centralizar una función trusted de visibilidad que incluya perfil activo, preferencia y bloqueo bilateral, y hacer server-managed los campos de presencia sensibles. No se genera SQL ejecutable en R2_5.
