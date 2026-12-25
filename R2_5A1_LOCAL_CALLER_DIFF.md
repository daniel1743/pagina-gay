# R2_5A1 — Diferencia local de callers

La allowlist local de `r25_safe_profile_read` ahora incluye `city` y conserva todos los filtros de privacidad. El adapter mapea `city` a `PersonVM.city`, admite `null` y no solicita `comuna` ni campos raw de presencia.

El código canónico V2 consume puertos (`people.list`, `profile.get`, `profile.getOwn`, `ahora.getSummary`, `privateChat.list`, `privateChat.getMessages`); no contiene consultas Supabase directas. La migración queda centralizada en el adapter/query port.

Se validaron Personas, Ahora, perfil, búsqueda por ciudad, presencia derivada, histórico y bloqueo bilateral sin cambios visuales, de rutas o navegación.
