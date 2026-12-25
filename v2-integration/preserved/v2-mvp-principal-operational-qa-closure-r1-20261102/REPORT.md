# V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1

```
gate:            V2_MVP_PRINCIPAL_OPERATIONAL_QA_CLOSURE_R1
classification:  QA_ONLY
fecha:           2026-11-02
QA project:      lbabocnkvdxjuddbaarn
Production:      uvggszuvxdrdbaaedqyr — NO TOCADO
verdict:         V2_MVP_PRINCIPAL_OPERATIONAL_QA_CERTIFIED
```

## Resultado en una frase

La sala **Principal** quedó medida viva de punta a punta: existe una sola sala
activa/pública, los usuarios elegibles pueden listar salas, leer mensajes y
enviar; el mensaje persiste y se relee desde otro actor; restringidos,
inelegibles y sin sesión quedan denegados; el actor falsificado falla en 403;
el reintento es idempotente por `clientId` sin DDL. Las tres operaciones se
promovieron a `CERTIFIED_AVAILABLE`.

## Precheck del sustrato (medido en QA)

| Campo | Valor |
|---|---|
| `ACTIVE_PUBLIC_ROOMS` | `[{"id":"principal","name":"Principal","is_active":true,"is_public":true}]` |
| `PRINCIPAL_EXISTS` | `true` |
| `ONLY_ONE_ACTIVE_PRINCIPAL` | `1` |
| `ONLY_ONE_ACTIVE_ROOM_FOR_LAUNCH` | `1` |
| `ROOMS_SUBSTRATE` | `public.rooms` con RLS `rooms_select_active`; `public.messages` con `messages_select_public` y `messages_insert_author` |
| `MESSAGES_IDEMPOTENCY_COLUMN` | **no existe** `client_mutation_id` / `client_id` en `public.messages` |
| `IDEMPOTENCY_CHOICE` | el `clientId` UUID estable del contrato es la PK `messages.id` |
| `MIGRATION_REQUIRED` | **NO** — no se aplicó DDL |

## Operaciones del gate

| Operación | Sustrato | Prueba viva | Capability |
|---|---|---|---|
| `rooms.list` | `GET /rest/v1/rooms` + `is_eligible(auth.uid())` | PASS: Principal visible; B elegible; C restringido e inelegible denegados; sin sesión `AUTH_REQUIRED` | `CERTIFIED_AVAILABLE` |
| `rooms.listMessages` | `GET /rest/v1/messages` + `person_card(uuid)` | PASS: 20 filas leídas; autores canónicos e históricos; sin rutas ni email; sala inactiva `NOT_FOUND` | `CERTIFIED_AVAILABLE` |
| `rooms.send` | `POST /rest/v1/messages` con `author_id=auth.uid()` | PASS: id = `clientId`; persiste y se relee desde B; reintento 1 fila; `clientId` ajeno `CONFLICT`; INSERT falsificado 403 | `CERTIFIED_AVAILABLE` |

## Matriz de autorización

| Prueba | Resultado |
|---|---|
| Actor A elegible lista salas | ALLOW |
| Actor B elegible lista salas | ALLOW |
| Actor C restringido | DENY `ONBOARDING_REQUIRED` |
| Actor D alta sin onboarding | DENY `ONBOARDING_REQUIRED` |
| Sin sesión | DENY `AUTH_REQUIRED` |
| `rooms.listMessages` sala inactiva | DENY `NOT_FOUND` |
| `rooms.send` con `author_id` falsificado por HTTP directo | DENY 403 |
| `rooms.send` sin `clientMutationId` | DENY `INVALID_INPUT` |
| `rooms.send` con `mediaObjectId` | DENY `INVALID_INPUT` |
| `rooms.send` con `replyToMessageId` de otra sala o inexistente | DENY `INVALID_INPUT` |

## Idempotencia

- `ROOMS_SEND_ID_IS_CLIENT_ID = true`
- `ROOMS_SEND_RETRY_IDEMPOTENT = true`
- `ROOMS_SEND_ROW_COUNT_AFTER_RETRY = 1`
- `ROOMS_SEND_FOREIGN_CLIENT_ID_DENIED = CONFLICT`
- El adaptador sólo confirma el reintento si la fila existente pertenece al
  mismo actor, sala, contenido y respuesta. Nunca devuelve la fila de otro.

## Pruebas

```
QA viva (scripts/qa-v2-principal.ts)  → 63/63 PASS, fatal: null
typecheck                              → PASS
targeted tests + rooms unit             → 256/256 PASS (11 archivos)
full suite                             → 1042/1042 PASS (74/74 archivos)
```

La primera pasada completa mostró fallos intermitentes por carga y una aserción
obsoleta en `a11y-primitives.test.tsx`: esperaba la pestaña «Comentarios» en la
ruta, pero el MVP la oculta a propósito y `settings-legal-reconciliation.test.tsx`
certifica ese comportamiento (`en_mvp_las_pestanas_futuras_quedan_ocultas`). Se
corrigió la aserción, no el producto. `chat-composer-emoji`, `chat-reply` y
`revision6` pasaron aislados y en la pasada completa final. Resultado final:
**1042/1042 PASS**.

## Limpieza

```
TEST_USERS_REMAINING    = 0
TEST_PROFILES_REMAINING = 0
TEST_MESSAGES_REMAINING = 0
```

Cuatro actores desechables, sus fotos original/blurred, sus filas de onboarding
y los dos mensajes sintéticos fueron eliminados. No se tocaron usuarios,
mensajes históricos ni fixtures ajenos.

## Manifiesto

| Campo | Antes | Después |
|---|---|---|
| `capabilitiesRevision` | `r10-profile-people-safety-20261102.3` | `r11-rooms-20261102.1` |
| disponibles | 23 | **26** |
| SHA256 | `a78bc1873a413de99f4ac060b606c562e7e81323b6583ecacf4239b1e396cbba` | `aa97172fd2ca504a025edca5ad337e1a178fb53163fe1ed18504480d22a472a8` |

Nota de encoding: el manifiesto contenía un byte latin-1 (`0xFA`) en el texto
nuevo de `rooms.listMessages`; se normalizó a UTF-8 válido antes de calcular la
huella. El JSON y el manifiesto cargan sin errores.

## Product truth reconciliado

- `product.rooms`: `NOT_CERTIFIED → CERTIFIED`.
- Temas que pasan a servirse: `salas`, `diferencia`.
- Siguen cerrados: `que_es` (por `opin` HIDDEN), `como_funciona` (onboarding y
  otras superficies), `primero`, `comparacion_grindr`, `personas`.
- No se abrió chat privado, OPIN ni Premium.

## Banderas

```
PRODUCTION_CHANGED = NO
DEPLOY             = NO
PUSH               = NO
PRIVATE_CHAT_OPENED= NO
OPIN_OPENED        = NO
PREMIUM_OPENED     = NO
PROFILE_GATE_REOPENED = NO
```

## Veredicto

```
PRINCIPAL_FRONT_STATUS    = CERTIFIED
PRINCIPAL_BLOCKED_BY      = NONE
PRINCIPAL_RESUME_WHEN     = N/A
PRINCIPAL_NEXT_EXACT_ACTION = Owner-authorized read-only Production preflight of the same substrate; no further QA work is pending on rooms.list/listMessages/send.
```
