# V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1

**Gate:** `V2_MESSAGES_REALTIME_QA_DELIVERY_CERTIFICATION_R1`
**Agente:** MORADO / AGENTE 2
**Fecha:** 2026-11-03
**Target:** `lbabocnkvdxjuddbaarn` (QA canónico)
**Production:** `uvggszuvxdrdbaaedqyr` — **NO CONTACTADA**
**Verdict:** `PARTIAL / NAMED_REALTIME_QA_FAILURES`

---

## 1. Resultado en una frase

La suscripción Realtime al contrato del MVP sobre `public.messages` **no entrega
eventos** porque `public.messages` **no es miembro de la publication
`supabase_realtime` en QA**. El `phx_join` responde `ok` de forma optimista,
pero ~140 ms después el servidor envía un `system` error que rechaza la
suscripción. Es exactamente el caso de STOP del gate: **no se añadió la tabla**.

```text
MESSAGES_PUBLICATION_PRESENT = NO
SUBSCRIPTION_READY           = NO (JOIN_REPLY_OK_THEN_SERVER_REJECTED)
EVENT1_RECEIVED              = NO
EVENT2_RECEIVED              = NO
FINAL_VERDICT                = PARTIAL / NAMED_REALTIME_QA_FAILURES
```

## 2. Evidencia decisiva

| Prueba | Resultado |
|---|---|
| `messages` INSERT con filtro `room_id=eq.principal` | Rechazado: `Unable to subscribe to changes... [event: INSERT, schema: public, table: messages]` |
| `messages` INSERT sin filtro | Rechazado: mismo error |
| `messages` `event: '*'` | Rechazado: mismo error |
| `messages` UPDATE | Rechazado: mismo error |
| Control `notifications` INSERT (mismo socket, mismo protocolo) | **Aceptado** (sin error) |
| Control `rooms`, `profiles`, `opin_posts` INSERT | Rechazados (no publicadas) |

El control `notifications` demuestra que el harness, el protocolo y la
publication funcionan: el fallo es específico de pertenencia de tabla.

`PUBLICATION_MATRIX.json` contiene la matriz completa.
`REALTIME_RUN_RESULT.json` contiene el error de sistema capturado en la corrida
de certificación, junto con los dos mensajes sintéticos y su cleanup.

## 3. Por qué el `phx_join` decía `ok`

Phoenix responde `phx_reply ok` con los ids de suscripción antes de validar la
publication. La validación real llega en un frame `system` con
`status: error`, que **invalida el canal completo**. Un gate que sólo mire el
join se declararía PASS falsamente; este paquete registra el frame tardío.

## 4. Estado de QA

| Campo | Antes | Después |
|---|---|---|
| `messages` | 500 | 500 |
| Replies (`reply_to_id`) | 33 | 33 |
| Duplicados `legacy_message_id` | 0 | 0 |
| `import_batch` | `principal500-qa-retry-r1-20261103-1210` | idéntico |
| `profiles` | 36 | 36 |
| `rooms` | 7 | 7 |
| `profile_photo_versions` | 66 | 66 |
| `notifications` | 23 | 23 |
| `private_messages` | 11 | 11 |
| `reports` | 2 | 2 |

Fixtures creados y eliminados por id exacto:

```text
FIXTURE_MESSAGES_REMAINING = 0
FIXTURE_ACTORS_REMAINING   = 0
FIXTURE_PROFILES_REMAINING = 0
FIXTURE_RECEIPTS_REMAINING = 0
```

`QA_CHANGED = NO_NET_CHANGE`: hubo escrituras sintéticas transitorias
(2 mensajes por corrida, actores y soporte de elegibilidad), todas eliminadas
por id. No hubo cambio neto.

**Desviación de proceso declarada:** la corrida certificada usó exactamente 2
mensajes sintéticos, pero los intentos previos del harness (para corregir
elegibilidad y aislar INSERT vs UPDATE) insertaron 4 más. En total se crearon
**6 mensajes sintéticos**, todos con contenido `QA realtime fixture …`, todos
en `principal`, todos eliminados por id exacto. No queda ninguno (ver
`CLEANUP_PROOF.md` §4).

## 5. Qué NO se hizo

```text
PUBLICATION MODIFICADA      = NO
TABLAS AÑADIDAS             = NO (0)
MENSAJES HISTÓRICOS MUTADOS = NO
PRODUCTION CONTACTED        = NO
PRODUCTION CHANGED          = NO
SQL DE PRODUCCIÓN EJECUTADO = NO
DEPLOY                      = NO
PUSH                        = NO
```

No se tocó Principal500, OPIN, Photo/Storage, CIAN, normativa, legal ni el
frontend de Anti Gravity. No se activó ninguna sala legacy.

## 6. Relación con el candidate de Production

`PRODUCTION_REALTIME_PUBLICATION_CANDIDATE.sql` **no gana evidencia QA** con
este gate. Su requisito funcional sigue `UNVERIFIED_IN_QA`. No debe ejecutarse
sobre esta base.

## 7. Siguiente acción exacta

Abrir un gate QA-only, con autorización adicional del Owner, para preparar y
aplicar un candidate que añada `public.messages` a `supabase_realtime` en
`lbabocnkvdxjuddbaarn` (INSERT + UPDATE), y después **re-ejecutar este gate**.
Este gate no añade la tabla.

## 8. Índice del paquete

| Archivo | Contenido |
|---|---|
| `README.md` | Este resumen |
| `PRECHECK.md` | Precheck read-only y límite de canal SQL |
| `PUBLICATION_STATE.md` | Estado de publication y matriz de pruebas |
| `SUBSCRIPTION_CONTRACT.md` | Contrato frontend y semántica join/system |
| `REALTIME_DELIVERY_RESULTS.md` | Tests 1–5 y 7 |
| `RECONNECT_RESULTS.md` | Test 6 |
| `HISTORICAL_BATCH_PROTECTION.md` | Principal500 antes/después |
| `CLEANUP_PROOF.md` | Ids exactos y verificación residual |
| `FINAL_RESULT.json` | Salida del gate y fallos nombrados |
| `STATUS.json` | Estado máquina-legible |
| `PRECHECK_CAPTURE.json` | Captura read-only inicial |
| `SNAPSHOT_BEFORE.json` / `SNAPSHOT_AFTER.json` | Estado QA antes/después |
| `PUBLICATION_PROBE.json` | Sonda inicial (join optimista; superada por la matriz) |
| `PUBLICATION_MATRIX.json` | Prueba por tabla/evento |
| `REALTIME_RUN_RESULT.json` | Corrida de certificación y frames |
| `CLEANUP_PROOF.json` | Verificación de ids de fixtures |
| `tools/*.mjs` | Harness reproducibles con guard de ref QA |
| `SHA256SUMS.txt` | Checksums del paquete |

```text
STOP
```
