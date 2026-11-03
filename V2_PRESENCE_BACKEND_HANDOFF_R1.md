# V2_PRESENCE_BACKEND_HANDOFF_R1

**Gate:** `V2_PRESENCE_DISPONIBLES_AHORA_PRODUCT_REACTIVATION_REVIEW_R1`
**Destinatario:** MORADO — runtime / capabilities / supresión de presencia
**Modo:** `REQUIREMENTS_ONLY` — **este documento no contiene SQL y no debe convertirse en SQL sin su propio gate**
**Contrato de producto que aplica:** `V2_PRESENCE_DISPONIBLES_AHORA_PRODUCT_REACTIVATION_REVIEW_R1.md`
**Fecha:** 2026-10-29 · **Contrato:** `2.0.0-design.2` · **Capacidades:** `r7-design2-20261022.1`

```
SQL_EJECUTADO       = NO
BACKEND_MUTADO      = NO
PRODUCTION_TOCADO   = NO
DEPLOY              = NO
PRESENCE_ACTIVADA   = NO
```

---

## §0 · Punto de partida medido

| Objeto | Estado real | Evidencia |
|---|---|---|
| `presence_leases` | **Existe en QA**, no en Production (`404 PGRST205`) | `ART04`, cabecera |
| `presence_join/heartbeat/leave` | **Certificadas en QA, `17/17`** | `V2_P0_EXISTING_QA_FUNCTIONAL_CERTIFICATION_R1.md:163-176` |
| `presence.join/heartbeat/leave` en el manifiesto | `NOT_IMPLEMENTED_YET` · `available: false` · `evidence: null` | `capabilities.json:493-524` |
| `realtime.presence` | `AVAILABLE_AFTER_BOUNDED_FIX` · `available: false` · falta «Privacy flags, TTL, in_private_with suppression and cleanup» | `capabilities.json:878-887` |
| `people.list` | `NOT_IMPLEMENTED_YET` · «Authorized discovery projection absent» | `capabilities.json:163-172` |
| `ahora.getSummary` | `NOT_IMPLEMENTED_YET` · «Per-section Result summary absent» | `capabilities.json` (fase `R7`) |
| `person_card(uuid)` | Existe. Devuelve `PersonVM` de **una** persona | `ART06:65-160` |

**Consecuencia que ordena todo el handoff:** el mecanismo de presencia está certificado; **la proyección que el panel necesita no existe**. Sin ella, certificar las tres operaciones no pinta ni una persona.

---

## §1 · Dependencia bloqueante

Todos los requisitos de §2–§6 que tocan el **alcance** de la presencia dependen de `P-02` del packet:

| `P-02` | Qué implica para el backend |
|---|---|
| **A — agregación global del lease por sala** (recomendada) | **Cero cambios de esquema.** `person_card` ya agrega `presence_leases` sin mirar la sala (`ART06:122-128`). Sólo hace falta la **lista** y la supresión. Semántica resultante: *estás visible cuando estás dentro de una conversación pública* |
| **B — alcance por sala** | El panel de `/ahora` no tiene sentido global: se retira o se muda a la sala. No hace falta lista nueva |
| **C — lease global separado** | Cambio de esquema (`room_id` nullable o tabla nueva) → **gate propio**, no este |

**Este handoff asume `P-02 = A`.** Si el owner elige `B` o `C`, `R-P-01`, `R-P-08` y `R-P-11` se reescriben.

---

## §2 · Requisitos

### `R-P-01` · Proyección de lista — **la pieza que falta**

**Qué.** Una enumeración paginada de `PersonVM` para descubrimiento. Dos caminos válidos, uno solo se elige:

| Camino | Operación | Nota |
|---|---|---|
| 1 | `people.list` (`PageInput & {city?}` → `Page<PersonVM>`) | Ya está en el contrato (`ports.ts:41`), `NOT_IMPLEMENTED_YET`. Es el camino natural |
| 2 | `ahora.getSummary.people` (`Resource<Page<PersonVM>>`) | Ya está tipado (`models.ts:189-192`). Sirve al panel, no a `/personas` paginada |

