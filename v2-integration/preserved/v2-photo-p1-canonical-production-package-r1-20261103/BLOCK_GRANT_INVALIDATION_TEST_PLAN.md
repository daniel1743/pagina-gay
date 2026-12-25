# BLOCK GRANT INVALIDATION · TEST PLAN

```
estado:     NOT_CERTIFIED
gate:       V2_PHOTO_P1_CANONICAL_PRODUCTION_PACKAGE_R1
alcance:    P1 (trigger) + P2 (endpoint) — separado a propósito
ejecutado:  NO (sólo señal local de mock)
```

## 1. Lo que NO se puede afirmar

`BLOCK_INVALIDATES_GRANT = CERTIFIED` es **falso** hoy. La evidencia
`V2_PHOTO_UPLOAD_PROCESSING_PRIVACY_QA_CLOSURE_R1` certifica únicamente:

```
OLD_GRANT_INVALIDATED   state=invalidated reason=photo_replaced
```

Es decir: **reemplazo** invalida el grant. No hay un test de bloqueo en ese
paquete.

## 2. Lo que sí existe en el esquema

```sql
create trigger photo_invalidate_on_block_trg
  after insert on public.blocks
  for each row execute function public.photo_invalidate_on_block();
```

Efecto: pasa a `invalidated` / `invalidated_reason='blocked'` toda solicitud
`pending` o `granted` entre bloqueador y bloqueado, en cualquier dirección.

Sólo usa `public.blocks` y `public.photo_reveal_requests`, ambos P1. **No
depende de P2.** Por eso el trigger se mantiene en P1 aunque no esté
certificado: quitarlo rompería la invalidación al promover P2.

## 3. Señal local (NO es certificación)

En el arnés PostgreSQL desechable del gate:

```
request granted  -> state=granted,      reason=-
insert blocks    -> state=invalidated,  reason=blocked
```

Confirma que el trigger hace lo que dice. No confirma el flujo real: no hubo
`auth.uid()`, ni API, ni autorización de bloqueo, ni Storage. Se registra como
`LOCAL_MOCK_SIGNAL`, no como evidencia.

## 4. Casos a certificar en QA (nunca en Production)

Precondición común: dos perfiles A (dueño) y V (viewer), foto de A en `ready`.

| ID | Escenario | Esperado |
|---|---|---|
| `BLK-1` | V solicita, A concede, A bloquea a V | request `invalidated` / `blocked`; evento `invalidate` |
| `BLK-2` | V solicita, A concede, V bloquea a A | mismo resultado (dirección inversa) |
| `BLK-3` | V solicita (pendiente), A bloquea a V | request `invalidated` / `blocked` |
| `BLK-4` | A bloquea a un tercero Z sin relación | el grant de V queda intacto |
| `BLK-5` | Tras `BLK-1`, V llama `photo_authorize_original` | `NOT_AUTHORIZED` (**requiere P2**) |
| `BLK-6` | Tras `BLK-1`, V llama `GET /api/photo/original` | `403` (**requiere P2**) |
| `BLK-7` | Evento de auditoría | `photo_reveal_events.action='invalidate'`, `target_revision` = revisión vigente |
| `BLK-8` | Desbloqueo posterior | el grant invalidado **no** revive |
| `BLK-9` | Doble insert de bloqueo | sin error de trigger; estado final `invalidated` |

`BLK-5` y `BLK-6` no pueden ejecutarse antes de P2: `photo_authorize_original`
no existe en P1. El trigger (`BLK-1`–`BLK-4`, `BLK-7`–`BLK-9`) sí.

## 5. Evidencia a capturar

- `QA project ref` y `ranAt`.
- Para cada caso: estado antes/después de `photo_reveal_requests`.
- Filas de `photo_reveal_events` (acción y revisión).
- Resultado del endpoint, si aplica, con código HTTP y mensaje.
- Limpieza: 0 filas y 0 objetos leftovers.

## 6. Criterio de certificación

```
BLOCK_INVALIDATES_GRANT = CERTIFIED
```

sólo si `BLK-1`…`BLK-9` pasan en QA con evidencia versionada y limpieza
verificada. Hasta entonces el valor es `NOT_CERTIFIED` y no puede citarse como
garantía.

## 7. Fuera de alcance de este gate

- No se ejecutó nada en QA (QA_MUTATION = NO).
- No se creó el script de test; sólo el plan.
- No se amplió P1 para cubrir el endpoint: eso es P2.
