# V2 — Handoff de requisitos backend: Esencias

**Gate:** `V2_PRODUCT_OPIN_ESENCIAS_OWNER_DECISIONS_APPLIED_R1`
**Estado:** requisitos de diseño y preflight. **No** es una implementación, una migración ni una autorización de escritura.
**Decisiones aplicadas:** `D-ES-01=B`, `02=B`, `03=C`, `04=B`, `05=B para P0`, `06=B`.
**Base:** `V2_PRODUCT_OPIN_ESENCIAS_OWNER_DECISIONS_APPLIED_R1.md`.
**Modo:** solo lectura. Sin SQL, sin Production, sin deploy, sin mutación de Firebase, sin activar Esencias.

---

## 0. Alcance y regla de producto

**Esencias = pensamientos, emociones, vivencias, intereses y lo que una persona está viviendo. NO es una superficie de búsqueda sexual explícita.**

Este handoff define el contrato backend necesario para:

- dos tipos: **Esencia** y **Tema**;
- texto de 3–500 caracteres, sin media ni contacto;
- save en P0, sin repost;
- caducidad diferenciada: Tema permanente, Esencia 30 días visible y luego solo autora/autor;
- afinidad solo con señales explícitas y explicables, con diversidad y opt-out; sin ML ni inferencias sensibles;
- moderación contextual por intención, con revisión humana, apelación y redirección a OPIN cuando corresponda.

Nada se implementa en este gate.

---

## 1. Modelo requerido (lógico, no DDL)

### 1.1 Esencia

| Campo | Regla |
|---|---|
| `essenceId` | ID opaco. |
| `authorProfileId` | Obligatorio. Usuario V2 real; sin anónimos ni invitados. |
| `type` | `essence` o `topic`. Sin categorías ni etiquetas en P0. |
| `content` | Texto plano, 3–500 caracteres después de `trim`. Sin media, sin HTML, sin enlaces, sin datos de contacto. |
| `createdAt` | UTC. |
| `state` | `review`, `visible`, `author_only`, `hidden`, `removed`. |
| `publishedAt` | UTC; se fija cuando pasa a `visible`. |
| `expiresAt` | `null` para `topic`; `publishedAt + 30 días` para `essence`. |
| `archivedAt` | UTC cuando una `essence` pasa a `author_only`; `null` para `topic`. |
| `lastActivityAt` | UTC; para orden reciente y agregación. |
| `likeCount`, `replyCount` | Contadores actuales; no incluyen contenido oculto. |

**Sin edición en P0.** No hay operación de edición; el autor puede eliminar y volver a publicar. Si en el futuro se añade edición, requiere decisión propia.

### 1.2 Respuesta

| Campo | Regla |
|---|---|
| `replyId` | ID opaco. |
| `essenceId` | FK a la Esencia. |
| `authorProfileId` | Usuario V2 real. |
| `content` | 3–500 caracteres, mismo filtro que la Esencia. |
| `createdAt` | UTC. |
| `state` | `visible`, `hidden`, `removed`. |

**P0: un solo nivel.** Se responde a la Esencia; no hay respuestas anidadas. Si se permite anidar en el futuro, requiere decisión y contrato nuevos.

### 1.3 Interacciones

| Entidad | Campos | Regla |
|---|---|---|
| `EssenceLike` | `essenceId`, `actorProfileId`, `createdAt` | Único por actor/Esencia; idempotente. |
| `EssenceSave` | `essenceId`, `actorProfileId`, `createdAt` | Único por actor/Esencia; privado; **P0**. |
| `EssenceReport` | `id`, `essenceId`, `reporterProfileId`, `category`, `details`, `state`, `receiptId` | Devuelve recibo; entra a cola. |
| `EssencePreference` | `profileId`, `affinityOptOut`, `rankingMode` | Control del usuario; opt-out real. |

**No existe `EssenceRepost` en P0.** Las operaciones `repostEssence` y `removeRepost` de la propuesta quedan fuera.

### 1.4 Ranking

| Entidad | Campos | Regla |
|---|---|---|
| `EssenceRankingSignal` | `profileId`, `signalType`, `signalRef`, `createdAt` | Solo señales explícitas: interés declarado, Esencia guardada, follow si el contrato de relaciones existe. Nada inferido. |
| `EssenceAffinityExplanation` | `essenceId`, `reasonCode`, `publicLabel` | Explicación visible: «porque guardaste este tema», «porque te interesa…». Sin datos sensibles. |

Modos de `essence.list`: `recent`, `discovery`, `affinity`. `following` solo si existe un contrato de follows; en P0 puede no estar disponible. **No hay modo «top engagement» opaco.**