**Recomendación:** implementar **`people.list`** y que el `people` del summary la reutilice. Un panel y una página no deben tener dos verdades distintas sobre quién es visible.

**Requisitos duros:**

| # | Requisito |
|---|---|
| 1.1 | Devuelve **sólo** `presence === 'online'` cuando el consumidor es una superficie de presencia. Si la operación sirve también a `/personas` en modo «Todos», el filtro es un parámetro explícito, nunca un default implícito |
| 1.2 | Aplica **toda** la supresión de §3 en servidor |
| 1.3 | Excluye al propio actor |
| 1.4 | Paginación keyset con cursor opaco; límite desde `app.getRules.pageLimitMax`, nunca hardcodeado |
| 1.5 | Devuelve `PersonVM` completo, con `presence` ya evaluada |
| 1.6 | No expone `last_seen_at`, ni hora exacta, ni identificador de lease, ni sala, ni `in_private_with` |
| 1.7 | Sin contador total de personas en línea |

### `R-P-02` · `person_card` debe suprimir de verdad

**Hecho:** `ART06:134` calcula `v_blocked := public.safety_blocked_between(v_viewer, p_profile_id)` y lo usa **sólo** en `canRequestPrivateChat` y `canStartPrivateChat` (`:141-157`). `presence`, `city`, `displayName` y `photo` **no** se suprimen.

| # | Requisito | Estado actual |
|---|---|---|
| 2.1 | Bloqueo bilateral → la persona es **ausente** (error de no encontrado o exclusión de la lista), no «desconectada» | **`GAP`** |
| 2.2 | `hidden_from_discovery = true` → ausente de toda superficie de descubrimiento, incluida la presencia | **`GAP`** |
| 2.3 | `is_eligible(target) = false` → ausente (incluye `is_guest`, `access_restricted`, incorporación incompleta, sin foto `ready`) | **`GAP`** |
| 2.4 | Restricción de moderación activa → ausente | **`GAP`** (no hay estado expuesto en la tarjeta) |
| 2.5 | La supresión es **ausencia**, nunca un estado «oculto» visible | correcto hoy para `show_online_status`; extender el criterio |

**Regla:** `person_card` es la **única** proyección de `PersonVM`. Si la supresión no está aquí, no está en ninguna parte, porque cualquier otra superficie volvería a construir la tarjeta.

### `R-P-03` · `presence_join` debe exigir elegibilidad

**Hecho:** `ART04:72-80` exige `auth.uid()` no nulo y una sala activa. **No** exige `is_eligible`.

**Consecuencia:** una cuenta a medio onboarding, suspendida o invitada puede tener lease vivo y aparecer `online` en cuanto exista una lista.

| # | Requisito |
|---|---|
| 3.1 | `presence_join` rechaza si `is_eligible(auth.uid())` es falso, con un código de error distinguible |
| 3.2 | `presence_heartbeat` revalida elegibilidad: un lease no sobrevive a una suspensión |
| 3.3 | Un lease de una cuenta que pasa a `access_restricted` **deja de contar** sin esperar a que expire |

**Nota de orden:** `is_eligible` vive en `ART05` (ONBOARDING) y `ART04` no lo declara como dependencia. Existe hoy en el paquete aplicado, así que no hay arista nueva en el DAG *aplicado*; sí hay que **declararla** en el siguiente artefacto.

### `R-P-04` · Una sola verdad para el TTL

| Dónde | Valor |
|---|---|
| `presence_join(p_ttl_seconds)` | por defecto `120`, acotado `30–600` |
| `presence_heartbeat(p_lease_id)` | fija `now() + 120 s`, ignora lo pedido |

