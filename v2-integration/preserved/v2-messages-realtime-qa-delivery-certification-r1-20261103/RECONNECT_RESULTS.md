# RECONNECT RESULTS — Test 6

**Gate:** `V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1`
**Run:** `rtqa-20261103-3592e8`
**Fuente:** `REALTIME_RUN_RESULT.json`

---

## 1. Secuencia ejecutada

| Paso | Momento | Resultado |
|---|---|---|
| Cierre del listener original | `16:27:03.827Z` | `closed: true` |
| Reconexión + `phx_join` | `16:27:04.393Z` | `phx_reply ok`, `errors: [null]`, 565 ms |
| Frame `system` | +740 ms | `Unable to subscribe ... [event: INSERT, schema: public, table: messages]` |
| Segundo mensaje sintético | tras la reconexión | HTTP 201, id `59ce28f7-bf9e-4f66-864f-f8db74af186c` |
| Espera de entrega | `16:27:17.179Z` | 0 coincidencias, latencia `null` |
| Duplicados | — | 0 |
| Suscripciones por conexión | — | 1 (`DUPLICATE_SUBSCRIPTION_NO = PASS`) |

## 2. Resultado

```text
RECONNECT        = JOIN_REPLY_OK_THEN_SERVER_REJECTED
EVENT2_SENT      = YES (201)
EVENT2_RECEIVED  = NO
EVENT2_DUPLICATES = 0
```

La reconexión repite exactamente el patrón de la conexión inicial: el join se
acepta de forma optimista y el servidor rechaza la suscripción en el frame
`system`. No hay entrega tras reconectar porque el canal no está autorizado a
recibir `postgres_changes` de `public.messages`.

## 3. Cumplimiento del límite de mensajes

En la **secuencia de certificación** se usaron exactamente dos mensajes
sintéticos: `msg1` antes de la reconexión y `msg2` después. El límite del gate
se cumplió en la corrida certificada.

**Desviación acumulada declarada:** para diagnosticar elegibilidad y aislar el
rechazo INSERT vs UPDATE, se ejecutaron intentos previos del harness. Tres
intentos insertaron dos mensajes cada uno: **6 mensajes sintéticos en total**
(2 en la corrida certificada + 4 en intentos previos). Todos fueron sintéticos,
en `principal`, por el camino canónico, y todos fueron eliminados por id
exacto. Ver `CLEANUP_PROOF.md` §4. No hubo cambio neto.

## 4. Qué no se infiere

- No se infiere que la reconexión funcione cuando la tabla se publique; eso
  debe re-validarse en el gate de re-ejecución.
- No se infiere nada sobre backoff, resync ni recuperación de mensajes
  perdidos: sin entrega no hay nada que resincronizar.