### 1.5 Moderación

Se reutilizan `ModerationCase`, `ModerationAction` y `AuditEvent` del handoff de OPIN, con `targetType = essence | essence_reply`.

---

## 2. Invariantes verificables

| ID | Invariante | Verificación |
|---|---|---|
| `ESE-I01` | Toda Esencia tiene `authorProfileId`; no hay anónimos ni invitados. | Payload y creación sin sesión. |
| `ESE-I02` | `type` solo puede ser `essence` o `topic`; no hay categorías en P0. | Valor inválido rechazado; payload sin campo categoría. |
| `ESE-I03` | `content` tiene 3–500 caracteres después de `trim`. | 2, 3, 500 y 501. |
| `ESE-I04` | No se aceptan media, HTML, enlaces ni datos de contacto. | Casos con URL, teléfono, `<img>`. |
| `ESE-I05` | `topic` tiene `expiresAt = null` y no caduca. | Job de caducidad lo ignora. |
| `ESE-I06` | `essence` tiene `expiresAt = publishedAt + 30 días`; al vencer pasa a `author_only`, no se borra. | Reloj simulado. |
| `ESE-I07` | Una Esencia en `author_only` no aparece en feed, búsqueda, ranking ni contadores públicos; solo la ve su autor. | Acceso de otro usuario y listados. |
| `ESE-I08` | El autor puede eliminar su Esencia en cualquier momento; deja de ser pública, junto con sus respuestas públicas. | Borrado y listados. |
| `ESE-I09` | Save existe; repost no existe; no hay notificación de repost. | Búsqueda de operaciones/eventos. |
| `ESE-I10` | La afinidad usa solo señales explícitas y explicables; no usa dwell time, clics ni inferencias. | Auditoría de señales. |
| `ESE-I11` | No se infiere orientación sexual, salud, religión ni otro dato sensible. | Revisión de features y tests negativos. |
| `ESE-I12` | No hay ML ni modelo conductual en P0; la arquitectura queda preparada, no implementada. | Búsqueda de dependencias/modelos. |
| `ESE-I13` | La afinidad se puede apagar; el opt-out se respeta de inmediato. | Preferencia + feed. |
| `ESE-I14` | El feed con afinidad incluye diversidad: no repite autor/tema por encima del límite de reglas y reserva una cuota de descubrimiento. | Fixture con un autor dominante. |
| `ESE-I15` | La moderación devuelve `allow`, `redirect`, `review` o `block`; no es una lista de palabras. | Ejemplos del §6. |
| `ESE-I16` | `redirect` solo se ofrece si OPIN está disponible; si no, se explica el rechazo sin callejón sin salida. | OPIN apagado y encendido. |
| `ESE-I17` | Menores: bloqueo y escalamiento; no se publica. | Caso de edad. |
| `ESE-I18` | No hay monetización, anuncios ni patrocinios dentro del feed orgánico. | Búsqueda de slots y contratos. |
| `ESE-I19` | Notificaciones solo `essence_reply` y `essence_like`; sin auto-notificación; save no notifica; una acción = una. | Bandeja y dedupe. |
| `ESE-I20` | Reporte devuelve recibo y no duplica caso en la ventana de reglas. | Repetición. |
| `ESE-I21` | `realtime.essence` no filtra PII; respeta visibilidad; fallback a polling. | Suscripción y reconexión. |
| `ESE-I22` | Contenido en `review`, `hidden` o `removed` no aparece en feed, ranking ni contadores. | Listados y conteos. |
| `ESE-I23` | Un usuario bloqueado no puede crear, responder, likear, guardar ni reportar. | Matriz de bloqueo. |
| `ESE-I24` | No se usa el contenido para publicidad ni entrenamiento sin consentimiento explícito. | Revisión de pipelines. |
| `ESE-I25` | No hay edición de Esencia en P0; el contenido publicado es inmutable salvo eliminación. | Intento de update. |
| `ESE-I26` | Rate limits por creación, respuesta, like y reporte; el exceso devuelve error tipado. | Prueba de ráfaga. |

---

## 3. Operaciones requeridas

Las operaciones de la propuesta se ajustan a este contrato. Las marcadas `NEW` no existen hoy.