**Requisito:** un único TTL efectivo. O el latido respeta el TTL del lease, o el TTL deja de ser parámetro. Un contrato con dos TTL no es un contrato: el cliente no puede saber cuándo caduca y el frontend no puede calibrar el latido (`§5` del handoff de CIAN).

### `R-P-05` · Manifiesto de capacidades

| # | Requisito |
|---|---|
| 5.1 | `presence.join`, `presence.heartbeat`, `presence.leave` → `CERTIFIED_AVAILABLE`, `available: true`, `evidence` no nulo, **sólo** con certificación que cubra la supresión de §3 |
| 5.2 | La certificación de QA `17/17` **no es evidencia suficiente** por sí sola: se hizo **antes** de que existiera la lista, y no midió bloqueo, `hidden_from_discovery` ni elegibilidad del target |
| 5.3 | `realtime.presence` mantiene su lista de faltantes; no se certifica por arrastre |
| 5.4 | `people.list` o `ahora.getSummary` se certifican **independientemente**; `available: true` en presencia **no** habilita el panel |

### `R-P-06` · Stream acotado

| # | Requisito |
|---|---|
| 6.1 | Una suscripción `{kind:'presence', roomId}` sólo entrega eventos de esa sala |
| 6.2 | Se limpia al desmontar, al bloquear, al cerrar sesión y al cambiar de scope |
| 6.3 | No reintroducir `in_private_with`: V2 no lo tiene y su publicación fue un hallazgo de R2 |
| 6.4 | Si el stream cae, la caída no afecta a la lista de `/ahora` (que es una lectura) |

### `R-P-07` · Nada del sustrato legacy

| Prohibido | Por qué |
|---|---|
| Reutilizar `room_presence` (V1) | Su modelo es de **participación**, no de arriendo; mezclarlos repite el error que el paquete evitó (`ART04:18-21`) |
| Leer `profiles.last_seen_at` como presencia | Lo expone a terceros y no es un lease |
| Derivar presencia de `profiles` o de `session` | No hay evidencia y no se inventa |
| Traer autores históricos de OPIN | La presencia sale **sólo** de `presence_leases` |
| Reintroducir `available_for_chat` / `connection_status` del legacy | No existen en V2 y no se adoptan sin su propio gate (`P-01` para el primero) |

### `R-P-08` · Semántica de múltiples leases

**Hecho certificado:** un lease vivo por (usuario, sala); un segundo `join` a la misma sala lo reemplaza; a otra sala se suma.

| # | Requisito |
|---|---|
| 8.1 | La persona es `online` si tiene **al menos un** lease vigente, en cualquier sala |
| 8.2 | La UI nunca ve más de una fila por persona — la agregación es del servidor |
| 8.3 | Ninguna superficie puede mostrar «está en N salas» |
| 8.4 | `leave` de una sala no apaga la presencia si otra sigue viva |

`person_card:122-128` ya implementa 8.1 y 8.4. **Está a favor de `P-02 = A`**, y debe quedar escrito como contrato, no como accidente.

### `R-P-09` · Orden determinista

`STABLE_MIX` — `hash(viewer_id, profile_id, fecha del día)`. Debe implementarse **en servidor**, porque el cliente sólo recibe una página y no puede ordenar lo que no ve.

| Prohibido | |
|---|---|
| `ORDER BY last_seen_at` | Ranking por dedicación |
| `ORDER BY city` / proximidad | No hay geolocalización; ordenar por ciudad es proximidad por proxy |
| Cualquier columna premium / role / verified | Pay-to-rank encubierto |

### `R-P-10` · Abuso y tasa

| # | Requisito |
|---|---|
| 10.1 | `presence.join` no puede usarse como escritura ilimitada: el lease por (usuario, sala) ya acota, pero el `join` repetido debe ser idempotente o limitado |
| 10.2 | Las tasas se publican en `app.getRules.rates`, no se codifican en el cliente |
| 10.3 | Activar/desactivar en bucle no genera notificaciones ni eventos a terceros |

