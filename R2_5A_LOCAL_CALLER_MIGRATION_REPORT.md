# R2_5A — Migración local de callers

La migración propuesta centraliza el cambio en adapters de datos: profile public/self, discovery, presencia y author hydration histórica. El payload nuevo omite campos prohibidos antes de llegar a los consumidores. No se cambia JSX, rutas o diseño visual.

Estado: **DESIGN_ONLY_NOT_EXECUTED**. Las funciones SQL son exclusivas del harness local y no se ejecutaron en producción.