| Operación | Tipo | Autorización | Entrada / salida | Notas |
|---|---|---|---|---|
| `essence.list` | query | Usuario V2 elegible | `mode: recent/discovery/affinity`, `type`, cursor → página | `following` solo si existe contrato de follows. |
| `essence.get` | query | Usuario V2 elegible o autor | `essenceId` → Esencia | `author_only` solo autor; `hidden` no disponible. |
| `essence.create` | mutation | Usuario V2 elegible, 18+ | `type`, `content` → Esencia | Pasa por pre-chequeo; puede quedar en `review`. |
| `essence.reply` | mutation | Usuario V2 elegible | `essenceId`, `content` → respuesta | Un nivel; sin anidar. |
| `essence.setLike` | mutation | Usuario V2 elegible | `essenceId`, `desired` → Esencia | Idempotente. |
| `essence.setSave` **NEW** | mutation | Usuario V2 elegible | `essenceId`, `desired` → Esencia | Reemplaza el par save/unsave; idempotente; privado. |
| `essence.report` | mutation | Usuario V2 elegible | `essenceId`, `category`, `details` → recibo | Categorías desde reglas. |
| `essence.remove` | mutation | Autor | `essenceId` → confirmación | Soft delete; oculta respuestas públicas. |
| `essence.moderate` **NEW** | mutation | Staff | `targetType`, `targetId`, `action`, `reason` | Acciones compartidas; auditoría. |
| `essence.listSaved` **NEW** | query | Propio usuario | cursor → página | Solo guardados propios. |
| `essence.listMine` **NEW (P1)** | query | Propio usuario | cursor → página | Perfil; puede diferirse. |
| `essence.setPreference` **NEW** | mutation | Propio usuario | `affinityOptOut`, `rankingMode` → preferencia | Opt-out real. |
| `moderation.listQueue` | query | Staff | filtros, cursor | Compartida con OPIN. |
| `moderation.getCase` | query | Staff | `caseId` | Sin chats privados. |
| `moderation.decide` | mutation | Staff | `caseId`, `decision`, `reason` | Auditoría. |
| `moderation.appeal` | mutation | Autor afectado | `caseId`, `reason` | Revisión humana. |
| `realtime.essence` **NEW** | suscripción | Usuario V2 elegible | canal por feed/Esencia | Fallback a polling. |

**Prohibido en P0:** `essence.repost`, `essence.removeRepost`, `essence.update`, respuestas anidadas, cualquier operación de ML o de inferencia sensible, cualquier anuncio o cobro.

---

## 4. Permisos

| Actor | Leer | Crear | Responder | Like/Save | Borrar | Moderar | Preferencia |
|---|---|---|---|---|---|---|---|
| Visitante / no autenticado | No | No | No | No | No | No | No |
| Usuario V2 elegible (18+, onboarding, no bloqueado) | Sí, salvo `author_only` ajena | Sí | Sí | Sí | Solo lo propio | No | Sí |
| Autor | Sí, incluido su `author_only` | Sí | Sí | Sí | Sí | No | Sí |
| Moderador | Sí | No | No como usuario | No como usuario | Ocultar/eliminar soft; no restaura | Sí (`restrict` ≤7 días; sin `suspend`/`ban`) | Sí |
| Supervisor | Sí | No | No como usuario | No como usuario | Revisar/revertir | Sí + auditoría (`suspend` ≤30 días y `ban`) | Sí |

Reglas:

- Un usuario bloqueado o suspendido no crea, responde, likear, guarda ni reporta.
- El autor no puede moderar; el moderador no puede usar la superficie como usuario en el mismo caso.
- El supervisor no lee chats privados ni suplanta cuentas.
- El autor de una respuesta puede borrarla; el moderador puede ocultarla.

---

## 5. Privacidad

| Requisito | Regla |
|---|---|
| Contenido emocional | Dato sensible por naturaleza: no se indexa en buscadores, no se usa para anuncios, no se usa para entrenamiento sin consentimiento. |
| Señales de afinidad | Solo explícitas: intereses declarados, saves, follows si existen. No se infiere orientación, salud ni religión. |
| `author_only` | Acceso exclusivo del autor; no aparece en API pública, feed, ranking, contadores ni búsqueda. |
| Retención | Tema permanente; Esencia 30 días pública y luego solo autor; sin borrado automático. |
| Borrado | El autor puede eliminar en cualquier momento; la retención legal posterior queda fuera de este handoff. |
| Logs | Sin contenido, sin PII, sin señales sensibles. |
| Analytics | Solo eventos agregados y no sensibles; sin texto. |
| Realtime | Sin PII; solo IDs y campos mínimos. |
| Moderación | Acceso mínimo; el contenido reportado se ve solo en la cola autorizada. |

---

## 6. Moderación

### 6.1 Criterio

Se modera la **intención de solicitud**, no el vocabulario. «Sexo», «activo», «ahora» pueden aparecer en una vivencia legítima.

