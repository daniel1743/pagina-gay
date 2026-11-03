# R2_5A — Secuencia staged de producción

**Backend add → caller deploy → raw-read retirement.** La primera ventana añade safe views/RPC y guards sin revocar acceso. La segunda despliega adapters compatibles. La tercera recaptura callers, confirma ausencia de uso raw y revoca sólo los privilegios necesarios. Cada ventana necesita autorización independiente, pre/postestado y rollback propio.
