# Worker de derivados de fotografía V2

Este proceso es el consumidor real de `profile_photo_versions.state = processing`.
Nitro/Vercel sirve la aplicación y los endpoints protegidos; el worker separado
usa `sharp/libvips`, descarga el original sólo con `SUPABASE_SERVICE_ROLE_KEY`,
genera un `webp` difuminado irreversible y llama a `photo_set_derivative`.
Sólo esa RPC puede pasar la versión a `ready`.

## Operación

```bash
bun install --frozen-lockfile
bun run once       # ejecución bajo demanda, recomendada para un invocador externo
bun run start      # proceso dedicado; sondeo moderado cada 5 s, max. 3 intentos
```

El lote es secuencial y deduplica UUIDs. La ruta del derivado es determinista y
la subida hace `upsert`, por lo que la repetición de una entrega no duplica el
archivo. Los fallos de infraestructura permanecen `processing` para un máximo
de tres intentos por ejecución del worker; después quedan excluidos de ese
proceso y se cierran sólo mediante el barrido explícito o una nueva ejecución.
No se declara `ready` sin confirmación de servidor. El contador no se persiste
en la tabla actual; hacerlo durable requeriría una migración posterior con
`attempt_count`/`next_retry_at`, que no forma parte de este gate.

Variables del proceso, nunca del navegador:

```ini
RUNTIME_TARGET=production
VITE_SUPABASE_URL=https://<production-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<clave-publica>
SUPABASE_SERVICE_ROLE_KEY=<secreto-servidor>
```

La clave de servicio se valida contra el `projectRef` resuelto por el entorno,
por lo que QA requiere una habilitación explícita separada y producción exige
`lbabocnkvdxjuddbaarn` en este candidato.

## Supabase y rollback

No se necesita una migración nueva: el contrato existente de
`photo_set_derivative`, los buckets privados y RLS ya son la puerta de seguridad.
No se aplicó SQL remoto. El rollback operativo es detener el worker y dejar las
filas no listas; no se borran originales ni versiones.

## Límite de hosting

Este worker no se ejecuta como proceso permanente en Vercel Hobby. La app SSR
puede estar en Vercel, pero el worker debe correr en un runtime separado y
autorizado. Si no existe ese runtime, el candidato queda bloqueado para
procesamiento automático persistente aunque el build de la app pase.