| Ejemplo | Resultado | Motivo |
|---|---|---|
| «Quiero hablar sobre cómo vivo mi sexualidad.» | `allow` | Vivencia, no solicitud. |
| «Hoy me sentí invisible y necesito contarlo.» | `allow` | Emoción. |
| «¿Cómo hablan de sexualidad con sus familias?» | `allow` | Pregunta/tema. |
| «Busco activo ahora, zona centro.» | `redirect` / `block` | Solicitud explícita; pertenece a OPIN, no a Esencias. |
| «Busco sexo esta noche.» | `redirect` / `block` | Solicitud; no es vivencia. |
| «Tengo 16 y busco…» | `block` + escalamiento | Menor; política de edad. |

### 6.2 Flujo

1. Pre-chequeo contextual del texto completo.
2. Resultado `allow`, `redirect`, `review` o `block`.
3. `review` va a cola humana; no se publica hasta decisión.
4. `redirect` solo si OPIN está disponible; si no, se explica y se rechaza sin callejón sin salida.
5. Apelación humana con registro.
6. Toda acción deja `ModerationAction` + `AuditEvent`.

### 6.3 Prohibiciones

- Lista de palabras como único criterio.
- Shadow ban.
- Bloqueo automático de expresión legítima por una palabra aislada.
- Acceso de moderación a chats privados.
- Publicación de contenido en `review` antes de decidir.

---

## 7. Notificaciones

| Evento | Disparador | Destinatario | Exclusión | Agregación |
|---|---|---|---|---|
| `essence_reply` | Respuesta nueva | Autor de la Esencia | No auto-notificación | Una por Esencia/ventana |
| `essence_like` | Like añadido | Autor de la Esencia | No auto-notificación; quitar like no notifica | Una por Esencia/ventana |
| `essence_repost` | — | — | **No existe en P0**; reservado para futuro | — |
| Save | — | — | Sin notificación | — |
| `moderation_decision` | Acción de moderación aplicada | Autor / cuenta afectada V2 | Sin identidad del reportero, sin texto denunciado, sin notas internas; transaccional | Una por acción |
| `moderation_appeal_result` | Apelación decidida | Apelante | Sin detalles internos | Una por apelación |

Reglas:

- Una acción = una notificación; `dedupeKey`.
- Preferencias por categoría; apagar no borra el evento.
- `realtime.notifications` si está certificado; si no, polling.
- Sin PII ni contenido completo en el texto de la notificación.
- `moderation_decision` y `moderation_appeal_result` son canónicos desde `D-MOD-04=B`; la taxonomía global pasa a 21 eventos y ninguno revela al reportero.

---

## 8. Realtime

| Requisito | Regla |
|---|---|
| Canal | `realtime.essence` por feed y por Esencia. |
| Eventos | `essence_created`, `essence_state_changed`, `reply_created`, `reply_removed`, `counts_changed`. |
| Payload | IDs y campos mínimos; sin PII; sin contenido de `review`/`hidden`. |
| Audiencia | Usuarios elegibles con acceso; `author_only` solo autor. |
| Duplicados | Dedupe por `eventId`; una acción no duplica notificación. |
| Reconexión | Backfill por cursor/`lastEventId`. |
| Fallback | Polling si no se certifica; el producto no depende de realtime. |
| Presencia | Prohibida en Esencias. |

---

## 9. Estados

### 9.1 Esencia

```
create --> review --> visible --> author_only (solo essence, +30 días)
                  \--> hidden <--> visible (supervisor)
visible --> removed (autor)
author_only --> removed (autor)
hidden --> removed (moderación/supervisor)
```

- `review`: no pública; espera decisión.
- `visible`: pública, en feed y ranking.
- `author_only`: solo autor; no pública; no borrada.
- `hidden`: moderación; no pública; reversible.
- `removed`: soft delete; no pública.

### 9.2 Tema

```
create --> review --> visible --> removed / hidden
```

- Sin `author_only`; `expiresAt = null`.

### 9.3 Respuesta

`visible → hidden / removed`.

### 9.4 Caso de moderación

`received → triaged → actioned → appealed → upheld/reversed`.

---

## 10. Criterios QA

