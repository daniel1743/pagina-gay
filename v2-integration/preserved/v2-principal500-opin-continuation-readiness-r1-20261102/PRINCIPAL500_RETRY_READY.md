# PRINCIPAL500 RETRY READY

Gate: `V2_PRINCIPAL500_OPIN_CONTINUATION_READINESS_R1`

## Estado

`PRINCIPAL500_EXPORT = PRESENT / READY`
`RETRY = NOT_REQUIRED_AT_SNAPSHOT`

El export **no existia** al iniciar el gate (primera inspeccion, 19:07 local: 7 archivos, sin `principal500_export.json`). A las `2026-11-02T22:11:34Z` aparecio generado por un proceso concurrente externo (ver `ARTIFACT_INVENTORY.md`). Este gate **no ejecuto el extractor ni ninguna lectura de Firestore**.

Verificacion de metadatos del export actual:

| Campo | Valor |
|---|---|
| `status` | `READY` |
| `messages_found` / `requested` | 500 / 500 |
| `sha256` declarado en status | `4e00e755b61e81ddef07037e719553f7586cff4edc9674e3d0478c6c52771853` |
| SHA-256 real del archivo | `4e00e755…1853` (coincide) |
| Ventana | `2026-10-15T13:14:42.548Z` → `2026-11-02T18:01:19.220Z` |
| Orden | `order_index` monotono creciente (0..499), oldest→newest |
| IDs | 500 `legacy_message_id` distintos, sin duplicados |
| Autores | 201 distintos; 184 `REGISTERED_MAPPED`, 316 mensajes anonimos/no mapeados |
| Contenido | 0 vacios, 0 tombstones, 0 media, 33 replies utilizables |
| Estado de extraccion | `phase=done`; `messageDocs=500`; `authMap=201` |

`principal500_state.json` contiene `authMap` (201 entradas, forma `{anonymous, found, provider_count}`; no se imprimio ningun valor) y `profiles = { "__error": [ { "chunk_start": 0, "status": 400 } ] }`. El enriquecimiento de perfiles fallo con HTTP 400 en el primer chunk. **No es bloqueante para el historico** porque el export conserva `historical_display_name` y `avatar_snapshot` en los 500 mensajes, pero debe registrarse como dependencia nombrada (`PRINCIPAL500_PROFILE_ENRICHMENT_PARTIAL`).

## Extractor (reanudable, no ejecutado)

Ruta: `chactivo_legacy_exports_R1/extract_principal500.mjs` (12.442 B, SHA `13c6472b…c9`)

Interfaz, leida del fuente (`:7-8`, `:35-41`):

```bash
node extract_principal500.mjs            # reanuda desde el estado guardado
node extract_principal500.mjs --status   # imprime el estado; SIN red
node extract_principal500.mjs --reset    # descarta estado y empieza de cero
```

Fases (`:189-276`): `messages` → `auth` → `profiles` → `assemble` → `done`. El estado se guarda en `principal500_state.json` despues de cada fase, por lo que una interrupcion no pierde trabajo ya pagado.

Consulta (`:105`, `:249`): `rooms/principal/messages`, `orderBy(timestamp desc) limit 500`, invertida a oldest→newest. Coste nominal: **500 lecturas de documentos** en una sola pasada de la fase `messages`.

Guard de cuota (`:71`, `:291-296`): reintentos con backoff ante `429`/`503`; si el 429 persiste escribe `principal500_export.status.json` con `BLOCKED_BY_QUOTA` y `reason=Firestore 429 RESOURCE_EXHAUSTED`, imprime `PHASE <fase>` y **sale con codigo 2** sin corromper el estado. Cualquier otro error escribe `ERROR` y sale con 1.

Comportamiento en la proxima cuota liberada: `node extract_principal500.mjs` reanuda desde `phase` (`done` ya no vuelve a leer). Si se quiere un snapshot mas reciente del mismo room hay que `--reset` **o** archivar antes el export/estado actuales; ejecutar sin `--reset` sobre `phase=done` no re-extrae.

## Consumo de cuota atribuible

| Origen | Lecturas Firestore | Observacion |
|---|---:|---|
| Este gate | **0** | No se ejecuto nada contra Firestore |
| Proceso concurrente a las 22:11Z | ~500 documentos + consultas de Auth | Inferido del extractor y del resultado (500 mensajes, 201 autores); no medido por este gate |
| `firebase projects:list` a las 22:07Z | 0 Firestore | API de gestion; abortado por timeout a los 30 s |

## Regla para el siguiente intento

`READY_FOR_QUOTA_SAFE_RETRY` ya no aplica al export inicial: esta producido. Aplica a la **re-extraccion** (si se decide refrescar la ventana) y a la **reconciliacion del delta OPIN**, que sigue pendiente y requiere leer solo documentos con `createdAt > 2026-10-16` (3 posts y 14 comentarios segun el ultimo censo). No ejecutar ninguna de las dos dentro de este gate.