### `R-P-11` · Ausencia, no ocultamiento

| # | Requisito |
|---|---|
| 11.1 | Una persona suprimida **no aparece con ningún estado**. Mostrarla «desconectada» confirma que la cuenta existe |
| 11.2 | El mismo criterio aplica a `person_card` y a la lista: si el consumidor no debe verla, no recibe fila, no recibe tarjeta |
| 11.3 | Un `unknown` nunca se traduce a «desconectado» |

---

## §3 · Matriz de aceptación (para QA, no ejecutada)

Identidades necesarias: **A** (elegible, visible), **B** (elegible, visible), **C** (a medio onboarding), **D** (`access_restricted`), **E** (`show_online_status = false`), **F** (`hidden_from_discovery = true`), **G** (bloqueada con A en ambas direcciones).

| ID | Caso | Esperado |
|---|---|---|
| `P-BE-01` | A y B con lease vigente | la lista devuelve A y B, una fila cada uno |
| `P-BE-02` | A con lease en dos salas | **una** fila de A |
| `P-BE-03` | Lease de A vencido | A ausente (`offline`), no «desconectado» |
| `P-BE-04` | A nunca tuvo lease | A ausente (`unknown`) |
| `P-BE-05` | E con lease | E **ausente** para todos |
| `P-BE-06` | F con lease | F **ausente** de la lista |
| `P-BE-07` | G con lease | G **ausente** para A, y A **ausente** para G |
| `P-BE-08` | C intenta `presence.join` | rechazado, código distinguible |
| `P-BE-09` | D con lease previo | deja de contar al suspenderse |
| `P-BE-10` | `person_card` de un bloqueado | ausente o no encontrado; nunca tarjeta «desconectada» |
| `P-BE-11` | A pide su propia tarjeta | permitida, `presence` correcta |
| `P-BE-12` | Orden de la lista | determinista por (viewer, día); cambia al día siguiente |
| `P-BE-13` | Payload de la lista | sin `last_seen_at`, sin sala, sin lease, sin contadores |
| `P-BE-14` | `heartbeat` tras `leave` | `NOT_FOUND` |
| `P-BE-15` | `heartbeat` de un lease ajeno | `NOT_FOUND`, sin fuga |
| `P-BE-16` | `anon` en las cuatro operaciones | `401` |
| `P-BE-17` | Suscripción de presencia | sólo eventos de su sala; limpia al bloquear |
| `P-BE-18` | TTL | `join` y `heartbeat` coinciden |

`P-BE-05` a `P-BE-09` son los que hoy **fallarían**. Se certifican, no se dan por hechos.

---

## §4 · Lo que este handoff no decide

- **No decide el alcance** (`P-02`): depende del owner.
- **No decide si vuelve `availability`** (`P-01`): sería campo nuevo + operación nueva.
- **No decide si la ciudad se muestra** (`P-03`): es presentación.
- **No propone SQL, ni nombres de tablas nuevas, ni cambios de firma.** Cualquier artefacto derivado de esto necesita su gate con artefacto, verificación local y certificación en QA — el procedimiento ya usado en `ART04`–`ART08`.

## §5 · Orden recomendado

1. `P-02` (owner) — define si hay lista global o no.
2. `R-P-02`, `R-P-03`, `R-P-04` — la supresión y la elegibilidad. **Sin esto, certificar presencia produce una fuga.**
3. `R-P-01` + `R-P-09` — la lista y su orden.
4. `R-P-05` — el manifiesto, con evidencia que cubra 1–3.
5. `R-P-06`, `R-P-10` — stream y tasas.

El orden **no** es negociable: certificar la lista antes de la supresión enciende exactamente el defecto que este gate existe para evitar.

**STOP. NO SQL. NO Production. NO deploy. NO activar Presence.**