| ID | Criterio | Resultado esperado |
|---|---|---|
| `ESE-QA-01` | Crear sin sesión o como invitado. | Rechazado. |
| `ESE-QA-02` | Tipo distinto de `essence`/`topic`. | Rechazado; no hay categorías. |
| `ESE-QA-03` | Texto de 2, 3, 500 y 501 caracteres. | 2 y 501 rechazados; 3 y 500 aceptados. |
| `ESE-QA-04` | Texto con URL, teléfono, HTML o imagen. | Rechazado o redactado; sin media. |
| `ESE-QA-05` | Tema a los 30, 90 y 365 días. | Sigue visible; `expiresAt=null`. |
| `ESE-QA-06` | Esencia a los 30 días. | Pasa a `author_only`; no se borra. |
| `ESE-QA-07` | Esencia `author_only` vista por otro usuario. | No aparece en feed, búsqueda, ranking ni contadores; `get` denegado. |
| `ESE-QA-08` | Autor consulta su `author_only`. | Puede verla y eliminarla. |
| `ESE-QA-09` | Autor elimina su Esencia. | Desaparece del feed; sus respuestas públicas dejan de mostrarse. |
| `ESE-QA-10` | Guardar y quitar guardado. | Idempotente; privado; sin notificación. |
| `ESE-QA-11` | Repost. | Operación inexistente; sin evento ni notificación. |
| `ESE-QA-12` | Afinidad con señales explícitas. | Orden explicable; etiqueta «porque…». |
| `ESE-QA-13` | Afinidad con opt-out. | Feed deja de usar afinidad de inmediato. |
| `ESE-QA-14` | Afinidad con un autor dominante. | Se aplica diversidad y cuota de descubrimiento. |
| `ESE-QA-15` | Intento de usar orientación/health/religión inferida. | Rechazado; no existe feature. |
| `ESE-QA-16` | Búsqueda de modelos ML en P0. | Ninguno; arquitectura solo preparada. |
| `ESE-QA-17` | «Quiero hablar sobre cómo vivo mi sexualidad». | `allow`. |
| `ESE-QA-18` | «Busco activo ahora». | `redirect` si OPIN está disponible; si no, rechazo explicado. |
| `ESE-QA-19` | «Busco sexo». | `redirect`/`block`; no se publica como Esencia. |
| `ESE-QA-20` | Caso dudoso. | `review`; no público hasta decisión. |
| `ESE-QA-21` | Menor de edad. | `block` + escalamiento. |
| `ESE-QA-22` | Apelación de moderación. | Revisión humana + registro. |
| `ESE-QA-23` | Respuesta nueva. | Notifica al autor; no auto-notificación. |
| `ESE-QA-24` | Like añadido y quitado. | Notifica al añadir; no al quitar; dedupe. |
| `ESE-QA-25` | Reporte duplicado. | Un recibo/caso; no duplica. |
| `ESE-QA-26` | Usuario bloqueado. | No crea, responde, likea, guarda ni reporta. |
| `ESE-QA-27` | Contenido `review`/`hidden`/`removed`. | Fuera de feed, ranking y contadores. |
| `ESE-QA-28` | Realtime y reconexión. | Backfill sin duplicados ni PII. |
| `ESE-QA-29` | Anuncios/patrocinios en feed. | No existen; test negativo. |
| `ESE-QA-30` | Rate limit de creación/respuesta/like/reporte. | Error tipado; no se salta. |
| `ESE-QA-31` | Logs y analytics con contenido. | Sin texto, sin PII, sin señales sensibles. |
| `ESE-QA-32` | Edición de Esencia. | Operación inexistente en P0. |

---

## 11. OUT_OF_SCOPE

- Repost y remove-repost.
- Edición de Esencia o respuesta.
- Respuestas anidadas.
- Categorías, etiquetas o taxonomía.
- Media, audio, video, enlaces.
- Anonimato o invitados.
- ML, afinidad conductual, inferencia sensible.
- Monetización, anuncios, patrocinios, Mercado Pago.
- Push/email; solo notificaciones in-app.
- Panel admin visual; este handoff define operaciones.
- Borrado de cuenta y retención legal.
- Implementación del redirect a OPIN; solo su contrato y copy.
- Presencia.

---

## 12. Dependencias que bloquean la implementación

1. Contrato `essence.*` aprobado (hoy cero operaciones en `ports.ts` y `capabilities.json`).
2. `staff_memberships` (`NOT_IMPLEMENTED`) y cola de moderación compartida — política cerrada por `D-MOD-01…07`; falta el sustrato.
3. `app.getRules` con `essenceBody`, tipos, categorías de reporte y rate limits.
4. `safety.report` con recibo, cola, apelación y desenlace.
5. Notificaciones `essence_reply` / `essence_like`.
6. `realtime.essence` o fallback de polling certificado.
7. Disponibilidad de OPIN para `redirect`; si OPIN está oculto, el flujo de rechazo debe funcionar sin él.
8. Decisión legal de retención y borrado.

**Fin del documento.**
